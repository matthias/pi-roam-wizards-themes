#!/bin/sh
# Puts the plugin alone on the branch `plugin`, with all its parts (scripts/joined.ts) and without a package.json: Pi
# runs npm for any source that has one, and Pi Roam's Mac app has no npm. The plugin needs no packages besides Pi's own.
# `plugin` is the default branch on GitHub, so Pi also takes it when no branch is named.
set -eu
cd "$(dirname "$0")/.."
if [ -n "$(git status --porcelain)" ]; then
	echo "There are changes that aren't committed." >&2
	exit 1
fi
version=$(node -p "require('./package.json').version")
made=$(mktemp -d)
trap 'rm -rf "$made"' EXIT
node scripts/joined.ts "$made/plugin"
# The folder as a commit, by an index of its own.
tree=$(
	export GIT_INDEX_FILE="$made/index"
	git --work-tree="$made/plugin" add --all --force .
	git write-tree
)
if git fetch --quiet --depth=1 origin refs/heads/plugin 2>/dev/null; then
	commit=$(git commit-tree "$tree" -p "$(git rev-parse FETCH_HEAD)" -m "Themes $version")
else
	commit=$(git commit-tree "$tree" -m "Themes $version")
fi
git push --quiet origin "$commit:refs/heads/plugin"
