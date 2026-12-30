#!/usr/bin/env bash
# Builds the GitHub Pages demos into site/ (latest stable release, else the v0.1.0
# tag as a preview) and site/beta/ (the rc.5 tag). Both previews stay pinned to their tags,
# never HEAD, and are labelled "preview" until their release is published.
# Creates no release. Run from a checkout of main with all tags.
set -euo pipefail
cd "$(dirname "$0")/.."

ROOT=v0.1.0
BETA=v0.1.0-rc.5
for tag in "$ROOT" "$BETA"; do
  git rev-parse -q --verify "refs/tags/$tag^{commit}" >/dev/null || { echo "missing tag $tag" >&2; exit 1; }
done

# One line per published release: "<prerelease> <tag>".
releases=$(gh api --paginate "repos/${GITHUB_REPOSITORY:-Lord-ZuzurNC/Babelion}/releases" \
  --jq '.[] | select(.draft | not) | "\(.prerelease) \(.tag_name)"')
# Nothing below needs the token: keep it away from npm and vite.
unset GH_TOKEN GITHUB_TOKEN

latest() { grep -E "^$1\$" <<<"$releases" | cut -d' ' -f2 | sort -V | tail -n1 || true; }
stable=$(latest 'false v[0-9]+\.[0-9]+\.[0-9]+')
# A pinned tag is labelled a preview until its prerelease is published.
label() { if grep -qxF "true $1" <<<"$releases"; then echo "$1"; else echo "$1 preview"; fi; }

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# build <commit-ish> <version label> <channel> <output dir>
build() {
  local src="$tmp/$3"
  mkdir "$src"
  git archive "$1" | tar -x -C "$src"
  cp scripts/pages.vite.mjs "$src/client/"
  (
    cd "$src/client"
    npm ci --ignore-scripts --no-audit --no-fund
    DEMO_VERSION=$2 DEMO_CHANNEL=$3 npx --no-install vite build --config pages.vite.mjs --outDir dist --emptyOutDir
  )
  mkdir -p "$4"
  cp -r "$src/client/dist/." "$4/"
  # The demos must never install a service worker or be installable.
  find "$4" \( -name 'sw.js' -o -name '*.webmanifest' \) -delete
  test -s "$4/index.html"
}

rm -rf site
if [ -n "$stable" ]; then
  build "refs/tags/$stable^{commit}" "$stable" stable site
else
  build "refs/tags/$ROOT^{commit}" "$(label "$ROOT")" fallback site
fi
build "refs/tags/$BETA^{commit}" "$(label "$BETA")" beta site/beta
