# Contributing to the Rekko website

Thank you for helping. Text fixes, translations, bug reports and code are all welcome. By taking
part, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

A problem with the app itself belongs in
[Rekko-Screen/rekko](https://github.com/Rekko-Screen/rekko/issues). For a security problem, see
[SECURITY.md](SECURITY.md).

## Sending a change

1. For anything larger than a small fix, open an issue first so we can agree on the approach.
2. Fork the repository, create a branch, then run `npm install` and `npm run dev`.
3. Run the checks before you push:

   ```bash
   npm run check
   npm run build && npm run check:dist
   npm run test:e2e
   npm run test:server   # if you changed server/
   ```

4. Open a pull request that says what changes and why. Add a screenshot when the look changes.

After the merge, your change goes to the preview, then a maintainer publishes it.

## Common changes

**A text.** Texts are written in pairs, French first: `l("français", "English")`. Please change
both. English is served at the root and French under `/fr`. Page titles and descriptions are in
`src/data/pages.json`.

**A tutorial.** Add an entry to `src/data/tutorials.ts`. `aim` names the element to click in the
simulated app (its `data-g` attribute), and `done` says when to move to the next step.

**A camera shot.** Each section has a `data-shot="name"`. Its values are in `src/stage/shots.ts`:
position (`cx cy cz`), target (`lx ly lz`) and offset on screen (`sx sy`). The second object is for
narrow screens.

**A page.** Add the file in `src/pages/`, its route in `src/index.tsx`, and its title and
description in `src/data/pages.json`.

## What we look for

- Claims about Rekko match what the released app does.
- Screenshots and clips show the real app.
- Every page works with a keyboard, on a phone, in light and dark, and in both languages.
- New packages are rare and have a good reason.
