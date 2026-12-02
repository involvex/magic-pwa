import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createDefaultConfig } from "@involvex/magic-pwa-core";
import { createProject, listScaffoldFiles } from "./create-project";
import { planElectronBuildArgs } from "../builders/electron-builder-yml";
import { planElectronBuild } from "../builders/electron";
import { planExpoPrebuild } from "../utils/spawn";
import { applyTokens } from "./tokens";

const dirs: string[] = [];

afterAll(async () => {
  await Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("scaffold", () => {
  test("listScaffoldFiles respects --no-electron", () => {
    const files = listScaffoldFiles(
      { web: true, electron: false, chrome: true, android: false },
      "basic",
    );
    expect(files).not.toContain("src/main/index.ts");
    expect(files).toContain("src/renderer/src/main.tsx");
    expect(files).toContain("chrome/manifest.json");
    expect(files).toContain("src/renderer/src/components/PlatformPanel.tsx");
  });

  test("createProject writes tokens and skips disabled targets", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-"));
    dirs.push(root);
    const directory = path.join(root, "demo-app");

    const config = createDefaultConfig({
      name: "Demo App",
      slug: "demo-app",
      appId: "com.example.demoapp",
      template: "basic",
      targets: { chrome: false, android: false },
    });

    const written = await createProject({
      name: "Demo App",
      directory,
      config,
    });

    expect(written).toContain("magic-pwa.config.ts");
    expect(written).toContain("package.json");
    expect(written.some((f) => f.startsWith("chrome/"))).toBe(false);
    expect(written.some((f) => f.startsWith("expo-android/"))).toBe(false);

    const pkg = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
    expect(pkg.scripts["build:portable"]).toBe("magic-pwa build electron --portable");
    expect(pkg.scripts["build:chrome"]).toBeUndefined();
    expect(pkg.description).toContain("Demo App");
    expect(pkg.author).toBe("Unknown");
    expect(pkg.devDependencies.vite).toBe("^8.4.1");
    expect(pkg.devDependencies.electron).toBe("^45.6.0");
    expect(pkg.devDependencies["electron-vite"]).toBe("^6.0.0");
    expect(pkg.trustedDependencies).toEqual(["electron"]);
    expect(pkg.scripts.postinstall).toBe("node node_modules/electron/install.js");
    expect(pkg.workspaces).toBeUndefined();

    const main = await readFile(path.join(directory, "src/main/index.ts"), "utf8");
    expect(main).toContain("Demo App");
    expect(main).not.toContain("{{APP_NAME}}");

    const app = await readFile(path.join(directory, "src/renderer/src/App.tsx"), "utf8");
    expect(app).toContain("PlatformPanel");
  });

  test("applyTokens replaces placeholders", () => {
    expect(
      applyTokens("Hello {{APP_NAME}} ({{APP_SLUG}})", {
        APP_NAME: "X",
        APP_SLUG: "x",
        APP_ID: "com.x",
        TEMPLATE: "blank",
        ANDROID_PACKAGE: "com.x",
      }),
    ).toBe("Hello X (x)");
  });
});

describe("build planner", () => {
  test("portable adds electron-builder win portable args", () => {
    expect(planElectronBuildArgs(true)).toEqual([
      "--config",
      "electron-builder.yml",
      "--win",
      "portable",
    ]);
    expect(planElectronBuildArgs(false)).toEqual(["--config", "electron-builder.yml"]);
  });

  test("planElectronBuild returns vite then builder", () => {
    const plans = planElectronBuild("/tmp/app", true);
    expect(plans.vite.args).toEqual(["build"]);
    expect(plans.builder.args).toContain("portable");
  });

  test("planExpoPrebuild uses CI=1 and no --non-interactive", () => {
    const plan = planExpoPrebuild("/tmp/app", "expo-android");
    expect(plan.cwd.replaceAll("\\", "/")).toBe("/tmp/app/expo-android");
    expect(plan.args).toEqual(["prebuild", "--platform", "android"]);
    expect(plan.env?.CI).toBe("1");
    // falls back to bare name when bin is missing in the fixture path
    expect(plan.command.replaceAll("\\", "/")).toMatch(/expo$/);
  });

  test("android scaffold enables workspaces", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-"));
    dirs.push(root);
    const directory = path.join(root, "android-app");

    const config = createDefaultConfig({
      name: "Android App",
      slug: "android-app",
      appId: "com.example.androidapp",
      template: "blank",
      author: "Ada <ada@example.com>",
      description: "Android smoke",
      targets: { electron: false, chrome: false, web: true, android: true },
    });

    await createProject({ name: "Android App", directory, config });
    const pkg = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
    expect(pkg.workspaces).toEqual(["expo-android"]);
    expect(pkg.author).toBe("Ada <ada@example.com>");
    expect(pkg.description).toBe("Android smoke");

    const expoPkg = JSON.parse(
      await readFile(path.join(directory, "expo-android", "package.json"), "utf8"),
    );
    expect(expoPkg.dependencies.expo).toBe("~58.1.1");
    expect(expoPkg.dependencies["react-native"]).toBe("0.88.1");
    expect(expoPkg.dependencies.react).toBe("19.3.0");
    expect(expoPkg.dependencies["expo-haptics"]).toBe("~58.0.8");
    expect(expoPkg.dependencies["expo-constants"]).toBe("~58.0.16");
    expect(expoPkg.dependencies["react-native-safe-area-context"]).toBe("~5.11.1");
    expect(expoPkg.dependencies["react-native-webview"]).toBe("14.0.1");
    expect(expoPkg.dependencies["@dr.pogodin/react-native-static-server"]).toBeUndefined();
  });
});
