import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  serializeConfig,
  type MagicPwaConfig,
  type PwaTemplate,
  type TargetFlags,
  logger,
} from "@involvex/magic-pwa-core";
import { copyDir, ensureDir, pathExists, writeText } from "../utils/fs";
import { applyTokens, tokensFromConfig } from "./tokens";
import {
  buildBrowserPackageJson,
  buildDesktopPackageJson,
  buildMobilePackageJson,
  buildRootPackageJson,
  buildUiPackageJson,
  buildWebPackageJson,
  renderBunfigToml,
} from "./package-json";
import { renderElectronBuilderYml } from "../builders/electron-builder-yml";
import { resolveTemplateLayers, type UiFramework } from "./template-map";
import type { PackageManager } from "../utils/package-manager";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function templatesRoot(): string {
  return path.resolve(__dirname, "../../templates");
}

export type CreateOptions = {
  name: string;
  directory: string;
  config: MagicPwaConfig;
  tooling?: boolean;
  packageManager?: PackageManager;
  theme?: import("@involvex/magic-pwa-core").ScaffoldTheme;
};

function shouldIncludePath(relativePath: string, targets: TargetFlags): boolean {
  const normalized = relativePath.replaceAll("\\", "/");

  if (!targets.electron) {
    if (
      normalized === "apps/desktop" ||
      normalized.startsWith("apps/desktop/") ||
      normalized === "electron-builder.yml"
    ) {
      return false;
    }
  }

  if (!targets.chrome) {
    if (normalized === "apps/browser" || normalized.startsWith("apps/browser/")) {
      return false;
    }
  }

  if (!targets.android && (normalized === "apps/mobile" || normalized.startsWith("apps/mobile/"))) {
    return false;
  }

  // apps/web is needed for web OR android (bundle builds web dist)
  if (!targets.web && !targets.android) {
    if (normalized === "apps/web" || normalized.startsWith("apps/web/")) {
      return false;
    }
  }

  return true;
}

