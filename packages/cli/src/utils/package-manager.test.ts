import { describe, expect, test } from "bun:test";
import {
  execBinary,
  installCommand,
  isPackageManager,
  parsePackageManager,
  planInstall,
  positionalArgs,
  readPackageManagerFlag,
  runScriptCommand,
  runWorkspaceScript,
} from "./package-manager";

describe("package-manager", () => {
  test("parsePackageManager accepts known names", () => {
    expect(parsePackageManager("bun")).toBe("bun");
    expect(parsePackageManager("NPM")).toBe("npm");
    expect(parsePackageManager("pnpm")).toBe("pnpm");
    expect(parsePackageManager("yarn")).toBe("yarn");
    expect(parsePackageManager("cargo")).toBeUndefined();
    expect(isPackageManager("bun")).toBe(true);
    expect(isPackageManager("deno")).toBe(false);
  });

  test("readPackageManagerFlag supports --pm and aliases", () => {
    expect(readPackageManagerFlag(["--pm", "npm"])).toBe("npm");
    expect(readPackageManagerFlag(["--pm=pnpm"])).toBe("pnpm");
    expect(readPackageManagerFlag(["--package-manager", "yarn"])).toBe("yarn");
    expect(readPackageManagerFlag([])).toBeUndefined();
    expect(() => readPackageManagerFlag(["--pm", "deno"])).toThrow(/Unknown package manager/);
  });

  test("positionalArgs skips flag values", () => {
    expect(positionalArgs(["--pm", "npm", "my-app", "--no-git"])).toEqual(["my-app"]);
    expect(positionalArgs(["my-app", "--author", "Ada", "--pm=bun"])).toEqual(["my-app"]);
  });

  test("script helpers match each PM", () => {
    expect(runScriptCommand("bun", "dev")).toBe("bun run dev");
    expect(runScriptCommand("npm", "dev")).toBe("npm run dev");
    expect(runScriptCommand("pnpm", "dev")).toBe("pnpm dev");
    expect(runScriptCommand("yarn", "dev")).toBe("yarn dev");

    expect(runWorkspaceScript("bun", "apps/web", "dev")).toBe("bun run --cwd apps/web dev");
    expect(runWorkspaceScript("npm", "apps/web", "dev")).toBe("npm run dev -w apps/web");
    expect(runWorkspaceScript("pnpm", "apps/web", "dev")).toBe("pnpm --dir apps/web run dev");
    expect(runWorkspaceScript("yarn", "apps/web", "dev")).toBe("yarn --cwd apps/web dev");

    expect(installCommand("bun")).toBe("bun install");
    expect(planInstall("npm", "/tmp/app")).toEqual({
      command: "npm",
      args: ["install"],
      cwd: "/tmp/app",
    });
    expect(execBinary("bun")).toBe("bunx");
    expect(execBinary("npm")).toBe("npx");
  });
});
