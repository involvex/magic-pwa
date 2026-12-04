# Magic-PWA

> **Stale layout notes.** Prefer [AGENTS.md](./AGENTS.md), [skills/magic-pwa/SKILL.md](./skills/magic-pwa/SKILL.md), and [docs/](./docs/) for current commands and the `apps/*` + `packages/ui` workspace scaffold.

Bun CLI that scaffolds a React + TypeScript PWA and builds it for **Web**, **electron-vite Desktop**, **Chrome MV3**, and **Expo Android**.

## Monorepo

```text
magic-pwa/
├── packages/
│   ├── core/          # @involvex/magic-pwa-core — schema, defineConfig, targets
│   └── cli/           # @involvex/magic-pwa — bin magic-pwa + templates
│       └── templates/
│           ├── shared/
│           ├── frameworks/{react,vue,svelte}/
│           └── variants/{react,vue,svelte}/{basic,blank}/
├── AGENTS.md
└── Plan.md
```

## Generated app (electron-vite layout)

```text
<name>/
├── magic-pwa.config.ts
├── electron.vite.config.ts
├── electron-builder.yml      # regenerated on each electron build
├── vite.web.config.ts        # vite-plugin-pwa → dist/web
├── vite.chrome.config.ts     # MV3 → dist/chrome
├── src/main/index.ts
├── src/preload/index.ts      # window.magicDesktop
├── src/renderer/             # shared React UI
└── expo-android/             # WebView shell + magic.config.json
```

Electron loads the electron-vite renderer (dev server / `out/renderer`). It does **not** `loadFile` a separate `dist/web` copy.

## CLI

```bash
magic-pwa create <name> [--template basic|blank|vue|vue-blank|svelte|svelte-blank] [--no-web] [--no-electron] [--no-chrome] [--no-android]
magic-pwa build [web|electron|chrome|android] [--portable]
magic-pwa doctor
```

- `build electron` → `electron-vite build` then `electron-builder`
- `--portable` → adds `--win portable` for that run
- `build android` → optional web build, Expo prebuild, assembleDebug, copy APK to `dist/android`, print `adb install` (never runs it)

## Android (Expo)

| Mode            | Behavior                                                                                                                                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url` (default) | WebView loads `android.url` — works in Expo Go                                                                                                                                                                                |
| `bundle`        | Copy `dist/web` → `expo-android/web-dist` + android assets. Default `file://`. Optional `android.staticServer` → loopback HTTP SPA (`@dr.pogodin/react-native-static-server`, macOS/Linux hosts). Needs Dev Client / prebuild |

Bridge protocol: `READY`, `HAPTIC`, `OPEN_EXTERNAL`, `TOAST` / native `magic-pwa:native` events.

## Phases (status)

1. Core + CLI + config — done
2. Shared PWA + electron-vite + create — done
3. Chrome MV3 side panel + Expo Android — done
4. Tests (`bun test`) + docs — done
