/* Le zoom intelligent : l'original à gauche, la copie éditée à droite. Le
   visiteur tape une vraie ligne, le zoom la suit. */
import { createEffect, createSignal, For, on, onCleanup, Show } from "solid-js";
import { useSite } from "../lib/site.tsx";
import { CODE, TERMINAL } from "../data/demoCode.ts";
import Dial from "../sim/Dial.tsx";
import Fit, { calm, useSeen } from "./Fit.tsx";

const W = 640;
const H = 400;
const LINE = 'println!("Hello, {name}!");';

function Mini(props: { text: string; command: string; lines: number; caret: "code" | "term" | "" }) {
  return (
    <div class="ed mini">
      <div class="ed-bar"><i /><i /><i /><span>main.rs</span></div>
      <div class="ed-body"><pre>
        <For each={CODE}>{(line, i) => (
          <div><b>{i() + 1}</b><Show when={i() === 6} fallback={<For each={line}>{([t, k]) => <span class={k}>{t}</span>}</For>}><span class="str">{"    " + props.text}</span><Show when={props.caret === "code"}><u /></Show></Show></div>
        )}</For>
      </pre></div>
      <pre class="ed-term"><div>{"> " + props.command}<Show when={props.caret === "term"}><u /></Show></div><For each={TERMINAL.slice(1, 1 + props.lines)}>{(t) => <div>{t}</div>}</For></pre>
    </div>
  );
}

export default function ZoomDemo() {
  const { l } = useSite();
  let root!: HTMLDivElement;
  const [level, setLevel] = createSignal(2);
  const [text, setText] = createSignal(LINE);
  const [command, setCommand] = createSignal("");
  const [lines, setLines] = createSignal(0);
  const [caret, setCaret] = createSignal<"code" | "term" | "">("");
  const [view, setView] = createSignal<{ k: number; x: number; y: number; why: string }>({ k: 1, x: W / 2, y: H / 2, why: "" });
  const [mine, setMine] = createSignal(false);
  const seen = useSeen(() => root);
  let timer = 0;
  let run = 0;

  // Position du curseur sur la ligne : la chasse est fixe.
  const onLine = (chars: number) => ({ x: 96 + Math.min(chars, 44) * 9.06, y: 212 });
  const typing = (chars: number) => setView({ k: level(), ...onLine(chars), why: "Typing" });
  const wide = () => setView({ k: 1, x: W / 2, y: H / 2, why: "" });

  const wait = (ms: number, id: number) => new Promise<void>((ok) => (timer = window.setTimeout(() => run === id && ok(), ms)));
  async function play() {
    const id = ++run;
    while (run === id) {
      setLines(0); setCommand(""); setText(""); setCaret("code"); wide();
      await wait(900, id);
      for (let i = 1; i <= LINE.length; i++) {
        setText(LINE.slice(0, i));
        if (i === 6 || (i > 6 && i % 4 === 0)) typing(i + 4);
        await wait(75, id);
      }
      await wait(900, id);
      wide();
      setCaret("term");
      await wait(1000, id);
      const cmd = "cargo run -- Rekko";
      for (let i = 1; i <= cmd.length; i++) {
        setCommand(cmd.slice(0, i));
        if (i === 5) setView({ k: level(), x: 130, y: 288, why: "Typing" });
        await wait(65, id);
      }
      await wait(500, id);
      setCaret("");
      for (let i = 1; i < TERMINAL.length; i++) {
        setLines(i);
        if (i === 1) setView({ k: Math.min(1.45, level()), x: 200, y: 330, why: "Command output" });
        await wait(330, id);
      }
      await wait(2300, id);
    }
  }
  createEffect(on([seen, mine], ([s, m]) => {
    clearTimeout(timer);
    run++;
    if (s && !m) {
      if (calm()) typing(LINE.length + 4);
      else void play();
    }
  }));
  createEffect(on(level, () => { if (view().k > 1) setView((v) => ({ ...v, k: v.why === "Command output" ? Math.min(1.45, level()) : level() })); }));
  onCleanup(() => { run++; clearTimeout(timer); });

  let rest = 0;
  const type = (v: string) => {
    if (!mine()) { setMine(true); setLines(0); setCommand(""); setCaret("code"); }
    setText(v.slice(0, 44));
    typing(v.length + 4);
    clearTimeout(rest);
    rest = window.setTimeout(wide, 1800);
  };
  onCleanup(() => clearTimeout(rest));

  const move = () => {
    const v = view();
    const c = (p: number, full: number) => Math.min(0, Math.max(full - full * v.k, full / 2 - p * v.k));
    return `translate(${c(v.x, W)}px, ${c(v.y, H)}px) scale(${v.k})`;
  };
  return (
    <div class="zoomdemo" ref={root}>
      <figure>
        <Fit w={W} h={H} class="screenish"><Mini text={text()} command={command()} lines={lines()} caret={caret()} /></Fit>
        <figcaption>{l("Original", "Original")}</figcaption>
      </figure>
      <figure class="edited">
        <Fit w={W} h={H} class="screenish"><div class="cam-move" style={{ transform: move() }}><Mini text={text()} command={command()} lines={lines()} caret={caret()} /></div></Fit>
        <figcaption>{l("Copie éditée", "Edited copy")}<span class="why" classList={{ on: !!view().why }}>{view().why || "…"}</span></figcaption>
      </figure>
      <div class="zoomdemo-tools">
        <label class="field">
          <span>{l("Tapez ici, le zoom vous suit", "Type here, the zoom follows you")}</span>
          <input type="text" maxlength="44" spellcheck={false} autocomplete="off" placeholder={LINE} onInput={(e) => type(e.currentTarget.value)} />
        </label>
        <Dial value={level()} set={setLevel} label={l("Niveau du zoom", "Zoom level")} />
        <Show when={mine()}><button type="button" class="link" onClick={() => setMine(false)}>{l("Relancer la démo", "Play the demo again")}</button></Show>
      </div>
    </div>
  );
}
