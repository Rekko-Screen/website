/* Rekko, à manipuler dans la page. Même disposition que l'app : Home, Recordings,
   Settings, les menus, les avertissements et la fenêtre de notes. */
import { createEffect, createMemo, createSignal, For, Index, Match, onCleanup, onMount, Show, Switch as Cases, type JSX } from "solid-js";
import * as I from "../components/icons.tsx";
import { Seg, Switch } from "../components/ui.tsx";
import { theme } from "../lib/site.tsx";
import { hit } from "../lib/sound.ts";
import Desk from "./Desk.tsx";
import Dial from "./Dial.tsx";
import { clock, COLOURS, STEPS, weight, WINDOWS, type Sim, type SimState, type Tab } from "./state.ts";

const TABS: [Tab, () => JSX.Element][] = [
  ["Recording", I.Screen], ["Audio", I.Mic], ["Camera", I.Camera], ["Tools", I.Tools], ["Shortcuts", I.Keys], ["Save to", I.Folder], ["About", I.Info],
];
const CORNERS = [["tl", "↖", "Top left"], ["tr", "↗", "Top right"], ["bl", "↙", "Bottom left"], ["br", "↘", "Bottom right"]] as const;
const VERSIONS = ["0.30.0", "0.29.1", "0.29.0", "0.28.0", "0.27.0"];

/** Niveau en direct : 60 barres, la plus récente à droite. */
function Trace(props: { on: boolean; seed: number; frozen?: boolean }) {
  const [bars, setBars] = createSignal<number[]>(Array(60).fill(0));
  let t = props.seed * 7;
  const id = setInterval(() => {
    if (props.frozen) return;
    t += 0.05;
    const talk = 0.55 + 0.45 * Math.sin(t * 1.3 + props.seed);
    const v = props.on ? Math.min(1, Math.max(0.12, talk * (0.62 + 0.3 * Math.sin(t * 9 + props.seed) + 0.16 * Math.sin(t * 23)))) : 0;
    setBars((b) => [...b.slice(1), v]);
  }, 70);
  onCleanup(() => clearInterval(id));
  return <div class="trace" aria-hidden="true"><Index each={bars()}>{(h, i) => <i style={{ transform: `scaleY(${h()})`, opacity: 0.35 + (0.65 * i) / 60 }} />}</Index></div>;
}

function Line(props: { icon?: () => JSX.Element; name: JSX.Element; children?: JSX.Element; sub?: boolean }) {
  return (
    <div class="s-line" classList={{ sub: props.sub }}>
      <Show when={props.icon}>{(ic) => <span class="s-ico">{ic()()}</span>}</Show>
      <span class="s-name">{props.name}</span>
      {props.children}
    </div>
  );
}

