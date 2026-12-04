import { describe, expect, test } from "bun:test";
import { createDefaultConfig } from "@involvex/magic-pwa-core";
import { collectDoctorChecks } from "./doctor";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { cliPackageVersion } from "../scaffold/package-json";

describe("doctor", () => {
  test("always checks bun and node", async () => {
    const checks = await collectDoctorChecks(null, null);
    expect(checks.some((c) => c.name === "bun")).toBe(true);
    expect(checks.some((c) => c.name === "node")).toBe(true);
  }, 60000);

  test("android target adds ANDROID_HOME check", async () => {
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "basic",
      targets: { electron: false, chrome: false, web: true, android: true },
    });
    const checks = await collectDoctorChecks(config, null);
    expect(checks.some((c) => c.name === "ANDROID_HOME")).toBe(true);
    expect(checks.some((c) => c.name === "adb (informational)")).toBe(true);
    expect(checks.some((c) => c.name === "java")).toBe(true);
    expect(checks.some((c) => c.name === "javac")).toBe(true);
  }, 60000);

  test("android target with project root checks local Expo bin", async () => {
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "basic",
      targets: { electron: false, chrome: false, web: true, android: true },
    });
    const root = mkdtempSync(path.join(os.tmpdir(), "magic-pwa-doctor-"));
    mkdirSync(path.join(root, "apps", "mobile", "node_modules", ".bin"), { recursive: true });
    writeFileSync(path.join(root, "apps", "mobile", "node_modules", ".bin", "expo"), "");
    writeFileSync(path.join(root, "magic-pwa.config.ts"), "export default {};");
    writeFileSync(
      path.join(root, "package.json"),
      JSON.stringify(
        {
          private: true,
          devDependencies: {
            "@involvex/magic-pwa": `^${cliPackageVersion()}`,
          },
        },
        null,
        2,
      ),
    );

    const checks = await collectDoctorChecks(config, root);
    expect(checks.some((c) => c.name === "apps/mobile expo bin" && c.ok)).toBe(true);
  }, 30000);

  test("version check warns when scaffold CLI range drifts", async () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "magic-pwa-doctor-"));
    writeFileSync(path.join(root, "magic-pwa.config.ts"), "export default {};");
    writeFileSync(
      path.join(root, "package.json"),
      JSON.stringify(
        {
          private: true,
          devDependencies: {
            "@involvex/magic-pwa": "^0.0.1",
          },
        },
        null,
        2,
      ),
    );

    const checks = await collectDoctorChecks(null, root);
    const versionCheck = checks.find((c) => c.name === "@involvex/magic-pwa version");
    expect(versionCheck).toBeDefined();
    expect(versionCheck?.ok).toBe(false);
  }, 30000);
});
