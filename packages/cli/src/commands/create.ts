import path from "node:path";
import * as p from "@clack/prompts";
import pc from "picocolors";
import {
  createDefaultConfig,
  parseNoTargetFlags,
  toAppId,
  toKebabCase,
  type PwaTemplate,
} from "@involvex/magic-pwa-core";
import { createProject } from "../scaffold/create-project";
import { initGitRepo } from "../scaffold/git-init";
import { writeGithubWorkflows } from "../scaffold/github-workflows";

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

export async function createCommand(argv: string[]): Promise<void> {
  const positional = argv.filter((a) => !a.startsWith("-"));
  const flags = parseNoTargetFlags(argv);
  const skipGit = hasFlag(argv, "--no-git");
  const ciMode = resolveOptIn(argv, "--ci", "--no-ci");
  const releaseMode = resolveOptIn(argv, "--release", "--no-release");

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

  const wantCi = await confirmOptIn("Scaffold GitHub Actions CI workflow?", ciMode);
  const wantRelease = await confirmOptIn(
    "Scaffold GitHub Actions Release workflow (tag v*)?",
    releaseMode,
  );
  const toolingMode = resolveOptIn(argv, "--tooling", "--no-tooling");
  const wantTooling = await confirmOptIn("Add bun lint, fmt, and check scripts?", toolingMode, {
    defaultYes: true,
    nonTtyDefault: true,
  });

  const config = createDefaultConfig({
    name,
    slug,
    appId,
    template,
    description,
    author,
    targets: flags,
  });

  const s = p.spinner();
  s.start("Scaffolding project…");
  try {
    const files = await createProject({ name, directory, config, tooling: wantTooling });
    const workflowFiles = await writeGithubWorkflows(directory, config, {
      ci: wantCi,
      release: wantRelease,
      tooling: wantTooling,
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

  const next = [`cd ${slug}`, "bun install"];
  if (wantCi || wantRelease) {
    next.push("# push to GitHub to run Actions (CI on main; Release on tag v*)");
  }
  next.push(config.targets.electron ? "bun run dev" : "bun run dev:web", "bun run build");

  p.note(next.join("\n"), "Next steps");
  p.outro(pc.green("Done"));
}
