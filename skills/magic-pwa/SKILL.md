---
name: magic-pwa
description: >-
  Scaffold and build multi-target PWAs with @involvex/magic-pwa (web PWA,
  electron-vite Electron, Chrome MV3 side panel, Expo Android WebView). Use when
  creating or building a magic-pwa app, editing magic-pwa.config.ts, running
  magic-pwa create/build/doctor, or when the user mentions Magic-PWA, multi-target
  PWA, electron-vite scaffold, or Expo WebView wrapper.
metadata:
  author: involvex
  version: "0.8.0"
---

# Magic-PWA

Bun CLI + config that scaffolds a Bun workspace: shared UI in `packages/ui` and
shells in `apps/web`, `apps/desktop`, `apps/browser`, and `apps/mobile`.

Package: `@involvex/magic-pwa` (re-exports `defineConfig` from `@involvex/magic-pwa-core`).

Install this skill:

```bash
npx skills add https://github.com/involvex/magic-pwa.git
# or: npx skills add involvex/magic-pwa --skill magic-pwa
```

## Prefer Bun

- Run the CLI with Bun: `bunx @involvex/magic-pwa …` or local `bun run magic-pwa -- …`
- Spawn **Node** for electron-vite / electron-builder / Expo (the CLI already does this)
- Never auto-run `adb install`, `adb shell monkey`, or `am start` on the user's device — print the install command only

## Create a project

```bash
bunx @involvex/magic-pwa create <name> --template basic|blank|vue|vue-blank|svelte|svelte-blank --app-id com.example.app \
  --author "Name <email@domain>" --description "Short app summary" --theme dark|light
# disable targets: --no-web --no-electron --no-chrome --no-android
# (TTY create also offers a target multi-select when no --no-* flags are passed)
# git / Actions: --no-git  |  --ci / --no-ci  |  --release / --no-release
# package manager: --pm bun|npm|pnpm|yarn (default bun; prompts in TTY)
# install: --install / --no-install (TTY default yes; non-TTY default no)
# tooling: --tooling / --no-tooling  (bun lint, fmt, check + bunfig.toml; default on; Bun only)
cd <kebab-name>
bun install   # or npm/pnpm/yarn — workspaces: apps/* + packages/*; CLI dep is ^ the creating version
bun run doctor
bun run verify:android  # when android enabled: expo install --fix + expo-doctor
bun run dev          # apps/desktop when electron enabled; else apps/web
```

| Template | Contents                              |
| -------- | ------------------------------------- |
| `basic`  | React demo UI + platform bridge panel |
| `blank`  | React minimal shell                   |
| `vue`    | Vue 3 demo UI + platform bridge       |
| `svelte` | Svelte 5 demo UI + platform bridge    |

`apps/mobile` stays React Native + WebView regardless of renderer template.

Until npm publish, from a magic-pwa monorepo checkout:

```bash
bun link --cwd packages/core && bun link --cwd packages/cli
# in the app package.json:
#   "@involvex/magic-pwa": "link:@involvex/magic-pwa"
# Do NOT use "file:…" — workspace:* for core breaks under file: installs
```

## Completions

```bash
# PowerShell (current session)
magic-pwa completions powershell | Out-String | Invoke-Expression
# bash / zsh
eval "$(magic-pwa completions bash)"
# fish
magic-pwa completions fish > ~/.config/fish/completions/magic-pwa.fish
```

## Build

```bash
bun run build                 # all enabled targets
bunx @involvex/magic-pwa build web|electron|chrome|android
bunx @involvex/magic-pwa build electron --portable   # Windows portable only
```

| Target   | Output                            | Notes                                                                    |
| -------- | --------------------------------- | ------------------------------------------------------------------------ |
| web      | `dist/web`                        | `vite-plugin-pwa` on `apps/web/vite.config.ts` only                      |
| electron | `dist/electron`                   | electron-vite in `apps/desktop` (main/preload + `packages/ui`) + builder |
| chrome   | `dist/chrome`                     | MV3 side panel in `apps/browser`; load unpacked                          |
| android  | APK under `apps/mobile/…/outputs` | Expo SDK 58; prints `adb install …`; does not install                    |

## Config

Edit `magic-pwa.config.ts` with `defineConfig` from `@involvex/magic-pwa`. Loaded by **Bun**.

```ts
import { defineConfig } from "@involvex/magic-pwa";

export default defineConfig({
  name: "My App",
  slug: "my-app",
  appId: "com.example.myapp",
  version: "0.1.0",
  template: "basic",
  targets: { web: true, electron: true, chrome: true, android: true },
  // pwa / electron / chrome / android sections — see reference.md
});
```

Expo does **not** read `magic-pwa.config.ts`. Builds write `apps/mobile/magic.config.json`.

For full field list and layout map, read [reference.md](reference.md).

## Hard rules (do not violate)

1. **PWA plugin only on web** — never add `vite-plugin-pwa` to the Electron renderer config
2. **Workspace layout** — keep `packages/ui` shared; `apps/desktop` owns electron-vite main/preload; do not flatten into a single Vite app
3. **Android modes**
   - `url` (default) → loads `android.url` (default `http://localhost:5173`); run `bun run dev:web` + `bun run dev:android` (writes LAN IP to `apps/mobile/dev-host.json`; emulator fallback `10.0.2.2`)
   - `bundle` / **release APK** → `file:///android_asset/web-dist` by default (no `dev:web`); `android.staticServer: true` for loopback SPA HTTP (macOS/Linux hosts; Windows falls back to file://)
4. **`--portable`** is electron-only; YML is regenerated each electron build under `apps/desktop/` — do not treat hand-edits as permanent
5. **Device actuation** — debug `build:android` only prints `adb install`; `build:android:release` runs `expo run:android --variant release` (installs/starts). Do not run adb install/start yourself unless asked
6. **Windows bins** — Bun creates `node_modules/.bin/*.exe` (not `.cmd`); prefer `.exe` when resolving local bins

## App scripts (generated)

```bash
bun run dev / dev:web / dev:android
bun run build / build:web / build:electron / build:portable / build:chrome / build:android / build:android:release
bun run doctor
# optional tooling:
bun run lint / fmt / check
```

## Bridge (renderer ↔ Expo)

Shared helpers live under `packages/ui/src/lib/`:

- `postToExpo(type, payload)` — `READY`, `HAPTIC`, `OPEN_EXTERNAL`, `TOAST`
- `onExpoEvent(name, handler)` / `signalExpoReady()`
- Detect host via `platform.ts` (`isExpoAndroid`, etc.)

Do not nest `require('./web-dist/index.html')` inside Expo.

## Agent checklist

When scaffolding or changing a magic-pwa app:

- [ ] Prefer Bun for CLI; keep Node for electron-vite / builder / Expo
- [ ] Confirm enabled `targets` before building
- [ ] Keep PWA plugin off Electron renderer
- [ ] For Android: set `mode` + `url` intentionally; never auto `adb install`
- [ ] Pre-publish local deps: `link:@involvex/magic-pwa`, not `file:`
- [ ] Run `bun run doctor` when tooling looks wrong
