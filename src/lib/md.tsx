/* Un tout petit lecteur de Markdown pour les notes de version : titres, listes,
   tableaux, gras, code et liens. Il construit des éléments, jamais du HTML brut. */
import { For, type JSX } from "solid-js";

function inline(text: string): JSX.Element {
  const out: JSX.Element[] = [];
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    out.push(text.slice(last, m.index));
    const [, bold, code, label, href] = m;
    out.push(bold ? <b>{inline(bold)}</b> : code ? <code>{code}</code> : <a href={href}>{label}</a>);
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}
type Block = { kind: "h" | "p" | "li" | "table"; text: string; depth?: number };
export function Markdown(props: { text: string }) {
  const blocks = () => {
    const list: Block[] = [];
    let open: Block | null = null;
    for (const raw of props.text.replace(/\r/g, "").split("\n")) {
      const li = raw.match(/^(\s*)[-*] (.*)$/);
      if (!raw.trim()) open = null;
      else if (/^#{1,6} /.test(raw)) list.push({ kind: "h", text: raw.replace(/^#+ /, "") }), (open = null);
      else if (raw.startsWith("|")) {
        const prev = list[list.length - 1];
        if (/^\|[\s|:-]+\|$/.test(raw)) continue;
        if (prev?.kind === "table") prev.text += "\n" + raw;
        else list.push({ kind: "table", text: raw });
        open = null;
      } else if (li) list.push((open = { kind: "li", text: li[2], depth: li[1].length > 1 ? 1 : 0 }));
      else if (open) open.text += " " + raw.trim();
      else list.push((open = { kind: "p", text: raw.trim() }));
    }
    return list;
  };
  return (
    <For each={blocks()}>{(b) =>
      b.kind === "h" ? <h4>{b.text}</h4>
        : b.kind === "li" ? <p class="md-li" classList={{ deep: !!b.depth }}>{inline(b.text)}</p>
          : b.kind === "p" ? <p>{inline(b.text)}</p>
            : <div class="table-wrap"><table><tbody><For each={b.text.split("\n")}>{(r) => <tr><For each={r.split("|").slice(1, -1)}>{(c) => <td>{inline(c.trim())}</td>}</For></tr>}</For></tbody></table></div>
    }</For>
  );
}
