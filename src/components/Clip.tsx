/* Un court extrait du film, en boucle et sans son, lu seulement à l'écran. */
import { onCleanup, onMount } from "solid-js";
import { asset } from "../lib/site.tsx";
export default function Clip(props: { name: string; label: string }) {
  let v!: HTMLVideoElement;
  onMount(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { v.controls = true; return; }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => {}) : v.pause()), { threshold: 0.4 });
    io.observe(v);
    onCleanup(() => io.disconnect());
  });
  return <video ref={v} class="clip" src={asset(`film/clip-${props.name}.mp4`)} poster={asset(`film/clip-${props.name}.jpg`)} muted loop playsinline preload="none" aria-label={props.label} />;
}
