import type { MagicPwaConfig } from "@involvex/magic-pwa-core";

export function renderElectronBuilderYml(config: MagicPwaConfig): string {
  return `appId: ${config.appId}
productName: ${config.name}
directories:
  buildResources: build
  output: ../../dist/electron
files:
  - out/**/*
  - package.json
  - '!**/.vscode/*'
  - '!electron.vite.config.{js,ts,mjs,cjs}'
  - '!{tsconfig.json,tsconfig.node.json}'
  - '!{.env,.env.*,.npmrc,pnpm-lock.yaml,bun.lock}'
asarUnpack:
  - resources/**
win:
  executableName: ${config.slug}
  icon: build/icon.png
nsis:
  artifactName: ${config.slug}-\${version}-setup.\${ext}
  shortcutName: \${productName}
  uninstallDisplayName: \${productName}
  createDesktopShortcut: always
mac:
  icon: build/icon.png
  entitlements: build/entitlements.mac.plist
  entitlementsInherit: build/entitlements.mac.plist
dmg:
  artifactName: ${config.slug}-\${version}.\${ext}
linux:
  target:
    - AppImage
  icon: build/icon.png
  maintainer: ${config.author}
  category: Utility
appImage:
  artifactName: ${config.slug}-\${version}.\${ext}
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
