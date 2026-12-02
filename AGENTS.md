# AGENTS.md

## Commands

- `bun install` — install workspace deps
- `bun run lint` / `bun run lint:fix` — Bun built-in linter (`bunfig.toml`)
- `bun run fmt` / `bun run fmt:check` — Bun formatter
- `bun run check` — typecheck (`bun check -b`)
- `bun test` — run core + cli tests
- `bun run verify` — fmt:check + lint + check + test
- `bun run magic-pwa -- create <name>` — scaffold via local CLI
- `bun packages/cli/src/index.ts create <name> --template basic`
- In a generated app: `bun run dev`, `bun run build`, `bun run build:portable`, `bun run doctor`

## Layout

- `packages/core` — Zod schema, `defineConfig`, target helpers
- `packages/cli` — `magic-pwa` bin, builders, scaffold
- `packages/cli/templates/shared` — electron-vite + renderer + chrome + expo-android
- `packages/cli/templates/variants/{basic,blank}` — App UI overlays

## Conventions

- Publish surface is `@involvex/magic-pwa` (re-exports `defineConfig`)
- Generated apps import `defineConfig` from `@involvex/magic-pwa`
- Electron target is electron-vite (`src/main`, `src/preload`, `src/renderer`)
- `vite-plugin-pwa` only on `vite.web.config.ts`, never on Electron renderer
- Android APK builds print `adb install`; never run install/start on devices

## Gotchas

- Expo **URL** mode works in Expo Go; **bundle** mode needs prebuild / Dev Client + local static server (or `file:///android_asset/web-dist` fallback)
- `magic-pwa.config.ts` is loaded with Bun; Expo reads only `expo-android/magic.config.json`
- `--portable` is electron-only and passes `--win portable` without rewriting defaults in the YML permanently (YML is regenerated from config each electron build)
- Nested `require('./web-dist/index.html')` is intentionally avoided in Expo

## Current work

- Magic-PWA CLI v0.1 implemented (`create` / `build` / `doctor`); next: publish `@involvex/magic-pwa` and end-to-end electron/android builds on a real machine

## Learned preferences

- Prefer Bun for the CLI; spawn Node local bins for electron-vite / electron-builder / Expo
- Do not auto-run `adb install` / monkey / am start on the user's device

## Learned workspace facts

- Repo started as plan-only (`Plan.md`); implementation lives under `packages/`
- Default Android load mode is `url` → `http://localhost:5173`
