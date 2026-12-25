<div align="center">

<a href="https://rekkoscreen.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/logo/rekko-logo-symbol-horizontal-for-dark-bg.svg">
    <img src="public/logo/rekko-logo-symbol-horizontal-for-light-bg.svg" alt="Rekko" height="72">
  </picture>
</a>

# Rekko website

**The source of [rekkoscreen.com](https://rekkoscreen.com), home of the free, open source screen recorder for Windows, Linux and macOS.**

[![Build and preview](https://github.com/Rekko-Screen/website/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/Rekko-Screen/website/actions/workflows/deploy.yml)
[![CodeQL](https://github.com/Rekko-Screen/website/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/Rekko-Screen/website/actions/workflows/codeql.yml)
[![Live site](https://github.com/Rekko-Screen/website/actions/workflows/live.yml/badge.svg?branch=main)](https://github.com/Rekko-Screen/website/actions/workflows/live.yml)
[![License: AGPL-3.0](https://img.shields.io/github/license/Rekko-Screen/website?color=blue)](LICENSE)

[Website](https://rekkoscreen.com) · [Download Rekko](https://rekkoscreen.com/download) · [The Rekko app](https://github.com/Rekko-Screen/rekko) · [Contributing](CONTRIBUTING.md)

<img src="docs/screenshot.jpg" alt="The home page of rekkoscreen.com, with a large red record button in 3D" width="860">

</div>

## About

This repository holds the website only. For the app itself, its releases and its bug reports, go to
[Rekko-Screen/rekko](https://github.com/Rekko-Screen/rekko).

- **A 3D scene that follows the visitor** from page to page, built with Three.js. Without WebGL, the
  site falls back to a flat version.
- **Tutorials in a simulated Rekko**, to learn the app before installing it.
- **The right download for each computer**, read from the latest GitHub release.
- **English and French**, light and dark.
- **Static pages**, one real HTML file per address.

## Quick start

You need [Node.js](https://nodejs.org) 22.12 or later.

```bash
git clone https://github.com/Rekko-Screen/website.git
cd website
npm install
npm run dev
```

The site opens on http://localhost:5173 and updates as you edit.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the site locally |
| `npm run build` | Builds rekkoscreen.com into `dist/` |
| `npm run build:preview` | Builds preview.rekkoscreen.com into `dist-preview/` |
| `npm run check` | Checks the types |
| `npm run check:dist` | Checks the built pages: titles, languages, links to files, sitemap, size |
| `npm run test:server` | Tests the deployment service |
| `npm run test:e2e` | Opens the built site in a browser: pages, links, downloads, accessibility |
| `npm run sync` | Saves the latest Rekko release and changelog from GitHub |

Before the first `npm run test:e2e`, run `npx playwright install chromium` and `npm run build`.

## Project layout

| Folder | Contents |
| --- | --- |
| `src/pages/` | One file per page |
| `src/components/` | Header, footer, download button and shared pieces |
| `src/stage/` | The 3D scene: model, materials, light and camera shots |
| `src/sim/` | The simulated Rekko app used by the tutorials |
| `src/demos/` | The interactive demos |
| `src/data/` | Tutorials, page titles, releases |
| `public/` | Logos, screenshots and film clips |
| `scripts/` | Page generation, release sync and build checks |
| `server/` | The deployment service, its admin page and the nginx settings |
| `tests/` | Browser tests |

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to change a text, a camera shot or a tutorial.

## Deployment

```mermaid
flowchart LR
  A[Pull request] --> B[Checks]
  B --> C[Merge to main]
  C --> D[Checks and build]
  D --> E[preview.rekkoscreen.com]
  E -->|Publish| F[rekkoscreen.com]
```

Every change on `main` goes to the preview first. A maintainer then publishes that same build to
the live site. The details are in [docs/deployment.md](docs/deployment.md).

## Quality checks

| Workflow | When | What it covers |
| --- | --- | --- |
| [Checks](.github/workflows/ci.yml) | Pull requests, and before each build | Types, build output, browser tests, accessibility, deployment service, nginx, workflows and scripts |
| [Build and preview](.github/workflows/deploy.yml) | Each change on `main` | Runs the checks, builds the site and hands it to the preview |
| [CodeQL](.github/workflows/codeql.yml) | Pull requests, `main`, weekly | Security problems in the code and the workflows |
| [Dependency review](.github/workflows/dependency-review.yml) | Pull requests | Vulnerable or incompatible packages |
| [Links](.github/workflows/links.yml) | Weekly, and when documents change | Broken links in the documents and the site |
| [Live site](.github/workflows/live.yml) | Every six hours, and when the check changes | rekkoscreen.com, its certificate and every download |

## Contributing

Fixes, translations and ideas are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md). To report a security problem, follow
[SECURITY.md](SECURITY.md) instead of opening an issue.

## License

The website is released under the [GNU AGPL-3.0](LICENSE), like Rekko.

Inter, Archivo and Martian Mono are under the SIL Open Font License 1.1. Three.js and SolidJS are
under the MIT license.
