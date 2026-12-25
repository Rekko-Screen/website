/* The small service behind rekkoscreen.com: picks up new builds, keeps the list of
   Rekko releases fresh, and answers the admin page at preview.rekkoscreen.com/admin. */
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, stat, statfs } from "node:fs/promises";
import { createServer } from "node:http";
import { request } from "node:https";
import { connect } from "node:tls";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createDeployer, writeAtomic } from "./deploy.mjs";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const env = process.env;
const ROOT = env.SITE_ROOT ?? "/var/lib/rekko-site";
const PORT = Number(env.PORT ?? 3270);
const HTTPS_PORT = Number(env.HTTPS_PORT ?? 443);
const HOSTS = { live: env.LIVE_HOST ?? "rekkoscreen.com", preview: env.PREVIEW_HOST ?? "preview.rekkoscreen.com" };
const SOURCE = env.BUILD_SOURCE ?? "https://github.com/Rekko-Screen/website/releases/download/site-build";
const APP_REPO = env.APP_REPO ?? "Rekko-Screen/rekko";
const { ADMIN_PASSWORD_HASH: HASH, SESSION_SECRET: SECRET } = env;
if (!/^[0-9a-f]{32}:[0-9a-f]{128}$/.test(HASH ?? "") || (SECRET ?? "").length < 32) throw new Error("ADMIN_PASSWORD_HASH and SESSION_SECRET are needed");

/* ---------- the two sites, asked through nginx on this machine ---------- */

function ask(host, path) {
  return new Promise((ok, no) => {
    // The certificate has its own check, so a site is judged on what it serves.
    const r = request({ host: "127.0.0.1", port: HTTPS_PORT, servername: host, path, headers: { Host: host }, timeout: 8000, rejectUnauthorized: false, agent: false }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (d) => (body += d));
      res.on("end", () => ok({ status: res.statusCode, body }));
      res.on("error", no);
    });
    r.on("timeout", () => r.destroy(new Error(`${host} did not answer in time`)));
    r.on("error", no);
    r.end();
  });
}
async function probe(name, id) {
  const host = HOSTS[name];
  let seen;
  try { seen = await ask(host, "/build.json"); } catch (e) {
    // Until its address and certificate exist, the preview cannot be asked over HTTPS.
    if (name === "preview" && !(await certificate(host).catch(() => null))) return;
    throw e;
  }
  if (seen.status !== 200 || JSON.parse(seen.body).id !== id) throw new Error(`${host} does not serve the new build`);
  for (const path of ["/", "/fr", "/download"]) {
    const { status } = await ask(host, path);
    if (status !== 200) throw new Error(`${host}${path} answered ${status}`);
  }
}
function certificate(host) {
  return new Promise((ok, no) => {
    const s = connect({ host: "127.0.0.1", port: HTTPS_PORT, servername: host, rejectUnauthorized: false, timeout: 5000 }, () => {
      const c = s.getPeerCertificate();
      const good = s.authorized;
      s.destroy();
      c?.valid_to ? ok({ until: new Date(c.valid_to).toISOString(), good }) : no(new Error("No certificate"));
    });
    s.on("timeout", () => s.destroy(new Error("No answer")));
    s.on("error", no);
  });
}

const deployer = createDeployer({ root: ROOT, source: SOURCE, probe });

/* ---------- Rekko releases, kept here for the download page ---------- */

const RELEASES = join(ROOT, "data", "releases.json");
const releases = { tag: "", at: "", error: "" };
let etag = "";
async function refreshReleases() {
  try {
    const r = await fetch(`https://api.github.com/repos/${APP_REPO}/releases?per_page=30`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "rekko-site", ...(etag ? { "If-None-Match": etag } : {}) },
      signal: AbortSignal.timeout(20_000),
    });
    if (r.status !== 304) {
      if (!r.ok) throw new Error(r.status === 403 || r.status === 429 ? "GitHub is limiting requests for now" : `GitHub answered ${r.status}`);
      const list = (await r.json()).filter((x) => !x.draft).map(({ tag_name, published_at, prerelease, draft, body, assets }) => ({
        tag_name, published_at, prerelease, draft, body,
        assets: assets.map(({ name, size, digest, browser_download_url }) => ({ name, size, digest, browser_download_url })),
      }));
      const latest = list.find((x) => !x.prerelease);
      if (!latest) throw new Error("GitHub sent no release");
      await writeAtomic(RELEASES, JSON.stringify(list));
      etag = r.headers.get("etag") ?? "";
      releases.tag = latest.tag_name;
    }
    releases.at = new Date().toISOString();
    releases.error = "";
  } catch (e) {
    releases.error = e.message;
    throw e;
  }
}

