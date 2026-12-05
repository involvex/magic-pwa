import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { execBinary, type PackageManager, runWorkspaceScript } from "../utils/package-manager";
import { resolveTemplateLayers, type UiFramework } from "./template-map";

/** Match Expo SDK 58 `expo install --check` (apps/mobile). */
export const EXPO_TYPESCRIPT = "~6.0.3";
/** Default TS for non-Expo packages in the scaffold. */
export const SCAFFOLD_TYPESCRIPT = "^5.9.3";

let cachedCliVersion: string | undefined;

export function cliPackageVersion(): string {
  if (!cachedCliVersion) {
    const pkgPath = join(dirname(fileURLToPath(import.meta.url)), "../../package.json");
    cachedCliVersion = (JSON.parse(readFileSync(pkgPath, "utf8")) as { version: string }).version;
  }
  return cachedCliVersion;
}

export function workspacePackageName(slug: string, name: string): string {
  return `@${slug}/${name}`;
}

function frameworkRuntimeDeps(framework: UiFramework): Record<string, string> {
  if (framework === "react") {
    return {
      react: "^19.3.0",
      "react-dom": "^19.3.0",
    };
  }
  if (framework === "vue") {
    return { vue: "^3.5.13" };
  }
  return { svelte: "^5.46.4" };
}

function frameworkDevDeps(framework: UiFramework): Record<string, string> {
  if (framework === "react") {
    return {
      "@types/react": "^19.1.2",
      "@types/react-dom": "^19.1.2",
      "@vitejs/plugin-react": "^6.3.1",
    };
  }
  if (framework === "vue") {
    return { "@vitejs/plugin-vue": "^6.1.1" };
  }
  return { "@sveltejs/vite-plugin-svelte": "^7.3.2" };
}

export type ToolingScripts = {
  lint: string;
  "lint:fix": string;
  fmt: string;
  "fmt:check": string;
  check: string;
};

export const TOOLING_SCRIPTS: ToolingScripts = {
  lint: "bun lint --no-script",
  "lint:fix": "bun lint --no-script --fix",
  fmt: "bun fmt --no-script",
  "fmt:check": "bun fmt --no-script --check",
  check: "bun check --no-script -b",
};

export function buildRootPackageJson(
  config: MagicPwaConfig,
  options: { tooling?: boolean; packageManager?: PackageManager } = {},
): Record<string, unknown> {
  const pm = options.packageManager ?? "bun";
  const scripts: Record<string, string> = {
    doctor: "magic-pwa doctor",
    build: "magic-pwa build",
  };

  if (config.targets.electron) {
    scripts.dev = runWorkspaceScript(pm, "apps/desktop", "dev");
    scripts["build:electron"] = "magic-pwa build electron";
    scripts["build:portable"] = "magic-pwa build electron --portable";
  } else if (config.targets.web) {
    scripts.dev = runWorkspaceScript(pm, "apps/web", "dev");
  }

  if (config.targets.web) {
    scripts["dev:web"] = runWorkspaceScript(pm, "apps/web", "dev");
    scripts["build:web"] = "magic-pwa build web";
  }

  if (config.targets.chrome) {
    scripts["build:chrome"] = "magic-pwa build chrome";
  }

  if (config.targets.android) {
    scripts["dev:android"] = "magic-pwa dev android";
    scripts["build:android"] = "magic-pwa build android";
    scripts["build:android:release"] = "magic-pwa build android --release";
    scripts["verify:android"] = runWorkspaceScript(pm, "apps/mobile", "verify");
  }

  // Bun built-in lint/fmt/check — only meaningful when the project uses Bun
  if (options.tooling && pm === "bun") {
    Object.assign(scripts, TOOLING_SCRIPTS);
  }

  const pkg: Record<string, unknown> = {
    name: config.slug,
    version: config.version,
    private: true,
    description: config.description,
    author: config.author,
    license: "MIT",
    type: "module",
    workspaces: ["apps/*", "packages/*"],
    scripts,
    devDependencies: {
      // Pin to the creating CLI so scaffolds get a matching builder (not a stale ^0.2.0)
      "@involvex/magic-pwa": `^${cliPackageVersion()}`,
      // When Android is on, match Expo's expected TS so workspace hoist satisfies expo-doctor
      typescript: config.targets.android ? EXPO_TYPESCRIPT : SCAFFOLD_TYPESCRIPT,
    },
  };

  if (config.targets.electron && pm === "bun") {
    // Bun only runs electron's download script when the package is trusted
    pkg.trustedDependencies = ["electron", "electron-winstaller"];
  }

  return pkg;
}

