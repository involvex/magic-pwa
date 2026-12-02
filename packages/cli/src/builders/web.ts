import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { logger } from "@involvex/magic-pwa-core";
import { planViteBuild, runCommand, type SpawnPlan } from "../utils/spawn";

export function planWebBuild(projectRoot: string, _config: MagicPwaConfig): SpawnPlan {
  return planViteBuild(projectRoot, "vite.web.config.ts");
}

export async function buildWeb(projectRoot: string, config: MagicPwaConfig): Promise<void> {
  logger.step("Building web PWA…");
  await runCommand(planWebBuild(projectRoot, config));
  logger.success(`Web build → ${config.pwa.outDir}`);
}
