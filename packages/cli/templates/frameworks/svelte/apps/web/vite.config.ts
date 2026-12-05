import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { VitePWA } from "vite-plugin-pwa";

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
      includeAssets: ["favicon.svg", "pwa-192.png", "pwa-512.png", "robots.txt", "sitemap.xml"],
      manifest: {
        name: "{{APP_NAME}}",
        short_name: "{{APP_SLUG}}",
        description: "{{APP_DESCRIPTION}}",
        start_url: "/",
        display: "standalone",
        theme_color: "{{THEME_COLOR}}",
        background_color: "{{BACKGROUND_COLOR}}",
        icons: [
          {
            src: "favicon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any",
          },
          {
            src: "pwa-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any maskable",
          },
          {
            src: "pwa-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
      },
    }),
  ],
  build: {
    outDir: resolve(repoRoot, "dist/web"),
    emptyOutDir: true,
  },
});
