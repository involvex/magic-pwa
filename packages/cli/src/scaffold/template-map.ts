import type { PwaTemplate } from "@involvex/magic-pwa-core";

export type UiFramework = "react" | "vue" | "svelte";
export type UiVariant = "basic" | "blank";

export type TemplateLayers = {
  framework: UiFramework;
  variant: UiVariant;
};

export function resolveTemplateLayers(template: PwaTemplate): TemplateLayers {
  switch (template) {
    case "blank":
      return { framework: "react", variant: "blank" };
    case "vue":
      return { framework: "vue", variant: "basic" };
    case "svelte":
      return { framework: "svelte", variant: "basic" };
    case "basic":
    default:
      return { framework: "react", variant: "basic" };
  }
}

export function isReactTemplate(template: PwaTemplate): boolean {
  return template === "basic" || template === "blank";
}
