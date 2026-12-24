/* Les tutoriels : une partie à faire soi-même dans l'app simulée, une partie en
   images sur les vraies captures, et un extrait du film quand il y en a un. */
import type { Rect } from "../components/Capture.tsx";
import type { createSim, Sim, SimState } from "../sim/state.ts";

export type T = readonly [fr: string, en: string];
export type GuideStep = {
  /** Élément à viser dans l'app simulée (attribut data-g). */
  aim: string;
  text: T;
  done: (s: SimState) => boolean;
  /** Pour « Montrez-moi » quand un clic ne suffit pas. */
  show?: (sim: Sim) => void;
};
export type PictureStep = { shot: string; focus?: Rect; title: T; text: T };
export type Tutorial = {
  slug: string; title: T; lead: T; cover: string; coverFocus?: Rect; clip?: string; clipText?: T;
  preset?: Parameters<typeof createSim>[0];
  guide: GuideStep[]; end: T; pictures: PictureStep[];
};

const drawAll = (sim: Sim) => {
  const demo = [
    { tool: "circle" as const, pts: [[330, 300], [700, 372]] as [number, number][] },
    { tool: "arrow" as const, pts: [[860, 200], [712, 318]] as [number, number][] },
  ];
  demo.forEach((k, i) =>
    setTimeout(() => {
      const [a, b] = k.pts;
      sim.set("strokes", (l) => [...l, { tool: k.tool, pts: [a, a] }]);
      let n = 0;
      const id = setInterval(() => {
        n = Math.min(1, n + 0.08);
        sim.set("strokes", sim.s.strokes.length - 1, "pts", [a, [a[0] + (b[0] - a[0]) * n, a[1] + (b[1] - a[1]) * n]]);
        if (n >= 1) clearInterval(id);
      }, 30);
    }, i * 700),
  );
};

