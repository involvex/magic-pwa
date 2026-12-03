# Changesets

1. After a user-facing change: `bunx changeset` (pick packages + bump type + summary)
2. Merge the changeset markdown with your PR
3. On `main`, the Release workflow opens a “Version Packages” PR (or publishes when that PR merges)

Publish uses `bun scripts/publish-packages.ts` (skips versions already on the registry) so `workspace:*` is rewritten for npm and overlapping Release jobs stay idempotent. Tagging uses `changeset git-tag` (`@scope/name@version`).

Release workflow concurrency is queued (`cancel-in-progress: false`) so a docs push to `main` cannot cancel or race a Version Packages publish.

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

Also confirm git tags `@involvex/magic-pwa@<version>` / `@involvex/magic-pwa-core@<version>` (and matching GitHub Releases) appear after the job.
