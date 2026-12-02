import type { MagicPwaConfig } from "@involvex/magic-pwa-core";

export function renderElectronBuilderYml(config: MagicPwaConfig): string {
  return `appId: ${config.appId}
productName: ${config.name}
directories:
  buildResources: build
  output: ${config.electron.outDir}
files:
  - '!**/.vscode/*'
  - '!src/*'
  - '!electron.vite.config.{js,ts,mjs,cjs}'
  - '!vite.web.config.{js,ts,mjs,cjs}'
  - '!vite.chrome.config.{js,ts,mjs,cjs}'
  - '!magic-pwa.config.ts'
  - '!{.eslintignore,.eslintrc.cjs,.prettierignore,.prettierrc.yaml,CHANGELOG.md,README.md}'
  - '!{.env,.env.*,.npmrc,pnpm-lock.yaml,bun.lock}'
  - '!{tsconfig.json,tsconfig.node.json,tsconfig.web.json}'
  - '!expo-android/**'
  - '!chrome/**'
  - '!dist/web/**'
  - '!dist/chrome/**'
  - '!dist/android/**'
asarUnpack:
  - resources/**
win:
  executableName: ${config.slug}
nsis:
  artifactName: \${name}-\${version}-setup.\${ext}
  shortcutName: \${productName}
  uninstallDisplayName: \${productName}
  createDesktopShortcut: always
mac:
  entitlementsInherit: build/entitlements.mac.plist
dmg:
  artifactName: \${name}-\${version}.\${ext}
linux:
  target:
    - AppImage
  maintainer: ${config.author}
  category: Utility
appImage:
  artifactName: \${name}-\${version}.\${ext}
npmRebuild: false
`;
}

export function planElectronBuildArgs(portable: boolean): string[] {
  const args = ["--config", "electron-builder.yml"];
  if (portable) {
    args.push("--win", "portable");
  }
  return args;
}
