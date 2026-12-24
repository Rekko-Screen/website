import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { DownloadButton, useMachine } from "../components/Download.tsx";
import * as I from "../components/icons.tsx";
import { Block, Hero, Outro, Sheet } from "../components/Scene.tsx";
import { Seg } from "../components/ui.tsx";
import { megabytes, OS_NAME, useRelease, type Arch, type FileKind, type OS, type ReleaseFile } from "../data/release.ts";
import { GITHUB, usePage, useSite } from "../lib/site.tsx";

const YES = 1;
/** Ce que chaque système permet : Windows, Linux X11, Linux Wayland, macOS. */
const DIFF: [fr: string, en: string, ...cells: (0 | 1 | [string, string])[]][] = [
  ["Écran, zone, son seul, captures", "Screen, area, sound only, screenshots", YES, YES, ["Oui, il demande quel écran", "Yes, it asks which screen"], YES],
  ["Choisir une fenêtre", "Pick one window", YES, YES, 0, YES],
  ["Son de l'ordinateur", "System sound", YES, YES, YES, ["macOS 14.2 et plus", "macOS 14.2 and later"]],
  ["Encodage par la carte graphique", "Encoding on the graphics card", YES, 0, 0, YES],
  ["Cacher le pointeur", "Hide the pointer", YES, YES, 0, YES],
  ["Zoom sur la frappe et les clics", "Smart zoom on typing and clicks", YES, YES, ["En partie", "Partly"], YES],
  ["Curseur adouci", "Smooth cursor", YES, YES, 0, 0],
  ["Cacher Rekko des enregistrements", "Hide Rekko in recordings", YES, 0, 0, YES],
  ["Bulle caméra", "Camera bubble", YES, YES, ["Dans la vidéo seulement", "In the video only"], YES],
  ["Dessiner sur l'écran", "Draw on the screen", YES, YES, 0, YES],
  ["Raccourcis dans toutes les apps", "Global shortcuts", YES, YES, ["Pas toujours", "Not always"], YES],
];

function Command(props: { text: string }) {
  const { l } = useSite();
  const [ok, setOk] = createSignal(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(props.text);
      setOk(true);
      setTimeout(() => setOk(false), 1600);
    } catch {
      /* copie refusée par le navigateur : le texte reste sélectionnable */
    }
  };
  return <span class="cmd"><code>{props.text}</code><button type="button" onClick={copy} aria-label={l("Copier la commande", "Copy the command")}><Show when={ok()} fallback={<I.Copy size={16} />}><I.Check size={16} /></Show></button></span>;
}

