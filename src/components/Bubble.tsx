/* La bulle de la caméra : trois tailles, quatre coins, fond net, flouté ou
   silhouette. Le personnage est dessiné, aucune caméra n'est ouverte. */
import { createSignal } from "solid-js";

type Props = { corner: "tl" | "tr" | "bl" | "br"; size: "S" | "M" | "L"; bg: "off" | "blur" | "cut"; moved: [number, number] | null; onMove?: (p: [number, number]) => void };
const SCALE = { S: 0.16, M: 0.22, L: 0.3 };

export default function Bubble(props: Props) {
  let el!: HTMLDivElement;
  const [drag, setDrag] = createSignal(false);
  let grab = [0, 0];
  const place = () => {
    const w = SCALE[props.size] * 100;
    if (props.moved) return { left: `${props.moved[0] * 100}%`, top: `${props.moved[1] * 100}%`, width: `${w}%` };
    const x = props.corner.endsWith("l") ? "2.5%" : `${97.5 - w}%`;
    return { left: x, width: `${w}%`, ...(props.corner.startsWith("t") ? { top: "4%" } : { top: "auto", bottom: "4%" }) };
  };
  const move = (e: PointerEvent) => {
    if (!drag()) return;
    const box = el.parentElement!.getBoundingClientRect();
    const me = el.getBoundingClientRect();
    const c = (v: number, max: number) => Math.min(max, Math.max(0, v));
    props.onMove?.([c((e.clientX - grab[0] - box.left) / box.width, 1 - me.width / box.width), c((e.clientY - grab[1] - box.top) / box.height, 1 - me.height / box.height)]);
  };
  return (
    <div class="bubble" data-g="bubble" classList={{ dragging: drag(), cut: props.bg === "cut" }} ref={el} style={place()}
      onPointerDown={(e) => { const r = el.getBoundingClientRect(); grab = [e.clientX - r.left, e.clientY - r.top]; setDrag(true); el.setPointerCapture(e.pointerId); e.preventDefault(); e.stopPropagation(); }}
      onPointerMove={move} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <g class="room" classList={{ soft: props.bg === "blur", gone: props.bg === "cut" }}>
          <rect width="200" height="200" fill="#5b6470" />
          <rect y="140" width="200" height="60" fill="#3d444d" />
          <rect x="14" y="22" width="52" height="66" fill="#c9d6e2" /><path d="M40 22v66M14 55h52" stroke="#5b6470" stroke-width="4" />
          <rect x="136" y="30" width="54" height="6" fill="#8a5a3a" /><rect x="142" y="8" width="8" height="22" fill="#ff4438" /><rect x="152" y="12" width="7" height="18" fill="#f2b14b" /><rect x="161" y="6" width="9" height="24" fill="#5ad17a" />
          <rect x="136" y="76" width="54" height="6" fill="#8a5a3a" /><path d="M150 76c-8-16 4-22 6-30 4 9 14 14 6 30z" fill="#4c9a63" />
        </g>
        <g class="me">
          <path d="M34 206c2-40 30-54 66-54s64 14 66 54z" fill="#26262b" /><path d="M84 150h32v-22H84z" fill="#8d5a3b" />
          <path d="M80 156c6 12 34 12 40 0l4-3v-6H76v6z" fill="#ededee" />
          <ellipse cx="100" cy="100" rx="33" ry="39" fill="#a56a45" />
          <path d="M65 97c-6-36 12-52 35-52s41 16 35 52c-4-18-14-26-35-26s-31 8-35 26z" fill="#17171a" />
          <circle cx="88" cy="102" r="3.4" fill="#17171a" /><circle cx="112" cy="102" r="3.4" fill="#17171a" />
          <path d="M88 119c5 7 19 7 24 0" fill="none" stroke="#17171a" stroke-width="3.4" stroke-linecap="round" />
        </g>
      </svg>
    </div>
  );
}
