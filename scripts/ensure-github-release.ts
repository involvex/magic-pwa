/**
 * Ensure the monorepo GitHub Release exists for the current workspace version.
 * Creates/pushes vX.Y.Z if needed, then `gh release create` when the release is missing.
 *
 * Package tags (@scope/name@version) are not valid GitHub Release tag_names.
 */
import { $ } from "bun";

const cliPkg = "packages/cli/package.json";
const changelogPath = "packages/cli/CHANGELOG.md";

async function readVersion(): Promise<string> {
  const manifest = JSON.parse(await Bun.file(cliPkg).text()) as { version: string };
  return manifest.version;
}

async function tagExistsLocally(tag: string): Promise<boolean> {
  const result = await $`git rev-parse -q --verify refs/tags/${tag}`.nothrow().quiet();
  return result.exitCode === 0;
}

async function remoteTagExists(tag: string): Promise<boolean> {
  const result = await $`git ls-remote --tags origin refs/tags/${tag}`.nothrow().quiet();
  return result.exitCode === 0 && result.stdout.toString().trim().length > 0;
}

function changelogBodyFor(version: string, changelog: string): string {
  const lines = changelog.split(/\r?\n/);
  const header = `## ${version}`;
  const start = lines.findIndex((line) => line.trim() === header);
  if (start < 0) {
    return `Release ${version}`;
  }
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

async function releaseExists(tag: string): Promise<boolean> {
  const result = await $`gh release view ${tag} --json tagName`.nothrow().quiet();
  return result.exitCode === 0;
}

const version = await readVersion();
const vTag = `v${version}`;
const dryRun = process.argv.includes("--dry-run");

if (!(await tagExistsLocally(vTag))) {
  if (dryRun) {
    console.log(`dry-run: would create tag ${vTag}`);
  } else {
    await $`git tag -a ${vTag} -m ${`Release ${vTag}`}`;
    console.log(`created tag ${vTag}`);
  }
}

if (!(await remoteTagExists(vTag))) {
  if (dryRun) {
    console.log(`dry-run: would push tag ${vTag}`);
  } else {
    await $`git push origin refs/tags/${vTag}`;
    console.log(`pushed tag ${vTag}`);
  }
} else {
  console.log(`remote already has ${vTag}`);
}

if (await releaseExists(vTag)) {
  console.log(`GitHub Release ${vTag} already exists`);
  process.exit(0);
}

const changelog = await Bun.file(changelogPath).text();
const body = changelogBodyFor(version, changelog);
const title = `${vTag} — @involvex/magic-pwa`;
const notesFile = `.github-release-${version}.md`;

if (dryRun) {
  console.log(`dry-run: would create GitHub Release ${vTag}`);
  console.log(`title: ${title}`);
  console.log(body);
  process.exit(0);
}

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
