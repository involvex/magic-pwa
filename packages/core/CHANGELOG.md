# @involvex/magic-pwa-core

## 0.9.3

No changes in this release.

## 0.9.2

No changes in this release.

## 0.9.1

No changes in this release.

## 0.9.0

No changes in this release.

## 0.8.1

### Patch Changes

- 752d836: Prompt for build targets at `create` time on TTY (multi-select); `--no-*` flags still win and non-TTY keeps all targets on.

## 0.8.0

### Minor Changes

- a01382e: Fix Android release white screen by inlining the web-dist entry for file:// loads, add Magic-PWA mark/icons, create-time light/dark theme prompt, and demo sample pages.

## 0.7.1

No changes in this release.

## 0.7.0

No changes in this release.

## 0.6.0

### Minor Changes

- aab568e: Add Android release builds that embed the web dist (`build:android:release` / `magic-pwa build android --release`) and auto-detect a LAN host for URL-mode `dev:android`.

## 0.5.1

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.1

No changes in this release.

## 0.4.0

### Minor Changes

- 0369efa: Add `--template vue-blank` and `--template svelte-blank` minimal shells (same blank defaults as React `blank`).

## 0.3.0

### Minor Changes

- 0e52083: Add optional `android.staticServer` for bundle-mode loopback SPA serving (macOS/Linux hosts). Default remains `file:///android_asset/web-dist` so Windows host builds stay safe.

## 0.2.0

### Minor Changes

- 604bc09: Add `--template vue` and `--template svelte` scaffolds (Vite 8 + electron-vite), with React `basic`/`blank` unchanged. Template files split into `frameworks/` + `variants/{framework}/`.

### Patch Changes

- 360e6dc: Fix Expo Android URL mode (localhost rewrite, Vite LAN, safe-area-context) and Bun Electron installs (`trustedDependencies` + postinstall; doctor checks binary).

## 0.1.3

### Patch Changes

- 18f5e82: `create` runs `git init` by default (`--no-git` to skip) and offers optional GitHub Actions CI / Release workflow scaffolds (`--ci` / `--release`, or prompts).
