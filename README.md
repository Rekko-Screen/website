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
| `npm run build:preview` | `dist-preview/`, pour preview.rekkoscreen.com |
| `npm run test:server` | Teste la mise en ligne |
| `npm run preview` | Relit `dist/` en local |
| `npm run check` | Vérifie les types |
| `npm run sync` | Reprend la dernière version et le journal sur GitHub |

## Mise en ligne

1. Une modification arrive sur `main`. GitHub Actions vérifie les types, lance les tests et construit les deux sites (`.github/workflows/deploy.yml`).
2. Le résultat est déposé dans la version `site-build` de ce dépôt. Le serveur la lit chaque minute et l'installe sur https://preview.rekkoscreen.com. Il n'y a ni clé ni mot de passe dans GitHub.
3. Sur https://preview.rekkoscreen.com/admin, **Publish** met exactement cette construction en ligne sur https://rekkoscreen.com. Une option publie automatiquement.

Si le site ne répond pas après une publication, le serveur remet tout de suite la construction d'avant. Pour revenir plus loin en arrière : onglet Actions, Build and preview, **Run workflow** avec un ancien commit, puis Publish.

Le serveur garde aussi une copie de la liste des versions de Rekko, relue toutes les 10 minutes (`/data/releases.json`). Une nouvelle version de l'app apparaît donc sur le site sans rien publier ici.

### Le serveur

`server/` contient le service (Node.js, sans dépendance), la page d'administration et les réglages de nginx. Pour l'installer ou le mettre à jour, copiez le dossier sur le serveur et lancez `install.sh` en root. La première fois, créez d'abord `/etc/rekko-site.env` :

```bash
node -e 'const c=require("crypto"),s=c.randomBytes(16);console.log("ADMIN_PASSWORD_HASH="+s.toString("hex")+":"+c.scryptSync(process.argv[1],s,64).toString("hex"));console.log("SESSION_SECRET="+c.randomBytes(32).toString("hex"))' 'le mot de passe'
```

Une modification de `server/` ne s'installe pas toute seule : relancez `install.sh`.

## Réglages

`.env.production` règle le site public, `.env.preview` l'aperçu.

| Variable | Rôle |
| --- | --- |
| `VITE_SITE_URL` | Adresse du site, pour les liens canoniques et le plan du site |
| `VITE_REPO` | Dépôt GitHub des versions |
| `VITE_CHANNEL` | `stable`, ou `beta` pour proposer la dernière bêta (et la stable s'il n'y en a pas) |

Sur l'aperçu (`beta`), un bandeau le signale et les moteurs de recherche sont tenus à l'écart.

## Téléchargements

`src/data/release.ts` demande la dernière version à notre serveur (ou à l'API de GitHub s'il n'a pas la liste), lit le système, le processeur et le format dans le nom de chaque fichier, puis propose le bon. Si rien ne répond, le site utilise `src/data/release.json` et `src/data/changelog.json`. GitHub Actions les rafraîchit à chaque construction.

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

Le code du site est sous licence AGPL-3.0. Inter, Archivo et Martian Mono sont sous licence SIL OFL 1.1. Les icônes de l'interface viennent de Rekko (AGPL-3.0). Three.js et SolidJS sont sous licence MIT.
# rekko
