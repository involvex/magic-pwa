import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  serializeConfig,
  type MagicPwaConfig,
  type TargetFlags,
  logger,
} from "@involvex/magic-pwa-core";
import { copyDir, ensureDir, pathExists, writeText } from "../utils/fs";
import { applyTokens, tokensFromConfig } from "./tokens";
import { buildExpoPackageJson, buildPackageJson } from "./package-json";
import { renderElectronBuilderYml } from "../builders/electron-builder-yml";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function templatesRoot(): string {
  return path.resolve(__dirname, "../../templates");
}

export type CreateOptions = {
  name: string;
  directory: string;
  config: MagicPwaConfig;
};

function shouldIncludePath(relativePath: string, targets: TargetFlags): boolean {
  const normalized = relativePath.replaceAll("\\", "/");

  if (!targets.electron) {
    if (
      normalized === "src/main" ||
      normalized.startsWith("src/main/") ||
      normalized === "src/preload" ||
      normalized.startsWith("src/preload/") ||
      normalized === "electron.vite.config.ts" ||
      normalized === "electron-builder.yml"
    ) {
      return false;
    }
  }

  if (!targets.chrome) {
    if (
      normalized === "chrome" ||
      normalized.startsWith("chrome/") ||
      normalized === "vite.chrome.config.ts"
    ) {
      return false;
    }
  }

  if (
    !targets.android &&
    (normalized === "expo-android" || normalized.startsWith("expo-android/"))
  ) {
    return false;
  }

  if (!targets.web && normalized === "vite.web.config.ts") {
    // keep web config if android needs the web dist; only skip when both off
    if (!targets.android) return false;
  }

  return true;
}

export async function createProject(options: CreateOptions): Promise<string[]> {
  const { directory, config } = options;
  if (await pathExists(directory)) {
    throw new Error(`Directory already exists: ${directory}`);
  }

  await ensureDir(directory);
  const tokens = tokensFromConfig(config);
  const sharedRoot = path.join(templatesRoot(), "shared");
  const variantRoot = path.join(templatesRoot(), "variants", config.template);

  const written: string[] = [];

  const copyOpts = {
    rename: (name: string) => (name === "_gitignore" ? ".gitignore" : name),
    transform: (_rel: string, contents: string) => applyTokens(contents, tokens),
    filter: (rel: string) => shouldIncludePath(rel, config.targets),
  };

  written.push(...(await copyDir(sharedRoot, directory, copyOpts)));

  if (await pathExists(variantRoot)) {
    written.push(...(await copyDir(variantRoot, directory, copyOpts)));
  }

  await writeText(path.join(directory, "magic-pwa.config.ts"), serializeConfig(config));
  written.push("magic-pwa.config.ts");

  const pkg = buildPackageJson(config);
  await writeText(path.join(directory, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);
  written.push("package.json");

  if (config.targets.electron) {
    const yml = renderElectronBuilderYml(config);
    await writeText(path.join(directory, "electron-builder.yml"), yml);
    written.push("electron-builder.yml");
  }

  if (config.targets.android) {
    const expoPkg = buildExpoPackageJson(config);
    await writeText(
      path.join(directory, "expo-android", "package.json"),
      `${JSON.stringify(expoPkg, null, 2)}\n`,
    );
    written.push("expo-android/package.json");

    const magicJson = {
      name: config.name,
      appId: config.appId,
      version: config.version,
      mode: config.android.mode,
      url: config.android.url ?? null,
      statusBarStyle: config.android.statusBarStyle,
      enableHaptics: config.android.enableHaptics,
      themeColor: config.pwa.themeColor,
      backgroundColor: config.pwa.backgroundColor,
    };
    await writeText(
      path.join(directory, "expo-android", "magic.config.json"),
      `${JSON.stringify(magicJson, null, 2)}\n`,
    );
    written.push("expo-android/magic.config.json");
  }

  logger.success(`Created ${config.slug} in ${directory}`);
  return written;
}

export function listScaffoldFiles(targets: TargetFlags, template: string): string[] {
  const files = [
    "src/renderer/index.html",
    "src/renderer/src/main.tsx",
    "src/renderer/src/App.tsx",
    "src/renderer/src/lib/platform.ts",
    "src/renderer/src/lib/bridge.ts",
    "src/renderer/src/styles.css",
    "tsconfig.json",
    "tsconfig.web.json",
    "_gitignore",
    "README.md",
  ];

  if (targets.web || targets.android) {
    files.push("vite.web.config.ts");
  }
  if (targets.electron) {
    files.push(
      "src/main/index.ts",
      "src/preload/index.ts",
      "electron.vite.config.ts",
      "electron-builder.yml",
      "tsconfig.node.json",
    );
  }
  if (targets.chrome) {
    files.push("chrome/manifest.json", "chrome/background.ts", "vite.chrome.config.ts");
  }
  if (targets.android) {
    files.push(
      "expo-android/App.tsx",
      "expo-android/resolve-pwa-url.ts",
      "expo-android/app.json",
      "expo-android/index.js",
    );
  }
  if (template === "basic") {
    files.push("src/renderer/src/components/PlatformPanel.tsx");
  }

  return files;
}
