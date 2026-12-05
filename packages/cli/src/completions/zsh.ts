import {
  BUILD_TARGETS,
  CLI_COMMANDS,
  COMPLETION_SHELLS,
  PWA_TEMPLATES,
  THEME_VALUES,
} from "../cli-manifest";
import { PACKAGE_MANAGERS } from "../utils/package-manager";

function zshList(values: readonly string[]): string {
  return values.map((v) => `'${v}'`).join(" ");
}

export function generateZshCompletions(): string {
  const commandDescriptions = CLI_COMMANDS.map(
    (c) => `'${c.name}:${c.description.replace(/'/g, "")}'`,
  ).join(" ");

  return `#compdef magic-pwa
# magic-pwa zsh completions
# Install: magic-pwa completions zsh > ~/.zsh/completions/_magic-pwa
# Or: eval "$(magic-pwa completions zsh)"

_magic_pwa() {
  local -a commands templates themes pms targets shells
  commands=(${commandDescriptions})
  templates=(${zshList(PWA_TEMPLATES)})
  themes=(${zshList(THEME_VALUES)})
  pms=(${zshList(PACKAGE_MANAGERS)})
  targets=(${zshList(BUILD_TARGETS)})
  shells=(${zshList(COMPLETION_SHELLS)})

  local curcontext="\$curcontext" state state_descr line
  typeset -A opt_args

  _arguments -C \\
    '1:command:->commands' \\
    '*::arg:->args'

  case \$state in
    commands)
      _describe -t commands 'magic-pwa command' commands
      ;;
    args)
      case \$line[1] in
        create)
          _arguments \\
            '(--template -t)'{--template,-t}'[UI template]:template:(${PWA_TEMPLATES.join(" ")})' \\
            '--theme[Scaffold color theme]:theme:(${THEME_VALUES.join(" ")})' \\
            '--app-id[Reverse-domain application id]:app-id:' \\
            '--author[Author for package metadata]:author:' \\
            '--description[Short app description]:description:' \\
            '(--pm --package-manager)'{--pm,--package-manager}'[Package manager]:pm:(${PACKAGE_MANAGERS.join(" ")})' \\
            '--install[Run install after scaffold]' \\
            '--no-install[Skip install after scaffold]' \\
            '--no-web[Disable web target]' \\
            '--no-electron[Disable electron target]' \\
            '--no-chrome[Disable chrome target]' \\
            '--no-android[Disable android target]' \\
            '--no-git[Skip git init]' \\
            '--ci[Scaffold GitHub Actions CI]' \\
            '--no-ci[Skip CI workflow]' \\
            '--release[Scaffold GitHub Release workflow]' \\
            '--no-release[Skip Release workflow]' \\
            '--tooling[Add Bun lint/fmt/check]' \\
            '--no-tooling[Skip Bun tooling]' \\
            '1:project name:'
          ;;
        build)
          _arguments \\
            '1:target:(${BUILD_TARGETS.join(" ")})' \\
            '--portable[Electron Windows portable output]' \\
            '--release[Android release APK via Expo]'
          ;;
        dev)
          _arguments '1:target:(android)'
          ;;
        completions)
          _arguments '1:shell:(${COMPLETION_SHELLS.join(" ")})'
          ;;
        doctor) ;;
      esac
      ;;
  esac
}

_magic_pwa "$@"
`;
}