/* ---------- checks shown in the admin page ---------- */

const day = 86_400_000;
async function checks() {
  const { state } = deployer;
  const site = async (name) => {
    const b = state[name];
    const host = HOSTS[name];
    if (!b) return { name: host, ok: false, text: name === "live" ? "Nothing published yet" : "No build yet" };
    try {
      const [home, build] = await Promise.all([ask(host, "/"), ask(host, "/build.json")]);
      if (home.status !== 200) return { name: host, ok: false, text: `The home page answers ${home.status}` };
      if (JSON.parse(build.body).id !== b.id) return { name: host, ok: false, text: "Serves another build than expected" };
      return { name: host, ok: true, text: `Online with build ${b.id}` };
    } catch (e) {
      return { name: host, ok: false, text: /unrecognized name|EPROTO/.test(e.message) ? "Not reachable yet: its address or certificate is missing" : `No answer: ${e.message}` };
    }
  };
  const cert = async (host) => {
    try {
      const c = await certificate(host);
      const left = Math.floor((new Date(c.until) - Date.now()) / day);
      return { name: `Certificate of ${host}`, ok: c.good && left > 14, text: c.good ? `Valid for ${left} more days` : "Not trusted by browsers" };
    } catch {
      return { name: `Certificate of ${host}`, ok: false, text: "Not installed yet" };
    }
  };
  const disk = async () => {
    const s = await statfs(ROOT);
    const free = (s.bavail * s.bsize) / 1e9;
    return { name: "Disk space", ok: free > 2, text: `${free.toFixed(1)} GB free on the server` };
  };
  const list = async () => {
    const age = releases.at ? Date.now() - new Date(releases.at) : Infinity;
    const text = releases.tag ? `Rekko ${releases.tag} is the latest release` : "No release list yet";
    return { name: "Downloads", ok: !!releases.tag && age < day, text: releases.error ? `${text}. Last refresh failed: ${releases.error}` : text };
  };
  return Promise.all([site("live"), site("preview"), cert(HOSTS.live), cert(HOSTS.preview), list(), disk()]);
}

/* ---------- sign-in ---------- */

const DAYS = 7;
const sign = (text) => createHmac("sha256", SECRET).update(`${HASH}.${text}`).digest("base64url");
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const session = () => { const end = String(Date.now() + DAYS * day); return `${end}.${sign(end)}`; };
function signedIn(req) {
  const [end, mac] = (/(?:^|; )__Host-rekko=([^;]+)/.exec(req.headers.cookie ?? "")?.[1] ?? "").split(".");
  return !!end && !!mac && same(mac, sign(end)) && Number(end) > Date.now();
}
function goodPassword(given) {
  const [salt, hash] = HASH.split(":");
  return same(scryptSync(given, Buffer.from(salt, "hex"), 64).toString("hex"), hash);
}
const tries = new Map();
function blocked(ip) {
  const t = tries.get(ip);
  return !!t && t.until > Date.now() && t.count >= 8;
}
function missed(ip) {
  const t = tries.get(ip);
  tries.set(ip, { count: t && t.until > Date.now() ? t.count + 1 : 1, until: Date.now() + 15 * 60_000 });
  if (tries.size > 5000) for (const [k, v] of tries) if (v.until < Date.now()) tries.delete(k);
}

/* ---------- web ---------- */

