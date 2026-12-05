import { logger } from "@involvex/magic-pwa-core";
import { COMPLETION_SHELLS, isCompletionShell } from "../cli-manifest";
import { generateCompletions } from "../completions";

export async function completionsCommand(argv: string[]): Promise<void> {
  const shell = argv[0];
  if (!shell || !isCompletionShell(shell)) {
    logger.error(`Usage: magic-pwa completions <${COMPLETION_SHELLS.join("|")}>`);
    process.exitCode = 1;
    return;
  }

  const script = generateCompletions(shell);
  process.stdout.write(script.endsWith("\n") ? script : `${script}\n`);
}
