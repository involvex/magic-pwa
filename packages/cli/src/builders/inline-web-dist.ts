import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathExists } from "../utils/fs";

const FILE_CSP =
  "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'none';";

/**
 * Make a Vite `dist/web` copy load under `file:///android_asset/...`.
 * Module scripts are CORS fetches; on file:// they fail and the WebView stays blank.
 * Leaves the original HTTP/HTTPS web build untouched.
 */
export async function inlineWebDistForFileUri(webDistDir: string): Promise<void> {
  const indexPath = path.join(webDistDir, "index.html");
  if (!(await pathExists(indexPath))) {
    throw new Error(`Missing ${indexPath} — run web build before Android packaging`);
  }
  const html = await readFile(indexPath, "utf8");
  const rewritten = await rewriteHtmlForFileUri(html, webDistDir);
  await writeFile(indexPath, rewritten, "utf8");
}

/** Replace until stable so nested/malformed tags cannot survive a single pass (CodeQL). */
function stripAll(input: string, pattern: RegExp): string {
  let prev = "";
  let out = input;
  // Fresh lastIndex each pass — global regexes retain state across replace calls.
  while (out !== prev) {
    prev = out;
    pattern.lastIndex = 0;
    out = out.replace(pattern, "");
  }
  return out;
}

export async function rewriteHtmlForFileUri(html: string, webDistDir: string): Promise<string> {
  let out = html;

  // Drop PWA service worker registration — file:// cannot host a SW and it can
  // steal subsequent navigations if somehow registered.
  out = stripAll(out, /<script[^>]*id=["']vite-plugin-pwa:register-sw["'][^>]*><\/script>/gi);
  out = stripAll(out, /<script[^>]*src=["']\.\/registerSW\.js["'][^>]*><\/script>/gi);
  out = stripAll(out, /<link[^>]*rel=["']manifest["'][^>]*>/gi);

  // Inline entry stylesheets (Vite emits one or more link[rel=stylesheet]).
  const stylesheetRe =
    /<link[^>]*rel=["']stylesheet["'][^>]*href=["'](\.\/assets\/[^"']+\.css)["'][^>]*>/gi;
  const stylesheets = [...out.matchAll(stylesheetRe)];
  for (const match of stylesheets) {
    const href = match[1]!;
    const cssPath = path.join(webDistDir, href.replace(/^\.\//, ""));
    if (!(await pathExists(cssPath))) {
      throw new Error(`Cannot inline missing stylesheet: ${cssPath}`);
    }
    const css = await readFile(cssPath, "utf8");
    out = out.replace(match[0], `<style>${css}</style>`);
  }

  // Drop modulepreload / prefetch that still point at external modules.
  out = out.replace(/<link[^>]*rel=["']modulepreload["'][^>]*>/gi, "");
  out = out.replace(/<link[^>]*rel=["']preload["'][^>]*as=["']script["'][^>]*>/gi, "");

  // Inline entry module scripts (attribute order may vary: type/src/crossorigin).
  const scriptReLoose =
    /<script(?=[^>]*\stype=["']module["'])(?=[^>]*\ssrc=["'](\.\/assets\/[^"']+\.js)["'])[^>]*><\/script>/gi;

  const scripts = [...out.matchAll(scriptReLoose)];
  // Process from end so indices stay valid when we replace.
  for (let i = scripts.length - 1; i >= 0; i--) {
    const match = scripts[i]!;
    const src = match[1]!;
    const jsPath = path.join(webDistDir, src.replace(/^\.\//, ""));
    if (!(await pathExists(jsPath))) {
      throw new Error(`Cannot inline missing module script: ${jsPath}`);
    }
    const js = await readFile(jsPath, "utf8");
    // Avoid breaking out of the script tag if the bundle contains `</script>`.
    const safe = js.replace(/<\/script>/gi, "<\\/script>");
    out =
      out.slice(0, match.index!) +
      `<script type="module">${safe}</script>` +
      out.slice(match.index! + match[0].length);
  }

  // Replace CSP so inlined scripts/styles are allowed under file://.
  // Vite / templates often put the meta across multiple lines.
  out = out.replace(
    /<meta[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/is,
    `<meta http-equiv="Content-Security-Policy" content="${FILE_CSP}" />`,
  );

  // Strip leftover crossorigin on any remaining tags (defensive).
  out = out.replace(/\s+crossorigin(?:=["'][^"']*["'])?/gi, "");

  return out;
}
