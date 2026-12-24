import { For } from "solid-js";
import Capture from "../components/Capture.tsx";
import { Hero, Outro, Sheet } from "../components/Scene.tsx";
import { TUTORIALS } from "../data/tutorials.ts";
import { Go, usePage, useSite } from "../lib/site.tsx";

export default function Tutorials() {
  const { l, t } = useSite();
  usePage("/tutorials");
  return (
    <>
      <Hero shot="tutorials" title={l("Apprenez en appuyant", "Learn by pressing")}>
        {l("Chaque tutoriel s'ouvre sur un Rekko simulé. Vous cliquez, il vous guide. Rien à installer, rien n'est enregistré.", "Each tutorial opens on a simulated Rekko. You click, it guides you. Nothing to install, nothing is recorded.")}
      </Hero>
      <Sheet>
        <ol class="lessons wrap">
          <For each={TUTORIALS}>{(x) => (
            <li><Go href={`/tutorials/${x.slug}`}>
              <Capture name={x.cover} focus={x.coverFocus} alt="" ratio={1.6} />
              <span><b>{t(x.title)}</b><em>{t(x.lead)}</em><small>{l(`${x.guide.length} gestes, ${x.pictures.length} images${x.clip ? ", une vidéo" : ""}`, `${x.guide.length} actions, ${x.pictures.length} pictures${x.clip ? ", one video" : ""}`)}</small></span>
            </Go></li>
          )}</For>
        </ol>
      </Sheet>
      <Outro />
    </>
  );
}
