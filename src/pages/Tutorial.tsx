import { useParams } from "@solidjs/router";
import { createEffect, on, Show } from "solid-js";
import Clip from "../components/Clip.tsx";
import * as I from "../components/icons.tsx";
import { Block, Outro, Sheet } from "../components/Scene.tsx";
import ScrollShots from "../components/ScrollShots.tsx";
import { tutorial, TUTORIALS, type Tutorial as Lesson } from "../data/tutorials.ts";
import { Go, pageRoot, stage, usePage, useSite } from "../lib/site.tsx";
import Guided from "../sim/Guided.tsx";
import NotFound from "./NotFound.tsx";

function Page(props: { lesson: Lesson }) {
  const { l, t } = useSite();
  usePage({ title: [`${props.lesson.title[0]} | Rekko`, `${props.lesson.title[1]} | Rekko`], description: props.lesson.lead });
  const next = () => TUTORIALS[(TUTORIALS.indexOf(props.lesson) + 1) % TUTORIALS.length];
  return (
    <>
      <div class="lesson-top" data-shot="lesson">
        <div class="wrap">
          <Go href="/tutorials" class="link back"><I.Back /> {l("Tous les tutoriels", "All tutorials")}</Go>
          <h1>{t(props.lesson.title)}</h1>
          <p>{t(props.lesson.lead)}</p>
          <Guided tutorial={props.lesson} />
        </div>
      </div>
      <Sheet>
        <Block title={l("Le même parcours, en images", "The same steps, in pictures")}><ScrollShots steps={props.lesson.pictures} /></Block>
        <Show when={props.lesson.clip}>
          {(c) => <Block title={l("En vidéo", "In video")} lead={props.lesson.clipText && t(props.lesson.clipText)}><Clip name={c()} label={props.lesson.clipText ? t(props.lesson.clipText) : ""} /></Block>}
        </Show>
        <p class="wrap next"><Go href={`/tutorials/${next().slug}`} class="btn big">{l("Suivant : ", "Next: ")}{t(next().title)} <I.Arrow /></Go></p>
      </Sheet>
      <Outro />
    </>
  );
}
export default function Tutorial() {
  const p = useParams();
  createEffect(on(() => p.slug, () => { scrollTo(0, 0); requestAnimationFrame(() => { const r = pageRoot(); if (r) stage()?.scan(r); }); }, { defer: true }));
  return <Show when={tutorial(p.slug ?? "")} keyed fallback={<NotFound />}>{(x) => <Page lesson={x} />}</Show>;
}
