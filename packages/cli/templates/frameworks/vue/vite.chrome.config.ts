import { resolve } from "node:path";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  root: resolve("src/renderer"),
  base: "./",
  plugins: [vue()],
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