export const TUTORIALS: Tutorial[] = [
  {
    slug: "first-recording",
    title: ["Votre premier enregistrement", "Your first recording"],
    lead: ["Du bouton rouge à la vidéo prête à partager, sans rien régler.", "From the red button to a video ready to share, with nothing to set up."],
    cover: "01-home", coverFocus: [1240, 380, 420, 360], clip: "record", clipText: ["Le bouton rouge lance l'enregistrement.", "The red button starts the recording."],
    guide: [
      { aim: "mic", text: ["Allumez le micro. Votre voix apparaît tout de suite en vert.", "Turn on the microphone. Your voice shows up in green right away."], done: (s) => s.mic },
      { aim: "system", text: ["Ajoutez le son de l'ordinateur si votre vidéo en a besoin.", "Add the computer's sound if your video needs it."], done: (s) => s.system },
      { aim: "record", text: ["Appuyez sur le gros bouton rouge. Dans l'app, Alt+R fait la même chose.", "Press the big red button. In the app, Alt+R does the same."], done: (s) => s.rec === "rec" },
      { aim: "pause", text: ["Mettez en pause quand vous voulez souffler.", "Pause whenever you need a break."], done: (s) => s.rec === "paused" },
      { aim: "pause", text: ["Reprenez : la vidéo continue au même endroit.", "Resume: the video carries on from the same point."], done: (s) => s.rec === "rec" },
      { aim: "record", text: ["Arrêtez. Votre enregistrement est déjà là.", "Stop. Your recording is already there."], done: (s) => s.rec === "idle" && !!s.last },
      { aim: "recordings", text: ["La copie éditée se prépare. Ouvrez Recordings pour voir les deux fichiers.", "The edited copy is being made. Open Recordings to see both files."], done: (s) => s.view === "recordings" },
    ],
    end: ["L'original et sa copie « - Edited » sont côte à côte. L'original n'a pas bougé.", "The original and its \"- Edited\" copy sit side by side. The original hasn't changed."],
    pictures: [
      { shot: "02-home-camera", focus: [40, 40, 820, 440], title: ["Choisissez ce que vous enregistrez", "Choose what to record"], text: ["La ligne Screen prend un écran, une fenêtre, une zone ou le son seul. Dessous, le micro et le son de l'ordinateur ont chacun leur interrupteur.", "The Screen row picks a screen, a window, an area or sound only. Below it, the microphone and the computer's sound each have a switch."] },
      { shot: "01-home", focus: [1240, 380, 420, 360], title: ["Appuyez sur le bouton rouge", "Press the red button"], text: ["Ou faites Alt+R (Option+R sur Mac). Si un compte à rebours est réglé, il s'affiche d'abord sur l'écran enregistré.", "Or press Alt+R (Option+R on a Mac). If a countdown is set, it shows on the recorded screen first."] },
      { shot: "03-home-recording", focus: [1190, 385, 520, 410], title: ["Pause, recommencer, stop", "Pause, start over, stop"], text: ["Recommencer efface ce qui vient d'être enregistré et repart de zéro. Le carré rouge arrête.", "Start over throws away what was just recorded and begins again. The red square stops."] },
      { shot: "04-home-after-recording", focus: [40, 980, 820, 250], title: ["Votre vidéo est là", "Your video is there"], text: ["L'enregistrement apparaît sur Home, avec la progression de sa copie éditée juste en dessous.", "The recording shows up on Home, with the progress of its edited copy just below."] },
      { shot: "08-recordings-grid", focus: [170, 100, 1110, 260], title: ["Retrouvez les deux fichiers", "Find both files"], text: ["Recordings, en bas à gauche, garde l'original et la copie « - Edited » l'un à côté de l'autre.", "Recordings, at the bottom left, keeps the original and the \"- Edited\" copy next to each other."] },
    ],
  },
  {
    slug: "choose-the-frame",
    title: ["Écran, fenêtre, zone ou son seul", "Screen, window, area or sound only"],
    lead: ["Ne montrez que ce qui compte, et gardez le reste pour vous.", "Show only what matters and keep the rest to yourself."],
    cover: "07-home-sound-only", coverFocus: [40, 40, 820, 440], clip: "frame", clipText: ["Écran entier, une fenêtre, une zone.", "Full screen, one window, an area."],
    guide: [
      { aim: "source", text: ["Ouvrez la ligne Screen.", "Open the Screen row."], done: (s) => s.menu === "source" },
      { aim: "source:window", text: ["Prenez une seule fenêtre : le reste de l'écran ne sera pas dans la vidéo.", "Pick one window: the rest of the screen won't be in the video."], done: (s) => s.source === "window" },
      { aim: "source", text: ["Rouvrez la liste.", "Open the list again."], done: (s) => s.menu === "source" },
      { aim: "source:area", text: ["Choisissez Select area. L'écran s'assombrit.", "Choose Select area. The screen dims."], done: (s) => s.snip },
      { aim: "desk", text: ["Tracez un cadre avec la souris.", "Drag a frame with the mouse."], done: (s) => s.source === "area" && !s.snip, show: (sim) => { let n = 0; const id = setInterval(() => { n = Math.min(1, n + 0.06); sim.set("area", [0.24, 0.16, 0.5 * n, 0.46 * n]); if (n >= 1) { clearInterval(id); setTimeout(() => sim.set({ snip: false, source: "area", view: "home" }), 400); } }, 28); } },
      { aim: "source", text: ["La taille de la zone s'affiche. Une dernière fois, rouvrez la liste.", "The size of the area shows. Open the list one last time."], done: (s) => s.menu === "source" },
      { aim: "source:audio", text: ["Sound only n'enregistre que le son, dans un fichier audio.", "Sound only records just the sound, to an audio file."], done: (s) => s.source === "audio" },
    ],
    end: ["En son seul, la caméra est grisée : un enregistrement audio n'a pas d'image.", "With sound only, the camera is greyed out: an audio recording has no picture."],
    pictures: [
      { shot: "01-home", focus: [40, 40, 820, 160], title: ["La ligne Screen", "The Screen row"], text: ["Elle indique l'écran choisi et sa taille. Cliquez pour voir les écrans, les fenêtres ouvertes et Select area.", "It shows the chosen screen and its size. Click it to see your screens, open windows and Select area."] },
      { shot: "07-home-sound-only", focus: [40, 40, 820, 440], title: ["Sound only, no video", "Sound only, no video"], text: ["Le micro et le son de l'ordinateur vont dans un fichier M4A, MP3, WAV, FLAC ou WMA.", "The microphone and the computer's sound go to an M4A, MP3, WAV, FLAC or WMA file."] },
      { shot: "12-settings-recording", focus: [600, 130, 1290, 300], title: ["Une taille jamais agrandie", "Never enlarged"], text: ["Dans Settings, Recording, les définitions plus grandes que ce que vous enregistrez sont grisées : elles alourdiraient le fichier sans montrer plus de détails.", "In Settings, Recording, sizes bigger than what you record are greyed out: they would add weight without showing more detail."] },
      { shot: "06-home-screenshot-menu", focus: [1500, 980, 500, 280], title: ["Juste une image ?", "Just a picture?"], text: ["Le bouton de capture prend tout l'écran (Alt+P) ou une zone. L'image est enregistrée en PNG et copiée dans le presse-papiers.", "The screenshot button takes the full screen (Alt+P) or an area. The picture is saved as PNG and copied to the clipboard."] },
    ],
  },
  {
    slug: "camera",
    title: ["Apparaître à l'image", "Show yourself on camera"],
    lead: ["Une bulle ronde, où vous voulez, avec ou sans votre décor.", "A round bubble, wherever you want it, with or without your room."],
    cover: "02-home-camera", coverFocus: [40, 490, 820, 470], clip: "camera", clipText: ["La bulle se déplace à la souris.", "Drag the bubble with the mouse."],
    preset: { mic: true },
    guide: [
      { aim: "cam", text: ["Allumez la caméra. Ses réglages s'ouvrent juste en dessous.", "Turn on the camera. Its options open just below."], done: (s) => s.cam },
      { aim: "corner:bl", text: ["Choisissez un coin, par exemple en bas à gauche.", "Pick a corner, bottom left for example."], done: (s) => s.corner === "bl" },
      { aim: "size:L", text: ["Passez la bulle en grande taille.", "Make the bubble large."], done: (s) => s.size === "L" },
      { aim: "bg:blur", text: ["Floutez votre décor avec Blur.", "Blur your room with Blur."], done: (s) => s.bg === "blur" },
      { aim: "record", text: ["Lancez l'enregistrement.", "Start recording."], done: (s) => s.rec === "rec" },
      { aim: "see-screen", text: ["Regardez l'écran enregistré.", "Look at the recorded screen."], done: (s) => s.view === "desk" },
      { aim: "bubble", text: ["Attrapez la bulle et posez-la ailleurs. La vidéo suit.", "Grab the bubble and drop it elsewhere. The video follows."], done: (s) => !!s.moved, show: (sim) => { let n = 0; const id = setInterval(() => { n = Math.min(1, n + 0.05); sim.set("moved", [0.03 + 0.62 * n, 0.5 - 0.4 * n]); if (n >= 1) clearInterval(id); }, 28); } },
    ],
    end: ["Sur Home, le coin affiche maintenant « moved ». Choisir un coin remet la bulle à sa place.", "On Home, the corner now reads \"moved\". Picking a corner puts the bubble back."],
    pictures: [
      { shot: "02-home-camera", focus: [40, 490, 820, 470], title: ["Les réglages sont sur Home", "The options are on Home"], text: ["Device choisit la webcam, Corner le coin, Size la taille (S, M ou L), Background le décor.", "Device picks the webcam, Corner the corner, Size the size (S, M or L), Background the room."] },
      { shot: "14-settings-camera", focus: [600, 130, 1300, 510], title: ["Les mêmes dans Settings", "The same in Settings"], text: ["Off garde votre décor, Blur le floute, Silhouette l'enlève et ne garde que vous.", "Off keeps your room, Blur blurs it, Silhouette removes it and keeps only you."] },
    ],
  },
  {
    slug: "draw-and-notes",
    title: ["Dessiner et garder ses notes", "Draw, and keep your notes"],
    lead: ["Entourez ce qui compte pendant que vous parlez. Vos notes, elles, ne sont pas dans la vidéo.", "Circle what matters while you talk. Your notes stay out of the video."],
    cover: "20-notes-window", clip: "draw", clipText: ["Une flèche, un cercle, puis une pause.", "An arrow, a circle, then a pause."],
    preset: { mic: true },
    guide: [
      { aim: "settings", text: ["Ouvrez Settings.", "Open Settings."], done: (s) => s.view === "settings" },
      { aim: "tab:Tools", text: ["Allez dans Tools.", "Go to Tools."], done: (s) => s.tab === "Tools" },
      { aim: "draw", text: ["Allumez Draw.", "Turn on Draw."], done: (s) => s.p.draw },
      { aim: "notes", text: ["Allumez aussi Notes.", "Turn on Notes too."], done: (s) => s.p.notes },
      { aim: "back", text: ["Revenez à Home.", "Go back to Home."], done: (s) => s.view === "home" },
      { aim: "record", text: ["Lancez l'enregistrement.", "Start recording."], done: (s) => s.rec === "rec" },
      { aim: "open-notes", text: ["Ouvrez vos notes. Dans l'app, c'est Alt+N.", "Open your notes. In the app, that's Alt+N."], done: (s) => s.notesOpen },
      { aim: "open-draw", text: ["Passez en mode dessin. Dans l'app, c'est Alt+D.", "Switch to drawing. In the app, that's Alt+D."], done: (s) => s.drawing },
      { aim: "desk", text: ["Dessinez sur l'écran : 1 stylo, 2 cercle, 3 flèche. Ctrl+Z annule, Delete efface tout.", "Draw on the screen: 1 pen, 2 circle, 3 arrow. Ctrl+Z undoes, Delete wipes everything."], done: (s) => s.strokes.length >= 2 && (s.strokes[s.strokes.length - 1]?.pts.length ?? 0) > 1, show: drawAll },
      { aim: "esc", text: ["Quittez le dessin avec Esc.", "Leave drawing with Esc."], done: (s) => !s.drawing && s.view === "home" },
    ],
    end: ["Les traits sont dans la vidéo. La fenêtre de notes n'y est pas.", "The strokes are in the video. The notes window isn't."],
    pictures: [
      { shot: "15-settings-tools", focus: [600, 130, 1300, 340], title: ["Activez Draw et Notes", "Turn on Draw and Notes"], text: ["Les deux sont dans Settings, Tools, sous While recording. Chacun a son raccourci.", "Both are in Settings, Tools, under While recording. Each has its own shortcut."] },
      { shot: "20-notes-window", title: ["Vous seul voyez cette fenêtre", "Only you see this window"], text: ["Écrivez votre plan ou vos phrases. A− et A+ changent la taille du texte.", "Write your outline or your lines. A− and A+ change the text size."] },
      { shot: "16-settings-shortcuts", focus: [600, 125, 1300, 410], title: ["Changez les raccourcis", "Change the shortcuts"], text: ["Cliquez sur un raccourci, puis appuyez sur les nouvelles touches. Ils marchent dans toutes les apps tant que Rekko tourne.", "Click a shortcut, then press the new keys. They work in every app while Rekko runs."] },
    ],
  },
  {
    slug: "edited-copy",
    title: ["Régler la copie éditée", "Tune the edited copy"],
    lead: ["Zoom, ondes de clic et temps morts : chaque aide a son interrupteur.", "Zoom, click ripples and dead time: each helper has its own switch."],
    cover: "15b-settings-tools-full", coverFocus: [600, 490, 1300, 420], clip: "zoom", clipText: ["Le zoom intelligent, puis les ondes de clic.", "Smart zoom, then click ripples."],
    preset: { mic: true },
    guide: [
      { aim: "settings", text: ["Ouvrez Settings.", "Open Settings."], done: (s) => s.view === "settings" },
      { aim: "tab:Tools", text: ["Allez dans Tools.", "Go to Tools."], done: (s) => s.tab === "Tools" },
      { aim: "zoom:2", text: ["Montez le zoom à Medium. Vous pouvez aussi tourner le cercle.", "Raise the zoom to Medium. You can also turn the circle."], done: (s) => s.p.level >= 2 },
      { aim: "dead", text: ["Allumez Cut dead time pour couper les silences.", "Turn on Cut dead time to cut the silences."], done: (s) => s.p.dead },
      { aim: "ripple", text: ["Allumez Cursor highlight : chaque clic fera une onde.", "Turn on Cursor highlight: every click will make a ripple."], done: (s) => s.p.ripple },
      { aim: "back", text: ["Revenez à Home.", "Go back to Home."], done: (s) => s.view === "home" },
      { aim: "record", text: ["Enregistrez quelques secondes.", "Record for a few seconds."], done: (s) => s.rec === "rec" },
      { aim: "record", text: ["Arrêtez.", "Stop."], done: (s) => s.rec === "idle" && !!s.last },
      { aim: "progress", text: ["Ouvrez la progression pour voir les cinq étapes.", "Open the progress line to see the five steps."], done: (s) => s.menu === "steps" || (!!s.last && !s.edit) },
    ],
    end: ["À la fin, la copie « - Edited » rejoint l'original dans Recordings.", "When it's done, the \"- Edited\" copy joins the original in Recordings."],
    pictures: [
      { shot: "15b-settings-tools-full", focus: [600, 490, 1300, 420], title: ["Le niveau du zoom", "The zoom level"], text: ["Le cercle va de 1,25× (Lowest) à 3× (Max). Le zoom est allumé par défaut, au niveau le plus doux.", "The circle goes from 1.25× (Lowest) to 3× (Max). Smart zoom is on by default, at its gentlest."] },
      { shot: "15b-settings-tools-full", focus: [640, 900, 1260, 670], title: ["Ce que le zoom suit", "What the zoom follows"], text: ["La frappe, le résultat d'une commande, plusieurs clics au même endroit, la souris posée pendant que vous parlez. Chaque règle se coupe à part.", "Typing, the output of a command, several clicks in one place, the mouse resting while you speak. Each rule can be turned off on its own."] },
      { shot: "15b-settings-tools-full", focus: [630, 1575, 1270, 580], title: ["Temps morts et clics", "Dead time and clicks"], text: ["Les silences de 1,5 s ou plus sont coupés. Les attentes de 3 s ou plus passent 2, 4 ou 8 fois plus vite.", "Silences of 1.5 s or more are cut. Waits of 3 s or more play 2, 4 or 8 times faster."] },
      { shot: "05-home-editing-steps", focus: [610, 430, 860, 570], title: ["Les cinq étapes", "The five steps"], text: ["Lecture de l'écran, zoom, ondes, temps morts, écriture de la vidéo. Vous pouvez arrêter : l'original reste comme il est.", "Reading the screen, zoom, ripples, dead time, writing the video. You can stop it: the original stays as it is."] },
    ],
  },
  {
    slug: "clean-voice",
    title: ["Une voix propre, sans studio", "A clean voice, without a studio"],
    lead: ["Le ventilateur, le clavier et la rue disparaissent pendant que vous parlez.", "The fan, the keyboard and the street go away while you speak."],
    cover: "13-settings-audio", coverFocus: [600, 350, 1300, 460], clip: "voice", clipText: ["Votre voix et le son de l'ordinateur.", "Your voice and the computer's sound."],
    guide: [
      { aim: "settings", text: ["Ouvrez Settings.", "Open Settings."], done: (s) => s.view === "settings" },
      { aim: "tab:Audio", text: ["Allez dans Audio.", "Go to Audio."], done: (s) => s.tab === "Audio" },
      { aim: "noise", text: ["Allumez Remove background noise.", "Turn on Remove background noise."], done: (s) => s.p.noise },
      { aim: "steady", text: ["Allumez Keep my voice at a steady volume.", "Turn on Keep my voice at a steady volume."], done: (s) => s.p.steady },
      { aim: "mictest", text: ["Testez : dans l'app, vous parlez 6 secondes. Ici, c'est simulé.", "Test it: in the app you speak for 6 seconds. Here it's simulated."], done: (s) => s.micTest === "speak" },
      { aim: "mictest", text: ["Attendez la fin du test.", "Wait for the test to end."], done: (s) => s.micTest === "done", show: () => {} },
    ],
    end: ["Vous écoutez votre voix avant et après, avec le bruit gagné. Rien n'est gardé.", "You hear your voice before and after, with how much quieter the room got. Nothing is saved."],
    pictures: [
      { shot: "13-settings-audio", focus: [600, 415, 1300, 180], title: ["Retirer le bruit de fond", "Remove background noise"], text: ["Light et Medium gardent une trace de la pièce pour un son naturel. Strong ne garde que la parole.", "Light and Medium keep a trace of the room for a natural sound. Strong keeps only speech."] },
      { shot: "13-settings-audio", focus: [600, 610, 1300, 190], title: ["Un volume régulier", "A steady volume"], text: ["Votre voix monte quand vous vous éloignez et baisse quand vous vous rapprochez. Les silences ne sont jamais amplifiés.", "Your voice is raised when you move away and lowered when you come close. Silence is never pushed up."] },
      { shot: "13-settings-audio", focus: [600, 820, 1300, 320], title: ["Tester son micro", "Test your microphone"], text: ["Six secondes, puis deux lectures : le son reçu et le son nettoyé.", "Six seconds, then two players: the sound as it came in and the cleaned one."] },
    ],
  },
  {
    slug: "tidy-up",
    title: ["Retrouver et ranger ses fichiers", "Find and tidy your files"],
    lead: ["Vidéos, sons et captures au même endroit.", "Videos, sounds and screenshots in one place."],
    cover: "09-recordings-select", coverFocus: [160, 20, 2240, 860], clip: "copies", clipText: ["L'original et sa copie éditée.", "The original and its edited copy."],
    guide: [
      { aim: "recordings", text: ["Ouvrez Recordings, en bas à gauche.", "Open Recordings, at the bottom left."], done: (s) => s.view === "recordings" },
      { aim: "folder", text: ["Le bouton dossier ouvre vos dossiers.", "The folder button opens your folders."], done: (s) => s.menu === "folder" },
      { aim: "folder:Videos", text: ["Choisissez Videos.", "Choose Videos."], done: (s) => s.menu === "" },
      { aim: "select", text: ["Pour faire du tri, cliquez sur Select.", "To sort things out, click Select."], done: (s) => s.selecting },
      { aim: "file:2", text: ["Cochez un premier fichier.", "Tick a first file."], done: (s) => s.selected.length >= 1 },
      { aim: "file:5", text: ["Puis un deuxième.", "Then a second one."], done: (s) => s.selected.length >= 2 },
      { aim: "delete", text: ["Supprimez les deux d'un coup.", "Delete both at once."], done: (s) => !!s.dialog },
      { aim: "ok", text: ["Rekko demande confirmation. Acceptez.", "Rekko asks first. Confirm."], done: (s) => !s.dialog && !s.selecting },
    ],
    end: ["Les fichiers vont dans la Corbeille, pas dans le vide. Vous pouvez encore les reprendre.", "The files go to the Recycle Bin, not into thin air. You can still get them back."],
    pictures: [
      { shot: "08-recordings-grid", focus: [160, 100, 2240, 730], title: ["Une carte par fichier", "One card per file"], text: ["Nom, durée, poids, date et type. Les boutons lisent le fichier, le montrent dans son dossier ou le suppriment.", "Name, length, size, date and kind. The buttons play the file, show it in its folder or delete it."] },
      { shot: "10-recordings-folders", focus: [1960, 20, 440, 340], title: ["Ouvrir un dossier", "Open a folder"], text: ["Vidéos, sons et images vont dans un dossier Rekko de vos dossiers habituels. Tout se change dans Settings, Save to.", "Videos, sounds and pictures go to a Rekko folder in your usual folders. Change them in Settings, Save to."] },
      { shot: "09-recordings-select", focus: [160, 20, 2240, 860], title: ["Sélectionner plusieurs", "Select several"], text: ["Cochez ce que vous voulez, ou Select all, puis supprimez en une fois.", "Tick what you want, or Select all, then delete in one go."] },
      { shot: "11-recordings-delete-dialog", focus: [845, 560, 870, 310], title: ["Une question avant de supprimer", "A question before deleting"], text: ["Le fichier part à la Corbeille. Delete without asking retire la question, si vous préférez.", "The file goes to the Recycle Bin. Delete without asking removes the question, if you prefer."] },
    ],
  },
  {
    slug: "go-back",
    title: ["Revenir à une version précédente", "Go back to an earlier version"],
    lead: ["Une nouvelle version ne vous va pas ? Reprenez l'ancienne depuis les réglages.", "A new version doesn't suit you? Take the old one back from Settings."],
    cover: "19-settings-other-versions", coverFocus: [600, 460, 1300, 620],
    guide: [
      { aim: "settings", text: ["Ouvrez Settings.", "Open Settings."], done: (s) => s.view === "settings" },
      { aim: "tab:About", text: ["Allez dans About.", "Go to About."], done: (s) => s.tab === "About" },
      { aim: "others", text: ["Dépliez Other versions.", "Unfold Other versions."], done: (s) => s.others },
      { aim: "release", text: ["Ouvrez la liste et choisissez 0.29.1.", "Open the list and pick 0.29.1."], done: (s) => !!s.picked, show: (sim) => { sim.set("menu", "release"); setTimeout(() => sim.set({ picked: "0.29.1", menu: "" }), 900); } },
      { aim: "goback", text: ["Rekko dit ce que vous perdez. Cliquez sur Go back.", "Rekko says what you lose. Click Go back."], done: (s) => !!s.dialog },
      { aim: "ok", text: ["Il demande une dernière fois. Ici, rien n'est installé.", "It asks one last time. Here, nothing is installed."], done: (s) => !s.dialog && !s.picked },
    ],
    end: ["Install automatically est coupé pour que Rekko reste sur la version choisie. Check now ramène la plus récente.", "Install automatically is turned off so Rekko stays on the version you chose. Check now brings the newest one back."],
    pictures: [
      { shot: "18-settings-about-updates", focus: [600, 455, 1300, 330], title: ["Un seul bouton", "One button"], text: ["Check now cherche une nouvelle version. Quand il y en a une, il devient Install.", "Check now looks for a new version. When there is one, it becomes Install."] },
      { shot: "19-settings-other-versions", focus: [600, 750, 1300, 330], title: ["Les autres versions", "Other versions"], text: ["Toutes les versions depuis la 0.10.0, marquées plus récentes ou plus anciennes, avec ce qui change avant de confirmer.", "Every version since 0.10.0, marked newer or older, with what changes before you confirm."] },
    ],
  },
];
export const tutorial = (slug: string) => TUTORIALS.find((t) => t.slug === slug);
