export {
  BuildTargetSchema,
  ExpoLoadModeSchema,
  MagicPwaConfigSchema,
  PwaTemplateSchema,
  createDefaultConfig,
  defineConfig,
  isBlankTemplate,
  themePalette,
  type BuildTarget,
  type ExpoLoadMode,
  type MagicPwaConfig,
  type PwaTemplate,
  type ScaffoldTheme,
} from "./schema";

export {
  ALL_TARGETS,
  DEFAULT_TARGET_FLAGS,
  hasNoTargetFlags,
  parseBuildArgs,
  parseNoTargetFlags,
  resolveCreateTargetFlags,
  resolveTargets,
  type TargetFlags,
} from "./targets";

export { logger } from "./logger";

export function toKebabCase(input: string): string {
  let value = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
  while (value.startsWith("-")) value = value.slice(1);
  while (value.endsWith("-")) value = value.slice(0, -1);
  return value;
}

export function toAppId(slug: string, prefix = "com.example"): string {
  const clean = slug.replace(/-/g, "");
  return `${prefix}.${clean || "app"}`;
}

export function serializeConfig(config: import("./schema").MagicPwaConfig): string {
  return `import { defineConfig } from '@involvex/magic-pwa';

export default defineConfig(${JSON.stringify(config, null, 2)});
`;
}
