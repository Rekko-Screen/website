/* npm run sync : reprend sur GitHub la dernière version et le journal, pour que le
   site soit juste même si l'API de GitHub ne répond pas au visiteur. */
import { writeFile } from "node:fs/promises";
import { loadEnv } from "vite";

const env = loadEnv("production", process.cwd(), "");
const repo = env.VITE_REPO;
const headers = { Accept: "application/vnd.github+json", ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) };
const get = async (url) => {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${url} a répondu ${r.status}`);
  return r;
};
const rel = await (await get(`https://api.github.com/repos/${repo}/releases/latest`)).json();
await writeFile("src/data/release.json", JSON.stringify({ tag_name: rel.tag_name, published_at: rel.published_at, prerelease: rel.prerelease, draft: false, assets: rel.assets.map((a) => ({ name: a.name, size: a.size, digest: a.digest })) }, null, 2) + "\n");

const text = await (await get(`https://raw.githubusercontent.com/${repo}/HEAD/CHANGELOG.md`)).text();
const list = [...text.matchAll(/^## \[([\d.]+)\](?: - (\d{4}-\d\d-\d\d))?\n([\s\S]*?)(?=^## \[|(?![\s\S]))/gm)].map((m) => ({ version: m[1], date: m[2] ?? "", body: m[3].trim() }));
if (!list.length) throw new Error("Journal vide : le format a changé ?");
await writeFile("src/data/changelog.json", JSON.stringify(list, null, 1) + "\n");
console.log(`${rel.tag_name}, ${rel.assets.length} fichiers, ${list.length} versions dans le journal.`);
