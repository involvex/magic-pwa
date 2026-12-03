# Magic-PWA reference

Read this when editing config fields, project layout, or target-specific behavior.

## `defineConfig` fields

| Path                                      | Type / notes                                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `name`                                    | Display name                                                                                           |
| `slug`                                    | kebab-case                                                                                             |
| `appId`                                   | reverse-domain (`com.example.app`)                                                                     |
| `description`                             | package.json / electron-builder summary                                                                |
| `author`                                  | `Name` or `Name <email>` for package.json                                                              |
| `version`                                 | semver string                                                                                          |
| `template`                                | `basic` \| `blank` \| `vue` \| `vue-blank` \| `svelte` \| `svelte-blank`                               |
| `targets.web/electron/chrome/android`     | booleans                                                                                               |
| `pwa.startUrl`                            | default `/`                                                                                            |
| `pwa.display`                             | `standalone` \| `minimal-ui` \| `fullscreen`                                                           |
| `pwa.themeColor` / `backgroundColor`      | CSS colors                                                                                             |
| `pwa.outDir`                              | default `dist/web`                                                                                     |
| `electron.outDir`                         | default `dist/electron`                                                                                |
| `electron.windowTitle`, `width`, `height` | window defaults                                                                                        |
| `electron.minWidth` / `minHeight`         | optional                                                                                               |
| `electron.loadUrl`                        | optional URL override                                                                                  |
| `chrome.outDir`                           | default `dist/chrome`                                                                                  |
| `chrome.manifestVersion`                  | always `3`                                                                                             |
| `chrome.permissions` / `hostPermissions`  | string arrays                                                                                          |
| `android.outDir`                          | default `dist/android`                                                                                 |
| `android.packageName`                     | usually same as `appId`                                                                                |
| `android.mode`                            | `url` \| `bundle`                                                                                      |
| `android.url`                             | used in `url` mode (default `http://localhost:5173`; Expo shell rewrites loopback for emulator/device) |
| `android.staticServer`                    | bundle mode: optional loopback HTTP SPA server (default `false`; macOS/Linux host builds)              |
| `android.statusBarStyle`                  | `auto` \| `light` \| `dark`                                                                            |
| `android.enableHaptics`                   | boolean                                                                                                |

Defaults come from `createDefaultConfig` in `@involvex/magic-pwa-core`.

## Generated layout

```text
my-app/
  magic-pwa.config.ts
  package.json
  electron.vite.config.ts      # electron target
  vite.web.config.ts           # web + vite-plugin-pwa
  vite.chrome.config.ts
  electron-builder.yml         # regenerated on electron build
  src/
    main/                      # Electron main
    preload/
    renderer/                  # shared React UI (web/electron/chrome)
      src/lib/bridge.ts
      src/lib/platform.ts
  chrome/                      # MV3 background + manifest
  expo-android/                # Expo wrapper
    magic.config.json          # written by android build
    App.tsx
    web-dist/                  # populated in bundle mode
```

Variant overlays (`basic` / `blank`) only replace renderer `App.tsx` (and basic adds `PlatformPanel`).

## CLI surface

```text
magic-pwa create <name> [--template basic|blank|vue|vue-blank|svelte|svelte-blank] [--app-id …]
                        [--author …] [--description …]
                        [--no-web] [--no-electron] [--no-chrome] [--no-android]
                        [--no-git] [--ci|--no-ci] [--release|--no-release]
magic-pwa build [web|electron|chrome|android] [--portable]
magic-pwa doctor
```

`doctor` checks Bun, Node, electron-vite, electron-builder, ANDROID_HOME, Expo; ADB is informational.

## Android build flow

1. Write `expo-android/magic.config.json` from config
2. If `mode === "bundle"`: build web → copy to `expo-android/web-dist` (+ android assets after prebuild)
3. `expo prebuild` for `expo-android` (bin resolved from `expo-android/node_modules`)
4. Gradle assemble debug APK
5. Log APK path + `adb install <apk>` — do not execute install
6. Bundle runtime: `file:///android_asset/web-dist` by default; with `staticServer: true`, loopback HTTP + SPA 404→index (falls back to file://)

## Local monorepo smoke (maintainers)

```bash
bun install && bun run verify
bun link --cwd packages/core && bun link --cwd packages/cli
bun run magic-pwa -- create smoke-e2e --template basic --app-id com.example.smoke --no-android
# set dependency to link:@involvex/magic-pwa, then:
bun install && bun run build:web && bun run build:electron
# Android (ANDROID_HOME set): create with android enabled → bun install in root + expo-android → build:android
```

## Packages in the upstream repo

| Package         | npm name                   | Role                                                  |
| --------------- | -------------------------- | ----------------------------------------------------- |
| `packages/core` | `@involvex/magic-pwa-core` | Zod schema, `defineConfig`, target helpers            |
| `packages/cli`  | `@involvex/magic-pwa`      | bin + scaffold + builders; public API re-exports core |
