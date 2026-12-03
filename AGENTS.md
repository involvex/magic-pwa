# AGENTS.md

## Commands

- `bun install` — install workspace deps
- `bun run lint` / `bun run lint:fix` — Bun built-in linter (`bunfig.toml`)
- `bun run fmt` / `bun run fmt:check` — Bun formatter
- `bun run check` — typecheck (`bun check -b`)
- `bun test` — run core + cli tests
- `bun run verify` — fmt:check + lint + check + test
- `bun run publish:dry` — pack dry-run for core + cli
- `bun run changeset` — add a changeset after user-facing work
- `bun run changeset:version` / `bun run changeset:publish` — used by Release workflow (needs repo secret `NPM_TOKEN`; see `.changeset/README.md`)
- `bun run magic-pwa -- create <name>` — scaffold via local CLI
- `bun packages/cli/src/index.ts create <name> --template basic|blank|vue|vue-blank|svelte|svelte-blank`
- In a generated app: `bun run dev`, `bun run build`, `bun run build:portable`, `bun run doctor`
- Local smoke (before npm publish): `bun link` core+cli → create app → `"@involvex/magic-pwa": "link:@involvex/magic-pwa"` → `build:web` / `build:electron` (never auto `adb install`)

## Layout

- `packages/core` — Zod schema, `defineConfig`, target helpers
- `packages/cli` — `magic-pwa` bin, builders, scaffold
- `packages/cli/templates/shared` — framework-agnostic shell (`packages/ui`, `apps/{web,desktop,browser,mobile}`)
- `packages/cli/templates/frameworks/{react,vue,svelte}` — Vite/electron-vite configs + UI entry
- `packages/cli/templates/variants/{react,vue,svelte}/{basic,blank}` — App UI overlays under `packages/ui`
- `skills/magic-pwa` — agent skill for `npx skills add https://github.com/involvex/magic-pwa.git`
- `docs/` — static GitHub Pages site (deployed by `.github/workflows/pages.yml`)

## Conventions

- Publish surface is `@involvex/magic-pwa` (re-exports `defineConfig`)
- Generated apps import `defineConfig` from `@involvex/magic-pwa`
- Generated repos are Bun workspaces: `packages/ui` + `apps/web|desktop|browser|mobile`
- Electron target is electron-vite under `apps/desktop` (main/preload; renderer root is `packages/ui`)
- `vite-plugin-pwa` only on `apps/web/vite.config.ts`, never on Electron renderer
- Android APK builds print `adb install`; never run install/start on devices

## Gotchas

- Expo Android scaffold targets **SDK 58** (`expo@~58.1.1`, RN `0.88.1`, React `19.3.0`); mobile + android-enabled root use `typescript@~6.0.3` for `expo install --check`
- Scaffolded apps pin `@involvex/magic-pwa` to `^` the creating CLI version (not a hard-coded old range)
- `apps/mobile` script `verify` runs `bunx expo install --fix && bunx expo-doctor --verbose` (root: `verify:android`)
- Expo **URL** mode works in Expo Go; **bundle** mode needs prebuild / Dev Client and defaults to `file:///android_asset/web-dist`
- Optional `android.staticServer: true` uses `@dr.pogodin/react-native-static-server` for loopback SPA serving — **not** for Windows→Android native builds (doctor warns; app falls back to file://)
- `magic-pwa.config.ts` is loaded with Bun; Expo reads only `apps/mobile/magic.config.json`
- `--portable` is electron-only and passes `--win portable` without rewriting defaults in the YML permanently (YML is regenerated under `apps/desktop/` each electron build)
- Nested `require('./web-dist/index.html')` is intentionally avoided in Expo
- Bun installs Windows bins as `node_modules/.bin/*.exe` (not `.cmd`); `resolveLocalBin` prefers `.exe`
- Scaffold `copyDir` copies `.png`/`.ico`/`.woff2`/`.webp` as bytes (skips token transform); regenerate icons with `bun scripts/gen-pwa-icons.ts`
- `expo` bin is resolved from `apps/mobile` then app-root `.bin` (workspaces may hoist)
- Scaffolds set `"workspaces": ["apps/*", "packages/*"]` so one `bun install` covers all shells
- Create prompts for optional lint/fmt/check (`--tooling` / `--no-tooling`; default on, including non-TTY)
- Expo prebuild uses `CI=1` (not `--non-interactive`)
- Create prompts / `--author` + `--description` (required by electron-builder package metadata)
- `create` runs `git init` unless `--no-git`; optional CI/Release workflows via prompts or `--ci` / `--release` (default off when non-TTY)
- Pre-publish local apps must use `link:@involvex/magic-pwa` (`file:` breaks on `workspace:*` for core)
- Android assemble prints `adb install -r …`; never auto-run install/start on devices
- Release needs repo secret `NPM_TOKEN`; workflow writes `~/.npmrc` before publish. npm can lag a few minutes after `+ pkg@version`
- Stale “Version Packages” PRs after a successful publish should be closed (do not re-merge the same bump)
- Release concurrency must queue (`cancel-in-progress: false`); overlapping `bun publish` of the same version → npm `409` “previously staged”
- `changeset:publish` skips versions already on the registry (`scripts/publish-packages.ts`)
- GitHub Releases use `vX.Y.Z`; Changesets also expects `@involvex/<pkg>@X.Y.Z` package tags (GitHub rejects `@…` as a release `tag_name`)

## Current work

- See [ROADMAP.md](./ROADMAP.md) (SHARE.md draft ready, do not auto-post)

## Learned preferences

- Prefer Bun for the CLI; spawn Node local bins for electron-vite / electron-builder / Expo
- Do not auto-run `adb install` / monkey / am start on the user's device
- Electron apps need root `trustedDependencies: ["electron"]` (Bun) + `apps/desktop` `postinstall` install.js; "Electron uninstall" → `node apps/desktop/node_modules/electron/install.js`

## Learned workspace facts

- Repo started as plan-only (`Plan.md`); implementation lives under `packages/`
- Default Android load mode is `url` → `http://localhost:5173` (Expo shell rewrites emulator → `10.0.2.2`, device → Expo LAN IP; keep `bun run dev:web --host` running)
