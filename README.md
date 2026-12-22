# Delta D0 by E22 Labs — Landing Page

Landing page for Delta D0, an open, non-commercial sim racing dashboard by E22 Labs.

Stack: [Astro 7](https://astro.build) · 100 % static · published on GitHub Pages from the `main` branch.

## Commands

| Command                  | Action                                                      |
| ------------------------ | ----------------------------------------------------------- |
| `npm install`            | Install dependencies                                        |
| `npm run dev`            | Dev server at `localhost:4321`                              |
| `astro dev --background` | Dev server in background mode (recommended for Claude Code) |
| `astro dev stop`         | Stop the background server                                  |
| `npm run build`          | Production build in `./dist/`                               |
| `npm run preview`        | Preview the build before deploying                          |
| `npx astro check`        | TypeScript type check                                       |
| `npm test`               | Unit tests                                                  |
| `npm run renders`        | Product images with any skin: see [`renders/`](renders/README.md) |

## Deployment

`npm run build` writes the static site to `./dist`. [`pages.yml`](.github/workflows/pages.yml) builds it and publishes it to GitHub Pages on every push to `main`, so **a merge to `main` publishes the site**. [`ci.yml`](.github/workflows/ci.yml) checks every pull request first.

- The custom domain comes from [`public/CNAME`](public/CNAME): `delta.e22labs.com`.
- On a free account, GitHub Pages only publishes from a public repository.
- The site makes no request to a server of its own: it has no API, no forms, no accounts and no cookies.

`PUBLIC_*` values are inlined by Astro at build time, so they must be **build** variables. `pages.yml` reads them from the repository's GitHub Actions variables.

### Feature flag: "Coming Soon" page

The site can display a **"Coming Soon…"** screen instead of the landing page, controlled by the `PUBLIC_COMING_SOON` environment variable. This is evaluated at build time, so **changing the flag requires a redeploy**.

| `PUBLIC_COMING_SOON`         | Result                                                                                                            |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `"true"`                     | All routes (`/`, `/privacidad`, and any URL) display "Coming Soon" with `noindex`. No other pages are accessible. |
| any other value or undefined | Standard site (landing, `/downloads`, `/board` and privacy).                                                                    |

To enable or disable it, change the GitHub Actions variable `PUBLIC_COMING_SOON` (Settings → Secrets and variables → Actions → Variables) and run `pages.yml` again.

To test locally: `PUBLIC_COMING_SOON=true npm run build && npm run preview`.

The logic resides in [`src/lib/flags.ts`](src/lib/flags.ts); the screen component is in [`src/components/ComingSoon.astro`](src/components/ComingSoon.astro).

### Search engines

[`public/robots.txt`](public/robots.txt) points to `/sitemap.xml`, which [`src/pages/sitemap.xml.ts`](src/pages/sitemap.xml.ts) writes at build time. Add a page there when you add one to the site.

## Content

All visible copy is located in [`src/content/landing.ts`](src/content/landing.ts). To change text, edit that file; there is no need to modify the components.

## Assets pending replacement

| File                                   | Description                                                    |
| -------------------------------------- | -------------------------------------------------------------- |
| `public/favicon.svg`                   | Provisional — replace with final logo                          |

The product pictures are renders: see [`renders/README.md`](renders/README.md).

## Privacy policy

The text is in `src/content/landing.ts > privacyPage`. It says that the site stores nothing: update it before adding a form, a cookie, analytics or a file from another host.
