import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { VitePWA } from "vite-plugin-pwa";
import { pwaIncludeAssets, pwaManifest, pwaWorkbox } from "./pwa-config";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const uiRoot = resolve(repoRoot, "packages/ui");

export default defineConfig({
  root: uiRoot,
  base: "./",
  // Listen on LAN so Expo Android URL mode can reach the PWA from a device/emulator
  server: {
    host: true,
    port: 5173,
  },
  plugins: [
    svelte(),
    VitePWA({
      registerType: "autoUpdate",
      // Inline so PWABuilder's HTML scraper finds navigator.serviceWorker.register
      // without relying on flaky Puppeteer detection.
      injectRegister: "inline",
      includeAssets: [...pwaIncludeAssets],
      manifest: pwaManifest,
      workbox: pwaWorkbox,
    }),
  ],
  build: {
    outDir: resolve(repoRoot, "dist/web"),
    emptyOutDir: true,
  },
});