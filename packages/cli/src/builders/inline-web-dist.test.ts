import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, test } from "bun:test";
import { inlineWebDistForFileUri, rewriteHtmlForFileUri } from "./inline-web-dist";

const FIXTURE_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' http://localhost:* https:;"
    />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#0f172a" />
    <link rel="icon" type="image/svg+xml" href="./favicon.svg" />
    <title>demo</title>
    <script type="module" crossorigin src="./assets/index-reoN0aUj.js"></script>
    <link rel="stylesheet" crossorigin href="./assets/index-CkKpzjnz.css">
  <link rel="manifest" href="./manifest.webmanifest"><script id="vite-plugin-pwa:register-sw" src="./registerSW.js"></script></head>
  <body>
    <div id="app"></div>
  </body>
</html>
`;

describe("rewriteHtmlForFileUri", () => {
  test("inlines entry CSS/JS, drops SW registration, and opens CSP for inline", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "magic-inline-"));
    const assets = path.join(dir, "assets");
    await mkdir(assets);
    await writeFile(path.join(assets, "index-CkKpzjnz.css"), "body{color:#e2e8f0}", "utf8");
    await writeFile(
      path.join(assets, "index-reoN0aUj.js"),
      'console.log("</script>");document.body.dataset.ok="1";',
      "utf8",
    );

    const out = await rewriteHtmlForFileUri(FIXTURE_HTML, dir);

    expect(out).toContain("<style>body{color:#e2e8f0}</style>");
    expect(out).toContain('<script type="module">');
    expect(out).toContain('document.body.dataset.ok="1"');
    expect(out).toContain("<\\/script>");
    expect(out).not.toMatch(/src=["']\.\/assets\//);
    expect(out).not.toMatch(/href=["']\.\/assets\//);
    expect(out).not.toContain("registerSW");
    expect(out).not.toContain("vite-plugin-pwa:register-sw");
    expect(out).not.toContain("manifest.webmanifest");
    expect(out).not.toMatch(/\scrossorigin/);
    expect(out).toContain("script-src 'self' 'unsafe-inline'");
  });

  test("inlineWebDistForFileUri writes index.html in place", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "magic-inline-write-"));
    const assets = path.join(dir, "assets");
    await mkdir(assets);
    await writeFile(path.join(dir, "index.html"), FIXTURE_HTML, "utf8");
    await writeFile(path.join(assets, "index-CkKpzjnz.css"), ".x{}", "utf8");
    await writeFile(path.join(assets, "index-reoN0aUj.js"), "void 0;", "utf8");

    await inlineWebDistForFileUri(dir);
    const written = await readFile(path.join(dir, "index.html"), "utf8");
    expect(written).toContain("<style>.x{}</style>");
    expect(written).toContain('<script type="module">void 0;</script>');
  });
});
