/**
 * Backfill missing vX.Y.Z and @scope/name@X.Y.Z tags for historical
 * "chore: version packages" commits (fixes npm publishes that never tagged).
 *
 * Does not republish to npm. Pass --push to push tags, --releases to create
 * GitHub Releases for any v* tag that still lacks one.
 */
import { $ } from "bun";

const packages = ["@involvex/magic-pwa-core", "@involvex/magic-pwa"] as const;
const dryRun = process.argv.includes("--dry-run");
const doPush = process.argv.includes("--push");
const doReleases = process.argv.includes("--releases");

async function tagExistsLocally(tag: string): Promise<boolean> {
  const result = await $`git rev-parse -q --verify refs/tags/${tag}`.nothrow().quiet();
  return result.exitCode === 0;
}

async function remoteTagExists(tag: string): Promise<boolean> {
  const result = await $`git ls-remote --tags origin refs/tags/${tag}`.nothrow().quiet();
  return result.exitCode === 0 && result.stdout.toString().trim().length > 0;
}

async function releaseExists(tag: string): Promise<boolean> {
  const result = await $`gh release view ${tag} --json tagName`.nothrow().quiet();
  return result.exitCode === 0;
}

function changelogBodyFor(version: string, changelog: string): string {
  const lines = changelog.split(/\r?\n/);
  const header = `## ${version}`;
  const start = lines.findIndex((line) => line.trim() === header);
  if (start < 0) return `Release ${version}`;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s+\d+\.\d+\.\d+/.test(lines[i]!)) {
      end = i;
      break;
    }
  }
  const body = lines
    .slice(start + 1, end)
    .join("\n")
    .trim();
  return body.length > 0 ? body : `Release ${version}`;
}

const logProc = Bun.spawn(
  [
    "git",
    "log",
    "--reverse",
    "--no-merges",
    "--format=%H",
    "--grep=^chore: version packages$",
  ],
  { stdout: "pipe", stderr: "pipe" },
);
const logExit = await logProc.exited;
if (logExit !== 0) {
  const err = await new Response(logProc.stderr).text();
  console.error(err || `git log failed (${logExit})`);
  process.exit(logExit);
}
const commits = (await new Response(logProc.stdout).text())
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter(Boolean);

const created: string[] = [];
const seenVersions = new Set<string>();

for (const sha of commits) {
  const pkgJson = await $`git show ${sha}:packages/cli/package.json`.nothrow().quiet();
  if (pkgJson.exitCode !== 0) continue;
  const version = (JSON.parse(pkgJson.stdout.toString()) as { version: string }).version;
  if (!/^\d+\.\d+\.\d+$/.test(version)) continue;
  if (seenVersions.has(version)) continue;
  seenVersions.add(version);

  const tags = [`v${version}`, ...packages.map((name) => `${name}@${version}`)];
  for (const tag of tags) {
    if (await tagExistsLocally(tag)) {
      console.log(`skip ${tag} (local)`);
      continue;
    }
    if (dryRun) {
      console.log(`dry-run: git tag -a ${tag} ${sha.slice(0, 7)}`);
      created.push(tag);
      continue;
    }
    await $`git tag -a ${tag} -m ${tag} ${sha}`;
    console.log(`created ${tag} → ${sha.slice(0, 7)}`);
    created.push(tag);
  }
}

if (doPush && created.length > 0 && !dryRun) {
  console.log(`pushing ${created.length} tag(s)…`);
  await $`git push origin ${created}`;
}

if (doReleases) {
  const changelog = await Bun.file("packages/cli/CHANGELOG.md").text();
  const versions = new Set(
    created
      .filter((tag) => tag.startsWith("v"))
      .map((tag) => tag.slice(1))
      .concat(
        // also fill releases for v* tags that exist but have no GH release
        (
          await $`git tag -l ${"v*"}`.text()
        )
          .split(/\r?\n/)
          .map((t) => t.trim())
          .filter((t) => /^v\d+\.\d+\.\d+$/.test(t))
          .map((t) => t.slice(1)),
      ),
  );

  for (const version of [...versions].sort()) {
    const vTag = `v${version}`;
    if (!(await tagExistsLocally(vTag)) && !(await remoteTagExists(vTag))) {
      console.log(`skip release ${vTag} (no tag)`);
      continue;
    }
    if (await releaseExists(vTag)) {
      console.log(`skip release ${vTag} (exists)`);
      continue;
    }
    const body = changelogBodyFor(version, changelog);
    const title = `${vTag} — @involvex/magic-pwa`;
    if (dryRun) {
      console.log(`dry-run: gh release create ${vTag}`);
      continue;
    }
    if (!(await remoteTagExists(vTag))) {
      await $`git push origin refs/tags/${vTag}`;
    }
    const notesFile = `.github-release-${version}.md`;
    await Bun.write(notesFile, body);
    try {
      await $`gh release create ${vTag} --title ${title} --notes-file ${notesFile}`;
      console.log(`created GitHub Release ${vTag}`);
    } finally {
      try {
        await Bun.file(notesFile).unlink();
      } catch {
        // ignore
      }
    }
  }
}

if (created.length === 0) {
  console.log("nothing to backfill");
} else {
  console.log(`backfilled ${created.length} tag(s)`);
  if (!doPush && !dryRun) {
    console.log("run again with --push to publish tags to origin");
  }
}
