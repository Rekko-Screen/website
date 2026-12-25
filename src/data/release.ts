/* La dernière version publiée. Les données ci-dessous (0.31.0) servent tout de
   suite ; l'API de GitHub les remplace quand une version plus récente est sortie. */
import { createResource } from "solid-js";
import baked from "./release.json";
import { BETA, GITHUB, REPO } from "../lib/site.tsx";

export type OS = "windows" | "linux" | "macos";
export type Arch = "x64" | "x86" | "arm64" | "universal";
export type FileKind = "setup" | "msi" | "portable" | "deb" | "rpm" | "appimage" | "dmg";
export type ReleaseFile = { name: string; size: number; sha256?: string; url: string; os: OS; arch: Arch; kind: FileKind };
export type Release = { version: string; tag: string; date: string; prerelease: boolean; files: ReleaseFile[] };

/** Lit le système, le processeur et le format dans le nom du fichier. */
export function readName(name: string): Pick<ReleaseFile, "os" | "arch" | "kind"> | null {
  const arch = (name.match(/(?:^|_)(x64|x86|arm64|universal)(?=[_.])/)?.[1] ?? "") as Arch;
  if (!arch) return null;
  if (/_macos_/.test(name)) return name.endsWith(".dmg") ? { os: "macos", arch, kind: "dmg" } : null;
  if (/_linux_/.test(name)) {
    const kind = name.endsWith(".deb") ? "deb" : name.endsWith(".rpm") ? "rpm" : name.endsWith(".AppImage") ? "appimage" : name.endsWith("_portable.tar.gz") ? "portable" : null;
    return kind && { os: "linux", arch, kind };
  }
  const kind = name.endsWith("_Setup.exe") ? "setup" : name.endsWith(".msi") ? "msi" : name.endsWith("_portable.zip") ? "portable" : null;
  return kind && { os: "windows", arch, kind };
}

type Asset = { name: string; size: number; digest?: string | null; browser_download_url?: string };
type ApiRelease = { tag_name: string; published_at: string; prerelease: boolean; draft: boolean; body?: string | null; assets: Asset[] };

function shape(r: ApiRelease): Release {
  const files: ReleaseFile[] = [];
  for (const a of r.assets) {
    const info = readName(a.name);
    if (!info) continue;
    // Seuls les fichiers du dépôt officiel sont proposés.
    const own = `${GITHUB}/releases/download/`;
    const url = a.browser_download_url?.startsWith(own) ? a.browser_download_url : `${own}${r.tag_name}/${encodeURIComponent(a.name)}`;
    files.push({ ...info, name: a.name, size: a.size, sha256: a.digest?.replace(/^sha256:/, ""), url });
  }
  return { version: r.tag_name.replace(/^v/, ""), tag: r.tag_name, date: r.published_at, prerelease: r.prerelease, files };
}

export const FALLBACK: Release = shape(baked as ApiRelease);
export type Notes = { version: string; date: string; body: string; prerelease: boolean };

