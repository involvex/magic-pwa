import { describe, expect, spyOn, test } from "bun:test";
import { logger } from "@involvex/magic-pwa-core";
import { COMPLETION_SHELLS } from "../cli-manifest";
import { generateCompletions } from "../completions";
import { completionsCommand } from "./completions";

describe("generateCompletions", () => {
  for (const shell of COMPLETION_SHELLS) {
    test(`${shell} includes core command surface`, () => {
      const script = generateCompletions(shell);
      expect(script).toContain("create");
      expect(script).toContain("build");
      expect(script).toContain("dev");
      expect(script).toContain("doctor");
      expect(script).toContain("completions");
      expect(script).toContain("android");
      expect(script).toMatch(/--template|-l 'template'/);
      expect(script).toContain("basic");
      expect(script).toContain("vue-blank");
      expect(script).toMatch(/--portable|-l portable/);
    });
  }

  test("powershell registers magic-pwa and magic-pwa.exe", () => {
    const script = generateCompletions("powershell");
    expect(script).toContain("Register-ArgumentCompleter -Native -CommandName magic-pwa");
    expect(script).toContain("Register-ArgumentCompleter -Native -CommandName magic-pwa.exe");
  });

  test("bash uses complete -F", () => {
    expect(generateCompletions("bash")).toContain("complete -F _magic_pwa magic-pwa");
  });

  test("zsh is a compdef script", () => {
    expect(generateCompletions("zsh")).toContain("#compdef magic-pwa");
  });

  test("fish uses complete -c magic-pwa", () => {
    expect(generateCompletions("fish")).toContain("complete -c magic-pwa -f");
  });
});

describe("completionsCommand", () => {
  test("unknown shell sets exit code and does not throw", async () => {
    const prev = process.exitCode;
    const error = spyOn(logger, "error").mockImplementation(() => {});
    try {
      process.exitCode = 0;
      await completionsCommand(["cmd"]);
      expect(process.exitCode).toBe(1);
      expect(error).toHaveBeenCalled();
    } finally {
      error.mockRestore();
      process.exitCode = prev ?? 0;
    }
  });

  test("missing shell sets exit code", async () => {
    const prev = process.exitCode;
    const error = spyOn(logger, "error").mockImplementation(() => {});
    try {
      process.exitCode = 0;
      await completionsCommand([]);
      expect(process.exitCode).toBe(1);
      expect(error).toHaveBeenCalled();
    } finally {
      error.mockRestore();
      process.exitCode = prev ?? 0;
    }
  });
});
