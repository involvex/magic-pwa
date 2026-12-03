import { writeFile } from "node:fs/promises";
import path from "node:path";
import { logger } from "@involvex/magic-pwa-core";
import { mobileAppRoot } from "../builders/android";
import { findProjectRoot, loadProjectConfig } from "../utils/config-loader";
import { pathExists } from "../utils/fs";
import { resolveDevHostUrl } from "../utils/lan-host";
import { resolveLocalBin, runCommand } from "../utils/spawn";

export async function writeDevHostJson(mobileRoot: string, url: string | null): Promise<string> {
  const filePath = path.join(mobileRoot, "dev-host.json");
  await writeFile(filePath, `${JSON.stringify({ url }, null, 2)}\n`);
  return filePath;
}

export async function devCommand(argv: string[]): Promise<void> {
  const target = argv[0] ?? null;
  if (target !== "android") {
    throw new Error("Usage: magic-pwa dev android");
  }

  const projectRoot = await findProjectRoot();
  const config = await loadProjectConfig(projectRoot);
  if (!config.targets.android) {
    throw new Error("Android target is disabled in magic-pwa.config.ts");
  }

  const expoDir = mobileAppRoot(projectRoot);
  if (!(await pathExists(expoDir))) {
    throw new Error("apps/mobile/ is missing. Re-run create with android enabled.");
  }

  const resolved = await resolveDevHostUrl({
    configuredUrl: config.android.url ?? "http://localhost:5173",
  });

  await writeDevHostJson(expoDir, resolved.url);
  if (resolved.url && !resolved.usedConfigured) {
    logger.success(`Android URL mode → ${resolved.url} (auto LAN)`);
  } else if (resolved.url) {
    logger.info(`Android URL mode → ${resolved.url}`);
  }

  if (!resolved.portOpen) {
    logger.warn(
      "Nothing is accepting connections on the Vite port yet. Keep `bun run dev:web` running (listens on all interfaces).",
    );
  }

  logger.step("Starting Expo…");
  await runCommand({
    command: resolveLocalBin(expoDir, "expo", projectRoot),
    args: ["start"],
    cwd: expoDir,
  });
}
