import type { RouteSectionProps } from "@solidjs/router";
import { createEffect, createSignal, onCleanup, onMount, Show, Suspense } from "solid-js";
import Footer from "./components/Footer.tsx";
import Header from "./components/Header.tsx";
import { BETA, pageRoot, setShotAt, setStage, stage, theme, useSite } from "./lib/site.tsx";
import { hit, mood } from "./lib/sound.ts";

/** Le cadre du site : la scène 3D reste, seules les pages changent. */
export default function App(props: RouteSectionProps) {
  let canvas!: HTMLCanvasElement;
  const [flat, setFlat] = createSignal(false);
  const { l } = useSite();

  onMount(async () => {
    try {
      const { Stage } = await import("./stage/Stage.ts");
      const s = new Stage(canvas, theme());
      let last = "";
      s.onShot = (name, index, progress) => {
        mood(progress);
        document.documentElement.classList.toggle("is-red", name === "dive");
        document.documentElement.dataset.shot = name;
        if (name === last) return;
        if (last) hit("scene");
        last = name;
        setShotAt({ name, index, progress });
      };
      setStage(s);
      if (import.meta.env.DEV) (window as { __stage?: unknown }).__stage = s;
      const root = pageRoot();
      if (root) s.scan(root);
    } catch {
      setFlat(true);
    }
  });
  /* Les textes des chapitres s'effacent en quittant leur place, pour laisser la 3D nue. */
  const fade = () => {
    const H = innerHeight;
    const low = innerWidth / H < 0.95;
    const soft = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
    for (const el of document.querySelectorAll<HTMLElement>(".journey .scene:not(.hero) .scene-text, .outro .scene-text")) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -80 || r.top > H + 80) continue;
      const c = low ? r.bottom / H : (r.top + r.height / 2) / H;
      if (el.closest(".outro")) {
        // Le texte de fin attend d'être au-dessus du bouton qui se lève.
        el.style.opacity = String(1 - soft(0.24, 0.5, r.top / H));
        continue;
      }
      el.style.opacity = String(low ? soft(0.5, 0.8, c) : soft(0.14, 0.36, c) * (1 - soft(0.68, 0.92, c)));
    }
  };
  onMount(() => {
    addEventListener("scroll", fade, { passive: true });
    onCleanup(() => removeEventListener("scroll", fade));
  });
  createEffect(() => {
    stage()?.setLabels([
      l("Réglages", "Settings"), l("Mixeur audio", "Sound mixer"), l("Copie éditée", "Edited copy"),
      l("Bibliothèque", "Library"), l("Mises à jour", "Updates"), "Windows", "Linux", "macOS",
    ]);
  });

  return (
    <div class="app" classList={{ flat: flat() }}>
      <a class="skip" href="#content" onClick={(e) => { e.preventDefault(); pageRoot()?.focus(); }}>
        {l("Aller au contenu", "Skip to content")}
      </a>
      <div class="backdrop" aria-hidden="true" />
      <canvas class="stage" ref={canvas} aria-hidden="true" />
      <div class="floor" aria-hidden="true" />
      <Header />
      <Show when={BETA}>
        <p class="staging">{l("Site de préproduction. Les téléchargements pointent vers la bêta quand il y en a une.", "Staging site. Downloads point to the beta when there is one.")}</p>
      </Show>
      <main id="content" tabIndex={-1}>
        <Suspense fallback={<div class="loading" />}>{props.children}</Suspense>
      </main>
      <Footer />
    </div>
  );
}