export default function SimApp(props: { sim: Sim; label: string }) {
  const { s, set, act } = props.sim;
  let shell!: HTMLDivElement;
  const [k, setK] = createSignal(1);
  const [narrow, setNarrow] = createSignal(false);
  const W = () => (narrow() ? 440 : 1024);
  const H = () => (narrow() ? 760 : 640);
  onMount(() => {
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      setNarrow(w < 640);
      setK(w / (w < 640 ? 440 : 1024));
    });
    ro.observe(shell);
    onCleanup(() => ro.disconnect());
  });
  const p = <K extends keyof SimState["p"]>(key: K, v: SimState["p"][K]) => {
    set("p", key, v as never);
    act.advise();
  };
  const busy = () => s.rec !== "idle";
  const count = createMemo(() => s.selected.length);
  createEffect(() => { if (s.rec === "rec" && s.time === 0) hit("start"); });

  const Source = () => {
    const info = createMemo((): [() => JSX.Element, string, string] =>
      s.source === "audio" ? [I.Wave, "Sound only, no video", "Microphone and system sound · M4A (AAC)"]
        : s.source === "window" ? [I.Window, s.windowName, "Window · 1280 × 860"]
          : s.source === "area" ? [I.Area, "Selected area", `${Math.round(s.area[2] * 1920)} × ${Math.round(s.area[3] * 1080)}`]
            : [I.Screen, "Screen 1", "1920 × 1080 · main"]);
    return (
      <div class="s-pop">
        <button type="button" class="s-row press" disabled={busy()} data-g="source" aria-expanded={s.menu === "source"} onClick={() => set("menu", s.menu === "source" ? "" : "source")}>
          <span class="s-ico">{info()[0]()}</span>
          <span class="s-two"><b>{info()[1]}</b><small>{info()[2]}</small></span>
          <span class="chev"><I.Chevron size={14} /></span>
        </button>
        <Show when={s.menu === "source"}>
          <div class="s-menu wide">
            <button type="button" data-g="source:screen" onClick={() => set({ source: "screen", menu: "" })}><I.Screen /> Screen 1 <small>1920 × 1080</small></button>
            <For each={WINDOWS}>{(w, i) => <button type="button" data-g={i() ? undefined : "source:window"} onClick={() => set({ source: "window", windowName: w, menu: "" })}><I.Window /> {w}</button>}</For>
            <button type="button" data-g="source:area" onClick={() => set({ snip: true, view: "desk", menu: "", area: [0, 0, 0, 0] })}><I.Area /> Select area</button>
            <button type="button" data-g="source:audio" onClick={() => set({ source: "audio", cam: false, menu: "" })}><I.Wave /> Sound only, no video</button>
          </div>
        </Show>
      </div>
    );
  };

  const CamLines = () => (
    <>
      <Seg label="Corner" g="corner" value={s.moved ? ("" as never) : s.corner} options={CORNERS} set={(v) => set({ corner: v, moved: null })} />
    </>
  );

  const Home = () => (
    <div class="s-home">
      <div class="s-left" classList={{ dim: busy() }}>
        <p class="s-cap">{s.source === "audio" ? "Source" : "Screen"}</p>
        <Source />
        <p class="s-cap">Sound</p>
        <div class="s-card">
          <div class="s-row"><span class="s-ico"><I.Mic /></span><span class="s-two"><b>Microphone <em>{s.mic ? "Microphone (Realtek(R) Audio)" : ""}</em></b><Show when={s.mic} fallback={<small>Off</small>}><Trace on seed={1} frozen={s.rec === "paused"} /></Show></span><Switch label="Microphone" g="mic" disabled={busy()} on={s.mic} set={(v) => set("mic", v)} /></div>
          <div class="s-row"><span class="s-ico"><I.Speaker /></span><span class="s-two"><b>System sound <em>{s.system ? "Speakers (Realtek(R) Audio)" : ""}</em></b><Show when={s.system} fallback={<small>Off</small>}><Trace on seed={4} frozen={s.rec === "paused"} /></Show></span><Switch label="System sound" g="system" disabled={busy()} on={s.system} set={(v) => set("system", v)} /></div>
        </div>
        <p class="s-cap">Camera</p>
        <div class="s-card" classList={{ off: s.source === "audio" }}>
          <div class="s-row"><span class="s-ico"><I.Camera /></span><span class="s-two"><b>Camera</b><small>{s.source === "audio" ? "Audio-only recordings have no video." : s.cam ? "HD Webcam" : "Off"}</small></span><Switch label="Camera" g="cam" disabled={busy() || s.source === "audio"} on={s.cam} set={(v) => set("cam", v)} /></div>
          <Show when={s.cam}>
            <div class="s-tree">
              <div><span>Device</span><span class="s-select">HD Webcam <I.Chevron size={13} /></span></div>
              <div><span>Corner <Show when={s.moved}><small>moved</small></Show></span><CamLines /></div>
              <div><span>Size</span><Seg label="Size" g="size" value={s.size} options={[["S", "S"], ["M", "M"], ["L", "L"]]} set={(v) => set("size", v)} /></div>
              <div><span>Background</span><Seg label="Background" g="bg" value={s.bg} options={[["off", "Off"], ["blur", "Blur"], ["cut", "Cut out"]]} set={(v) => set("bg", v)} /></div>
            </div>
          </Show>
        </div>
        <Show when={s.last && !busy() ? s.last : null}>
          {(t) => (
            <div class="s-card s-take" data-g="take">
              <div><b>{t().name}</b><small>{t().dur} · {t().size}</small></div>
              <button type="button" class="s-btn" aria-label="Play" onClick={() => act.say("Demo: nothing was recorded.")}><I.Play /></button>
              <button type="button" class="s-btn" aria-label="Show in folder" onClick={() => set({ view: "recordings" })}><I.Folder /></button>
              <button type="button" class="s-btn" aria-label="Delete" onClick={() => act.remove([t().id])}><I.Trash /></button>
            </div>
          )}
        </Show>
        <Show when={s.edit}>
          {(e) => (
            <div class="s-card s-edit">
              <button type="button" class="s-prog" data-g="progress" onClick={() => set("menu", "steps")}>
                <small>{STEPS[e().step]}… {Math.round(e().percent)}% · step {e().step + 1} of 5</small>
                <span><i style={{ width: `${e().percent}%` }} /></span>
              </button>
              <button type="button" class="s-text" onClick={act.stopEdit}>Stop</button>
            </div>
          )}
        </Show>
      </div>
      <div class="s-right">
        <div class="s-controls">
          <Show when={busy()}><button type="button" class="s-btn big" data-g="restart" aria-label="Start over" onClick={act.restart}><I.Restart size={22} /></button></Show>
          <button type="button" class="s-rec" classList={{ live: s.rec === "rec" || s.rec === "paused", count: s.rec === "count" }} data-g="record" aria-label={busy() ? "Stop" : "Record"} onPointerDown={() => hit("down")} onClick={() => { hit(busy() ? "stop" : "up"); act.toggleRecord(); }}>
            <i>{s.rec === "count" ? s.count : ""}</i>
          </button>
          <Show when={busy()}><button type="button" class="s-btn big" data-g="pause" aria-label={s.rec === "paused" ? "Resume" : "Pause"} onClick={act.pause}><Show when={s.rec === "paused"} fallback={<I.Pause size={22} />}><I.Play size={22} /></Show></button></Show>
        </div>
        <p class="s-time" classList={{ on: s.rec === "rec" }}>{clock(s.time)}</p>
        <p class="s-hint">{s.rec === "idle" ? "or press Alt+R" : s.rec === "count" ? "Get ready…" : s.rec === "paused" ? "Paused" : weight(s.time)}</p>
        <Show when={busy() && s.rec !== "count" && (s.p.draw || s.p.notes || s.cam)}>
          <div class="s-live">
            <Show when={s.p.draw}><button type="button" data-g="open-draw" onClick={() => set({ view: "desk", drawing: true })}><I.Pen /> Alt+D</button></Show>
            <Show when={s.p.notes}><button type="button" data-g="open-notes" onClick={() => set("notesOpen", !s.notesOpen)}><I.Notes /> Alt+N</button></Show>
            <button type="button" data-g="see-screen" onClick={() => set("view", "desk")}><I.Screen /> See the screen</button>
          </div>
        </Show>
      </div>
      <div class="s-bottom">
        <button type="button" class="s-foot" data-g="recordings" disabled={busy()} onClick={() => set({ view: "recordings", menu: "" })}><I.List /> Recordings</button>
        <span class="grow" />
        <div class="s-pop">
          <button type="button" class="s-btn" data-g="shot" aria-label="Screenshot" onClick={() => set("menu", s.menu === "shot" ? "" : "shot")}><I.Shot /></button>
          <Show when={s.menu === "shot"}>
            <div class="s-menu up">
              <button type="button" data-g="shot:full" onClick={() => act.shot("Full screen")}><I.Screen /> Full screen <kbd>Alt+P</kbd></button>
              <button type="button" onClick={() => act.shot("Selected area")}><I.Area /> Select area</button>
            </div>
          </Show>
        </div>
        <button type="button" class="s-btn" data-g="settings" aria-label="Settings" disabled={busy()} onClick={() => set({ view: "settings", menu: "" })}><I.Sliders /></button>
      </div>
    </div>
  );

  const Recordings = () => (
    <div class="s-page">
      <header>
        <Show when={s.selecting} fallback={<><button type="button" class="s-btn" data-g="back" aria-label="Back" onClick={() => set("view", "home")}><I.Back /></button><b>Recordings</b></>}>
          <button type="button" class="s-btn" aria-label="Cancel" onClick={() => set({ selecting: false, selected: [] })}><I.Close /></button><b>{count()} selected</b>
        </Show>
        <span class="grow" />
        <Show when={s.selecting} fallback={<button type="button" class="s-text" data-g="select" onClick={() => set("selecting", true)}>Select</button>}>
          <button type="button" class="s-text" onClick={() => set("selected", s.takes.map((t) => t.id))}>Select all</button>
        </Show>
        <Show when={!s.selecting}>
          <div class="s-pop">
            <button type="button" class="s-btn" data-g="folder" aria-label="Open a folder" onClick={() => set("menu", s.menu === "folder" ? "" : "folder")}><I.Folder /></button>
            <Show when={s.menu === "folder"}>
              <div class="s-menu right">
                <For each={[["Videos", I.Film], ["Audio", I.Wave], ["Images", I.Shot]] as const}>{([n, Ic]) => <button type="button" data-g={`folder:${n}`} onClick={() => { set("menu", ""); act.say(`Opens your ${n} folder.`); }}><Ic /> {n}</button>}</For>
              </div>
            </Show>
          </div>
        </Show>
      </header>
      <div class="s-grid">
        <For each={s.takes}>
          {(t, i) => (
            <div class="s-file" classList={{ picked: s.selected.includes(t.id), fresh: t.fresh }} data-g={`file:${i()}`} onClick={() => s.selecting && set("selected", (l) => (l.includes(t.id) ? l.filter((x) => x !== t.id) : [...l, t.id]))}>
              <div class="s-file-top">
                <Show when={s.selecting}><span class="tick" classList={{ on: s.selected.includes(t.id) }}><I.Check size={13} /></span></Show>
                <span class="s-ico"><Cases fallback={<I.Film />}><Match when={t.kind === "Audio"}><I.Wave /></Match><Match when={t.kind === "Screenshot"}><I.Shot /></Match></Cases></span>
                <span><b>{t.name}</b><small>{[t.dur, t.size, t.date].filter(Boolean).join(" · ")}</small></span>
              </div>
              <div class="s-file-end"><small>{t.kind}</small><span class="grow" />
                <Show when={!s.selecting}>
                  <Show when={t.kind === "Video" && !t.edited && !s.edit}><button type="button" class="s-btn" aria-label="Make the edited copy" title="Make the edited copy" onClick={() => { act.makeEdit(t); act.say("Making the edited copy…"); }}><I.Zoom /></button></Show>
                  <button type="button" class="s-btn" aria-label="Play" onClick={() => act.say("Demo: there is no real file here.")}><I.Play /></button>
                  <button type="button" class="s-btn" aria-label="Show in folder" onClick={() => act.say("Opens the folder with the file selected.")}><I.Folder /></button>
                  <button type="button" class="s-btn" aria-label="Delete" data-g={i() === 0 ? "delete-one" : undefined} onClick={() => act.remove([t.id])}><I.Trash /></button>
                </Show>
              </div>
            </div>
          )}
        </For>
      </div>
      <Show when={s.selecting}><button type="button" class="s-delete" data-g="delete" disabled={!count()} onClick={() => act.remove([...s.selected])}><I.Trash /> Delete ({count()})</button></Show>
    </div>
  );

  const Pick = (q: { g: string; menu: SimState["menu"]; value: string; list: string[]; off?: string[]; set: (v: string) => void }) => (
    <div class="s-pop">
      <button type="button" class="s-select" data-g={q.g} onClick={() => set("menu", s.menu === q.menu ? "" : q.menu)}>{q.value} <I.Chevron size={13} /></button>
      <Show when={s.menu === q.menu}><div class="s-menu right"><For each={q.list}>{(v) => <button type="button" disabled={q.off?.includes(v)} onClick={() => { q.set(v); set("menu", ""); }}>{v}</button>}</For></div></Show>
    </div>
  );
  const Tog = (q: { k: keyof SimState["p"]; name: string }) => <Switch label={q.name} g={q.k} on={s.p[q.k] as boolean} set={(v) => p(q.k, v as never)} />;

  const Settings = () => (
    <div class="s-page">
      <header><button type="button" class="s-btn" data-g="back" aria-label="Back" onClick={() => set({ view: "home", menu: "" })}><I.Back /></button><b>Settings</b></header>
      <div class="s-set">
        <nav><For each={TABS}>{([t, Ic]) => <button type="button" classList={{ on: s.tab === t }} data-g={`tab:${t}`} onClick={() => set({ tab: t, menu: "" })}>{Ic()} <span>{t}</span></button>}</For></nav>
        <div class="s-body">
          <Cases>
            <Match when={s.tab === "Recording"}>
              <div class="s-card pad">
                <Line icon={I.Film} name="Format"><Pick g="format" menu="format" value={s.p.format} list={["MP4 (H.264)", "MP4 (HEVC)", "WMV"]} set={(v) => p("format", v)} /></Line>
                <Line icon={I.Area} name="Resolution"><Pick g="resolution" menu="resolution" value={s.p.resolution} list={["Original", "4K (2160p)", "2K (1440p)", "Full HD (1080p)", "HD (720p)", "480p", "360p", "240p", "144p"]} off={["4K (2160p)", "2K (1440p)"]} set={(v) => p("resolution", v)} /></Line>
                <Line icon={I.Wave} name="Frame rate"><Seg label="Frame rate" g="fps" value={s.p.fps} options={[[15, "15"], [30, "30"], [60, "60"]]} set={(v) => p("fps", v)} /></Line>
                <Line icon={I.Dial} name="Quality" />
                <Seg wide label="Quality" g="quality" value={s.p.quality} options={["Lowest", "Low", "Good", "High", "Very high", "Maximum"].map((q) => [q, q] as const)} set={(v) => p("quality", v)} />
              </div>
              <div class="s-card pad">
                <Line icon={I.Clock} name="Countdown"><Seg label="Countdown" g="countdown" value={s.p.countdown} options={[[0, "Off"], [3, "3s"], [5, "5s"], [10, "10s"]]} set={(v) => p("countdown", v)} /></Line>
                <Line icon={I.Chip} name="Encoder"><Seg label="Encoder" g="encoder" value={s.p.encoder} options={[["Auto", "Auto"], ["GPU", "GPU"], ["CPU", "CPU"]]} set={(v) => p("encoder", v)} /></Line>
                <Line icon={I.Dial} name="Tuned for screens"><Tog k="tuned" name="Tuned for screens" /></Line>
              </div>
              <div class="s-card pad">
                <Line icon={I.Cursor} name="Mouse pointer"><Tog k="pointer" name="Mouse pointer" /></Line>
                <Line icon={I.Eye} name="Hide Rekko in recordings"><Tog k="hide" name="Hide Rekko in recordings" /></Line>
              </div>
            </Match>
            <Match when={s.tab === "Audio"}>
              <div class="s-card pad">
                <Line icon={I.Dial} name="Sound quality"><Seg label="Sound quality" value={s.p.kbps} options={[[128, "128"], [192, "192"], [256, "256"], [320, "320"]]} set={(v) => p("kbps", v)} /></Line>
                <Line icon={I.Wave} name="Sound-only format"><Pick g="soundFormat" menu="format" value={s.p.soundFormat} list={["M4A (AAC)", "MP3", "WAV", "FLAC", "WMA"]} set={(v) => p("soundFormat", v)} /></Line>
              </div>
              <div class="s-card pad">
                <p class="s-cap in">Your voice</p>
                <Line icon={I.Mic} name="Remove background noise"><Tog k="noise" name="Remove background noise" /></Line>
                <Show when={s.p.noise}><Line sub name="Strength"><Seg label="Strength" g="noiseLevel" value={s.p.noiseLevel} options={[["Light", "Light"], ["Medium", "Medium"], ["Strong", "Strong"]]} set={(v) => p("noiseLevel", v)} /></Line></Show>
                <Line icon={I.Dial} name="Keep my voice at a steady volume"><Tog k="steady" name="Steady volume" /></Line>
                <Show when={s.p.steady}><Line sub name="Strength"><Seg label="Strength" g="steadyLevel" value={s.p.steadyLevel} options={[["Gentle", "Gentle"], ["Normal", "Normal"], ["Strong", "Strong"]]} set={(v) => p("steadyLevel", v)} /></Line></Show>
                <Line icon={I.Wave} name="Test my microphone"><button type="button" class="s-solid" data-g="mictest" disabled={s.micTest === "speak"} onClick={act.test}>{s.micTest === "speak" ? `Speak… ${s.micLeft}` : s.micTest === "done" ? "Test again" : "Test"}</button></Line>
                <Show when={s.micTest === "speak"}><div class="s-pad"><Trace on seed={2} /></div></Show>
                <Show when={s.micTest === "done"}>
                  <div class="s-listen" data-g="listen">
                    <For each={["As it came in", "Cleaned"]}>{(n, i) => <div><span>{n}</span><button type="button" class="s-btn" aria-label={`Play: ${n}`} onClick={() => act.say("Demo: no sound was recorded.")}><I.Play /></button><svg viewBox="0 0 300 28" preserveAspectRatio="none" aria-hidden="true"><path d={Array.from({ length: 100 }, (_, x) => { const v = Math.sin(x * 0.12) > -0.15; const h = v ? 4 + 8 * Math.abs(Math.sin(x * 1.7)) : i() ? 0.4 : 3 + 1.6 * Math.abs(Math.sin(x * 2.9)); return `M${x * 3 + 1.5} ${14 - h}V${14 + h}`; }).join("")} /></svg></div>}</For>
                    <small>Room noise -52 dB → -79 dB (27 dB quieter). Voice -21 dB → -16 dB.</small>
                  </div>
                </Show>
              </div>
            </Match>
            <Match when={s.tab === "Camera"}>
              <div class="s-card pad">
                <Line icon={I.Camera} name="Device"><span class="s-select">HD Webcam <I.Chevron size={13} /></span></Line>
                <Line icon={I.Window} name="Corner"><CamLines /></Line>
                <Line icon={I.Area} name="Size"><Seg label="Size" value={s.size} options={[["S", "S"], ["M", "M"], ["L", "L"]]} set={(v) => set("size", v)} /></Line>
              </div>
              <div class="s-card pad"><Line icon={I.Person} name="Background" /><Seg wide label="Background" value={s.bg} options={[["off", "Off"], ["blur", "Blur"], ["cut", "Silhouette"]]} set={(v) => set("bg", v)} /></div>
            </Match>
            <Match when={s.tab === "Tools"}>
              <div class="s-card pad">
                <p class="s-cap in">While recording</p>
                <Line icon={I.Pen} name={<>Draw <kbd>Alt+D</kbd></>}><Tog k="draw" name="Draw" /></Line>
                <Line icon={I.Notes} name={<>Notes <kbd>Alt+N</kbd></>}><Tog k="notes" name="Notes" /></Line>
                <Show when={s.p.notes}><button type="button" class="s-solid soft" data-g="open-notes" onClick={() => set("notesOpen", true)}><I.Notes /> Open notes</button></Show>
              </div>
              <div class="s-card pad">
                <p class="s-cap in">After recording</p>
                <Line icon={I.Zoom} name="Smart zoom"><Tog k="zoom" name="Smart zoom" /></Line>
                <Show when={s.p.zoom}>
                  <div class="s-dial" data-g="level"><Dial value={s.p.level} set={(v) => p("level", v)} /></div>
                  <div class="s-subs">
                    <For each={[["typing", "Typing"], ["read", "Read the screen"], ["output", "Command output"], ["clicks", "Clicks in one place"], ["pointing", "Pointing with the mouse"], ["sharp", "Sharper zoom"], ["full", "Record at full size"]] as const}>{([key, n]) => <Line name={n}><Tog k={key} name={n} /></Line>}</For>
                  </div>
                </Show>
                <Line icon={I.Scissors} name="Cut dead time"><Tog k="dead" name="Cut dead time" /></Line>
                <Show when={s.p.dead}>
                  <div class="s-subs">
                    <Line name="Silent pauses"><Tog k="pauses" name="Silent pauses" /></Line>
                    <Line name="Speed up waits"><Tog k="waits" name="Speed up waits" /></Line>
                    <Line name="Wait speed"><Seg label="Wait speed" value={s.p.speed} options={[[2, "2×"], [4, "4×"], [8, "8×"]]} set={(v) => p("speed", v)} /></Line>
                  </div>
                </Show>
                <Line icon={I.Cursor} name="Cursor highlight"><Tog k="ripple" name="Cursor highlight" /></Line>
                <Show when={s.p.ripple}><Line name="Colour"><div class="s-dots" data-g="colour"><For each={COLOURS}>{(c) => <button type="button" aria-label={c} classList={{ on: s.p.colour === c }} style={{ background: c }} onClick={() => p("colour", c)} />}</For></div></Line></Show>
              </div>
              <div class="s-card pad">
                <p class="s-cap in">Smooth video</p>
                <Line icon={I.Wave} name="60 fps edited copy"><Tog k="smooth60" name="60 fps edited copy" /></Line>
                <Line icon={I.Cursor} name="Smooth cursor"><Tog k="smoothCursor" name="Smooth cursor" /></Line>
              </div>
            </Match>
            <Match when={s.tab === "Shortcuts"}>
              <div class="s-card pad"><For each={[["Record", "Alt+R"], ["Screenshot", "Alt+P"], ["Draw on screen", "Alt+D"], ["Notes", "Alt+N"]]}>{([n, key]) => <Line name={n}><kbd class="s-key">{key}</kbd></Line>}</For></div>
              <p class="s-note">Click a box, then press the keys. They work in every app while Rekko runs.</p>
            </Match>
            <Match when={s.tab === "Save to"}>
              <div class="s-card pad"><For each={[["Videos", I.Screen], ["Audio", I.Mic], ["Screenshots", I.Shot]] as const}>{([n, Ic]) => <Line icon={Ic} name={n}><span class="s-select">Rekko <I.Folder size={15} /></span></Line>}</For></div>
              <div class="s-card pad"><Line icon={I.Trash} name="Delete without asking"><Tog k="noAsk" name="Delete without asking" /></Line></div>
            </Match>
            <Match when={s.tab === "About"}>
              <div class="s-card pad"><Line name={<><b>Rekko Screen Recorder</b> <code>v0.31.0</code><small class="blk">AGPL-3.0</small></>} /></div>
              <div class="s-card pad">
                <Line icon={I.Download} name={<><b>Rekko 0.31.0</b><small class="blk">Check for a newer version.</small></>}><button type="button" class="s-solid" data-g="check" onClick={() => act.say("You have the latest version.")}>Check now</button></Line>
                <Line icon={I.Refresh} name="Install automatically"><Tog k="auto" name="Install automatically" /></Line>
                <button type="button" class="s-line press" data-g="others" aria-expanded={s.others} onClick={() => set("others", !s.others)}><span class="s-ico"><I.Undo /></span><span class="s-name">Other versions</span><small>{s.others ? "" : "Go back or pick any version"}</small><I.Chevron size={14} /></button>
                <Show when={s.others}>
                  <div class="s-other">
                    <Pick g="release" menu="release" value={s.picked ? `${s.picked} · older` : "Pick a version"} list={VERSIONS} set={(v) => set("picked", v)} />
                    <button type="button" class="s-solid warn" data-g="goback" disabled={!s.picked} onClick={() => set("dialog", { title: `Go back to ${s.picked}?`, body: `Everything added since ${s.picked} goes away. Settings that ${s.picked} doesn't have go back to their defaults there.`, ok: `Go back to ${s.picked}`, cancel: "Stay on 0.31.0", run: () => { set({ dialog: null, others: false, picked: "" }); set("p", "auto", false); act.say("Demo: nothing was installed."); } })}>{s.picked ? `Go back to ${s.picked}` : "Go back"}</button>
                  </div>
                  <Show when={s.picked}>
                    <div class="s-warn" data-g="warning"><I.Info /><div><b>{s.picked} is older than the version you have.</b><p>You go back {VERSIONS.indexOf(s.picked) + 1} {VERSIONS.indexOf(s.picked) ? "versions" : "version"}. Everything added since {s.picked} goes away.</p><p>Settings that {s.picked} doesn't have go back to their defaults there.</p><p>Install automatically is turned off, so Rekko stays on {s.picked}.</p></div></div>
                  </Show>
                </Show>
              </div>
            </Match>
          </Cases>
        </div>
      </div>
    </div>
  );

  return (
    <div class="sim-fit" ref={shell} style={{ height: `${H() * k()}px` }}>
      <div class="sim" classList={{ narrow: narrow() }} data-theme={theme()} role="group" aria-label={props.label} style={{ width: `${W()}px`, height: `${H()}px`, transform: `scale(${k()})` }}>
        <Cases>
          <Match when={s.view === "home"}><Home /></Match>
          <Match when={s.view === "recordings"}><Recordings /></Match>
          <Match when={s.view === "settings"}><Settings /></Match>
          <Match when={s.view === "desk"}><Desk sim={props.sim} width={W()} height={H()} /></Match>
        </Cases>
        <Show when={s.notesOpen}>
          <div class="s-notes" data-g="notes">
            <div><small>Only you see this window.</small><span class="grow" /><button type="button" class="s-btn" aria-label="Smaller text" onClick={() => set("notesSize", (n) => Math.max(12, n - 2))}>A−</button><button type="button" class="s-btn" aria-label="Bigger text" data-g="bigger" onClick={() => set("notesSize", (n) => Math.min(28, n + 2))}>A+</button><button type="button" class="s-btn" aria-label="Close notes" onClick={() => set("notesOpen", false)}><I.Close /></button></div>
            <textarea aria-label="Notes" spellcheck={false} style={{ "font-size": `${s.notesSize}px` }} value={s.notes} onInput={(e) => set("notes", e.currentTarget.value)} />
          </div>
        </Show>
        <Show when={s.menu === "steps" && s.edit}>
          <div class="s-scrim"><div class="s-dialog steps" data-g="steps">
            <b>Editing {s.last?.name}</b><small>{Math.round(s.edit!.percent)}% done</small>
            <span class="s-bar"><i style={{ width: `${s.edit!.percent}%` }} /></span>
            <ol><For each={STEPS}>{(n, i) => <li classList={{ now: i() === s.edit!.step, done: i() < s.edit!.step }}><i>{i() < s.edit!.step ? <I.Check size={12} /> : i() + 1}</i>{n}<em>{i() < s.edit!.step ? "Done" : i() === s.edit!.step ? `${s.edit!.part}%` : "Waiting"}</em></li>}</For></ol>
            <div class="s-actions"><button type="button" class="s-solid red" onClick={act.stopEdit}>Stop editing</button><button type="button" class="s-solid" data-g="close-steps" onClick={() => set("menu", "")}>Close</button></div>
          </div></div>
        </Show>
        <Show when={s.dialog}>
          {(d) => (
            <div class="s-scrim"><div class="s-dialog" role="alertdialog" aria-label={d().title} data-g="dialog">
              <b>{d().title}</b><p>{d().body}</p>
              <div class="s-actions"><button type="button" class="s-solid soft" onClick={() => set("dialog", null)}>{d().cancel}</button><button type="button" class="s-solid" classList={{ red: d().danger }} data-g="ok" onClick={() => { const run = d().run; set("dialog", null); run?.(); }}>{d().ok}</button></div>
            </div></div>
          )}
        </Show>
        <Show when={s.toast}><div class="s-toast" role="status">{s.toast}</div></Show>
      </div>
    </div>
  );
}
