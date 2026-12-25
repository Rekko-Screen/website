/* Deployment logic for rekkoscreen.com, without any web code.
   Two builds at most stay on disk: the one on the preview and the one that is live. */
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { access, mkdir, readdir, readFile, readlink, rename, rm, stat, symlink, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const MAX_BYTES = 200 * 1024 * 1024;
const PAGES = ["index.html", "fr/index.html", "download/index.html", "features/index.html", "404.html"];

export async function writeAtomic(file, text, mode = 0o644) {
  const tmp = `${file}.tmp`;
  await writeFile(tmp, text, { mode });
  await rename(tmp, file);
}

/** Every page we count on is there, and so is every file its HTML asks for. */
export async function inspect(dir, id) {
  if (JSON.parse(await readFile(join(dir, "build.json"), "utf8")).id !== id) throw new Error("The build does not carry the expected number");
  for (const page of PAGES) {
    const html = await readFile(join(dir, page), "utf8").catch(() => { throw new Error(`Page missing from the build: ${page}`); });
    for (const [, path] of html.matchAll(/(?:src|href)="(\/[^"/][^"]*\.[a-z0-9]+)"/g))
      await access(join(dir, path)).catch(() => { throw new Error(`${page} asks for a missing file: ${path}`); });
  }
}

export function createDeployer({ root, source, fetch: get = fetch, probe }) {
  const file = join(root, "state.json");
  let state = { preview: null, live: null, autoPublish: false, log: [] };
  let queue = Promise.resolve();

  const save = () => writeAtomic(file, JSON.stringify(state, null, 1), 0o600);
  const note = async (text, ok = true) => {
    state.log = [{ at: new Date().toISOString(), text, ok }, ...state.log].slice(0, 60);
    await save();
  };
  /** One change at a time, whoever asks. */
  const alone = (job) => {
    const next = queue.then(job);
    queue = next.catch(() => {});
    return next;
  };
  const point = async (name, target) => {
    const link = join(root, "current", name);
    await rm(`${link}.new`, { force: true });
    await symlink(target, `${link}.new`);
    await rename(`${link}.new`, link);
  };
  const prune = async () => {
    const keep = new Set([state.preview?.dir, state.live?.dir]);
    for (const d of await readdir(join(root, "builds"))) if (!keep.has(d)) await rm(join(root, "builds", d), { recursive: true, force: true });
  };

  async function download(build) {
    const tmp = join(root, "builds", `tmp-${Date.now()}`);
    await mkdir(tmp, { recursive: true });
    try {
      const r = await get(`${source}/site.tar.gz?v=${build.sha256}`, { signal: AbortSignal.timeout(120_000) });
      if (!r.ok) throw new Error(`GitHub answered ${r.status} for the build`);
      const hash = createHash("sha256");
      const out = createWriteStream(join(tmp, "site.tar.gz"));
      const finished = new Promise((ok, no) => { out.on("finish", ok); out.on("error", no); });
      finished.catch(() => {});
      let size = 0;
      for await (const chunk of r.body) {
        size += chunk.length;
        if (size > MAX_BYTES) { out.destroy(); throw new Error("The build is too big"); }
        hash.update(chunk);
        if (!out.write(chunk)) await new Promise((ok, no) => { out.once("drain", ok); out.once("error", no); });
      }
      out.end();
      await finished;
      if (hash.digest("hex") !== build.sha256) throw new Error("The downloaded build does not match its checksum");
      const site = join(tmp, "site");
      await mkdir(site);
      await run("tar", ["-xzf", join(tmp, "site.tar.gz"), "-C", site, "--no-same-owner", "--no-same-permissions"]);
      for (const e of await readdir(site, { recursive: true, withFileTypes: true }))
        if (!e.isFile() && !e.isDirectory()) throw new Error("The build holds something other than files");
      await inspect(join(site, "live"), build.id);
      await inspect(join(site, "preview"), build.id);
      const dir = `${build.id}-${Date.now()}`;
      await rename(site, join(root, "builds", dir));
      return dir;
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  }

  /** Moves one site to a build, asks the web server for it, and moves back if that fails. */
  async function swap(name, build) {
    const before = state[name];
    await point(name, join("..", "builds", build.dir, name));
    try {
      await probe(name, build.id);
    } catch (e) {
      if (before) await point(name, join("..", "builds", before.dir, name));
      else await rm(join(root, "current", name), { force: true });
      throw e;
    }
    state[name] = { ...build, since: new Date().toISOString() };
    await save();
  }

  async function publish(expected) {
    const b = state.preview;
    if (!b) throw new Error("There is nothing on the preview yet");
    if (expected && expected !== b.id) throw new Error("A newer build has reached the preview. Look at it first, then publish");
    if (state.live?.dir === b.dir) return false;
    try {
      await inspect(join(root, "builds", b.dir, "live"), b.id);
      await swap("live", b);
    } catch (e) {
      await note(`Build ${b.id} was not published: ${e.message}. The live site did not change.`, false);
      throw e;
    }
    await note(`Build ${b.id} is live`);
    await prune();
    return true;
  }

  let failed = "";
  async function check(force = false) {
    const r = await get(`${source}/build.json?t=${Date.now()}`, { signal: AbortSignal.timeout(20_000), cache: "no-store" });
    if (r.status === 404 && !force) return false; // being replaced, or no build yet
    if (!r.ok) throw new Error(`GitHub answered ${r.status} when asked for the latest build`);
    const build = await r.json();
    if (!/^[0-9a-f]{7}-\d+$/.test(build.id) || !/^[0-9a-f]{64}$/.test(build.sha256)) throw new Error("The latest build has no valid description");
    if (!force && (build.id === state.preview?.id || build.id === failed)) return false;
    try {
      const dir = await download(build);
      const { id, commit, message, author, built, run: page } = build;
      await swap("preview", { id, commit, message, author, built, run: page, dir });
      failed = "";
    } catch (e) {
      failed = /answered|checksum|fetch failed|aborted|timeout/i.test(e.message) ? "" : build.id;
      if (state.log[0]?.text !== `Build ${build.id} was not installed: ${e.message}`) await note(`Build ${build.id} was not installed: ${e.message}`, false);
      await prune();
      throw e;
    }
    await note(`Build ${build.id} is on the preview`);
    await prune();
    if (state.autoPublish) await publish();
    return true;
  }

  return {
    async start() {
      await mkdir(join(root, "builds"), { recursive: true });
      await mkdir(join(root, "current"), { recursive: true });
      try { state = { ...state, ...JSON.parse(await readFile(file, "utf8")) }; } catch (e) { if (e.code !== "ENOENT") throw e; }
    },
    get state() { return state; },
    check: (force) => alone(() => check(force)),
    publish: (expected) => alone(() => publish(expected)),
    /** Points both sites at the builds we know, in case someone touched the links by hand. */
    repair: () => alone(async () => {
      for (const name of ["preview", "live"]) {
        const b = state[name];
        if (!b) continue;
        await stat(join(root, "builds", b.dir, name, "index.html"));
        if (await readlink(join(root, "current", name)).catch(() => "") !== join("..", "builds", b.dir, name)) await point(name, join("..", "builds", b.dir, name));
      }
    }),
    setAuto: (on) => alone(async () => {
      if (state.autoPublish === on) return;
      state.autoPublish = on;
      await note(on ? "Automatic publishing turned on" : "Automatic publishing turned off");
    }),
    note: (text, ok) => alone(() => note(text, ok)),
  };
}
