import * as I from "../components/icons.tsx";
import Capture from "../components/Capture.tsx";
import { Block, Duo, Hero, Outro, Sheet } from "../components/Scene.tsx";
import AdviceDemo from "../demos/AdviceDemo.tsx";
import DeadTimeDemo from "../demos/DeadTimeDemo.tsx";
import RippleDemo from "../demos/RippleDemo.tsx";
import SmoothDemo from "../demos/SmoothDemo.tsx";
import ZoomDemo from "../demos/ZoomDemo.tsx";
import { For } from "solid-js";
import { Go, usePage, useSite } from "../lib/site.tsx";

export default function EditedCopy() {
  const { l } = useSite();
  usePage("/edited-copy");
  const rules = (): [string, string][] => [
    ["Typing", l("Zoome sur la ligne où les lettres apparaissent et la suit.", "Zooms in on the line where letters appear and follows it.")],
    ["Read the screen", l("Trouve cette ligne dans les éditeurs, navigateurs et terminaux qui dessinent leur propre curseur.", "Finds that line in editors, browsers and terminals that draw their own text cursor.")],
    ["Command output", l("Après Entrée, montre tout le résultat, un peu plus grand.", "After Enter, shows the whole block of output, a little bigger.")],
    ["Clicks in one place", l("Trois clics ou plus au même endroit.", "Three or more clicks close together.")],
    ["Pointing with the mouse", l("Un zoom léger, 1,5× au plus, quand la souris se pose pendant que vous parlez.", "A gentle zoom, 1.5× at most, when the mouse rests while you speak.")],
    ["Sharper zoom", l("Agrandit avec un filtre plus net, qui fait ressortir le texte.", "Enlarges with a sharper filter that brings out text.")],
    ["Record at full size", l("Éteint au départ. Enregistre à la taille de l'écran pour que le zoom montre de vrais pixels.", "Off at first. Records at the screen's own size so a zoom shows real pixels.")],
  ];
  return (
    <>
      <Hero shot="editedCopy" title={l("La vidéo se monte sans vous", "The video edits itself")}>
        {l("Pendant l'enregistrement, Rekko note où l'écran change, vos clics et vos touches, environ dix fois par seconde. Jamais ce que l'écran montre ni ce que vous tapez.", "While you record, Rekko notes where the screen changes, your clicks and your keys, about ten times a second. Never what the screen shows or what you type.")}
      </Hero>
      <Sheet>
        <Block title={l("Il zoome là où ça se passe", "It zooms in where things happen")} lead={l("Tapez une ligne : la copie éditée vous suit. Réglez la force avec le cercle, comme dans l'app.", "Type a line: the edited copy follows you. Set the strength with the circle, as in the app.")}><ZoomDemo /></Block>
        <section class="rules wrap">
          <h2>{l("Ce que le zoom suit", "What the zoom follows")}</h2>
          <dl><For each={rules()}>{([n, t]) => <div><dt lang="en">{n}</dt><dd>{t}</dd></div>}</For></dl>
          <p class="note">{l("Un défilement, une nouvelle fenêtre ou une nouvelle page met fin au zoom. Aucun ne démarre pendant que l'image bouge.", "A scroll, a new window or a new page ends a zoom. None starts while the picture moves.")}</p>
        </section>
        <Duo title={l("Chaque clic se voit", "Every click shows")} demo={<RippleDemo />}>
          <p>{l("Une onde à chaque clic, rien quand la souris se repose. Vous choisissez la couleur.", "A ripple on every click, nothing while the mouse rests. You choose the colour.")}</p>
          <p>{l("Éteint au départ, dans Settings, Tools, Cursor highlight.", "Off at first, in Settings, Tools, Cursor highlight.")}</p>
        </Duo>
        <Block title={l("Les temps morts disparaissent", "Dead time goes away")} lead={l("Une minute d'enregistrement, avec deux silences et une installation. Changez les options et regardez la durée.", "One minute of recording, with two silences and an install. Change the options and watch the length.")}><DeadTimeDemo /><p class="note">{l("En vert votre voix, en rouge les silences, en hachures l'installation. Rien n'est coupé près d'un clic, d'une touche ou d'un mouvement de souris.", "Your voice in green, silences in red, the install hatched. Nothing is cut near a click, a key or the mouse moving.")}</p></Block>
        <Duo flip title={l("Le mouvement glisse", "Movement glides")} demo={<SmoothDemo />}>
          <p>{l("La copie peut passer à 60 images par seconde, même si l'enregistrement est à 30 : les zooms et le curseur glissent.", "The copy can play at 60 frames per second even from a 30 fps recording: zooms and the cursor glide.")}</p>
          <p>{l("Smooth cursor laisse le pointeur hors de l'enregistrement, puis le redessine dans la copie, là où il est vraiment passé.", "Smooth cursor leaves the pointer out of the recording, then draws it back into the copy, where it really went.")}</p>
        </Duo>
        <Block title={l("Il prévient avant que ça coince", "It warns before things go wrong")} lead={l("Quand deux réglages se gênent, Rekko explique et propose une solution. Voici ses vrais messages.", "When two settings get in each other's way, Rekko explains and offers a fix. These are its real messages.")}><AdviceDemo /></Block>
        <Duo title={l("Cinq étapes, sous vos yeux", "Five steps, in plain sight")} demo={<Capture name="05-home-editing-steps" focus={[610, 430, 860, 570]} alt={l("Les cinq étapes de la copie éditée", "The five steps of the edited copy")} ratio={1.45} />}>
          <ul class="plain">
            <li><b>{l("À part.", "On its own.")}</b> {l("La copie est faite par un processus séparé. Un problème là-bas ne ferme jamais Rekko.", "The copy is made by a separate process. A problem there never closes Rekko.")}</li>
            <li><b>{l("Elle réessaie.", "It retries.")}</b> {l("Si la carte graphique échoue, Rekko recommence aussitôt avec le processeur.", "If the graphics card fails, Rekko tries again on the processor at once.")}</li>
            <li><b>{l("Elle survit à un redémarrage.", "It survives a restart.")}</b> {l("Une copie inachevée reprend au prochain lancement.", "An unfinished copy is made again at the next start.")}</li>
            <li><b>{l("Elle peut attendre.", "It can wait.")}</b> {l("Dans Recordings, un bouton crée la copie plus tard, avec vos réglages du jour.", "In Recordings, a button makes the copy later, with today's settings.")}</li>
          </ul>
        </Duo>
        <p class="wrap next"><Go href="/tutorials/edited-copy" class="btn big">{l("Faire le tutoriel", "Try the tutorial")} <I.Arrow /></Go></p>
      </Sheet>
      <Outro />
    </>
  );
}
