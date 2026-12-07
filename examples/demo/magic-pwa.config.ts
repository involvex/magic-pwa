import { defineConfig } from "@involvex/magic-pwa";

export default defineConfig({
  name: "Magic PWA Demo",
  slug: "demo",
  appId: "io.involvex.magicpwa.demo",
  description: "Hosted demo app for Magic-PWA PWABuilder packaging",
  author: "involvex",
  version: "0.1.0",
  template: "basic",
  targets: {
    web: true,
    electron: false,
    chrome: false,
    android: false,
  },
  pwa: {
    startUrl: "/",
    display: "standalone",
    themeColor: "#0f172a",
    backgroundColor: "#0f172a",
    outDir: "dist/web",
  },
  electron: {
    outDir: "dist/electron",
    windowTitle: "Magic PWA Demo",
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
  },
  chrome: {
    outDir: "dist/chrome",
    manifestVersion: 3,
    permissions: ["storage", "sidePanel"],
    hostPermissions: [],
  },
  android: {
    outDir: "dist/android",
    packageName: "io.involvex.magicpwa.demo",
    mode: "url",
    url: "http://localhost:5173",
    statusBarStyle: "light",
    enableHaptics: true,
    staticServer: false,
  },
});
