/* Les quatre raccourcis : ils s'allument quand on les tape. */
import { createSignal, For, onCleanup, onMount } from "solid-js";
import { useSite } from "../lib/site.tsx";
import { hit } from "../lib/sound.ts";

export default function KeysDemo() {
  const { l } = useSite();
  const mac = /Mac/.test(navigator.userAgent);
  const [on, setOn] = createSignal("");
  const KEYS = [
    ["R", "Enregistrer et arrêter", "Record and stop"],
    ["P", "Capturer l'écran", "Take a screenshot"],
    ["D", "Dessiner sur l'écran", "Draw on the screen"],
    ["N", "Ouvrir les notes", "Open the notes"],
  ] as const;
  let off = 0;
  const flash = (k: string) => { hit("down"); setOn(k); clearTimeout(off); off = window.setTimeout(() => setOn(""), 700); };
  const key = (e: KeyboardEvent) => {
    const k = e.code.replace("Key", "");
    if (e.altKey && !e.ctrlKey && KEYS.some(([n]) => n === k)) { e.preventDefault(); flash(k); }
  };
  onMount(() => { addEventListener("keydown", key); onCleanup(() => { removeEventListener("keydown", key); clearTimeout(off); }); });
  return (
    <div class="keys"><For each={KEYS}>{([k, fr, en]) => (
      <button type="button" class="combo" classList={{ on: on() === k }} onClick={() => flash(k)}><span><kbd>{mac ? "Option" : "Alt"}</kbd><kbd>{k}</kbd></span>{l(fr, en)}</button>
    )}</For></div>
  );
}
