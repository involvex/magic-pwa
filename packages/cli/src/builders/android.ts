import { cp, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { logger } from "@involvex/magic-pwa-core";
import { pathExists } from "../utils/fs";
import {
  planExpoPrebuild,
  planExpoRunAndroidRelease,
  planGradleAssemble,
  runCommand,
  type SpawnPlan,
} from "../utils/spawn";
import { inlineWebDistForFileUri } from "./inline-web-dist";
import { buildWeb } from "./web";

export const MOBILE_APP_DIR = "apps/mobile";

export function mobileAppRoot(projectRoot: string): string {
  return path.join(projectRoot, "apps", "mobile");
}

export function planAndroidBundleSteps(projectRoot: string): {
  prebuild: SpawnPlan;
  assemble: SpawnPlan;
} {
  return {
    prebuild: planExpoPrebuild(projectRoot, MOBILE_APP_DIR),
    assemble: planGradleAssemble(mobileAppRoot(projectRoot)),
  };
}

async function writeExpoMagicConfig(projectRoot: string, config: MagicPwaConfig): Promise<void> {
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
  await writeFile(
    path.join(mobileAppRoot(projectRoot), "magic.config.json"),
    `${JSON.stringify(magicJson, null, 2)}\n`,
  );
}

async function copyWebDistIntoMobile(
  projectRoot: string,
  config: MagicPwaConfig,
  expoDir: string,
): Promise<void> {
  const webDist = path.join(projectRoot, config.pwa.outDir);
  const target = path.join(expoDir, "web-dist");
  await mkdir(target, { recursive: true });
  await cp(webDist, target, { recursive: true });
  // file:// CORS blocks module scripts — inline entry JS/CSS for Android only.
  await inlineWebDistForFileUri(target);
  logger.success("Copied dist/web → apps/mobile/web-dist (inlined for file://)");
}

async function copyWebDistIntoAndroidAssets(expoDir: string): Promise<void> {
  const assetsTarget = path.join(expoDir, "android", "app", "src", "main", "assets", "web-dist");
  const webDist = path.join(expoDir, "web-dist");
  if (await pathExists(webDist)) {
    await mkdir(assetsTarget, { recursive: true });
    await cp(webDist, assetsTarget, { recursive: true });
    // Already inlined in apps/mobile/web-dist; keep assets copy identical.
    logger.success("Copied web-dist → android assets for packaging");
  }
}

function logBundleRuntimeHints(config: MagicPwaConfig): void {
  if (config.android.staticServer) {
    if (process.platform === "win32") {
      logger.warn(
        "android.staticServer is enabled but this host is Windows — native static-server builds for Android are unsupported here; the app will fall back to file:// unless you build on macOS/Linux.",
      );
    }
    logger.dim(
      "Bundle mode prefers loopback HTTP (SPA) via @dr.pogodin/react-native-static-server; falls back to file:///android_asset/web-dist.",
    );
  } else {
    logger.dim(
      "Bundle mode loads file:///android_asset/web-dist (Dev Client / installed APK; not Expo Go). Set android.staticServer for loopback SPA serving (macOS/Linux hosts).",
    );
  }
}

export async function buildAndroid(
  projectRoot: string,
  config: MagicPwaConfig,
  options: { release?: boolean } = {},
): Promise<void> {
  const release = Boolean(options.release);
  const expoDir = mobileAppRoot(projectRoot);
  if (!(await pathExists(expoDir))) {
    throw new Error("apps/mobile/ is missing. Re-run create with android enabled.");
  }

  await writeExpoMagicConfig(projectRoot, config);

  const embedWeb = release || config.android.mode === "bundle";
  if (embedWeb) {
    logger.step(
      release
        ? "Building web bundle for Android release (offline)…"
        : "Building web bundle for Expo (mode: bundle)…",
    );
    await buildWeb(projectRoot, config);
    await copyWebDistIntoMobile(projectRoot, config, expoDir);
  } else {
    logger.info(`Android URL mode — Expo will load ${config.android.url ?? "(no url set)"}`);
  }

  logger.step("Running expo prebuild (android)…");
  const plans = planAndroidBundleSteps(projectRoot);
  await runCommand(plans.prebuild);

  if (embedWeb) {
    await copyWebDistIntoAndroidAssets(expoDir);
  }

  const outDir = path.join(projectRoot, config.android.outDir);
  await mkdir(outDir, { recursive: true });

  if (release) {
    logger.step("Running expo run:android --variant release…");
    logger.dim("This builds, installs, and starts the release APK on a connected device/emulator.");
    await runCommand(planExpoRunAndroidRelease(projectRoot, MOBILE_APP_DIR));

    const apkPath = path.join(
      expoDir,
      "android",
      "app",
      "build",
      "outputs",
      "apk",
      "release",
      "app-release.apk",
    );
    if (await pathExists(apkPath)) {
      const dest = path.join(outDir, `${config.slug}-release.apk`);
      await cp(apkPath, dest);
      logger.success(`Android release APK → ${path.relative(projectRoot, dest)}`);
      logger.dim(`Re-install yourself later: adb install -r "${dest}"`);
    } else {
      logger.warn(`Release APK not found at ${apkPath}; check Expo / Gradle output`);
    }
    logBundleRuntimeHints({ ...config, android: { ...config.android, mode: "bundle" } });
    return;
  }

  logger.step("Assembling debug APK…");
  await runCommand(plans.assemble);

  const apkPath = path.join(
    expoDir,
    "android",
    "app",
    "build",
    "outputs",
    "apk",
    "debug",
    "app-debug.apk",
  );

  if (await pathExists(apkPath)) {
    const dest = path.join(outDir, `${config.slug}-debug.apk`);
    await cp(apkPath, dest);
    logger.success(`Android debug APK → ${path.relative(projectRoot, dest)}`);
    logger.dim(`Install yourself: adb install -r "${dest}"`);
  } else {
    logger.warn(`APK not found at ${apkPath}; check Gradle output`);
  }

  if (config.android.mode === "bundle") {
    logBundleRuntimeHints(config);
  }
}
