import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, scryptSync } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const ORIGIN = "https://staging.rekkoscreen.com";
const root = mkdtempSync(join(tmpdir(), "rekko-admin-"));
let service;
let base;
const post = (name, body = {}, headers = {}) => fetch(`${base}/api/${name}`, { method: "POST", body: JSON.stringify(body), headers: { Origin: ORIGIN, ...headers } });

before(async () => {
  const port = await new Promise((ok) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); });
  base = `http://127.0.0.1:${port}/admin`;
  const salt = randomBytes(16);
  service = spawn(process.execPath, [fileURLToPath(new URL("index.mjs", import.meta.url))], {
    env: { SITE_ROOT: root, PORT: port, HTTPS_PORT: 1, BUILD_SOURCE: "http://127.0.0.1:1", ADMIN_PASSWORD_HASH: `${salt.toString("hex")}:${scryptSync("right", salt, 64).toString("hex")}`, SESSION_SECRET: randomBytes(32).toString("hex") },
    stdio: ["ignore", "pipe", "ignore"],
  });
  await new Promise((ok, no) => { service.stdout.once("data", ok); service.once("exit", () => no(new Error("the service stopped"))); });
});
after(() => { service.kill(); rmSync(root, { recursive: true, force: true }); });

test("the page is served with strict headers", async () => {
  const r = await fetch(base);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("content-security-policy"), /default-src 'none'/);
  assert.match(r.headers.get("x-robots-tag"), /noindex/);
});
test("nothing works without signing in", async () => {
  for (const path of ["state", "checks"]) assert.equal((await fetch(`${base}/api/${path}`)).status, 401);
  for (const name of ["publish", "check", "reinstall", "releases", "auto"]) assert.equal((await post(name)).status, 401);
  assert.equal((await fetch(`${base}/api/state`, { headers: { Cookie: `__Host-rekko=${Date.now() + 1e9}.forged` } })).status, 401);
});
test("signing in opens a session that other sites cannot use", async () => {
  const r = await post("sign-in", { password: "right" });
  assert.equal(r.status, 200);
  const set = r.headers.get("set-cookie");
  for (const word of ["HttpOnly", "Secure", "SameSite=Strict"]) assert.ok(set.includes(word));
  const Cookie = set.split(";")[0];
  assert.equal((await fetch(`${base}/api/state`, { headers: { Cookie } })).status, 200);
  assert.equal((await post("auto", { on: true }, { Cookie, Origin: "https://example.com" })).status, 403);
  assert.equal((await (await post("auto", { on: true }, { Cookie })).json()).autoPublish, true);
  assert.equal((await post("constructor", {}, { Cookie })).status, 404);
  const empty = await post("publish", {}, { Cookie });
  assert.equal(empty.status, 502);
  assert.match((await empty.json()).error, /nothing on the preview/);
});
test("too many wrong passwords block that address only", async () => {
  const from = { "X-Real-IP": "192.0.2.1" };
  for (let i = 0; i < 8; i++) assert.equal((await post("sign-in", { password: "wrong" }, from)).status, 401);
  assert.equal((await post("sign-in", { password: "right" }, from)).status, 429);
  assert.equal((await post("sign-in", { password: "right" }, { "X-Real-IP": "192.0.2.2" })).status, 200);
});
