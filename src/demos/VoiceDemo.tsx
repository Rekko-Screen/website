/* La voix avant et après : bruit de fond et volume régulier. */
import { createEffect, createSignal, onCleanup, Show } from "solid-js";
import { Row, Seg, Switch } from "../components/ui.tsx";
import { theme, useSite } from "../lib/site.tsx";
import { calm, useSeen } from "./Fit.tsx";

export default function VoiceDemo() {
  const { l } = useSite();
  let cv!: HTMLCanvasElement;
  const seen = useSeen(() => cv);
  const [noise, setNoise] = createSignal(true);
  const [clean, setClean] = createSignal<"Light" | "Medium" | "Strong">("Medium");
  const [steady, setSteady] = createSignal(false);
  const [even, setEven] = createSignal<"Gentle" | "Normal" | "Strong">("Normal");
  let floor = 0.24;
  let level = 0;
  createEffect(() => {
    if (!seen()) return;
    const dark = theme() === "dark";
    const wantFloor = noise() ? { Light: 0.1, Medium: 0.045, Strong: 0.008 }[clean()] : 0.24;
    const wantLevel = steady() ? { Gentle: 0.5, Normal: 0.78, Strong: 0.95 }[even()] : 0;
    const g = cv.getContext("2d")!;
    let raf = 0;
    const draw = (now: number) => {
      floor += (wantFloor - floor) * (calm() ? 1 : 0.08);
      level += (wantLevel - level) * (calm() ? 1 : 0.08);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const step = 6;
      const t = calm() ? 0 : now * 0.018;
      for (let i = 0; i < w / step; i++) {
        const k = i + Math.floor(t);
        const a = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
        const b = Math.abs(Math.sin(k * 78.233) * 12543.123) % 1;
        const phrase = Math.sin(k * 0.071) + 0.35 * Math.sin(k * 0.023);
        const talk = Math.max(0, Math.min(1, (phrase + 0.12) * 2.4));
        const near = 0.36 + 0.64 * (0.5 + 0.5 * Math.sin(k * 0.017 + 1));
        const loud = near + (0.74 - near) * level;
        const v = talk * loud * (0.35 + 0.65 * a);
        const n = floor * (0.6 + 0.7 * b);
        const y = Math.min(0.96, v + n * (1 - talk * 0.6)) * h * 0.5;
        const x = i * step - (t % 1) * step;
        g.fillStyle = talk > 0.05 ? (dark ? "#5ad17a" : "#23964a") : "#ff4438";
        g.globalAlpha = talk > 0.05 ? 0.95 : 0.8;
        g.fillRect(x, h / 2 - Math.max(0.8, y), 3.4, Math.max(1.6, y * 2));
      }
      g.globalAlpha = 1;
      if (!calm()) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    onCleanup(() => cancelAnimationFrame(raf));
  });
  return (
    <div class="voice">
      <canvas ref={cv} role="img" aria-label={l("Forme d'onde : la voix en vert, le bruit de la pièce en rouge", "Waveform: voice in green, room noise in red")} />
      <p class="note">{l("Illustration : la voix en vert, le bruit de la pièce en rouge.", "Illustration: voice in green, room noise in red.")}</p>
      <div class="panel">
        <Row name="Remove background noise" hint={l("Ventilateur, souffle, clavier, rue", "Fan, hum, keyboard, street")}><Switch label="Remove background noise" on={noise()} set={setNoise} /></Row>
        <Show when={noise()}><Row name={l("Force", "Strength")}><Seg label="Strength" value={clean()} options={[["Light", "Light"], ["Medium", "Medium"], ["Strong", "Strong"]]} set={setClean} /></Row></Show>
        <Row name="Steady volume" hint={l("Même si vous bougez", "Even when you move around")}><Switch label="Steady volume" on={steady()} set={setSteady} /></Row>
        <Show when={steady()}><Row name={l("Force", "Strength")}><Seg label="Strength" value={even()} options={[["Gentle", "Gentle"], ["Normal", "Normal"], ["Strong", "Strong"]]} set={setEven} /></Row></Show>
      </div>
    </div>
  );
}
