# {{APP_NAME}}

{{APP_DESCRIPTION}}

Scaffolded with [`@involvex/magic-pwa`](https://www.npmjs.com/package/@involvex/magic-pwa).

## Quick start

```bash
{{PM_INSTALL}}
{{PM_RUN_DEV}}
```

Web PWA (LAN `:5173`, needed for Expo Android URL mode):

```bash
{{PM_RUN_DEV_WEB}}
```

Optional CLI tab completion (install the Magic-PWA CLI globally or via `bunx`):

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
  desktop/   # electron-vite + electron-builder
  browser/   # Chrome MV3 extension
  mobile/    # Expo Android WebView shell
packages/
  ui/        # Shared UI consumed by web / desktop / browser
```

## Scripts

```bash
{{PM_INSTALL}}             # trusts electron so its binary downloads (see trustedDependencies)
{{PM_RUN_DEV}}            # desktop (electron-vite) or web when electron is disabled
# If "Electron uninstall": node apps/desktop/node_modules/electron/install.js
{{PM_RUN_DEV_WEB}}        # web PWA on LAN (:5173) — needed for Expo Android URL mode
{{PM_RUN_DEV_ANDROID}}    # writes LAN IP to apps/mobile/dev-host.json, then expo start
{{PM_RUN_BUILD}}          # all enabled targets
{{PM_RUN_BUILD_ELECTRON}}
{{PM_RUN_BUILD_PORTABLE}} # Windows portable via electron-builder
{{PM_RUN_BUILD_CHROME}}
{{PM_RUN_BUILD_ANDROID}}  # debug APK; prints adb install command; does not install
{{PM_RUN_BUILD_ANDROID_RELEASE}}  # embeds web dist; expo run:android --variant release
{{PM_RUN_VERIFY_ANDROID}} # expo install --fix + expo-doctor (when android enabled)
{{PM_RUN_DOCTOR}}
# Optional (when scaffolding with Bun tooling):
{{PM_RUN_LINT}}
{{PM_RUN_FMT}}
{{PM_RUN_CHECK}}
```

## Targets

Edit `magic-pwa.config.ts` (`defineConfig`) to toggle web / electron / chrome / android and Android load mode (`url` | `bundle`).

## Repo hygiene

- `LICENSE` — MIT (replace if you need a different license)
- `CONTRIBUTING.md` — short contribution notes
- `.editorconfig` — shared editor defaults
- `packages/ui/public/robots.txt` + `sitemap.xml` — SEO stubs (edit for your deploy URL)
