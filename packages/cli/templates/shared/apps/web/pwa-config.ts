import type { ManifestOptions, VitePWAOptions } from "vite-plugin-pwa";

/** Shared PWA manifest + Workbox options (token placeholders replaced at scaffold time). */
export const pwaIncludeAssets = [
  "favicon.svg",
  "pwa-48.png",
  "pwa-96.png",
  "pwa-128.png",
  "pwa-192.png",
  "pwa-256.png",
  "pwa-512.png",
  "pwa-192-maskable.png",
  "pwa-512-maskable.png",
  "screenshot-wide.png",
  "screenshot-narrow.png",
  "offline.html",
  "privacy.html",
  "robots.txt",
  "sitemap.xml",
] as const;

export const pwaManifest: ManifestOptions = {
  id: "/",
  lang: "en",
  name: "{{APP_NAME}}",
  short_name: "{{APP_SLUG}}",
  description: "{{APP_DESCRIPTION}}",
  start_url: "./",
  scope: "./",
  display: "standalone",
  orientation: "any",
  theme_color: "{{THEME_COLOR}}",
  background_color: "{{BACKGROUND_COLOR}}",
  categories: ["productivity", "utilities"],
  icons: [
    {
      src: "pwa-48.png",
      sizes: "48x48",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "pwa-96.png",
      sizes: "96x96",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "pwa-128.png",
      sizes: "128x128",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "pwa-192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "pwa-256.png",
      sizes: "256x256",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "pwa-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "pwa-192-maskable.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "maskable",
    },
    {
      src: "pwa-512-maskable.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
  screenshots: [
    {
      src: "screenshot-wide.png",
      sizes: "1280x720",
      type: "image/png",
      form_factor: "wide",
      label: "{{APP_NAME}} on desktop",
    },
    {
      src: "screenshot-narrow.png",
      sizes: "720x1280",
      type: "image/png",
      form_factor: "narrow",
      label: "{{APP_NAME}} on mobile",
    },
  ],
  shortcuts: [
    {
      name: "Home",
      short_name: "Home",
      url: "./",
      icons: [{ src: "pwa-192.png", sizes: "192x192", type: "image/png" }],
    },
    {
      name: "Settings",
      short_name: "Settings",
      url: "./index.html#/settings",
      icons: [{ src: "pwa-192.png", sizes: "192x192", type: "image/png" }],
    },
  ],
};

export const pwaWorkbox: NonNullable<VitePWAOptions["workbox"]> = {
  globPatterns: ["**/*.{js,css,html,ico,png,svg,webmanifest,woff2}"],
  navigateFallback: "offline.html",
  navigateFallbackDenylist: [/privacy\.html$/],
};