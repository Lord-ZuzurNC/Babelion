#!/bin/sh
# Package the native release build and let debhelper manage systemd upgrades.
set -eu
cd "$(dirname "$0")/.."
root=$PWD
version=$(sed -n 's/^version = "\(.*\)"/\1/p' server/Cargo.toml)
# dpkg sorts plain 0.1.0 below 0.1.0-beta.1, so a stable release ships as 0.1.0-stable.1.
case "$version" in *-*) ;; *) version="$version-stable.1" ;; esac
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
babelion-server ($version) unstable; urgency=medium

  * Package native server and web client.

 -- Babelion <Lord-ZuzurNC@users.noreply.github.com>  $(date -Ru)
CHANGELOG
export DEB_RULES_REQUIRES_ROOT=no
dh_installsystemd
dh_fixperms
dh_shlibdeps
dh_installdeb
dh_gencontrol
out="$root/babelion-server_${version}_${arch}.deb"
dpkg-deb --root-owner-group --build "$pkg" "$out"
test "$(dpkg-deb -f "$out" Version)" = "$version"
