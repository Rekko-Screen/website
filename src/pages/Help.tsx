import { createMemo, createSignal, For, Show } from "solid-js";
import { Hero, Outro, Sheet } from "../components/Scene.tsx";
import { Seg } from "../components/ui.tsx";
import { GITHUB, Go, usePage, useSite } from "../lib/site.tsx";

type Sys = "all" | "windows" | "linux" | "macos";
type QA = { sys: Exclude<Sys, "all">[] | "all"; q: [string, string]; a: [string, string]; link?: [string, string, string] };
const LIST: QA[] = [
  { sys: "all", q: ["La copie éditée change-t-elle mon enregistrement ?", "Will the edited copy change my recording?"], a: ["Non. C'est un fichier à part, nommé « - Edited », à côté de l'original. Rekko n'écrit jamais dans l'original.", "No. It is a separate file named \"- Edited\", next to the original, which is never written to."], link: ["/edited-copy", "Voir la copie éditée", "See the edited copy"] },
  { sys: "all", q: ["Pourquoi 4K et 2K sont-ils grisés ?", "Why are 4K and 2K greyed out?"], a: ["Votre écran, votre fenêtre ou votre zone est plus petite. Rekko n'agrandit jamais : le fichier serait plus lourd sans montrer plus de détails.", "Your screen, window or area is smaller than that size. Rekko never enlarges: a bigger file would show no more detail."] },
  { sys: "all", q: ["Que se passe-t-il si mon ordinateur s'arrête pendant un enregistrement ?", "What if my computer stops during a recording?"], a: ["L'enregistrement reste lisible. Au prochain lancement, Rekko le sauve en MP4, vous prévient et crée sa copie éditée comme d'habitude.", "The recording stays playable. At the next start, Rekko saves it as an MP4, says so, and makes its edited copy as usual."] },
  { sys: "all", q: ["Puis-je utiliser Rekko sans micro ?", "Can I use Rekko without a microphone?"], a: ["Oui. Cut dead time repère alors les pauses à l'écran seulement, et Rekko prévient que c'est mieux avec le micro.", "Yes. Cut dead time then reads pauses from the screen alone, and Rekko warns that it works best with the microphone."] },
  { sys: "all", q: ["Ce que je tape est-il enregistré ?", "Is my typing recorded?"], a: ["Rekko note qu'une touche a été pressée et où l'écran a changé, pour placer les zooms. Il ne garde pas ce que vous tapez.", "Rekko notes that a key was pressed and where the screen changed, to place zooms. It doesn't keep what you type."], link: ["/how-it-works", "Lire comment ça marche", "Read how it works"] },
  { sys: "all", q: ["Puis-je revenir à la version précédente ?", "Can I go back to the previous version?"], a: ["Oui : Settings, About, Other versions.", "Yes: Settings, About, Other versions."], link: ["/tutorials/go-back", "Suivre le tutoriel", "Follow the tutorial"] },
  { sys: ["windows"], q: ["Windows affiche un avertissement SmartScreen", "Windows shows a SmartScreen warning"], a: ["Les fichiers ne sont pas encore signés. Choisissez Informations complémentaires, puis Exécuter quand même.", "The files aren't code-signed yet. Choose More info, then Run anyway."] },
  { sys: ["windows"], q: ["Windows demande une autorisation à chaque lancement", "Windows asks for permission at each launch"], a: ["C'est normal : Rekko fonctionne en administrateur.", "That's expected: Rekko runs as administrator."] },
  { sys: ["windows"], q: ["Édition « N » : l'enregistrement échoue", "\"N\" edition: recording fails"], a: ["Installez le Media Feature Pack de Microsoft.", "Install the Media Feature Pack from Microsoft."] },
  { sys: ["windows"], q: ["L'encodeur de la carte graphique échoue", "The graphics card encoder fails"], a: ["Mettez Encoder sur CPU dans Settings, Recording. Rekko change aussi tout seul quand il peut.", "Set Encoder to CPU in Settings, Recording. Rekko also switches by itself when it can."] },
  { sys: ["macos"], q: ["La vidéo est noire ou Rekko ne peut pas enregistrer", "The video is black or Rekko can't record"], a: ["Allumez Rekko dans Réglages Système, Confidentialité et sécurité, Enregistrement de l'écran, puis rouvrez Rekko.", "Turn Rekko on in System Settings, Privacy & Security, Screen Recording, then open Rekko again."] },
  { sys: ["macos"], q: ["macOS refuse d'ouvrir l'app", "macOS refuses to open the app"], a: ["Faites un clic droit sur Rekko puis Ouvrir, ou passez par Confidentialité et sécurité, Ouvrir quand même. L'app n'est pas encore signée par Apple.", "Right-click Rekko, then Open, or go to Privacy & Security, Open Anyway. The app isn't signed by Apple yet."] },
  { sys: ["linux"], q: ["Pas de son de l'ordinateur", "No system sound"], a: ["Vérifiez que PipeWire (avec pipewire-pulse) ou PulseAudio tourne. Rekko enregistre ce qui sort par la sortie par défaut.", "Check that PipeWire (with pipewire-pulse) or PulseAudio is running. Rekko records what plays on the default output."] },
  { sys: ["linux"], q: ["Sous Wayland, rien ne s'enregistre", "On Wayland, nothing is recorded"], a: ["Installez le portail de partage d'écran de votre bureau (xdg-desktop-portal pour GNOME, KDE ou wlroots) et choisissez un écran quand il le demande.", "Install your desktop's screen-sharing portal (xdg-desktop-portal for GNOME, KDE or wlroots) and pick a screen when asked."] },
];
const LOGS: [string, string][] = [["Windows", "%LOCALAPPDATA%\\Rekko"], ["Linux", "~/.local/share/Rekko"], ["macOS", "~/Library/Application Support/Rekko"]];
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Help() {
  const { l } = useSite();
  usePage("/help");
  const [sys, setSys] = createSignal<Sys>("all");
  const [find, setFind] = createSignal("");
  const shown = createMemo(() => {
    const words = plain(find()).split(/\s+/).filter(Boolean);
    return LIST.filter((x) => sys() === "all" || x.sys === "all" || x.sys.includes(sys() as never)).filter((x) => { const t = plain(l(...x.q) + " " + l(...x.a)); return words.every((w) => t.includes(w)); });
  });
  return (
    <>
      <Hero shot="help" title={l("Voyons ça de près", "Let's take a closer look")}>{l("Des réponses courtes à ce qu'on nous demande le plus.", "Short answers to what people ask most.")}</Hero>
      <Sheet>
        <section class="faq wrap">
          <div class="faq-tools">
            <label class="field"><span>{l("Chercher", "Search")}</span><input type="search" value={find()} onInput={(e) => setFind(e.currentTarget.value)} placeholder={l("son, Wayland, 4K…", "sound, Wayland, 4K…")} /></label>
            <Seg label={l("Système", "System")} value={sys()} options={[["all", l("Tous", "All")], ["windows", "Windows"], ["linux", "Linux"], ["macos", "macOS"]]} set={setSys} />
          </div>
          <Show when={shown().length} fallback={<p>{l("Aucune réponse avec ces mots. Essayez plus court, ou posez la question sur GitHub.", "No answer with these words. Try something shorter, or ask on GitHub.")}</p>}>
            <For each={shown()}>{(x) => <details><summary>{l(...x.q)}</summary><p>{l(...x.a)}</p><Show when={x.link}>{(k) => <p><Go href={k()[0]} class="link">{l(k()[1], k()[2])}</Go></p>}</Show></details>}</For>
          </Show>
        </section>
        <section class="report wrap">
          <h2>{l("Toujours coincé ?", "Still stuck?")}</h2>
          <p>{l("Settings, About ouvre le journal rekko.log. Joignez-le à votre message sur GitHub, il dit ce qui s'est passé.", "Settings, About opens the log file, rekko.log. Attach it to your message on GitHub, it says what happened.")}</p>
          <dl><For each={LOGS}>{([n, p]) => <div><dt>{n}</dt><dd><code>{p}</code></dd></div>}</For></dl>
          <a class="btn" href={`${GITHUB}/issues`}>{l("Signaler un problème", "Report a problem")}</a>
        </section>
      </Sheet>
      <Outro />
    </>
  );
}
