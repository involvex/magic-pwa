import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

export type SpawnPlan = {
  command: string;
  args: string[];
  cwd: string;
  env?: NodeJS.ProcessEnv;
};

export function resolveLocalBin(projectRoot: string, binName: string): string {
  const binDir = path.join(projectRoot, "node_modules", ".bin");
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

export function planViteBuild(projectRoot: string, configFile: string): SpawnPlan {
  return {
    command: resolveLocalBin(projectRoot, "vite"),
    args: ["build", "--config", configFile],
    cwd: projectRoot,
  };
}

export function planElectronViteBuild(projectRoot: string): SpawnPlan {
  return {
    command: resolveLocalBin(projectRoot, "electron-vite"),
    args: ["build"],
    cwd: projectRoot,
  };
}

export function planElectronBuilder(
  projectRoot: string,
  options: { portable?: boolean } = {},
): SpawnPlan {
  const args = ["--config", "electron-builder.yml"];
  if (options.portable) {
    args.push("--win", "portable");
  }
  return {
    command: resolveLocalBin(projectRoot, "electron-builder"),
    args,
    cwd: projectRoot,
  };
}

export function planExpoPrebuild(projectRoot: string, expoDir: string): SpawnPlan {
  const expoRoot = path.join(projectRoot, expoDir);
  return {
    // expo lives under expo-android/node_modules, not the app root
    command: resolveLocalBin(expoRoot, "expo"),
    args: ["prebuild", "--platform", "android", "--non-interactive"],
    cwd: expoRoot,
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
