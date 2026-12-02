import { spawn } from "node:child_process";
import path from "node:path";

export type SpawnPlan = {
  command: string;
  args: string[];
  cwd: string;
  env?: NodeJS.ProcessEnv;
};

export function resolveLocalBin(projectRoot: string, binName: string): string {
  const ext = process.platform === "win32" ? ".cmd" : "";
  return path.join(projectRoot, "node_modules", ".bin", `${binName}${ext}`);
}

export async function runCommand(plan: SpawnPlan): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(plan.command, plan.args, {
      cwd: plan.cwd,
      env: { ...process.env, ...plan.env },
      stdio: "inherit",
      shell: process.platform === "win32",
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
  return {
    command: resolveLocalBin(projectRoot, "expo"),
    args: ["prebuild", "--platform", "android", "--non-interactive"],
    cwd: path.join(projectRoot, expoDir),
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
