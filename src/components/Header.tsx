import { useLocation } from "@solidjs/router";
import { createEffect, createSignal, For, on, onCleanup, onMount, Show } from "solid-js";
import { asset, Go, shotAt, theme, toggleTheme, useSite } from "../lib/site.tsx";
import { hit, soundOn, toggleSound } from "../lib/sound.ts";
import * as I from "./icons.tsx";

export const NAV: [path: string, fr: string, en: string][] = [
  ["/features", "Fonctionnalités", "Features"],
  ["/edited-copy", "Copie éditée", "Edited copy"],
  ["/tutorials", "Tutoriels", "Tutorials"],
  ["/how-it-works", "Fonctionnement", "How it works"],
  ["/releases", "Nouveautés", "What's new"],
  ["/help", "Aide", "Help"],
];

export default function Header() {
  const { l, lang, here, switchLang } = useSite();
  const loc = useLocation();
  const [solid, setSolid] = createSignal(false);
  const [open, setOpen] = createSignal(false);
  let burger!: HTMLButtonElement;

  const look = () => {
    const sheet = document.elementsFromPoint(innerWidth / 2, 60).some((e) => e.closest("[data-sheet], .footer"));
    setSolid(sheet);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open()) {
      setOpen(false);
      burger.focus();
    }
  };
  // Écran élargi (tablette tournée) : le bouton du menu disparaît, le menu doit se fermer avec lui.
  const wide = matchMedia("(min-width: 1221px)");
  const widen = () => wide.matches && setOpen(false);
  onMount(() => {
    addEventListener("scroll", look, { passive: true });
    addEventListener("keydown", key);
    wide.addEventListener("change", widen);
    onCleanup(() => {
      removeEventListener("scroll", look);
      removeEventListener("keydown", key);
      wide.removeEventListener("change", widen);
    });
  });
  createEffect(on(() => loc.pathname, () => {
    setOpen(false);
    setTimeout(look, 80);
  }));
  createEffect(() => document.documentElement.classList.toggle("locked", open()));

  // Le menu reste hors de l'en-tête : le flou de .header.solid (backdrop-filter) l'enfermerait dans ses 68 px.
  return (
    <>
      <header class="header" classList={{ solid: solid(), open: open() }}>
        <Go href="/" class="brand" onClick={() => setOpen(false)} aria-label={l("Rekko, accueil", "Rekko, home")}>
          <img src={asset(shotAt().name === "dive" && !solid() && !open() ? "logo/rekko-logo-horizontal-mono-white.svg" : `logo/rekko-logo-symbol-horizontal-for-${theme()}-bg.svg`)} alt="Rekko" width="118" height="36" />
        </Go>
        <nav class="nav" aria-label={l("Navigation principale", "Main navigation")}>
          <For each={NAV}>
            {([path, fr, en]) => (
              <Go href={path} aria-current={here().startsWith(path) ? "page" : undefined}>{l(fr, en)}</Go>
            )}
          </For>
        </nav>
        <div class="tools">
          <button type="button" class="tool sound" aria-pressed={soundOn()} onClick={toggleSound} title={soundOn() ? l("Couper le son", "Mute") : l("Activer le son", "Sound on")} aria-label={soundOn() ? l("Couper le son", "Mute") : l("Activer le son", "Sound on")}>
            <span class="eq" aria-hidden="true"><b /><b /><b /><b /><b /></span>
          </button>
          <button type="button" class="tool lang" onClick={switchLang} title={l("Switch to English", "Passer en français")} aria-label={l("FR/EN, switch to English", "FR/EN, passer en français")}>
            <span classList={{ on: lang() === "fr" }}>FR</span><i>/</i><span classList={{ on: lang() === "en" }}>EN</span>
          </button>
          <button type="button" class="tool" onClick={() => { toggleTheme(); hit("up"); }} title={theme() === "dark" ? l("Thème clair", "Light theme") : l("Thème sombre", "Dark theme")} aria-label={theme() === "dark" ? l("Thème clair", "Light theme") : l("Thème sombre", "Dark theme")}>
            <Show when={theme() === "dark"} fallback={<I.Moon />}><I.Sun /></Show>
          </button>
          <Go href="/download" class="btn small red cta">{l("Télécharger", "Download")}</Go>
          <button type="button" class="tool burger" ref={burger} aria-expanded={open()} aria-controls="menu" onClick={() => setOpen(!open())} aria-label={open() ? l("Fermer le menu", "Close menu") : l("Ouvrir le menu", "Open menu")}>
            <Show when={open()} fallback={<I.Menu size={22} />}><I.Close size={22} /></Show>
          </button>
        </div>
      </header>
      <Show when={open()}>
        <nav class="menu" id="menu" aria-label="Menu">
          <For each={NAV}>{([path, fr, en]) => <Go href={path} onClick={() => setOpen(false)}>{l(fr, en)}</Go>}</For>
          <Go href="/download" class="btn red" onClick={() => setOpen(false)}>{l("Télécharger Rekko", "Download Rekko")}</Go>
        </nav>
      </Show>
    </>
  );
}
