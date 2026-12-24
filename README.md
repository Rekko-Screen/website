# Site de Rekko Screen Recorder

Le site de [Rekko](https://github.com/Rekko-Screen/rekko), en SolidJS, TypeScript et Vite, avec une scène 3D Three.js qui reste en place d'une page à l'autre.

## Démarrer

Il faut Node.js 20.19 ou plus récent (ou 22.12 et plus).

```bash
npm install
npm run dev
```

| Commande | Résultat |
| --- | --- |
| `npm run dev` | Le site en direct sur http://localhost:5173 |
| `npm run build` | `dist/`, pour rekkoscreen.com |
| `npm run build:staging` | `dist-staging/`, pour staging.rekkoscreen.com |
| `npm run preview` | Relit `dist/` en local |
| `npm run check` | Vérifie les types |
| `npm run sync` | Reprend la dernière version et le journal sur GitHub |

## Mettre en ligne

Les deux dossiers sont statiques. La construction écrit une vraie page HTML par adresse, en français et en anglais, plus `404.html`, `sitemap.xml` et `robots.txt`. Aucune règle de réécriture n'est nécessaire.

- **Netlify, Cloudflare Pages, Vercel** : commande `npm run build`, dossier `dist`. Pour le staging, `npm run build:staging` et `dist-staging`.
- **Nginx** :

```nginx
server {
  server_name rekkoscreen.com;
  root /var/www/rekko/dist;
  error_page 404 /404.html;
  location / { try_files $uri $uri/ =404; }
  location /assets/ { expires 1y; add_header Cache-Control "public, immutable"; }
}
```

## Réglages

`.env` règle le site public, `.env.staging` la préproduction.

| Variable | Rôle |
| --- | --- |
| `VITE_SITE_URL` | Adresse du site, pour les liens canoniques et le plan du site |
| `VITE_REPO` | Dépôt GitHub des versions |
| `VITE_CHANNEL` | `stable`, ou `beta` pour proposer la dernière bêta (et la stable s'il n'y en a pas) |

En `beta`, un bandeau le signale et les moteurs de recherche sont tenus à l'écart.

## Téléchargements

`src/data/release.ts` demande la dernière version à l'API de GitHub, lit le système, le processeur et le format dans le nom de chaque fichier, puis propose le bon. Si GitHub ne répond pas, le site utilise `src/data/release.json` et `src/data/changelog.json`. Lancez `npm run sync` avant une mise en ligne pour les rafraîchir.

## Où trouver quoi

| Dossier | Contenu |
| --- | --- |
| `src/stage/` | La scène 3D : `geometry.ts` (le modèle de la démo d'origine), `shots.ts` (les plans de caméra), `Stage.ts` (matières, lumière, défilement) |
| `src/sim/` | L'app Rekko simulée et le guide des tutoriels |
| `src/demos/` | Les démos des pages Fonctionnalités et Copie éditée |
| `src/pages/` | Une page par fichier |
| `src/data/` | Tutoriels, titres des pages, versions |
| `public/captures/` | Les captures 0.31.0, en clair et en sombre |
| `public/film/` | Le film et ses extraits |

**Changer un plan de caméra.** Chaque section porte `data-shot="nom"`. Les valeurs du plan sont dans `shots.ts` : position (`cx cy cz`), point visé (`lx ly lz`), décalage à l'écran (`sx sy`). Le deuxième objet sert aux écrans étroits.

**Changer un texte.** Les textes sont écrits par paire : `l("français", "English")`. Le français est servi sous `/fr`, l'anglais à la racine.

**Ajouter un tutoriel.** Ajoutez une entrée dans `src/data/tutorials.ts`. `aim` désigne l'élément à cliquer dans l'app simulée (attribut `data-g`), `done` dit quand passer à l'étape suivante.

## Licences

Inter, Archivo et Martian Mono sont sous licence SIL OFL 1.1. Les icônes de l'interface viennent de Rekko (AGPL-3.0). Three.js et SolidJS sont sous licence MIT.
# rekko
