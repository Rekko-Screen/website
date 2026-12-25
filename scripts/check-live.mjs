/* Looks at rekkoscreen.com from outside: pages, redirects, headers, certificate and downloads. */
import { connect } from "node:tls";

const SITE = "https://rekkoscreen.com";
const problems = [];
const get = async (url, options = {}) => {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000), ...options });
      if (r.status < 500 || i === 2) return r;
    } catch (e) {
      if (i === 2) return { status: `no answer (${e.message})`, headers: new Headers(), text: async () => "", json: async () => [] };
    }
    await new Promise((ok) => setTimeout(ok, 3000));
  }
};
const expect = (ok, text) => { console.log(`${ok ? "ok  " : "FAIL"} ${text}`); if (!ok) problems.push(text); };

const map = await (await get(`${SITE}/sitemap.xml`)).text();
const pages = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
expect(pages.length >= 16, `sitemap lists ${pages.length} pages`);
await Promise.all(pages.map(async (url) => { const { status } = await get(url); expect(status === 200, `${url} answers ${status}`); }));

const home = await get(SITE);
expect(/<title>[^<]*Rekko/.test(await home.text()), "the home page is the Rekko site");
expect(home.headers.has("strict-transport-security"), "browsers are told to use HTTPS");
expect((await get(`${SITE}/no-such-page`)).status === 404, "an unknown page answers 404");
for (const from of ["http://rekkoscreen.com/help", "https://www.rekkoscreen.com/help"])
  expect((await get(from, { redirect: "manual" })).headers.get("location") === `${SITE}/help`, `${from} leads to ${SITE}/help`);

const left = await new Promise((ok) => {
  const s = connect({ host: "rekkoscreen.com", port: 443, servername: "rekkoscreen.com" }, () => { ok((new Date(s.getPeerCertificate().valid_to) - Date.now()) / 86_400_000); s.destroy(); });
  s.on("error", () => ok(0));
});
expect(left > 14, `the certificate is valid for ${Math.floor(left)} more days`);

const releases = await (await get(`${SITE}/data/releases.json`)).json().catch(() => []);
const latest = releases.find((r) => !r.prerelease);
expect(!!latest?.assets.length, `latest Rekko release: ${latest?.tag_name}`);
await Promise.all((latest?.assets ?? []).map(async (a) => { const { status } = await get(a.browser_download_url, { method: "HEAD" }); expect(status === 200, `${a.name} answers ${status}`); }));

if (problems.length) { console.error(`\n${problems.length} problem(s)`); process.exit(1); }
