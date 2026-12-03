import path from "node:path";
import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { installCommand, type PackageManager, runScriptCommand } from "../utils/package-manager";
import { writeText } from "../utils/fs";

function setupPackageManagerSteps(pm: PackageManager): string[] {
  switch (pm) {
    case "bun":
      return [
        "      - uses: oven-sh/setup-bun@v2",
        "        with:",
        "          bun-version: latest",
      ];
    case "npm":
      return [
        "      - uses: actions/setup-node@v4",
        "        with:",
        "          node-version: lts/*",
        "          cache: npm",
      ];
    case "pnpm":
      return [
        "      - uses: pnpm/action-setup@v4",
        "      - uses: actions/setup-node@v4",
        "        with:",
        "          node-version: lts/*",
        "          cache: pnpm",
      ];
    case "yarn":
      return [
        "      - uses: actions/setup-node@v4",
        "        with:",
        "          node-version: lts/*",
        "          cache: yarn",
      ];
  }
}

function toolingSteps(tooling: boolean, pm: PackageManager): string[] {
  if (!tooling || pm !== "bun") return [];
  return [
    "      - name: Format check",
    `        run: ${runScriptCommand(pm, "fmt:check")}`,
    "      - name: Lint",
    `        run: ${runScriptCommand(pm, "lint")}`,
    "      - name: Typecheck",
    `        run: ${runScriptCommand(pm, "check")}`,
  ];
}

function ciBuildSteps(config: MagicPwaConfig, tooling: boolean, pm: PackageManager): string[] {
  const buildSteps: string[] = [];
  if (config.targets.web) {
    buildSteps.push("      - name: Build web", `        run: ${runScriptCommand(pm, "build:web")}`);
  }
  if (config.targets.chrome) {
    buildSteps.push(
      "      - name: Build chrome",
      `        run: ${runScriptCommand(pm, "build:chrome")}`,
    );
  }

  const prefix = [
    "      - name: Doctor",
    `        run: ${runScriptCommand(pm, "doctor")}`,
    ...toolingSteps(tooling, pm),
  ];

  // Electron/Android need host SDKs — leave them local; doctor still runs in CI
  if (buildSteps.length === 0) {
    return [
      ...prefix,
      "      - name: Note",
      "        run: echo 'No web/chrome targets enabled; skipping artifact builds on CI'",
    ];
  }
  return [...prefix, ...buildSteps];
}

export function renderAppCiWorkflow(
  config: MagicPwaConfig,
  options: { tooling?: boolean; packageManager?: PackageManager } = {},
): string {
  const pm = options.packageManager ?? "bun";
  const build = ciBuildSteps(config, Boolean(options.tooling), pm).join("\n");
  const setup = setupPackageManagerSteps(pm).join("\n");
  return `name: CI
permissions:
  contents: read

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
${setup}
      - name: Install
        run: ${installCommand(pm)}
${build}
`;
}

export function renderAppReleaseWorkflow(
  config: MagicPwaConfig,
  options: { packageManager?: PackageManager } = {},
): string {
  const pm = options.packageManager ?? "bun";
  const artifactSteps: string[] = [];
  if (config.targets.web) {
    artifactSteps.push(
      "      - name: Build web",
      `        run: ${runScriptCommand(pm, "build:web")}`,
    );
  }
  if (config.targets.chrome) {
    artifactSteps.push(
      "      - name: Build chrome",
      `        run: ${runScriptCommand(pm, "build:chrome")}`,
    );
  }
  if (artifactSteps.length === 0) {
    artifactSteps.push(
      "      - name: Skip build",
      "        run: echo 'Enable web or chrome targets to attach build artifacts'",
    );
  }

  const files: string[] = [];
  if (config.targets.web) files.push("dist/web/**");
  if (config.targets.chrome) files.push("dist/chrome/**");

  const withFiles =
    files.length > 0
      ? `\n          files: |\n${files.map((f) => `            ${f}`).join("\n")}`
      : "";

  const setup = setupPackageManagerSteps(pm).join("\n");

  return `name: Release
permissions:
  contents: write

on:
  push:
    tags: ["v*"]

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
${setup}
      - name: Install
        run: ${installCommand(pm)}
${artifactSteps.join("\n")}
      - name: GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          generate_release_notes: true${withFiles}
`;
}

export async function writeGithubWorkflows(
  projectRoot: string,
  config: MagicPwaConfig,
  options: {
    ci: boolean;
    release: boolean;
    tooling?: boolean;
    packageManager?: PackageManager;
  },
): Promise<string[]> {
  const written: string[] = [];
  const pm = options.packageManager ?? "bun";
  if (options.ci) {
    const rel = path.join(".github", "workflows", "ci.yml");
    await writeText(
      path.join(projectRoot, rel),
      renderAppCiWorkflow(config, { tooling: options.tooling, packageManager: pm }),
    );
    written.push(rel.replaceAll("\\", "/"));
  }
  if (options.release) {
    const rel = path.join(".github", "workflows", "release.yml");
    await writeText(
      path.join(projectRoot, rel),
      renderAppReleaseWorkflow(config, { packageManager: pm }),
    );
    written.push(rel.replaceAll("\\", "/"));
  }
  return written;
}