/** Notre serveur garde une copie à jour de la liste de GitHub, qui limite le nombre de demandes par visiteur. */
async function ownCopy(): Promise<ApiRelease[]> {
  const r = await fetch("/data/releases.json");
  if (!r.ok) throw new Error(String(r.status));
  const list = (await r.json()) as ApiRelease[];
  if (!Array.isArray(list) || !list.length) throw new Error("vide");
  return list;
}
async function fromGitHub(): Promise<ApiRelease[]> {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=30`, { headers: { Accept: "application/vnd.github+json" } });
  if (!r.ok) throw new Error(String(r.status));
  return (await r.json()) as ApiRelease[];
}

let pending: Promise<ApiRelease[]> | undefined;
/** Une seule requête par visite, gardée dix minutes. */
function fetchReleases(): Promise<ApiRelease[]> {
  return (pending ??= (async () => {
    const key = "rekko-releases";
    try {
      const c = JSON.parse(sessionStorage.getItem(key) ?? "null") as { at: number; list: ApiRelease[] } | null;
      if (c && Date.now() - c.at < 600_000) return c.list;
    } catch {
      /* pas de cache */
    }
    const list = (await ownCopy().catch(fromGitHub)).filter((x) => !x.draft);
    try {
      sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), list }));
    } catch {
      /* pas de cache */
    }
    return list;
  })());
}

/** Compare « 0.31.0 » et « 0.4.0 » comme des versions. */
export function newer(a: string, b: string) {
  const [x, y] = [a, b].map((v) => v.split(/[.-]/).map((n) => parseInt(n, 10) || 0));
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
}

async function latest(): Promise<Release> {
  try {
    const list = await fetchReleases();
    const stable = list.find((r) => !r.prerelease);
    const pick = (BETA ? list.find((r) => r.prerelease) : undefined) ?? stable;
    const rel = pick && shape(pick);
    return rel && rel.files.length ? rel : FALLBACK;
  } catch {
    return FALLBACK;
  }
}
const [release] = createResource(latest, { initialValue: FALLBACK });
/** Ne suspend jamais l'affichage : la version livrée avec le site d'abord. */
export const useRelease = () => () => release.latest ?? FALLBACK;

/** Notes publiées après la construction du site. */
export async function freshNotes(known: string): Promise<Notes[]> {
  try {
    return (await fetchReleases())
      .filter((r) => (BETA || !r.prerelease) && newer(r.tag_name.replace(/^v/, ""), known))
      .map((r) => ({ version: r.tag_name.replace(/^v/, ""), date: r.published_at.slice(0, 10), body: r.body ?? "", prerelease: r.prerelease }));
  } catch {
    return [];
  }
}

/* ---------- l'ordinateur du visiteur ---------- */

export type Machine = { os: OS | null; arch: Arch; mobile: boolean };
export function guessMachine(): Machine {
  const ua = navigator.userAgent;
  const touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  const mobile = /Android|iPhone|iPad|iPod|Mobile/.test(ua) || touchMac;
  const os: OS | null = mobile ? null : /Windows/.test(ua) ? "windows" : /Mac/.test(ua) ? "macos" : /Linux|X11|CrOS/.test(ua) ? "linux" : null;
  const arch: Arch = os === "macos" ? "universal" : /aarch64|arm64/i.test(ua) ? "arm64" : os === "windows" && !/Win64|x64|WOW64/.test(ua) ? "x86" : "x64";
  return { os, arch, mobile };
}
type UAData = { getHighEntropyValues?: (h: string[]) => Promise<{ architecture?: string; bitness?: string }> };
/** Le navigateur connaît parfois mieux le processeur (Windows sur ARM). */
export async function refineMachine(m: Machine): Promise<Machine> {
  const d = (navigator as { userAgentData?: UAData }).userAgentData;
  if (!d?.getHighEntropyValues || !m.os || m.os === "macos") return m;
  try {
    const v = await d.getHighEntropyValues(["architecture", "bitness"]);
    if (v.architecture === "arm") return { ...m, arch: "arm64" };
    if (v.architecture === "x86") return { ...m, arch: v.bitness === "32" && m.os === "windows" ? "x86" : "x64" };
  } catch {
    /* on garde la première idée */
  }
  return m;
}
export const bestFile = (r: Release, m: Machine) => {
  const want: FileKind = m.os === "macos" ? "dmg" : m.os === "linux" ? "deb" : "setup";
  return r.files.find((f) => f.os === m.os && f.arch === m.arch && f.kind === want);
};
export const megabytes = (n: number, lang: "fr" | "en") => {
  const v = n / 1048576;
  return `${v.toLocaleString(lang, { maximumFractionDigits: v < 20 ? 1 : 0 })} ${lang === "fr" ? "Mo" : "MB"}`;
};
export const OS_NAME: Record<OS, string> = { windows: "Windows", linux: "Linux", macos: "macOS" };
