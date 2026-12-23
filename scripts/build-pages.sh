#!/usr/bin/env bash
# Builds the GitHub Pages demos into site/ (stable) and site/beta/ (latest beta)
# from official release tags only. Run from a checkout of main with all tags.
set -euo pipefail
cd "$(dirname "$0")/.."

FALLBACK=v0.1.0-beta.5
# Until beta.6 is published, this commit of main stands in as its preview.
PREVIEW=4103a4e9859a5240ee0bd6f40e5ca8815d30a4d4b691d468be85a0a035d68992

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
else
  build "refs/tags/$FALLBACK^{commit}" "$FALLBACK" fallback site
fi
if [ "$beta" = "$FALLBACK" ]; then
  git merge-base --is-ancestor "$PREVIEW" HEAD
  build "$PREVIEW" 'v0.1.0-beta.6 preview' beta site/beta
else
  build "refs/tags/$beta^{commit}" "$beta" beta site/beta
fi
