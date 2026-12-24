/* L'enregistrement montré dans la scène : un éditeur de code et son terminal,
   dessinés sur un canevas pour rester nets dans les gros plans. */
import { CODE, TERMINAL } from "../data/demoCode.ts";

const W = 2048;
const H = 1280;

export const EDITOR_COLORS = {
  dark: { bg: "#19191c", bar: "#222226", side: "#1d1d21", ink: "#e6e6ea", dim: "#6b6b75", key: "#ff8a7d", str: "#8fd6a4", fn: "#9fc3ff", num: "#f2b14b", term: "#121214" },
  light: { bg: "#ffffff", bar: "#ececef", side: "#f6f6f8", ink: "#1c1c20", dim: "#9a9aa3", key: "#c92f22", str: "#1d8443", fn: "#2358c4", num: "#a8670a", term: "#f1f1f4" },
};

export function drawEditor(theme: "dark" | "light"): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const p = EDITOR_COLORS[theme];
  g.fillStyle = p.bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = p.bar;
  g.fillRect(0, 0, W, 72);
  g.fillStyle = p.side;
  g.fillRect(0, 72, 340, H - 72);
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(46 + i * 40, 36, 11, 0, 7);
    g.fillStyle = p.dim;
    g.globalAlpha = 0.5;
    g.fill();
    g.globalAlpha = 1;
  }
  const mono = '500 30px "Martian Mono", Consolas, monospace';
  const ui = '500 27px "Archivo Variable", "Segoe UI", sans-serif';
  g.textBaseline = "middle";
  g.font = ui;
  g.fillStyle = p.dim;
  g.fillText("hello-rust", 40, 122);
  ["src", "   main.rs", "Cargo.toml", "Cargo.lock"].forEach((t, i) => {
    if (i === 1) {
      g.fillStyle = p.bar;
      g.fillRect(16, 206, 308, 48);
    }
    g.fillStyle = i === 1 ? p.ink : p.dim;
    g.fillText(t, 40, 180 + i * 50);
  });
  g.fillStyle = p.ink;
  g.fillText("main.rs", 390, 36);
  g.font = mono;
  CODE.forEach((line, i) => {
    const y = 136 + i * 56;
    g.fillStyle = p.dim;
    g.globalAlpha = 0.6;
    g.fillText(String(i + 1).padStart(2, " "), 370, y);
    g.globalAlpha = 1;
    let x = 460;
    for (const [text, kind] of line) {
      g.fillStyle = kind ? p[kind] : p.ink;
      g.fillText(text, x, y);
      x += g.measureText(text).width;
    }
    if (i === 6) {
      g.fillStyle = "#ff4438";
      g.fillRect(x + 6, y - 21, 4, 42);
    }
  });
  g.fillStyle = p.term;
  g.fillRect(340, 850, W - 340, H - 850);
  g.font = ui;
  g.fillStyle = p.dim;
  g.fillText("Terminal", 376, 892);
  g.font = mono;
  TERMINAL.forEach((t, i) => {
    g.fillStyle = i === 0 ? p.ink : i === TERMINAL.length - 1 ? p.str : p.dim;
    g.fillText(t, 376, 956 + i * 56);
  });
  return c;
}
