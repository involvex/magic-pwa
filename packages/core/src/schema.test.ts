import { describe, expect, test } from "bun:test";
import { createDefaultConfig, MagicPwaConfigSchema } from "./schema";
import { parseBuildArgs, parseNoTargetFlags, resolveTargets } from "./targets";
import { toAppId, toKebabCase } from "./index";

describe("schema", () => {
  test("createDefaultConfig produces a valid config", () => {
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "basic",
    });
    expect(MagicPwaConfigSchema.parse(config).slug).toBe("demo");
    expect(config.targets.electron).toBe(true);
  });

  test("android.staticServer defaults to false", () => {
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "basic",
    });
    expect(config.android.staticServer).toBe(false);
  });

  test("vue and svelte templates parse with basic-style defaults", () => {
    for (const template of ["vue", "svelte"] as const) {
      const config = createDefaultConfig({
        name: "Demo",
        slug: "demo",
        appId: "com.example.demo",
        template,
      });
      expect(MagicPwaConfigSchema.parse(config).template).toBe(template);
      expect(config.pwa.themeColor).toBe("#0f172a");
      expect(config.android.enableHaptics).toBe(true);
    }
  });

  test("vue-blank and svelte-blank use blank-style defaults", () => {
    for (const template of ["vue-blank", "svelte-blank", "blank"] as const) {
      const config = createDefaultConfig({
        name: "Demo",
        slug: "demo",
        appId: "com.example.demo",
        template,
      });
      expect(MagicPwaConfigSchema.parse(config).template).toBe(template);
      expect(config.pwa.themeColor).toBe("#0f172a");
      expect(config.android.enableHaptics).toBe(false);
      expect(config.chrome.permissions).toEqual([]);
    }
  });

  test("theme light sets light palette and dark status-bar icons", () => {
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "basic",
      theme: "light",
    });
    expect(config.pwa.themeColor).toBe("#f8fafc");
    expect(config.pwa.backgroundColor).toBe("#f8fafc");
    expect(config.android.statusBarStyle).toBe("dark");
  });

  test("defineConfig rejects bad slug", () => {
    expect(() =>
      MagicPwaConfigSchema.parse({
        ...createDefaultConfig({
          name: "X",
          slug: "ok-slug",
          appId: "com.example.x",
          template: "blank",
        }),
        slug: "Bad_Slug",
      }),
    ).toThrow();
  });

  test("--no-* flags disable targets", () => {
    const flags = parseNoTargetFlags(["--no-chrome", "--no-android"]);
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "blank",
      targets: flags,
    });
    expect(config.targets.chrome).toBe(false);
    expect(config.targets.android).toBe(false);
    expect(config.targets.web).toBe(true);
  });
});

describe("targets", () => {
  test("parseBuildArgs reads target and portable", () => {
    expect(parseBuildArgs(["electron", "--portable"])).toEqual({
      target: "electron",
      portable: true,
      release: false,
      rest: [],
    });
  });

  test("parseBuildArgs reads android --release", () => {
    expect(parseBuildArgs(["android", "--release"])).toEqual({
      target: "android",
      portable: false,
      release: true,
      rest: [],
    });
  });

  test("resolveTargets filters disabled", () => {
    const config = createDefaultConfig({
      name: "Demo",
      slug: "demo",
      appId: "com.example.demo",
      template: "basic",
      targets: { chrome: false },
    });
    expect(resolveTargets(config)).toEqual(["web", "electron", "android"]);
    expect(resolveTargets(config, "web")).toEqual(["web"]);
    expect(() => resolveTargets(config, "chrome")).toThrow();
  });
});

describe("helpers", () => {
  test("toKebabCase and toAppId", () => {
    expect(toKebabCase("My Cool App")).toBe("my-cool-app");
    expect(toKebabCase("---edge---")).toBe("edge");
    expect(toAppId("my-cool-app")).toBe("com.example.mycoolapp");
  });
});
