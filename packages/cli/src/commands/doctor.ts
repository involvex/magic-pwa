import { spawnSync } from "node:child_process";
import { logger, type MagicPwaConfig } from "@involvex/magic-pwa-core";
import { findProjectRoot, loadProjectConfig, printConfigSummary } from "../utils/config-loader";
import { pathExists } from "../utils/fs";
import path from "node:path";

type CheckResult = { name: string; ok: boolean; detail: string };

function which(cmd: string): string | null {
  const probe = process.platform === "win32" ? "where" : "which";
  const result = spawnSync(probe, [cmd], { encoding: "utf8" });
  if (result.status !== 0) return null;
  const line = (result.stdout || "").split(/\r?\n/).find(Boolean);
  return line ?? null;
}

function versionOf(cmd: string, args: string[]): string | null {
  const result = spawnSync(cmd, args, { encoding: "utf8" });
  if (result.status !== 0) return null;
  return (result.stdout || result.stderr || "").trim().split(/\r?\n/)[0] ?? null;
}

export async function collectDoctorChecks(
  config: MagicPwaConfig | null,
  projectRoot: string | null,
): Promise<CheckResult[]> {
  const checks: CheckResult[] = [];

  const bunPath = which("bun");
  checks.push({
    name: "bun",
    ok: Boolean(bunPath),
    detail: bunPath
      ? `${versionOf("bun", ["--version"]) ?? "?"} @ ${bunPath}`
      : "not found on PATH",
  });

  const nodePath = which("node");
  checks.push({
    name: "node",
    ok: Boolean(nodePath),
    detail: nodePath
      ? `${versionOf("node", ["--version"]) ?? "?"} @ ${nodePath}`
      : "not found on PATH (needed for electron-vite / electron-builder)",
  });

  if (config?.targets.electron && projectRoot) {
    const desktopRoot = path.join(projectRoot, "apps", "desktop");
    const electronVite =
      (await pathExists(path.join(desktopRoot, "node_modules", "electron-vite"))) ||
      (await pathExists(path.join(projectRoot, "node_modules", "electron-vite")));
    const electronBuilder =
      (await pathExists(path.join(desktopRoot, "node_modules", "electron-builder"))) ||
      (await pathExists(path.join(projectRoot, "node_modules", "electron-builder")));
    const electronPathCandidates = [
      path.join(desktopRoot, "node_modules", "electron", "path.txt"),
      path.join(projectRoot, "node_modules", "electron", "path.txt"),
    ];
    let electronPathFile: string | null = null;
    for (const candidate of electronPathCandidates) {
      if (await pathExists(candidate)) {
        electronPathFile = candidate;
        break;
      }
    }
    checks.push({
      name: "electron-vite",
      ok: electronVite,
      detail: electronVite ? "installed in project" : "missing — run bun install",
    });
    checks.push({
      name: "electron-builder",
      ok: electronBuilder,
      detail: electronBuilder ? "installed in project" : "missing — run bun install",
    });
    checks.push({
      name: "electron binary",
      ok: Boolean(electronPathFile),
      detail: electronPathFile
        ? "path.txt present (install script ran)"
        : 'missing — Bun often skips electron postinstall; run: node apps/desktop/node_modules/electron/install.js (and add trustedDependencies: ["electron"] on the repo root)',
    });
  }

  if (config?.targets.android) {
    const androidHome = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
    checks.push({
      name: "ANDROID_HOME",
      ok: Boolean(androidHome),
      detail: androidHome ?? "not set (needed for Gradle / APK builds)",
    });

    const expo = which("expo") || which("npx");
    checks.push({
      name: "expo tooling",
      ok: Boolean(expo),
      detail: expo
        ? `resolver available via ${expo}`
        : "expo / npx not found — install expo in apps/mobile and use local bin",
    });

    if (projectRoot) {
      const expoDir = path.join(projectRoot, "apps", "mobile");
      checks.push({
        name: "apps/mobile/",
        ok: await pathExists(expoDir),
        detail: (await pathExists(expoDir))
          ? "present"
          : "missing — recreate with android target enabled",
      });
    }

    checks.push({
      name: "adb (informational)",
      ok: Boolean(which("adb")),
      detail: which("adb")
        ? "available — magic-pwa never runs adb install for you"
        : "not on PATH — install platform-tools if you want to sideload APKs yourself",
    });

    if (config.android.staticServer) {
      const winHost = process.platform === "win32";
      checks.push({
        name: "android.staticServer",
        ok: !winHost,
        detail: winHost
          ? "enabled but host is Windows — @dr.pogodin/react-native-static-server cannot build for Android here; use macOS/Linux or set staticServer: false"
          : "enabled — loopback SPA server for bundle mode (macOS/Linux host builds)",
      });
    }
  }

  return checks;
}

export async function doctorCommand(_argv: string[]): Promise<void> {
  let projectRoot: string | null = null;
  let config: MagicPwaConfig | null = null;

  try {
    projectRoot = await findProjectRoot();
    config = await loadProjectConfig(projectRoot);
    printConfigSummary(config);
  } catch {
    logger.warn("No project config found — running environment checks only");
  }

  const checks = await collectDoctorChecks(config, projectRoot);
  let failed = 0;

  for (const check of checks) {
    if (check.ok) logger.success(`${check.name}: ${check.detail}`);
    else {
      failed += 1;
      logger.error(`${check.name}: ${check.detail}`);
    }
  }

  if (failed > 0) {
    process.exitCode = 1;
    logger.warn(`${failed} check(s) failed`);
  } else {
    logger.success("Doctor looks good");
  }
}
