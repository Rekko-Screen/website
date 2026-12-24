/* La scène 3D, unique et permanente : elle reste en place d'une page à l'autre
   et la caméra vole vers le gros plan de la nouvelle page. */
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, CustomBlending, CylinderGeometry, DirectionalLight, DoubleSide, Group, InstancedMesh,
  LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  NeutralToneMapping, NoColorSpace, Object3D, OneFactor, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
    Raycaster, RepeatWrapping, RingGeometry, Scene, ShaderMaterial, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3,
  WebGLRenderer, ZeroFactor, type Material,
} from "three";
import { button, cursor, enclosure, lens, WIN } from "./geometry.ts";
import { drawEditor } from "./editorTexture.ts";
import { keys, SCREENS, SHOTS, type Shot, type ShotName } from "./shots.ts";

export type Theme = "dark" | "light";
type Anchor = { el: HTMLElement; shot: ShotName };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Rangées de niveau, mesurées sur les captures (px sur 2048 × 1280). */
const ROWS = [324.5, 434];
const BAR = { from: 160, pitch: 9.43, width: 7, height: 31, count: 60 };
const wx = (px: number) => (px / 2048 - 0.5) * WIN.w * 2;
const wy = (px: number) => (0.5 - px / 1280) * WIN.h * 2;
/** Le bouton de la capture. */
const BTN = { x: wx(1448), y: wy(519) };
/** Bande-son : [durée, parole ?]. */
const TRACK: [number, boolean][] = [[1.05, true], [0.78, false], [0.9, true], [0.62, false], [1.15, true]];

