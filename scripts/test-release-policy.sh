#!/bin/sh
# Offline regression test for the release policy in package-server.sh.
set -eu
src="$(cd "$(dirname "$0")" && pwd)/package-server.sh"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/scripts" "$tmp/client" "$tmp/server"
cp "$src" "$tmp/scripts/"

# manifests CLIENT SERVER COMPOSE
manifests() {
  printf '{ "name": "babelion", "version": "%s" }\n' "$1" > "$tmp/client/package.json"
  printf '[package]\nname = "babelion-server"\nversion = "%s"\n' "$2" > "$tmp/server/Cargo.toml"
  printf 'services:\n  babelion:\n    image: ghcr.io/lord-zuzurnc/babelion-server:%s\n' "$3" > "$tmp/docker-compose.yml"
}
# expect TAG EXISTING_TAGS OUTPUT
expect() {
  got=$(printf '%s\n' $2 | "$tmp/scripts/package-server.sh" --policy "$1" | tr '\n' ' ')
  test "$got" = "$3 " || { echo "FAIL $1 [$2]: got '$got' want '$3'" >&2; exit 1; }
}
# refuse TAG
refuse() {
  if printf 'v0.1.0-rc.5\n' | "$tmp/scripts/package-server.sh" --policy "$1" 2>/dev/null; then
    echo "FAIL $1 was accepted" >&2; exit 1
  fi
}

manifests 0.1.0-rc.6 0.1.0-rc.6 0.1.0-rc.6
expect v0.1.0-rc.6 'v0.1.0-rc.5' 'version=0.1.0-rc.6 deb=0.1.0-rc.6 prerelease=true latest=false'
refuse v0.1.0
refuse v0.1.0-rc.5

manifests 0.1.0-beta.10 0.1.0-beta.10 0.1.0-beta.10
expect v0.1.0-beta.10 '' 'version=0.1.0-beta.10 deb=0.1.0-beta.10 prerelease=true latest=false'

manifests 0.1.0 0.1.0 0.1.0
expect v0.1.0 'v0.1.0-rc.5 v0.1.0-rc.6' 'version=0.1.0 deb=0.1.0-stable.1 prerelease=false latest=true'
expect v0.1.0 'v0.1.0 v0.1.1-beta.1' 'version=0.1.0 deb=0.1.0-stable.1 prerelease=false latest=true'
# A rerun after a newer stable leaves latest alone.
expect v0.1.0 'v0.1.0 v0.1.1' 'version=0.1.0 deb=0.1.0-stable.1 prerelease=false latest=false'
expect v0.1.0 'v0.1.0 v0.10.0' 'version=0.1.0 deb=0.1.0-stable.1 prerelease=false latest=false'
for tag in v0.1.1 v0.1.0-alpha.1 v0.1.0-rc.0 v0.1.0-rc.6 0.1.0 v0.1.0.1 'v0.1.0 '; do refuse "$tag"; done

manifests 0.1.0-rc.6 0.1.0 0.1.0
refuse v0.1.0
manifests 0.1.0 0.1.0-rc.6 0.1.0
refuse v0.1.0
manifests 0.1.0 0.1.0 0.1.0-rc.6
refuse v0.1.0

# Debian upgrade path: rc.6 -> stable -> next beta; plain 0.1.0 would downgrade.
if command -v dpkg >/dev/null; then
  dpkg --compare-versions 0.1.0-rc.6 lt 0.1.0-stable.1
  dpkg --compare-versions 0.1.0-stable.1 lt 0.1.1-beta.1
  dpkg --compare-versions 0.1.0 lt 0.1.0-beta.1
else
  echo "dpkg missing: upgrade order not checked" >&2
fi
echo "release policy: ok"
