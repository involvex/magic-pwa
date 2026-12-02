export {
  BuildTargetSchema,
  ExpoLoadModeSchema,
  MagicPwaConfigSchema,
  PwaTemplateSchema,
  createDefaultConfig,
  defineConfig,
  type BuildTarget,
  type ExpoLoadMode,
  type MagicPwaConfig,
  type PwaTemplate,
} from "./schema";

export {
  ALL_TARGETS,
  parseBuildArgs,
  parseNoTargetFlags,
  resolveTargets,
  type TargetFlags,
} from "./targets";

export { logger } from "./logger";

export function toKebabCase(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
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
