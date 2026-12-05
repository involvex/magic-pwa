import pc from "picocolors";
import { logger } from "@involvex/magic-pwa-core";
import { createCommand } from "./commands/create";
import { buildCommand } from "./commands/build";
import { devCommand } from "./commands/dev";
import { doctorCommand } from "./commands/doctor";

function printHelp(): void {
  console.log(`
${pc.bold("magic-pwa")} — scaffold & build multi-target PWAs

${pc.cyan("Usage:")}
  magic-pwa create <name> [--template basic|blank|vue|vue-blank|svelte|svelte-blank] [--theme dark|light] [--app-id com.example.app]
                         [--author "Name <email>"] [--description "…"]
                         [--pm bun|npm|pnpm|yarn] [--install|--no-install]
                         [--no-web] [--no-electron] [--no-chrome] [--no-android]
                         (TTY: interactive target multi-select when no --no-* flags)
                         [--no-git] [--ci|--no-ci] [--release|--no-release]
                         [--tooling|--no-tooling]
  magic-pwa build [web|electron|chrome|android] [--portable] [--release]
  magic-pwa dev android
  magic-pwa doctor

${pc.cyan("Examples:")}
  bunx @involvex/magic-pwa create my-app --template basic --author "Ada <ada@example.com>"
  magic-pwa build electron --portable
  magic-pwa build android --release
  magic-pwa dev android
  magic-pwa build
`);
}

async function main(): Promise<void> {
  const [, , command, ...argv] = process.argv;

  if (!command || command === "-h" || command === "--help") {
    printHelp();
    return;
  }

  switch (command) {
    case "create":
      await createCommand(argv);
      break;
    case "build":
      await buildCommand(argv);
      break;
    case "dev":
      await devCommand(argv);
      break;
    case "doctor":
      await doctorCommand(argv);
      break;
    default:
      logger.error(`Unknown command: ${command}`);
      printHelp();
      process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  logger.error(message);
  process.exitCode = 1;
});
