import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createDefaultConfig } from "@involvex/magic-pwa-core";
import {
  renderAppCiWorkflow,
  renderAppReleaseWorkflow,
  writeGithubWorkflows,
} from "./github-workflows";

const dirs: string[] = [];

afterAll(async () => {
  await Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("github workflows", () => {
  test("CI includes web + chrome builds and doctor", () => {
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "basic",
      targets: { electron: false, android: false },
    });
    const yml = renderAppCiWorkflow(config);
    expect(yml).toContain("bun run doctor");
    expect(yml).toContain("bun run build:web");
    expect(yml).toContain("bun run build:chrome");
    expect(yml).not.toContain("build:electron");
    expect(yml).not.toContain("bun run lint");
    expect(yml).toContain("permissions:\n  contents: read");
  });

  test("CI with tooling adds lint fmt check", () => {
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "basic",
      targets: { electron: false, android: false },
    });
    const yml = renderAppCiWorkflow(config, { tooling: true });
    expect(yml).toContain("bun run fmt:check");
    expect(yml).toContain("bun run lint");
    expect(yml).toContain("bun run check");
    expect(yml).toContain("bun run build:web");
  });

  test("CI with npm uses setup-node and npm scripts", () => {
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "basic",
      targets: { electron: false, android: false },
    });
    const yml = renderAppCiWorkflow(config, { tooling: true, packageManager: "npm" });
    expect(yml).toContain("actions/setup-node@v4");
    expect(yml).toContain("npm install");
    expect(yml).toContain("npm run doctor");
    expect(yml).toContain("npm run build:web");
    expect(yml).not.toContain("bun run");
    expect(yml).not.toContain("oven-sh/setup-bun");
    // Bun tooling is skipped for non-bun PMs
    expect(yml).not.toContain("npm run lint");
  });

  test("Release attaches web/chrome artifacts on v* tags", () => {
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "blank",
      targets: { chrome: true, web: true, electron: false, android: false },
    });
    const yml = renderAppReleaseWorkflow(config);
    expect(yml).toContain('tags: ["v*"]');
    expect(yml).toContain("dist/web/**");
    expect(yml).toContain("dist/chrome/**");
    expect(yml).toContain("contents: write");
  });

  test("writeGithubWorkflows respects opt-in flags", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-wf-"));
    dirs.push(root);
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "basic",
    });

    const written = await writeGithubWorkflows(root, config, { ci: true, release: false });
    expect(written).toEqual([".github/workflows/ci.yml"]);
    const ci = await readFile(path.join(root, ".github/workflows/ci.yml"), "utf8");
    expect(ci).toContain("name: CI");
  });
});