const FILES = { "/admin": ["index.html", "text/html"], "/admin/": ["index.html", "text/html"], "/admin/admin.css": ["admin.css", "text/css"], "/admin/admin.js": ["admin.js", "text/javascript"] };
const HEADERS = {
  "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self' https://api.github.com; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};
const send = (res, status, body, extra = {}) => {
  res.writeHead(status, { ...HEADERS, "Content-Type": "application/json; charset=utf-8", ...extra });
  res.end(JSON.stringify(body));
};
async function readBody(req) {
  let text = "";
  for await (const d of req) if ((text += d).length > 4096) throw new Error("Too long");
  return text ? JSON.parse(text) : {};
}
const view = () => {
  const { preview, live, autoPublish, log } = deployer.state;
  const show = (b) => b && { id: b.id, commit: b.commit, message: b.message, author: b.author, built: b.built, run: b.run, since: b.since };
  return { hosts: HOSTS, preview: show(preview), live: show(live), upToDate: !!live && live.id === preview?.id, autoPublish, log };
};
const ACTIONS = {
  publish: async ({ id }) => ((await deployer.publish(String(id))) ? "The preview is now live." : "The live site already shows this build."),
  check: async () => ((await deployer.check()) ? "A new build is on the preview." : "No new build. The preview is up to date."),
  reinstall: async () => { await deployer.check(true); return "The latest build was downloaded and installed again on the preview."; },
  releases: async () => { etag = ""; await refreshReleases(); return `The download page now offers Rekko ${releases.tag}.`; },
  auto: async ({ on }) => { await deployer.setAuto(on === true); return on === true ? "New builds will go live on their own." : "New builds will wait on the preview."; },
};

const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  try {
    if (req.method === "GET" && FILES[path]) {
      const [name, type] = FILES[path];
      res.writeHead(200, { ...HEADERS, "Content-Type": `${type}; charset=utf-8` });
      return res.end(await readFile(join(HERE, "admin", name)));
    }
    if (req.method === "GET" && path === "/admin/api/state") return signedIn(req) ? send(res, 200, view()) : send(res, 401, { error: "Sign in first." });
    if (req.method === "GET" && path === "/admin/api/checks") return signedIn(req) ? send(res, 200, await checks()) : send(res, 401, { error: "Sign in first." });
    if (req.method !== "POST" || !path.startsWith("/admin/api/")) return send(res, 404, { error: "Not found." });

    if (req.headers.origin !== `https://${HOSTS.preview}`) return send(res, 403, { error: "This request does not come from the admin page." });
    const name = path.slice("/admin/api/".length);
    const cookie = (v, age) => ({ "Set-Cookie": `__Host-rekko=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` });
    if (name === "sign-in") {
      const ip = req.headers["x-real-ip"] ?? "";
      if (blocked(ip)) return send(res, 429, { error: "Too many tries. Wait 15 minutes." });
      const { password } = await readBody(req);
      if (typeof password !== "string" || !goodPassword(password)) { missed(ip); return send(res, 401, { error: "Wrong password." }); }
      tries.delete(ip);
      return send(res, 200, view(), cookie(session(), DAYS * 86_400));
    }
    if (name === "sign-out") return send(res, 200, {}, cookie("", 0));
    if (!signedIn(req)) return send(res, 401, { error: "Sign in first." });
    if (!Object.hasOwn(ACTIONS, name)) return send(res, 404, { error: "Not found." });
    const body = await readBody(req);
    try {
      const message = await ACTIONS[name](body);
      return send(res, 200, { message, ...view() });
    } catch (e) {
      return send(res, 502, { error: `${e.message}.`.replace(/\.\.$/, "."), ...view() });
    }
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 400, { error: "This request could not be read." });
    else res.end();
  }
});

await mkdir(join(ROOT, "data"), { recursive: true });
await deployer.start();
await deployer.repair().catch((e) => console.error("repair:", e.message));
try {
  releases.tag = JSON.parse(await readFile(RELEASES, "utf8")).find((x) => !x.prerelease)?.tag_name ?? "";
  releases.at = (await stat(RELEASES)).mtime.toISOString();
} catch { /* first start */ }
server.listen(PORT, "127.0.0.1", () => console.log(`rekko-site on 127.0.0.1:${PORT}`));

const every = (ms, name, job) => {
  const tick = () => job().catch((e) => console.error(`${name}:`, e.message)).finally(() => setTimeout(tick, ms));
  void tick();
};
every(60_000, "check", () => deployer.check());
every(10 * 60_000, "releases", refreshReleases);
