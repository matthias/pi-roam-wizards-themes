#!/bin/sh
# Puts the plugin alone on the branch `plugin`, without a package.json: Pi runs npm for any source that has one, and Pi
# Roam's Mac app has no npm. The plugin needs no packages besides Pi's own. `plugin` is the default branch on GitHub, so
# Pi also takes it when no branch is named.
set -eu
cd "$(dirname "$0")/.."
version=$(node -p "require('./package.json').version")
index=$(mktemp -u)
trap 'rm -f "$index"' EXIT
# The plugin's folder, with a copy of `kit` where the link to it is.
export GIT_INDEX_FILE="$index"
git read-tree HEAD:plugins/themes
git rm --quiet --cached kit
git read-tree --prefix=kit/ HEAD:kit
tree=$(git write-tree)
unset GIT_INDEX_FILE
if git fetch --quiet --depth=1 origin refs/heads/plugin 2>/dev/null; then
	commit=$(git commit-tree "$tree" -p "$(git rev-parse FETCH_HEAD)" -m "Themes $version")
else
	commit=$(git commit-tree "$tree" -m "Themes $version")
fi
git push --quiet origin "$commit:refs/heads/plugin"
