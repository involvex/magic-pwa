import { cp, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { logger } from "@involvex/magic-pwa-core";
import { pathExists } from "../utils/fs";
import { planExpoPrebuild, planGradleAssemble, runCommand, type SpawnPlan } from "../utils/spawn";
import { buildWeb } from "./web";

export function planAndroidBundleSteps(projectRoot: string): {
  prebuild: SpawnPlan;
  assemble: SpawnPlan;
} {
  return {
    prebuild: planExpoPrebuild(projectRoot, "expo-android"),
    assemble: planGradleAssemble(path.join(projectRoot, "expo-android")),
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
    themeColor: config.pwa.themeColor,
    backgroundColor: config.pwa.backgroundColor,
  };
  await writeFile(
    path.join(projectRoot, "expo-android", "magic.config.json"),
    `${JSON.stringify(magicJson, null, 2)}\n`,
  );
}

export async function buildAndroid(projectRoot: string, config: MagicPwaConfig): Promise<void> {
  const expoDir = path.join(projectRoot, "expo-android");
  if (!(await pathExists(expoDir))) {
    throw new Error("expo-android/ is missing. Re-run create with android enabled.");
  }

  await writeExpoMagicConfig(projectRoot, config);

  if (config.android.mode === "bundle") {
    logger.step("Building web bundle for Expo (mode: bundle)…");
    await buildWeb(projectRoot, config);

    const webDist = path.join(projectRoot, config.pwa.outDir);
    const target = path.join(expoDir, "web-dist");
    await mkdir(target, { recursive: true });
    await cp(webDist, target, { recursive: true });
    logger.success("Copied dist/web → expo-android/web-dist");
  } else {
    logger.info(`Android URL mode — Expo will load ${config.android.url ?? "(no url set)"}`);
  }

  logger.step("Running expo prebuild (android)…");
  const plans = planAndroidBundleSteps(projectRoot);
  await runCommand(plans.prebuild);

  if (config.android.mode === "bundle") {
    const assetsTarget = path.join(expoDir, "android", "app", "src", "main", "assets", "web-dist");
    const webDist = path.join(expoDir, "web-dist");
    if (await pathExists(webDist)) {
      await mkdir(assetsTarget, { recursive: true });
      await cp(webDist, assetsTarget, { recursive: true });
      logger.success("Copied web-dist → android assets for packaging");
    }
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

  const outDir = path.join(projectRoot, config.android.outDir);
  await mkdir(outDir, { recursive: true });
  if (await pathExists(apkPath)) {
    const dest = path.join(outDir, `${config.slug}-debug.apk`);
    await cp(apkPath, dest);
    logger.success(`Android debug APK → ${path.relative(projectRoot, dest)}`);
    logger.dim(`Install yourself: adb install -r "${dest}"`);
  } else {
    logger.warn(`APK not found at ${apkPath}; check Gradle output`);
  }

  if (config.android.mode === "bundle") {
    logger.dim(
      "Bundle mode loads file:///android_asset/web-dist (Dev Client / installed APK; not Expo Go).",
    );
  }
}