const screenVert = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vUv = uv; vec4 p = modelViewMatrix * vec4(position,1.);
  vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz);
  gl_Position = projectionMatrix * p;
}`;
const screenFrag = /* glsl */ `
uniform sampler2D a, b; uniform float k, reveal, zoom, light; uniform vec2 center, origin;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
float box(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
void main(){
  vec2 p = (vUv - .5) * vec2(3.2, 2.);
  float edge = box(p, vec2(1.553, .953), .072);
  float aa = fwidth(edge);
  float alpha = 1. - smoothstep(-aa, aa, edge);
  float r = length(p - origin);
  alpha *= 1. - smoothstep(reveal * 3.2 - .16, reveal * 3.2, r);
  if (alpha < .004) discard;
  vec2 q = p / zoom + center;
  vec2 st = vec2(.5 + q.x / 3.2, .5 + q.y / 2.);
  vec3 c = mix(texture2D(a, st).rgb, texture2D(b, st).rgb, k);
  // Reflets de studio sur la vitre : une grande boîte à lumière, un filet, le bord.
  vec3 n = normalize(vN), v = normalize(vV), w = reflect(-v, n);
  float f = pow(1. - clamp(dot(v, n), 0., 1.), 4.);
  float soft = smoothstep(.30, .62, w.y - w.x * .55) * (1. - smoothstep(.86, 1.14, w.y - w.x * .55));
  float strip = smoothstep(.035, .0, abs(w.x - .62 - w.y * .12)) * smoothstep(-.3, .4, w.y);
  float shine = soft * .045 + strip * .10 + f * .30;
  c = light > .5 ? c * (1. - f * .22) + shine * .12 : c + shine * vec3(.93, .95, 1.);
  gl_FragColor = vec4(c, alpha);
}`;

export class Stage {
  readonly canvas: HTMLCanvasElement;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(28, 1, 0.02, 60);
  private rig = new Group();
  private btn = new Group();
  private cap!: Mesh;
  private shell: Mesh[] = [];
  private shellGroup = new Group();
  private front = new Group();
  private copy = new Group();
  private copyShell: Mesh[] = [];
  private screen!: Mesh<PlaneGeometry, ShaderMaterial>;
  private copyScreen!: Mesh<PlaneGeometry, ShaderMaterial>;
  private bars!: InstancedMesh;
  private lens = new Group();
  private arrow = new Group();
  private ripples: Mesh<RingGeometry, MeshBasicMaterial>[] = [];
  private wave!: InstancedMesh;
  private waveGroup = new Group();
  private core = new Group();
  private labels: { canvas: HTMLCanvasElement; texture: CanvasTexture }[] = [];
  private links: Mesh[] = [];
  private pulses: Mesh[] = [];
  private halo!: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private keyLight = new DirectionalLight("#ffffff", 2.4);
  private ringMat!: MeshStandardMaterial;
  private bodyMats: MeshPhysicalMaterial[] = [];
  private envs: Partial<Record<Theme, Texture>> = {};
  private textures: Record<Theme, (Texture | undefined)[]> = { dark: [], light: [] };
  private blank: Texture;
  private theme: Theme = "dark";

  private anchors: Anchor[] = [];
  private sheets: HTMLElement[] = [];
  private cur: Shot = { ...SHOTS.hero.wide };
  private to: Shot = { ...SHOTS.hero.wide };
  private snapped = false;
  private flightUntil = 0;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private maxDpr = 1.75;
  private slow = 0;
  private last = 0;
  private time = 0;
  private raf = 0;
  private paused = false;
  private pointer = new Vector2();
  private look = new Vector2();
  private hold = 0;
  private pushed = 0;
  private pushV = 0;
  private yaw = 0;
  private pitch = 0;
  private spin = 0;
  private dragging = false;
  private ray = new Raycaster();
  private tmp = new Object3D();
  private reduced = matchMedia("(prefers-reduced-motion: reduce)");
  /** Section au centre de l'écran, pour la frise de l'accueil. */
  onShot?: (name: ShotName, index: number, progress: number) => void;

  constructor(canvas: HTMLCanvasElement, theme: Theme) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.setClearColor(0x000000, 0);
    this.blank = new Texture(document.createElement("canvas"));
    this.scene.add(this.rig);
    this.buildLights();
    this.buildModel();
    this.setTheme(theme);
    this.resize();
    addEventListener("resize", this.resize);
    addEventListener("pointermove", this.move, { passive: true });
    document.addEventListener("visibilitychange", this.visibility);
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.paused = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      this.paused = false;
      this.start();
    });
    this.start();
  }

  /* ---------- construction ---------- */

  private environment(theme: Theme): Texture {
    const known = this.envs[theme];
    if (known) return known;
    const room = new Scene();
    const panel = (x: number, y: number, z: number, w: number, h: number, power: number, color = "#ffffff") => {
      const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    const light = theme === "light";
    const wall = new Mesh(new BoxGeometry(24, 24, 24), new MeshBasicMaterial({ color: light ? "#8c8c94" : "#0b0b0d", side: 1 }));
    room.add(wall);
    panel(-6, 6.5, 5, 7, 3.4, light ? 5.5 : 7);
    panel(7.5, 3, 2.5, 1.1, 8, light ? 5 : 6);
    panel(-8, -1, -2, 1.2, 9, light ? 3 : 3.6);
    panel(1, 9, -5, 10, 1.6, light ? 5 : 4.2);
    panel(3, -3.5, 9, 6, 0.9, light ? 1.6 : 1);
    panel(0, -8, 1, 9, 3, light ? 1.4 : 0.9, "#ff5a48");
    const gen = new PMREMGenerator(this.renderer);
    const tex = gen.fromScene(room, 0.025).texture;
    gen.dispose();
    this.envs[theme] = tex;
    return tex;
  }

  private buildLights() {
    const k = this.keyLight;
    k.position.set(-2.6, 3.6, 4.4);
    k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048);
    k.shadow.radius = 5;
    k.shadow.bias = -0.0006;
    k.shadow.normalBias = 0.012;
    Object.assign(k.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 12 });
    this.rig.add(k, k.target);
  }

  /** Grain très fin : visible seulement en gros plan. */
  private grain() {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const d = g.createImageData(256, 256);
    let s = 7;
    for (let i = 0; i < d.data.length; i += 4) {
      s = (s * 16807) % 2147483647;
      const v = 118 + (s % 74);
      d.data.set([v, v, v, 255], i);
    }
    g.putImageData(d, 0, 0);
    const t = new CanvasTexture(c);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(7, 7);
    t.colorSpace = NoColorSpace;
    t.anisotropy = 8;
    return t;
  }

  private buildModel() {
    const grain = this.grain();
    const metal = (color: string, roughness: number, metalness: number, extra = {}) =>
      new MeshPhysicalMaterial({ color, roughness, metalness, ...extra });
    const face = metal("#19191b", 0.52, 0.55, { bumpMap: grain, bumpScale: 0.35, roughnessMap: grain });
    face.roughness = 0.92;
    const side = metal("#2a2a2d", 0.36, 0.9);
    const chamfer = metal("#8d8d93", 0.2, 1);
    const back = metal("#222225", 0.5, 0.7);
    const groove = metal("#060607", 0.7, 0.2);
    const flange = metal("#101012", 0.42, 0.6, { clearcoat: 0.5, clearcoatRoughness: 0.3 });
    const polish = metal("#a5a5ab", 0.16, 1);
    const well = metal("#030304", 0.85, 0.1);
    // La bague garde le rouge exact du logo, quelle que soit la lumière.
    this.ringMat = new MeshStandardMaterial({ color: "#1a0100", roughness: 0.34, metalness: 0, emissive: "#ff4438", emissiveIntensity: 1, toneMapped: false });
    const cap = metal("#de1a0c", 0.46, 0, { clearcoat: 0.6, clearcoatRoughness: 0.26, bumpMap: grain, bumpScale: 0.1, emissive: "#a5140a", emissiveIntensity: 0.55 });
    this.bodyMats = [face, side, back];

    const shellGeo = enclosure();
    const shellMats = [face, side, chamfer, back, groove];
    const makeShell = (into: Mesh[], parent: Group) =>
      shellGeo.forEach((g, i) => {
        const m = new Mesh(g, shellMats[i]);
        m.morphTargetInfluences = [0];
        m.castShadow = i > 0;
        m.receiveShadow = true;
        m.frustumCulled = false;
        into.push(m);
        parent.add(m);
      });
    makeShell(this.shell, this.shellGroup);
    makeShell(this.copyShell, this.copy);
    this.copyShell.forEach((m) => (m.morphTargetInfluences![0] = 1));

    const b = button();
    const add = (g: Mesh["geometry"], m: Material, parent: Object3D, shadow = true) => {
      const mesh = new Mesh(g, m);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    add(b.flange, flange, this.btn);
    add(b.ring, this.ringMat, this.btn);
    add(b.polish, polish, this.btn);
    add(b.well, well, this.btn);
    this.cap = add(b.cap, cap, this.btn);
    // La lueur de la bague sur le boîtier.
    const hc = document.createElement("canvas");
    hc.width = hc.height = 256;
    const hg = hc.getContext("2d")!;
    const grad = hg.createRadialGradient(128, 128, 92, 128, 128, 127);
    grad.addColorStop(0, "#7a1c12");
    grad.addColorStop(0.25, "#3a0c07");
    grad.addColorStop(0.6, "#120302");
    grad.addColorStop(1, "#000000");
    hg.fillStyle = grad;
    hg.fillRect(0, 0, 256, 256);
    this.halo = new Mesh(new PlaneGeometry(1.94, 1.94), new MeshBasicMaterial({ map: new CanvasTexture(hc), transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, depthWrite: false, toneMapped: false }));
    this.halo.position.z = 0.0015;
    this.btn.add(this.halo);

    const makeScreen = () => {
      const m = new Mesh(
        new PlaneGeometry(3.2, 2),
        new ShaderMaterial({
          vertexShader: screenVert,
          fragmentShader: screenFrag,
          transparent: true,
          uniforms: {
            a: { value: this.blank }, b: { value: this.blank }, k: { value: 0 }, reveal: { value: 0 }, zoom: { value: 1 },
            light: { value: 0 }, center: { value: new Vector2() }, origin: { value: new Vector2(BTN.x, BTN.y) },
          },
        }),
      );
      m.position.z = WIN.face + 0.003;
      return m;
    };
    this.screen = makeScreen();
    this.copyScreen = makeScreen();

    /* barres de niveau */
    this.bars = new InstancedMesh(new BoxGeometry(1, 1, 1).translate(0, 0, 0.5), new MeshStandardMaterial({ color: "#fff", roughness: 0.38, metalness: 0.05, emissive: "#1f7a3c", emissiveIntensity: 0.35 }), BAR.count * 2);
    this.bars.castShadow = true;
    this.bars.frustumCulled = false;
    const dim = new Color("#2c5b3c");
    const bright = new Color("#5ad17a");
    for (let i = 0; i < BAR.count * 2; i++) this.bars.setColorAt(i, dim.clone().lerp(bright, Math.pow((i % BAR.count) / BAR.count, 0.8)));
    this.bars.position.z = WIN.face + 0.004;

    /* objectif */
    const l = lens();
    const body = metal("#141416", 0.34, 0.75, { clearcoat: 0.6, clearcoatRoughness: 0.25 });
    add(l.barrel, body, this.lens);
    add(l.ring, this.ringMat, this.lens);
    add(l.polish, metal("#77777d", 0.22, 1), this.lens);
    add(l.well, metal("#050508", 0.3, 0.4, { clearcoat: 1, clearcoatRoughness: 0.05 }), this.lens);
    const blades = new Group();
    for (let i = 0; i < 7; i++) {
      const p = new Mesh(new PlaneGeometry(0.42, 0.24), metal("#1d1d22", 0.35, 0.9, { side: DoubleSide }));
      const a = (i / 7) * Math.PI * 2;
      p.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, -0.17 + i * 0.002);
      p.rotation.z = a + 1.15;
      blades.add(p);
    }
    this.lens.add(blades);
    const glass = new MeshPhysicalMaterial({
      color: "#020206", roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.9,
      iridescenceThicknessMinimum: 260, iridescenceThicknessMaximum: 520, transparent: true, opacity: 0.62, blending: AdditiveBlending, depthWrite: false, envMapIntensity: 1.5,
    });
    add(l.glass, glass, this.lens, false);
    this.lens.position.set(1.12, -0.52, 0.42);

    /* curseur */
    const a = cursor();
    const pearl = metal("#f1f0f3", 0.3, 0.05, { clearcoat: 0.9, clearcoatRoughness: 0.18 });
    add(a.face, pearl, this.arrow);
    add(a.side, metal("#b9b9c0", 0.24, 0.85), this.arrow);
    add(a.line, this.ringMat, this.arrow);

    for (let i = 0; i < 3; i++) {
      const m = new Mesh(new RingGeometry(0.93, 1, 90), new MeshBasicMaterial({ color: "#ffd60a", transparent: true, depthWrite: false }));
      this.ripples.push(m);
      this.front.add(m);
    }

    /* bande-son */
    const total = 150;
    this.wave = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: "#fff", roughness: 0.42, metalness: 0.1 }), total);
    this.wave.castShadow = true;
    this.wave.frustumCulled = false;
    this.waveGroup.add(this.wave);
    this.waveGroup.position.set(0, -4, 0);

    this.buildCore();
    this.front.add(this.screen, this.bars, this.btn, this.lens, this.arrow);
    this.copy.add(this.copyScreen);
    this.rig.add(this.shellGroup, this.front, this.copy, this.waveGroup, this.core);
  }

  /** Les deux couches cachées : le cœur commun et la couche système. */
  private buildCore() {
    const slab = new MeshPhysicalMaterial({ color: "#2c2c2e", roughness: 0.55, metalness: 0.15, envMapIntensity: 1.6 });
    const chip = new MeshPhysicalMaterial({ color: "#4c4c4e", roughness: 0.4, metalness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 1.7 });
    const red = new MeshStandardMaterial({ color: "#ff4438", emissive: "#ff4438", emissiveIntensity: 0.9, roughness: 0.4, toneMapped: false });
    const plate = new Mesh(new BoxGeometry(3.1, 1.9, 0.05), slab);
    plate.receiveShadow = true;
    this.core.add(plate);
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: Material, parent: Object3D) => {
      const b = new Mesh(new BoxGeometry(w, h, d), m);
      b.position.set(x, y, z);
      b.castShadow = b.receiveShadow = true;
      parent.add(b);
      return b;
    };
    // Cinq modules : réglages, mixeur, copie éditée, bibliothèque, mises à jour.
    const spots = [[-1.12, 0.42, 0.62], [-0.32, 0.42, 0.72], [0.66, 0.2, 1], [-1.12, -0.46, 0.62], [-0.32, -0.46, 0.72]];
    spots.forEach(([x, y, w], i) => {
      const tall = i === 2;
      box(w * 0.92, tall ? 1.1 : 0.6, 0.13, x, y - (tall ? 0.2 : 0), 0.085, chip, this.core);
      box(w * 0.92, 0.018, 0.012, x, y - (tall ? 0.2 : 0) + (tall ? 0.45 : 0.2), 0.155, red, this.core);
      this.label(this.core, i, x, y - (tall ? 0.02 : 0.1), 0.154, w * 0.86);
      const n = tall ? 9 : 5;
      for (let k = 0; k < n; k++) box(0.02, 0.05, 0.03, x - w * 0.36 + (k * w * 0.72) / (n - 1), y - (tall ? 0.2 : 0) - (tall ? 0.585 : 0.335), 0.035, this.ringMat, this.core);
    });
    box(2.5, 0.012, 0.012, -0.05, -0.02, 0.03, red, this.core);
    box(0.012, 1.5, 0.012, -0.73, -0.02, 0.03, red, this.core);
    // Trois blocs système posés sur le boîtier.
    const sys = new Group();
    sys.name = "systems";
    [-1.02, 0, 1.02].forEach((x, i) => {
      this.label(sys, 5 + i, x, 0.36, 0.124, 0.84);
      box(0.9, 1.45, 0.12, x, 0, 0.06, chip, sys);
      box(0.6, 0.02, 0.012, x, 0.52, 0.126, red, sys);
      for (let k = 0; k < 4; k++) box(0.62 - k * 0.1, 0.05, 0.012, x - k * 0.05, 0.08 - k * 0.17, 0.124, slab, sys);
    });
    this.shellGroup.add(sys);
    const rod = new CylinderGeometry(0.009, 0.009, 1, 12).rotateX(Math.PI / 2);
    const dot = new CylinderGeometry(0.026, 0.026, 0.12, 16).rotateX(Math.PI / 2);
    [[-1.36, 0.8], [1.36, 0.8], [-1.36, -0.8], [1.36, -0.8], [0.02, 0.8]].forEach(([x, y]) => {
      const m = new Mesh(rod, chip);
      m.position.set(x, y, 0);
      const p = new Mesh(dot, red);
      p.position.set(x, y, 0);
      this.links.push(m);
      this.pulses.push(p);
      this.rig.add(m, p);
    });
  }

  /** Nom gravé sur un module ; le texte suit la langue du site. */
  private label(parent: Object3D, index: number, x: number, y: number, z: number, width: number) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    const m = new Mesh(new PlaneGeometry(width, width / 4), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    m.position.set(x, y, z);
    parent.add(m);
    this.labels[index] = { canvas: c, texture: t };
  }
  setLabels(names: string[]) {
    names.forEach((name, i) => {
      const l = this.labels[i];
      if (!l) return;
      const g = l.canvas.getContext("2d")!;
      g.clearRect(0, 0, 512, 128);
      g.fillStyle = "#f6f6f7";
      g.textBaseline = "middle";
      let size = 66;
      do g.font = `600 ${size}px "Inter Variable", Inter, Arial, sans-serif`;
      while (g.measureText(name).width > 490 && (size -= 2) > 20);
      g.fillText(name, 10, 66);
      l.texture.needsUpdate = true;
    });
  }

  private loadScreens(theme: Theme) {
    if (this.textures[theme].length) return;
    const loader = new TextureLoader();
    const prep = (t: Texture) => {
      t.colorSpace = NoColorSpace;
      t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      t.minFilter = LinearMipmapLinearFilter;
      t.magFilter = LinearFilter;
      t.generateMipmaps = true;
      return t;
    };
    this.textures[theme] = SCREENS.map(() => undefined);
    SCREENS.forEach((name, i) => {
      if (name === "editor") {
        this.textures[theme][i] = prep(new CanvasTexture(drawEditor(theme)));
        // Redessiné une fois les polices prêtes.
        document.fonts?.load('500 30px "Martian Mono"').then(() => {
          this.textures[theme][i] = prep(new CanvasTexture(drawEditor(theme)));
        });
      } else {
        loader.load(`${import.meta.env.BASE_URL}captures/${theme}/${name}.webp`, (t) => (this.textures[theme][i] = prep(t)));
      }
    });
  }

  /* ---------- commandes ---------- */

  setTheme(theme: Theme) {
    this.theme = theme;
    const light = theme === "light";
    this.scene.environment = this.environment(theme);
    this.scene.environmentIntensity = light ? 0.95 : 0.85;
    this.keyLight.intensity = light ? 2.7 : 2.1;
    this.bodyMats.forEach((m, i) => m.color.set(light ? ["#26262a", "#3a3a3f", "#303034"][i] : ["#19191b", "#2a2a2d", "#222225"][i]));
    for (const s of [this.screen, this.copyScreen]) s.material.uniforms.light.value = light ? 1 : 0;
    this.loadScreens(theme);
  }

  /** Relit les sections de la page affichée et lance le vol vers son plan. */
  scan(root: HTMLElement) {
    this.anchors = [...root.querySelectorAll<HTMLElement>("[data-shot]")].map((el) => ({ el, shot: el.dataset.shot as ShotName }));
    this.sheets = [...root.querySelectorAll<HTMLElement>("[data-sheet]")];
    this.flightUntil = this.time + 1.6;
    this.yaw = this.pitch = this.spin = 0;
    this.start();
  }

  press(on: boolean) {
    this.hold = on ? 1 : 0;
  }
  tap() {
    this.hold = 1;
    setTimeout(() => (this.hold = 0), 140);
  }
  drag(dx: number, dy: number) {
    const s = 4.2 / Math.min(this.w, this.h);
    this.dragging = true;
    this.yaw += dx * s;
    this.pitch = clamp(this.pitch + dy * s, -1, 1.1);
    this.spin = dx * s * 40;
  }
  drop() {
    this.dragging = false;
  }
  /** Le bouton rouge est-il sous ce point de l'écran ? */
  hits(x: number, y: number) {
    this.ray.setFromCamera(new Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.camera);
    return this.ray.intersectObject(this.cap).length > 0;
  }

  /* ---------- boucle ---------- */

  private narrow() {
    return this.w / this.h < 0.95;
  }

  private resize = () => {
    this.w = Math.max(1, this.canvas.clientWidth || innerWidth);
    this.h = Math.max(1, this.canvas.clientHeight || innerHeight);
    this.applySize();
  };
  private applySize() {
    this.dpr = Math.min(devicePixelRatio || 1, this.maxDpr, Math.sqrt(2_900_000 / (this.w * this.h)));
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.w, this.h, false);
  }
  private move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    this.pointer.set((e.clientX / this.w) * 2 - 1, (e.clientY / this.h) * 2 - 1);
  };
  private visibility = () => {
    if (!document.hidden) this.start();
  };
  private start() {
    if (this.raf || (window as { __still?: boolean }).__still) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.loop);
  }
  private loop = (now: number) => {
    this.raf = 0;
    if (document.hidden || this.paused) return;
    const dt = this.last ? clamp((now - this.last) / 1000, 0.001, 0.06) : 0.016;
    this.last = now;
    if (!this.covered()) {
      this.frame(dt);
      this.adapt(dt);
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  /** Si l'appareil peine, la résolution baisse d'un cran. */
  private adapt(dt: number) {
    this.slow = mix(this.slow, dt > 0.03 ? 1 : 0, 0.02);
    if (this.slow > 0.7 && this.maxDpr > 0.8) {
      this.maxDpr = Math.max(0.8, this.dpr * 0.8);
      this.slow = 0;
      this.applySize();
    }
  }

  /** Une feuille de contenu cache-t-elle toute la scène ? */
  private covered() {
    return this.sheets.some((s) => {
      const r = s.getBoundingClientRect();
      return r.top <= 0 && r.bottom >= this.h;
    });
  }

  private target() {
    const n = this.anchors.length;
    if (!n) return;
    const view = this.narrow() ? "narrow" : "wide";
    const mid = this.h / 2;
    const at = this.anchors.map((a) => {
      const r = a.el.getBoundingClientRect();
      return r.top + r.height / 2 - mid;
    });
    let i = 0;
    while (i < n - 1 && at[i + 1] <= 0) i++;
    let t = 0;
    if (at[i] <= 0 && i < n - 1) t = clamp(-at[i] / (at[i + 1] - at[i]));
    // Un palier autour de chaque section, le mouvement entre les deux.
    const e = this.reduced.matches ? (t > 0.5 ? 1 : 0) : smooth(clamp((t - 0.16) / 0.68));
    const a = SHOTS[this.anchors[i].shot][view];
    const b = SHOTS[this.anchors[Math.min(n - 1, i + 1)].shot][view];
    for (const k of keys) this.to[k] = mix(a[k], b[k], e);
    const near = t > 0.5 ? i + 1 : i;
    this.onShot?.(this.anchors[near].shot, near, (i + t) / Math.max(1, n - 1));
  }

  /** Avance et dessine une image. */
  frame(dt: number, settle = false) {
    this.time += dt;
    const time = this.time;
    this.target();
    const still = this.reduced.matches;
    const speed = this.time < this.flightUntil ? 3.1 : 8.5;
    const f = settle || still || !this.snapped ? 1 : 1 - Math.exp(-dt * speed);
    this.snapped = true;
    for (const k of keys) this.cur[k] = mix(this.cur[k], this.to[k], f);
    const s = this.cur;

    // Ressort du bouton, comme dans la démo d'origine.
    const want = Math.max(this.hold, s.press);
    const parts = Math.max(1, Math.ceil(dt / 0.007));
    if (still || settle) this.pushed = want;
    else
      for (let j = 0; j < parts; j++) {
        this.pushV += (((want - this.pushed) * 1000 - this.pushV * 40) * dt) / parts;
        this.pushed += (this.pushV * dt) / parts;
      }

    if (!this.dragging) {
      const k = Math.exp(-dt * 3.4);
      this.yaw += this.spin * dt;
      this.spin *= Math.exp(-dt * 4);
      this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw)) * k;
      this.pitch *= k;
    }
    this.look.lerp(still ? new Vector2() : this.pointer, 1 - Math.exp(-dt * 5));

    const fl = still ? 0 : s.float;
    this.rig.rotation.set(
      s.rx + Math.sin(time * 0.81) * 0.026 * fl + this.look.y * 0.07 * fl + this.pitch * s.free,
      s.ry + Math.sin(time * 0.71) * 0.04 * fl + this.look.x * 0.1 * fl + this.yaw * s.free,
      s.rz + Math.sin(time * 0.61) * 0.012 * fl,
      "ZYX",
    );

    const lk = new Vector3(s.lx, s.ly, s.lz);
    this.camera.position.set(s.cx, s.cy, s.cz);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(lk);
    this.camera.fov = s.fov;
    this.camera.aspect = this.w / this.h;
    this.camera.setViewOffset(this.w, this.h, -s.sx * this.w, s.sy * this.h, this.w, this.h);

    /* fenêtre et couches */
    for (const m of this.shell) m.morphTargetInfluences![0] = s.unfold;
    this.shellGroup.position.z = -s.explode * 1.25;
    this.front.position.z = s.explode * 1.15;
    this.shellGroup.getObjectByName("systems")!.position.z = WIN.face - 0.12 + 0.125 * clamp(s.explode * 3);
    this.shellGroup.getObjectByName("systems")!.visible = s.explode > 0.02;
    this.core.visible = s.explode > 0.04;
    this.links.forEach((l, i) => {
      l.visible = this.pulses[i].visible = s.explode > 0.04;
      const a = -s.explode * 1.25 + WIN.face;
      const b = s.explode * 1.15 + WIN.face;
      l.scale.z = Math.max(0.001, b - a);
      l.position.z = (a + b) / 2;
      this.pulses[i].position.z = mix(b, a, still ? 0.5 : (time * 0.28 + i * 0.21) % 1);
    });

    /* bouton */
    this.btn.visible = s.btn > 0.05;
    this.btn.scale.setScalar(Math.max(0.0001, s.btn));
    this.btn.position.set(BTN.x * s.unfold, BTN.y * s.unfold, WIN.face + Math.sin(Math.PI * clamp(s.unfold)) * 0.38 * (s.explode ? 0 : 1));
    this.cap.position.z = -0.122 * this.pushed;
    this.ringMat.emissiveIntensity = 0.9 + 0.12 * s.glow + 0.12 * this.pushed;
    this.halo.material.color.setScalar((0.28 + 0.5 * s.glow + 0.5 * this.pushed) * (1 - s.unfold * 0.8));

    /* écran */
    const list = this.textures[this.theme];
    const ti = clamp(s.tex, 0, SCREENS.length - 1);
    const ia = Math.floor(ti);
    const u = this.screen.material.uniforms;
    u.a.value = list[ia] ?? this.blank;
    u.b.value = list[Math.min(SCREENS.length - 1, ia + 1)] ?? this.blank;
    u.k.value = smooth(clamp((ti - ia - 0.25) / 0.5));
    u.reveal.value = s.reveal;
    u.zoom.value = s.zoom;
    u.center.value.set(s.zx, s.zy);
    this.screen.visible = s.reveal > 0.01;

    /* barres de niveau */
    this.bars.visible = s.bars > 0.01;
    if (this.bars.visible) {
      const m = new Matrix4();
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < BAR.count; i++) {
          const t = still ? 0 : time;
          const ph = i * 0.31 - t * (r ? 5.2 : 6.4) + r * 9;
          const talk = 0.5 + 0.5 * Math.sin(i * 0.085 - t * 1.35 + r * 2.1);
          const lv = clamp(0.16 + talk * (0.42 + 0.3 * Math.sin(ph) + 0.22 * Math.sin(ph * 2.7 + 1.3)));
          const h = (BAR.height / 640) * (0.35 + 0.65 * lv);
          m.makeScale((BAR.width / 2048) * 3.2, h, 0.004 + 0.36 * lv * s.bars);
          m.setPosition(wx(BAR.from + BAR.pitch * (i + 0.5)), wy(ROWS[r]), 0);
          this.bars.setMatrixAt(r * BAR.count + i, m);
        }
      this.bars.instanceMatrix.needsUpdate = true;
    }

    /* objectif */
    this.lens.visible = s.lens > 0.01;
    this.lens.scale.setScalar(0.5 * Math.max(0.0001, smooth(clamp(s.lens))));
    this.lens.position.z = WIN.face + 0.32 * s.lens;
    this.lens.rotation.set(this.look.y * 0.22 * fl, this.look.x * 0.3 * fl - 0.1, 0);

    /* curseur et ondes */
    this.arrow.visible = s.as > 0.01;
    this.arrow.scale.setScalar(Math.max(0.0001, s.as));
    const beat = still ? 0.6 : (time * 0.42) % 1;
    const tapNow = s.ripple > 0.5 ? Math.exp(-Math.pow((beat - 0.04) / 0.045, 2)) : 0;
    this.arrow.position.set(s.ax, s.ay, WIN.face + s.az * (1 - 0.6 * tapNow));
    this.arrow.rotation.set(-0.32, 0.26, 0.06);
    this.ripples.forEach((r, i) => {
      const p = still ? 0.35 + i * 0.25 : clamp((beat - i * 0.09) / 0.62);
      r.visible = s.ripple > 0.05 && p > 0 && p < 1;
      r.position.set(s.ax, s.ay, WIN.face + 0.012 + i * 0.002);
      r.scale.setScalar((0.06 + 0.42 * (1 - Math.pow(1 - p, 2.2))) * (0.55 + s.as * 0.75));
      r.material.opacity = s.ripple * (1 - p) * 0.95;
    });

    /* copie éditée */
    this.copy.visible = s.split > 0.01;
    if (this.copy.visible) {
      const k = smooth(clamp(s.split));
      this.copy.position.set(1.05 * k, -0.42 * k, 0.02 + 1.35 * k);
      this.copy.scale.setScalar(0.8 + 0.12 * k);
      const cu = this.copyScreen.material.uniforms;
      cu.a.value = cu.b.value = list[3] ?? this.blank;
      cu.reveal.value = 1;
      const breathe = still ? 1 : smooth(clamp(0.5 + 1.3 * Math.sin(time * 0.55)));
      cu.zoom.value = mix(1.05, 2.25, breathe);
      cu.center.value.set(-0.52 * breathe, 0.24 * breathe);
      this.shellGroup.visible = true;
    }

    /* bande-son */
    this.waveGroup.visible = s.wave > 0.01;
    if (this.waveGroup.visible) this.updateWave(s);

    this.keyLight.position.set(-2.6 + s.cx * 0.2, 3.6 - (s.wave > 0.5 ? 4 : 0), 4.4 + s.explode);
    this.keyLight.target.position.set(0, s.wave > 0.5 ? -4 : 0, 0);
    this.renderer.render(this.scene, this.camera);
  }

  private updateWave(s: Shot) {
    const count = this.wave.count;
    const total = TRACK.reduce((n, [d]) => n + d, 0);
    const cut = smooth(clamp(s.cut));
    const len = TRACK.reduce((n, [d, v]) => n + d * (v ? 1 : 1 - cut), 0);
    const col = new Color();
    const m = new Matrix4();
    const pitch = total / count;
    let seg = 0;
    let start = 0;
    let out = 0;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) * pitch;
      while (t > start + TRACK[seg][0]) {
        out += TRACK[seg][0] * (TRACK[seg][1] ? 1 : 1 - cut);
        start += TRACK[seg][0];
        seg++;
      }
      const voice = TRACK[seg][1];
      const local = t - start;
      const env = Math.sin((Math.PI * local) / TRACK[seg][0]);
      const n = Math.abs(Math.sin(i * 1.7) * 0.6 + Math.sin(i * 0.53 + 1) * 0.5);
      const move = this.reduced.matches ? 0 : 0.07 * Math.sin(this.time * 3 + i * 0.6);
      const h = voice ? 0.1 + 0.95 * Math.pow(env, 0.6) * (0.25 + 0.7 * n) + move : 0.035;
      const x = out + local * (voice ? 1 : 1 - cut) - len / 2;
      const gone = voice ? 1 : 1 - cut;
      m.makeScale(pitch * 0.58 * Math.max(gone, 0.001), Math.max(0.001, h * gone), 0.12 * Math.max(gone, 0.001));
      m.setPosition(x, 0, 0);
      this.wave.setMatrixAt(i, m);
      this.wave.setColorAt(i, col.set(voice ? (this.theme === "light" ? "#3a3a41" : "#e8e8ec") : "#ff4438"));
    }
    this.wave.instanceMatrix.needsUpdate = true;
    if (this.wave.instanceColor) this.wave.instanceColor.needsUpdate = true;
    this.waveGroup.scale.setScalar(Math.max(0.001, s.wave));
  }
}
