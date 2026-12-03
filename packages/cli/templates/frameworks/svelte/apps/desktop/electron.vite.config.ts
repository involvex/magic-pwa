import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, externalizeDepsPlugin } from "electron-vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const uiRoot = resolve(repoRoot, "packages/ui");

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
  },
  renderer: {
    root: uiRoot,
    build: {
      rollupOptions: {
        input: {
          index: resolve(uiRoot, "index.html"),
        },
      },
    },
    plugins: [svelte()],
  },
});
