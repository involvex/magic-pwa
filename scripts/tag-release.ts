/**
 * Create Changesets package tags + the repo's GitHub Release tag (vX.Y.Z).
 *
 * Package tags: @involvex/<pkg>@X.Y.Z (via `changeset git-tag`, writes CHANGESETS_OUTPUT)
 * Release tag:  vX.Y.Z (annotated; GitHub Releases cannot use @scoped tag names)
 *
 * Idempotent: existing tags are left alone.
 */
import { $ } from "bun";

const packages = [
  { name: "@involvex/magic-pwa-core", cwd: "packages/core" },
  { name: "@involvex/magic-pwa", cwd: "packages/cli" },
] as const;

async function readVersion(cwd: string): Promise<string> {
  const manifest = JSON.parse(await Bun.file(`${cwd}/package.json`).text()) as {
    version: string;
  };
  return manifest.version;
}

async function tagExistsLocally(tag: string): Promise<boolean> {
  const result = await $`git rev-parse -q --verify refs/tags/${tag}`.nothrow().quiet();
  return result.exitCode === 0;
}

async function createAnnotatedTag(tag: string, message: string): Promise<boolean> {
  if (await tagExistsLocally(tag)) {
    console.log(`skip tag ${tag} (exists)`);
    return false;
  }
  await $`git tag -a ${tag} -m ${message}`;
  console.log(`created tag ${tag}`);
  return true;
}

const versions = await Promise.all(packages.map((pkg) => readVersion(pkg.cwd)));
const unique = [...new Set(versions)];
if (unique.length !== 1) {
  console.error(
    `package versions diverge: ${packages.map((p, i) => `${p.name}@${versions[i]}`).join(", ")}`,
  );
  process.exit(1);
}

const version = unique[0]!;
const vTag = `v${version}`;

// Package tags — inherits CHANGESETS_OUTPUT so changesets/action@v2 can push them.
const gitTag = Bun.spawn(["bunx", "changeset", "git-tag"], {
  stdout: "inherit",
  stderr: "inherit",
  env: process.env,
});
const gitTagCode = await gitTag.exited;
if (gitTagCode !== 0) {
  process.exit(gitTagCode);
}

const createdV = await createAnnotatedTag(vTag, `Release ${vTag}`);

// Also ensure scoped package tags exist even if changeset git-tag no-op'd
// (e.g. when CHANGESETS_OUTPUT is unset and tags were never created).
for (const pkg of packages) {
  const pkgTag = `${pkg.name}@${version}`;
  await createAnnotatedTag(pkgTag, pkgTag);
}

if (createdV || process.env.MAGIC_PWA_FORCE_RELEASE === "1") {
  console.log(`release tag ready: ${vTag}`);
} else {
  console.log(`release tag already present: ${vTag}`);
}

console.log(`MAGIC_PWA_RELEASE_TAG=${vTag}`);
