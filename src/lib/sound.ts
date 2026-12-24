/* Le son de la démo d'origine : déclics du bouton, notes de début et de fin,
   et un fond très doux. Tout est synthétisé, rien n'est téléchargé. */
import { createSignal } from "solid-js";

type Hit = "down" | "up" | "start" | "stop" | "scene";
const [on, setOn] = createSignal(false);
export const soundOn = on;

let ac: AudioContext | null = null;
let out: GainNode;
let noise: AudioBuffer;
let timer = 0;
let bar = 0;
let focus = 0;
const voices = new Set<AudioScheduledSourceNode>();
const last: Partial<Record<Hit, number>> = {};
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
const live = () => on() && !document.hidden && !!ac;

function play(node: AudioScheduledSourceNode, t: number, attack: number, length: number, volume: number, filter?: AudioNode) {
  const env = ac!.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(volume, t + attack);
  env.gain.exponentialRampToValueAtTime(0.00001, t + length);
  (filter ? node.connect(filter) : node).connect(env).connect(out);
  voices.add(node);
  node.onended = () => {
    voices.delete(node);
    env.disconnect();
  };
  node.start(t);
  node.stop(t + length + 0.01);
}
function tone(t: number, f: number, volume: number, length: number, attack = 0.008, end = f) {
  const o = ac!.createOscillator();
  o.frequency.setValueAtTime(f, t);
  if (f !== end) o.frequency.exponentialRampToValueAtTime(end, t + length * 0.48);
  play(o, t, attack, length, volume);
}
function bell(t: number, note: number, volume: number) {
  const f = hz(note);
  tone(t, f, volume, 2.7, 0.025);
  tone(t, f * 2.002, volume * 0.17, 0.87, 0.012);
  tone(t + 0.245, f, volume * 0.15, 2, 0.035);
}
function music() {
  if (!live()) return;
  const t = ac!.currentTime + 0.025;
  const chord = [[50, 57, 64, 69, 76], [45, 52, 61, 73, 71], [42, 52, 57, 69, 64], [47, 54, 62, 66, 73]][bar++ % 4];
  chord.slice(0, 3).forEach((n, i) => tone(t + 0.18 * i, hz(n), 0.061 - i * 0.013, 10.8, 1.65));
  bell(t + 0.29, chord[3], 0.05);
  bell(t + 2.52, chord[4], 0.029 + 0.015 * focus);
  if (focus > 0.48) bell(t + 4.12, chord[2] + 12, 0.023);
  timer = window.setTimeout(music, 5600);
}
function sync() {
  clearTimeout(timer);
  if (!ac) return;
  const t = ac.currentTime;
  out.gain.cancelScheduledValues(t);
  out.gain.setTargetAtTime(live() ? 0.47 : 0, t, 0.006);
  if (live()) {
    ac.resume().catch(() => {});
    music();
  } else {
    for (const v of voices) {
      try {
        v.stop(t + 0.04);
      } catch {
        /* déjà arrêtée */
      }
    }
  }
}
export function toggleSound() {
  if (!on() && !ac) {
    try {
      ac = new AudioContext();
      out = ac.createGain();
      out.gain.value = 0;
      out.connect(ac.destination);
      noise = ac.createBuffer(1, Math.ceil(ac.sampleRate * 0.045), ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; ++i) d[i] = Math.random() * 2 - 1;
      document.addEventListener("visibilitychange", sync);
    } catch {
      ac = null;
      return;
    }
  }
  setOn(!on());
  sync();
  if (on()) hit("up");
}
export function hit(type: Hit) {
  if (!live()) return;
  const t = ac!.currentTime;
  if (t - (last[type] ?? -1) < (type === "scene" ? 0.4 : 0.058)) return;
  last[type] = t;
  if (type === "down" || type === "up") {
    const down = type === "down";
    const src = ac!.createBufferSource();
    const bp = ac!.createBiquadFilter();
    src.buffer = noise;
    bp.type = "bandpass";
    bp.frequency.value = down ? 1950 : 3380;
    bp.Q.value = 1.1;
    play(src, t, 0.0008, 0.037, down ? 0.36 : 0.22, bp);
    tone(t, down ? 360 : 560, down ? 0.31 : 0.16, 0.085, 0.001, down ? 92 : 165);
    tone(t + 0.004, down ? 1480 : 1980, 0.057, 0.044, 0.001);
  } else if (type === "scene") bell(t, focus < 0.5 ? 66 : 71, 0.038);
  else (type === "start" ? [69, 76] : [69, 62]).forEach((n, i) => tone(t + i * 0.085, hz(n), 0.112 - i * 0.019, 0.56 + i * 0.26));
}
export function mood(p: number) {
  focus = Math.min(1, Math.max(0, p));
}
