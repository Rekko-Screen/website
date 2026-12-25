import "@fontsource-variable/inter/opsz.css";
import "@fontsource-variable/archivo";
import "@fontsource/martian-mono/400.css";
import "@fontsource/martian-mono/600.css";
import "./styles/site.css";
import "./styles/demos.css";
import "./styles/sim.css";
import { HashRouter, Route, Router, type RouteSectionProps } from "@solidjs/router";
import { lazy, type Component } from "solid-js";
import { render } from "solid-js/web";
import App from "./App.tsx";
import Home from "./pages/Home.tsx";
import { preferredLang } from "./lib/site.tsx";

const routes: [string, Component<RouteSectionProps>][] = [
  ["/", Home],
  ["/features", lazy(() => import("./pages/Features.tsx"))],
  ["/edited-copy", lazy(() => import("./pages/EditedCopy.tsx"))],
  ["/tutorials", lazy(() => import("./pages/Tutorials.tsx"))],
  ["/tutorials/:slug", lazy(() => import("./pages/Tutorial.tsx"))],
  ["/download", lazy(() => import("./pages/Download.tsx"))],
  ["/how-it-works", lazy(() => import("./pages/HowItWorks.tsx"))],
  ["/releases", lazy(() => import("./pages/Releases.tsx"))],
  ["/help", lazy(() => import("./pages/Help.tsx"))],
  ["*rest", lazy(() => import("./pages/NotFound.tsx"))],
];

// Une page ouverte avant une mise en ligne demande des fichiers qui n'existent plus : on la recharge, une fois par minute au plus.
addEventListener("vite:preloadError", (e) => {
  try {
    const last = Number(sessionStorage.getItem("rekko-reload") ?? 0);
    if (Date.now() - last < 60_000) return;
    sessionStorage.setItem("rekko-reload", String(Date.now()));
  } catch {
    return;
  }
  e.preventDefault();
  location.reload();
});
const pages = () => routes.map(([path, component]) => <Route path={path} component={component} />);

const hash = !!import.meta.env.VITE_HASH;
// Un visiteur francophone qui arrive sur la racine est envoyé vers /fr.
if (preferredLang() === "fr") {
  if (hash && /^#?\/?$/.test(location.hash)) location.replace("#/fr");
  else if (!hash && location.pathname === "/") history.replaceState(null, "", "/fr" + location.search + location.hash);
}
const Shell = hash ? HashRouter : Router;

render(
  () => (
    <Shell root={App}>
      <Route path="/fr">{pages()}</Route>
      <Route path="/">{pages()}</Route>
    </Shell>
  ),
  document.getElementById("root")!,
);
