/* 30 images par seconde contre 60, et la trajectoire du curseur adoucie. */
import { createEffect, onCleanup } from "solid-js";
import { theme, useSite } from "../lib/site.tsx";
import { calm, useSeen } from "./Fit.tsx";

export default function SmoothDemo() {
  const { l } = useSite();
  let cv!: HTMLCanvasElement;
  const seen = useSeen(() => cv);
  createEffect(() => {
    const dark = theme() === "dark";
    if (!seen()) return;
    const g = cv.getContext("2d")!;
    let raf = 0;
    const jitter = (x: number) => Math.sin(x * 0.11) * 8 + Math.sin(x * 0.37 + 1) * 5 + Math.sin(x * 0.83) * 3;
    const smooth = (x: number) => Math.sin(x * 0.024) * 13;
    const draw = (now: number) => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const lane = h / 2;
      [30, 60].forEach((fps, i) => {
        const mid = lane * (i + 0.5);
        const path = i ? smooth : jitter;
        const span = w - 60;
        const t = calm() ? 1500 : i ? now : Math.floor((now / 1000) * fps) * (1000 / fps);
        const u = (t / 3400) % 2;
        const x = 30 + span * (u < 1 ? u : 2 - u);
        g.beginPath();
        for (let q = 30; q < w - 30; q += 3) g.lineTo(q, mid + path(q));
        g.strokeStyle = i ? "#ff4438" : dark ? "#535359" : "#bcbcc4";
        g.lineWidth = i ? 2 : 1.5;
        g.stroke();
        g.save();
        g.translate(x, mid + path(x));
        g.scale(0.32, 0.32);
        const p = new Path2D("M2 3L94 48 55 56 84 96 65 108 38 66 10 99Z");
        g.fillStyle = dark ? "#f6f6f7" : "#18181b";
        g.strokeStyle = dark ? "#111113" : "#fff";
        g.lineWidth = 7;
        g.lineJoin = "round";
        g.stroke(p);
        g.fill(p);
        g.restore();
      });
      if (!calm()) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    onCleanup(() => cancelAnimationFrame(raf));
  });
  return (
    <div class="smooth">
      <canvas ref={cv} role="img" aria-label={l("Un curseur saccadé à 30 images par seconde, un curseur fluide à 60", "A jerky cursor at 30 frames per second, a smooth one at 60")} />
      <p>{l("Enregistré à 30 images par seconde", "Recorded at 30 fps")}</p>
      <p>{l("Copie à 60 images par seconde, curseur adouci", "60 fps copy, smooth cursor")}</p>
    </div>
  );
}
