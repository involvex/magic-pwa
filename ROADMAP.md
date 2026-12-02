# ROADMAP

## Now

- [ ] npm publish both packages + GitHub Release for `v0.1.0`

## Later

- [ ] E2E Android APK artifact + printed `adb install` only
- [ ] Changesets / release automation
- [ ] Extra templates (Vue / Svelte)
- [ ] Share: short post when the CLI is installable via `bunx`

## Done

- [x] CLI v0.1: `create` / `build` / `doctor` (web, electron-vite, chrome, expo-android)
- [x] Bun lint / fmt / check scripts + `verify`
- [x] GitHub repo `involvex/magic-pwa` + tag `v0.1.0`
- [x] Publish-Prep + Dry-Run for `@involvex/magic-pwa-core` and `@involvex/magic-pwa`
- [x] CI workflow (`bun run verify`)
- [x] Local smoke: create → build:web → build:electron (Bun `.exe` bins; no `adb install`)
