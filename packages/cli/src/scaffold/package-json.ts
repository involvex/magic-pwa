import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { resolveTemplateLayers } from "./template-map";

export function buildPackageJson(config: MagicPwaConfig): Record<string, unknown> {
  const scripts: Record<string, string> = {
    doctor: "magic-pwa doctor",
  };

  if (config.targets.electron) {
    scripts.dev = "electron-vite dev";
    scripts["build:electron"] = "magic-pwa build electron";
    scripts["build:portable"] = "magic-pwa build electron --portable";
    // Bun skips electron's postinstall unless trusted — ensure the binary is present
    scripts.postinstall = "node node_modules/electron/install.js";
  } else if (config.targets.web) {
    scripts.dev = "vite --config vite.web.config.ts --host";
  }

  if (config.targets.web) {
    scripts["dev:web"] = "vite --config vite.web.config.ts --host";
    scripts["build:web"] = "magic-pwa build web";
  }

  if (config.targets.chrome) {
    scripts["build:chrome"] = "magic-pwa build chrome";
  }

  if (config.targets.android) {
    scripts["dev:android"] = "bun run --cwd expo-android start";
    scripts["build:android"] = "magic-pwa build android";
  }

  scripts.build = "magic-pwa build";

  const { framework } = resolveTemplateLayers(config.template);
  const dependencies: Record<string, string> = {};
  const devDependencies: Record<string, string> = {
    "@involvex/magic-pwa": "^0.2.0",
    // Expo SDK 58 still ships with TypeScript 5.x tooling
    typescript: "^5.9.3",
    vite: "^8.4.1",
    "vite-plugin-pwa": "^2.0.0",
  };

  if (framework === "react") {
    dependencies.react = "^19.3.0";
    dependencies["react-dom"] = "^19.3.0";
    // Align with Expo SDK 58 (react-native 0.88) when android workspace is enabled
    devDependencies["@types/react"] = "^19.1.2";
    devDependencies["@types/react-dom"] = "^19.1.2";
    devDependencies["@vitejs/plugin-react"] = "^6.3.1";
  } else if (framework === "vue") {
    dependencies.vue = "^3.5.13";
    devDependencies["@vitejs/plugin-vue"] = "^6.1.1";
  } else {
    dependencies.svelte = "^5.46.4";
    devDependencies["@sveltejs/vite-plugin-svelte"] = "^7.3.2";
  }

  if (config.targets.electron) {
    dependencies["@electron-toolkit/preload"] = "^3.0.2";
    dependencies["@electron-toolkit/utils"] = "^4.0.0";
    devDependencies.electron = "^45.6.0";
    devDependencies["electron-builder"] = "^26.18.0";
    devDependencies["electron-vite"] = "^6.0.0";
  }

  const pkg: Record<string, unknown> = {
    name: config.slug,
    version: config.version,
    private: true,
    description: config.description,
    author: config.author,
    type: "module",
    scripts,
    dependencies,
    devDependencies,
  };

  if (config.targets.android) {
    // One `bun install` at the app root also installs expo-android
    pkg.workspaces = ["expo-android"];
  }

  if (config.targets.electron) {
    pkg.main = "./out/main/index.js";
    // Bun only runs electron's download script when the package is trusted
    pkg.trustedDependencies = ["electron"];
  }

  return pkg;
}

export function buildExpoPackageJson(config: MagicPwaConfig): Record<string, unknown> {
  const dependencies: Record<string, string> = {
    expo: "~58.1.1",
    "expo-constants": "~58.0.16",
    "expo-haptics": "~58.0.8",
    "expo-status-bar": "~58.0.5",
    react: "19.3.0",
    "react-native": "0.88.1",
    "react-native-safe-area-context": "~5.11.1",
    "react-native-webview": "14.0.1",
  };

  // Optional loopback server for bundle-mode SPA routing (not Windows-host friendly)
  if (config.android.staticServer) {
    dependencies["@dr.pogodin/react-native-fs"] = "^2.41.0";
    dependencies["@dr.pogodin/react-native-static-server"] = "^0.28.1";
  }

  return {
    name: `${config.slug}-android`,
    version: config.version,
    private: true,
    description: `${config.description} (Expo Android)`,
    author: config.author,
    main: "index.js",
    scripts: {
      start: "expo start",
      android: "expo run:android",
      prebuild: "expo prebuild --platform android",
    },
    dependencies,
    devDependencies: {
      "@types/react": "^19.1.1",
      typescript: "^5.9.3",
    },
  };
}
