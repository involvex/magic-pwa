# scripts/release.ps1 — Magic-PWA monorepo release helper (Changesets + Bun)
#
# Modes:
#   -Backfill   Create missing v* / @scope/name@ver tags (+ optional GH Releases)
#               for historical "chore: version packages" commits. Does NOT npm publish.
#   (default)   Local release: verify → changeset version → publish → tags → push
#
# Examples:
#   .\scripts\release.ps1 -Backfill -Yes
#   .\scripts\release.ps1 -Backfill -Yes -Releases
#   .\scripts\release.ps1 -Bump patch -Yes
#   .\scripts\release.ps1 -Bump minor          # prompts before push on minor/major
param(
	[ValidateSet('patch', 'minor', 'major')]
	[string]$Bump = 'patch',
	[switch]$Yes,
	[switch]$Backfill,
	[switch]$Releases,
	[switch]$SkipVerify,
	[switch]$DryRun
)

$ErrorActionPreference = 'Stop'

function Get-CliVersion {
	$pkg = Get-Content -Raw packages/cli/package.json | ConvertFrom-Json
	return [string]$pkg.version
}

function Get-CoreVersion {
	$pkg = Get-Content -Raw packages/core/package.json | ConvertFrom-Json
	return [string]$pkg.version
}

function Get-LatestVTagVersion {
	$tags = @(git tag -l 'v*' 2>$null)
	if (-not $tags) { return $null }

	$versions = foreach ($tag in $tags) {
		if ($tag -match '^v(\d+\.\d+\.\d+)$') {
			[version]$Matches[1]
		}
	}
	if (-not $versions) { return $null }
	return ($versions | Sort-Object -Descending | Select-Object -First 1).ToString()
}

function Assert-CleanTree {
	Write-Host 'Checking for uncommitted changes...'
	$status = git status --porcelain
	if ($status) {
		Write-Host 'Error: Uncommitted changes detected. Commit or stash before releasing.'
		exit 1
	}
}

function Assert-FixedVersions {
	$cli = Get-CliVersion
	$core = Get-CoreVersion
	if ($cli -ne $core) {
		Write-Host ("Error: package versions diverge (cli {0}, core {1})." -f $cli, $core)
		exit 1
	}
}

Write-Host ("magic-pwa release ({0})..." -f $(if ($Backfill) { 'backfill' } else { "$Bump bump" }))

Assert-CleanTree
Assert-FixedVersions

if ($Backfill) {
	Write-Host 'Backfilling missing release tags from version commits...'
	$args = @('scripts/backfill-release-tags.ts')
	if ($DryRun) { $args += '--dry-run' }
	if ($Yes -and -not $DryRun) { $args += '--push' }
	if ($Releases -and -not $DryRun) { $args += '--releases' }
	bun @args
	if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

	if (-not $Yes -and -not $DryRun) {
		Write-Host ''
		Write-Host 'Tags created locally. When ready:'
		Write-Host '  bun scripts/backfill-release-tags.ts --push --releases'
		Write-Host 'Or re-run: .\scripts\release.ps1 -Backfill -Yes -Releases'
	}
	Write-Host 'Done.'
	exit 0
}

# --- Full local release (Changesets) ---

$branch = (git rev-parse --abbrev-ref HEAD).Trim()
if ($branch -ne 'main') {
	Write-Host ("Error: release from main only (current branch: {0})." -f $branch)
	exit 1
}

Write-Host 'Fetching origin/main...'
git fetch origin main --tags
git merge-base --is-ancestor HEAD origin/main
if ($LASTEXITCODE -ne 0) {
	Write-Host 'Error: local main is not based on origin/main. Pull/rebase first.'
	exit 1
}

$packageVersion = Get-CliVersion
$latestTagVersion = Get-LatestVTagVersion
if ($latestTagVersion -and ([version]$packageVersion -lt [version]$latestTagVersion)) {
	Write-Host ("Error: package.json ({0}) is behind latest tag v{1}." -f $packageVersion, $latestTagVersion)
	Write-Host 'Run: .\scripts\release.ps1 -Backfill -Yes   then re-run the bump release.'
	exit 1
}

# Refuse to publish a version that already has a remote v* tag.
$vTag = "v$packageVersion"
$remoteTag = git ls-remote --tags origin "refs/tags/$vTag" 2>$null
# After a version bump we create a NEW tag; pre-bump check is informational only.
if ($remoteTag) {
	Write-Host ("Note: {0} already exists on origin (current package.json)." -f $vTag)
}

if (-not $SkipVerify) {
	Write-Host 'Running verify...'
	bun run verify
	if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

$pending = @(Get-ChildItem .changeset -Filter '*.md' -ErrorAction SilentlyContinue |
	Where-Object { $_.Name -notin @('README.md', 'config.json') })
if ($pending.Count -eq 0) {
	Write-Host 'Error: no pending changesets. Run `bun run changeset` first (or use -Backfill).'
	Write-Host ("Hint: for a manual {0} bump, add a changeset then re-run this script." -f $Bump)
	exit 1
}
Write-Host ("Found {0} pending changeset(s)." -f $pending.Count)

if ($DryRun) {
	Write-Host 'dry-run: would run changeset:version, publish, tag, and push'
	bunx changeset status
	exit 0
}

Write-Host 'Versioning packages (changeset version)...'
bun run changeset:version
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Assert-FixedVersions
$newVersion = Get-CliVersion
$newTag = "v$newVersion"
Write-Host ("Version is now {0}" -f $newVersion)

$remoteNew = git ls-remote --tags origin "refs/tags/$newTag" 2>$null
if ($remoteNew) {
	Write-Host ("Error: tag {0} already exists on origin. Aborting." -f $newTag)
	exit 1
}

Write-Host 'Committing version bump...'
git add packages/cli/package.json packages/core/package.json packages/cli/CHANGELOG.md packages/core/CHANGELOG.md bun.lock .changeset
git status --porcelain | ForEach-Object { $_.Trim() }
git commit -m "chore: version packages"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host 'Publishing to npm...'
bun run changeset:publish
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ("=== Release checklist ({0}) ===" -f $newTag)
Write-Host ('[x] package.json versions equal {0}' -f $newVersion)
Write-Host '[ ] CHANGELOG.md looks good'
Write-Host ('[ ] Confirm tag {0} is new' -f $newTag)
Write-Host '======================================'

$isMilestone = $Bump -eq 'minor' -or $Bump -eq 'major'
if ($isMilestone -and -not $Yes) {
	$answer = Read-Host 'Push commit + tags to origin and create GitHub Release now? [y/N]'
	if ($answer -notmatch '^[Yy]') {
		Write-Host 'Skipped push. When ready:'
		Write-Host '  git push && git push --tags'
		Write-Host '  bun scripts/ensure-github-release.ts'
		exit 0
	}
} elseif (-not $Yes -and -not $isMilestone) {
	$answer = Read-Host 'Push commit + tags to origin and create GitHub Release now? [y/N]'
	if ($answer -notmatch '^[Yy]') {
		Write-Host 'Skipped push. When ready:'
		Write-Host '  git push && git push --tags'
		Write-Host '  bun scripts/ensure-github-release.ts'
		exit 0
	}
}

Write-Host 'Pushing: git push && git push --tags'
git push
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
git push --tags
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host 'Ensuring GitHub Release...'
bun scripts/ensure-github-release.ts
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host 'Done.'
