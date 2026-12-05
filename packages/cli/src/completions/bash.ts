import {
  BUILD_TARGETS,
  CLI_COMMANDS,
  COMPLETION_SHELLS,
  PWA_TEMPLATES,
  THEME_VALUES,
  flagNames,
  topLevelCommandNames,
} from "../cli-manifest";
import { PACKAGE_MANAGERS } from "../utils/package-manager";

function shellJoin(values: readonly string[]): string {
  return values.join(" ");
}

export function generateBashCompletions(): string {
  const create = CLI_COMMANDS.find((c) => c.name === "create")!;
  const build = CLI_COMMANDS.find((c) => c.name === "build")!;
  const createFlags = shellJoin(flagNames(create));
  const buildFlags = shellJoin(flagNames(build));

  return `# magic-pwa bash completions
# Install: eval "$(magic-pwa completions bash)"
# Or: magic-pwa completions bash >> ~/.bashrc

_magic_pwa() {
  local cur prev words cword
  if declare -F _init_completion >/dev/null 2>&1; then
    _init_completion || return
  else
    COMPREPLY=()
    cur="\${COMP_WORDS[COMP_CWORD]}"
    prev="\${COMP_WORDS[COMP_CWORD-1]}"
    words=("\${COMP_WORDS[@]}")
    cword=\$COMP_CWORD
  fi

  local commands="${shellJoin(topLevelCommandNames())}"
  local templates="${shellJoin(PWA_TEMPLATES)}"
  local themes="${shellJoin(THEME_VALUES)}"
  local pms="${shellJoin(PACKAGE_MANAGERS)}"
  local targets="${shellJoin(BUILD_TARGETS)}"
  local shells="${shellJoin(COMPLETION_SHELLS)}"
  local create_flags="${createFlags}"
  local build_flags="${buildFlags}"

  if [[ \$cword -eq 1 ]]; then
    COMPREPLY=( \$(compgen -W "\$commands" -- "\$cur") )
    return
  fi

  local cmd="\${words[1]}"
  case "\$cmd" in
    create)
      case "\$prev" in
        --template|-t) COMPREPLY=( \$(compgen -W "\$templates" -- "\$cur") ); return ;;
        --theme) COMPREPLY=( \$(compgen -W "\$themes" -- "\$cur") ); return ;;
        --pm|--package-manager) COMPREPLY=( \$(compgen -W "\$pms" -- "\$cur") ); return ;;
        --app-id|--author|--description) return ;;
      esac
      COMPREPLY=( \$(compgen -W "\$create_flags" -- "\$cur") )
      ;;
    build)
      case "\$prev" in
        build)
          COMPREPLY=( \$(compgen -W "\$targets \$build_flags" -- "\$cur") )
          return
          ;;
      esac
      local target=""
      local i
      for ((i = 2; i < cword; i++)); do
        case "\${words[i]}" in
          web|electron|chrome|android) target="\${words[i]}" ;;
        esac
      done
      local flags="\$build_flags"
      if [[ "\$target" == "electron" ]]; then
        flags="--portable"
      elif [[ "\$target" == "android" ]]; then
        flags="--release"
      elif [[ -n "\$target" ]]; then
        flags=""
      else
        COMPREPLY=( \$(compgen -W "\$targets \$build_flags" -- "\$cur") )
        return
      fi
      COMPREPLY=( \$(compgen -W "\$flags" -- "\$cur") )
      ;;
    dev)
      COMPREPLY=( \$(compgen -W "android" -- "\$cur") )
      ;;
    completions)
      COMPREPLY=( \$(compgen -W "\$shells" -- "\$cur") )
      ;;
    doctor) ;;
  esac
}

complete -F _magic_pwa magic-pwa
`;
}
