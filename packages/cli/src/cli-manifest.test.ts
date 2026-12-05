import { describe, expect, test } from "bun:test";
import { BuildTargetSchema, PwaTemplateSchema } from "@involvex/magic-pwa-core";
import {
  BUILD_TARGETS,
  CLI_COMMANDS,
  COMPLETION_SHELLS,
  PWA_TEMPLATES,
  THEME_VALUES,
  formatUsagePlain,
  isCompletionShell,
  topLevelCommandNames,
} from "./cli-manifest";
import { PACKAGE_MANAGERS } from "./utils/package-manager";

describe("cli-manifest", () => {
  test("templates match PwaTemplateSchema", () => {
    expect([...PWA_TEMPLATES]).toEqual([...PwaTemplateSchema.options]);
  });

  test("targets match BuildTargetSchema", () => {
    expect([...BUILD_TARGETS]).toEqual([...BuildTargetSchema.options]);
  });

  test("package managers match PACKAGE_MANAGERS", () => {
    const create = CLI_COMMANDS.find((c) => c.name === "create")!;
    const pm = create.flags?.find((f) => f.name === "--pm");
    expect(pm?.values).toEqual(PACKAGE_MANAGERS);
  });

  test("themes are dark and light", () => {
    expect([...THEME_VALUES]).toEqual(["dark", "light"]);
  });

  test("top-level commands include completions", () => {
    expect(topLevelCommandNames()).toEqual([
      "create",
      "build",
      "dev",
      "doctor",
      "completions",
    ]);
  });

  test("isCompletionShell accepts supported shells", () => {
    for (const shell of COMPLETION_SHELLS) {
      expect(isCompletionShell(shell)).toBe(true);
    }
    expect(isCompletionShell("cmd")).toBe(false);
  });

  test("formatUsagePlain includes completions and create flags", () => {
    const usage = formatUsagePlain();
    expect(usage).toContain("magic-pwa completions <powershell|bash|zsh|fish>");
    expect(usage).toContain("--template");
    expect(usage).toContain("basic|blank|vue");
    expect(usage).toContain("magic-pwa build [");
    expect(usage).toContain("--portable");
  });
});
