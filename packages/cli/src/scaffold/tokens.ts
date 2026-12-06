import type { MagicPwaConfig, PwaTemplate, ScaffoldTheme } from "@involvex/magic-pwa-core";
import { installCommand, type PackageManager, runScriptCommand } from "../utils/package-manager";

export type ScaffoldTokens = {
  APP_NAME: string;
  APP_SLUG: string;
  APP_ID: string;
  APP_DESCRIPTION: string;
  APP_AUTHOR: string;
  YEAR: string;
  TEMPLATE: PwaTemplate;
  ANDROID_PACKAGE: string;
  THEME: ScaffoldTheme;
  THEME_COLOR: string;
  BACKGROUND_COLOR: string;
  PM: PackageManager;
  PM_INSTALL: string;
  PM_RUN_DEV: string;
  PM_RUN_DEV_WEB: string;
  PM_RUN_DEV_ANDROID: string;
  PM_RUN_BUILD: string;
  PM_RUN_BUILD_ELECTRON: string;
  PM_RUN_BUILD_PORTABLE: string;
  PM_RUN_BUILD_CHROME: string;
  PM_RUN_BUILD_ANDROID: string;
  PM_RUN_BUILD_ANDROID_RELEASE: string;
  PM_RUN_VERIFY_ANDROID: string;
  PM_RUN_DOCTOR: string;
  PM_RUN_LINT: string;
  PM_RUN_FMT: string;
  PM_RUN_CHECK: string;
};

function inferTheme(config: MagicPwaConfig): ScaffoldTheme {
  const bg = config.pwa.backgroundColor.toLowerCase();
  if (bg === "#f8fafc" || bg === "#ffffff" || bg === "#fff") return "light";
  return "dark";
}

export function tokensFromConfig(
  config: MagicPwaConfig,
  packageManager: PackageManager = "bun",
  theme?: ScaffoldTheme,
): ScaffoldTokens {
  const resolvedTheme = theme ?? inferTheme(config);
  return {
    APP_NAME: config.name,
    APP_SLUG: config.slug,
    APP_ID: config.appId,
    APP_DESCRIPTION: config.description,
    APP_AUTHOR: config.author,
    YEAR: String(new Date().getFullYear()),
    TEMPLATE: config.template,
    ANDROID_PACKAGE: config.android.packageName,
    THEME: resolvedTheme,
    THEME_COLOR: config.pwa.themeColor,
    BACKGROUND_COLOR: config.pwa.backgroundColor,
    PM: packageManager,
    PM_INSTALL: installCommand(packageManager),
    PM_RUN_DEV: runScriptCommand(packageManager, "dev"),
    PM_RUN_DEV_WEB: runScriptCommand(packageManager, "dev:web"),
    PM_RUN_DEV_ANDROID: runScriptCommand(packageManager, "dev:android"),
    PM_RUN_BUILD: runScriptCommand(packageManager, "build"),
    PM_RUN_BUILD_ELECTRON: runScriptCommand(packageManager, "build:electron"),
    PM_RUN_BUILD_PORTABLE: runScriptCommand(packageManager, "build:portable"),
    PM_RUN_BUILD_CHROME: runScriptCommand(packageManager, "build:chrome"),
    PM_RUN_BUILD_ANDROID: runScriptCommand(packageManager, "build:android"),
    PM_RUN_BUILD_ANDROID_RELEASE: runScriptCommand(packageManager, "build:android:release"),
    PM_RUN_VERIFY_ANDROID: runScriptCommand(packageManager, "verify:android"),
    PM_RUN_DOCTOR: runScriptCommand(packageManager, "doctor"),
    PM_RUN_LINT: runScriptCommand(packageManager, "lint"),
    PM_RUN_FMT: runScriptCommand(packageManager, "fmt"),
    PM_RUN_CHECK: runScriptCommand(packageManager, "check"),
  };
}

export function applyTokens(input: string, tokens: ScaffoldTokens): string {
  return input
    .replaceAll("{{APP_NAME}}", tokens.APP_NAME)
    .replaceAll("{{APP_SLUG}}", tokens.APP_SLUG)
    .replaceAll("{{APP_ID}}", tokens.APP_ID)
    .replaceAll("{{APP_DESCRIPTION}}", tokens.APP_DESCRIPTION)
    .replaceAll("{{APP_AUTHOR}}", tokens.APP_AUTHOR)
    .replaceAll("{{YEAR}}", tokens.YEAR)
    .replaceAll("{{TEMPLATE}}", tokens.TEMPLATE)
    .replaceAll("{{ANDROID_PACKAGE}}", tokens.ANDROID_PACKAGE)
    .replaceAll("{{THEME}}", tokens.THEME)
    .replaceAll("{{THEME_COLOR}}", tokens.THEME_COLOR)
    .replaceAll("{{BACKGROUND_COLOR}}", tokens.BACKGROUND_COLOR)
    .replaceAll("{{PM}}", tokens.PM)
    .replaceAll("{{PM_INSTALL}}", tokens.PM_INSTALL)
    .replaceAll("{{PM_RUN_DEV}}", tokens.PM_RUN_DEV)
    .replaceAll("{{PM_RUN_DEV_WEB}}", tokens.PM_RUN_DEV_WEB)
    .replaceAll("{{PM_RUN_DEV_ANDROID}}", tokens.PM_RUN_DEV_ANDROID)
    .replaceAll("{{PM_RUN_BUILD}}", tokens.PM_RUN_BUILD)
    .replaceAll("{{PM_RUN_BUILD_ELECTRON}}", tokens.PM_RUN_BUILD_ELECTRON)
    .replaceAll("{{PM_RUN_BUILD_PORTABLE}}", tokens.PM_RUN_BUILD_PORTABLE)
    .replaceAll("{{PM_RUN_BUILD_CHROME}}", tokens.PM_RUN_BUILD_CHROME)
    .replaceAll("{{PM_RUN_BUILD_ANDROID}}", tokens.PM_RUN_BUILD_ANDROID)
    .replaceAll("{{PM_RUN_BUILD_ANDROID_RELEASE}}", tokens.PM_RUN_BUILD_ANDROID_RELEASE)
    .replaceAll("{{PM_RUN_VERIFY_ANDROID}}", tokens.PM_RUN_VERIFY_ANDROID)
    .replaceAll("{{PM_RUN_DOCTOR}}", tokens.PM_RUN_DOCTOR)
    .replaceAll("{{PM_RUN_LINT}}", tokens.PM_RUN_LINT)
    .replaceAll("{{PM_RUN_FMT}}", tokens.PM_RUN_FMT)
    .replaceAll("{{PM_RUN_CHECK}}", tokens.PM_RUN_CHECK);
}
