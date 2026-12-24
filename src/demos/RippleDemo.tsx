/* Ondes de clic, et la règle « trois clics au même endroit ». */
import { createSignal, For, onCleanup } from "solid-js";
import { useSite } from "../lib/site.tsx";
import { hit } from "../lib/sound.ts";
import { EditorWindow } from "../sim/Desk.tsx";
import { COLOURS } from "../sim/state.ts";

export default function RippleDemo() {
  const { l } = useSite();
  let box!: HTMLDivElement;
  const [colour, setColour] = createSignal(COLOURS[0]);
  const [rings, setRings] = createSignal<{ id: number; x: number; y: number }[]>([]);
  const [zoom, setZoom] = createSignal<{ x: number; y: number } | null>(null);
  let recent: { x: number; y: number; t: number }[] = [];
  let out = 0;
  onCleanup(() => clearTimeout(out));
  const tap = (e: PointerEvent) => {
    const r = box.getBoundingClientRect();
    // On remonte au point de l'image d'origine, même pendant un zoom.
    const z = zoom();
    const k = z ? 2 : 1;
    const o = z ? { x: Math.min(0, Math.max(r.width - r.width * k, r.width / 2 - z.x * k)), y: Math.min(0, Math.max(r.height - r.height * k, r.height / 2 - z.y * k)) } : { x: 0, y: 0 };
    const x = (e.clientX - r.left - o.x) / k;
    const y = (e.clientY - r.top - o.y) / k;
    const id = performance.now();
    hit("down");
    setRings((a) => [...a.slice(-8), { id, x, y }]);
    setTimeout(() => setRings((a) => a.filter((q) => q.id !== id)), 900);
    recent = [...recent.filter((q) => id - q.t < 2600 && Math.hypot(q.x - x, q.y - y) < 60), { x, y, t: id }];
    if (recent.length >= 3) setZoom({ x, y });
    clearTimeout(out);
    out = window.setTimeout(() => { setZoom(null); recent = []; }, 2600);
  };
  const move = () => {
    const z = zoom();
    if (!z || !box) return "none";
    const w = box.clientWidth;
    const h = box.clientHeight;
    return `translate(${Math.min(0, Math.max(-w, w / 2 - z.x * 2))}px, ${Math.min(0, Math.max(-h, h / 2 - z.y * 2))}px) scale(2)`;
  };
  return (
    <div class="ripple">
      <div class="ripple-pad" ref={box} onPointerDown={tap} role="img" aria-label={l("Zone où cliquer pour voir les ondes", "Click here to see the ripples")}>
        <div class="cam-move" style={{ transform: move() }}>
          <EditorWindow />
          <For each={rings()}>{(r) => <span class="wave-ring" style={{ left: `${r.x}px`, top: `${r.y}px`, "--c": colour() }} />}</For>
        </div>
      </div>
      <div class="ripple-tools">
        <p>{l("Cliquez dans l'image. Trois clics au même endroit déclenchent aussi le zoom.", "Click in the picture. Three clicks in one place also trigger the zoom.")}</p>
        <div class="dots" role="radiogroup" aria-label={l("Couleur des ondes", "Ripple colour")}>
          <For each={COLOURS}>{(c) => <button type="button" role="radio" aria-checked={colour() === c} aria-label={c} classList={{ on: colour() === c }} style={{ background: c }} onClick={() => setColour(c)} />}</For>
        </div>
      </div>
    </div>
  );
}
