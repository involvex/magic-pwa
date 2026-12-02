# Magic-PWA

Scaffold Progressive Web Apps that ship to **Web**, **Electron** (electron-vite + electron-builder), **Chrome** (MV3 side panel), and **Android** (Expo WebView).

## Quick start (this repo)

```bash
bun install
bun run link:cli   # also links @involvex/magic-pwa-core
bun run magic-pwa -- create my-app --template basic --app-id com.example.myapp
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

| Script                     | Purpose                                        |
| -------------------------- | ---------------------------------------------- |
| `bun run verify`           | fmt:check + lint + check + test                |
| `bun run magic-pwa -- …`   | Run the local CLI                              |
| `bun run publish:dry`      | Dry-run pack for core + cli                    |
| `bun run publish:packages` | Publish core then cli (manual; needs npm auth) |

## Local smoke

```bash
bun install
bun run verify
bun link --cwd packages/core
bun link --cwd packages/cli
bun run magic-pwa -- create smoke-e2e --template basic --app-id com.example.smoke --no-android
cd smoke-e2e
# patch package.json: "@involvex/magic-pwa": "link:@involvex/magic-pwa"
bun install
bun run build:web
bun run build:electron
# bun run build:android   # only if ANDROID_HOME is set; never auto adb install
cd .. && rm -rf smoke-e2e
```

Expect `dist/web/` and `dist/electron/` under `smoke-e2e/`.

## Agent skill

Agents can install the Magic-PWA skill from this repo:

```bash
npx skills add https://github.com/involvex/magic-pwa.git
# or: npx skills add involvex/magic-pwa --skill magic-pwa
```

Skill source: [`skills/magic-pwa/`](./skills/magic-pwa/).

## Docs

- [ROADMAP.md](./ROADMAP.md) — Now / Later / Done
- [Plan.md](./Plan.md) — architecture
- [AGENTS.md](./AGENTS.md) — agent handoff
- [skills/magic-pwa/SKILL.md](./skills/magic-pwa/SKILL.md) — agent workflow for create/build/config
