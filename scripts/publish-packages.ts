/**
 * Publish workspace packages that are not yet on the npm registry.
 * Skips versions already published so overlapping Release jobs are idempotent.
 *
 * Handles npm 409 "previously staged" by waiting for the version to become
 * public (another Release may have staged it) before failing.
 */
const packages = [
  { name: "@involvex/magic-pwa-core", cwd: "packages/core" },
  { name: "@involvex/magic-pwa", cwd: "packages/cli" },
] as const;

const REGISTRY_WAIT_ATTEMPTS = 12;
const REGISTRY_WAIT_MS = 5_000;

async function isOnRegistry(name: string, version: string): Promise<boolean> {
  const url = `https://registry.npmjs.org/${encodeURIComponent(name)}/${version}`;
  const res = await fetch(url, {
    headers: { accept: "application/json" },
  });
  return res.ok;
}

async function waitForRegistry(name: string, version: string): Promise<boolean> {
  for (let i = 0; i < REGISTRY_WAIT_ATTEMPTS; i++) {
    if (await isOnRegistry(name, version)) return true;
    if (i < REGISTRY_WAIT_ATTEMPTS - 1) {
      console.log(
        `waiting for ${name}@${version} on registry (${i + 1}/${REGISTRY_WAIT_ATTEMPTS})…`,
      );
      await Bun.sleep(REGISTRY_WAIT_MS);
    }
  }
  return await isOnRegistry(name, version);
}

type PublishResult = { code: number; stderr: string };

async function publishOne(cwd: string): Promise<PublishResult> {
  const proc = Bun.spawn(["bun", "publish", "--cwd", cwd, "--access", "public"], {
    stdout: "inherit",
    stderr: "pipe",
    env: process.env,
  });
  const stderr = await new Response(proc.stderr).text();
  if (stderr) {
    // Mirror npm/bun errors to the job log while keeping them for classification.
    console.error(stderr.trimEnd());
  }
  return { code: await proc.exited, stderr };
}

function isPreviouslyStagedConflict(stderr: string): boolean {
  return /previously staged version/i.test(stderr) || /409\s+Conflict/i.test(stderr);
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
  const first = await publishOne(pkg.cwd);
  let exitCode = first.code;

  if (exitCode === 0) {
    published += 1;
    continue;
  }

  // Race: another Release may have staged/published while we checked.
  if (await isOnRegistry(pkg.name, version)) {
    console.log(`ok ${pkg.name}@${version} appeared after publish conflict — treating as success`);
    published += 1;
    continue;
  }

  if (isPreviouslyStagedConflict(first.stderr)) {
    console.log(`npm reported previously staged ${pkg.name}@${version}; waiting for registry…`);
    if (await waitForRegistry(pkg.name, version)) {
      console.log(`ok ${pkg.name}@${version} became public after staging — treating as success`);
      published += 1;
      continue;
    }

    // Staging may have been abandoned — one retry after the wait window.
    console.log(`retrying publish for ${pkg.name}@${version} …`);
    const retry = await publishOne(pkg.cwd);
    exitCode = retry.code;
    if (exitCode === 0 || (await isOnRegistry(pkg.name, version))) {
      console.log(`ok ${pkg.name}@${version} after retry`);
      published += 1;
      continue;
    }
  } else if (await waitForRegistry(pkg.name, version)) {
    // Non-409 failure but version showed up anyway (replication lag).
    console.log(`ok ${pkg.name}@${version} appeared on registry after failed publish`);
    published += 1;
    continue;
  }

  console.error(`failed to publish ${pkg.name}@${version} (exit ${exitCode})`);
  process.exit(exitCode || 1);
}

if (published === 0) {
  console.log("nothing to publish");
}
