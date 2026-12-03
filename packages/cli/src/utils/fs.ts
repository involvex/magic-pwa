import { mkdir, readdir, readFile, writeFile, copyFile, stat } from "node:fs/promises";
import path from "node:path";

export async function ensureDir(dir: string): Promise<void> {
  await mkdir(dir, { recursive: true });
}

export async function pathExists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

export async function writeText(filePath: string, contents: string): Promise<void> {
  await ensureDir(path.dirname(filePath));
  await writeFile(filePath, contents, "utf8");
}

/** Extensions copied as bytes (skip UTF-8 transform / token replace). */
const BINARY_EXTENSIONS = new Set([".png", ".ico", ".woff2", ".webp", ".jpg", ".jpeg", ".gif"]);

export function isBinaryTemplatePath(relativePath: string): boolean {
  return BINARY_EXTENSIONS.has(path.extname(relativePath).toLowerCase());
}

export async function copyDir(
  src: string,
  dest: string,
  options?: {
    transform?: (relativePath: string, contents: string) => string;
    rename?: (name: string) => string;
    filter?: (relativePath: string) => boolean;
    /** Project-relative prefix so nested filters see paths like apps/browser/manifest.json */
    prefix?: string;
  },
): Promise<string[]> {
  const written: string[] = [];
  const entries = await readdir(src, { withFileTypes: true });
  const prefix = options?.prefix ?? "";

  for (const entry of entries) {
    const from = path.join(src, entry.name);
    const renamed = options?.rename?.(entry.name) ?? entry.name;
    const to = path.join(dest, renamed);
    const relative = prefix ? `${prefix}/${renamed}` : renamed;
    const normalized = relative.replaceAll("\\", "/");

    if (options?.filter && !options.filter(normalized)) {
      continue;
    }

    if (entry.isDirectory()) {
      await ensureDir(to);
      const nested = await copyDir(from, to, {
        ...options,
        prefix: normalized,
      });
      written.push(...nested);
      continue;
    }

    if (options?.transform && !isBinaryTemplatePath(normalized)) {
      const raw = await readFile(from, "utf8");
      await writeText(to, options.transform(normalized, raw));
    } else {
      await ensureDir(path.dirname(to));
      await copyFile(from, to);
    }
    written.push(normalized);
  }

  return written;
}

export function replaceTokens(input: string, tokens: Record<string, string>): string {
  let result = input;
  for (const [key, value] of Object.entries(tokens)) {
    result = result.replaceAll(`{{${key}}}`, value);
  }
  return result;
}
