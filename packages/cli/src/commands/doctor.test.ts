import { describe, expect, test } from "bun:test";
import { createDefaultConfig } from "@involvex/magic-pwa-core";
import { collectDoctorChecks } from "./doctor";

describe("doctor", () => {
  test("always checks bun and node", async () => {
    const checks = await collectDoctorChecks(null, null);
    expect(checks.some((c) => c.name === "bun")).toBe(true);
    expect(checks.some((c) => c.name === "node")).toBe(true);
  });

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
  });
});
