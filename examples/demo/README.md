# Magic PWA Demo

Hosted demo app for Magic-PWA PWABuilder packaging.

This example is checked into the repo as the dedicated public demo deployed at
`https://involvex.github.io/magic-pwa/demo/`.

Scaffolded with [`@involvex/magic-pwa`](https://www.npmjs.com/package/@involvex/magic-pwa), then
trimmed to the web target for GitHub Pages hosting.

## Quick start

```bash
cd examples/demo
```

From the repo root, link the local CLI first so the demo builds against the branch you are working
on:

```bash
bun run link:cli
cd examples/demo
bun install
bun run dev
```

Web PWA (served from `/magic-pwa/demo/` in production):

```bash
bun run dev:web
bun run build:web
```

## Regenerate from the scaffold

When template changes should flow into the demo, recreate it from the local CLI and then re-apply
the demo-only overrides (`apps/web/vite.config.ts`, `apps/web/pwa-config.ts`, sitemap/robots,
screenshots, and this README):

```bash
Remove-Item -Recurse -Force examples/demo
bun run link:cli
bun packages/cli/src/index.ts create demo --template basic --app-id io.involvex.magicpwa.demo --author involvex --description "Hosted demo app for Magic-PWA PWABuilder packaging" --theme dark --no-electron --no-chrome --no-android --no-install --pm bun --no-ci --no-release --tooling --no-git
Move-Item demo examples
```

Optional CLI tab completion:

```bash
# PowerShell
magic-pwa completions powershell | Out-String | Invoke-Expression
# bash / zsh / fish
eval "$(magic-pwa completions bash)"
```

## Layout

```text
apps/
  web/       # Vite + vite-plugin-pwa
packages/
  ui/        # Shared UI consumed by the hosted demo
```

## Scripts

```bash
bun install
bun run dev
bun run dev:web        # web PWA on LAN (:5173) — needed for Expo Android URL mode
bun run build
bun run build:web
bun run doctor
bun run lint
bun run fmt
bun run check
```

## Demo-specific files

- `apps/web/vite.config.ts` — GitHub Pages base path for `/magic-pwa/demo/`
- `apps/web/pwa-config.ts` — manifest paths and shortcuts for the hosted origin
- `packages/ui/public/robots.txt` + `sitemap.xml` — production URLs for the live demo
- `packages/ui/public/screenshot-*.png` — real screenshots used by PWABuilder
