/* Le guide : il montre où cliquer dans l'app simulée, avance quand c'est fait,
   et peut faire le geste à la place du visiteur. */
import { createEffect, createSignal, For, on, onCleanup, onMount, Show } from "solid-js";
import * as I from "../components/icons.tsx";
import type { Tutorial } from "../data/tutorials.ts";
import { useSite } from "../lib/site.tsx";
import { hit } from "../lib/sound.ts";
import SimApp from "./SimApp.tsx";
import { createSim } from "./state.ts";

export default function Guided(props: { tutorial: Tutorial }) {
  const { l, t } = useSite();
  const sim = createSim(props.tutorial.preset);
  const [at, setAt] = createSignal(0);
  const [ring, setRing] = createSignal<{ x: number; y: number; w: number; h: number } | null>(null);
  const [hand, setHand] = createSignal<{ x: number; y: number; tap: boolean } | null>(null);
  let box!: HTMLDivElement;
  let coach!: HTMLDivElement;
  const coachTop = () => parseFloat(getComputedStyle(coach).top) || 0;
  const steps = () => props.tutorial.guide;
  const step = () => steps()[at()];
  const over = () => at() >= steps().length;
  const find = (aim: string) => box?.querySelector<HTMLElement>(`[data-g="${aim}"]`);

  const locate = () => {
    const s = step();
    const el = s && find(s.aim);
    if (!el) return setRing(null);
    const b = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const pad = s.aim === "desk" ? -6 : 6;
    setRing({ x: r.left - b.left - pad, y: r.top - b.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 });
  };
  onMount(() => {
    const id = setInterval(locate, 120);
    onCleanup(() => clearInterval(id));
  });
  // L'élément visé peut être plus bas dans une page de réglages : on l'amène.
  createEffect(on(at, () => {
    setTimeout(() => {
      const el = step() && find(step().aim);
      const body = el?.closest<HTMLElement>(".s-body, .s-grid, .s-left");
      if (el && body) {
        const d = el.getBoundingClientRect().top - body.getBoundingClientRect().top;
        const k = body.getBoundingClientRect().height / body.offsetHeight || 1;
        if (d / k > body.clientHeight - 60 || d < 0) body.scrollBy({ top: d / k - body.clientHeight / 2, behavior: "smooth" });
      }
    }, 260);
    // Sur petit écran, la page suit aussi : l'app se cale sous la consigne.
    if (at() > 0 && innerWidth <= 980)
      setTimeout(() => {
        const el = step() && find(step().aim);
        const floor = coach.getBoundingClientRect().bottom;
        const r = el?.getBoundingClientRect();
        if (r && (r.bottom > innerHeight - 20 || r.top < floor)) scrollBy({ top: box.getBoundingClientRect().top - coach.offsetHeight - coachTop() - 14, behavior: "smooth" });
      }, 620);
  }));
  createEffect(() => {
    const s = step();
    if (!s || !s.done(sim.s)) return;
    const now = at();
    const id = setTimeout(() => {
      if (at() !== now) return;
      hit("scene");
      setAt(now + 1);
    }, 380);
    onCleanup(() => clearTimeout(id));
  });

  const showMe = () => {
    const s = step();
    if (!s) return;
    const el = find(s.aim);
    if (!el) return;
    const b = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (!hand()) setHand({ x: b.width * 0.62, y: b.height * 0.8, tap: false });
    requestAnimationFrame(() => setHand({ x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, tap: false }));
    setTimeout(() => {
      setHand((h) => h && { ...h, tap: true });
      if (s.show) s.show(sim);
      else el.click();
      setTimeout(() => setHand((h) => h && { ...h, tap: false }), 220);
    }, 720);
  };
  const again = () => {
    sim.act.reset();
    setHand(null);
    setAt(0);
  };

  return (
    <div class="guided">
      <div class="guided-stage" ref={box}>
        <SimApp sim={sim} label={l("Rekko simulé, à manipuler", "Simulated Rekko, try it")} />
        <Show when={ring() && !over()}><span class="aim" style={{ left: `${ring()!.x}px`, top: `${ring()!.y}px`, width: `${ring()!.w}px`, height: `${ring()!.h}px` }} /></Show>
        <Show when={hand()}>{(h) => <span class="hand" classList={{ tap: h().tap }} style={{ transform: `translate(${h().x}px, ${h().y}px)` }}><svg viewBox="0 0 98 110" width="30"><path d="M2 3L94 48 55 56 84 96 65 108 38 66 10 99Z" /></svg></span>}</Show>
      </div>
      <div class="coach" ref={coach}>
        <div class="coach-bar" aria-hidden="true"><For each={steps()}>{(_, i) => <i classList={{ done: i() < at(), now: i() === at() }} />}</For></div>
        <p class="coach-text" aria-live="polite">{over() ? t(props.tutorial.end) : t(step().text)}</p>
        <div class="coach-actions">
          <Show when={!over()} fallback={<button type="button" class="btn" onClick={again}><I.Restart /> {l("Recommencer", "Start again")}</button>}>
            <button type="button" class="btn" onClick={showMe}><I.Cursor /> {l("Montrez-moi", "Show me")}</button>
            <button type="button" class="btn ghost" onClick={again}>{l("Recommencer", "Start again")}</button>
          </Show>
          <span class="coach-count">{l(`Étape ${Math.min(at() + 1, steps().length)} sur ${steps().length}`, `Step ${Math.min(at() + 1, steps().length)} of ${steps().length}`)}</span>
        </div>
      </div>
    </div>
  );
}
