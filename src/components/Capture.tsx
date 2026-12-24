/* Une vraie capture de Rekko, dans le thème du site, avec un zoom possible sur
   une zone donnée en pixels de la capture. */
import { createMemo, Show } from "solid-js";
import { asset, theme } from "../lib/site.tsx";

export type Rect = [x: number, y: number, w: number, h: number];
const TALL: Record<string, [number, number]> = {
  "04-home-after-recording": [2048, 1440], "05-home-editing-steps": [2048, 1440], "08-recordings-grid": [2560, 1440],
  "09-recordings-select": [2560, 1440], "10-recordings-folders": [2560, 1440], "11-recordings-delete-dialog": [2560, 1440],
  "12b-settings-recording-full": [2048, 1344], "15b-settings-tools-full": [2048, 2538], "20-notes-window": [1040, 840],
};
export const sizeOf = (name: string) => TALL[name] ?? [2048, 1280];

export default function Capture(props: { name: string; alt: string; focus?: Rect; ring?: boolean; max?: number; eager?: boolean; class?: string; ratio?: number }) {
  const size = () => sizeOf(props.name);
  const ratio = () => props.ratio ?? size()[0] / size()[1];
  const view = createMemo(() => {
    const [W, H] = size();
    const boxH = W / ratio();
    const f = props.focus;
    if (!f) return { k: 1, x: 0, y: 0, W, boxH };
    const k = Math.min(props.max ?? 2.4, Math.max(1, Math.min(W / (f[2] * 1.18), boxH / (f[3] * 1.25))));
    const fit = (c: number, box: number, full: number) => Math.min(0, Math.max(box - full * k, box / 2 - c * k));
    return { k, x: fit(f[0] + f[2] / 2, W, W), y: fit(f[1] + f[3] / 2, boxH, H), W, boxH };
  });
  return (
    <div class={`capture ${props.class ?? ""}`} style={{ "aspect-ratio": `${ratio()}` }}>
      <div class="capture-move" style={{ transform: `translate(${(view().x / view().W) * 100}%, ${(view().y / size()[1]) * 100}%) scale(${view().k})`, "aspect-ratio": `${size()[0]} / ${size()[1]}` }}>
        <img src={asset(`captures/${theme()}/${props.name}.webp`)} alt={props.alt} width={size()[0]} height={size()[1]} loading={props.eager ? "eager" : "lazy"} decoding="async" />
        <Show when={props.ring && props.focus}>
          {(f) => <span class="capture-ring" style={{ left: `${(f()[0] / size()[0]) * 100}%`, top: `${(f()[1] / size()[1]) * 100}%`, width: `${(f()[2] / size()[0]) * 100}%`, height: `${(f()[3] / size()[1]) * 100}%` }} />}
        </Show>
      </div>
    </div>
  );
}
