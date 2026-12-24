/* Dessiner sur l'écran, avec les mêmes touches que dans Rekko. */
import { createSignal, For, onCleanup, onMount } from "solid-js";
import { useSite } from "../lib/site.tsx";
import { EditorWindow, strokePath } from "../sim/Desk.tsx";
import type { Stroke } from "../sim/state.ts";

export default function DrawDemo() {
  const { l } = useSite();
  let box!: HTMLDivElement;
  const [tool, setTool] = createSignal<Stroke["tool"]>("arrow");
  const [strokes, setStrokes] = createSignal<Stroke[]>([
    { tool: "circle", pts: [[92, 258], [470, 318]] },
    { tool: "arrow", pts: [[700, 150], [488, 266]] },
  ]);
  let down = false;
  const at = (e: PointerEvent): [number, number] => { const r = box.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1000, ((e.clientY - r.top) / r.width) * 1000]; };
  const undo = () => setStrokes((s) => s.slice(0, -1));
  const key = (e: KeyboardEvent) => {
    const t = ({ 1: "pen", 2: "circle", 3: "arrow" } as Record<string, Stroke["tool"]>)[e.key];
    if (t) setTool(t);
    else if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey)) undo();
    else if (e.key === "Delete") setStrokes([]);
    else return;
    e.preventDefault();
  };
  onMount(() => { box.addEventListener("keydown", key); onCleanup(() => box.removeEventListener("keydown", key)); });
  return (
    <div class="drawdemo">
      <div class="drawdemo-screen" ref={box} tabIndex={0} aria-label={l("Zone de dessin", "Drawing area")}
        onPointerDown={(e) => { down = true; box.focus({ preventScroll: true }); box.setPointerCapture(e.pointerId); setStrokes((s) => [...s, { tool: tool(), pts: [at(e)] }]); }}
        onPointerMove={(e) => { if (!down) return; const p = at(e); setStrokes((s) => { const k = s[s.length - 1]; return [...s.slice(0, -1), { ...k, pts: k.tool === "pen" ? [...k.pts, p] : [k.pts[0], p] }]; }); }}
        onPointerUp={() => (down = false)} onPointerCancel={() => (down = false)}>
        <EditorWindow />
        <svg class="ink" viewBox="0 0 1000 560" preserveAspectRatio="xMinYMin meet" aria-hidden="true"><For each={strokes()}>{(k) => <path d={strokePath(k)} />}</For></svg>
      </div>
      <div class="drawdemo-tools">
        <For each={[["pen", "1", l("Stylo", "Pen")], ["circle", "2", l("Cercle", "Circle")], ["arrow", "3", l("Flèche", "Arrow")]] as const}>{([t, n, name]) => <button type="button" aria-pressed={tool() === t} onClick={() => setTool(t)}><kbd>{n}</kbd>{name}</button>}</For>
        <button type="button" onClick={undo}><kbd>Ctrl+Z</kbd>{l("Annuler", "Undo")}</button>
        <button type="button" onClick={() => setStrokes([])}><kbd>Delete</kbd>{l("Tout effacer", "Wipe")}</button>
      </div>
    </div>
  );
}
