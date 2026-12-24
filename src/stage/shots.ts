/* Les plans de la caméra. Chaque section d'une page porte data-shot="nom" ;
   la scène glisse d'un plan au suivant pendant le défilement.
   Toutes les valeurs sont des nombres pour pouvoir être interpolées. */

export type Shot = {
  /** Position de la caméra, point visé, focale. */
  cx: number; cy: number; cz: number;
  lx: number; ly: number; lz: number;
  fov: number;
  /** Décalage du sujet à l'écran, en part de la largeur et de la hauteur. */
  sx: number; sy: number;
  /** Inclinaison de l'objet. */
  rx: number; ry: number; rz: number;
  /** 0 = icône, 1 = fenêtre dépliée. */
  unfold: number;
  /** Enfoncement et taille du bouton. */
  press: number; btn: number;
  /** Apparition de l'écran, image affichée (voir SCREENS), zoom et centre. */
  reveal: number; tex: number; zoom: number; zx: number; zy: number;
  /** Barres de niveau en relief. */
  bars: number;
  /** Objectif de la caméra. */
  lens: number;
  /** Curseur : position et taille. */
  ax: number; ay: number; az: number; as: number;
  /** Ondes de clic. */
  ripple: number;
  /** Copie éditée qui sort de l'original. */
  split: number;
  /** Bande-son : présence et temps morts coupés. */
  wave: number; cut: number;
  /** Vue éclatée des trois couches. */
  explode: number;
  /** Lueur rouge, flottement, rotation libre à la souris. */
  glow: number; float: number; free: number;
};

/** Images de l'écran, dans l'ordre utilisé par `tex`. */
export const SCREENS = ["01-home", "02-home-camera", "03-home-recording", "editor"] as const;

const BASE: Shot = {
  cx: 0, cy: 0, cz: 6, lx: 0, ly: 0, lz: 0.1, fov: 28,
  sx: 0, sy: 0, rx: 0, ry: 0, rz: 0,
  unfold: 0, press: 0, btn: 1, reveal: 0, tex: 0, zoom: 1, zx: 0, zy: 0,
  bars: 0, lens: 0, ax: 0.9, ay: -0.5, az: 0.7, as: 0, ripple: 0,
  split: 0, wave: 0, cut: 0, explode: 0, glow: 0.25, float: 1, free: 0,
};

const shot = (p: Partial<Shot>, narrow: Partial<Shot> = {}) => ({ wide: { ...BASE, ...p }, narrow: { ...BASE, ...p, ...narrow } });

const WINDOW: Partial<Shot> = { unfold: 1, btn: 0.17, reveal: 1 };

