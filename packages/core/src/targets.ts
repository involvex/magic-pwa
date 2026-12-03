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
