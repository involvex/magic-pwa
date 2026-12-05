import path from "node:path";
import * as p from "@clack/prompts";
import pc from "picocolors";
import {
  ALL_TARGETS,
  createDefaultConfig,
  hasNoTargetFlags,
  parseNoTargetFlags,
  resolveCreateTargetFlags,
  toAppId,
  toKebabCase,
  type BuildTarget,
  type PwaTemplate,
  type ScaffoldTheme,
  type TargetFlags,
} from "@involvex/magic-pwa-core";
import { createProject } from "../scaffold/create-project";
import { initGitRepo } from "../scaffold/git-init";
import { writeGithubWorkflows } from "../scaffold/github-workflows";
import {
  installCommand,
  packageManagerSelectOptions,
  planInstall,
  positionalArgs,
  type PackageManager,
  readPackageManagerFlag,
  runScriptCommand,
} from "../utils/package-manager";
import { runCommand } from "../utils/spawn";

function isCancel(value: unknown): boolean {
  return p.isCancel(value);
}

function readFlag(argv: string[], name: string): string | undefined {
  const eq = argv.find((a) => a.startsWith(`${name}=`));
  if (eq) return eq.slice(name.length + 1);
  const idx = argv.findIndex((a) => a === name);
  if (idx >= 0 && argv[idx + 1] && !argv[idx + 1]!.startsWith("-")) {
    return argv[idx + 1];
  }
  return undefined;
}

function hasFlag(argv: string[], name: string): boolean {
  return argv.includes(name);
}

type OptIn = "yes" | "no" | "ask";

function resolveOptIn(argv: string[], yesFlag: string, noFlag: string): OptIn {
  if (hasFlag(argv, yesFlag)) return "yes";
  if (hasFlag(argv, noFlag)) return "no";
  return "ask";
}

async function confirmOptIn(
  message: string,
  mode: OptIn,
  options: { defaultYes?: boolean; nonTtyDefault?: boolean } = {},
): Promise<boolean> {
  if (mode === "yes") return true;
  if (mode === "no") return false;
  if (!process.stdin.isTTY) return options.nonTtyDefault ?? false;

  const answered = await p.confirm({
    message,
    initialValue: options.defaultYes ?? false,
  });
  if (isCancel(answered)) {
    p.cancel("Cancelled");
    process.exit(0);
  }
  return Boolean(answered);
}

async function resolvePackageManager(argv: string[]): Promise<PackageManager> {
  const fromFlag = readPackageManagerFlag(argv);
  if (fromFlag) return fromFlag;
  if (!process.stdin.isTTY) return "bun";

  const answered = await p.select({
    message: "Package manager",
    options: packageManagerSelectOptions(),
    initialValue: "bun",
  });
  if (isCancel(answered)) {
    p.cancel("Cancelled");
    process.exit(0);
  }
  return answered as PackageManager;
}

async function resolveCreateTargets(argv: string[]): Promise<Partial<TargetFlags>> {
  const flagOverrides = parseNoTargetFlags(argv);
  if (hasNoTargetFlags(argv) || !process.stdin.isTTY) {
    return resolveCreateTargetFlags({ flagOverrides });
  }

  const answered = await p.multiselect({
    message: "Build targets (space to toggle)",
    options: [
      { value: "web", label: "Web", hint: "Vite + vite-plugin-pwa" },
      { value: "electron", label: "Electron", hint: "electron-vite desktop" },
      { value: "chrome", label: "Chrome", hint: "MV3 side panel" },
      { value: "android", label: "Android", hint: "Expo WebView" },
    ],
    initialValues: [...ALL_TARGETS],
    required: true,
  });
  if (isCancel(answered)) {
    p.cancel("Cancelled");
    process.exit(0);
  }

  return resolveCreateTargetFlags({
    flagOverrides: {},
    selected: answered as BuildTarget[],
  });
}

