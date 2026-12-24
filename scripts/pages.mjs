/* Après la construction : une vraie page HTML par adresse, dans les deux langues,
   avec son titre, sa description et ses liens hreflang. Le site marche ainsi sur
   n'importe quel hébergement statique, sans règle de réécriture. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { loadEnv, runnerImport } from "vite";

const [dir = "dist", mode = "production"] = process.argv.slice(2);
const env = loadEnv(mode, process.cwd(), "");
const site = env.VITE_SITE_URL.replace(/\/$/, "");
const beta = env.VITE_CHANNEL === "beta";
const base = JSON.parse(await readFile("src/data/pages.json", "utf8"));
const { module } = await runnerImport("./src/data/tutorials.ts");

const pages = Object.entries(base).map(([path, m]) => ({ path, ...m }));
for (const t of module.TUTORIALS) pages.push({ path: `/tutorials/${t.slug}`, title: t.title.map((x) => `${x} | Rekko`), description: t.lead });

const shell = await readFile(join(dir, "index.html"), "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const url = (lang, path) => site + (lang === "fr" ? "/fr" + (path === "/" ? "" : path) : path);

for (const p of pages)
  for (const [i, lang] of ["fr", "en"].entries()) {
    const head = [
      `<link rel="canonical" href="${url(lang, p.path)}" />`,
      `<link rel="alternate" hreflang="en" href="${url("en", p.path)}" />`,
      `<link rel="alternate" hreflang="fr" href="${url("fr", p.path)}" />`,
      `<link rel="alternate" hreflang="x-default" href="${url("en", p.path)}" />`,
      `<meta property="og:url" content="${url(lang, p.path)}" />`,
      `<meta property="og:description" content="${esc(p.description[i])}" />`,
      beta ? `<meta name="robots" content="noindex, nofollow" />` : "",
    ].join("\n    ");
    const html = shell
      .replace('<html lang="en"', `<html lang="${lang}"`)
      .replace(/<title>.*?<\/title>/, `<title>${esc(p.title[i])}</title>`)
      .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(p.description[i])}`)
      .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(p.title[i])}`)
      .replace("<!--head-->", head);
    const out = join(dir, lang === "fr" ? "fr" : "", p.path);
    await mkdir(out, { recursive: true });
    await writeFile(join(out, "index.html"), html);
  }
await writeFile(join(dir, "404.html"), shell.replace("<!--head-->", '<meta name="robots" content="noindex" />'));
await writeFile(join(dir, "robots.txt"), beta ? "User-agent: *\nDisallow: /\n" : `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
await writeFile(
  join(dir, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.flatMap((p) => ["en", "fr"].map((l) => `  <url><loc>${url(l, p.path)}</loc></url>`)).join("\n")}\n</urlset>\n`,
);
console.log(`${pages.length * 2} pages écrites dans ${dir}${beta ? " (bêta, non indexées)" : ""}`);
