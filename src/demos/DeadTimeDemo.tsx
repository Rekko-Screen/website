/* Temps morts : la même minute, avant et après. */
import { createMemo, createSignal, For } from "solid-js";
import { Row, Seg, Switch } from "../components/ui.tsx";
import { useSite } from "../lib/site.tsx";
import { clock } from "../sim/state.ts";

type Part = { s: number; kind: "voice" | "silence" | "wait"; fr: string; en: string };
const PARTS: Part[] = [
  { s: 9, kind: "voice", fr: "Vous parlez", en: "You speak" },
  { s: 4, kind: "silence", fr: "Silence", en: "Silence" },
  { s: 7, kind: "voice", fr: "Vous parlez", en: "You speak" },
  { s: 24, kind: "wait", fr: "Installation", en: "Install" },
  { s: 8, kind: "voice", fr: "Vous parlez", en: "You speak" },
  { s: 3, kind: "silence", fr: "Silence", en: "Silence" },
  { s: 5, kind: "voice", fr: "Vous parlez", en: "You speak" },
];
const bars = (n: number, seed: number) => Array.from({ length: n }, (_, i) => 0.2 + 0.8 * Math.abs(Math.sin(i * 1.7 + seed) * 0.6 + Math.sin(i * 0.61 + seed) * 0.4));

export default function DeadTimeDemo() {
  const { l } = useSite();
  const [pauses, setPauses] = createSignal(true);
  const [waits, setWaits] = createSignal(true);
  const [speed, setSpeed] = createSignal(4);
  const len = (p: Part) => (p.kind === "silence" && pauses() ? 0 : p.kind === "wait" && waits() ? p.s / speed() : p.s);
  const before = PARTS.reduce((n, p) => n + p.s, 0);
  const after = createMemo(() => PARTS.reduce((n, p) => n + len(p), 0));

  const Track = (q: { of: (p: Part) => number; edited?: boolean }) => (
    <div class="track" classList={{ edited: q.edited }}>
      <For each={PARTS}>{(p, i) => (
        <div class={`part ${p.kind}`} style={{ "flex-grow": q.of(p), "flex-basis": 0 }} classList={{ gone: q.of(p) === 0 }}>
          <span class="bars" aria-hidden="true"><For each={bars(p.kind === "voice" ? p.s * 3 : p.s, i())}>{(h) => <i style={{ height: `${(p.kind === "voice" ? h : 0.07) * 100}%` }} />}</For></span>
          <small>{l(p.fr, p.en)}{p.kind === "wait" && q.edited && waits() ? ` ${speed()}×` : ""}</small>
        </div>
      )}</For>
      <span class="rest" style={{ "flex-grow": before - PARTS.reduce((n, p) => n + q.of(p), 0), "flex-basis": 0 }} />
    </div>
  );
  return (
    <div class="dead">
      <div class="dead-line"><b>{l("Original", "Original")}</b><time>{clock(before)}</time></div>
      <Track of={(p) => p.s} />
      <div class="dead-line"><b>{l("Copie éditée", "Edited copy")}</b><time>{clock(after())}</time></div>
      <Track of={len} edited />
      <div class="panel">
        <Row name="Silent pauses" hint={l("Silence de 1,5 s ou plus, écran immobile", "1.5 s or more of silence, still screen")}><Switch label="Silent pauses" on={pauses()} set={setPauses} /></Row>
        <Row name="Speed up waits" hint={l("Attente de 3 s ou plus, l'écran bouge et personne ne parle", "A wait of 3 s or more, the screen moves and nobody speaks")}><Switch label="Speed up waits" on={waits()} set={setWaits} /></Row>
        <Row name="Wait speed"><Seg label="Wait speed" value={speed()} options={[[2, "2×"], [4, "4×"], [8, "8×"]]} set={setSpeed} /></Row>
      </div>
    </div>
  );
}
