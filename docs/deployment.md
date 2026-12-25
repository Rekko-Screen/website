# Deployment

## From a change to the live site

1. A change reaches `main`. GitHub Actions runs the checks, then builds both sites from the same
   commit ([deploy.yml](../.github/workflows/deploy.yml)).
2. The result is attached to this repository's `site-build` release. The server looks at it every
   minute and installs it on https://staging.rekkoscreen.com. GitHub holds no key or password for
   the server.
3. On https://staging.rekkoscreen.com/admin, **Publish** puts that build on
   https://rekkoscreen.com. A switch can publish new builds automatically.

The server checks each build before using it: its checksum, its pages and the files they need. If
the live site does not answer after a publication, the server goes back to the build before.

## Going back to an older version

Only the preview and live builds stay on the server. To go back further:

1. Open **Actions → Build and preview → Run workflow**.
2. Enter the older commit and run it.
3. Look at the preview, then publish.

## Rekko releases

The server reads the list of Rekko releases every 10 minutes and serves it at
`/data/releases.json`. A new version of the app shows up on the site without publishing anything
here. If the server has no list, the site asks GitHub, then falls back to the data saved at build
time.

## Settings

`.env.production` is for the live site and `.env.preview` for the preview.

| Variable | Role |
| --- | --- |
| `VITE_SITE_URL` | Address of the site, for canonical links and the sitemap |
| `VITE_REPO` | GitHub repository of the app |
| `VITE_CHANNEL` | `stable`, or `beta` to offer the latest beta when there is one |

With `beta`, a banner says so and search engines are kept away.

## The server

`server/` holds a small Node.js service without dependencies, the admin page and the nginx
settings. Changes in this folder do not install themselves: copy it to the server and run
`install.sh` as root.

The first time, create `/etc/rekko-site.env` before running it:

```bash
node -e 'const c=require("crypto"),s=c.randomBytes(16);console.log("ADMIN_PASSWORD_HASH="+s.toString("hex")+":"+c.scryptSync(process.argv[1],s,64).toString("hex"));console.log("SESSION_SECRET="+c.randomBytes(32).toString("hex"))' 'your password'
```