export default function Download() {
  const { l, lang } = useSite();
  const release = useRelease();
  const machine = useMachine();
  usePage("/download");
  const [os, setOs] = createSignal<OS>(machine().os ?? "windows");
  const [arch, setArch] = createSignal<Arch>("x64");
  let touched = false;
  createEffect(() => {
    const m = machine();
    if (touched) return;
    if (m.os) setOs(m.os);
    setArch(m.arch === "universal" ? "x64" : m.arch);
  });
  const archs = createMemo((): [Arch, string][] => (os() === "windows" ? [["x64", "64-bit (x64)"], ["x86", "32-bit (x86)"], ["arm64", "ARM64"]] : os() === "linux" ? [["x64", "x64"], ["arm64", "ARM64"]] : []));
  const files = createMemo(() => release().files.filter((f) => f.os === os() && (f.arch === "universal" || f.arch === arch())));
  const KIND: Record<FileKind, [name: [string, string], text: [string, string]]> = {
    setup: [["Installateur", "Installer"], ["Pour votre compte, avec les raccourcis du menu Démarrer et du bureau.", "For your account, with Start menu and desktop shortcuts."]],
    msi: [["MSI", "MSI"], ["Pour tous les utilisateurs du PC, ou pour un déploiement en entreprise.", "For every user of the PC, or for company deployment."]],
    portable: [["Portable", "Portable"], os() === "linux" ? ["Décompressez, puis lancez Rekko/rekko.", "Unpack it, then run Rekko/rekko."] : ["Décompressez où vous voulez, puis lancez Rekko.exe.", "Unzip it anywhere, then run Rekko.exe."]],
    deb: [[".deb", ".deb"], ["Debian, Ubuntu, Mint, Pop!_OS.", "Debian, Ubuntu, Mint, Pop!_OS."]],
    rpm: [[".rpm", ".rpm"], ["Fedora et openSUSE.", "Fedora and openSUSE."]],
    appimage: [["AppImage", "AppImage"], ["Pour toutes les distributions, sans installation.", "For any distribution, with no installation."]],
    dmg: [["Image disque", "Disk image"], ["Une seule app pour Apple silicon et Intel.", "One app for Apple silicon and Intel."]],
  };
  const order: FileKind[] = ["setup", "dmg", "deb", "rpm", "appimage", "msi", "portable"];
  const sorted = () => [...files()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  const name = (kind: FileKind) => sorted().find((f) => f.kind === kind)?.name ?? "";
  const pick = (x: [string, string]) => l(x[0], x[1]);
  const File = (p: { f: ReleaseFile; main: boolean }) => (
    <li classList={{ main: p.main }}>
      <a href={p.f.url}><I.Download size={22} /><span><b>{pick(KIND[p.f.kind][0])}</b><em>{pick(KIND[p.f.kind][1])}</em><code>{p.f.name}</code></span><small>{megabytes(p.f.size, lang())}</small></a>
      <Show when={p.f.sha256}><details><summary>{l("Vérifier le fichier (SHA-256)", "Check the file (SHA-256)")}</summary><Command text={p.f.sha256!} /></details></Show>
    </li>
  );

  return (
    <>
      <Hero shot="download" title={l("Prenez Rekko", "Get Rekko")} actions={<><DownloadButton /><a class="btn" href="#files" onClick={(e) => { e.preventDefault(); document.getElementById("files")?.scrollIntoView({ behavior: "smooth" }); }}>{l("Voir tous les fichiers", "See all files")}</a></>}>
        {machine().mobile
          ? l(`Rekko ${release().version} s'installe sur un ordinateur. Ouvrez cette page sur votre PC ou votre Mac.`, `Rekko ${release().version} installs on a computer. Open this page on your PC or Mac.`)
          : l(`Version ${release().version}, publiée le ${new Date(release().date).toLocaleDateString("fr", { day: "numeric", month: "long", year: "numeric" })}. Gratuite, sans compte.`, `Version ${release().version}, released on ${new Date(release().date).toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" })}. Free, no account.`)}
      </Hero>
      <Sheet>
        <Block id="files" title={l("Choisissez votre système", "Choose your system")}>
          <div class="pickers">
            <Seg wide label={l("Système", "System")} value={os()} options={(["windows", "linux", "macos"] as OS[]).map((o) => [o, OS_NAME[o]] as const)} set={(v) => { touched = true; setOs(v); if (v === "linux" && arch() === "x86") setArch("x64"); }} />
            <Show when={archs().length}><Seg label={l("Processeur", "Processor")} value={arch()} options={archs()} set={(v) => { touched = true; setArch(v); }} /></Show>
          </div>
          <Show when={sorted().length} fallback={<p>{l("Aucun fichier pour ce choix dans cette version. ", "No file for this choice in this version. ")}<a href={`${GITHUB}/releases`}>{l("Voir toutes les versions sur GitHub", "See all releases on GitHub")}</a></p>}>
            <ul class="files"><For each={sorted()}>{(f, i) => <File f={f} main={i() === 0} />}</For></ul>
          </Show>
          <Show when={os() === "windows"}><p class="note">{l("Vous ne savez pas lequel prendre ? Dans Windows : Paramètres, Système, Informations système, « Type du système ».", "Not sure which one? In Windows: Settings, System, About, \"System type\".")}</p></Show>
          <p class="note"><a href={`${GITHUB}/releases/tag/${release().tag}`}>{l(`Cette version sur GitHub (${release().tag})`, `This release on GitHub (${release().tag})`)}</a></p>
        </Block>

        <Block title={l(`Installer sur ${OS_NAME[os()]}`, `Install on ${OS_NAME[os()]}`)}>
          <Show when={os() === "windows"}>
            <ol class="howto">
              <li><b>{l("Ouvrez le fichier téléchargé.", "Open the downloaded file.")}</b> {l("L'installateur s'occupe du reste.", "The installer takes care of the rest.")}</li>
              <li><b>{l("Si SmartScreen s'affiche", "If SmartScreen shows up")}</b>{l(", choisissez Informations complémentaires puis Exécuter quand même. Les fichiers ne sont pas encore signés.", ", choose More info, then Run anyway. The files aren't code-signed yet.")}</li>
              <li><b>{l("Acceptez la demande de Windows.", "Accept the Windows prompt.")}</b> {l("Rekko fonctionne en administrateur, la question revient à chaque lancement.", "Rekko runs as administrator, so Windows asks at each launch.")}</li>
            </ol>
            <p class="needs"><b>{l("Il faut", "You need")}</b> {l("Windows 10 1903 ou plus récent, ou Windows 11, avec WebView2 (déjà présent sur les Windows à jour). Sur une édition « N », ajoutez le Media Feature Pack.", "Windows 10 1903 or later, or Windows 11, with WebView2 (already on current Windows). On an \"N\" edition, add the Media Feature Pack.")}</p>
            <Show when={name("msi")}><p class="needs"><b>{l("En entreprise", "For companies")}</b><Command text={`msiexec /i ${name("msi")} /qn`} /></p></Show>
          </Show>
          <Show when={os() === "linux"}>
            <ul class="howto">
              <Show when={name("deb")}><li><b>Debian, Ubuntu, Mint, Pop!_OS</b><Command text={`sudo apt install ./${name("deb")}`} /></li></Show>
              <Show when={name("rpm")}><li><b>Fedora</b><Command text={`sudo dnf install ./${name("rpm")}`} /></li><li><b>openSUSE</b><Command text={`sudo zypper install ./${name("rpm")}`} /></li></Show>
              <Show when={name("appimage")}><li><b>{l("Autres distributions", "Other distributions")}</b><Command text={`chmod +x ${name("appimage")} && ./${name("appimage")}`} /></li></Show>
            </ul>
            <p class="needs"><b>{l("Il faut", "You need")}</b> {l("Ubuntu 22.04, Debian 12, Fedora 38 ou plus récent (glibc 2.35), WebKitGTK 4.1, PipeWire ou PulseAudio et, sous Wayland, le portail de partage d'écran du bureau. Rekko apporte son propre FFmpeg.", "Ubuntu 22.04, Debian 12, Fedora 38 or later (glibc 2.35), WebKitGTK 4.1, PipeWire or PulseAudio and, on Wayland, the desktop's screen-sharing portal. Rekko brings its own FFmpeg.")}</p>
          </Show>
          <Show when={os() === "macos"}>
            <ol class="howto">
              <li><b>{l("Ouvrez le .dmg", "Open the .dmg")}</b>{l(" et glissez Rekko dans Applications.", " and drag Rekko to Applications.")}</li>
              <li><b>{l("La première fois", "The first time")}</b>{l(", faites un clic droit sur Rekko puis Ouvrir. L'app n'est pas encore signée par Apple. Sinon : Confidentialité et sécurité, Ouvrir quand même.", ", right-click Rekko, then Open. The app isn't signed by Apple yet. Otherwise: Privacy & Security, Open Anyway.")}</li>
              <li><b>{l("Autorisez l'enregistrement de l'écran", "Allow Screen Recording")}</b>{l(", puis le micro et la caméra quand vous les allumez.", ", then the microphone and camera when you turn them on.")}</li>
            </ol>
            <p class="needs"><b>{l("Il faut", "You need")}</b> {l("macOS 12.3 ou plus récent, Apple silicon ou Intel. Le son de l'ordinateur demande macOS 14.2.", "macOS 12.3 or later, Apple silicon or Intel. System sound needs macOS 14.2.")}</p>
          </Show>
        </Block>

        <Block title={l("Ce qui change d'un système à l'autre", "What differs between systems")} lead={l("Tout le reste fonctionne pareil partout. Dans l'app, ce qui n'est pas possible est grisé, avec la raison.", "Everything else works the same everywhere. In the app, what isn't possible is greyed out, with the reason.")}>
          <div class="table-wrap" tabIndex={0} role="region" aria-label={l("Tableau des différences", "Table of differences")}>
            <table>
              <thead><tr><td /><For each={["Windows", "Linux X11", "Linux Wayland", "macOS"]}>{(h) => <th scope="col">{h}</th>}</For></tr></thead>
              <tbody><For each={DIFF}>{([fr, en, ...cells]) => <tr><th scope="row">{l(fr, en)}</th><For each={cells}>{(c) => <td classList={{ no: c === 0, some: Array.isArray(c) }}>{c === 1 ? <><I.Check /><span class="sr">{l("Oui", "Yes")}</span></> : c === 0 ? l("Non", "No") : pick(c)}</td>}</For></tr>}</For></tbody>
            </table>
          </div>
        </Block>

        <section class="source wrap">
          <I.GitHub size={44} />
          <div><h2>{l("Le code est ouvert", "The code is open")}</h2><p>{l("Rekko est publié sous licence AGPL-3.0. Lisez-le, construisez-le, améliorez-le.", "Rekko is released under the AGPL-3.0 licence. Read it, build it, improve it.")}</p><Command text={`git clone ${GITHUB}.git`} /></div>
          <a class="btn" href={GITHUB}>{l("Ouvrir GitHub", "Open GitHub")}</a>
        </section>
      </Sheet>
      <Outro title={l("Il ne reste qu'à appuyer.", "All that's left is to press it.")} />
    </>
  );
}
