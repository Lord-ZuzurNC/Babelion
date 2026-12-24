#!/usr/bin/env bash
# Builds the GitHub Pages demos from official release tags into site/ (stable,
# else beta.7) and site/beta/ (latest beta). Until beta.7 and beta.8 are
# published, a frozen commit and HEAD stand in as their previews. Creates no
# release. Run from a checkout of main with all tags.
set -euo pipefail
cd "$(dirname "$0")/.."

BETA7=v0.1.0-beta.7
# Root preview, frozen on the last main commit before the beta.8 work (SHA-256 repository).
BETA7_PREVIEW=e861776b7969e0d857d677b79ba33f2cf5a79d51b02c1425a6f8fefdf3fafe09
BETA8=v0.1.0-beta.8

# One line per published release: "<prerelease> <tag>".
releases=$(gh api --paginate "repos/${GITHUB_REPOSITORY:-Lord-ZuzurNC/Babelion}/releases" \
  --jq '.[] | select(.draft | not) | "\(.prerelease) \(.tag_name)"')
# Nothing below needs the token: keep it away from npm and vite.
unset GH_TOKEN GITHUB_TOKEN

latest() { grep -E "^$1\$" <<<"$releases" | cut -d' ' -f2 | sort -V | tail -n1 || true; }
stable=$(latest 'false v[0-9]+\.[0-9]+\.[0-9]+')
beta=$(latest 'true v[0-9]+\.[0-9]+\.[0-9]+-beta\.[0-9]+')
test -n "$beta" || { echo "no official beta release found" >&2; exit 1; }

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
elif grep -qxF "true $BETA7" <<<"$releases"; then
  build "refs/tags/$BETA7^{commit}" "$BETA7" fallback site
else
  build "$BETA7_PREVIEW" "$BETA7 preview" fallback site
fi
# The latest beta once it is beta.8 or newer; until then HEAD is the beta.8 preview.
if [ "$(printf '%s\n' "$BETA8" "$beta" | sort -V | tail -n1)" = "$beta" ]; then
  build "refs/tags/$beta^{commit}" "$beta" beta site/beta
else
  build HEAD "$BETA8 preview" beta site/beta
fi
