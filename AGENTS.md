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
- `.\scripts\release.ps1 -Backfill -Yes -Releases` — backfill missing `v*` / package tags + GitHub Releases after an npm-only publish
- `.\scripts\release.ps1 -Bump patch -Yes` — local Changesets release (verify → version → publish → tags → push)
- `bun run release:backfill` / `bun run release:github` — underlying tag / GitHub Release helpers
- `bun run magic-pwa -- create <name>` — scaffold via local CLI
- `bun packages/cli/src/index.ts create <name> --template basic|blank|vue|vue-blank|svelte|svelte-blank`
- `magic-pwa completions <powershell|bash|zsh|fish>` — print installable tab-completion script (stdout; eval/source into the shell)
- In a generated app: `bun run dev`, `bun run dev:android`, `bun run build`, `bun run build:android:release`, `bun run build:portable`, `bun run doctor`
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
- `vite-plugin-pwa` only on `apps/web/vite.config.ts`, never on Electron renderer; keep `injectRegister: "inline"` so PWABuilder’s HTML scraper finds `navigator.serviceWorker.register` without Puppeteer
- Android debug APK builds print `adb install` only; `build:android:release` runs `expo run:android --variant release` (installs/starts — user-initiated via that script)

## Gotchas

- Expo Android scaffold targets **SDK 58** (`expo@~58.1.1`, RN `0.88.1`, React `19.3.0`); mobile + android-enabled root use `typescript@~6.0.3` for `expo install --check`
- Mobile scaffold includes `expo-system-ui@~58.0.7` + `plugins: ["expo-system-ui"]` so `userInterfaceStyle` works on Android (avoids Expo “Install expo-system-ui” warning)
- Cleartext HTTP for LAN URL mode uses `expo-build-properties` (`android.usesCleartextTraffic`) — do **not** put `usesCleartextTraffic` under `expo.android` (Expo schema rejects it)
- Scaffolded apps pin `@involvex/magic-pwa` to `^` the creating CLI version (not a hard-coded old range)
- `apps/mobile` script `verify` runs `bunx expo install --fix && bunx expo-doctor --verbose` (root: `verify:android`)
- Expo **URL** mode works in Expo Go; **bundle** / **release** load `file:///android_asset/web-dist` (no `dev:web`)
- `magic-pwa dev android` picks a LAN IPv4 (prefers `192.168.*`) and writes `apps/mobile/dev-host.json`; keep `bun run dev:web` up
- Optional `android.staticServer: true` uses `@dr.pogodin/react-native-static-server` for loopback SPA serving — **not** for Windows→Android native builds (doctor warns; app falls back to file://)
- `magic-pwa.config.ts` is loaded with Bun; Expo reads `apps/mobile/magic.config.json` (+ `dev-host.json` for LAN URL mode)
- `--portable` is electron-only and passes `--win portable` without rewriting defaults in the YML permanently (YML is regenerated under `apps/desktop/` each electron build)
- Nested `require('./web-dist/index.html')` is intentionally avoided in Expo
- Bun installs Windows bins as `node_modules/.bin/*.exe` (not `.cmd`); `resolveLocalBin` prefers `.exe`
- Scaffold `copyDir` copies `.png`/`.ico`/`.woff2`/`.webp` as bytes (skips token transform); regenerate icons with `bun scripts/gen-pwa-icons.ts` (also writes `apps/browser/icons/icon-*.png` and `apps/desktop/build/icon.png`)
- `expo` bin is resolved from `apps/mobile` then app-root `.bin` (workspaces may hoist)
- Scaffolds set `"workspaces": ["apps/*", "packages/*"]` so one `bun install` covers all shells
- Create prompts for package manager (`--pm bun|npm|pnpm|yarn`, default bun) and auto-install (`--install` / `--no-install`; TTY default yes, non-TTY default no)
- Create TTY multi-select for targets (web/electron/chrome/android); skipped when any `--no-*` flag is set; non-TTY keeps all on
- Create prompts for optional lint/fmt/check (`--tooling` / `--no-tooling`; default on, including non-TTY) — Bun only; skipped for other PMs
- Expo prebuild uses `CI=1` (not `--non-interactive`)
- Create prompts / `--author` + `--description` (required by electron-builder package metadata)
- `create` runs `git init` unless `--no-git`; optional CI/Release workflows via prompts or `--ci` / `--release` (default off when non-TTY); workflows follow the chosen PM
- Pre-publish local apps must use `link:@involvex/magic-pwa` (`file:` breaks on `workspace:*` for core)
- Android debug assemble prints `adb install -r …` only; do not auto-run adb install/start outside `build:android:release`
- Release needs repo secret `NPM_TOKEN`; workflow writes `~/.npmrc` before publish. npm can lag a few minutes after `+ pkg@version`
- Stale “Version Packages” PRs after a successful publish should be closed (do not re-merge the same bump)
- Release concurrency must queue (`cancel-in-progress: false`); overlapping `bun publish` of the same version → npm `409` “previously staged”
- `changeset:publish` skips versions already on the registry (`scripts/publish-packages.ts`), then `scripts/tag-release.ts` creates package tags + `vX.Y.Z`
- Release workflow must use `changesets/action@v2` (CLI v3 writes `CHANGESETS_OUTPUT`; v1 parsed removed `New tag:` stdout and skipped tag push / Releases)
- GitHub Releases use `vX.Y.Z` only; Changesets package tags are `@involvex/<pkg>@X.Y.Z` (GitHub rejects `@…` as a release `tag_name`)
- If npm published but tags/Releases are missing: `.\scripts\release.ps1 -Backfill -Yes -Releases`

## Current work

- See [ROADMAP.md](./ROADMAP.md) (SHARE.md draft ready, do not auto-post)

## Learned preferences

- Prefer Bun for the CLI; spawn Node local bins for electron-vite / electron-builder / Expo
- Do not auto-run `adb install` / monkey / am start on the user's device (except when they run `build:android:release`, which uses Expo’s install/start)
- Electron apps need root `trustedDependencies: ["electron"]` (Bun) + `apps/desktop` `postinstall` install.js; "Electron uninstall" → `node apps/desktop/node_modules/electron/install.js`
- Prefer `cursor/` feature branches and draft PRs; do not commit or push directly to `main`
- Primary development host is Windows; skip Linux/macOS-only verification (e.g. `android.staticServer` smoke) unless asked

## Learned workspace facts

- Repo started as plan-only (`Plan.md`); implementation lives under `packages/`
- Default Android load mode is `url` → `http://localhost:5173`; `dev:android` rewrites to LAN via `dev-host.json` (emulator fallback `10.0.2.2`); release APKs always embed `web-dist`
- Release/bundle Android copies of `web-dist` are rewritten for `file://` (inline entry JS/CSS, drop SW registration) — plain Vite `dist/web` stays as HTTP modules; without inlining the WebView stays white
- `create --theme dark|light` (default dark) sets PWA colors + `data-theme`; demo templates add hash routes Home/Samples/Platform/Settings
- Docs site: https://involvex.github.io/magic-pwa/ (`docs/` + `.github/workflows/pages.yml`)
- Changesets Release may publish npm successfully while GitHub `vX.Y.Z` / `@involvex/*@X.Y.Z` tags or Releases are missing — run `.\scripts\release.ps1 -Backfill -Yes -Releases` (root cause was `changesets/action@v1` + CLI v3 dropping `New tag:` stdout)
- `build:android:release` copies `*-release.apk` under `dist/android/` after the Expo release run
