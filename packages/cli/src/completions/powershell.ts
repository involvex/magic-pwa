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

function psArray(values: readonly string[]): string {
  return `@(${values.map((v) => `'${v.replace(/'/g, "''")}'`).join(", ")})`;
}

export function generatePowerShellCompletions(): string {
  const create = CLI_COMMANDS.find((c) => c.name === "create")!;
  const build = CLI_COMMANDS.find((c) => c.name === "build")!;

  return `# magic-pwa PowerShell completions
# Install (current session): magic-pwa completions powershell | Out-String | Invoke-Expression
# Persist: add the line above to your $PROFILE

$script:MagicPwaCompletion = {
  param($wordToComplete, $commandAst, $cursorPosition)

  $commands = ${psArray(topLevelCommandNames())}
  $templates = ${psArray(PWA_TEMPLATES)}
  $themes = ${psArray(THEME_VALUES)}
  $pms = ${psArray(PACKAGE_MANAGERS)}
  $targets = ${psArray(BUILD_TARGETS)}
  $shells = ${psArray(COMPLETION_SHELLS)}
  $createFlags = ${psArray(flagNames(create))}
  $buildFlags = ${psArray(flagNames(build))}

  function Emit([string[]]$Items, [string]$Filter) {
    $Items |
      Where-Object { $_ -like "$Filter*" } |
      ForEach-Object {
        [System.Management.Automation.CompletionResult]::new($_, $_, 'ParameterValue', $_)
      }
  }

  $elements = @($commandAst.CommandElements | ForEach-Object { $_.ToString() })
  if ($elements.Count -eq 0) { return }

  # Drop the executable name
  $args = @()
  if ($elements.Count -gt 1) { $args = @($elements[1..($elements.Count - 1)]) }

  $filter = if ($null -eq $wordToComplete) { '' } else { $wordToComplete }

  if ($args.Count -eq 0 -or ($args.Count -eq 1 -and $filter -ne '' -and $args[0] -eq $filter)) {
    Emit $commands $filter
    return
  }

  $cmd = $args[0]
  $prev = if ($args.Count -ge 2) { $args[$args.Count - 2] } else { $cmd }
  # When completing a new token, last element may still be the previous complete word
  if ($filter -eq '' -and $args.Count -ge 1) {
    $prev = $args[$args.Count - 1]
  }

  switch ($cmd) {
    'create' {
      switch -Regex ($prev) {
        '^(--template|-t)$' { Emit $templates $filter; return }
        '^--theme$' { Emit $themes $filter; return }
        '^(--pm|--package-manager)$' { Emit $pms $filter; return }
        '^(--app-id|--author|--description)$' { return }
      }
      Emit $createFlags $filter
    }
    'build' {
      $target = $null
      foreach ($a in $args) {
        if ($targets -contains $a) { $target = $a }
      }
      if ($null -eq $target) {
        Emit @($targets + $buildFlags) $filter
        return
      }
      if ($target -eq 'electron') { Emit @('--portable') $filter; return }
      if ($target -eq 'android') { Emit @('--release') $filter; return }
      return
    }
    'dev' {
      Emit @('android') $filter
    }
    'completions' {
      Emit $shells $filter
    }
    'doctor' { }
  }
}

Register-ArgumentCompleter -Native -CommandName magic-pwa -ScriptBlock $script:MagicPwaCompletion
Register-ArgumentCompleter -Native -CommandName magic-pwa.exe -ScriptBlock $script:MagicPwaCompletion
`;
}
