# PWABuilder (Microsoft Store & Edge Add-ons)

Scaffolded Magic-PWA apps ship a store-ready **Web App Manifest**, **maskable icons**, **wide/narrow screenshots**, a **service worker** with an **offline fallback** page, and a static **privacy policy** at `privacy.html` in the production build.

Magic-PWA now ships a dedicated hosted demo at
`https://involvex.github.io/magic-pwa/demo/`. Use it as a concrete reference for
the production URLs, manifest paths, and screenshot assets PWABuilder expects.

## Before you package

1. Deploy `dist/web/` to HTTPS (or test locally; PWABuilder needs a public URL for production packages).
2. Replace the default screenshots in `packages/ui/public/` with real UI captures (same filenames: `screenshot-wide.png`, `screenshot-narrow.png`).
3. Update `packages/ui/public/privacy.html` if your app sends data to servers, analytics, or accounts.
4. Set your production origin in `packages/ui/public/sitemap.xml` and `robots.txt`.

For a working in-repo example, see `examples/demo/`, which publishes to
`https://involvex.github.io/magic-pwa/demo/`.

Build the web target from the app root:

```bash
bun run build
```

Artifacts land in `dist/web/` (`index.html`, `manifest.webmanifest`, `sw.js`, `privacy.html`, icons).

## Generate packages on pwabuilder.com

1. Open [PWABuilder](https://www.pwabuilder.com/) and enter your deployed app URL (must serve the manifest and service worker).
2. Wait for the **Report Card**. Required manifest fields (`name`, `short_name`, `start_url`, `icons` with separate `any` / `maskable` PNGs, and related assets) should pass when using the default scaffold unchanged.
3. Under **Package for stores**:
   - **Windows / Microsoft Store** — download the generated **`.msix`** (or follow the guided flow). You will upload this in Partner Center.
   - **Edge Add-ons** — use the **Edge** package option for the Chromium extension-style submission flow on the [Partner Center](https://partner.microsoft.com/dashboard) Edge program.

Point PWABuilder at your **privacy policy URL** (for example
`https://your-domain.example/privacy.html`) when the wizard asks. The hosted demo uses
`https://involvex.github.io/magic-pwa/demo/privacy.html`.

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

Edge Add-ons submissions also require the privacy URL, icons, and description consistent with the manifest.

## Local validation

From the **magic-pwa** monorepo (smoke-test scaffold + manifest rules):

```bash
bun scripts/pwabuilder-smoke.ts
```

This creates a temporary app, runs `bun run build`, and validates the built manifest with `@pwabuilder/manifest-validation` (required + full checks).

Regenerate template icons after changing the mark:

```bash
bun scripts/gen-pwa-icons.ts
```
