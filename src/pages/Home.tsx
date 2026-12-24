import { createSignal, For, onCleanup, onMount } from "solid-js";
import Capture from "../components/Capture.tsx";
import { DownloadButton } from "../components/Download.tsx";
import Film from "../components/Film.tsx";
import { Block, Chapter, Outro, Sheet } from "../components/Scene.tsx";
import { GITHUB, Go, shotAt, stage, usePage, useSite } from "../lib/site.tsx";
import { hit } from "../lib/sound.ts";

const CHAPTERS: [shot: string, fr: string, en: string][] = [
  ["hero", "Déclic", "Click"], ["window", "Fenêtre", "Window"], ["sound", "Son", "Sound"], ["camera", "Caméra", "Camera"],
  ["record", "Direct", "Live"], ["edited", "Copie", "Copy"], ["cut", "Silences", "Silence"],
];

export default function Home() {
  const { l } = useSite();
  let hero!: HTMLElement;
  let journey!: HTMLDivElement;
  const [progress, setProgress] = createSignal(0);
  const [inside, setInside] = createSignal(true);
  usePage("/");

  const goTo = (shot: string) => {
    const el = journey.querySelector<HTMLElement>(`[data-shot="${shot}"]`);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el && scrollTo({ top: el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) / 2, behavior: calm ? "auto" : "smooth" });
  };
  const launch = () => {
    stage()?.tap();
    hit("down");
    setTimeout(() => { hit("start"); goTo("window"); }, 170);
  };

  /* Le bouton de l'ouverture : on le tourne en glissant, on l'enfonce en cliquant. */
  let grab: { x: number; y: number; sx: number; sy: number; on: boolean; moved: boolean } | null = null;
  const free = (e: PointerEvent) => !(e.target as HTMLElement).closest("a, button");
  const down = (e: PointerEvent) => {
    if (!free(e) || e.button !== 0) return;
    const on = !!stage()?.hits(e.clientX, e.clientY);
    grab = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, on, moved: false };
    if (on) { stage()?.press(true); hit("down"); }
  };
  const move = (e: PointerEvent) => {
    if (!grab) { if (e.pointerType === "mouse") hero.style.cursor = free(e) && stage()?.hits(e.clientX, e.clientY) ? "pointer" : "grab"; return; }
    if (!grab.moved && Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) > 7) {
      grab.moved = true;
      stage()?.press(false);
      hero.setPointerCapture(e.pointerId);
    }
    if (grab.moved) stage()?.drag(e.clientX - grab.x, e.pointerType === "mouse" ? e.clientY - grab.y : 0);
    grab.x = e.clientX;
    grab.y = e.clientY;
  };
  const up = () => {
    if (!grab) return;
    const g = grab;
    grab = null;
    stage()?.press(false);
    stage()?.drop();
    if (g.on && !g.moved) { hit("up"); launch(); }
  };

  onMount(() => {
    const look = () => {
      const r = journey.getBoundingClientRect();
      setProgress(Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))));
      setInside(r.bottom > innerHeight * 0.75);
    };
    addEventListener("scroll", look, { passive: true });
    look();
    onCleanup(() => removeEventListener("scroll", look));
  });
  const active = () => {
    const n = shotAt().name;
    return n === "dive" ? "hero" : n === "cutDone" ? "cut" : n;
  };
  const code = () => {
    const f = Math.round(progress() * 90 * 30);
    const p = (n: number) => String(Math.floor(n)).padStart(2, "0");
    return `${p(f / 1800)}:${p((f / 30) % 60)}:${p(f % 30)}`;
  };

  return (
    <>
      <div class="journey" ref={journey}>
        <section class="scene hero first" data-shot="hero" ref={hero} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <div class="scene-text">
            <h1>{l("Un clic", "One click")}<i class="stop">.</i></h1>
            <p>{l("Rekko enregistre votre écran, votre voix et vous. Quand vous arrêtez, une copie déjà montée est en route.", "Rekko records your screen, your voice and you. When you stop, an edited copy is already on its way.")}</p>
            <div class="actions">
              <DownloadButton />
              <button type="button" class="btn" onClick={launch}><i class="rec" />{l("Appuyer sur le bouton", "Press the button")}</button>
            </div>
          </div>
        </section>
        <section class="scene dive" data-shot="dive"><p class="shout">{l("Ça tourne.", "Let's roll.")}</p></section>
        <Chapter shot="window" title={l("Toute l'app tient dans cette fenêtre", "The whole app is this window")}>
          {l("À gauche, ce que vous montrez, ce qu'on entend et si vous apparaissez. À droite, un gros bouton rouge.", "On the left, what you show, what we hear and whether you appear. On the right, one big red button.")}
        </Chapter>
        <Chapter shot="sound" title={l("Votre voix se voit avant de s'enregistrer", "See your voice before you record it")}>
          {l("Le micro et le son de l'ordinateur ont chacun leur niveau en direct. Rekko peut retirer le bruit de fond et garder un volume régulier.", "The microphone and the computer's sound each have a live level. Rekko can remove background noise and keep a steady volume.")}
        </Chapter>
        <Chapter shot="camera" title={l("Vous, dans le coin que vous voulez", "You, in the corner you choose")}>
          {l("Une bulle ronde en trois tailles, à déplacer n'importe où, avec un décor flouté ou une silhouette qui ne garde que vous.", "A round bubble in three sizes, to drag anywhere, with a blurred room or a silhouette that keeps only you.")}
        </Chapter>
        <Chapter shot="record" title={l("Pause, recommencer, stop", "Pause, start over, stop")}>
          {l("Alt+R lance et arrête l'enregistrement depuis n'importe quelle app. Vous pouvez aussi dessiner sur l'écran et garder des notes que vous seul voyez.", "Alt+R starts and stops recording from any app. You can also draw on the screen and keep notes only you can see.")}
        </Chapter>
        <Chapter shot="edited" title={l("Vous arrêtez, Rekko fait le montage", "You stop, Rekko edits")}>
          {l("Une deuxième vidéo se crée à côté de l'original. Elle zoome sur ce que vous tapez et montrez. L'original n'est jamais modifié.", "A second video is made next to the original. It zooms in on what you type and point at. The original is never changed.")}
        </Chapter>
        <Chapter shot="cut" title={l("Un silence de trop ?", "One silence too many?")}>
          {l("Rekko repère les pauses de 1,5 s ou plus, sans voix et sans mouvement à l'écran.", "Rekko finds pauses of 1.5 s or more, with no voice and a still screen.")}
        </Chapter>
        <Chapter shot="cutDone" class="last" title={l("Coupé", "Cut")}>
          {l("Les attentes, comme une installation, passent 2, 4 ou 8 fois plus vite. Cette option s'allume dans Settings, Tools.", "Waits, like an install, play 2, 4 or 8 times faster. Turn this on in Settings, Tools.")}
        </Chapter>
        <nav class="rail" classList={{ hide: !inside() }} aria-label={l("Étapes du parcours", "Steps of the journey")}>
          <button type="button" class="rail-next" onClick={() => goTo(CHAPTERS[Math.min(CHAPTERS.length - 1, CHAPTERS.findIndex(([s]) => s === active()) + 1)][0])}>{l("Défiler", "Scroll")}</button>
          <div class="rail-track" style={{ "--p": progress() }}>
            <span class="rail-line" aria-hidden="true"><b /></span>
            <For each={CHAPTERS}>{([s, fr, en]) => <button type="button" aria-current={active() === s ? "step" : undefined} onClick={() => goTo(s)}>{l(fr, en)}</button>}</For>
          </div>
          <span class="rail-time" aria-hidden="true"><i />{code()}</span>
        </nav>
      </div>

      <Sheet>
        <Block title={l("Le film, en une minute trente", "The film, in a minute and a half")}><Film /></Block>
        <section class="spec wrap">
          <h2>{l("Ce que Rekko sait enregistrer", "What Rekko can record")}</h2>
          <dl>
            <div><dt>{l("Image", "Picture")}</dt><dd>{l("Un écran, une fenêtre, une zone ou le son seul", "A screen, a window, an area or sound only")}</dd></div>
            <div><dt>{l("Définition", "Size")}</dt><dd>{l("De 144p à 4K, à 15, 30 ou 60 images par seconde", "From 144p to 4K, at 15, 30 or 60 frames per second")}</dd></div>
            <div><dt>{l("Vidéo", "Video")}</dt><dd>MP4 (H.264, HEVC), WMV</dd></div>
            <div><dt>{l("Son", "Sound")}</dt><dd>M4A, MP3, WAV, FLAC, WMA</dd></div>
            <div><dt>{l("Systèmes", "Systems")}</dt><dd>{l("Windows, Linux et macOS, avec le même code", "Windows, Linux and macOS, from the same code")}</dd></div>
            <div><dt>{l("Licence", "Licence")}</dt><dd><a href={GITHUB}>{l("AGPL-3.0, code public sur GitHub", "AGPL-3.0, public code on GitHub")}</a></dd></div>
          </dl>
        </section>
        <section class="ideas wrap">
          <h2>{l("Quatre idées derrière l'app", "Four ideas behind the app")}</h2>
          <div>
            <p><b>{l("L'original reste l'original.", "The original stays original.")}</b> {l("Chaque retouche va dans un fichier « - Edited » à part.", "Every edit goes to a separate \"- Edited\" file.")}</p>
            <p><b>{l("Rien n'est agrandi.", "Nothing is enlarged.")}</b> {l("Une définition plus grande que votre écran alourdit le fichier sans montrer plus de détails : elle est grisée.", "A size bigger than your screen adds weight, not detail: it is greyed out.")}</p>
            <p><b>{l("Chaque aide a son interrupteur.", "Every feature is a switch.")}</b> {l("Et Rekko prévient quand deux réglages se gênent, avec une solution.", "And Rekko warns when two settings get in each other's way, with a fix.")}</p>
            <p><b>{l("La même app partout.", "One app everywhere.")}</b> {l("Ce qu'un système ne permet pas est grisé, avec la raison.", "What a system can't offer is greyed out, with the reason.")}</p>
          </div>
        </section>
        <section class="doors wrap">
          <Go href="/features" class="door big"><Capture name="02-home-camera" alt="" ratio={1.6} /><span><b>{l("Toutes les fonctionnalités", "Every feature")}</b>{l("Essayez-les dans la page.", "Try them right in the page.")}</span></Go>
          <Go href="/edited-copy" class="door"><Capture name="05-home-editing-steps" focus={[610, 430, 860, 570]} alt="" ratio={1.6} /><span><b>{l("La copie éditée", "The edited copy")}</b>{l("Tapez, le zoom vous suit.", "Type, the zoom follows.")}</span></Go>
          <Go href="/tutorials" class="door"><Capture name="15-settings-tools" focus={[600, 130, 1300, 560]} alt="" ratio={1.6} /><span><b>{l("Huit tutoriels", "Eight tutorials")}</b>{l("Dans un Rekko simulé.", "In a simulated Rekko.")}</span></Go>
        </section>
      </Sheet>
      <Outro />
    </>
  );
}
