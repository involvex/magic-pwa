import { BUILD_TARGETS, CLI_COMMANDS, COMPLETION_SHELLS } from "../cli-manifest";

function fishEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

export function generateFishCompletions(): string {
  const lines: string[] = [
    "# magic-pwa fish completions",
    "# Install: magic-pwa completions fish > ~/.config/fish/completions/magic-pwa.fish",
    "",
    "complete -c magic-pwa -f",
  ];

  for (const cmd of CLI_COMMANDS) {
    lines.push(
      `complete -c magic-pwa -n '__fish_use_subcommand' -a '${cmd.name}' -d '${fishEscape(cmd.description)}'`,
    );
  }

  const create = CLI_COMMANDS.find((c) => c.name === "create")!;
  for (const flag of create.flags ?? []) {
    const xa = flag.values?.length ? ` -xa '${flag.values.join(" ")}'` : "";
    if (flag.name.startsWith("--")) {
      lines.push(
        `complete -c magic-pwa -n '__fish_seen_subcommand_from create' -l '${flag.name.slice(2)}' -d '${fishEscape(flag.description)}'${xa}`,
      );
    }
    for (const alias of flag.aliases ?? []) {
      if (alias.startsWith("--")) {
        lines.push(
          `complete -c magic-pwa -n '__fish_seen_subcommand_from create' -l '${alias.slice(2)}' -d '${fishEscape(flag.description)}'${xa}`,
        );
      } else if (alias.startsWith("-") && !alias.startsWith("--")) {
        lines.push(
          `complete -c magic-pwa -n '__fish_seen_subcommand_from create' -s '${alias.slice(1)}' -d '${fishEscape(flag.description)}'${xa}`,
        );
      }
    }
  }

  lines.push(
    `complete -c magic-pwa -n '__fish_seen_subcommand_from build' -a '${BUILD_TARGETS.join(" ")}' -d 'Build target'`,
    `complete -c magic-pwa -n '__fish_seen_subcommand_from build' -l portable -d 'Electron Windows portable output'`,
    `complete -c magic-pwa -n '__fish_seen_subcommand_from build' -l release -d 'Android release APK via Expo'`,
    `complete -c magic-pwa -n '__fish_seen_subcommand_from dev' -a android -d 'Dev target'`,
    `complete -c magic-pwa -n '__fish_seen_subcommand_from completions' -a '${COMPLETION_SHELLS.join(" ")}' -d 'Shell'`,
    "",
  );

  return lines.join("\n");
}
