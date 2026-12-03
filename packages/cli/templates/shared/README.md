# {{APP_NAME}}

Scaffolded with [`@involvex/magic-pwa`](https://www.npmjs.com/package/@involvex/magic-pwa).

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
bun install             # trusts electron so its binary downloads (see trustedDependencies)
bun run dev            # desktop (electron-vite) or web when electron is disabled
# If "Electron uninstall": node apps/desktop/node_modules/electron/install.js
bun run dev:web        # web PWA on LAN (:5173) — needed for Expo Android URL mode
bun run dev:android    # writes LAN IP to apps/mobile/dev-host.json, then expo start
bun run build          # all enabled targets
bun run build:electron
bun run build:portable # Windows portable via electron-builder
bun run build:chrome
bun run build:android  # debug APK; prints adb install command; does not install
bun run build:android:release  # embeds web dist; bunx expo run:android --variant release
bun run verify:android # expo install --fix + expo-doctor (when android enabled)
bun run doctor
# Optional (when scaffolding with tooling):
bun run lint
bun run fmt
bun run check
```

## Targets

- **Web** — `apps/web` + `packages/ui` → `dist/web`
- **Desktop** — `apps/desktop` (electron-vite) → `dist/electron`
- **Browser** — `apps/browser` MV3 side panel → `dist/chrome` (load unpacked)
- **Mobile** — Expo SDK 58 WebView (`apps/mobile/`). URL mode: run `bun run dev:web` + `bun run dev:android` (auto LAN IP, cleartext HTTP allowed). Release / bundle mode embeds `web-dist` in the APK (`file://` by default; optional `android.staticServer` for loopback SPA on macOS/Linux hosts).

Config: `magic-pwa.config.ts`
