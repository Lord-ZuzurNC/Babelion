# Genesis · 0.1.0 · Install

Downloads, installation, hosting and known limitations for Genesis v0.1.0. The feature list is in the [release notes](GENESIS.md).

## Downloads

| What | Link |
|---|---|
| Web app (official client) | [babelion-web-0.1.0.zip](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0/babelion-web-0.1.0.zip) |
| Linux server, x86-64 | [babelion-server_0.1.0-stable.1_amd64.deb](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0/babelion-server_0.1.0-stable.1_amd64.deb) |
| Linux server, 64-bit ARM | [babelion-server_0.1.0-stable.1_arm64.deb](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0/babelion-server_0.1.0-stable.1_arm64.deb) |
| Docker Compose | [docker-compose.yml](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0/docker-compose.yml) · image `ghcr.io/lord-zuzurnc/babelion-server:0.1.0` (also `latest`) |
| Offline Docker images | `babelion-server-0.1.0-linux-amd64.tar.gz` and `-arm64.tar.gz` on the [release page](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0) |
| Checksums | `SHA256SUMS` on the [release page](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0) |

The Debian packages use version `0.1.0-stable.1` because dpkg sorts a plain `0.1.0` below `0.1.0-beta.1`. It upgrades every earlier beta and candidate package in place.

## Install the web app

Check the ZIP against `SHA256SUMS`, extract it and serve the folder over HTTP on `localhost`, or over HTTPS elsewhere. Opening `index.html` through `file://` does not work.

```sh
unzip babelion-web-0.1.0.zip -d babelion-web
python3 -m http.server 8080 --bind 127.0.0.1 --directory babelion-web
```

Open `http://127.0.0.1:8080`. Once the phone shows **Ready offline.**, install from the phone's **Install Babelion** button or the browser menu. Cache, settings and favorites belong to one origin (scheme, host and port), and the browser can evict them, so export your save.

**Moving from the desktop app.** Desktop builds are retired. The beta 5 desktop app has no save export. Install the archived rc.4 desktop build ([Windows x64](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/Babelion_0.1.0-rc.4_x64-setup.exe), [Linux DEB](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/Babelion_0.1.0-rc.4_amd64.deb), [AppImage](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/Babelion_0.1.0-rc.4_amd64.AppImage)), export from Comfort → Save, then import the file in the web app. Keep the desktop app and its profile until the import is confirmed.

## Linux server

Both the native package and Docker serve the web client at `/` and a public JSON version at `/health`, bound to localhost by default. For a VPS, put an HTTPS reverse proxy in front of port 8080, forward both paths and preserve the health response's CORS header.

```sh
sudo apt install "./babelion-server_0.1.0-stable.1_$(dpkg --print-architecture).deb"
systemctl status babelion-server
curl -fsS http://127.0.0.1:8080/health
```

Set `BABELION_BIND` or `BABELION_ROOT` in `/etc/default/babelion-server` and run `sudo systemctl restart babelion-server`. The root must contain index.html and only public files. CLI arguments such as `--bind 127.0.0.1:8081` override the environment.

With Docker, put the Compose file in an empty directory, set `BABELION_LISTEN` to change the host address and port, and run `docker compose up -d`. Without registry access, `docker load -i` the matching archive and run `docker compose up -d --pull never`.

## Known limitations

Automated tests passed on the setups listed below. Everything outside them remains unverified after stable:

- **Hardware.** Tested with SwiftShader and one RTX 4070 Ti on Linux, plus Edge in a Windows 11 VM. Phones and tablets were emulated only. No physical phone, tablet or mobile GPU has been tested.
- **Safari.** Safari on macOS and iOS is untested. WebKit coverage comes from Playwright WebKit. Installation is verified only on Chromium for Linux.
- **People.** No first-time player playtest has been run.
- **Storage.** A fresh profile refused persistent storage in Chromium and WebKit; Firefox gave no answer within 5 s.
- **Desktop migration.** Tested on Linux only.
- **Scope.** Solo play, no readable pages, simulated fountain counts, unsigned packages. The [rc.1 performance report](https://github.com/Lord-ZuzurNC/Babelion/blob/v0.1.0/docs/perf/rc1.md) is the latest full measurement.

## Earlier releases

All prereleases stay published: [rc.5](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.5), [rc.4](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.4), [rc.3](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.3), [rc.2](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.2), [rc.1](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.1) and [beta 5](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-beta.5). Betas 6 to 9 were internal and never released.