export function buildUiPackageJson(config: MagicPwaConfig): Record<string, unknown> {
  const { framework } = resolveTemplateLayers(config.template);
  return {
    name: workspacePackageName(config.slug, "ui"),
    version: config.version,
    private: true,
    type: "module",
    dependencies: frameworkRuntimeDeps(framework),
    devDependencies: {
      typescript: SCAFFOLD_TYPESCRIPT,
    },
  };
}

export function buildWebPackageJson(config: MagicPwaConfig): Record<string, unknown> {
  const { framework } = resolveTemplateLayers(config.template);
  return {
    name: workspacePackageName(config.slug, "web"),
    version: config.version,
    private: true,
    type: "module",
    scripts: {
      dev: "vite --config vite.config.ts --host",
      build: "vite build --config vite.config.ts",
    },
    dependencies: {
      [workspacePackageName(config.slug, "ui")]: "workspace:*",
    },
    devDependencies: {
      ...frameworkDevDeps(framework),
      vite: "^8.4.1",
      "vite-plugin-pwa": "^2.0.0",
      typescript: SCAFFOLD_TYPESCRIPT,
    },
  };
}

export function buildDesktopPackageJson(config: MagicPwaConfig): Record<string, unknown> {
  const { framework } = resolveTemplateLayers(config.template);
  return {
    name: workspacePackageName(config.slug, "desktop"),
    version: config.version,
    private: true,
    description: config.description,
    author: config.author,
    type: "module",
    main: "./out/main/index.js",
    scripts: {
      // Bun skips electron's postinstall unless trusted — ensure the binary is present
      postinstall: "node node_modules/electron/install.js",
      dev: "electron-vite dev",
      build: "electron-vite build",
    },
    dependencies: {
      [workspacePackageName(config.slug, "ui")]: "workspace:*",
      "@electron-toolkit/preload": "^3.0.2",
      "@electron-toolkit/utils": "^4.0.0",
    },
    devDependencies: {
      ...frameworkDevDeps(framework),
      electron: "^45.6.0",
      "electron-builder": "^26.18.0",
      "electron-vite": "^6.0.0",
      typescript: SCAFFOLD_TYPESCRIPT,
    },
  };
}

export function buildBrowserPackageJson(config: MagicPwaConfig): Record<string, unknown> {
  const { framework } = resolveTemplateLayers(config.template);
  return {
    name: workspacePackageName(config.slug, "browser"),
    version: config.version,
    private: true,
    type: "module",
    scripts: {
      build: "vite build --config vite.config.ts",
    },
    dependencies: {
      [workspacePackageName(config.slug, "ui")]: "workspace:*",
    },
    devDependencies: {
      ...frameworkDevDeps(framework),
      vite: "^8.4.1",
      typescript: SCAFFOLD_TYPESCRIPT,
    },
  };
}

/** @deprecated Use buildRootPackageJson — kept for transitional imports */
export function buildPackageJson(config: MagicPwaConfig): Record<string, unknown> {
  return buildRootPackageJson(config);
}

export function buildExpoPackageJson(config: MagicPwaConfig): Record<string, unknown> {
  return buildMobilePackageJson(config);
}

export function buildMobilePackageJson(
  config: MagicPwaConfig,
  options: { packageManager?: PackageManager } = {},
): Record<string, unknown> {
  const pm = options.packageManager ?? "bun";
  const x = execBinary(pm);
  const dependencies: Record<string, string> = {
    expo: "~58.1.1",
    // Cleartext HTTP for LAN URL mode — via plugin, not android.usesCleartextTraffic (invalid in Expo schema)
    "expo-build-properties": "~58.0.12",
    "expo-constants": "~58.0.16",
    "expo-haptics": "~58.0.8",
    "expo-status-bar": "~58.0.5",
    // Required for app.json userInterfaceStyle on Android (Expo warning otherwise)
    "expo-system-ui": "~58.0.7",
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
    name: workspacePackageName(config.slug, "mobile"),
    version: config.version,
    private: true,
    description: `${config.description} (Expo Android)`,
    author: config.author,
    main: "index.js",
    scripts: {
      start: "expo start",
      android: "expo run:android",
      "android:release": "expo run:android --variant release",
      prebuild: "expo prebuild --platform android",
      verify: `${x} expo install --fix && ${x} expo-doctor --verbose`,
    },
    dependencies,
    devDependencies: {
      "@types/react": "^19.1.1",
      typescript: EXPO_TYPESCRIPT,
    },
  };
}

export function renderBunfigToml(): string {
  return `[lint]
ignorePatterns = ["dist/**", "out/**", "apps/mobile/android/**", "apps/mobile/.expo/**"]

[fmt]
printWidth = 100
ignorePatterns = ["dist/**", "out/**", "bun.lock", "apps/mobile/android/**", "apps/mobile/.expo/**"]
`;
}
