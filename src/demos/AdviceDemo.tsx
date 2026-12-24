/* Quand deux réglages se gênent, Rekko prévient. Textes exacts de l'app. */
import { createSignal, For } from "solid-js";
import { useSite } from "../lib/site.tsx";

const LIST = [
  { fr: "Copie à 60 i/s d'une vidéo déjà à 60 i/s", en: "60 fps copy of a 60 fps recording", title: "Your recordings are already 60 fps", body: "Recording at 60 fps already makes the edited copy 60 fps, so 60 fps edited copy changes nothing now. Turn it back on if you go back to 30 fps.", ok: "Turn it off", keep: "Leave it on" },
  { fr: "Zoom fort sans Sharper zoom", en: "Strong zoom without Sharper zoom", title: "Strong zooms look soft without Sharper zoom", body: "At 2.5× and more, small text gets blurry when it is enlarged. Sharper zoom keeps it crisp.", ok: "Turn on Sharper zoom", keep: "Leave it" },
  { fr: "Temps morts sans micro", en: "Dead time without the microphone", title: "Without the microphone, dead time comes from the screen alone", body: "Rekko can't hear when you speak, so every still moment of 1.5 s or more is cut and every wait is sped up, even where you would be talking.", ok: "Turn on the microphone", keep: "Keep it this way" },
  { fr: "Qualité Lowest avec le zoom", en: "Lowest quality with Smart zoom", title: "Smart zoom makes Lowest look blurry", body: "Smart zoom enlarges parts of the recording, so the soft text and blocks of Lowest get bigger too. Good keeps zoomed text readable.", ok: "Use Good", keep: "Keep Lowest" },
];
export default function AdviceDemo() {
  const { l } = useSite();
  const [at, setAt] = createSignal(1);
  const [done, setDone] = createSignal("");
  const a = () => LIST[at()];
  return (
    <div class="advice">
      <ul><For each={LIST}>{(q, i) => <li><button type="button" aria-pressed={at() === i()} onClick={() => { setAt(i()); setDone(""); }}>{l(q.fr, q.en)}</button></li>}</For></ul>
      <div class="advice-box" lang="en">
        <b>{a().title}</b><p>{a().body}</p>
        <div><button type="button" class="soft" onClick={() => setDone(a().keep)}>{a().keep}</button><button type="button" onClick={() => setDone(a().ok)}>{a().ok}</button></div>
        <small role="status">{done() && l(`Choisi : « ${done()} ». Dans l'app, le réglage change tout de suite.`, `Chosen: "${done()}". In the app, the setting changes right away.`)}</small>
      </div>
    </div>
  );
}
