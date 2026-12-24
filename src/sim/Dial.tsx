/* Le cercle du zoom : vide à 1,25×, plein à 3×, comme dans Settings → Tools. */
import { For } from "solid-js";
import { ZOOMS } from "./state.ts";

const MIN = 1.25;
const MAX = 3;
const R = 36;
const C = 2 * Math.PI * R;
const fill = (v: number) => Math.min(1, Math.max(0, (v - MIN) / (MAX - MIN)));
export const zoomName = (v: number) => [...ZOOMS].reverse().find(([z]) => v >= z - 1e-6)?.[1] ?? "Lowest";

export default function Dial(props: { value: number; set: (v: number) => void; label?: string }) {
  let svg!: SVGSVGElement;
  let drag = false;
  const snap = (v: number) => Math.round(Math.min(MAX, Math.max(MIN, v)) / 0.25) * 0.25;
  const pick = (e: PointerEvent) => {
    const b = svg.getBoundingClientRect();
    let turn = Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) / (2 * Math.PI);
    if (turn < 0) turn += 1;
    const before = fill(props.value);
    if (before > 0.75 && turn < 0.25) turn = 1;
    else if (before < 0.25 && turn > 0.75) turn = 0;
    props.set(snap(MIN + turn * (MAX - MIN)));
  };
  const knob = () => ({ x: 45 + R * Math.sin(fill(props.value) * 2 * Math.PI), y: 45 - R * Math.cos(fill(props.value) * 2 * Math.PI) });
  return (
    <div class="dial">
      <svg ref={svg} viewBox="0 0 90 90" role="slider" tabIndex={0} aria-label={props.label ?? "Zoom level"} aria-valuemin={MIN} aria-valuemax={MAX} aria-valuenow={props.value} aria-valuetext={`${zoomName(props.value)}, ${props.value}×`}
        onPointerDown={(e) => { drag = true; svg.setPointerCapture(e.pointerId); pick(e); }}
        onPointerMove={(e) => drag && pick(e)} onPointerUp={() => (drag = false)} onPointerCancel={() => (drag = false)}
        onKeyDown={(e) => {
          const d = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 }[e.key];
          if (d) props.set(snap(props.value + d));
          else if (e.key === "Home") props.set(MIN);
          else if (e.key === "End") props.set(MAX);
          else return;
          e.preventDefault();
        }}>
        <circle class="dial-track" cx="45" cy="45" r={R} />
        <circle class="dial-fill" cx="45" cy="45" r={R} stroke-dasharray={`${fill(props.value) * C} ${C}`} transform="rotate(-90 45 45)" />
        <circle class="dial-knob" cx={knob().x} cy={knob().y} r="6" />
        <text x="45" y="45" text-anchor="middle">{props.value}×</text>
        <text class="dial-name" x="45" y="57" text-anchor="middle">{zoomName(props.value)}</text>
      </svg>
      <div class="dial-marks"><For each={ZOOMS}>{([v, n]) => <button type="button" classList={{ on: props.value === v }} data-g={`zoom:${v}`} onClick={() => props.set(v)}>{n}</button>}</For></div>
    </div>
  );
}
