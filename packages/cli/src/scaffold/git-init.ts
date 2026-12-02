import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

export function isGitRepo(directory: string): boolean {
  return existsSync(path.join(directory, ".git"));
}

export async function initGitRepo(directory: string): Promise<void> {
  if (isGitRepo(directory)) return;

  await new Promise<void>((resolve, reject) => {
    const child = spawn("git", ["init"], {
      cwd: directory,
      stdio: "ignore",
      shell: process.platform === "win32",
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`git init exited with ${code}`));
    });
  });
}
