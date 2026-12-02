import path from "node:path";
import { pathToFileURL } from "node:url";
import { MagicPwaConfigSchema, type MagicPwaConfig, logger } from "@involvex/magic-pwa-core";
import { pathExists } from "./fs";

export async function loadProjectConfig(projectRoot = process.cwd()): Promise<MagicPwaConfig> {
  const configPath = path.join(projectRoot, "magic-pwa.config.ts");
  if (!(await pathExists(configPath))) {
    throw new Error(`No magic-pwa.config.ts found in ${projectRoot}`);
  }

  const mod = await import(`${pathToFileURL(configPath).href}?t=${Date.now()}`);
  const config = MagicPwaConfigSchema.parse(mod.default ?? mod.config);
  return config;
}

export async function findProjectRoot(start = process.cwd()): Promise<string> {
  let current = path.resolve(start);
  for (;;) {
    if (await pathExists(path.join(current, "magic-pwa.config.ts"))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      throw new Error("Could not find magic-pwa.config.ts in this directory tree");
    }
    current = parent;
  }
}

export function printConfigSummary(config: MagicPwaConfig): void {
  const enabled = Object.entries(config.targets)
    .filter(([, on]) => on)
    .map(([name]) => name)
    .join(", ");
  logger.info(`${config.name} (${config.slug}) — targets: ${enabled || "none"}`);
}
