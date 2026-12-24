/* Les sections posées sur la 3D : ouverture, chapitre, fin de page. */
import { Show, type JSX } from "solid-js";
import { useRelease } from "../data/release.ts";
import { Go, useSite } from "../lib/site.tsx";
import type { ShotName } from "../stage/shots.ts";
import { DownloadButton } from "./Download.tsx";

export function Hero(props: { shot: ShotName; title: JSX.Element; children: JSX.Element; actions?: JSX.Element }) {
  return (
    <section class="scene hero" data-shot={props.shot}>
      <div class="scene-text"><h1>{props.title}</h1><p>{props.children}</p><Show when={props.actions}><div class="actions">{props.actions}</div></Show></div>
    </section>
  );
}
export function Chapter(props: { shot: ShotName; id?: string; title: JSX.Element; children?: JSX.Element; class?: string }) {
  return (
    <section class={`scene ${props.class ?? ""}`} data-shot={props.shot} id={props.id}>
      <div class="scene-text"><h2>{props.title}</h2><Show when={props.children}><p>{props.children}</p></Show></div>
    </section>
  );
}
/** Le contenu posé par-dessus la scène. */
export function Sheet(props: { children: JSX.Element }) {
  return <div class="sheet" data-sheet="">{props.children}</div>;
}
export function Block(props: { title: JSX.Element; lead?: JSX.Element; children?: JSX.Element; id?: string; class?: string }) {
  return (
    <section class={`block wrap ${props.class ?? ""}`} id={props.id}>
      <div class="block-head"><h2>{props.title}</h2><Show when={props.lead}><p>{props.lead}</p></Show></div>
      {props.children}
    </section>
  );
}
/** Texte d'un côté, démo de l'autre. */
export function Duo(props: { title: JSX.Element; children: JSX.Element; demo: JSX.Element; id?: string; flip?: boolean }) {
  return (
    <section class="duo wrap" classList={{ flip: props.flip }} id={props.id}>
      <div class="duo-text"><h2>{props.title}</h2>{props.children}</div>
      <div class="duo-demo">{props.demo}</div>
    </section>
  );
}
export function Outro(props: { title?: JSX.Element }) {
  const { l } = useSite();
  const release = useRelease();
  return (
    <section class="scene outro" data-shot="outro">
      <div class="scene-text">
        <h2>{props.title ?? l("À vous d'appuyer.", "Your turn to press it.")}</h2>
        <p>{l(`Rekko ${release().version} est gratuit et open source, pour Windows, Linux et macOS.`, `Rekko ${release().version} is free and open source, for Windows, Linux and macOS.`)}</p>
        <div class="actions"><DownloadButton /><Go href="/download" class="btn">{l("Tous les fichiers", "All files")}</Go></div>
      </div>
    </section>
  );
}
