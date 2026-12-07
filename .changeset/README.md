# Changesets

1. After a user-facing change: `bunx changeset` (pick packages + bump type + summary)
2. Merge the changeset markdown with your PR
3. On `main`, the Release workflow opens a “Version Packages” PR (or publishes when that PR merges)

Publish uses `bun scripts/publish-packages.ts` (skips versions already on the registry) so `workspace:*` is rewritten for npm and overlapping Release jobs stay idempotent. Tagging uses `bun scripts/tag-release.ts` (`changeset git-tag` for `@scope/name@version` **and** a monorepo `vX.Y.Z` tag). GitHub Releases are created on `vX.Y.Z` only — scoped package tags are invalid `tag_name`s for the Releases API.

The Release workflow uses `changesets/action@v2` (reads `CHANGESETS_OUTPUT` from Changesets CLI v3). Concurrency is queued (`cancel-in-progress: false`) so a docs push to `main` cannot cancel or race a Version Packages publish.

## Local release / backfill

```powershell
# Fix missing git tags + GitHub Releases for versions already on npm (e.g. 0.8.x / 0.9.x)
.\scripts\release.ps1 -Backfill -Yes -Releases

# Full local release (needs pending changesets + npm auth)
.\scripts\release.ps1 -Bump patch -Yes
```

Or the underlying scripts:

```bash
bun run release:backfill -- --dry-run
bun run release:backfill -- --push --releases
bun run release:github
```

## `NPM_TOKEN` (required to publish)

Repo secret used by [`.github/workflows/release.yml`](../.github/workflows/release.yml):

1. npm → Access Tokens → **Granular Access Token** (or classic Automation)
   - Permission: **Read and write** for `@involvex/magic-pwa` and `@involvex/magic-pwa-core` (or the whole `@involvex` org)
2. GitHub repo → Settings → Secrets and variables → Actions → `NPM_TOKEN`
3. Do not commit the token. Do not put it on argv in local shells.

The Release job writes `~/.npmrc` from `NPM_TOKEN` before `changesets/action` runs.

## Verify a publish

After the Version Packages PR merges, wait for the **Release** workflow on `main`, then:

```bash
# HTTP 200 + version body
curl -sI "https://registry.npmjs.org/@involvex/magic-pwa/<version>"
curl -sI "https://registry.npmjs.org/@involvex/magic-pwa-core/<version>"

# dist-tags.latest should match
npm view @involvex/magic-pwa version
npm view @involvex/magic-pwa-core version
```

npm may print “being processed” for a few minutes after a successful `bun publish` — recheck before declaring failure.

Also confirm:

```bash
git ls-remote --tags origin "refs/tags/v<version>"
git ls-remote --tags origin "refs/tags/@involvex/magic-pwa@<version>"
gh release view "v<version>"
```

If npm is ahead of git tags, run `.\scripts\release.ps1 -Backfill -Yes -Releases`.
