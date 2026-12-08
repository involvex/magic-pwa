# ROADMAP

## Now

## Later

- [ ] Post SHARE.md publicly (manual; draft is ready — do not auto-post)
- [ ] Re-try Microsoft Store MSIX download for the hosted demo when PWABuilder’s Windows packaging image fetch recovers (service failed for demo + webboard.app during 2026-12-09 review)

## Done

- [x] Store packaging review: PWABuilder report card on hosted demo (`canPackage`), inline SW register for reliable detection, docs for Microsoft Store flow (Edge Add-ons no longer first-class in PWABuilder)
- [x] Dedicated hosted demo app on GitHub Pages (`examples/demo` → `https://involvex.github.io/magic-pwa/demo/`) with real screenshots and production sitemap/robots/privacy paths
- [x] Shell completions: `magic-pwa completions <powershell|bash|zsh|fish>` (stdout scripts)
- [x] Create-time interactive target multi-select (TTY mirror of `--no-*` flags)
- [x] Polish/DX: deepen `magic-pwa doctor` (Java/JDK, mobile Expo bin, CLI version drift), Chrome + Electron packaging icons/entitlements, docs/skill/`Plan.md` sync
- [x] CLI v0.1: `create` / `build` / `doctor` (web, electron-vite, chrome, expo-android)
- [x] Bun lint / fmt / check scripts + `verify`
- [x] GitHub repo `involvex/magic-pwa` + tag `v0.1.0`
- [x] Publish-Prep + Dry-Run for `@involvex/magic-pwa-core` and `@involvex/magic-pwa`
- [x] CI workflow (`bun run verify`)
- [x] Local smoke: create → build:web → build:electron (Bun `.exe` bins; no `adb install`)
- [x] Agent skill `skills/magic-pwa` for `npx skills add`
- [x] npm publish `@involvex/magic-pwa-core` + `@involvex/magic-pwa` @0.1.0 + GitHub Release
- [x] Security harden (CI permissions, ReDoS-safe `toKebabCase`, Zod 4.6.7) + publish `0.1.1`
- [x] E2E Android APK artifact + printed `adb install` only (no static-server native dep; Windows-safe)
- [x] Publish `0.1.2` (Expo SDK 58, toolchain bumps, author/description, workspaces, Expo CI=1)
- [x] Changesets / release automation (fixed core+cli, Release workflow, bun publish)
- [x] `create` auto `git init` (`--no-git`) + optional GitHub Actions CI/Release scaffolds
- [x] Extra templates (Vue / Svelte) — `--template vue|svelte` with frameworks/ + variants/
- [x] Expo Android URL mode: localhost rewrite, Vite LAN host, safe-area-context
- [x] Bun Electron install: `trustedDependencies` + postinstall; doctor checks binary
- [x] Optional loopback static server for bundle-mode SPA routing (`android.staticServer`, macOS/Linux hosts)
- [x] Share draft ready for bunx / skills add (SHARE.md — do not auto-post)
- [x] Document / verify repo `NPM_TOKEN` for Release (`~/.npmrc` in workflow; both packages @0.3.0 on npm)
- [x] Backfill git tags + GitHub Releases for `v0.2.0` / `v0.3.0` (+ `@involvex/*@…` package tags)
- [x] Vue/Svelte blank variants (`--template vue-blank` / `svelte-blank`)
- [x] GitHub Pages docs site (`docs/` + Pages workflow → involvex.github.io/magic-pwa)
- [x] Harden Release publish against npm 409 staged races (queue concurrency + skip published versions)
- [x] Installable web icons (`pwa-192.png` / `pwa-512.png` maskable) + binary-safe scaffold copy
