# Magic-PWA

Scaffold Progressive Web Apps that ship to **Web**, **Electron** (electron-vite + electron-builder), **Chrome** (MV3 side panel), and **Android** (Expo WebView).

## Quick start

```bash
bun install
bun run magic-pwa -- create my-app --template basic
cd my-app
bun install
bun run dev
```

Or after publish:

```bash
bunx @involvex/magic-pwa create my-app
```

## Workspace scripts

| Script                   | Purpose               |
| ------------------------ | --------------------- |
| `bun test`               | Core + CLI unit tests |
| `bun run magic-pwa -- …` | Run the local CLI     |

See [Plan.md](./Plan.md) and [AGENTS.md](./AGENTS.md) for architecture notes.
