import path from "node:path";
import type { MagicPwaConfig } from "@involvex/magic-pwa-core";
import { writeText } from "../utils/fs";

function ciBuildSteps(config: MagicPwaConfig): string[] {
  const steps: string[] = [];
  if (config.targets.web) {
    steps.push("      - name: Build web", "        run: bun run build:web");
  }
  if (config.targets.chrome) {
    steps.push("      - name: Build chrome", "        run: bun run build:chrome");
  }
  // Electron/Android need host SDKs — leave them local; doctor still runs in CI
  if (steps.length === 0) {
    steps.push(
      "      - name: Doctor",
      "        run: bun run doctor",
      "      - name: Note",
      "        run: echo 'No web/chrome targets enabled; skipping artifact builds on CI'",
    );
    return steps;
  }
  return ["      - name: Doctor", "        run: bun run doctor", ...steps];
}

export function renderAppCiWorkflow(config: MagicPwaConfig): string {
  const build = ciBuildSteps(config).join("\n");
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
  options: { ci: boolean; release: boolean },
): Promise<string[]> {
  const written: string[] = [];
  if (options.ci) {
    const rel = path.join(".github", "workflows", "ci.yml");
    await writeText(path.join(projectRoot, rel), renderAppCiWorkflow(config));
    written.push(rel.replaceAll("\\", "/"));
  }
  if (options.release) {
    const rel = path.join(".github", "workflows", "release.yml");
    await writeText(path.join(projectRoot, rel), renderAppReleaseWorkflow(config));
    written.push(rel.replaceAll("\\", "/"));
  }
  return written;
}
