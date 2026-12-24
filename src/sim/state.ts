/* L'état de l'app Rekko simulée. Les noms, valeurs par défaut et règles suivent
   Rekko 0.31.0. Rien n'est enregistré : tout se passe dans la page. */
import { batch, onCleanup } from "solid-js";
import { createStore, produce } from "solid-js/store";

export type View = "home" | "recordings" | "settings" | "desk";
export type Tab = "Recording" | "Audio" | "Camera" | "Tools" | "Shortcuts" | "Save to" | "About";
export type Corner = "tl" | "tr" | "bl" | "br";
export type Take = { id: number; name: string; kind: "Video" | "Edited video" | "Audio" | "Screenshot"; dur?: string; size: string; date: string; edited?: boolean; fresh?: boolean };
export type Dialog = { title: string; body: string; ok: string; cancel: string; danger?: boolean; run?: () => void };
export type Stroke = { tool: "pen" | "circle" | "arrow"; pts: [number, number][] };

export const STEPS = ["Reading the screen", "Smart zoom", "Click ripples", "Cutting dead time", "Writing the video"];
export const ZOOMS: [number, string][] = [[1.25, "Lowest"], [1.5, "Light"], [2, "Medium"], [2.5, "Strong"], [3, "Max"]];
export const COLOURS = ["#ffd60a", "#ff453a", "#30d158", "#0a84ff", "#bf5af2", "#ffffff"];
export const WINDOWS = ["main.rs - hello-rust", "Terminal", "Browser"];

const LIBRARY: Take[] = [
  { id: 1, name: "Rekko 2026-12-22 18-42-10 - Edited", kind: "Edited video", dur: "12:36", size: "148 MB", date: "Today 06:55 PM" },
  { id: 2, name: "Rekko 2026-12-22 18-42-10", kind: "Video", dur: "13:32", size: "212 MB", date: "Today 06:55 PM", edited: true },
  { id: 3, name: "Screenshot 2026-12-22 17-05-31", kind: "Screenshot", size: "1.8 MB", date: "Today 05:31 PM" },
  { id: 4, name: "Rust in 10 minutes", kind: "Video", dur: "22:08", size: "486 MB", date: "Today 02:31 PM" },
  { id: 5, name: "Voice-over intro", kind: "Audio", dur: "02:52", size: "4.2 MB", date: "Yesterday 05:31 PM" },
  { id: 6, name: "Dashboard demo", kind: "Video", dur: "06:14", size: "96 MB", date: "Yesterday 01:31 PM" },
];

const initial = () => ({
  view: "home" as View,
  tab: "Recording" as Tab,
  source: "screen" as "screen" | "window" | "area" | "audio",
  windowName: WINDOWS[0],
  area: [0.2, 0.18, 0.5, 0.5] as [number, number, number, number],
  mic: false, system: false, cam: false,
  corner: "br" as Corner, size: "M" as "S" | "M" | "L", bg: "off" as "off" | "blur" | "cut",
  moved: null as [number, number] | null,
  rec: "idle" as "idle" | "count" | "rec" | "paused",
  time: 0, count: 0,
  takes: LIBRARY,
  last: null as Take | null,
  edit: null as { percent: number; step: number; part: number } | null,
  menu: "" as "" | "source" | "shot" | "folder" | "format" | "resolution" | "release" | "steps",
  others: false, picked: "", dialog: null as Dialog | null, toast: "",
  selecting: false, selected: [] as number[],
  drawing: false, tool: "pen" as Stroke["tool"], strokes: [] as Stroke[],
  notesOpen: false, notes: "Intro (30 s)\n- Hello!\n- Today: install Rust in 10 minutes\n\n1. Download rustup\n2. Run the installer\n3. Check: rustc --version", notesSize: 16,
  snip: false,
  micTest: "idle" as "idle" | "speak" | "done", micLeft: 6,
  p: {
    format: "MP4 (H.264)", resolution: "Full HD (1080p)", fps: 30, quality: "High", countdown: 0, encoder: "Auto", tuned: false, pointer: true, hide: true,
    kbps: 192, soundFormat: "M4A (AAC)", noise: false, noiseLevel: "Medium", steady: false, steadyLevel: "Normal",
    draw: false, notes: false,
    zoom: true, level: 1.25, typing: true, read: true, output: true, clicks: true, pointing: true, sharp: true, full: false,
    dead: false, pauses: true, waits: true, speed: 4, ripple: false, colour: COLOURS[0], smooth60: false, smoothCursor: false,
    noAsk: false, auto: false,
  },
});
export type SimState = ReturnType<typeof initial>;

