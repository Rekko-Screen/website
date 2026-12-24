/* Ce que Rekko enregistre : l'écran, une fenêtre ou une zone tracée à la main. */
import { createMemo, createSignal, For, Show } from "solid-js";
import { Seg } from "../components/ui.tsx";
import { useSite } from "../lib/site.tsx";

type Box = [number, number, number, number];
const WINS: [string, Box][] = [["Editor", [0.05, 0.1, 0.52, 0.66]], ["Browser", [0.44, 0.3, 0.5, 0.6]]];
const SIZES: [string, number][] = [["4K", 2160], ["2K", 1440], ["Full HD", 1080], ["HD", 720], ["480p", 480], ["360p", 360], ["240p", 240], ["144p", 144]];

export default function FrameDemo() {
  const { l } = useSite();
  let desk!: HTMLDivElement;
  const [mode, setMode] = createSignal<"screen" | "window" | "area">("area");
  const [win, setWin] = createSignal(1);
  const [area, setArea] = createSignal<Box>([0.12, 0.2, 0.46, 0.5]);
  let from: [number, number] | null = null;
  const at = (e: PointerEvent): [number, number] => {
    const r = desk.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  const box = createMemo<Box>(() => (mode() === "screen" ? [0, 0, 1, 1] : mode() === "window" ? WINS[win()][1] : area()));
  const w = () => Math.round((box()[2] * 1920) / 2) * 2;
  const h = () => Math.round((box()[3] * 1080) / 2) * 2;
  return (
    <div class="framedemo">
      <Seg wide label={l("Ce que vous enregistrez", "What you record")} value={mode()} options={[["screen", l("Écran entier", "Full screen")], ["window", l("Une fenêtre", "One window")], ["area", l("Une zone", "An area")]]} set={setMode} />
      <div class="deskling" ref={desk} classList={{ crosshair: mode() === "area" }}
        onPointerDown={(e) => { if (mode() !== "area") return; from = at(e); desk.setPointerCapture(e.pointerId); setArea([from[0], from[1], 0, 0]); }}
        onPointerMove={(e) => { if (!from) return; const p = at(e); setArea([Math.min(from[0], p[0]), Math.min(from[1], p[1]), Math.abs(p[0] - from[0]), Math.abs(p[1] - from[1])]); }}
        onPointerUp={() => { from = null; if (area()[2] < 0.05 || area()[3] < 0.05) setArea([0.12, 0.2, 0.46, 0.5]); }}>
        <For each={WINS}>{([name, b], i) => (
          <button type="button" class={`win win-${i()}`} classList={{ picked: mode() === "window" && win() === i() }} disabled={mode() !== "window"} onClick={() => setWin(i())} style={{ left: `${b[0] * 100}%`, top: `${b[1] * 100}%`, width: `${b[2] * 100}%`, height: `${b[3] * 100}%` }}>
            <span class="win-bar"><i /><i /><i />{name}</span><span class="win-lines"><For each={[70, 45, 82, 58, 36, 64]}>{(n) => <i style={{ width: `${n}%` }} />}</For></span>
          </button>
        )}</For>
        <Show when={mode() !== "screen"}>
          <div class="shade" style={{ "clip-path": `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${box()[0] * 100}% ${box()[1] * 100}%, ${box()[0] * 100}% ${(box()[1] + box()[3]) * 100}%, ${(box()[0] + box()[2]) * 100}% ${(box()[1] + box()[3]) * 100}%, ${(box()[0] + box()[2]) * 100}% ${box()[1] * 100}%, ${box()[0] * 100}% ${box()[1] * 100}%)` }} />
        </Show>
        <div class="frame-red" style={{ left: `${box()[0] * 100}%`, top: `${box()[1] * 100}%`, width: `${box()[2] * 100}%`, height: `${box()[3] * 100}%` }}><span>{w()} × {h()}</span></div>
      </div>
      <div class="sizes" aria-label={l("Définitions possibles", "Available sizes")}>
        <span class="on">Original</span>
        <For each={SIZES}>{([n, px]) => <span classList={{ off: px > h() }} title={px > h() ? l("Plus grand que ce que vous enregistrez", "Bigger than what you record") : ""}>{n}</span>}</For>
      </div>
      <p class="note">{l("Tracez une zone plus petite : les définitions trop grandes se grisent, Rekko n'agrandit jamais.", "Draw a smaller area: sizes that are too big grey out, Rekko never enlarges.")}</p>
    </div>
  );
}
