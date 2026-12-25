import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createDeployer } from "./deploy.mjs";

function pack(id, change = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), "rekko-build-"));
  for (const v of ["live", "preview"]) {
    for (const p of ["", "fr", "download", "features", "assets"]) mkdirSync(join(dir, v, p), { recursive: true });
    for (const p of ["index.html", "fr/index.html", "download/index.html", "features/index.html", "404.html"]) writeFileSync(join(dir, v, p), `<script src="/assets/a.js"></script>`);
    writeFileSync(join(dir, v, "assets/a.js"), id);
    writeFileSync(join(dir, v, "build.json"), JSON.stringify({ id }));
  }
  change(dir);
  execFileSync("tar", ["-C", dir, "-czf", join(dir, "x.tgz"), "live", "preview"]);
  const tar = readFileSync(join(dir, "x.tgz"));
  rmSync(dir, { recursive: true });
  return { tar, meta: { id, commit: "c", message: "m", author: "a", built: "b", run: "r", sha256: createHash("sha256").update(tar).digest("hex") } };
}
async function setup(t) {
  const root = mkdtempSync(join(tmpdir(), "rekko-root-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const world = { build: pack("aaaaaaa-1"), down: false };
  const get = async (url) => (url.includes("build.json") ? Response.json(world.build.meta) : new Response(world.build.tar));
  const probe = async () => { if (world.down) throw new Error("no answer"); };
  const d = createDeployer({ root, source: "https://x", fetch: get, probe });
  await d.start();
  const served = (name) => JSON.parse(readFileSync(join(root, "current", name, "build.json"), "utf8")).id;
  return { root, world, d, served, get, probe };
}

test("a build stops at the preview until it is published, and only two stay on disk", async (t) => {
  const { root, world, d, served } = await setup(t);
  assert.equal(await d.check(), true);
  assert.equal(served("preview"), "aaaaaaa-1");
  assert.throws(() => served("live"));
  await d.publish("aaaaaaa-1");
  assert.equal(served("live"), "aaaaaaa-1");
  assert.equal(await d.check(), false);
  for (const id of ["bbbbbbb-2", "ccccccc-3"]) { world.build = pack(id); await d.check(); }
  assert.deepEqual([served("live"), served("preview")], ["aaaaaaa-1", "ccccccc-3"]);
  assert.equal(readdirSync(join(root, "builds")).length, 2);
  await assert.rejects(d.publish("bbbbbbb-2"), /newer build/);
  await d.publish("ccccccc-3");
  assert.equal(readdirSync(join(root, "builds")).length, 1);
});
test("a live site that does not answer goes back to the build before", async (t) => {
  const { world, d, served } = await setup(t);
  await d.check(); await d.publish();
  world.build = pack("bbbbbbb-2"); await d.check();
  world.down = true;
  await assert.rejects(d.publish(), /no answer/);
  assert.equal(served("live"), "aaaaaaa-1");
  assert.equal(d.state.live.id, "aaaaaaa-1");
  assert.equal(d.state.log[0].ok, false);
});
test("damaged, incomplete or unsafe builds never reach the preview", async (t) => {
  const { root, world, d, served } = await setup(t);
  await d.check();
  const bad = pack("bbbbbbb-2"); bad.meta.sha256 = "0".repeat(64);
  const cases = [
    [bad, /checksum/],
    [pack("ccccccc-3", (x) => rmSync(join(x, "live/assets/a.js"))), /missing file/],
    [pack("ddddddd-4", (x) => symlinkSync("/etc/passwd", join(x, "live/leak"))), /other than files/],
  ];
  for (const [build, why] of cases) {
    world.build = build;
    await assert.rejects(d.check(), why);
    assert.equal(served("preview"), "aaaaaaa-1");
    assert.equal(readdirSync(join(root, "builds")).length, 1);
  }
  assert.equal(await d.check(), false, "a bad build is not downloaded again every minute");
});
test("automatic publishing, and state kept across a restart", async (t) => {
  const { root, world, d, served, get, probe } = await setup(t);
  await d.setAuto(true);
  await d.check();
  assert.equal(served("live"), "aaaaaaa-1");
  const again = createDeployer({ root, source: "https://x", fetch: get, probe });
  await again.start();
  assert.equal(again.state.autoPublish, true);
  world.build = pack("bbbbbbb-2");
  await again.check();
  assert.equal(served("live"), "bbbbbbb-2");
});
test("reinstalling the live build keeps both sites up", async (t) => {
  const { d, served } = await setup(t);
  await d.check(); await d.publish(); await d.check(true);
  assert.deepEqual([served("live"), served("preview")], ["aaaaaaa-1", "aaaaaaa-1"]);
});
