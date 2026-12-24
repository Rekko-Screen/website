/* Pas à pas en images : la capture reste en place et zoome sur l'étape lue. */
import { createSignal, For, onCleanup, onMount } from "solid-js";
import type { PictureStep } from "../data/tutorials.ts";
import { useSite } from "../lib/site.tsx";
import Capture from "./Capture.tsx";

export default function ScrollShots(props: { steps: PictureStep[] }) {
  const { t } = useSite();
  let list!: HTMLOListElement;
  const [at, setAt] = createSignal(0);
  onMount(() => {
    const look = () => {
      const line = innerHeight * (innerWidth < 860 ? 0.72 : 0.52);
      let best = 0;
      [...list.children].forEach((c, i) => { if (c.getBoundingClientRect().top < line) best = i; });
      setAt(best);
    };
    addEventListener("scroll", look, { passive: true });
    look();
    onCleanup(() => removeEventListener("scroll", look));
  });
  return (
    <div class="shots">
      <div class="shots-pin"><Capture name={props.steps[at()].shot} focus={props.steps[at()].focus} ring={!!props.steps[at()].focus} alt={t(props.steps[at()].title)} ratio={1.45} /></div>
      <ol ref={list}><For each={props.steps}>{(s, i) => <li classList={{ on: at() === i() }}><h3>{t(s.title)}</h3><p>{t(s.text)}</p></li>}</For></ol>
    </div>
  );
}
