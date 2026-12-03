import path from "node:path";
import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { logger } from "@involvex/magic-pwa-core";
import { planViteBuild, runCommand, type SpawnPlan } from "../utils/spawn";

export function webAppRoot(projectRoot: string): string {
  return path.join(projectRoot, "apps", "web");
}

export function planWebBuild(projectRoot: string, _config: MagicPwaConfig): SpawnPlan {
  return planViteBuild(webAppRoot(projectRoot), "vite.config.ts", projectRoot);
}

export async function buildWeb(projectRoot: string, config: MagicPwaConfig): Promise<void> {
  logger.step("Building web PWA…");
  await runCommand(planWebBuild(projectRoot, config));
  logger.success(`Web build → ${config.pwa.outDir}`);
}
