import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { pwaIncludeAssets, pwaManifest, pwaWorkbox } from "./pwa-config";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const uiRoot = resolve(repoRoot, "packages/ui");

export default defineConfig({
  root: uiRoot,
  base: "/magic-pwa/demo/",
  // Listen on LAN so Expo Android URL mode can reach the PWA from a device/emulator
  server: {
    host: true,
    port: 5173,
  },
  plugins: [
    react(),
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
