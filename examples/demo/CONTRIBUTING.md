# Contributing

Thanks for helping with **Magic PWA Demo**.

## Setup

```bash
bun install
bun run dev
```

## Before you push

- Prefer small, focused pull requests.
- Keep the shared UI in `packages/ui` — web, desktop, and browser all consume it.
- Run `bun run doctor` when toolchain or target flags change.
- When Android is enabled, use `bun run verify:android` before sharing APKs.
- Do not auto-run `adb install` / device launch commands against someone else's phone.

## Conventions

- Config lives in `magic-pwa.config.ts` (`defineConfig` from `@involvex/magic-pwa`).
- PWA assets live under `packages/ui/public/`.
- Replace the sample MIT `LICENSE` if your project needs a different license.
