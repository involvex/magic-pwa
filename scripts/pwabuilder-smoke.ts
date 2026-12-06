/**
 * Scaffold → web build → PWABuilder manifest validation smoke test.
 * Run from repo root: bun scripts/pwabuilder-smoke.ts
 */
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { $ } from "bun";
import { createDefaultConfig } from "../packages/core/src/schema";
import { createProject } from "../packages/cli/src/scaffold/create-project";

type ValidationRow = {
  member?: string;
  category?: string;
  errorString?: string;
  displayString?: string;
  valid?: boolean;
};

async function main(): Promise<void> {
  const root = await mkdtemp(path.join(tmpdir(), "magic-pwa-pwabuilder-"));
  const appDir = path.join(root, "pwabuilder-smoke");
  const config = createDefaultConfig({
    name: "PWABuilder Smoke",
    slug: "pwabuilder-smoke",
    appId: "com.example.pwabuildersmoke",
    description: "PWABuilder Smoke — multi-target PWA",
    author: "Magic PWA",
    template: "basic",
    targets: { web: true, electron: false, chrome: false, android: false },
  });

  console.log(`Scaffolding in ${appDir}…`);
  await createProject({
    name: config.name,
    directory: appDir,
    config,
    tooling: false,
    packageManager: "bun",
    theme: "dark",
  });

  console.log("Installing dependencies…");
  await $`bun install`.cwd(appDir).quiet();

  console.log("Building web…");
  await $`bun run build`.cwd(appDir).quiet();

  const manifestPath = path.join(appDir, "dist/web/manifest.webmanifest");
  const manifestRaw = await readFile(manifestPath, "utf8");
  const manifest = JSON.parse(manifestRaw) as Record<string, unknown>;

  const swPath = path.join(appDir, "dist/web/sw.js");
  const privacyPath = path.join(appDir, "dist/web/privacy.html");
  const offlinePath = path.join(appDir, "dist/web/offline.html");
  for (const file of [swPath, privacyPath, offlinePath]) {
    await readFile(file);
  }

  const { validateManifest, validateRequiredFields } =
    await import("@pwabuilder/manifest-validation");

  const requiredResults = (await validateRequiredFields(manifest)) as ValidationRow[];
  const allResults = (await validateManifest(manifest)) as ValidationRow[];

  const failedRequired = requiredResults.filter((row) => row.valid === false);
  const failedAll = allResults.filter((row) => row.valid === false);

  const report = {
    manifestPath,
    requiredPass: failedRequired.length === 0,
    requiredFailures: failedRequired,
    otherFailures: failedAll.filter((row) => row.category !== "required"),
  };

  console.log(JSON.stringify(report, null, 2));

  await rm(root, { recursive: true, force: true });

  if (failedRequired.length > 0) {
    process.exit(1);
  }

  console.log("PWABuilder manifest smoke: OK");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
