import type { BuildTarget, MagicPwaConfig } from "./schema";
import { BuildTargetSchema } from "./schema";

export const ALL_TARGETS: BuildTarget[] = ["web", "electron", "chrome", "android"];

export type TargetFlags = {
  web: boolean;
  electron: boolean;
  chrome: boolean;
  android: boolean;
};

export function parseNoTargetFlags(args: string[]): Partial<TargetFlags> {
  const result: Partial<TargetFlags> = {};
  for (const arg of args) {
    if (arg === "--no-web") result.web = false;
    if (arg === "--no-electron") result.electron = false;
    if (arg === "--no-chrome") result.chrome = false;
    if (arg === "--no-android") result.android = false;
  }
  return result;
}

export const DEFAULT_TARGET_FLAGS: TargetFlags = {
  web: true,
  electron: true,
  chrome: true,
  android: true,
};

/** True when argv includes any `--no-<target>` create flag. */
export function hasNoTargetFlags(args: string[]): boolean {
  return Object.keys(parseNoTargetFlags(args)).length > 0;
}

/**
 * Resolve create-time targets.
 * Explicit `--no-*` flags win; otherwise a TTY multiselect selection is applied;
 * non-interactive / no selection keeps every target on.
 */
export function resolveCreateTargetFlags(options: {
  flagOverrides: Partial<TargetFlags>;
  selected?: BuildTarget[] | null;
}): TargetFlags {
  if (Object.keys(options.flagOverrides).length > 0) {
    return { ...DEFAULT_TARGET_FLAGS, ...options.flagOverrides };
  }
  if (options.selected && options.selected.length > 0) {
    const selected = new Set(options.selected);
    return {
      web: selected.has("web"),
      electron: selected.has("electron"),
      chrome: selected.has("chrome"),
      android: selected.has("android"),
    };
  }
  return { ...DEFAULT_TARGET_FLAGS };
}

export function resolveTargets(config: MagicPwaConfig, requested?: string | null): BuildTarget[] {
  if (requested) {
    const target = BuildTargetSchema.parse(requested);
    if (!config.targets[target]) {
      throw new Error(`Target "${target}" is disabled in magic-pwa.config.ts`);
    }
    return [target];
  }

  return ALL_TARGETS.filter((target) => config.targets[target]);
}

export function parseBuildArgs(argv: string[]): {
  target: BuildTarget | null;
  portable: boolean;
  release: boolean;
  rest: string[];
} {
  const rest: string[] = [];
  let target: BuildTarget | null = null;
  let portable = false;
  let release = false;

  for (const arg of argv) {
    if (arg === "--portable") {
      portable = true;
      continue;
    }
    if (arg === "--release") {
      release = true;
      continue;
    }
    if (arg.startsWith("-")) {
      rest.push(arg);
      continue;
    }
    if (!target) {
      const parsed = BuildTargetSchema.safeParse(arg);
      if (parsed.success) {
        target = parsed.data;
        continue;
      }
    }
    rest.push(arg);
  }

  return { target, portable, release, rest };
}
