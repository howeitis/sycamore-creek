# Sycamore Creek Consulting

Source for [sycamorecreekconsulting.com](https://sycamorecreekconsulting.com), the website of a boutique talent advisory firm in Washington, D.C.

A React site that is prerendered to static HTML at build time, so every page ships complete markup for search engines and AI crawlers, then hydrates in the browser.

| | |
|---|---|
| Framework | React 19, Vite 7, React Router 7 |
| Rendering | Every route prerendered to static HTML; client hydrates |
| Hosting | Vercel (auto-deploys `main`; previews for pull requests) |
| Forms | Formspree |
| Analytics | Google Analytics 4 |
| CI | GitHub Actions: lint, format check, build |

## Getting started

Requires Node 22.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server (client-rendered only) |
| `npm run build` | Client bundle, SSR bundle, and prerender into `dist/` |
| `npm run build:client` | Client bundle only, no prerender |
| `npm run preview` | Serves `dist/` the way Vercel does: one directory per route, no SPA fallback |
| `npm run lint` | ESLint |
| `npm run format` | Prettier (`format:check` in CI) |
| `npm run og` | Regenerates article social cards in `public/og/` |

## Project layout

```
api/sonos/token.js      Serverless OAuth token proxy (see below)
public/                 Static assets, robots.txt, llms.txt, OAuth callback page
scripts/prerender.js    Writes static HTML per route, 404.html, sitemap.xml, feed.xml
scripts/og-cards.js     Renders article social cards with satori + sharp
src/routes.js           Route registry: the one place a page is declared
src/seo/seoData.js      SEO manifest: title, description, JSON-LD per route
src/data/               Single sources of truth: firm details, FAQs, articles, placements
src/pages/              One component per route; articles in pages/insights/
src/components/         Shared UI, including <Seo> and ArticleLayout
src/styles/             One stylesheet per component, plus layout.css
src/index.css           Design tokens, typography, buttons, motion
future-work/            Parked explorations; not part of the build
```

## How it fits together

**One registry, one manifest.** `src/routes.js` declares every page and `src/seo/seoData.js` describes it. The router, prerender, sitemap, RSS feed, and `<Seo>` component all read from these two files. The build fails if a route has no SEO entry or an SEO entry has no route.

**Content lives in data, not markup.** Firm name, email, and profile links are in `src/data/firm.js`; the footer, contact page, JSON-LD, and `llms.txt` all read from it. FAQs (`faqs.js`) and article metadata (`insights.js`) also generate their structured data.

**Prerendering.** `npm run build` runs three steps:

1. `vite build` produces the client bundle.
2. `vite build --ssr src/entry-server.jsx` produces a Node bundle with a `render(url)` function.
3. `scripts/prerender.js` renders each route into `dist/<route>/index.html`, plus `dist/404.html`, using the client `index.html` as the template.

The prerender checks its own output (one `<title>` per page, no double-escaped entities, hero image only on Home) and fails the build if a check fails. The client hydrates with `hydrateRoot`, so the server and client must produce identical markup; mismatches are logged to the console and to GA4.

## Common tasks

**Add a page**

1. Create the component in `src/pages/` and render `<Seo path="/your-path" />` at the top.
2. Register it in `src/routes.js`: either `{ path, eager: true }` with a matching entry in the `eager` map in `App.jsx`, or `{ path, load: () => import(...) }` to code-split it.
3. Add its title, description, and any JSON-LD to `src/seo/seoData.js`.

**Add an article**

Add an entry to `src/data/insights.js`, a loader in `src/routes.js`, and the body in `src/pages/insights/`. Run `npm run og` and commit the generated card. The index, schema, sitemap, feed, related notes, and Open Graph tags all follow from the entry.

**Change contact details**

Edit `src/data/firm.js`. Nothing else needs updating.

## SEO

- Content-complete static HTML for every route, readable by crawlers that don't run JavaScript.
- Per-route title, description, canonical URL, and Open Graph / Twitter tags, written at build time and kept in sync on client navigation.
- JSON-LD: `ProfessionalService` and `WebSite` on every page; `Person`, `Service`, `FAQPage`, `CollectionPage`, `BlogPosting`, and `BreadcrumbList` where they apply.
- `sitemap.xml` and `feed.xml` generated from the route registry; `robots.txt` and `llms.txt` in `public/`.
- Real 404s: unknown paths get a prerendered, `noindex` `404.html` with a 404 status.

## Deployment

Vercel builds with `npm run build` and serves `dist/`. `vercel.json` sets:

- **Routing.** No SPA catch-all; each route is a static file. `trailingSlash: false` gives every page one URL.
- **Security headers.** A strict Content-Security-Policy (self, Google Fonts, GA4, Formspree; no `'unsafe-inline'`, so there are no inline scripts or styles), HSTS, `X-Frame-Options: DENY`, COOP/CORP, `nosniff`, and a restrictive `Permissions-Policy`.
- **`/callback` and `/.well-known/`.** An OAuth callback page and Android App Links verification for a companion Sonos widget app.

### Sonos token proxy

`api/sonos/token.js` is a Vercel function that exchanges OAuth codes and refresh tokens with Sonos on behalf of the Android widget, so the client secret never ships in the app. It accepts only the `authorization_code` and `refresh_token` grants, fixes the redirect URI server-side, and never logs token bodies.

It needs two environment variables in Vercel:

| Variable | |
|---|---|
| `SONOS_CLIENT_ID` | Sonos integration client ID |
| `SONOS_CLIENT_SECRET` | Sonos integration client secret |

The static site itself needs no environment variables. `VITE_BASE_PATH` and `VITE_ROUTER_BASENAME` default to `/`.

## Design system

Tokens are CSS custom properties on `:root` in `src/index.css`.

| Token | Value | Use |
|---|---|---|
| `--color-teal` | `#2C4C48` | Brand color: buttons, accents, feature bands |
| `--color-pine` | `#0B2F24` | Dark ground: hero, headers |
| `--color-pine-deep` | `#071C16` | Footer |
| `--color-bg-base` | `#F4EFE6` | Page background (parchment) |
| `--color-surface` | `#FBF9F4` | Cards, forms, light sections |
| `--color-text-primary` | `#1C2620` | Body text |
| `--color-brass` | `#C6A15B` | Hairlines, rules, large figures |
| `--color-brass-deep` | `#7F6128` | Brass for small text on light grounds (≈5:1) |

Headings are set in Newsreader, body in Lato. Buttons come in three styles: `.btn-primary`, `.btn-inverse` (for dark grounds), and `.btn-ghost` (text link). Class names are global, so page-specific rules get page-specific names. All motion is skipped under `prefers-reduced-motion`.

## Further reading

- [`CHANGELOG.md`](CHANGELOG.md): what has shipped
- [`BACKLOG.md`](BACKLOG.md): what is planned
- [`future-work/`](future-work/): parked design explorations
