# @involvex/magic-pwa

## 0.2.0

### Minor Changes

- 604bc09: Add `--template vue` and `--template svelte` scaffolds (Vite 8 + electron-vite), with React `basic`/`blank` unchanged. Template files split into `frameworks/` + `variants/{framework}/`.

### Patch Changes

- 360e6dc: Fix Expo Android URL mode (localhost rewrite, Vite LAN, safe-area-context) and Bun Electron installs (`trustedDependencies` + postinstall; doctor checks binary).
- Updated dependencies [360e6dc]
- Updated dependencies [604bc09]
  - @involvex/magic-pwa-core@0.2.0

## 0.1.3

### Patch Changes

- 18f5e82: `create` runs `git init` by default (`--no-git` to skip) and offers optional GitHub Actions CI / Release workflow scaffolds (`--ci` / `--release`, or prompts).
- Updated dependencies [18f5e82]
  - @involvex/magic-pwa-core@0.1.3
