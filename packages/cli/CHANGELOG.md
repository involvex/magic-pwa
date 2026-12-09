# @involvex/magic-pwa

## 0.9.3

### Patch Changes

- 62771fe: Inline `navigator.serviceWorker.register` via VitePWA `injectRegister: "inline"` so PWABuilder’s HTML scraper detects the service worker without Puppeteer.
- @involvex/magic-pwa-core@0.9.3

## 0.9.2

### Patch Changes

- 49dae6a: Scaffold PWABuilder-ready manifests: separate maskable icons, screenshots, offline fallback, privacy policy page, and docs for Microsoft Store / Edge packaging.
- @involvex/magic-pwa-core@0.9.2

## 0.9.1

### Patch Changes

- 47ca597: Polish scaffolds: meta/OG tags, PWA description, README quick start, LICENSE/CONTRIBUTING/.editorconfig, robots/sitemap stubs
- @involvex/magic-pwa-core@0.9.1

## 0.9.0

### Minor Changes

- 4202e09: Add `magic-pwa completions` for PowerShell, bash, zsh, and fish tab completion

### Patch Changes

- @involvex/magic-pwa-core@0.9.0

## 0.8.1

### Patch Changes

- 752d836: Prompt for build targets at `create` time on TTY (multi-select); `--no-*` flags still win and non-TTY keeps all targets on.
- Updated dependencies [752d836]
  - @involvex/magic-pwa-core@0.8.1

## 0.8.0

### Minor Changes

- a01382e: Fix Android release white screen by inlining the web-dist entry for file:// loads, add Magic-PWA mark/icons, create-time light/dark theme prompt, and demo sample pages.

### Patch Changes

- f36b5a8: Scaffold Chrome MV3 icons and Electron build resources (icon.png + mac entitlements) so packaged targets ship with the Magic-PWA mark.
- Updated dependencies [a01382e]
  - @involvex/magic-pwa-core@0.8.0

## 0.7.1

### Patch Changes

- dfb5b73: Scaffold Android apps with `expo-system-ui` (for `userInterfaceStyle`) and move cleartext HTTP to `expo-build-properties` so Expo config schema validation passes.
- @involvex/magic-pwa-core@0.7.1

## 0.7.0

### Minor Changes

- 338f3cf: Prompt for package manager (`--pm bun|npm|pnpm|yarn`, default bun) and optional auto-install (`--install` / `--no-install`) on `create`; adapt scaffold scripts, README, and GitHub workflows to the chosen PM.

### Patch Changes

- @involvex/magic-pwa-core@0.7.0

## 0.6.0

### Minor Changes

- aab568e: Add Android release builds that embed the web dist (`build:android:release` / `magic-pwa build android --release`) and auto-detect a LAN host for URL-mode `dev:android`.

### Patch Changes

- Updated dependencies [aab568e]
  - @involvex/magic-pwa-core@0.6.0

## 0.5.1

### Patch Changes

- 3a9df38: Pin scaffolded `@involvex/magic-pwa` to the creating CLI version, align Expo TypeScript to `~6.0.3`, and add `apps/mobile` `verify` (`expo install --fix` + `expo-doctor`).
- @involvex/magic-pwa-core@0.5.1

## 0.5.0

### Minor Changes

- be53cc3: Scaffold generated repos as a Bun workspace (`apps/web|desktop|browser|mobile` + `packages/ui`) and optionally add bun lint/fmt/check + `bunfig.toml` via `--tooling`.

### Patch Changes

- @involvex/magic-pwa-core@0.5.0

## 0.4.1

### Patch Changes

- aba98d0: Add 192/512 maskable PNGs to the web app manifest (React, Vue, Svelte) and copy binary template assets without UTF-8 corruption.
- @involvex/magic-pwa-core@0.4.1

## 0.4.0

### Minor Changes

- 0369efa: Add `--template vue-blank` and `--template svelte-blank` minimal shells (same blank defaults as React `blank`).

### Patch Changes

- Updated dependencies [0369efa]
  - @involvex/magic-pwa-core@0.4.0

## 0.3.0

### Minor Changes

- 0e52083: Add optional `android.staticServer` for bundle-mode loopback SPA serving (macOS/Linux hosts). Default remains `file:///android_asset/web-dist` so Windows host builds stay safe.

### Patch Changes

- Updated dependencies [0e52083]
  - @involvex/magic-pwa-core@0.3.0

## 0.2.0

### Minor Changes

- 604bc09: Add `--template vue` and `--template svelte` scaffolds (Vite 8 + electron-vite), with React `basic`/`blank` unchanged. Template files split into `frameworks/` + `variants/{framework}/`.

### Patch Changes

- 360e6dc: Fix Expo Android URL mode (localhost rewrite, Vite LAN, safe-area-context) and Bun Electron installs (`trustedDependencies` + postinstall; doctor checks binary).
- Updated dependencies [360e6dc]
- Updated dependencies [604bc09]
  - @involvex/magic-pwa-core@0.2.0

## 0.1.3

### Patch Changes

- 18f5e82: `create` runs `git init` by default (`--no-git` to skip) and offers optional GitHub Actions CI / Release workflow scaffolds (`--ci` / `--release`, or prompts).
- Updated dependencies [18f5e82]
  - @involvex/magic-pwa-core@0.1.3
