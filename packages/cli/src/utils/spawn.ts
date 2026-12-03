import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

export type SpawnPlan = {
  command: string;
  args: string[];
  cwd: string;
  env?: NodeJS.ProcessEnv;
};

export function resolveLocalBin(
  projectRoot: string,
  binName: string,
  ...extraRoots: string[]
): string {
  const roots = [projectRoot, ...extraRoots];
  for (const root of roots) {
    const binDir = path.join(root, "node_modules", ".bin");
    const candidates =
      process.platform === "win32"
        ? [
            path.join(binDir, `${binName}.exe`),
            path.join(binDir, `${binName}.cmd`),
            path.join(binDir, `${binName}.ps1`),
            path.join(binDir, binName),
          ]
        : [path.join(binDir, binName)];

    for (const candidate of candidates) {
      if (existsSync(candidate)) return candidate;
    }
  }

  // Fall back to PATH resolution via shell (npx-style name)
  return binName;
}

export async function runCommand(plan: SpawnPlan): Promise<void> {
  const useShell =
    process.platform === "win32" &&
    (plan.command.endsWith(".cmd") ||
      plan.command.endsWith(".bat") ||
      plan.command === path.basename(plan.command));

  await new Promise<void>((resolve, reject) => {
    const child = spawn(plan.command, plan.args, {
      cwd: plan.cwd,
      env: { ...process.env, ...plan.env },
      stdio: "inherit",
      shell: useShell,
    });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${plan.command} ${plan.args.join(" ")} exited with ${code}`));
    });
  });
}

export function planViteBuild(
  appRoot: string,
  configFile: string,
  ...binRoots: string[]
): SpawnPlan {
  return {
    command: resolveLocalBin(appRoot, "vite", ...binRoots),
    args: ["build", "--config", configFile],
    cwd: appRoot,
  };
}

export function planElectronViteBuild(desktopRoot: string, ...binRoots: string[]): SpawnPlan {
  return {
    command: resolveLocalBin(desktopRoot, "electron-vite", ...binRoots),
    args: ["build"],
    cwd: desktopRoot,
  };
}

export function planElectronBuilder(
  desktopRoot: string,
  options: { portable?: boolean } = {},
  ...binRoots: string[]
): SpawnPlan {
  const args = ["--config", "electron-builder.yml"];
  if (options.portable) {
    args.push("--win", "portable");
  }
  return {
    command: resolveLocalBin(desktopRoot, "electron-builder", ...binRoots),
    args,
    cwd: desktopRoot,
  };
}

export function planExpoPrebuild(projectRoot: string, expoDir: string): SpawnPlan {
  const expoRoot = path.join(projectRoot, expoDir);
  return {
    // With workspaces, expo may be hoisted to the repo root or live under apps/mobile
    command: resolveLocalBin(expoRoot, "expo", projectRoot),
    // Expo dropped --non-interactive; CI=1 is the supported non-TTY mode
    args: ["prebuild", "--platform", "android"],
    cwd: expoRoot,
    env: { CI: "1" },
  };
}

export function planGradleAssemble(expoAndroidRoot: string): SpawnPlan {
  const gradlew = process.platform === "win32" ? "gradlew.bat" : "./gradlew";
  return {
    command: gradlew,
    args: ["assembleDebug"],
    cwd: path.join(expoAndroidRoot, "android"),
  };
}

/** Release APK via Expo (`bunx expo run:android --variant release`). */
export function planExpoRunAndroidRelease(projectRoot: string, expoDir: string): SpawnPlan {
  const expoRoot = path.join(projectRoot, expoDir);
  return {
    command: resolveLocalBin(expoRoot, "expo", projectRoot),
    args: ["run:android", "--variant", "release"],
    cwd: expoRoot,
  };
}
