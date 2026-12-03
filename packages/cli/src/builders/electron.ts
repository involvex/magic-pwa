import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { logger } from "@involvex/magic-pwa-core";
import { writeText } from "../utils/fs";
import {
  planElectronBuilder,
  planElectronViteBuild,
  runCommand,
  type SpawnPlan,
} from "../utils/spawn";
import { renderElectronBuilderYml } from "./electron-builder-yml";
import path from "node:path";

export function desktopAppRoot(projectRoot: string): string {
  return path.join(projectRoot, "apps", "desktop");
}

export function planElectronBuild(
  projectRoot: string,
  portable: boolean,
): { vite: SpawnPlan; builder: SpawnPlan } {
  const desktopRoot = desktopAppRoot(projectRoot);
  return {
    vite: planElectronViteBuild(desktopRoot, projectRoot),
    builder: planElectronBuilder(desktopRoot, { portable }, projectRoot),
  };
}

export async function buildElectron(
  projectRoot: string,
  config: MagicPwaConfig,
  options: { portable?: boolean } = {},
): Promise<void> {
  const desktopRoot = desktopAppRoot(projectRoot);
  logger.step("Writing electron-builder.yml from config…");
  await writeText(path.join(desktopRoot, "electron-builder.yml"), renderElectronBuilderYml(config));

  const plans = planElectronBuild(projectRoot, Boolean(options.portable));

  logger.step("Building electron-vite (main/preload/renderer)…");
  await runCommand(plans.vite);

  logger.step(
    options.portable
      ? "Packaging portable Windows build with electron-builder…"
      : "Packaging with electron-builder (platform defaults)…",
  );
  await runCommand(plans.builder);
  logger.success(`Electron build → ${config.electron.outDir}`);
}
