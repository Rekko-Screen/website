import { createMemo, createResource, createSignal, For, Show } from "solid-js";
import { Hero, Outro, Sheet } from "../components/Scene.tsx";
import baked from "../data/changelog.json";
import { FALLBACK, freshNotes, type Notes } from "../data/release.ts";
import { GITHUB, usePage, useSite } from "../lib/site.tsx";
import { Markdown } from "../lib/md.tsx";

/** L'essentiel de chaque version, en une phrase. */
const GIST: Record<string, [string, string]> = {
  "0.31.0": ["Home se range en trois groupes, les réglages de la caméra y sont, et revenir en arrière prévient de ce qui change.", "Home is sorted in three groups, camera options live there, and going back warns you about what changes."],
  "0.30.0": ["La bulle caméra et le dessin arrivent sur Linux et macOS.", "The camera bubble and drawing come to Linux and macOS."],
  "0.29.1": ["Linux et macOS : plus d'images perdues quand on enregistre avec le son.", "Linux and macOS: no more lost frames when recording with sound."],
  "0.29.0": ["Rekko tourne sur Windows, Linux et macOS, avec le même code.", "Rekko runs on Windows, Linux and macOS, from the same code."],
  "0.28.0": ["Rekko Editor et l'ancien Studio s'en vont, la copie éditée reste.", "Rekko Editor and the old Studio go away, the edited copy stays."],
  "0.27.0": ["Six niveaux de qualité, retour à une ancienne version, et rien n'est perdu si Rekko s'arrête.", "Six quality levels, going back to an earlier version, and nothing is lost if Rekko stops."],
  "0.26.1": ["Un texte plus net avec l'encodeur de la carte graphique.", "Sharper text with the graphics card's encoder."],
  "0.26.0": ["La voix nettoyée pendant l'enregistrement, avec un test du micro.", "Your voice cleaned while you record, with a microphone test."],
  "0.25.1": ["Le texte noir n'a plus de taches de couleur dans les vidéos.", "Black text no longer gets coloured patches in videos."],
  "0.25.0": ["Le zoom lit l'écran, les temps morts se coupent, la vidéo devient fluide.", "Smart zoom reads the screen, dead time is cut, video gets smooth."],
  "0.24.1": ["Le niveau du zoom devient un cercle, et le zoom est allumé par défaut.", "The zoom level becomes a circle, and Smart zoom is on by default."],
  "0.24.0": ["La copie éditée apparaît : zoom et ondes de clic dès l'arrêt.", "The edited copy appears: zoom and click ripples as soon as you stop."],
};

export default function Releases() {
  const { l, lang } = useSite();
  usePage("/releases");
  const [fresh] = createResource(() => freshNotes(FALLBACK.version), { initialValue: [] as Notes[] });
  const all = createMemo<Notes[]>(() => [...(fresh.latest ?? []), ...(baked as Omit<Notes, "prerelease">[]).map((b) => ({ ...b, prerelease: false }))]);
  const [many, setMany] = createSignal(12);
  const [open, setOpen] = createSignal(all()[0].version);
  const day = (d: string) => (d ? new Date(d + "T12:00:00").toLocaleDateString(lang(), { day: "numeric", month: "long" }) : "");
  return (
    <>
      <Hero shot="releases" title={l("Ça avance vite", "Moving fast")}>
        {l("Rekko prévient quand une version sort. Vous l'installez d'un clic, ou vous le laissez faire. Et si elle ne vous va pas, vous revenez en arrière.", "Rekko tells you when a version is out. Install it in one click, or let it do it. And if it doesn't suit you, go back.")}
      </Hero>
      <Sheet>
        <ol class="versions wrap">
          <For each={all().slice(0, many())}>{(v) => (
            <li classList={{ open: open() === v.version }}>
              <button type="button" aria-expanded={open() === v.version} onClick={() => setOpen(open() === v.version ? "" : v.version)}>
                <b>{v.version}</b><time dateTime={v.date}>{day(v.date)}</time>
                <span>{GIST[v.version] ? l(...GIST[v.version]) : v.prerelease ? l("Version bêta", "Beta version") : l("Lire les notes", "Read the notes")}</span>
              </button>
              <Show when={open() === v.version}>
                <div class="md" lang="en"><Show when={lang() === "fr"}><p class="note" lang="fr">Notes d'origine, en anglais.</p></Show><Markdown text={v.body} /><p><a href={`${GITHUB}/releases/tag/v${v.version}`}>{l("Voir sur GitHub", "See on GitHub")}</a></p></div>
              </Show>
            </li>
          )}</For>
        </ol>
        <p class="wrap next">
          <Show when={many() < all().length}><button type="button" class="btn" onClick={() => setMany(all().length)}>{l(`Afficher les ${all().length} versions`, `Show all ${all().length} versions`)}</button></Show>
          <a class="btn ghost" href={`${GITHUB}/releases`}>{l("Toutes les versions sur GitHub", "All releases on GitHub")}</a>
        </p>
      </Sheet>
      <Outro />
    </>
  );
}
