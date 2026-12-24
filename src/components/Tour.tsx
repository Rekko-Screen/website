/* Une liste à gauche, la capture à droite qui va chercher la zone choisie. */
import { createSignal, For, type JSX } from "solid-js";
import Capture, { type Rect } from "./Capture.tsx";
export type Stop = { name: string; text: JSX.Element; shot: string; focus?: Rect; alt: string; icon?: () => JSX.Element };
export default function Tour(props: { stops: Stop[]; ratio?: number }) {
  const [at, setAt] = createSignal(0);
  return (
    <div class="tour">
      <div class="tour-list">
        <For each={props.stops}>{(s, i) => (
          <div classList={{ on: at() === i() }}>
            <button type="button" aria-expanded={at() === i()} onClick={() => setAt(i())}>{s.icon?.()}{s.name}</button>
            <div class="fold"><div>{s.text}</div></div>
          </div>
        )}</For>
      </div>
      <Capture name={props.stops[at()].shot} focus={props.stops[at()].focus} ring={!!props.stops[at()].focus} alt={props.stops[at()].alt} ratio={props.ratio ?? 1.5} />
    </div>
  );
}
