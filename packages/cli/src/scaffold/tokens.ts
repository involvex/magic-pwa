import type { MagicPwaConfig, PwaTemplate } from "@involvex/magic-pwa-core";

export type ScaffoldTokens = {
  APP_NAME: string;
  APP_SLUG: string;
  APP_ID: string;
  TEMPLATE: PwaTemplate;
  ANDROID_PACKAGE: string;
};

export function tokensFromConfig(config: MagicPwaConfig): ScaffoldTokens {
  return {
    APP_NAME: config.name,
    APP_SLUG: config.slug,
    APP_ID: config.appId,
    TEMPLATE: config.template,
    ANDROID_PACKAGE: config.android.packageName,
  };
}

export function applyTokens(input: string, tokens: ScaffoldTokens): string {
  return input
    .replaceAll("{{APP_NAME}}", tokens.APP_NAME)
    .replaceAll("{{APP_SLUG}}", tokens.APP_SLUG)
    .replaceAll("{{APP_ID}}", tokens.APP_ID)
    .replaceAll("{{TEMPLATE}}", tokens.TEMPLATE)
    .replaceAll("{{ANDROID_PACKAGE}}", tokens.ANDROID_PACKAGE);
}
