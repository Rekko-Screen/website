/* Le bouton de téléchargement : le bon fichier pour l'ordinateur du visiteur. */
import { createMemo, createSignal, onMount, Show } from "solid-js";
import { bestFile, guessMachine, megabytes, OS_NAME, refineMachine, useRelease, type Machine } from "../data/release.ts";
import { Go, useSite } from "../lib/site.tsx";
import * as I from "./icons.tsx";

const [machine, setMachine] = createSignal<Machine>(guessMachine());
let asked = false;
export function useMachine() {
  onMount(() => {
    if (asked) return;
    asked = true;
    void refineMachine(machine()).then(setMachine);
  });
  return machine;
}
export function DownloadButton(props: { light?: boolean }) {
  const { l, lang } = useSite();
  const release = useRelease();
  const m = useMachine();
  const file = createMemo(() => bestFile(release(), m()));
  return (
    <Show when={file()} fallback={<Go href="/download" class="btn red" classList={{ light: props.light }}><I.Download /> {l("Télécharger Rekko", "Download Rekko")}</Go>}>
      {(f) => (
        <a class="btn red" classList={{ light: props.light }} href={f().url} title={f().name}>
          <I.Download /> {l(`Télécharger pour ${OS_NAME[f().os]}`, `Download for ${OS_NAME[f().os]}`)}
          <small>{megabytes(f().size, lang())}</small>
        </a>
      )}
    </Show>
  );
}