export async function createCommand(argv: string[]): Promise<void> {
  const positional = positionalArgs(argv);
  const skipGit = hasFlag(argv, "--no-git");
  const ciMode = resolveOptIn(argv, "--ci", "--no-ci");
  const releaseMode = resolveOptIn(argv, "--release", "--no-release");
  const installMode = resolveOptIn(argv, "--install", "--no-install");

  let templateFlag: PwaTemplate | undefined;
  const templateValue = readFlag(argv, "--template") ?? readFlag(argv, "-t");
  if (
    templateValue === "basic" ||
    templateValue === "blank" ||
    templateValue === "vue" ||
    templateValue === "vue-blank" ||
    templateValue === "svelte" ||
    templateValue === "svelte-blank"
  ) {
    templateFlag = templateValue;
  }

  const appIdFlag = readFlag(argv, "--app-id");
  const authorFlag = readFlag(argv, "--author");
  const descriptionFlag = readFlag(argv, "--description");
  const themeFlagRaw = readFlag(argv, "--theme");
  let themeFlag: ScaffoldTheme | undefined;
  if (themeFlagRaw === "dark" || themeFlagRaw === "light") {
    themeFlag = themeFlagRaw;
  }

  p.intro(pc.bgCyan(pc.black(" magic-pwa create ")));

  let name = positional[0];
  if (!name) {
    const answered = await p.text({
      message: "Project name",
      placeholder: "my-pwa",
      validate: (v) => (v?.trim() ? undefined : "Name is required"),
    });
    if (isCancel(answered)) {
      p.cancel("Cancelled");
      process.exit(0);
    }
    name = String(answered);
  }

  const slug = toKebabCase(name);
  const directory = path.resolve(process.cwd(), slug);

  let template = templateFlag;
  if (!template) {
    const answered = await p.select({
      message: "Template",
      options: [
        { value: "basic", label: "basic", hint: "React demo UI + platform bridge" },
        { value: "blank", label: "blank", hint: "React minimal shell" },
        { value: "vue", label: "vue", hint: "Vue 3 demo UI + platform bridge" },
        { value: "vue-blank", label: "vue-blank", hint: "Vue 3 minimal shell" },
        { value: "svelte", label: "svelte", hint: "Svelte 5 demo UI + platform bridge" },
        {
          value: "svelte-blank",
          label: "svelte-blank",
          hint: "Svelte 5 minimal shell",
        },
      ],
      initialValue: "basic",
    });
    if (isCancel(answered)) {
      p.cancel("Cancelled");
      process.exit(0);
    }
    template = answered as PwaTemplate;
  }

  let appId = appIdFlag ?? toAppId(slug, "com.example");
  if (!appIdFlag) {
    const appIdAnswer = await p.text({
      message: "App ID (reverse domain)",
      initialValue: appId,
      validate: (v) =>
        v && /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i.test(v)
          ? undefined
          : "Use reverse-domain form, e.g. com.example.myapp",
    });
    if (isCancel(appIdAnswer)) {
      p.cancel("Cancelled");
      process.exit(0);
    }
    appId = String(appIdAnswer);
  }

  let description = descriptionFlag ?? `${name} — multi-target PWA`;
  if (!descriptionFlag) {
    const descriptionAnswer = await p.text({
      message: "Description",
      initialValue: description,
      validate: (v) => (v?.trim() ? undefined : "Description is required (electron-builder)"),
    });
    if (isCancel(descriptionAnswer)) {
      p.cancel("Cancelled");
      process.exit(0);
    }
    description = String(descriptionAnswer).trim();
  }

  let author = authorFlag ?? "";
  if (!authorFlag) {
    const authorAnswer = await p.text({
      message: "Author (name or Name <email@domain>)",
      placeholder: "Your Name <you@example.com>",
      validate: (v) => (v?.trim() ? undefined : "Author is required (electron-builder)"),
    });
    if (isCancel(authorAnswer)) {
      p.cancel("Cancelled");
      process.exit(0);
    }
    author = String(authorAnswer).trim();
  }

  let theme: ScaffoldTheme = themeFlag ?? "dark";
  if (!themeFlag) {
    if (process.stdin.isTTY) {
      const themeAnswer = await p.select({
        message: "Default UI theme",
        options: [
          { value: "dark", label: "Dark", hint: "Slate background" },
          { value: "light", label: "Light", hint: "Soft light background" },
        ],
        initialValue: "dark",
      });
      if (isCancel(themeAnswer)) {
        p.cancel("Cancelled");
        process.exit(0);
      }
      theme = themeAnswer as ScaffoldTheme;
    } else {
      theme = "dark";
    }
  }

  const packageManager = await resolvePackageManager(argv);
  const targetFlags = await resolveCreateTargets(argv);

  const wantCi = await confirmOptIn("Scaffold GitHub Actions CI workflow?", ciMode);
  const wantRelease = await confirmOptIn(
    "Scaffold GitHub Actions Release workflow (tag v*)?",
    releaseMode,
  );

  let wantTooling = false;
  if (packageManager === "bun") {
    const toolingMode = resolveOptIn(argv, "--tooling", "--no-tooling");
    wantTooling = await confirmOptIn("Add bun lint, fmt, and check scripts?", toolingMode, {
      defaultYes: true,
      nonTtyDefault: true,
    });
  }

  const wantInstall = await confirmOptIn(
    `Install dependencies with ${packageManager}?`,
    installMode,
    {
      defaultYes: true,
      // Non-TTY scaffolds (agents/CI) skip install unless --install
      nonTtyDefault: false,
    },
  );

  const config = createDefaultConfig({
    name,
    slug,
    appId,
    template,
    description,
    author,
    targets: targetFlags,
    theme,
  });

  const s = p.spinner();
  s.start("Scaffolding project…");
  try {
    const files = await createProject({
      name,
      directory,
      config,
      tooling: wantTooling,
      packageManager,
      theme,
    });
    const workflowFiles = await writeGithubWorkflows(directory, config, {
      ci: wantCi,
      release: wantRelease,
      tooling: wantTooling,
      packageManager,
    });
    s.stop(`Wrote ${files.length + workflowFiles.length} files`);
  } catch (error) {
    s.stop("Scaffold failed");
    throw error;
  }

  if (!skipGit) {
    const gitSpinner = p.spinner();
    gitSpinner.start("Initializing git…");
    try {
      await initGitRepo(directory);
      gitSpinner.stop("Git repository ready");
    } catch {
      gitSpinner.stop("Skipped git init (git unavailable or failed)");
    }
  }

  let installed = false;
  if (wantInstall) {
    const installSpinner = p.spinner();
    installSpinner.start(`Running ${installCommand(packageManager)}…`);
    try {
      await runCommand(planInstall(packageManager, directory));
      installSpinner.stop("Dependencies installed");
      installed = true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      installSpinner.stop(`Install failed: ${message}`);
      p.log.warn(`Run ${installCommand(packageManager)} yourself inside ${slug}`);
    }
  }

  const next = [`cd ${slug}`];
  if (!installed) {
    next.push(installCommand(packageManager));
  }
  if (wantCi || wantRelease) {
    next.push("# push to GitHub to run Actions (CI on main; Release on tag v*)");
  }
  next.push(
    config.targets.electron
      ? runScriptCommand(packageManager, "dev")
      : runScriptCommand(packageManager, "dev:web"),
    runScriptCommand(packageManager, "build"),
  );

  p.note(next.join("\n"), "Next steps");
  p.outro(pc.green("Done"));
}
