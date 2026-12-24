/* Un dessin à taille fixe, mis à l'échelle de sa colonne. */
import { createSignal, onCleanup, onMount, type JSX } from "solid-js";
export default function Fit(props: { w: number; h: number; class?: string; children: JSX.Element; label?: string }) {
  let box!: HTMLDivElement;
  const [k, setK] = createSignal(0.5);
  onMount(() => {
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / props.w));
    ro.observe(box);
    onCleanup(() => ro.disconnect());
  });
  return (
    <div class={`fit ${props.class ?? ""}`} ref={box} style={{ "aspect-ratio": `${props.w} / ${props.h}` }} role={props.label ? "img" : undefined} aria-label={props.label}>
      <div style={{ width: `${props.w}px`, height: `${props.h}px`, transform: `scale(${k()})` }}>{props.children}</div>
    </div>
  );
}
/** Vrai quand l'élément est à l'écran : les animations s'arrêtent ailleurs. */
export function useSeen(el: () => Element) {
  const [seen, setSeen] = createSignal(false);
  onMount(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el());
    onCleanup(() => io.disconnect());
  });
  return seen;
}
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
