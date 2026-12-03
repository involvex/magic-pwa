/**
 * Publish workspace packages that are not yet on the npm registry.
 * Skips versions already published so overlapping Release jobs are idempotent.
 */
const packages = [
  { name: "@involvex/magic-pwa-core", cwd: "packages/core" },
  { name: "@involvex/magic-pwa", cwd: "packages/cli" },
] as const;

async function isOnRegistry(name: string, version: string): Promise<boolean> {
  const url = `https://registry.npmjs.org/${encodeURIComponent(name)}/${version}`;
  const res = await fetch(url, {
    headers: { accept: "application/json" },
  });
  return res.ok;
}

async function publishOne(cwd: string): Promise<number> {
  const proc = Bun.spawn(["bun", "publish", "--cwd", cwd, "--access", "public"], {
    stdout: "inherit",
    stderr: "inherit",
    env: process.env,
  });
  return await proc.exited;
}

let published = 0;
for (const pkg of packages) {
  const manifest = JSON.parse(await Bun.file(`${pkg.cwd}/package.json`).text()) as {
    version: string;
  };
  const { version } = manifest;
  if (await isOnRegistry(pkg.name, version)) {
    console.log(`skip ${pkg.name}@${version} (already on registry)`);
    continue;
  }
  console.log(`publishing ${pkg.name}@${version} …`);
  const code = await publishOne(pkg.cwd);
  if (code !== 0) {
    // Race: another Release may have staged/published while we checked.
    if (await isOnRegistry(pkg.name, version)) {
      console.log(
        `ok ${pkg.name}@${version} appeared after publish conflict — treating as success`,
      );
      published += 1;
      continue;
    }
    process.exit(code);
  }
  published += 1;
}

if (published === 0) {
  console.log("nothing to publish");
}
