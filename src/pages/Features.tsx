import * as I from "../components/icons.tsx";
import { createSignal, Match, Switch as Cases } from "solid-js";
import { Block, Duo, Hero, Outro, Sheet } from "../components/Scene.tsx";
import Tour, { type Stop } from "../components/Tour.tsx";
import { Seg } from "../components/ui.tsx";
import CameraDemo from "../demos/CameraDemo.tsx";
import DrawDemo from "../demos/DrawDemo.tsx";
import FrameDemo from "../demos/FrameDemo.tsx";
import KeysDemo from "../demos/KeysDemo.tsx";
import VoiceDemo from "../demos/VoiceDemo.tsx";
import Capture from "../components/Capture.tsx";
import { Go, usePage, useSite } from "../lib/site.tsx";

export default function Features() {
  const { l } = useSite();
  usePage("/features");
  const [live, setLive] = createSignal<"draw" | "controls" | "notes">("draw");

  const library = (): Stop[] => [
    { name: l("Une carte par fichier", "One card per file"), shot: "08-recordings-grid", alt: l("La bibliothèque de Rekko", "Rekko's library"), text: l("Nom, durée, poids, date et type. Dans une fenêtre étroite, une ligne par fichier.", "Name, length, size, date and kind. In a narrow window, one row per file.") },
    { name: l("Le bouton dossier", "The folder button"), shot: "10-recordings-folders", focus: [1960, 20, 440, 340], alt: l("Menu Videos, Audio, Images", "Videos, Audio, Images menu"), text: l("Il ouvre vos dossiers Videos, Audio ou Images. Par défaut, un dossier Rekko dans chacun.", "It opens your Videos, Audio or Images folder. By default, a Rekko folder in each.") },
    { name: l("Sélection multiple", "Select several"), shot: "09-recordings-select", focus: [160, 20, 2240, 860], alt: l("Trois fichiers sélectionnés", "Three files selected"), text: l("Cochez plusieurs fichiers, ou tout, et supprimez-les ensemble.", "Tick several files, or all of them, and delete them together.") },
    { name: l("Suppression prudente", "Careful deleting"), shot: "11-recordings-delete-dialog", focus: [845, 560, 870, 310], alt: l("Demande de confirmation", "Confirmation dialog"), text: l("Rekko demande, puis déplace le fichier dans la Corbeille.", "Rekko asks, then moves the file to the Recycle Bin.") },
  ];
  const settings = (): Stop[] => [
    { name: "Recording", icon: () => <I.Screen />, shot: "12b-settings-recording-full", alt: "Settings, Recording", text: l("Format, définition, images par seconde, six niveaux de qualité, compte à rebours, encodeur, pointeur, et Hide Rekko in recordings.", "Format, resolution, frame rate, six quality levels, countdown, encoder, mouse pointer, and Hide Rekko in recordings.") },
    { name: "Audio", icon: () => <I.Mic />, shot: "13-settings-audio", alt: "Settings, Audio", text: l("Qualité de 128 à 320 kbit/s, format du son seul, bruit de fond, volume régulier et test du micro.", "Quality from 128 to 320 kbps, sound-only format, background noise, steady volume and microphone test.") },
    { name: "Camera", icon: () => <I.Camera />, shot: "14-settings-camera", alt: "Settings, Camera", text: l("Webcam, coin, taille et décor. Les mêmes choix sont sur Home quand la caméra est allumée.", "Webcam, corner, size and background. The same choices are on Home when the camera is on.") },
    { name: "Tools", icon: () => <I.Tools />, shot: "15-settings-tools", alt: "Settings, Tools", text: l("Pendant : dessin et notes. Après : zoom, temps morts, ondes de clic, vidéo fluide.", "While recording: draw and notes. After: zoom, dead time, click ripples, smooth video.") },
    { name: "Shortcuts", icon: () => <I.Keys />, shot: "16-settings-shortcuts", focus: [600, 125, 1300, 410], alt: "Settings, Shortcuts", text: l("Cliquez sur un raccourci, tapez les nouvelles touches.", "Click a shortcut, press the new keys.") },
    { name: "Save to", icon: () => <I.Folder />, shot: "17-settings-save-to", focus: [600, 125, 1300, 440], alt: "Settings, Save to", text: l("Les dossiers des vidéos, des sons et des captures, et la suppression sans question.", "The folders for videos, sounds and screenshots, and deleting without asking.") },
    { name: "About", icon: () => <I.Info />, shot: "18-settings-about-updates", alt: "Settings, About", text: l("Version, thème Auto, Light ou Dark, mises à jour, autres versions et journal pour l'assistance.", "Version, Auto, Light or Dark theme, updates, other versions and the log file for support.") },
  ];

  return (
    <>
      <Hero shot="features" title={l("Tout ce qu'il faut, rien à chercher", "Everything you need, nothing to look for")}>
        {l("Chaque démo de cette page reprend une vraie fonction de Rekko. Touchez à tout.", "Every demo on this page is a real Rekko feature. Go ahead and touch everything.")}
      </Hero>
      <Sheet>
        <Duo id="screen" title={l("Montrez juste ce qu'il faut", "Show just what's needed")} demo={<FrameDemo />}>
          <p>{l("Un écran, une fenêtre, ou une zone que vous tracez à la souris. Un cadre rouge marque ce qui est enregistré et n'apparaît pas dans la vidéo.", "A screen, a window, or an area you drag with the mouse. A red outline marks what is recorded and stays out of the video.")}</p>
          <p>{l("Besoin du son seul ? Sound only enregistre le micro et l'ordinateur dans un fichier audio.", "Need sound only? Sound only records the microphone and the computer to an audio file.")}</p>
        </Duo>
        <Duo id="sound" flip title={l("La pièce se tait, votre voix reste", "The room goes quiet, your voice stays")} demo={<VoiceDemo />}>
          <p>{l("Rekko nettoie le micro pendant l'enregistrement, avant de le mélanger au son de l'ordinateur. Il n'y a rien à faire après.", "Rekko cleans the microphone while you record, before mixing it with the computer's sound. There is nothing to do afterwards.")}</p>
          <p>{l("Les deux options sont éteintes au départ. Test my microphone vous fait entendre la différence en six secondes.", "Both options are off at first. Test my microphone lets you hear the difference in six seconds.")}</p>
        </Duo>
        <Duo id="camera" title={l("Votre visage, à sa place", "Your face, in its place")} demo={<CameraDemo />}>
          <p>{l("La bulle est à l'écran et dans la vidéo. Déplacez-la avant ou pendant l'enregistrement, la vidéo suit.", "The bubble is on the screen and in the video. Move it before or while recording, the video follows.")}</p>
          <p>{l("Silhouette enlève le décor et ne garde que vous.", "Silhouette removes the room and keeps only you.")}</p>
        </Duo>
        <Block id="live" title={l("Pendant que ça tourne", "While it's rolling")} lead={l("Les outils ne se montrent que quand vous les appelez.", "The tools only show up when you call them.")}>
          <Seg wide label={l("Outil", "Tool")} value={live()} options={[["draw", l("Dessiner", "Draw")], ["controls", l("Contrôler", "Control")], ["notes", l("Prendre des notes", "Keep notes")]]} set={setLive} />
          <div class="swap">
            <Cases>
              <Match when={live() === "draw"}><DrawDemo /><p class="note">{l("Alt+D ouvre le dessin. Les mêmes traits sont dans la vidéo.", "Alt+D opens drawing. The same strokes are in the video.")}</p></Match>
              <Match when={live() === "controls"}><Capture name="03-home-recording" focus={[960, 60, 1000, 900]} alt={l("Contrôles pendant l'enregistrement", "Controls while recording")} ratio={1.78} /><p class="note">{l("Recommencer à gauche, arrêter au centre, pause à droite. Un compte à rebours de 3, 5 ou 10 secondes peut précéder.", "Start over on the left, stop in the centre, pause on the right. A 3, 5 or 10 second countdown can come first.")}</p></Match>
              <Match when={live() === "notes"}><div class="notes-shot"><Capture name="20-notes-window" alt={l("La fenêtre de notes", "The notes window")} /></div><p class="note">{l("Alt+N ouvre vos notes. Cette fenêtre n'apparaît jamais dans l'enregistrement.", "Alt+N opens your notes. This window never appears in the recording.")}</p></Match>
            </Cases>
          </div>
        </Block>
        <Block id="library" title={l("Tout au même endroit", "All in one place")} lead={l("Vidéos, sons et captures, avec la copie éditée à côté de son original.", "Videos, sounds and screenshots, with the edited copy next to its original.")}><Tour stops={library()} ratio={1.7778} /></Block>
        <Block id="settings" title={l("Sept rubriques de réglages", "Seven sections of settings")} lead={l("Les réglages de départ conviennent à la plupart des gens.", "The defaults suit most people.")}><Tour stops={settings()} ratio={1.5} /></Block>
        <Block id="shortcuts" title={l("Quatre raccourcis à retenir", "Four shortcuts to remember")} lead={l("Tapez-les ici pour voir. Dans Rekko, vous pouvez tous les changer.", "Press them here to see. In Rekko, you can change them all.")}><KeysDemo /></Block>
        <p class="wrap next"><Go href="/edited-copy" class="btn big">{l("Voir la copie éditée", "See the edited copy")} <I.Arrow /></Go></p>
      </Sheet>
      <Outro />
    </>
  );
}
