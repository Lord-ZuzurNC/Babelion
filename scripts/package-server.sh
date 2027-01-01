#!/bin/sh
# Package the native release build and let debhelper manage systemd upgrades.
set -eu
cd "$(dirname "$0")/.."
root=$PWD
version=$(sed -n 's/^version = "\(.*\)"/\1/p' server/Cargo.toml)

# dpkg sorts plain 0.1.0 below 0.1.0-beta.1, so stable gets an explicit revision.
deb_version() { case $1 in *-*) echo "$1" ;; *) echo "$1-stable.1" ;; esac; }

# --policy TAG: check TAG against the manifests and print release flags.
# Existing tag names arrive on stdin so a rerun never moves latest off a newer stable.
if [ "${1-}" = --policy ]; then
  tag=${2-}
  echo "$tag" | grep -Eqx 'v0\.1\.0(-(beta|rc)\.[1-9][0-9]*)?' || { echo "Tag not eligible: $tag" >&2; exit 1; }
  client=$(node -p "require('./client/package.json').version")
  for v in "$client" "$version"; do
    test "v$v" = "$tag" || { echo "Manifest version $v does not match $tag" >&2; exit 1; }
  done
  # Compare the whole image value: a substring match lets :0.1.0 pass on :0.1.0-rc.6.
  image=$(sed -n 's/^[[:space:]]*image:[[:space:]]*\(ghcr\.io\/lord-zuzurnc\/babelion-server:[^[:space:]]*\)[[:space:]]*$/\1/p' docker-compose.yml)
  test "$image" = "ghcr.io/lord-zuzurnc/babelion-server:$version" || { echo "docker-compose.yml is not on $version" >&2; exit 1; }
  prerelease=true latest=false
  case $tag in *-*) ;; *)
    prerelease=false
    newest=$({ cat; echo "$tag"; } | grep -Ex 'v[0-9]+\.[0-9]+\.[0-9]+' | sort -V | tail -n1)
    if [ "$newest" = "$tag" ]; then latest=true; fi ;;
  esac
  printf 'version=%s\ndeb=%s\nprerelease=%s\nlatest=%s\n' "$version" "$(deb_version "$version")" "$prerelease" "$latest"
  exit
fi

deb=$(deb_version "$version")
arch=$(dpkg --print-architecture)
case "$arch" in amd64|arm64) ;; *) echo "Unsupported architecture: $arch" >&2; exit 1 ;; esac
test -s client/dist/index.html
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
pkg=debian/babelion-server
install -Dm755 "$root/server/target/release/babelion-server" "$pkg/usr/bin/babelion-server"
install -Dm644 "$root/LICENSE" "$pkg/usr/share/doc/babelion-server/copyright"
mkdir "$pkg/usr/share/babelion-server"
cp -r "$root/client/dist" "$pkg/usr/share/babelion-server/www"
cp "$root/packaging/babelion-server.service" debian/
cat > debian/control <<'CONTROL'
Source: babelion-server
Section: web
Priority: optional
Maintainer: Babelion <Lord-ZuzurNC@users.noreply.github.com>
Build-Depends: debhelper-compat (= 13)
Rules-Requires-Root: no

Package: babelion-server
Architecture: amd64 arm64
Depends: ${shlibs:Depends}, ${misc:Depends}
Description: Babelion static game server and health endpoint
CONTROL
cat > debian/changelog <<CHANGELOG
babelion-server ($deb) unstable; urgency=medium

  * Package native server and web client.

 -- Babelion <Lord-ZuzurNC@users.noreply.github.com>  $(date -Ru)
CHANGELOG
export DEB_RULES_REQUIRES_ROOT=no
dh_installsystemd
dh_fixperms
dh_shlibdeps
dh_installdeb
dh_gencontrol
out="$root/babelion-server_${deb}_${arch}.deb"
dpkg-deb --root-owner-group --build "$pkg" "$out"
test "$(dpkg-deb -f "$out" Version)" = "$deb"
