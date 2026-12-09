import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createDefaultConfig } from "@involvex/magic-pwa-core";
import { createProject, listScaffoldFiles } from "./create-project";
import { planElectronBuildArgs, renderElectronBuilderYml } from "../builders/electron-builder-yml";
import { planElectronBuild } from "../builders/electron";
import { planExpoPrebuild, planExpoRunAndroidRelease } from "../utils/spawn";
import { applyTokens, tokensFromConfig } from "./tokens";

const dirs: string[] = [];
// Windows temp + binary icon copy can exceed Bun's 5s default under load
const scaffoldTimeout = { timeout: 30_000 };

afterAll(async () => {
  await Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("scaffold", () => {
  test("listScaffoldFiles respects --no-electron", () => {
    const files = listScaffoldFiles(
      { web: true, electron: false, chrome: true, android: false },
      "basic",
    );
    expect(files).not.toContain("apps/desktop/src/main/index.ts");
    expect(files).not.toContain("apps/desktop/build/icon.png");
    expect(files).toContain("packages/ui/src/main.tsx");
    expect(files).toContain("apps/browser/manifest.json");
    expect(files).toContain("apps/browser/icons/icon-16.png");
    expect(files).toContain("apps/browser/icons/icon-48.png");
    expect(files).toContain("apps/browser/icons/icon-128.png");
    expect(files).toContain("packages/ui/src/components/PlatformPanel.tsx");
  });

  test("listScaffoldFiles maps vue and svelte entries", () => {
    const vue = listScaffoldFiles(
      { web: true, electron: true, chrome: false, android: false },
      "vue",
    );
    expect(vue).toContain("packages/ui/src/main.ts");
    expect(vue).toContain("packages/ui/src/App.vue");
    expect(vue).toContain("packages/ui/src/components/PlatformPanel.vue");
    expect(vue).not.toContain("packages/ui/src/main.tsx");

    const svelte = listScaffoldFiles(
      { web: true, electron: false, chrome: false, android: false },
      "svelte",
    );
    expect(svelte).toContain("packages/ui/src/App.svelte");
    expect(svelte).toContain("packages/ui/svelte.config.js");
    expect(svelte).toContain("packages/ui/src/components/PlatformPanel.svelte");

    const vueBlank = listScaffoldFiles(
      { web: true, electron: false, chrome: false, android: false },
      "vue-blank",
    );
    expect(vueBlank).toContain("packages/ui/src/App.vue");
    expect(vueBlank).not.toContain("packages/ui/src/components/PlatformPanel.vue");

    const svelteBlank = listScaffoldFiles(
      { web: true, electron: false, chrome: false, android: false },
      "svelte-blank",
    );
    expect(svelteBlank).toContain("packages/ui/src/App.svelte");
    expect(svelteBlank).not.toContain("packages/ui/src/components/PlatformPanel.svelte");
  });

  test(
    "createProject writes tokens and skips disabled targets",
    async () => {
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
      expect(written).toContain("packages/ui/package.json");
      expect(written).toContain("apps/web/package.json");
      expect(written).toContain("apps/desktop/package.json");
      expect(written.some((f) => f.startsWith("apps/browser/"))).toBe(false);
      expect(written.some((f) => f.startsWith("apps/mobile/"))).toBe(false);
      expect(written).not.toContain("bunfig.toml");

      const pkg = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
      expect(pkg.scripts["build:portable"]).toBe("magic-pwa build electron --portable");
      expect(pkg.scripts["build:chrome"]).toBeUndefined();
      expect(pkg.scripts.lint).toBeUndefined();
      expect(pkg.description).toContain("Demo App");
      expect(pkg.author).toBe("Unknown");
      expect(pkg.license).toBe("MIT");
      expect(pkg.workspaces).toEqual(["apps/*", "packages/*"]);
      expect(pkg.trustedDependencies).toEqual(["electron", "electron-winstaller"]);
      expect(pkg.devDependencies["@involvex/magic-pwa"]).toMatch(/^\^\d+\.\d+\.\d+$/);
      expect(pkg.devDependencies.vite).toBeUndefined();
      expect(pkg.devDependencies.electron).toBeUndefined();

      const desktopPkg = JSON.parse(
        await readFile(path.join(directory, "apps/desktop/package.json"), "utf8"),
      );
      expect(desktopPkg.devDependencies.electron).toBe("^45.6.0");
      expect(desktopPkg.devDependencies["electron-vite"]).toBe("^6.0.0");
      expect(desktopPkg.scripts.postinstall).toBe("node node_modules/electron/install.js");
      expect(desktopPkg.dependencies["@demo-app/ui"]).toBe("workspace:*");

      const webPkg = JSON.parse(
        await readFile(path.join(directory, "apps/web/package.json"), "utf8"),
      );
      expect(webPkg.devDependencies.vite).toBe("^8.4.1");
      expect(webPkg.dependencies["@demo-app/ui"]).toBe("workspace:*");

      const uiPkg = JSON.parse(
        await readFile(path.join(directory, "packages/ui/package.json"), "utf8"),
      );
      expect(uiPkg.dependencies.react).toBe("^19.3.0");

      const main = await readFile(path.join(directory, "apps/desktop/src/main/index.ts"), "utf8");
      expect(main).toContain("Demo App");
      expect(main).not.toContain("{{APP_NAME}}");

      const app = await readFile(path.join(directory, "packages/ui/src/App.tsx"), "utf8");
      expect(app).toContain("PlatformPanel");
      expect(app).toContain("Demo App — multi-target PWA");
      expect(app).not.toContain("{{APP_DESCRIPTION}}");

      const html = await readFile(path.join(directory, "packages/ui/index.html"), "utf8");
      expect(html).toContain('name="description" content="Demo App — multi-target PWA"');
      expect(html).toContain('property="og:title" content="Demo App"');
      expect(html).toContain('property="og:description" content="Demo App — multi-target PWA"');
      expect(html).toContain('rel="apple-touch-icon" href="./pwa-192.png"');
      expect(html).not.toContain("{{APP_DESCRIPTION}}");

      const readme = await readFile(path.join(directory, "README.md"), "utf8");
      expect(readme).toContain("Demo App — multi-target PWA");
      expect(readme).toContain("magic-pwa completions");
      expect(readme).toContain("Quick start");
      expect(readme).not.toContain("{{APP_DESCRIPTION}}");

      const license = await readFile(path.join(directory, "LICENSE"), "utf8");
      expect(license).toContain("MIT License");
      expect(license).toContain("Unknown");
      expect(license).not.toContain("{{APP_AUTHOR}}");
      expect(license).not.toContain("{{YEAR}}");

      const contributing = await readFile(path.join(directory, "CONTRIBUTING.md"), "utf8");
      expect(contributing).toContain("Demo App");
      expect(contributing).not.toContain("{{APP_NAME}}");

      const editorconfig = await readFile(path.join(directory, ".editorconfig"), "utf8");
      expect(editorconfig).toContain("indent_size = 2");

      const robots = await readFile(path.join(directory, "packages/ui/public/robots.txt"), "utf8");
      expect(robots).toContain("Sitemap: /sitemap.xml");
      const sitemap = await readFile(
        path.join(directory, "packages/ui/public/sitemap.xml"),
        "utf8",
      );
      expect(sitemap).toContain("urlset");

      const webCfg = await readFile(path.join(directory, "apps/web/vite.config.ts"), "utf8");
      expect(webCfg).toContain("pwa-config");
      expect(webCfg).toContain("pwaManifest");
      expect(webCfg).toContain('injectRegister: "inline"');
      expect(webCfg).toContain("packages/ui");
      expect(webCfg).not.toContain("{{APP_DESCRIPTION}}");

      const pwaCfg = await readFile(path.join(directory, "apps/web/pwa-config.ts"), "utf8");
      expect(pwaCfg).toContain('description: "Demo App — multi-target PWA"');
      expect(pwaCfg).toContain('id: "/"');
      expect(pwaCfg).toContain("pwa-192-maskable.png");
      expect(pwaCfg).toContain('purpose: "maskable"');
      expect(pwaCfg).toContain("screenshot-wide.png");
      expect(pwaCfg).toContain("privacy.html");
      expect(pwaCfg).toContain("offline.html");
      expect(pwaCfg).toContain("screenshots:");

      const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      const icon192 = await readFile(path.join(directory, "packages/ui/public/pwa-192.png"));
      expect([...icon192.subarray(0, 8)]).toEqual(pngMagic);
      const icon512 = await readFile(path.join(directory, "packages/ui/public/pwa-512.png"));
      expect([...icon512.subarray(0, 8)]).toEqual(pngMagic);

      expect(written).toContain("apps/desktop/build/icon.png");
      expect(written).toContain("apps/desktop/build/entitlements.mac.plist");
      const desktopIcon = await readFile(path.join(directory, "apps/desktop/build/icon.png"));
      expect([...desktopIcon.subarray(0, 8)]).toEqual(pngMagic);
      const entitlements = await readFile(
        path.join(directory, "apps/desktop/build/entitlements.mac.plist"),
        "utf8",
      );
      expect(entitlements).toContain("com.apple.security.cs.allow-jit");
      const builderYml = await readFile(
        path.join(directory, "apps/desktop/electron-builder.yml"),
        "utf8",
      );
      expect(builderYml).toContain("icon: build/icon.png");
      expect(builderYml).toContain("entitlements: build/entitlements.mac.plist");
    },
    scaffoldTimeout,
  );

  test(
    "createProject scaffolds Chrome extension icons",
    async () => {
      const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-"));
      dirs.push(root);
      const directory = path.join(root, "chrome-app");

      const config = createDefaultConfig({
        name: "Chrome App",
        slug: "chrome-app",
        appId: "com.example.chromeapp",
        template: "blank",
        targets: { electron: false, chrome: true, android: false },
      });

      const written = await createProject({
        name: "Chrome App",
        directory,
        config,
      });

      expect(written).toContain("apps/browser/icons/icon-16.png");
      expect(written).toContain("apps/browser/icons/icon-48.png");
      expect(written).toContain("apps/browser/icons/icon-128.png");
      const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      const icon16 = await readFile(path.join(directory, "apps/browser/icons/icon-16.png"));
      expect([...icon16.subarray(0, 8)]).toEqual(pngMagic);
      const manifest = JSON.parse(
        await readFile(path.join(directory, "apps/browser/manifest.json"), "utf8"),
      );
      expect(manifest.icons["128"]).toBe("icons/icon-128.png");
      expect(manifest.action.default_icon["16"]).toBe("icons/icon-16.png");
      expect(manifest.description).toBe("Chrome App — multi-target PWA");
    },
    scaffoldTimeout,
  );

  test("renderElectronBuilderYml points at scaffolded build assets", () => {
    const config = createDefaultConfig({
      name: "Pack App",
      slug: "pack-app",
      appId: "com.example.packapp",
      template: "blank",
    });
    const yml = renderElectronBuilderYml(config);
    expect(yml).toContain("icon: build/icon.png");
    expect(yml).toContain("entitlements: build/entitlements.mac.plist");
    expect(yml).toContain("entitlementsInherit: build/entitlements.mac.plist");
  });

  test(
    "createProject tooling opt-in writes bunfig and scripts",
    async () => {
      const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-"));
      dirs.push(root);
      const directory = path.join(root, "tooling-app");

      const config = createDefaultConfig({
        name: "Tooling App",
        slug: "tooling-app",
        appId: "com.example.toolingapp",
        template: "blank",
        targets: { electron: false, chrome: false, android: false },
      });

      const written = await createProject({
        name: "Tooling App",
        directory,
        config,
        tooling: true,
      });

      expect(written).toContain("bunfig.toml");
      const pkg = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
      expect(pkg.scripts.lint).toBe("bun lint --no-script");
      expect(pkg.scripts["lint:fix"]).toBe("bun lint --no-script --fix");
      expect(pkg.scripts.fmt).toBe("bun fmt --no-script");
      expect(pkg.scripts["fmt:check"]).toBe("bun fmt --no-script --check");
      expect(pkg.scripts.check).toBe("bun check --no-script -b");

      const bunfig = await readFile(path.join(directory, "bunfig.toml"), "utf8");
      expect(bunfig).toContain("printWidth = 100");
      expect(bunfig).toContain("apps/mobile/android");
    },
    scaffoldTimeout,
  );

  test("applyTokens replaces placeholders", () => {
    const tokens = tokensFromConfig(
      createDefaultConfig({
        name: "X",
        slug: "x",
        appId: "com.x",
        template: "blank",
        description: "X description",
        author: "Pat",
      }),
      "npm",
    );
    expect(applyTokens("Hello {{APP_NAME}} ({{APP_SLUG}}) via {{PM_INSTALL}}", tokens)).toBe(
      "Hello X (x) via npm install",
    );
    expect(applyTokens("{{APP_DESCRIPTION}} by {{APP_AUTHOR}} ({{YEAR}})", tokens)).toBe(
      `X description by Pat (${new Date().getFullYear()})`,
    );
  });

  test("listScaffoldFiles includes polish stubs", () => {
    const files = listScaffoldFiles(
      { web: true, electron: false, chrome: false, android: false },
      "basic",
    );
    expect(files).toContain(".editorconfig");
    expect(files).toContain("LICENSE");
    expect(files).toContain("CONTRIBUTING.md");
    expect(files).toContain("packages/ui/public/robots.txt");
    expect(files).toContain("packages/ui/public/sitemap.xml");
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

  test("planElectronBuild returns vite then builder with desktop cwd", () => {
    const plans = planElectronBuild("/tmp/app", true);
    expect(plans.vite.args).toEqual(["build"]);
    expect(plans.vite.cwd.replaceAll("\\", "/")).toBe("/tmp/app/apps/desktop");
    expect(plans.builder.cwd.replaceAll("\\", "/")).toBe("/tmp/app/apps/desktop");
    expect(plans.builder.args).toContain("portable");
  });

  test("planExpoPrebuild uses CI=1 and apps/mobile", () => {
    const plan = planExpoPrebuild("/tmp/app", "apps/mobile");
    expect(plan.cwd.replaceAll("\\", "/")).toBe("/tmp/app/apps/mobile");
    expect(plan.args).toEqual(["prebuild", "--platform", "android"]);
    expect(plan.env?.CI).toBe("1");
    // falls back to bare name when bin is missing in the fixture path
    expect(plan.command.replaceAll("\\", "/")).toMatch(/expo$/);
  });

  test("planExpoRunAndroidRelease uses variant release", () => {
    const plan = planExpoRunAndroidRelease("/tmp/app", "apps/mobile");
    expect(plan.cwd.replaceAll("\\", "/")).toBe("/tmp/app/apps/mobile");
    expect(plan.args).toEqual(["run:android", "--variant", "release"]);
    expect(plan.command.replaceAll("\\", "/")).toMatch(/expo$/);
  });

  test("android scaffold enables apps/* workspaces and apps/mobile", async () => {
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
    expect(pkg.workspaces).toEqual(["apps/*", "packages/*"]);
    expect(pkg.author).toBe("Ada <ada@example.com>");
    expect(pkg.description).toBe("Android smoke");
    expect(pkg.scripts["dev:android"]).toBe("magic-pwa dev android");
    expect(pkg.scripts["build:android:release"]).toBe("magic-pwa build android --release");
    expect(pkg.scripts["verify:android"]).toBe("bun run --cwd apps/mobile verify");
    expect(pkg.scripts["dev:web"]).toBe("bun run --cwd apps/web dev");
    expect(pkg.devDependencies.typescript).toBe("~6.0.3");
    expect(pkg.devDependencies["@involvex/magic-pwa"]).toMatch(/^\^\d+\.\d+\.\d+$/);

    const expoPkg = JSON.parse(
      await readFile(path.join(directory, "apps/mobile/package.json"), "utf8"),
    );
    expect(expoPkg.name).toBe("@android-app/mobile");
    expect(expoPkg.dependencies.expo).toBe("~58.1.1");
    expect(expoPkg.dependencies["react-native"]).toBe("0.88.1");
    expect(expoPkg.dependencies.react).toBe("19.3.0");
    expect(expoPkg.dependencies["expo-haptics"]).toBe("~58.0.8");
    expect(expoPkg.dependencies["expo-constants"]).toBe("~58.0.16");
    expect(expoPkg.dependencies["expo-system-ui"]).toBe("~58.0.7");
    expect(expoPkg.dependencies["expo-build-properties"]).toBe("~58.0.12");
    expect(expoPkg.dependencies["react-native-safe-area-context"]).toBe("~5.11.1");
    expect(expoPkg.dependencies["react-native-webview"]).toBe("14.0.1");
    expect(expoPkg.dependencies["@dr.pogodin/react-native-static-server"]).toBeUndefined();
    expect(expoPkg.devDependencies.typescript).toBe("~6.0.3");
    expect(expoPkg.scripts.verify).toBe("bunx expo install --fix && bunx expo-doctor --verbose");
    expect(expoPkg.scripts["android:release"]).toBe("expo run:android --variant release");
    expect(config.android.staticServer).toBe(false);

    const appJson = JSON.parse(
      await readFile(path.join(directory, "apps/mobile/app.json"), "utf8"),
    );
    expect(appJson.expo.userInterfaceStyle).toBe("automatic");
    expect(appJson.expo.android.usesCleartextTraffic).toBeUndefined();
    expect(appJson.expo.plugins).toEqual([
      "expo-system-ui",
      ["expo-build-properties", { android: { usesCleartextTraffic: true } }],
    ]);

    const devHost = JSON.parse(
      await readFile(path.join(directory, "apps/mobile/dev-host.json"), "utf8"),
    );
    expect(devHost.url).toBeNull();
  });

  test("staticServer adds native loopback deps to mobile package", async () => {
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
      await readFile(path.join(directory, "apps/mobile/package.json"), "utf8"),
    );
    expect(expoPkg.dependencies["@dr.pogodin/react-native-static-server"]).toBe("^0.28.1");
    expect(expoPkg.dependencies["@dr.pogodin/react-native-fs"]).toBe("^2.41.0");

    const magic = JSON.parse(
      await readFile(path.join(directory, "apps/mobile/magic.config.json"), "utf8"),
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
    const uiPkg = JSON.parse(
      await readFile(path.join(directory, "packages/ui/package.json"), "utf8"),
    );
    expect(uiPkg.dependencies.vue).toBe("^3.5.13");
    expect(uiPkg.dependencies.react).toBeUndefined();

    const webPkg = JSON.parse(
      await readFile(path.join(directory, "apps/web/package.json"), "utf8"),
    );
    expect(webPkg.devDependencies["@vitejs/plugin-vue"]).toBe("^6.1.1");
    expect(webPkg.devDependencies["@vitejs/plugin-react"]).toBeUndefined();

    const app = await readFile(path.join(directory, "packages/ui/src/App.vue"), "utf8");
    expect(app).toContain("Vue App");
    expect(app).toContain("PlatformPanel");
    expect(app).toContain("Samples");
    expect(app).toContain("setHashRoute");
    expect(app).not.toContain("{{APP_NAME}}");

    const webCfg = await readFile(path.join(directory, "apps/web/vite.config.ts"), "utf8");
    expect(webCfg).toContain("@vitejs/plugin-vue");
    expect(webCfg).toContain("VitePWA");
  });

  test("theme light tokens land in html and magic config", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-"));
    dirs.push(root);
    const directory = path.join(root, "theme-app");

    const config = createDefaultConfig({
      name: "Theme App",
      slug: "theme-app",
      appId: "com.example.themeapp",
      template: "basic",
      author: "Ada <ada@example.com>",
      description: "Theme smoke",
      theme: "light",
      targets: { electron: false, chrome: false, android: true },
    });

    await createProject({ name: "Theme App", directory, config, theme: "light" });

    const html = await readFile(path.join(directory, "packages/ui/index.html"), "utf8");
    expect(html).toContain('data-theme="light"');
    expect(html).toContain('content="#f8fafc"');
    expect(html).not.toContain("{{THEME}}");

    const themeLib = await readFile(path.join(directory, "packages/ui/src/lib/theme.ts"), "utf8");
    expect(themeLib).toContain('"light"');
    expect(themeLib).not.toContain("{{THEME}}");

    const magic = JSON.parse(
      await readFile(path.join(directory, "apps/mobile/magic.config.json"), "utf8"),
    );
    expect(magic.backgroundColor).toBe("#f8fafc");
    expect(magic.statusBarStyle).toBe("dark");

    const appJson = await readFile(path.join(directory, "apps/mobile/app.json"), "utf8");
    expect(appJson).toContain("./assets/icon.png");
    expect(appJson).toContain("#f8fafc");
  });

  test(
    "svelte template scaffolds Svelte deps and App.svelte",
    async () => {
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
      const uiPkg = JSON.parse(
        await readFile(path.join(directory, "packages/ui/package.json"), "utf8"),
      );
      expect(uiPkg.dependencies.svelte).toBe("^5.46.4");
      expect(uiPkg.dependencies.react).toBeUndefined();

      const desktopPkg = JSON.parse(
        await readFile(path.join(directory, "apps/desktop/package.json"), "utf8"),
      );
      expect(desktopPkg.devDependencies["@sveltejs/vite-plugin-svelte"]).toBe("^7.3.2");

      const app = await readFile(path.join(directory, "packages/ui/src/App.svelte"), "utf8");
      expect(app).toContain("Svelte App");
      expect(app).not.toContain("{{APP_NAME}}");

      const svelteCfg = await readFile(
        path.join(directory, "packages/ui/svelte.config.js"),
        "utf8",
      );
      expect(svelteCfg).toContain("vitePreprocess");

      const electronCfg = await readFile(
        path.join(directory, "apps/desktop/electron.vite.config.ts"),
        "utf8",
      );
      expect(electronCfg).toContain("@sveltejs/vite-plugin-svelte");
      expect(electronCfg).not.toContain("VitePWA");
    },
    scaffoldTimeout,
  );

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
      const app = await readFile(path.join(directory, `packages/ui/src/App.${ext}`), "utf8");
      expect(app).toContain("Blank App");
      expect(app).toContain("Blank Magic-PWA shell");
      expect(app).not.toContain("PlatformPanel");
      expect(app).not.toContain("{{APP_NAME}}");
    }
  });

  test("createProject with npm adapts scripts and skips bun-only tooling", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-"));
    dirs.push(root);
    const directory = path.join(root, "npm-app");

    const config = createDefaultConfig({
      name: "Npm App",
      slug: "npm-app",
      appId: "com.example.npmapp",
      template: "blank",
      author: "Ada <ada@example.com>",
      description: "npm smoke",
      targets: { electron: false, chrome: false, web: true, android: true },
    });

    const written = await createProject({
      name: "Npm App",
      directory,
      config,
      tooling: true,
      packageManager: "npm",
    });

    expect(written).not.toContain("bunfig.toml");
    const pkg = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
    expect(pkg.scripts.dev).toBe("npm run dev -w apps/web");
    expect(pkg.scripts["dev:web"]).toBe("npm run dev -w apps/web");
    expect(pkg.scripts["verify:android"]).toBe("npm run verify -w apps/mobile");
    expect(pkg.scripts.lint).toBeUndefined();
    expect(pkg.trustedDependencies).toBeUndefined();

    const mobile = JSON.parse(
      await readFile(path.join(directory, "apps/mobile/package.json"), "utf8"),
    );
    expect(mobile.scripts.verify).toBe("npx expo install --fix && npx expo-doctor --verbose");

    const readme = await readFile(path.join(directory, "README.md"), "utf8");
    expect(readme).toContain("npm install");
    expect(readme).toContain("npm run dev");
    expect(readme).not.toContain("{{PM_INSTALL}}");
  });
});