export const SHOTS = {
  /* ---- Accueil ---- */
  hero: shot(
    { cx: 0.1, cy: -0.1, cz: 3.75, sx: 0.268, sy: -0.02, rx: -0.3, ry: -0.5, rz: -0.16, free: 1, glow: 0.45 },
    { cz: 6.1, sx: 0.02, sy: 0.2 },
  ),
  dive: shot({ cz: 0.98, cy: 0, lz: 0.1, fov: 30, press: 1, glow: 1, float: 0 }, { cz: 0.72 }),
  window: shot(
    { ...WINDOW, cx: 0.35, cy: -0.35, cz: 5.2, sx: 0.25, sy: -0.01, rx: -0.1, ry: -0.42, rz: 0.02 },
    { cz: 9.4, cx: 0.2, sx: 0, sy: 0.2 },
  ),
  sound: shot(
    { ...WINDOW, bars: 1, cx: -1.78, cy: -0.14, cz: 0.92, lx: -0.8, ly: 0.47, lz: 0.14, fov: 33, sx: 0.21, sy: 0.02, rx: -0.12, ry: 0.04, float: 0.35, glow: 0.1 },
    { cx: -1.75, cy: -0.5, cz: 1.5, sx: 0.02, sy: 0.17 },
  ),
  camera: shot(
    { ...WINDOW, tex: 1, lens: 1, cx: 0.55, cy: -0.72, cz: 2.45, lx: 1.12, ly: -0.52, lz: 0.42, fov: 30, sx: 0.17, sy: 0, rx: 0.04, ry: -0.12, float: 0.5 },
    { cz: 3.5, sx: 0, sy: 0.19 },
  ),
  record: shot(
    { ...WINDOW, tex: 2, btn: 0, cx: 0.2, cy: -0.42, cz: 1.72, lx: 0.66, ly: 0.09, lz: 0.12, fov: 30, sx: 0.18, sy: 0.02, rx: -0.05, ry: -0.16, ax: 0.78, ay: 0.1, az: 0.2, as: 0.24, float: 0.4, glow: 0.35 },
    { cz: 2.7, sx: 0, sy: 0.18 },
  ),
  edited: shot(
    { ...WINDOW, tex: 3, btn: 0, split: 1, cx: -0.5, cy: 0.12, cz: 5.9, lx: 0.34, ly: -0.05, lz: 0.4, sx: 0.26, sy: 0, rx: 0.05, ry: -0.44, rz: 0.01, ripple: 1, ax: -0.62, ay: -0.18, az: 0.1, as: 0.5 },
    { cz: 9.6, sx: 0.02, sy: 0.19 },
  ),
  cut: shot(
    { ...WINDOW, tex: 3, btn: 0, split: 1, wave: 1, cx: -1.7, cy: -3.35, cz: 3, lx: -0.1, ly: -4, lz: 0, fov: 30, sx: 0.12, sy: -0.17, float: 0.3 },
    { cx: -1.6, cy: -3, cz: 4.6, sx: 0, sy: 0.18 },
  ),
  cutDone: shot(
    { ...WINDOW, tex: 3, btn: 0, split: 1, wave: 1, cut: 1, cx: 0.9, cy: -3.5, cz: 3.9, lx: -0.05, ly: -4, lz: 0, fov: 30, sx: 0.2, sy: -0.12, float: 0.3 },
    { cx: 0.5, cy: -3.1, cz: 4.6, sx: 0, sy: 0.18 },
  ),
  /** Fin de page : le bouton se lève comme un soleil. */
  outro: shot({ cx: 0, cy: 0.05, cz: 2.55, ly: 1.04, lz: 0.05, fov: 30, rx: -0.14, glow: 0.9, float: 0.4 }, { cz: 3.1, ly: 1.12 }),

  /* ---- Ouverture des autres pages ---- */
  features: shot(
    { ...WINDOW, bars: 1, tex: 1, cx: -2.25, cy: -1.35, cz: 1.62, lx: -0.5, ly: 0.26, lz: 0, fov: 34, sx: 0.2, sy: 0.04, rz: 0.03, float: 0.4 },
    { cz: 3.1, cx: -2.1, cy: -1.8, sx: 0.04, sy: 0.19 },
  ),
  editedCopy: shot(
    { ...WINDOW, tex: 3, btn: 0, zoom: 2, zx: -0.66, zy: -0.12, cx: -1.1, cy: -1.0, cz: 1.9, lx: -0.08, ly: 0.02, lz: 0.2, fov: 32, sx: 0.19, sy: 0, ripple: 1, ax: -0.1, ay: 0.02, az: 0.07, as: 0.72, float: 0.5 },
    { cz: 3.4, sx: 0.02, sy: 0.19 },
  ),
  tutorials: shot(
    { cx: -1.35, cy: -1.3, cz: 1.55, lx: 0.16, ly: -0.06, lz: 0.12, fov: 34, sx: 0.2, sy: 0.02, rz: 0.06, ax: 0.08, ay: 0.05, az: 0.34, as: 0, float: 0.6, glow: 0.35 },
    { cz: 2.9, cx: -1.7, cy: -1.9, sx: 0.02, sy: 0.2 },
  ),
  /** Page d'un tutoriel : l'objet se retire dans l'angle pour laisser travailler. */
  lesson: shot(
    { cx: -1.2, cy: -1.0, cz: 3.2, lx: 0, ly: 0, lz: 0.1, fov: 34, sx: 0.4, sy: 0.63, rz: 0.1, float: 0.4, glow: 0.2 },
    { cz: 6.6, sx: 0.66, sy: 0.52 },
  ),
  download: shot(
    { cx: -0.65, cy: 0.5, cz: 2.95, lx: 0, ly: 0, lz: 0, fov: 32, sx: 0.27, sy: 0, rx: 0.12, ry: -0.34, rz: 0.1, glow: 0.55 },
    { cz: 5.2, sx: 0.02, sy: 0.25 },
  ),
  layers: shot(
    { ...WINDOW, tex: 1, explode: 1, cx: 4.7, cy: 1.75, cz: 3.9, lx: 0, ly: -0.05, lz: 0.1, fov: 30, sx: 0.24, sy: 0, float: 0.5 },
    { cx: 7.6, cy: 3.1, cz: 6.6, sx: 0, sy: 0.2 },
  ),
  layerTop: shot(
    { ...WINDOW, tex: 1, explode: 1, cx: 1.9, cy: 0.55, cz: 4.2, lx: 0.1, ly: 0.05, lz: 1.35, fov: 30, sx: 0.27, sy: 0, float: 0.4 },
    { cx: 3, cy: 1, cz: 7.2, sx: 0, sy: 0.2 },
  ),
  layerCore: shot(
    { ...WINDOW, tex: 1, explode: 1.7, cx: 1.05, cy: 0.75, cz: 2.05, lx: 0.02, ly: 0, lz: 0, fov: 42, sx: 0.28, sy: 0, float: 0.4, glow: 0.4 },
    { cx: 1.7, cy: 1.5, cz: 3.1, fov: 52, explode: 3.4, sx: 0, sy: 0.2 },
  ),
  layerSystem: shot(
    { ...WINDOW, tex: 1, explode: 1.7, cx: 0.95, cy: 0.7, cz: -0.18, lx: 0.05, ly: 0, lz: -2, fov: 46, sx: 0.28, sy: 0, float: 0.4 },
    { cx: 1.4, cy: 1.2, cz: -0.4, lz: -4.1, fov: 54, explode: 3.4, sx: 0, sy: 0.2 },
  ),
  releases: shot(
    { cx: -1.05, cy: -0.9, cz: 1.5, lx: -0.28, ly: 0.2, lz: 0.1, fov: 32, sx: 0.17, sy: -0.02, rz: -0.2, glow: 0.4, float: 0.6 },
    { cz: 2.9, cx: -1.3, lx: 0, ly: 0, sx: 0.02, sy: 0.2 },
  ),
  help: shot(
    { ...WINDOW, tex: 1, lens: 1, cx: 1.0, cy: -0.6, cz: 1.62, lx: 1.12, ly: -0.52, lz: 0.4, fov: 32, sx: 0.31, sy: 0, ry: -0.1, float: 0.6 },
    { cz: 2.9, sx: 0.02, sy: 0.2 },
  ),
};

export type ShotName = keyof typeof SHOTS;
export const keys = Object.keys(BASE) as (keyof Shot)[];
