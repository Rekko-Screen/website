import { createSignal } from "solid-js";
import Bubble from "../components/Bubble.tsx";
import { Row, Seg } from "../components/ui.tsx";
import { useSite } from "../lib/site.tsx";
import { EditorWindow } from "../sim/Desk.tsx";

export default function CameraDemo() {
  const { l } = useSite();
  const [corner, setCorner] = createSignal<"tl" | "tr" | "bl" | "br">("br");
  const [size, setSize] = createSignal<"S" | "M" | "L">("L");
  const [bg, setBg] = createSignal<"off" | "blur" | "cut">("blur");
  const [moved, setMoved] = createSignal<[number, number] | null>(null);
  return (
    <div class="camdemo">
      <div class="camdemo-screen"><EditorWindow /><Bubble corner={corner()} size={size()} bg={bg()} moved={moved()} onMove={setMoved} /></div>
      <div class="panel">
        <Row name="Corner" hint={moved() ? "moved" : l("Ou faites glisser la bulle", "Or drag the bubble")}><Seg label="Corner" value={moved() ? ("" as never) : corner()} options={[["tl", "↖", l("En haut à gauche", "Top left")], ["tr", "↗", l("En haut à droite", "Top right")], ["bl", "↙", l("En bas à gauche", "Bottom left")], ["br", "↘", l("En bas à droite", "Bottom right")]]} set={(v) => { setCorner(v); setMoved(null); }} /></Row>
        <Row name="Size"><Seg label="Size" value={size()} options={[["S", "S"], ["M", "M"], ["L", "L"]]} set={setSize} /></Row>
        <Row name="Background"><Seg label="Background" value={bg()} options={[["off", "Off"], ["blur", "Blur"], ["cut", "Silhouette"]]} set={setBg} /></Row>
      </div>
    </div>
  );
}
