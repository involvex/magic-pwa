import { logger, parseBuildArgs, resolveTargets, type BuildTarget } from "@involvex/magic-pwa-core";
import { findProjectRoot, loadProjectConfig, printConfigSummary } from "../utils/config-loader";
import { buildWeb } from "../builders/web";
import { buildElectron } from "../builders/electron";
import { buildChrome } from "../builders/chrome";
import { buildAndroid } from "../builders/android";

async function runTarget(
  target: BuildTarget,
  projectRoot: string,
  portable: boolean,
): Promise<void> {
  const config = await loadProjectConfig(projectRoot);

  switch (target) {
    case "web":
      await buildWeb(projectRoot, config);
      break;
    case "electron":
      await buildElectron(projectRoot, config, { portable });
      break;
    case "chrome":
      await buildChrome(projectRoot, config);
      break;
    case "android":
      await buildAndroid(projectRoot, config);
      break;
  }
}

export async function buildCommand(argv: string[]): Promise<void> {
  const { target, portable } = parseBuildArgs(argv);
  const projectRoot = await findProjectRoot();
  const config = await loadProjectConfig(projectRoot);
  printConfigSummary(config);

  if (portable && target && target !== "electron") {
    throw new Error("--portable is only valid with the electron target");
  }
  if (portable && !target) {
    // build all with portable only applies to electron when reached
  }

  const targets = resolveTargets(config, target);
  if (targets.length === 0) {
    throw new Error("No enabled targets to build");
  }

  for (const t of targets) {
    logger.step(`\n=== build ${t} ===`);
    await runTarget(t, projectRoot, portable && t === "electron");
  }

  logger.success("All requested builds finished");
}
