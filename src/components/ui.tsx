/* Petites pièces reprises de l'interface de Rekko, utilisées par les démos. */
import { For, type JSX } from "solid-js";

export function Switch(props: { on: boolean; set: (v: boolean) => void; label: string; disabled?: boolean; g?: string }) {
  return (
    <button type="button" role="switch" class="switch" classList={{ on: props.on }} aria-checked={props.on} aria-label={props.label} disabled={props.disabled} data-g={props.g} onClick={() => props.set(!props.on)}>
      <i />
    </button>
  );
}
export function Seg<T extends string | number>(props: { value: T; options: readonly (readonly [T, JSX.Element, string?])[]; set: (v: T) => void; label: string; wide?: boolean; g?: string }) {
  return (
    <div class="seg" classList={{ wide: props.wide }} role="radiogroup" aria-label={props.label} data-g={props.g}>
      <For each={props.options}>
        {([v, text, name]) => (
          <button type="button" role="radio" aria-checked={props.value === v} aria-label={name} classList={{ on: props.value === v }} onClick={() => props.set(v)} data-g={props.g ? `${props.g}:${v}` : undefined}>
            {text}
          </button>
        )}
      </For>
    </div>
  );
}
/** Une ligne « nom, réglage » comme dans les réglages de Rekko. */
export function Row(props: { name: JSX.Element; hint?: JSX.Element; children: JSX.Element }) {
  return (
    <div class="row">
      <div class="row-name"><span>{props.name}</span>{props.hint && <small>{props.hint}</small>}</div>
      {props.children}
    </div>
  );
}
