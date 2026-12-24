#!/usr/bin/env bash
# Builds the GitHub Pages demos from official release tags into site/ (stable,
# else beta.8) and site/beta/ (latest beta). Until beta.8 and beta.9 are
# published, a frozen commit and HEAD stand in as their previews. Creates no
# release. Run from a checkout of main with all tags.
set -euo pipefail
cd "$(dirname "$0")/.."

BETA8=v0.1.0-beta.8
# Root preview, frozen on the last main commit before the beta.9 work (SHA-256 repository).
BETA8_PREVIEW=9896ffd544b7030aa2f9414627b326c2304cb27f7b223605885523fd3190c391
BETA9=v0.1.0-beta.9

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
elif grep -qxF "true $BETA8" <<<"$releases"; then
  build "refs/tags/$BETA8^{commit}" "$BETA8" fallback site
else
  build "$BETA8_PREVIEW" "$BETA8 preview" fallback site
fi
# The latest beta once it is beta.9 or newer; until then HEAD is the beta.9 preview.
if [ "$(printf '%s\n' "$BETA9" "$beta" | sort -V | tail -n1)" = "$beta" ]; then
  build "refs/tags/$beta^{commit}" "$beta" beta site/beta
else
  build HEAD "$BETA9 preview" beta site/beta
fi
