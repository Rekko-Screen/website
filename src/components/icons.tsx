/* Les icônes de l'app Rekko, au même tracé. */
import type { JSX } from "solid-js";

export type Icon = (p?: { size?: number }) => JSX.Element;
const make = (body: () => JSX.Element): Icon => (p) => (
  <svg viewBox="0 0 20 20" width={p?.size ?? 18} height={p?.size ?? 18} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {body()}
  </svg>
);
const d = (path: string) => make(() => <path d={path} />);

export const Screen = make(() => <><rect x="2.5" y="3.5" width="15" height="10" rx="1.5" /><path d="M7 16.5h6M10 13.5v3" /></>);
export const Window = make(() => <><rect x="2.5" y="3.5" width="15" height="13" rx="1.5" /><path d="M2.5 7h15" /></>);
export const Mic = make(() => <><rect x="7.5" y="2.5" width="5" height="9" rx="2.5" /><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" /></>);
export const Speaker = d("M3.5 7.5h3l4-3.5v12l-4-3.5h-3zM13.5 7.2a3.5 3.5 0 0 1 0 5.6M15.6 5a6.5 6.5 0 0 1 0 10");
export const Cursor = d("M5 3.5l10 6-4.3 1.1L8.5 15z");
export const Camera = make(() => <><rect x="2.5" y="5.5" width="10.5" height="9" rx="2" /><path d="M13 9l4.5-2.5v7L13 11" /></>);
export const Wave = d("M3 10h1.5M6.5 7v6M10 4v12M13.5 7v6M15.5 10H17");
export const Shot = make(() => <><path d="M3 7V4.5a1 1 0 0 1 1-1h2.5M13.5 3.5H16a1 1 0 0 1 1 1V7M17 13v2.5a1 1 0 0 1-1 1h-2.5M6.5 16.5H4a1 1 0 0 1-1-1V13" /><circle cx="10" cy="10" r="2.5" /></>);
export const Sliders = make(() => <><path d="M3 6h8M15 6h2M3 14h2M9 14h8" /><circle cx="13" cy="6" r="2" /><circle cx="7" cy="14" r="2" /></>);
export const Back = d("M12 4.5L6.5 10l5.5 5.5");
export const Folder = d("M2.5 5.5a1 1 0 0 1 1-1h4l1.5 2h7.5a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1z");
export const Play = d("M6.5 4.5v11l9-5.5z");
export const Pause = d("M7.5 5v10M12.5 5v10");
export const Restart = d("M4.5 10a5.5 5.5 0 1 0 1.7-4M5.5 2.8v3.6h3.6");
export const Trash = d("M3.5 5.5h13M8 5.5V4h4v1.5M5.2 5.5l.8 10.5h8l.8-10.5M8.5 8.5v5M11.5 8.5v5");
export const List = make(() => <><rect x="2.5" y="4" width="5" height="4" rx="1" /><rect x="2.5" y="12" width="5" height="4" rx="1" /><path d="M10.5 6h7M10.5 14h7" /></>);
export const Close = d("M5.5 5.5l9 9M14.5 5.5l-9 9");
export const Area = d("M3 6.5v-2a1 1 0 0 1 1-1h2M9 3.5h2M14 3.5h2a1 1 0 0 1 1 1v2M17 9.5v1M3 9.5v1M3 13.5v2a1 1 0 0 0 1 1h2M9 16.5h2M14 16.5h2a1 1 0 0 0 1-1v-2");
export const Check = d("M4.5 10.5l3.5 3.5 7.5-8");
export const Download = d("M10 3v9.5M6.5 9L10 12.5 13.5 9M4 16.5h12");
export const Keys = make(() => <><rect x="2.5" y="5" width="15" height="10" rx="1.5" /><path d="M5.5 8h1M9.5 8h1M13.5 8h1M7 12h6" /></>);
export const Tools = make(() => <><rect x="2.5" y="7" width="15" height="9.5" rx="1" /><path d="M7 7V4.5h6V7M2.5 11h15M8.5 11v1.5h3V11" /></>);
export const Info = make(() => <><circle cx="10" cy="10" r="7.5" /><path d="M10 9v4.5M10 6.6v.1" /></>);
export const Pen = d("M4 16l.8-3.4L13 4.4a1.4 1.4 0 0 1 2 0l.6.6a1.4 1.4 0 0 1 0 2L7.4 15.2zM11.6 5.8l2.6 2.6");
export const Notes = make(() => <><rect x="4" y="3" width="12" height="14" rx="1.5" /><path d="M7 7h6M7 10h6M7 13h4" /></>);
export const Zoom = make(() => <><circle cx="8.8" cy="8.8" r="5.3" /><path d="M12.8 12.8L17 17M6.8 8.8h4M8.8 6.8v4" /></>);
export const Scissors = make(() => <><circle cx="5.5" cy="6" r="2.5" /><circle cx="5.5" cy="14" r="2.5" /><path d="M7.6 7.4L17 14M7.6 12.6L17 6" /></>);
export const Film = make(() => <><rect x="3" y="4" width="14" height="12" rx="1.5" /><path d="M7 4v12M13 4v12M3 8h4M3 12h4M13 8h4M13 12h4" /></>);
export const Refresh = d("M16 8.5A6.3 6.3 0 0 0 4.7 6.7M4 4v3.2h3.2M4 11.5a6.3 6.3 0 0 0 11.3 1.8M16 16v-3.2h-3.2");
export const Undo = d("M7 4.5L3.5 8 7 11.5M3.8 8h8a4.2 4.2 0 0 1 0 8.4H8");
export const Sun = make(() => <><circle cx="10" cy="10" r="3.3" /><path d="M10 2v1.6M10 16.4V18M2 10h1.6M16.4 10H18M4.3 4.3l1.2 1.2M14.5 14.5l1.2 1.2M15.7 4.3l-1.2 1.2M5.5 14.5l-1.2 1.2" /></>);
export const Moon = d("M16.5 11.8A7 7 0 0 1 8.2 3.5a7 7 0 1 0 8.3 8.3z");
export const Person = make(() => <><circle cx="10" cy="7" r="3" /><path d="M4.5 16.5a5.5 5.5 0 0 1 11 0" /></>);
export const Clock = make(() => <><circle cx="10" cy="11" r="6" /><path d="M10 8v3l2 1.5M8 2.5h4" /></>);
export const Chip = make(() => <><rect x="5" y="5" width="10" height="10" rx="1.5" /><path d="M8 5V2.8M12 5V2.8M8 17.2V15M12 17.2V15M5 8H2.8M5 12H2.8M17.2 8H15M17.2 12H15" /></>);
export const Eye = make(() => <><path d="M2.5 10s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5z" /><path d="M4 16L16 4" /></>);
export const Dial = make(() => <><path d="M4 14a7 7 0 1 1 12 0" /><path d="M10 11l3-3.5" /></>);
export const Arrow = d("M4 10h12M11 5l5 5-5 5");
export const Chevron = d("M6 8l4 4 4-4");
export const Copy = make(() => <><rect x="7" y="7" width="9.5" height="9.5" rx="1.5" /><path d="M13 7V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v6.5A1.5 1.5 0 0 0 5 13h2" /></>);
export const Menu = d("M3 6.5h14M3 13.5h14");
export const GitHub = make(() => <g transform="translate(0.4 0.4) scale(0.8)" stroke-width="2"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" /></g>);
