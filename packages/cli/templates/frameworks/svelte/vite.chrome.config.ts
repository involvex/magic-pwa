import { resolve } from "node:path";
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  root: resolve("src/renderer"),
  base: "./",
  plugins: [svelte()],
  build: {
    outDir: resolve("dist/chrome"),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        sidepanel: resolve("src/renderer/index.html"),
        background: resolve("chrome/background.ts"),
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === "background" ? "background.js" : "assets/[name]-[hash].js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
});
