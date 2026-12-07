# Magic-PWA

Scaffold Progressive Web Apps that ship to **Web**, **Electron** (electron-vite + electron-builder), **Chrome** (MV3 side panel), and **Android** (Expo WebView).

## Quick start (this repo)

```bash
bun install
bun run link:cli   # also links @involvex/magic-pwa-core
bun run magic-pwa -- create my-app --template basic|blank|vue|vue-blank|svelte|svelte-blank --app-id com.example.myapp
cd my-app
# until the package is on npm:
#   "@involvex/magic-pwa": "link:@involvex/magic-pwa"
bun install
bun run dev
```

Published:

```bash
bunx @involvex/magic-pwa create my-app
npx skills add https://github.com/involvex/magic-pwa.git
```

## Workspace scripts

| Script                     | Purpose                                         |
| -------------------------- | ----------------------------------------------- |
| `bun run verify`           | fmt:check + lint + check + test                 |
| `bun run magic-pwa -- …`   | Run the local CLI                               |
| `bun run publish:dry`      | Dry-run pack for core + cli                     |
| `bun run publish:packages` | Publish core then cli (manual; needs npm auth)  |
| `bun run changeset`        | Record a changeset for the next release         |
| `.\scripts\release.ps1`    | Local release or `-Backfill` missing git tags   |
| Release workflow           | On `main`: version PR or publish via Changesets |

## Publishing (Changesets + `NPM_TOKEN`)

Releases are automated on `main` by [`.github/workflows/release.yml`](./.github/workflows/release.yml):

1. Open a PR that includes a changeset (`bun run changeset`).
2. Merge to `main` → Release opens/updates a **Version Packages** PR.
3. Merge that PR → Release runs `bun run changeset:publish` (`bun publish` for `@involvex/*`, package tags + `vX.Y.Z`, then a GitHub Release on `vX.Y.Z`).

**Secret:** repo Actions secret `NPM_TOKEN` must be an npm token with publish rights for `@involvex/magic-pwa` and `@involvex/magic-pwa-core`. Setup and verify steps: [`.changeset/README.md`](./.changeset/README.md).

If npm is ahead of git (tags/Releases missing):

```powershell
.\scripts\release.ps1 -Backfill -Yes -Releases
```

## Local smoke

### Web + Electron

```bash
bun install
bun run verify
bun link --cwd packages/core
bun link --cwd packages/cli
bun run magic-pwa -- create smoke-e2e --template basic --app-id com.example.smoke --no-android \
  --no-install --pm bun --no-ci --no-release
cd smoke-e2e
# patch package.json: "@involvex/magic-pwa": "link:@involvex/magic-pwa"
bun install
bun run build:web
bun run build:electron
cd .. && rm -rf smoke-e2e
```

Expect `dist/web/` and `dist/electron/` under `smoke-e2e/`.

### Android (needs `ANDROID_HOME`; never auto `adb install`)

```bash
bun link --cwd packages/core && bun link --cwd packages/cli
bun run magic-pwa -- create smoke-android --template blank --app-id com.example.smokeandroid \
  --author "Smoke <smoke@example.com>" --description "Android smoke" --no-electron --no-chrome \
  --no-install --pm bun --no-ci --no-release
cd smoke-android
# "@involvex/magic-pwa": "link:@involvex/magic-pwa"
bun install   # workspaces → apps/* + packages/*
bun run build:android
# prints: adb install -r "<abs>/dist/android/smoke-android-debug.apk"
# run that yourself when ready — do not automate device install
# Offline release APK (embeds web; Expo installs/starts): bun run build:android:release
cd .. && rm -rf smoke-android
```

Expect `dist/android/<slug>-debug.apk` (or `*-release.apk`). Release / bundle mode loads `file:///android_asset/web-dist` (no `dev:web`). URL mode: `bun run dev:web` + `bun run dev:android` (auto LAN IP).

## Agent skill

Agents can install the Magic-PWA skill from this repo:

```bash
npx skills add https://github.com/involvex/magic-pwa.git
# or: npx skills add involvex/magic-pwa --skill magic-pwa
```

Skill source: [`skills/magic-pwa/`](./skills/magic-pwa/).

## Docs

- Site: [https://involvex.github.io/magic-pwa/](https://involvex.github.io/magic-pwa/) (`docs/` → GitHub Pages)
- [ROADMAP.md](./ROADMAP.md) — Now / Later / Done
- [Plan.md](./Plan.md) — architecture
- [AGENTS.md](./AGENTS.md) — agent handoff
- [skills/magic-pwa/SKILL.md](./skills/magic-pwa/SKILL.md) — agent workflow for create/build/config
