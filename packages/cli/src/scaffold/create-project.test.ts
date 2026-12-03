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

  test("listScaffoldFiles maps vue and svelte entries", () => {
    const vue = listScaffoldFiles(
      { web: true, electron: true, chrome: false, android: false },
      "vue",
    );
    expect(vue).toContain("src/renderer/src/main.ts");
    expect(vue).toContain("src/renderer/src/App.vue");
    expect(vue).toContain("src/renderer/src/components/PlatformPanel.vue");
    expect(vue).not.toContain("src/renderer/src/main.tsx");

    const svelte = listScaffoldFiles(
      { web: true, electron: false, chrome: false, android: false },
      "svelte",
    );
    expect(svelte).toContain("src/renderer/src/App.svelte");
    expect(svelte).toContain("src/renderer/svelte.config.js");
    expect(svelte).toContain("src/renderer/src/components/PlatformPanel.svelte");

    const vueBlank = listScaffoldFiles(
      { web: true, electron: false, chrome: false, android: false },
      "vue-blank",
    );
    expect(vueBlank).toContain("src/renderer/src/App.vue");
    expect(vueBlank).not.toContain("src/renderer/src/components/PlatformPanel.vue");

    const svelteBlank = listScaffoldFiles(
      { web: true, electron: false, chrome: false, android: false },
      "svelte-blank",
    );
    expect(svelteBlank).toContain("src/renderer/src/App.svelte");
    expect(svelteBlank).not.toContain("src/renderer/src/components/PlatformPanel.svelte");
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

    const webCfg = await readFile(path.join(directory, "vite.web.config.ts"), "utf8");
    expect(webCfg).toContain("pwa-192.png");
    expect(webCfg).toContain("pwa-512.png");
    expect(webCfg).toContain('purpose: "any maskable"');

    const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const icon192 = await readFile(path.join(directory, "src/renderer/public/pwa-192.png"));
    expect([...icon192.subarray(0, 8)]).toEqual(pngMagic);
    const icon512 = await readFile(path.join(directory, "src/renderer/public/pwa-512.png"));
    expect([...icon512.subarray(0, 8)]).toEqual(pngMagic);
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
    expect(config.android.staticServer).toBe(false);
  });

  test("staticServer adds native loopback deps to expo package", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-"));
    dirs.push(root);
    const directory = path.join(root, "static-app");

    const config = createDefaultConfig({
      name: "Static App",
      slug: "static-app",
      appId: "com.example.staticapp",
      template: "blank",
      author: "Ada <ada@example.com>",
      description: "Static server smoke",
      targets: { electron: false, chrome: false, web: true, android: true },
    });
    config.android.mode = "bundle";
    config.android.staticServer = true;

    await createProject({ name: "Static App", directory, config });
    const expoPkg = JSON.parse(
      await readFile(path.join(directory, "expo-android", "package.json"), "utf8"),
    );
    expect(expoPkg.dependencies["@dr.pogodin/react-native-static-server"]).toBe("^0.28.1");
    expect(expoPkg.dependencies["@dr.pogodin/react-native-fs"]).toBe("^2.41.0");

    const magic = JSON.parse(
      await readFile(path.join(directory, "expo-android", "magic.config.json"), "utf8"),
    );
    expect(magic.staticServer).toBe(true);
    expect(magic.mode).toBe("bundle");
  });

  test("vue template scaffolds Vue deps and App.vue", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-"));
    dirs.push(root);
    const directory = path.join(root, "vue-app");

    const config = createDefaultConfig({
      name: "Vue App",
      slug: "vue-app",
      appId: "com.example.vueapp",
      template: "vue",
      author: "Ada <ada@example.com>",
      description: "Vue smoke",
      targets: { electron: false, chrome: false, android: false },
    });

    await createProject({ name: "Vue App", directory, config });
    const pkg = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
    expect(pkg.dependencies.vue).toBe("^3.5.13");
    expect(pkg.dependencies.react).toBeUndefined();
    expect(pkg.devDependencies["@vitejs/plugin-vue"]).toBe("^6.1.1");
    expect(pkg.devDependencies["@vitejs/plugin-react"]).toBeUndefined();

    const app = await readFile(path.join(directory, "src/renderer/src/App.vue"), "utf8");
    expect(app).toContain("Vue App");
    expect(app).toContain("PlatformPanel");
    expect(app).not.toContain("{{APP_NAME}}");

    const webCfg = await readFile(path.join(directory, "vite.web.config.ts"), "utf8");
    expect(webCfg).toContain("@vitejs/plugin-vue");
    expect(webCfg).toContain("VitePWA");
  });

  test("svelte template scaffolds Svelte deps and App.svelte", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-"));
    dirs.push(root);
    const directory = path.join(root, "svelte-app");

    const config = createDefaultConfig({
      name: "Svelte App",
      slug: "svelte-app",
      appId: "com.example.svelteapp",
      template: "svelte",
      author: "Ada <ada@example.com>",
      description: "Svelte smoke",
      targets: { electron: true, chrome: false, android: false },
    });

    await createProject({ name: "Svelte App", directory, config });
    const pkg = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
    expect(pkg.dependencies.svelte).toBe("^5.46.4");
    expect(pkg.dependencies.react).toBeUndefined();
    expect(pkg.devDependencies["@sveltejs/vite-plugin-svelte"]).toBe("^7.3.2");

    const app = await readFile(path.join(directory, "src/renderer/src/App.svelte"), "utf8");
    expect(app).toContain("Svelte App");
    expect(app).not.toContain("{{APP_NAME}}");

    const svelteCfg = await readFile(path.join(directory, "src/renderer/svelte.config.js"), "utf8");
    expect(svelteCfg).toContain("vitePreprocess");

    const electronCfg = await readFile(path.join(directory, "electron.vite.config.ts"), "utf8");
    expect(electronCfg).toContain("@sveltejs/vite-plugin-svelte");
    expect(electronCfg).not.toContain("VitePWA");
  });

  test("vue-blank and svelte-blank scaffold minimal App without PlatformPanel", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-"));
    dirs.push(root);

    for (const template of ["vue-blank", "svelte-blank"] as const) {
      const directory = path.join(root, template);
      const config = createDefaultConfig({
        name: "Blank App",
        slug: template,
        appId: `com.example.${template.replace(/-/g, "")}`,
        template,
        author: "Ada <ada@example.com>",
        description: "Blank smoke",
        targets: { electron: false, chrome: false, android: false },
      });

      await createProject({ name: "Blank App", directory, config });
      const ext = template.startsWith("vue") ? "vue" : "svelte";
      const app = await readFile(path.join(directory, `src/renderer/src/App.${ext}`), "utf8");
      expect(app).toContain("Blank App");
      expect(app).toContain("Blank Magic-PWA shell");
      expect(app).not.toContain("PlatformPanel");
      expect(app).not.toContain("{{APP_NAME}}");
    }
  });
});
