import { Go, usePage, useSite } from "../lib/site.tsx";
export default function NotFound() {
  const { l } = useSite();
  usePage({ title: ["Page introuvable | Rekko", "Page not found | Rekko"], description: ["Cette page n'existe pas.", "This page doesn't exist."] });
  return (
    <section class="scene hero" data-shot="releases"><div class="scene-text">
      <h1>{l("Rien d'enregistré ici", "Nothing recorded here")}</h1>
      <p>{l("Cette page n'existe pas ou a changé d'adresse.", "This page doesn't exist or has moved.")}</p>
      <div class="actions"><Go href="/" class="btn red">{l("Retour à l'accueil", "Back to home")}</Go><Go href="/help" class="btn">{l("Aide", "Help")}</Go></div>
    </div></section>
  );
}