async function writeJson(filePath: string, value: unknown): Promise<void> {
  await writeText(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

export async function createProject(options: CreateOptions): Promise<string[]> {
  const { directory, config, tooling = false, packageManager = "bun", theme } = options;
  // Bun-only lint/fmt/check — ignore tooling when another PM was chosen
  const useTooling = tooling && packageManager === "bun";
  if (await pathExists(directory)) {
    throw new Error(`Directory already exists: ${directory}`);
  }

  await ensureDir(directory);
  const tokens = tokensFromConfig(config, packageManager, theme);
  const layers = resolveTemplateLayers(config.template);
  const sharedRoot = path.join(templatesRoot(), "shared");
  const frameworkRoot = path.join(templatesRoot(), "frameworks", layers.framework);
  const variantRoot = path.join(templatesRoot(), "variants", layers.framework, layers.variant);

  const written: string[] = [];

  const copyOpts = {
    rename: (name: string) => (name === "_gitignore" ? ".gitignore" : name),
    transform: (_rel: string, contents: string) => applyTokens(contents, tokens),
    filter: (rel: string) => shouldIncludePath(rel, config.targets),
  };

  written.push(...(await copyDir(sharedRoot, directory, copyOpts)));
  written.push(...(await copyDir(frameworkRoot, directory, copyOpts)));

  if (await pathExists(variantRoot)) {
    written.push(...(await copyDir(variantRoot, directory, copyOpts)));
  }

  const rootTsconfig = {
    files: [] as string[],
    references: [
      ...(config.targets.electron ? [{ path: "./apps/desktop/tsconfig.node.json" }] : []),
      ...(config.targets.web || config.targets.android
        ? [{ path: "./apps/web/tsconfig.json" }]
        : []),
      ...(config.targets.chrome ? [{ path: "./apps/browser/tsconfig.json" }] : []),
      { path: "./packages/ui/tsconfig.json" },
    ],
  };
  await writeJson(path.join(directory, "tsconfig.json"), rootTsconfig);
  written.push("tsconfig.json");

  await writeText(path.join(directory, "magic-pwa.config.ts"), serializeConfig(config));
  written.push("magic-pwa.config.ts");

  const rootPkg = buildRootPackageJson(config, { tooling: useTooling, packageManager });
  await writeJson(path.join(directory, "package.json"), rootPkg);
  written.push("package.json");

  const uiPkg = buildUiPackageJson(config);
  await ensureDir(path.join(directory, "packages", "ui"));
  await writeJson(path.join(directory, "packages", "ui", "package.json"), uiPkg);
  written.push("packages/ui/package.json");

  if (config.targets.web || config.targets.android) {
    await ensureDir(path.join(directory, "apps", "web"));
    await writeJson(
      path.join(directory, "apps", "web", "package.json"),
      buildWebPackageJson(config),
    );
    written.push("apps/web/package.json");
  }

  if (config.targets.electron) {
    const yml = renderElectronBuilderYml(config);
    await writeText(path.join(directory, "apps", "desktop", "electron-builder.yml"), yml);
    written.push("apps/desktop/electron-builder.yml");

    await writeJson(
      path.join(directory, "apps", "desktop", "package.json"),
      buildDesktopPackageJson(config),
    );
    written.push("apps/desktop/package.json");
  }

  if (config.targets.chrome) {
    await writeJson(
      path.join(directory, "apps", "browser", "package.json"),
      buildBrowserPackageJson(config),
    );
    written.push("apps/browser/package.json");
  }

  if (config.targets.android) {
    await writeJson(
      path.join(directory, "apps", "mobile", "package.json"),
      buildMobilePackageJson(config, { packageManager }),
    );
    written.push("apps/mobile/package.json");

    const magicJson = {
      name: config.name,
      appId: config.appId,
      version: config.version,
      mode: config.android.mode,
      url: config.android.url ?? null,
      statusBarStyle: config.android.statusBarStyle,
      enableHaptics: config.android.enableHaptics,
      staticServer: config.android.staticServer,
      themeColor: config.pwa.themeColor,
      backgroundColor: config.pwa.backgroundColor,
    };
    await writeJson(path.join(directory, "apps", "mobile", "magic.config.json"), magicJson);
    written.push("apps/mobile/magic.config.json");
  }

  if (useTooling) {
    await writeText(path.join(directory, "bunfig.toml"), renderBunfigToml());
    written.push("bunfig.toml");
  }

  logger.success(`Created ${config.slug} in ${directory}`);
  return written;
}

function rendererEntry(framework: UiFramework): {
  main: string;
  app: string;
  panel?: string;
} {
  if (framework === "vue") {
    return {
      main: "packages/ui/src/main.ts",
      app: "packages/ui/src/App.vue",
      panel: "packages/ui/src/components/PlatformPanel.vue",
    };
  }
  if (framework === "svelte") {
    return {
      main: "packages/ui/src/main.ts",
      app: "packages/ui/src/App.svelte",
      panel: "packages/ui/src/components/PlatformPanel.svelte",
    };
  }
  return {
    main: "packages/ui/src/main.tsx",
    app: "packages/ui/src/App.tsx",
    panel: "packages/ui/src/components/PlatformPanel.tsx",
  };
}

export function listScaffoldFiles(targets: TargetFlags, template: PwaTemplate): string[] {
  const layers = resolveTemplateLayers(template);
  const entry = rendererEntry(layers.framework);
  const files = [
    "packages/ui/index.html",
    entry.main,
    entry.app,
    "packages/ui/src/lib/platform.ts",
    "packages/ui/src/lib/bridge.ts",
    "packages/ui/src/lib/theme.ts",
    "packages/ui/src/lib/hash-route.ts",
    "packages/ui/src/styles.css",
    "packages/ui/public/robots.txt",
    "packages/ui/public/sitemap.xml",
    "tsconfig.json",
    "packages/ui/tsconfig.json",
    "_gitignore",
    ".editorconfig",
    "LICENSE",
    "CONTRIBUTING.md",
    "README.md",
  ];

  if (layers.framework === "svelte") {
    files.push("packages/ui/svelte.config.js");
  }

  if (targets.web || targets.android) {
    files.push("apps/web/vite.config.ts");
  }
  if (targets.electron) {
    files.push(
      "apps/desktop/src/main/index.ts",
      "apps/desktop/src/preload/index.ts",
      "apps/desktop/electron.vite.config.ts",
      "apps/desktop/electron-builder.yml",
      "apps/desktop/tsconfig.node.json",
      "apps/desktop/build/icon.png",
      "apps/desktop/build/entitlements.mac.plist",
    );
  }
  if (targets.chrome) {
    files.push(
      "apps/browser/manifest.json",
      "apps/browser/background.ts",
      "apps/browser/vite.config.ts",
      "apps/browser/icons/icon-16.png",
      "apps/browser/icons/icon-48.png",
      "apps/browser/icons/icon-128.png",
    );
  }
  if (targets.android) {
    files.push(
      "apps/mobile/App.tsx",
      "apps/mobile/resolve-pwa-url.ts",
      "apps/mobile/load-mode.ts",
      "apps/mobile/start-bundle-uri.ts",
      "apps/mobile/dev-host.json",
      "apps/mobile/app.json",
      "apps/mobile/index.js",
    );
  }
  if (layers.variant === "basic" && entry.panel) {
    files.push(entry.panel);
  }

  return files;
}
