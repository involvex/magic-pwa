# Changesets

1. After a user-facing change: `bunx changeset` (pick packages + bump type + summary)
2. Merge the changeset markdown with your PR
3. On `main`, the Release workflow opens a “Version Packages” PR (or publishes when that PR merges)

Publish uses `bun publish` so `workspace:*` is rewritten for npm.
