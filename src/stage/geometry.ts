/* Le modèle de la démo d'origine (boîtier usiné, bague, bouton, curseur),
   porté en géométries Three.js. Chaque bande garde ses propres normales et le
   boîtier se déplie en fenêtre 16:10 grâce à une cible de déformation. */
import { BufferAttribute, BufferGeometry } from "three";

type Ring = number[][];
type Row = [r: number, z: number, angle: number, part?: number];

const PI = Math.PI;
/** Demi-largeur et demi-hauteur de la fenêtre une fois dépliée. */
export const WIN = { w: 1.6, h: 1, face: 0.126 };

class Builder {
  parts = new Map<number, { v: number[]; i: number[] }>();
  private part(id: number) {
    let p = this.parts.get(id);
    if (!p) this.parts.set(id, (p = { v: [], i: [] }));
    return p;
  }
  strip(a: Ring, b: Ring, id: number) {
    const p = this.part(id);
    const base = p.v.length / 6;
    for (let k = 0; k < a.length; k++) {
      p.v.push(...a[k], ...b[k]);
      if (k) {
        const m = base + 2 * k;
        p.i.push(m - 2, m - 1, m, m, m - 1, m + 1);
      }
    }
  }
  fan(points: Ring, tris: number[], id: number) {
    const p = this.part(id);
    const base = p.v.length / 6;
    for (const v of points) p.v.push(...v);
    for (const t of tris) p.i.push(base + t);
  }
  build(id: number, morph = false) {
    const p = this.parts.get(id)!;
    const n = p.v.length / 6;
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const delta = morph ? new Float32Array(n * 3) : null;
    for (let k = 0; k < n; k++) {
      const [x, y, z, a, b, c] = p.v.slice(k * 6, k * 6 + 6);
      pos.set([x, y, z], k * 3);
      nor.set([a, b, c], k * 3);
      uv.set([x * 0.5 + 0.5, y * 0.5 + 0.5 + z], k * 2);
      if (delta) {
        const sx = Math.sign(x);
        const sy = Math.sign(y);
        const dx = x - sx * 0.576;
        const dy = y - sy * 0.576;
        const len = Math.max(Math.hypot(dx, dy), 0.001);
        delta.set([sx * 0.919 - (dx / len) * 0.319, sy * 0.319 - (dy / len) * 0.319, (z - 0.126) * -0.52], k * 3);
        if (!sx && !sy) delta.set([0, 0, (z - 0.126) * -0.52], k * 3);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("normal", new BufferAttribute(nor, 3));
    g.setAttribute("uv", new BufferAttribute(uv, 2));
    // Chaque triangle est tourné du côté de sa normale.
    const idx = p.i.slice();
    for (let k = 0; k < idx.length; k += 3) {
      const [a, b, c] = [idx[k] * 3, idx[k + 1] * 3, idx[k + 2] * 3];
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const facing = nx * (nor[a] + nor[b] + nor[c]) + ny * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + nz * (nor[a + 2] + nor[b + 2] + nor[c + 2]);
      if (facing < 0) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
    }
    g.setIndex(idx);
    if (delta) {
      g.morphAttributes.position = [new BufferAttribute(delta, 3)];
      g.morphTargetsRelative = true;
    }
    return g;
  }
}

function ring(r: number, z: number, angle: number, box: boolean): Ring {
  const out: Ring = [];
  const s = Math.sin(angle);
  const c = Math.cos(angle);
  const n = box ? 32 : 220;
  for (let j = 0; j < (box ? 4 : 1); j++) {
    const k = box ? Math.sign(Math.cos(((j + 0.5) * PI) / 2)) * 0.576 : 0;
    const l = box ? Math.sign(Math.sin(((j + 0.5) * PI) / 2)) * 0.576 : 0;
    for (let i = 0; i <= n; i++) {
      const a = box ? ((j + i / n) * PI) / 2 : (2 * PI * i) / n;
      const x = Math.cos(a);
      const y = Math.sin(a);
      const rr = r - (box ? 0.576 : 0);
      out.push([k + x * rr, l + y * rr, z, s * x, s * y, c]);
    }
  }
  if (box) out.push(out[0]);
  return out;
}

function lathe(b: Builder, rows: Row[], box = false) {
  let last: Ring | undefined;
  for (const [r, z, a, t] of rows) {
    const next = ring(r, z, (a * PI) / 180, box);
    if (last && t != null) b.strip(last, next, t);
    last = next;
  }
}

function fill(b: Builder, r: number, z: number, id: number, sign: number) {
  const a = ring(r, z, sign > 0 ? 0 : PI, true);
  b.strip(a, a.map(() => [0, 0, z, 0, 0, sign]), id);
}

/** Boîtier : 0 face, 1 flanc, 2 chanfrein, 3 dos, 4 gorge. */
export function enclosure() {
  const b = new Builder();
  fill(b, 0.929, -0.196, 3, -1);
  lathe(
    b,
    [
      [0.929, -0.196, 180], [0.951, -0.193, 162, 1], [0.972, -0.184, 140, 1], [0.989, -0.167, 119, 1],
      [0.997, -0.148, 100, 1], [1, -0.126, 90, 1], [1, -0.103, 90, 1], [0.996, -0.097, 115, 2],
      [0.992, -0.093, 110, 4], [0.992, -0.086, 80, 4], [1, -0.08, 80, 2], [1, 0.07, 90, 1],
      [0.999, 0.083, 80, 1], [0.995, 0.096, 65, 2], [0.985, 0.108, 48, 2], [0.973, 0.118, 32, 2],
      [0.958, 0.124, 15, 2], [0.942, 0.126, 0, 1], [0.934, 0.126, 0, 4], [0.928, 0.126, 0, 2],
    ],
    true,
  );
  fill(b, 0.928, 0.126, 0, 1);
  return [0, 1, 2, 3, 4].map((id) => b.build(id, true));
}

/** Bouton : 6 collerette, 7 bague rouge, 8 métal poli, 9 fond, 10 capuchon. */
export function button() {
  const b = new Builder();
  lathe(b, [
    [0.8, 0, 80], [0.798, 0.009, 67, 6], [0.781, 0.023, 40, 8], [0.766, 0.029, 12, 8], [0.744, 0.03, 0, 6],
    [0.739, 0.038, 52, 7], [0.731, 0.042, 12, 7], [0.671, 0.042, 2, 7], [0.664, 0.04, -28, 7], [0.658, 0.03, -70, 7],
    [0.625, 0.032, 0, 6], [0.61, 0.03, -18, 8], [0.591, 0.018, -40, 8], [0.573, 0.007, -70, 9],
    [0.567, 0.003, -90, 9], [0, 0.003, 0, 9],
  ]);
  lathe(b, [
    [0.529, -0.08, 90], [0.531, 0.067, 90, 10], [0.529, 0.103, 88, 10], [0.525, 0.123, 79, 10], [0.519, 0.141, 67, 10],
    [0.508, 0.157, 50, 10], [0.496, 0.168, 33, 10], [0.482, 0.175, 19, 10], [0.461, 0.179, 7, 10], [0.41, 0.183, 4, 10],
    [0.31, 0.189, 3, 10], [0.18, 0.194, 2, 10], [0, 0.197, 0, 10],
  ]);
  return { flange: b.build(6), ring: b.build(7), polish: b.build(8), well: b.build(9), cap: b.build(10) };
}

/** Curseur biseauté : 11 face, 12 flanc, 13 filet rouge. */
export function cursor() {
  const b = new Builder();
  const path = [[0, 0], [0.956, -0.49], [0.562, -0.575], [0.842, -0.975], [0.65, -1.099], [0.387, -0.68], [0.104, -0.984]];
  const normal = (p: number[], q: number[]) => {
    const x = p[1] - q[1];
    const y = q[0] - p[0];
    const d = Math.hypot(x, y);
    return [x / d, y / d];
  };
  const outline = (z: number, off: number, tilt: number): Ring => {
    const pts: Ring = [];
    const n = path.length;
    for (let i = 0; i < n; i++) {
      const p = path[i];
      const a = normal(path[(i + n - 1) % n], p);
      const c = normal(p, path[(i + 1) % n]);
      const k = Math.min(3, 1 / (1 + a[0] * c[0] + a[1] * c[1]));
      const x = p[0] - (a[0] + c[0]) * 0.025 * k;
      const y = p[1] - (a[1] + c[1]) * 0.025 * k;
      const from = Math.atan2(a[1], a[0]);
      const to = Math.atan2(c[1], c[0]);
      const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
      for (let u = 0; u <= 8; u++) {
        const h = from + (diff * u) / 8;
        const v = Math.cos(h);
        const w = Math.sin(h);
        pts.push([x + v * (0.025 + off), y + w * (0.025 + off), z, v * Math.sin(tilt), w * Math.sin(tilt), Math.cos(tilt)]);
      }
    }
    pts.push(pts[0]);
    return pts;
  };
  let prev = outline(0, -0.013, 1.57);
  for (const [z, d, a, t] of [
    [0.013, 0, 1.57, 12], [0.024, 0, 1.57, 13], [0.088, 0, 1.57, 12], [0.102, -0.003, 1.13, 12],
    [0.115, -0.011, 0.62, 11], [0.12, -0.019, 0.2, 11], [0.121, -0.024, 0, 11],
  ]) {
    const next = outline(z, d, a);
    b.strip(prev, next, t);
    prev = next;
  }
  const inside = [[0.069, -0.067], [0.851, -0.475], [0.485, -0.55], [0.786, -0.961], [0.662, -1.039], [0.364, -0.601], [0.132, -0.839]];
  const edge = inside.map(([x, y]) => [x, y, 0.121, 0, 0, 1]);
  edge.push(edge[0]);
  b.strip(prev, prev.map((_, i) => edge[Math.floor(i / 9)]), 11);
  b.fan(edge, [0, 1, 2, 0, 2, 5, 0, 5, 6, 5, 2, 3, 5, 3, 4], 11);
  return { face: b.build(11), side: b.build(12), line: b.build(13) };
}

/** Objectif de webcam : 6 fût, 8 anneaux polis, 9 fond, 7 filet rouge, 10 lentille. */
export function lens() {
  const b = new Builder();
  lathe(b, [
    [1, -0.42, 90], [1, 0.05, 90, 6], [0.985, 0.085, 55, 8], [0.95, 0.1, 15, 8], [0.9, 0.1, 0, 6], [0.89, 0.092, -45, 8],
    [0.87, 0.07, -70, 9], [0.86, 0.066, 0, 6], [0.8, 0.066, 0, 6], [0.79, 0.07, 40, 7], [0.775, 0.07, 0, 7], [0.765, 0.06, -50, 7],
    [0.74, 0.02, -70, 9], [0.73, 0.015, 0, 9], [0.7, 0.015, 0, 6], [0.68, -0.02, -70, 9], [0.67, -0.03, 0, 8], [0.63, -0.03, 0, 8],
    [0.6, -0.09, -70, 9], [0.59, -0.1, 0, 6], [0.5, -0.1, 0, 6], [0.47, -0.18, -75, 9], [0.46, -0.19, 0, 8], [0.44, -0.19, 0, 8],
    [0.4, -0.28, -78, 9], [0, -0.3, 0, 9],
  ]);
  lathe(b, [
    [0.72, 0.03, 60], [0.69, 0.075, 48, 10], [0.6, 0.14, 38, 10], [0.48, 0.2, 29, 10], [0.36, 0.24, 21, 10],
    [0.24, 0.265, 14, 10], [0.12, 0.279, 7, 10], [0, 0.283, 0, 10],
  ]);
  return { barrel: b.build(6), ring: b.build(7), polish: b.build(8), well: b.build(9), glass: b.build(10) };
}
