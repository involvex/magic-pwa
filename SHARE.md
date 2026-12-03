# Share draft (do not post yet)

Ready to announce when you want — CLI is on npm and the agent skill installs from GitHub.
**Do not auto-post.** Copy/adapt manually to X, Discord, etc.

---

**Magic-PWA** — scaffold one PWA (React, Vue, or Svelte), ship it to Web, Electron, Chrome (MV3), and Android (Expo WebView).

```bash
bunx @involvex/magic-pwa create my-app --template basic
# or: --template blank | vue | vue-blank | svelte | svelte-blank

npx skills add https://github.com/involvex/magic-pwa.git
```

- Bun CLI + `defineConfig` (`@involvex/magic-pwa` on npm)
- electron-vite + electron-builder (`build:portable` on Windows)
- Android: Expo shell; URL mode for Expo Go, bundle mode for APK — prints `adb install`, you run it

Repo: https://github.com/involvex/magic-pwa  
npm: https://www.npmjs.com/package/@involvex/magic-pwa  
Releases: https://github.com/involvex/magic-pwa/releases
