import { For } from "solid-js";
import { Block, Chapter, Hero, Outro, Sheet } from "../components/Scene.tsx";
import { GITHUB, usePage, useSite } from "../lib/site.tsx";

export default function HowItWorks() {
  const { l } = useSite();
  usePage("/how-it-works");
  /* x, y, largeur, titre, détail, rang d'allumage */
  const nodes = (): [number, number, number, string, string, string][] => [
    [0, 0, 190, l("Écran ou fenêtre", "Screen or window"), "", "in"],
    [0, 84, 190, l("Bulle caméra", "Camera bubble"), "", "in"],
    [0, 188, 190, l("Micro", "Microphone"), l("nettoyé en direct", "cleaned live"), "in"],
    [0, 272, 190, l("Son de l'ordinateur", "System sound"), "", "in"],
    [280, 42, 200, l("Image", "Picture"), l("avec la bulle et les dessins", "bubble and drawings added"), "mid"],
    [280, 230, 200, l("Mixeur audio", "Sound mixer"), l("calé sur l'image", "kept in time with the picture"), "mid"],
    [570, 136, 206, l("Encodeur", "Encoder"), l("carte graphique ou processeur", "graphics card or processor"), "hot"],
    [850, 136, 212, l("Enregistrement", "Recording"), l("MP4, WMV ou fichier audio", "MP4, WMV or audio file"), "in"],
    [570, 272, 206, l("Notes d'activité", "Activity notes"), l("où ça change, clics, touches", "where it changes, clicks, keys"), "mid"],
    [850, 272, 212, l("Copie « - Edited »", "\"- Edited\" copy"), l("faite par son propre processus", "made by its own process"), "good"],
  ];
  const wires = ["M190 31C240 31 230 73 280 73", "M190 115C240 115 230 73 280 73", "M190 219C240 219 230 261 280 261", "M190 303C240 303 230 261 280 261", "M480 73C540 73 510 167 570 167", "M480 261C540 261 510 167 570 167", "M776 167H850", "M776 303H850", "M956 198V272"];
  return (
    <>
      <div class="journey">
      <Hero shot="layers" title={l("Trois couches, une app", "Three layers, one app")}>
        {l("Rekko est construit avec Tauri : un cœur rapide écrit en Rust et une interface en SolidJS, comme ce site.", "Rekko is built with Tauri: a fast core written in Rust and an interface in SolidJS, like this site.")}
      </Hero>
      <Chapter shot="layerTop" title={l("L'interface", "The interface")}>{l("La fenêtre que vous voyez. Elle montre les choix et grise ce que votre ordinateur ne peut pas faire, avec la raison.", "The window you see. It shows the choices and greys out what your computer can't do, with the reason.")}</Chapter>
      <Chapter shot="layerCore" title={l("Le cœur commun", "The shared core")}>{l("Tout ce qui réfléchit : réglages, mixeur, copie éditée, bibliothèque, reprise après un arrêt, mises à jour. Écrit une fois, pour tous les systèmes.", "Everything that thinks: settings, mixer, edited copy, library, recovery, updates. Written once, for every system.")}</Chapter>
      <Chapter shot="layerSystem" class="last" title={l("La couche système", "The system layer")}>{l("Tout ce qui touche à la machine : capturer l'écran, le son, le pointeur et encoder. Chaque système a la sienne.", "Everything that touches the machine: capturing the screen, the sound, the pointer and encoding. Each system has its own.")}</Chapter>
      </div>
      <Sheet>
        <Block title={l("De votre écran à la vidéo", "From your screen to the video")} lead={l("Rekko écrit le fichier au fur et à mesure. S'il s'arrête, l'enregistrement reste lisible.", "Rekko writes the file as it goes. If it stops, the recording stays playable.")}>
          <svg class="flow" viewBox="-2 -2 1066 338" role="img" aria-label={l("L'image et le son vont à l'encodeur, qui écrit l'enregistrement. Les notes d'activité servent ensuite à la copie éditée.", "Picture and sound go to the encoder, which writes the recording. Activity notes are then used for the edited copy.")}>
            <For each={wires}>{(d, i) => <><path class="wire" d={d} /><path class="wire live" d={d} style={{ "animation-delay": `${-i() * 0.37}s` }} /></>}</For>
            <For each={nodes()}>{([x, y, w, t, sub, k]) => <g class={`node ${k}`} transform={`translate(${x} ${y})`}><rect width={w} height="62" rx="10" /><text x="14" y={sub ? 27 : 37}>{t}</text>{sub && <text class="sub" x="14" y="46">{sub}</text>}</g>}</For>
          </svg>
          <ol class="flow-list">
            <li>{l("L'écran, la fenêtre ou la zone, avec la bulle caméra et vos dessins, forment l'image.", "The screen, window or area, with the camera bubble and your drawings, make the picture.")}</li>
            <li>{l("Le micro est nettoyé, puis mélangé au son de l'ordinateur.", "The microphone is cleaned, then mixed with the system sound.")}</li>
            <li>{l("L'encodeur écrit l'enregistrement.", "The encoder writes the recording.")}</li>
            <li>{l("À part, Rekko garde des notes d'activité : où ça change, les clics, les touches.", "On the side, Rekko keeps activity notes: where it changes, clicks, keys.")}</li>
            <li>{l("Après l'arrêt, un autre processus lit les deux et écrit la copie « - Edited ».", "After you stop, another process reads both and writes the \"- Edited\" copy.")}</li>
          </ol>
        </Block>
        <section class="privacy wrap">
          <h2>{l("Vos vidéos restent chez vous", "Your videos stay with you")}</h2>
          <div>
            <p>{l("Les enregistrements restent sur votre ordinateur, dans les dossiers que vous choisissez.", "Recordings stay on your computer, in the folders you choose.")}</p>
            <p>{l("Pour placer les zooms, Rekko note qu'une touche a été pressée et où l'écran a changé. Il ne garde ni ce que vous tapez, ni ce que l'écran montre.", "To place zooms, Rekko notes that a key was pressed and where the screen changed. It keeps neither what you type nor what the screen shows.")}</p>
            <p>{l("Un journal, rekko.log, reste à côté des données de l'app. Il sert quand vous signalez un problème.", "A log file, rekko.log, stays next to the app's data. It helps when you report a problem.")}</p>
          </div>
        </section>
        <Block title={l("Si tout s'arrête d'un coup", "If everything stops at once")}>
          <ol class="howto">
            <li><b>{l("Pendant l'enregistrement", "While recording")}</b>{l(", ses détails sont gardés toutes les 10 secondes.", ", its details are kept every 10 seconds.")}</li>
            <li><b>{l("Au prochain lancement", "At the next start")}</b>{l(", Rekko sauve ce qui a été enregistré en MP4 et vous le dit.", ", Rekko saves what was recorded as an MP4 and tells you.")}</li>
            <li><b>{l("La copie éditée", "The edited copy")}</b>{l(" se fait ensuite, comme d'habitude.", " is then made, as usual.")}</li>
          </ol>
        </Block>
        <Block title={l("Ce que chaque système utilise", "What each system uses")}>
          <div class="table-wrap" tabIndex={0} role="region" aria-label={l("Technologies par système", "Technologies per system")}>
            <table class="tech">
              <thead><tr><td /><th scope="col">Windows</th><th scope="col">Linux</th><th scope="col">macOS</th></tr></thead>
              <tbody>
                <tr><th scope="row">{l("Écran", "Screen")}</th><td>Windows Graphics Capture</td><td>{l("X11, ou PipeWire par le portail", "X11, or PipeWire via the portal")}</td><td>ScreenCaptureKit</td></tr>
                <tr><th scope="row">{l("Son", "Sound")}</th><td>WASAPI</td><td>PulseAudio, PipeWire</td><td>Core Audio</td></tr>
                <tr><th scope="row">{l("Encodage", "Encoding")}</th><td>Media Foundation</td><td>{l("FFmpeg de Rekko, sur le processeur", "Rekko's own FFmpeg, on the processor")}</td><td>{l("FFmpeg de Rekko avec VideoToolbox", "Rekko's own FFmpeg with VideoToolbox")}</td></tr>
                <tr><th scope="row">{l("Pointeur et touches", "Pointer and keys")}</th><td>Windows hooks</td><td>X11</td><td>Core Graphics</td></tr>
              </tbody>
            </table>
          </div>
          <p class="note"><a href={`${GITHUB}/blob/master/CONTRIBUTING.md`}>{l("Le plan du code est dans CONTRIBUTING.md", "The code layout is in CONTRIBUTING.md")}</a></p>
        </Block>
      </Sheet>
      <Outro />
    </>
  );
}
