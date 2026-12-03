import { mkdir, readFile, writeFile, cp } from "node:fs/promises";
import path from "node:path";
import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { logger } from "@involvex/magic-pwa-core";
import { planViteBuild, runCommand, type SpawnPlan } from "../utils/spawn";
import { pathExists } from "../utils/fs";

export function browserAppRoot(projectRoot: string): string {
  return path.join(projectRoot, "apps", "browser");
}

export function planChromeViteBuild(projectRoot: string): SpawnPlan {
  return planViteBuild(browserAppRoot(projectRoot), "vite.config.ts", projectRoot);
}

export async function buildChrome(projectRoot: string, config: MagicPwaConfig): Promise<void> {
  logger.step("Building Chrome MV3 extension…");
  await runCommand(planChromeViteBuild(projectRoot));

  const outDir = path.join(projectRoot, config.chrome.outDir);
  await mkdir(outDir, { recursive: true });

  const manifestSrc = path.join(browserAppRoot(projectRoot), "manifest.json");
  const manifestRaw = await readFile(manifestSrc, "utf8");
  const manifest = JSON.parse(manifestRaw) as Record<string, unknown>;

  manifest.name = config.name;
  manifest.version = config.version;
  manifest.permissions = config.chrome.permissions;
  manifest.host_permissions = config.chrome.hostPermissions;
  manifest.manifest_version = 3;

  await writeFile(path.join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

  // Copy icons if present
  const iconsDir = path.join(browserAppRoot(projectRoot), "icons");
  if (await pathExists(iconsDir)) {
    await cp(iconsDir, path.join(outDir, "icons"), { recursive: true });
  }

  logger.success(`Chrome build → ${config.chrome.outDir}`);
  logger.dim("Load unpacked extension from that folder in chrome://extensions");
}
