import { z } from "zod";

export const PwaTemplateSchema = z.enum([
  "basic",
  "blank",
  "vue",
  "vue-blank",
  "svelte",
  "svelte-blank",
]);
export type PwaTemplate = z.infer<typeof PwaTemplateSchema>;

export function isBlankTemplate(template: PwaTemplate): boolean {
  return template === "blank" || template.endsWith("-blank");
}

export const BuildTargetSchema = z.enum(["web", "electron", "chrome", "android"]);
export type BuildTarget = z.infer<typeof BuildTargetSchema>;

export const ExpoLoadModeSchema = z.enum(["bundle", "url"]);
export type ExpoLoadMode = z.infer<typeof ExpoLoadModeSchema>;

export const MagicPwaConfigSchema = z.object({
  name: z.string().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be kebab-case"),
  appId: z
    .string()
    .min(1)
    .regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i, "appId must be reverse-domain"),
  description: z.string().min(1),
  author: z.string().min(1),
  version: z.string().min(1),
  template: PwaTemplateSchema,
  targets: z.object({
    web: z.boolean(),
    electron: z.boolean(),
    chrome: z.boolean(),
    android: z.boolean(),
  }),
  pwa: z.object({
    startUrl: z.string().min(1),
    display: z.enum(["standalone", "minimal-ui", "fullscreen"]),
    themeColor: z.string().min(1),
    backgroundColor: z.string().min(1),
    outDir: z.string().min(1),
  }),
  electron: z.object({
    outDir: z.string().min(1),
    windowTitle: z.string().min(1),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    minWidth: z.number().int().positive().optional(),
    minHeight: z.number().int().positive().optional(),
    loadUrl: z.string().url().optional(),
  }),
  chrome: z.object({
    outDir: z.string().min(1),
    manifestVersion: z.literal(3),
    permissions: z.array(z.string()).max(64),
    hostPermissions: z.array(z.string()).max(64),
  }),
  android: z.object({
    outDir: z.string().min(1),
    packageName: z.string().min(1),
    mode: ExpoLoadModeSchema,
    url: z.string().url().optional(),
    statusBarStyle: z.enum(["auto", "light", "dark"]),
    enableHaptics: z.boolean(),
    /**
     * Bundle mode only. When true, Expo shell starts a loopback HTTP server
     * (SPA-friendly) via `@dr.pogodin/react-native-static-server`.
     * Native Android builds of that package are not supported on Windows hosts —
     * keep false there and fall back to `file:///android_asset/web-dist`.
     */
    staticServer: z.boolean().default(false),
  }),
});

export type MagicPwaConfig = z.infer<typeof MagicPwaConfigSchema>;

export function defineConfig(config: MagicPwaConfig): MagicPwaConfig {
  return MagicPwaConfigSchema.parse(config);
}

export type ScaffoldTheme = "dark" | "light";

export function themePalette(theme: ScaffoldTheme): {
  themeColor: string;
  backgroundColor: string;
  statusBarStyle: "light" | "dark";
} {
  if (theme === "light") {
    return {
      themeColor: "#f8fafc",
      backgroundColor: "#f8fafc",
      statusBarStyle: "dark",
    };
  }
  return {
    themeColor: "#0f172a",
    backgroundColor: "#0f172a",
    statusBarStyle: "light",
  };
}

export function createDefaultConfig(overrides: {
  name: string;
  slug: string;
  appId: string;
  template: PwaTemplate;
  description?: string;
  author?: string;
  targets?: Partial<MagicPwaConfig["targets"]>;
  /** Create-time UI theme (not stored as a required config field). Default dark. */
  theme?: ScaffoldTheme;
}): MagicPwaConfig {
  const targets = {
    web: true,
    electron: true,
    chrome: true,
    android: true,
    ...overrides.targets,
  };

  const isBlank = isBlankTemplate(overrides.template);
  const theme = overrides.theme ?? "dark";
  const palette = themePalette(theme);

  return defineConfig({
    name: overrides.name,
    slug: overrides.slug,
    appId: overrides.appId,
    description: overrides.description ?? `${overrides.name} — multi-target PWA`,
    author: overrides.author ?? "Unknown",
    version: "0.1.0",
    template: overrides.template,
    targets,
    pwa: {
      startUrl: "/",
      display: "standalone",
      themeColor: palette.themeColor,
      backgroundColor: palette.backgroundColor,
      outDir: "dist/web",
    },
    electron: {
      outDir: "dist/electron",
      windowTitle: overrides.name,
      width: 1200,
      height: 800,
      minWidth: 800,
      minHeight: 600,
    },
    chrome: {
      outDir: "dist/chrome",
      manifestVersion: 3,
      permissions: isBlank ? [] : ["storage", "sidePanel"],
      hostPermissions: [],
    },
    android: {
      outDir: "dist/android",
      packageName: overrides.appId,
      mode: "url",
      url: "http://localhost:5173",
      statusBarStyle: palette.statusBarStyle,
      enableHaptics: !isBlank,
      staticServer: false,
    },
  });
}
