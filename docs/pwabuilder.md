# PWABuilder (Microsoft Store packaging)

Scaffolded Magic-PWA apps ship a store-ready **Web App Manifest**, **maskable icons**,
**wide/narrow screenshots**, a **service worker** with an **offline fallback** page, and a
static **privacy policy** at `privacy.html` in the production build.

Magic-PWA ships a dedicated hosted demo at
`https://involvex.github.io/magic-pwa/demo/`. Use it as a concrete reference for the
production URLs, manifest paths, and screenshot assets PWABuilder expects.

## Hosted demo review (2026-12-09)

Reviewed against [PWABuilder Report Card](https://www.pwabuilder.com/reportcard?site=https://involvex.github.io/magic-pwa/demo/)
and `POST https://pwabuilder.com/api/analyses/enqueue`:

| Check                    | Result                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------- |
| Required capabilities    | All **Passed** (`canPackage: true`)                                                 |
| Recommended capabilities | All **Passed** when the service worker is detected                                  |
| Manifest                 | Ready for packaging (`name`, icons `any`/`maskable`, screenshots, shortcuts, HTTPS) |
| Service worker           | Present at `/magic-pwa/demo/sw.js` with offline support                             |
| Privacy URL              | `https://involvex.github.io/magic-pwa/demo/privacy.html`                            |
| Package for stores UI    | Opens **Microsoft Store**, Google Play, and iOS flows                               |

Notes from the review:

- **Service worker detection** — PWABuilder’s HTML scraper only matches
  `navigator.serviceWorker.register(...)` **inline** in the page. An external
  `registerSW.js` requires Puppeteer, which is flaky. Scaffolds now set
  `injectRegister: "inline"` on `VitePWA` so the register call is in `index.html`.
- **Windows MSIX download** — the wizard accepts Package ID / Publisher ID /
  Publisher display name (Partner Center placeholders). As of this review,
  `https://pwabuilder-windows-docker.azurewebsites.net/msix/generatezip` failed to
  download base icons for both our demo and the public webboard.app sample
  (“Couldn't find a suitable base image…”). That is a packaging-service fetch
  failure, not a Magic-PWA manifest defect. Retry from the Report Card when the
  service recovers; local gate remains `bun scripts/pwabuilder-smoke.ts`.
- **Edge Add-ons** — current PWABuilder no longer offers a first-class Edge
  Add-ons package button. Ship the PWA via **Microsoft Store** (Windows / MSIX),
  or package a Chromium extension separately if you need the Edge Add-ons store.
  Magic-PWA’s Chrome MV3 target under `apps/browser` is a different path.

Optional / Feature report-card items (related apps, IARC, `dir`, sync, push, etc.)
are enhancements only and do not block packaging.

## Before you package

1. Deploy `dist/web/` to HTTPS (PWABuilder needs a public URL for production packages).
2. Replace the default screenshots in `packages/ui/public/` with real UI captures
   (same filenames: `screenshot-wide.png`, `screenshot-narrow.png`).
3. Update `packages/ui/public/privacy.html` if your app sends data to servers,
   analytics, or accounts.
4. Set your production origin in `packages/ui/public/sitemap.xml` and `robots.txt`.

For a working in-repo example, see `examples/demo/`, which publishes to
`https://involvex.github.io/magic-pwa/demo/`.

Build the web target from the app root:

```bash
bun run build
```

Artifacts land in `dist/web/` (`index.html`, `manifest.webmanifest`, `sw.js`,
`privacy.html`, icons). Confirm `index.html` contains an inline
`navigator.serviceWorker.register(...)` call (from `injectRegister: "inline"`).

## Generate packages on pwabuilder.com

1. Open [PWABuilder](https://www.pwabuilder.com/) and enter your deployed app URL
   (must serve the manifest and service worker).
2. Wait for the **Report Card**. Required manifest fields (`name`, `short_name`,
   `start_url`, `icons` with separate `any` / `maskable` PNGs, and related assets)
   should pass when using the default scaffold unchanged.
3. Click **Package For Stores** → **Microsoft Store** → fill Package ID,
   Publisher ID (`CN=…`), and Publisher display name from Partner Center →
   **Download Package**.

Point PWABuilder at your **privacy policy URL** (for example
`https://your-domain.example/privacy.html`) when the wizard asks. The hosted demo
uses `https://involvex.github.io/magic-pwa/demo/privacy.html`.

## Microsoft Partner Center (typical fields)

Keep display strings aligned with `manifest.webmanifest`:

| Partner Center / store field | Manifest / app source                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------------------- |
| Product name                 | `name`                                                                                              |
| Short name / search          | `short_name`                                                                                        |
| Description                  | `description` (and store listing copy)                                                              |
| Privacy policy URL           | `https://<host>/privacy.html`                                                                       |
| Category                     | `categories` (default includes `productivity`, `utilities`)                                         |
| Store logos                  | `pwa-512.png` / `pwa-512-maskable.png`                                                              |
| Screenshots                  | Replace `screenshot-wide.png` / `screenshot-narrow.png`; match manifest `screenshots`               |
| Package identity             | PWABuilder MSIX uses your published URL; reserve the app name in Partner Center before first upload |

## Local validation

From the **magic-pwa** monorepo (smoke-test scaffold + manifest rules):

```bash
bun scripts/pwabuilder-smoke.ts
```

This creates a temporary app, runs `bun run build`, and validates the built
manifest with `@pwabuilder/manifest-validation` (required + full checks).

Regenerate template icons after changing the mark:

```bash
bun scripts/gen-pwa-icons.ts
```
