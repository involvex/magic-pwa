import path from "node:path";
import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { writeText } from "../utils/fs";

function toolingSteps(tooling: boolean): string[] {
  if (!tooling) return [];
  return [
    "      - name: Format check",
    "        run: bun run fmt:check",
    "      - name: Lint",
    "        run: bun run lint",
    "      - name: Typecheck",
    "        run: bun run check",
  ];
}

function ciBuildSteps(config: MagicPwaConfig, tooling: boolean): string[] {
  const buildSteps: string[] = [];
  if (config.targets.web) {
    buildSteps.push("      - name: Build web", "        run: bun run build:web");
  }
  if (config.targets.chrome) {
    buildSteps.push("      - name: Build chrome", "        run: bun run build:chrome");
  }

  const prefix = ["      - name: Doctor", "        run: bun run doctor", ...toolingSteps(tooling)];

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
  options: { tooling?: boolean } = {},
): string {
  const build = ciBuildSteps(config, Boolean(options.tooling)).join("\n");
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
      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: latest
      - name: Install
        run: bun install
${build}
`;
}

export function renderAppReleaseWorkflow(config: MagicPwaConfig): string {
  const artifactSteps: string[] = [];
  if (config.targets.web) {
    artifactSteps.push("      - name: Build web", "        run: bun run build:web");
  }
  if (config.targets.chrome) {
    artifactSteps.push("      - name: Build chrome", "        run: bun run build:chrome");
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
      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: latest
      - name: Install
        run: bun install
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
  options: { ci: boolean; release: boolean; tooling?: boolean },
): Promise<string[]> {
  const written: string[] = [];
  if (options.ci) {
    const rel = path.join(".github", "workflows", "ci.yml");
    await writeText(
      path.join(projectRoot, rel),
      renderAppCiWorkflow(config, { tooling: options.tooling }),
    );
    written.push(rel.replaceAll("\\", "/"));
  }
  if (options.release) {
    const rel = path.join(".github", "workflows", "release.yml");
    await writeText(path.join(projectRoot, rel), renderAppReleaseWorkflow(config));
    written.push(rel.replaceAll("\\", "/"));
  }
  return written;
}
