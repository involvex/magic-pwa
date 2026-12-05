# Contributing

Thanks for helping with **{{APP_NAME}}**.

## Setup

```bash
{{PM_INSTALL}}
{{PM_RUN_DEV}}
```

## Before you push

- Prefer small, focused pull requests.
- Keep the shared UI in `packages/ui` — web, desktop, and browser all consume it.
- Run `{{PM_RUN_DOCTOR}}` when toolchain or target flags change.
- When Android is enabled, use `{{PM_RUN_VERIFY_ANDROID}}` before sharing APKs.
- Do not auto-run `adb install` / device launch commands against someone else's phone.

## Conventions

- Config lives in `magic-pwa.config.ts` (`defineConfig` from `@involvex/magic-pwa`).
- PWA assets live under `packages/ui/public/`.
- Replace the sample MIT `LICENSE` if your project needs a different license.
