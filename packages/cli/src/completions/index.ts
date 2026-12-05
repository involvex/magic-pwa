import type { CompletionShell } from "../cli-manifest";
import { generateBashCompletions } from "./bash";
import { generateFishCompletions } from "./fish";
import { generatePowerShellCompletions } from "./powershell";
import { generateZshCompletions } from "./zsh";

export function generateCompletions(shell: CompletionShell): string {
  switch (shell) {
    case "powershell":
      return generatePowerShellCompletions();
    case "bash":
      return generateBashCompletions();
    case "zsh":
      return generateZshCompletions();
    case "fish":
      return generateFishCompletions();
    default: {
      const _exhaustive: never = shell;
      throw new Error(`Unsupported shell: ${String(_exhaustive)}`);
    }
  }
}

export {
  generateBashCompletions,
  generateFishCompletions,
  generatePowerShellCompletions,
  generateZshCompletions,
};
