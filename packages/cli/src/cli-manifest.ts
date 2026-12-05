import { BuildTargetSchema, PwaTemplateSchema } from "@involvex/magic-pwa-core";
import { PACKAGE_MANAGERS } from "./utils/package-manager";

export const COMPLETION_SHELLS = ["powershell", "bash", "zsh", "fish"] as const;
export type CompletionShell = (typeof COMPLETION_SHELLS)[number];

export function isCompletionShell(value: string): value is CompletionShell {
  return (COMPLETION_SHELLS as readonly string[]).includes(value);
}

export const PWA_TEMPLATES = PwaTemplateSchema.options;
export const BUILD_TARGETS = BuildTargetSchema.options;
export const THEME_VALUES = ["dark", "light"] as const;

export type FlagSpec = {
  name: string;
  description: string;
  values?: readonly string[];
  aliases?: readonly string[];
};

export type CommandSpec = {
  name: string;
  description: string;
  /** Fixed positional / subcommand choices when applicable. */
  positionals?: readonly string[];
  positionalDescription?: string;
  flags?: readonly FlagSpec[];
  subcommands?: readonly CommandSpec[];
};

const createFlags: readonly FlagSpec[] = [
  {
    name: "--template",
    aliases: ["-t"],
    description: "UI template",
    values: PWA_TEMPLATES,
  },
  {
    name: "--theme",
    description: "Scaffold color theme",
    values: THEME_VALUES,
  },
  { name: "--app-id", description: "Reverse-domain application id" },
  { name: "--author", description: "Author for package metadata" },
  { name: "--description", description: "Short app description" },
  {
    name: "--pm",
    aliases: ["--package-manager"],
    description: "Package manager",
    values: PACKAGE_MANAGERS,
  },
  { name: "--install", description: "Run install after scaffold" },
  { name: "--no-install", description: "Skip install after scaffold" },
  { name: "--no-web", description: "Disable web target" },
  { name: "--no-electron", description: "Disable electron target" },
  { name: "--no-chrome", description: "Disable chrome target" },
  { name: "--no-android", description: "Disable android target" },
  { name: "--no-git", description: "Skip git init" },
  { name: "--ci", description: "Scaffold GitHub Actions CI" },
  { name: "--no-ci", description: "Skip CI workflow" },
  { name: "--release", description: "Scaffold GitHub Release workflow" },
  { name: "--no-release", description: "Skip Release workflow" },
  { name: "--tooling", description: "Add Bun lint/fmt/check" },
  { name: "--no-tooling", description: "Skip Bun tooling" },
];

export const CLI_COMMANDS: readonly CommandSpec[] = [
  {
    name: "create",
    description: "Scaffold a multi-target PWA project",
    positionalDescription: "Project name",
    flags: createFlags,
  },
  {
    name: "build",
    description: "Build one or all enabled targets",
    positionals: BUILD_TARGETS,
    positionalDescription: "Build target",
    flags: [
      { name: "--portable", description: "Electron Windows portable output" },
      { name: "--release", description: "Android release APK via Expo" },
    ],
  },
  {
    name: "dev",
    description: "Start a development target",
    positionals: ["android"],
    positionalDescription: "Dev target",
  },
  {
    name: "doctor",
    description: "Check local toolchain and project health",
  },
  {
    name: "completions",
    description: "Print a shell completion script",
    positionals: COMPLETION_SHELLS,
    positionalDescription: "Shell",
  },
];

export function topLevelCommandNames(): string[] {
  return CLI_COMMANDS.map((c) => c.name);
}

/** Flatten flag names including aliases for a command. */
export function flagNames(command: CommandSpec): string[] {
  const names: string[] = [];
  for (const flag of command.flags ?? []) {
    names.push(flag.name);
    if (flag.aliases) names.push(...flag.aliases);
  }
  return names;
}

/** Usage block for `--help` (no color). Kept curated for readability. */
export function formatUsagePlain(): string {
  const templates = PWA_TEMPLATES.join("|");
  const themes = THEME_VALUES.join("|");
  const pms = PACKAGE_MANAGERS.join("|");
  const targets = BUILD_TARGETS.join("|");
  const shells = COMPLETION_SHELLS.join("|");
  return [
    `  magic-pwa create <name> [--template ${templates}] [--theme ${themes}] [--app-id com.example.app]`,
    `                         [--author "Name <email>"] [--description "…"]`,
    `                         [--pm ${pms}] [--install|--no-install]`,
    `                         [--no-web] [--no-electron] [--no-chrome] [--no-android]`,
    `                         (TTY: interactive target multi-select when no --no-* flags)`,
    `                         [--no-git] [--ci|--no-ci] [--release|--no-release]`,
    `                         [--tooling|--no-tooling]`,
    `  magic-pwa build [${targets}] [--portable] [--release]`,
    `  magic-pwa dev android`,
    `  magic-pwa doctor`,
    `  magic-pwa completions <${shells}>`,
  ].join("\n");
}
