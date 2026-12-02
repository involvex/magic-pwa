import type { MagicPwaConfig } from "@involvex/magic-pwa-core";

export function buildPackageJson(config: MagicPwaConfig): Record<string, unknown> {
  const scripts: Record<string, string> = {
    doctor: "magic-pwa doctor",
  };

  if (config.targets.electron) {
    scripts.dev = "electron-vite dev";
    scripts["build:electron"] = "magic-pwa build electron";
    scripts["build:portable"] = "magic-pwa build electron --portable";
  } else if (config.targets.web) {
    scripts.dev = "vite --config vite.web.config.ts";
  }

  if (config.targets.web) {
    scripts["dev:web"] = "vite --config vite.web.config.ts";
    scripts["build:web"] = "magic-pwa build web";
  }

  if (config.targets.chrome) {
    scripts["build:chrome"] = "magic-pwa build chrome";
  }

  if (config.targets.android) {
    scripts["dev:android"] = "cd expo-android && expo start";
    scripts["build:android"] = "magic-pwa build android";
  }

  scripts.build = "magic-pwa build";

  const dependencies: Record<string, string> = {
    react: "^19.1.0",
    "react-dom": "^19.1.0",
  };

  const devDependencies: Record<string, string> = {
    "@involvex/magic-pwa": "^0.1.0",
    "@types/react": "^19.1.2",
    "@types/react-dom": "^19.1.2",
    "@vitejs/plugin-react": "^4.4.1",
    typescript: "^5.9.3",
    vite: "^6.3.5",
    "vite-plugin-pwa": "^1.0.0",
  };

  if (config.targets.electron) {
    dependencies["@electron-toolkit/preload"] = "^3.0.2";
    dependencies["@electron-toolkit/utils"] = "^4.0.0";
    devDependencies.electron = "^35.2.1";
    devDependencies["electron-builder"] = "^26.0.12";
    devDependencies["electron-vite"] = "^3.1.0";
  }

  const pkg: Record<string, unknown> = {
    name: config.slug,
    version: config.version,
    private: true,
    type: "module",
    scripts,
    dependencies,
    devDependencies,
  };

  if (config.targets.electron) {
    pkg.main = "./out/main/index.js";
  }

  return pkg;
}

export function buildExpoPackageJson(config: MagicPwaConfig): Record<string, unknown> {
  return {
    name: `${config.slug}-android`,
    version: config.version,
    private: true,
    main: "index.js",
    scripts: {
      start: "expo start",
      android: "expo run:android",
      prebuild: "expo prebuild --platform android",
    },
    dependencies: {
      expo: "~53.0.9",
      "expo-haptics": "~14.1.4",
      "expo-status-bar": "~2.2.3",
      "expo-file-system": "~18.1.10",
      react: "19.0.0",
      "react-native": "0.79.2",
      "react-native-webview": "13.13.5",
      "@dr.pogodin/react-native-static-server": "^0.21.0",
    },
    devDependencies: {
      "@types/react": "~19.0.10",
      typescript: "^5.9.3",
    },
  };
}
