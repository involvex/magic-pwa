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

function isCancel(value: unknown): boolean {
  return p.isCancel(value);
}

export async function createCommand(argv: string[]): Promise<void> {
  const positional = argv.filter((a) => !a.startsWith("-"));
  const flags = parseNoTargetFlags(argv);

  let templateFlag: PwaTemplate | undefined;
  const templateIdx = argv.findIndex((a) => a === "--template" || a === "-t");
  if (templateIdx >= 0 && argv[templateIdx + 1]) {
    const value = argv[templateIdx + 1];
    if (value === "basic" || value === "blank") templateFlag = value;
  }
  const templateEq = argv.find((a) => a.startsWith("--template="));
  if (templateEq) {
    const value = templateEq.split("=")[1];
    if (value === "basic" || value === "blank") templateFlag = value;
  }

  let appIdFlag: string | undefined;
  const appIdIdx = argv.findIndex((a) => a === "--app-id");
  if (appIdIdx >= 0 && argv[appIdIdx + 1]) appIdFlag = argv[appIdIdx + 1];
  const appIdEq = argv.find((a) => a.startsWith("--app-id="));
  if (appIdEq) appIdFlag = appIdEq.split("=")[1];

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
        { value: "basic", label: "basic", hint: "demo UI + platform bridge" },
        { value: "blank", label: "blank", hint: "minimal shell" },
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

  const config = createDefaultConfig({
    name,
    slug,
    appId,
    template,
    targets: flags,
  });

  const s = p.spinner();
  s.start("Scaffolding project…");
  try {
    const files = await createProject({ name, directory, config });
    s.stop(`Wrote ${files.length} files`);
  } catch (error) {
    s.stop("Scaffold failed");
    throw error;
  }

  p.note(
    [
      `cd ${slug}`,
      "bun install",
      config.targets.electron ? "bun run dev" : "bun run dev:web",
      "bun run build",
    ].join("\n"),
    "Next steps",
  );
  p.outro(pc.green("Done"));
}