const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
export const clock = (s: number) => `${pad(s / 60)}:${pad(s % 60)}`;
/** 61 Mo pour 1 min 23 s, comme sur la capture. */
export const weight = (s: number) => `${Math.max(1, Math.round((s * 61) / 83))} MB`;
const stamp = () => {
  const d = new Date();
  return `Rekko ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
};

export function createSim(preset: Partial<Omit<SimState, "p">> & { p?: Partial<SimState["p"]> } = {}) {
  const base = initial();
  const [s, set] = createStore<SimState>({ ...base, ...preset, p: { ...base.p, ...preset.p } });
  let clockId = 0;
  let editId = 0;
  let toastId = 0;
  let testId = 0;
  const stopAll = () => [clockId, editId, testId].forEach(clearInterval);
  onCleanup(() => {
    stopAll();
    clearTimeout(toastId);
  });

  const say = (text: string) => {
    set("toast", text);
    clearTimeout(toastId);
    toastId = window.setTimeout(() => set("toast", ""), 3200);
  };
  const run = () => {
    clearInterval(clockId);
    clockId = window.setInterval(() => set("time", (t) => t + 0.1), 100);
  };
  const begin = () => {
    batch(() => {
      set({ rec: "rec", time: 0, count: 0, menu: "", strokes: [] });
    });
    run();
  };
  const start = () => {
    if (s.source === "audio" && !s.mic && !s.system) return say("Turn on the microphone or the system sound first.");
    if (!s.p.countdown) return begin();
    set({ rec: "count", count: s.p.countdown, menu: "" });
    clearInterval(clockId);
    clockId = window.setInterval(() => {
      if (s.count > 1) set("count", (n) => n - 1);
      else begin();
    }, 1000);
  };
  const edits = () => s.source !== "audio" && (s.p.zoom || s.p.dead || s.p.ripple || s.p.smooth60 || s.p.smoothCursor);
  const makeEdit = (take: Take) => {
    clearInterval(editId);
    set("edit", { percent: 0, step: 0, part: 0 });
    editId = window.setInterval(() => {
      const e = s.edit;
      if (!e) return clearInterval(editId);
      const percent = Math.min(100, e.percent + 1.6);
      const at = (percent / 100) * STEPS.length;
      set("edit", { percent, step: Math.min(STEPS.length - 1, Math.floor(at)), part: Math.round((at % 1) * 100) });
      if (percent < 100) return;
      clearInterval(editId);
      batch(() => {
        set({ edit: null, menu: "" });
        set("takes", (list) => {
          const i = list.findIndex((t) => t.id === take.id);
          const copy: Take = { ...take, id: Date.now(), name: `${take.name} - Edited`, kind: "Edited video", fresh: true };
          const next = list.map((t) => (t.id === take.id ? { ...t, edited: true } : t));
          next.splice(Math.max(0, i), 0, copy);
          return next;
        });
        if (s.last) set("last", "edited", true);
      });
      say("Video edited.");
    }, 90);
  };
  const stop = () => {
    clearInterval(clockId);
    const audio = s.source === "audio";
    const take: Take = { id: Date.now(), name: stamp(), kind: audio ? "Audio" : "Video", dur: clock(s.time), size: weight(s.time), date: "Now", fresh: true };
    batch(() => {
      set({ rec: "idle", time: 0, drawing: false, last: take, view: s.view === "desk" ? "home" : s.view });
      set("takes", (l) => [take, ...l]);
    });
    if (edits()) makeEdit(take);
  };

  const act = {
    say,
    toggleRecord: () => (s.rec === "idle" ? start() : s.rec === "count" ? (clearInterval(clockId), set({ rec: "idle", count: 0 })) : stop()),
    pause: () => {
      if (s.rec === "rec") {
        clearInterval(clockId);
        set("rec", "paused");
      } else if (s.rec === "paused") {
        set("rec", "rec");
        run();
      }
    },
    restart: () => {
      clearInterval(clockId);
      start();
    },
    stopEdit: () => {
      clearInterval(editId);
      set({ edit: null, menu: "" });
      say("Editing stopped. The recording stays as it was.");
    },
    makeEdit,
    shot: (what: string) => {
      const take: Take = { id: Date.now(), name: stamp().replace("Rekko", "Screenshot"), kind: "Screenshot", size: "1.8 MB", date: "Now", fresh: true };
      set("takes", (l) => [take, ...l]);
      set("menu", "");
      say(`${what} saved as PNG and copied.`);
    },
    remove: (ids: number[]) => {
      const names = s.takes.filter((t) => ids.includes(t.id));
      const drop = () => {
        batch(() => {
          set("takes", (l) => l.filter((t) => !ids.includes(t.id)));
          set({ selecting: false, selected: [], dialog: null });
          if (s.last && ids.includes(s.last.id)) set("last", null);
        });
      };
      if (s.p.noAsk) return drop();
      set("dialog", {
        title: names.length > 1 ? `Delete ${names.length} recordings?` : "Delete recording?",
        body: names.length > 1 ? "They will be moved to the Recycle Bin." : `"${names[0]?.name}" will be moved to the Recycle Bin.`,
        ok: "Delete", cancel: "Cancel", danger: true, run: drop,
      });
    },
    test: () => {
      clearInterval(testId);
      set({ micTest: "speak", micLeft: 6 });
      testId = window.setInterval(() => {
        if (s.micLeft > 1) set("micLeft", (n) => n - 1);
        else {
          clearInterval(testId);
          set("micTest", "done");
        }
      }, 700);
    },
    /** Une règle d'avertissement de Rekko : deux réglages qui se gênent. */
    advise: () => {
      const p = s.p;
      const warn = (title: string, body: string, ok: string, cancel: string, fix: Partial<SimState["p"]>) =>
        set("dialog", { title, body, ok, cancel, run: () => set("p", fix) });
      if (p.smooth60 && p.fps >= 60) return warn("Your recordings are already 60 fps", "Recording at 60 fps already makes the edited copy 60 fps, so 60 fps edited copy changes nothing now.", "Turn it off", "Leave it on", { smooth60: false });
      if (p.zoom && !p.sharp && p.level >= 2.5) return warn("Strong zooms look soft without Sharper zoom", "At 2.5× and more, small text gets blurry when it is enlarged. Sharper zoom keeps it crisp.", "Turn on Sharper zoom", "Leave it", { sharp: true });
      if (p.steady && p.steadyLevel !== "Strong" && !p.noise) return warn("A steady voice also raises the room noise", "When your voice is raised, the noise behind it (a fan, the street, the PC) comes up with it. Remove background noise keeps it down.", "Remove background noise", "Leave it", { noise: true });
      if (p.noise && p.noiseLevel === "Strong") return warn("Strong noise removal keeps only speech", "Music, an instrument or a sound you make on purpose near the microphone can be removed too. Medium keeps a trace of the room and sounds more natural.", "Use Medium", "Keep Strong", { noiseLevel: "Medium" });
    },
    reset: (next: Partial<SimState> = {}) => {
      stopAll();
      const fresh = initial();
      set(produce((x) => Object.assign(x, fresh, preset, next, { p: { ...fresh.p, ...preset.p, ...(next.p ?? {}) } })));
    },
  };
  return { s, set, act };
}
export type Sim = ReturnType<typeof createSim>;
