/* Langue, thème et scène, partagés par toutes les pages. */
import { A, useLocation, useNavigate, type AnchorProps } from "@solidjs/router";
import { createSignal, onMount, splitProps } from "solid-js";
import type { Stage, Theme } from "../stage/Stage.ts";
import type { ShotName } from "../stage/shots.ts";
import pages from "../data/pages.json";
import { recall, store } from "./prefs.ts";

export type Lang = "fr" | "en";
export const REPO = import.meta.env.VITE_REPO || "Rekko-Screen/rekko";
export const GITHUB = `https://github.com/${REPO}`;
/** Le code de ce site. */
export const SITE_CODE = "https://github.com/Rekko-Screen/website";
export const BETA = import.meta.env.VITE_CHANNEL === "beta";
/** Fichier du dossier public, quel que soit l'endroit où le site est posé. */
export const asset = (path: string) => import.meta.env.BASE_URL + path;

/* ---------- langue : l'anglais à la racine, le français sous /fr ---------- */

const strip = (path: string) => path.replace(/^\/fr(?=\/|$)/, "") || "/";
export const langOf = (path: string): Lang => (/^\/fr(\/|$)/.test(path) ? "fr" : "en");
export const pathIn = (lang: Lang, path: string) => {
  const p = strip(path);
  return lang === "fr" ? (p === "/" ? "/fr" : "/fr" + p) : p;
};

/** Apostrophes courbes et, en français, espaces insécables devant : ; ? ! ». */
function typo(text: string, lang: Lang) {
  const t = text.replace(/(\p{L})'(?=\p{L})/gu, "$1’");
  return lang === "fr" ? t.replace(/ ([:;?!»×])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) (?=(s|Mo|images|fois|secondes)\b)/g, "$1\u00a0") : t;
}

/** `l("texte français", "English text")` rend le texte de la langue affichée. */
export function useSite() {
  const loc = useLocation();
  const go = useNavigate();
  const lang = () => langOf(loc.pathname);
  const l = (fr: string, en: string) => typo(lang() === "fr" ? fr : en, lang());
  return {
    lang,
    l,
    /** Même chose pour un couple [français, anglais]. */
    t: (x: readonly [string, string]) => l(x[0], x[1]),
    here: () => strip(loc.pathname),
    to: (path: string) => pathIn(lang(), path),
    go: (path: string) => go(pathIn(lang(), path)),
    switchLang: () => {
      const next: Lang = lang() === "fr" ? "en" : "fr";
      store("lang", next);
      go(pathIn(next, loc.pathname), { scroll: false });
    },
  };
}

/** Première visite sur la page d'accueil : la langue du navigateur décide. */
export function preferredLang(): Lang {
  const saved = recall("lang");
  if (saved === "fr" || saved === "en") return saved;
  return /^fr/i.test(navigator.language || "") ? "fr" : "en";
}

/** Lien interne qui garde la langue. */
export function Go(props: AnchorProps) {
  const [own, rest] = splitProps(props, ["href"]);
  const { to } = useSite();
  return <A {...rest} href={to(own.href)} />;
}

/* ---------- thème ---------- */

const [theme, setThemeSignal] = createSignal<Theme>(document.documentElement.dataset.theme === "light" ? "light" : "dark");
export { theme };
export function toggleTheme() {
  const next: Theme = theme() === "dark" ? "light" : "dark";
  store("theme", next);
  document.documentElement.dataset.theme = next;
}
// L'attribut de la page fait foi : tout le reste (captures, scène) le suit.
new MutationObserver(() => {
  const next: Theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  if (next === theme()) return;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#111113" : "#f4f4f6");
  setThemeSignal(next);
  stage()?.setTheme(next);
}).observe(document.documentElement, { attributeFilter: ["data-theme"] });

/* ---------- scène ---------- */

const [stage, setStage] = createSignal<Stage>();
export { stage, setStage };
const [shotAt, setShotAt] = createSignal<{ name: ShotName; index: number; progress: number }>({ name: "hero", index: 0, progress: 0 });
export { shotAt, setShotAt };
export const pageRoot = () => document.querySelector<HTMLElement>("main");

type Pair = readonly [fr: string, en: string];
/** Titre, description et plan de caméra d'une page (textes dans data/pages.json). */
export function usePage(meta: keyof typeof pages | { title: Pair; description: Pair }) {
  const { lang, t } = useSite();
  const m = typeof meta === "string" ? (pages[meta] as unknown as { title: Pair; description: Pair }) : meta;
  onMount(() => {
    document.title = t(m.title);
    document.documentElement.lang = lang();
    document.querySelector('meta[name="description"]')?.setAttribute("content", t(m.description));
    requestAnimationFrame(() => {
      const root = pageRoot();
      if (root) stage()?.scan(root);
    });
  });
}
