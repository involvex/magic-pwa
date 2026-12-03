import type { SpawnPlan } from "./spawn";

export const PACKAGE_MANAGERS = ["bun", "npm", "pnpm", "yarn"] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

export function isPackageManager(value: string): value is PackageManager {
  return (PACKAGE_MANAGERS as readonly string[]).includes(value);
}

export function parsePackageManager(value: string | undefined): PackageManager | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  return isPackageManager(normalized) ? normalized : undefined;
}

/** Prefer `--pm`; accept `--package-manager` as an alias. */
export function readPackageManagerFlag(argv: string[]): PackageManager | undefined {
  const raw = readArgValue(argv, "--pm") ?? readArgValue(argv, "--package-manager");
  const parsed = parsePackageManager(raw);
  if (raw && !parsed) {
    throw new Error(`Unknown package manager "${raw}". Use one of: ${PACKAGE_MANAGERS.join(", ")}`);
  }
  return parsed;
}

/** Flags whose next argv token is a value (not a positional name). */
export const CREATE_VALUE_FLAGS = new Set([
  "--template",
  "--theme",
  "-t",
  "--app-id",
  "--author",
  "--description",
  "--pm",
  "--package-manager",
]);

export function positionalArgs(argv: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg.startsWith("-")) {
      const name = arg.includes("=") ? arg.slice(0, arg.indexOf("=")) : arg;
      if (!arg.includes("=") && CREATE_VALUE_FLAGS.has(name)) i += 1;
      continue;
    }
    out.push(arg);
  }
  return out;
}

function readArgValue(argv: string[], name: string): string | undefined {
  const eq = argv.find((a) => a.startsWith(`${name}=`));
  if (eq) return eq.slice(name.length + 1);
  const idx = argv.findIndex((a) => a === name);
  if (idx >= 0 && argv[idx + 1] && !argv[idx + 1]!.startsWith("-")) {
    return argv[idx + 1];
  }
  return undefined;
}

/** How to invoke a package.json script from the shell / docs. */
export function runScriptCommand(pm: PackageManager, script: string): string {
  switch (pm) {
    case "bun":
    case "npm":
      return `${pm} run ${script}`;
    case "pnpm":
    case "yarn":
      return `${pm} ${script}`;
  }
}

/** Run a workspace package script from the repo root. */
export function runWorkspaceScript(pm: PackageManager, dir: string, script: string): string {
  switch (pm) {
    case "bun":
      return `bun run --cwd ${dir} ${script}`;
    case "npm":
      return `npm run ${script} -w ${dir}`;
    case "pnpm":
      return `pnpm --dir ${dir} run ${script}`;
    case "yarn":
      return `yarn --cwd ${dir} ${script}`;
  }
}

export function installCommand(pm: PackageManager): string {
  return `${pm} install`;
}

export function planInstall(pm: PackageManager, cwd: string): SpawnPlan {
  return {
    command: pm,
    args: ["install"],
    cwd,
  };
}

/** Local binary runner (prefers project deps). */
export function execBinary(pm: PackageManager): string {
  return pm === "bun" ? "bunx" : "npx";
}

export function packageManagerSelectOptions(): {
  value: PackageManager;
  label: string;
  hint?: string;
}[] {
  return [
    { value: "bun", label: "bun", hint: "default — Bun workspaces + tooling" },
    { value: "npm", label: "npm", hint: "Node.js package manager" },
    { value: "pnpm", label: "pnpm", hint: "fast, disk-efficient" },
    { value: "yarn", label: "yarn", hint: "Yarn classic / berry" },
  ];
}
