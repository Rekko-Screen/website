/* Le film de présentation, avec ses moments. */
import { createSignal, For, Show } from "solid-js";
import { asset, useSite } from "../lib/site.tsx";
import * as I from "./icons.tsx";

const MARKS: [number, string, string][] = [
  [0, "Un clic, ça enregistre", "One click, it records"],
  [28, "Choisir son cadre", "Choosing the frame"],
  [36, "La voix et le son de l'ordinateur", "Voice and computer sound"],
  [43, "La bulle caméra", "The camera bubble"],
  [48, "Dessiner pendant qu'on parle", "Drawing while you talk"],
  [55, "La copie éditée se prépare", "The edited copy in the making"],
  [59, "Zoom et ondes de clic", "Zoom and click ripples"],
  [64, "Couper le silence", "Cutting the silence"],
  [68, "L'original et sa copie", "The original and its copy"],
];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function Film() {
  const { l } = useSite();
  let v!: HTMLVideoElement;
  const [on, setOn] = createSignal(false);
  const [now, setNow] = createSignal(0);
  const go = (t: number) => { v.currentTime = t; void v.play(); setOn(true); };
  const at = () => { let i = 0; while (i < MARKS.length - 1 && now() >= MARKS[i + 1][0]) i++; return on() ? i : -1; };
  return (
    <div class="film">
      <div class="film-frame">
        <video ref={v} src={asset("film/rekko-film.mp4")} poster={asset("film/poster.jpg")} preload="metadata" playsinline controls={on()} onTimeUpdate={() => setNow(v.currentTime)} onPlay={() => setOn(true)} />
        <Show when={!on()}><button type="button" class="film-play" onClick={() => go(0)} aria-label={l("Lire le film, 1 min 30", "Play the film, 1 min 30")}><I.Play size={34} /></button></Show>
      </div>
      <ol class="film-marks"><For each={MARKS}>{([t, fr, en], i) => <li><button type="button" classList={{ on: at() === i() }} onClick={() => go(t)}><time>{mmss(t)}</time>{l(fr, en)}</button></li>}</For></ol>
    </div>
  );
}
