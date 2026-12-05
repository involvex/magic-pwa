# Magic-PWA reference

Read this when editing config fields, project layout, or target-specific behavior.

## `defineConfig` fields

| Path                                      | Type / notes                                                                                                     |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `name`                                    | Display name                                                                                                     |
| `slug`                                    | kebab-case                                                                                                       |
| `appId`                                   | reverse-domain (`com.example.app`)                                                                               |
| `description`                             | package.json / electron-builder summary                                                                          |
| `author`                                  | `Name` or `Name <email>` for package.json                                                                        |
| `version`                                 | semver string                                                                                                    |
| `template`                                | `basic` \| `blank` \| `vue` \| `vue-blank` \| `svelte` \| `svelte-blank`                                         |
| `targets.web/electron/chrome/android`     | booleans                                                                                                         |
| `pwa.startUrl`                            | default `/`                                                                                                      |
| `pwa.display`                             | `standalone` \| `minimal-ui` \| `fullscreen`                                                                     |
| `pwa.themeColor` / `backgroundColor`      | CSS colors                                                                                                       |
| `pwa.outDir`                              | default `dist/web`                                                                                               |
| `electron.outDir`                         | default `dist/electron`                                                                                          |
| `electron.windowTitle`, `width`, `height` | window defaults                                                                                                  |
| `electron.minWidth` / `minHeight`         | optional                                                                                                         |
| `electron.loadUrl`                        | optional URL override                                                                                            |
| `chrome.outDir`                           | default `dist/chrome`                                                                                            |
| `chrome.manifestVersion`                  | always `3`                                                                                                       |
| `chrome.permissions` / `hostPermissions`  | string arrays                                                                                                    |
| `android.outDir`                          | default `dist/android`                                                                                           |
| `android.packageName`                     | usually same as `appId`                                                                                          |
| `android.mode`                            | `url` \| `bundle`                                                                                                |
| `android.url`                             | used in `url` mode (default `http://localhost:5173`; `dev android` rewrites loopback to LAN via `dev-host.json`) |
| `android.staticServer`                    | bundle mode: optional loopback HTTP SPA server (default `false`; macOS/Linux host builds)                        |
| `android.statusBarStyle`                  | `auto` \| `light` \| `dark`                                                                                      |
| `android.enableHaptics`                   | boolean                                                                                                          |

Defaults come from `createDefaultConfig` in `@involvex/magic-pwa-core`.

## Generated layout

```text
my-app/
  magic-pwa.config.ts
  package.json                 # workspaces: apps/*, packages/*
  bunfig.toml                  # optional (tooling prompt / --tooling)
  apps/
    web/                       # Vite + vite-plugin-pwa → dist/web
    desktop/                   # electron-vite main/preload + builder YML
    browser/                   # MV3 background + manifest → dist/chrome
    mobile/                    # Expo Android WebView shell
      magic.config.json        # written by android build
      web-dist/                # populated in bundle mode
  packages/
    ui/                        # shared UI (web / desktop / browser)
      src/lib/bridge.ts
      src/lib/platform.ts
```

Variant overlays (`basic` / `blank`) only replace `packages/ui` `App` (and basic adds `PlatformPanel`).

## CLI surface

```text
magic-pwa create <name> [--template basic|blank|vue|vue-blank|svelte|svelte-blank] [--app-id …]
                        [--author …] [--description …]
                        [--pm bun|npm|pnpm|yarn] [--install|--no-install]
                        [--no-web] [--no-electron] [--no-chrome] [--no-android]
                        [--no-git] [--ci|--no-ci] [--release|--no-release]
                        [--tooling|--no-tooling]
magic-pwa build [web|electron|chrome|android] [--portable] [--release]
magic-pwa dev android
magic-pwa doctor
magic-pwa completions <powershell|bash|zsh|fish>
```

Completions print an installable script to stdout (eval/source; no `completions install`).

`doctor` checks Bun, Node, electron-vite, electron-builder, ANDROID_HOME, Expo; ADB is informational.

## Android build flow

1. Write `apps/mobile/magic.config.json` from config
2. If `mode === "bundle"` or `--release`: build web → copy to `apps/mobile/web-dist` (+ android assets after prebuild)
3. `expo prebuild` for `apps/mobile` (bin resolved from `apps/mobile/node_modules` then repo root)
4. Debug: Gradle `assembleDebug` → copy APK → log `adb install <apk>` (do not execute)
5. Release (`--release` / `build:android:release`): `expo run:android --variant release` (embeds web; installs/starts); copy `*-release.apk` to `dist/android/`
6. Runtime: release / bundle → `file:///android_asset/web-dist` (or `staticServer`); URL mode → LAN from `dev-host.json` / Expo hostUri / emulator `10.0.2.2`

## Android URL mode (dev)

1. Keep `bun run dev:web` listening on all interfaces (`:5173`)
2. `magic-pwa dev android` picks a private LAN IPv4 (prefers `192.168.*`), probes the Vite port, writes `apps/mobile/dev-host.json`, then `expo start`
3. Mobile shell allows cleartext HTTP via `expo-build-properties` (`usesCleartextTraffic`) so `http://192.168.x.x:5173` works on device

## Local monorepo smoke (maintainers)

```bash
bun install && bun run verify
bun link --cwd packages/core && bun link --cwd packages/cli
bun run magic-pwa -- create smoke-e2e --template basic --app-id com.example.smoke --no-android \
  --author "Ada <ada@example.com>" --description "smoke" --no-git --no-ci --no-release --no-install --pm bun --tooling
# set dependency to link:@involvex/magic-pwa, then:
bun install && bun run build:web && bun run build:electron
# Android (ANDROID_HOME set): create with android enabled → bun install → build:android
```

## Packages in the upstream repo

| Package         | npm name                   | Role                                                  |
| --------------- | -------------------------- | ----------------------------------------------------- |
| `packages/core` | `@involvex/magic-pwa-core` | Zod schema, `defineConfig`, target helpers            |
| `packages/cli`  | `@involvex/magic-pwa`      | bin + scaffold + builders; public API re-exports core |
