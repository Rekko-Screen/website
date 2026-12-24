/* L'écran que Rekko enregistre dans la simulation : un éditeur, la bulle de la
   caméra, le cadre rouge, les traits dessinés et le compte à rebours. */
import { For, onCleanup, onMount, Show } from "solid-js";
import Bubble from "../components/Bubble.tsx";
import { CODE, TERMINAL } from "../data/demoCode.ts";
import type { Sim, Stroke } from "./state.ts";

/** Trace un trait comme Rekko : stylo, cercle ou flèche à 28°. */
export function strokePath(k: Stroke, w = 6): string {
  const a = k.pts[0];
  const b = k.pts[k.pts.length - 1];
  if (!a || !b) return "";
  if (k.tool === "pen") return "M" + k.pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L") + (k.pts.length === 1 ? "l.01 0" : "");
  if (k.tool === "circle") {
    const rx = Math.max(Math.abs(b[0] - a[0]) / 2, 0.01);
    const ry = Math.max(Math.abs(b[1] - a[1]) / 2, 0.01);
    const x = Math.min(a[0], b[0]);
    const y = (a[1] + b[1]) / 2;
    return `M${x} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`;
  }
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let p = `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
  if (len >= 1) {
    const head = Math.min(w * 4.5, len * 0.5);
    const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    for (const side of [1, -1]) {
      const [c, n] = [0.883, 0.469 * side];
      p += `M${b[0]} ${b[1]}L${b[0] - (ux * c - uy * n) * head} ${b[1] - (uy * c + ux * n) * head}`;
    }
  }
  return p;
}

export function EditorWindow() {
  return (
    <div class="ed">
      <div class="ed-bar"><i /><i /><i /><span>main.rs</span></div>
      <div class="ed-body">
        <pre><For each={CODE}>{(line, i) => <div><b>{i() + 1}</b><For each={line}>{([t, k]) => <span class={k}>{t}</span>}</For></div>}</For></pre>
      </div>
      <pre class="ed-term"><For each={TERMINAL}>{(t) => <div>{t}</div>}</For></pre>
    </div>
  );
}

export default function Desk(props: { sim: Sim; width: number; height: number }) {
  const { s, set } = props.sim;
  let box!: HTMLDivElement;
  let down = false;
  let origin: [number, number] = [0, 0];

  const at = (e: PointerEvent): [number, number] => {
    const r = box.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * props.width, ((e.clientY - r.top) / r.height) * props.height];
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button, .bubble")) return;
    if (!s.drawing && !s.snip) return;
    e.preventDefault();
    down = true;
    box.setPointerCapture(e.pointerId);
    origin = at(e);
    if (s.drawing) set("strokes", (l) => [...l, { tool: s.tool, pts: [origin] }]);
  };
  const onMove = (e: PointerEvent) => {
    if (!down) return;
    const p = at(e);
    if (s.drawing) set("strokes", s.strokes.length - 1, "pts", (pts) => (s.tool === "pen" ? [...pts, p] : [pts[0], p]));
    else set("area", [Math.min(origin[0], p[0]) / props.width, Math.min(origin[1], p[1]) / props.height, Math.abs(p[0] - origin[0]) / props.width, Math.abs(p[1] - origin[1]) / props.height]);
  };
  const onUp = () => {
    if (!down) return;
    down = false;
    if (s.snip && s.area[2] > 0.06 && s.area[3] > 0.06) set({ snip: false, source: "area", view: "home" });
  };
  const key = (e: KeyboardEvent) => {
    if (!s.drawing || s.view !== "desk" || (e.target as HTMLElement).closest("input, textarea")) return;
    const k = e.key.toLowerCase();
    const tool = ({ 1: "pen", 2: "circle", 3: "arrow" } as Record<string, Stroke["tool"]>)[k];
    if (tool) set("tool", tool);
    else if (k === "z" && (e.ctrlKey || e.metaKey)) set("strokes", (l) => l.slice(0, -1));
    else if (k === "delete") set("strokes", []);
    else if (k === "escape") set({ drawing: false, view: "home" });
    else return;
    e.preventDefault();
  };
  onMount(() => {
    addEventListener("keydown", key);
    onCleanup(() => removeEventListener("keydown", key));
  });
  const px = () => ({ left: `${s.area[0] * 100}%`, top: `${s.area[1] * 100}%`, width: `${s.area[2] * 100}%`, height: `${s.area[3] * 100}%` });

  return (
    <div class="desk" ref={box} classList={{ drawing: s.drawing, snip: s.snip }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} data-g="desk">
      <EditorWindow />
      <Show when={s.source === "area" || s.snip}>
        <div class="frame-red" classList={{ live: s.snip }} style={px()}><span>{Math.round(s.area[2] * 1920)} × {Math.round(s.area[3] * 1080)}</span></div>
      </Show>
      <svg class="ink" viewBox={`0 0 ${props.width} ${props.height}`} aria-hidden="true">
        <For each={s.strokes}>{(k) => <path d={strokePath(k)} />}</For>
      </svg>
      <Show when={s.cam && !s.snip}>
        <Bubble corner={s.corner} size={s.size} bg={s.bg} moved={s.moved} onMove={(p) => set("moved", p)} />
      </Show>
      <Show when={s.drawing}>
        <div class="desk-hint"><b>{{ pen: "Pen", circle: "Circle", arrow: "Arrow" }[s.tool]}</b>
          <For each={[["pen", "1 Pen"], ["circle", "2 Circle"], ["arrow", "3 Arrow"]] as const}>{([t, n]) => <button type="button" classList={{ on: s.tool === t }} data-g={`tool:${t}`} onClick={() => set("tool", t)}>{n}</button>}</For>
          <button type="button" data-g="undo" onClick={() => set("strokes", (l) => l.slice(0, -1))}>Ctrl+Z Undo</button>
          <button type="button" data-g="clear" onClick={() => set("strokes", [])}>Delete Clear</button>
          <button type="button" data-g="esc" onClick={() => set({ drawing: false, view: "home" })}>Esc Done</button>
        </div>
      </Show>
      <Show when={s.snip}><div class="desk-hint">Drag to select an area</div></Show>
      <Show when={!s.drawing && !s.snip}>
        <button type="button" class="desk-back" data-g="desk-back" onClick={() => set("view", "home")}>Back to Rekko</button>
      </Show>
    </div>
  );
}
