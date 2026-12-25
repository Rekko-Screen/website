import { For } from "solid-js";
import { useRelease } from "../data/release.ts";
import { asset, GITHUB, Go, SITE_CODE, theme, useSite } from "../lib/site.tsx";
import { NAV } from "./Header.tsx";

export default function Footer() {
  const { l } = useSite();
  const release = useRelease();
  return (
    <footer class="footer">
      <div class="wrap footer-in">
        <div>
          <img src={asset(`logo/rekko-wordmark-${theme() === "dark" ? "white" : "dark"}.svg`)} alt="Rekko" width="150" />
          <p>{l("Enregistrez votre écran. Partagez une vidéo prête.", "Record your screen. Share a video that's ready.")}</p>
        </div>
        <nav aria-label={l("Pages du site", "Site pages")}>
          <For each={NAV}>{([path, fr, en]) => <Go href={path}>{l(fr, en)}</Go>}</For>
          <Go href="/download">{l("Télécharger", "Download")}</Go>
        </nav>
        <nav aria-label="GitHub">
          <a href={GITHUB}>{l("Code source sur GitHub", "Source code on GitHub")}</a>
          <a href={`${GITHUB}/releases`}>{l("Toutes les versions", "All releases")}</a>
          <a href={`${GITHUB}/issues`}>{l("Signaler un problème", "Report a problem")}</a>
          <a href={`${GITHUB}/blob/master/CONTRIBUTING.md`}>{l("Contribuer", "Contribute")}</a>
          <a href={`${GITHUB}/blob/master/LICENSE`}>{l("Licence AGPL-3.0", "AGPL-3.0 licence")}</a>
          <a href={SITE_CODE}>{l("Code de ce site", "This website's code")}</a>
        </nav>
      </div>
      <p class="wrap footer-end">{l(`Version ${release().version}, pour Windows, Linux et macOS.`, `Version ${release().version}, for Windows, Linux and macOS.`)}</p>
    </footer>
  );
}
