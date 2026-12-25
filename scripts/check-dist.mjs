/* npm run check:dist: reads the built pages the way a search engine or a shared link would. */
import { access, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const LIMIT_KB = 80; // compressed script and style needed before the first page shows
const problems = [];
for (const [dir, site, indexed] of [["dist", "https://rekkoscreen.com", true], ["dist-preview", "https://preview.rekkoscreen.com", false]]) {
  const bad = (page, text) => problems.push(`${dir}${page}: ${text}`);
  const map = await readFile(join(dir, "sitemap.xml"), "utf8");
  const urls = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  const listed = new Set(urls);
  if (urls.length < 16 || listed.size !== urls.length) bad("/sitemap.xml", `${urls.length} addresses, ${listed.size} different`);
  const built = (await readdir(dir, { recursive: true })).filter((f) => f.endsWith("index.html")).length;
  if (built !== urls.length) bad("/", `${built} pages built, ${urls.length} in the sitemap`);
  const seen = { title: new Map(), description: new Map() };
  for (const url of urls) {
    const path = url.slice(site.length) || "/";
    const html = await readFile(join(dir, path, "index.html"), "utf8").catch(() => "");
    if (!url.startsWith(site) || !html) { bad(path, "in the sitemap but not built"); continue; }
    const one = (re, what) => { const all = [...html.matchAll(re)]; if (all.length !== 1 || !all[0][1]) bad(path, `${all.length} ${what}`); return all[0]?.[1] ?? ""; };
    const french = /^\/fr(\/|$)/.test(path);
    if (one(/<html lang="(\w+)"/g, "languages") !== (french ? "fr" : "en")) bad(path, "wrong language");
    const found = { title: one(/<title>(.*?)<\/title>/g, "titles"), description: one(/<meta name="description" content="(.*?)"/g, "descriptions") };
    for (const [what, text] of Object.entries(found)) {
      const other = seen[what].get(text);
      if (other !== undefined) bad(path, `same ${what} as ${other}`);
      seen[what].set(text, path);
    }
    if (one(/<link rel="canonical" href="(.*?)"/g, "canonical links") !== url) bad(path, "canonical link to another page");
    for (const lang of ["en", "fr", "x-default"]) {
      const to = html.match(new RegExp(`hreflang="${lang}" href="(.*?)"`))?.[1];
      if (!listed.has(to)) bad(path, `${lang} version missing: ${to}`);
    }
    if (/name="robots" content="noindex/.test(html) === indexed) bad(path, indexed ? "hidden from search engines" : "open to search engines");
    if (html.includes("%VITE_") || html.includes("<!--head-->")) bad(path, "unfinished page");
    for (const [, file] of html.matchAll(/(?:src|href)="(\/[^"/][^"]*\.\w+)"/g)) await access(join(dir, file)).catch(() => bad(path, `missing file ${file}`));
  }
  const image = (await readFile(join(dir, "index.html"), "utf8")).match(/property="og:image" content="(.*?)"/)?.[1] ?? "";
  await access(join(dir, image.slice(site.length))).catch(() => bad("/", `missing share image ${image}`));
  const home = await readFile(join(dir, "index.html"), "utf8");
  let bytes = 0;
  for (const [, file] of home.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)) bytes += gzipSync(await readFile(join(dir, file))).length;
  console.log(`${dir}: ${urls.length} pages, first load ${Math.round(bytes / 1024)} KB (limit ${LIMIT_KB})`);
  if (bytes > LIMIT_KB * 1024) bad("/", `first load of ${Math.round(bytes / 1024)} KB is over ${LIMIT_KB} KB`);
}
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
