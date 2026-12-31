# Genesis · 0.1.0-rc.5

Fifth release candidate for Genesis v0.1.0, not a stable release. The progressive web app (PWA) is the official client and plays offline. The server is optional. Multiplayer and readable pages are still in development.

## Changes since rc.4

- **Resolution.** On first use, Comfort starts at 360p on desktop and Auto on touch devices. A saved choice, including Auto, always wins. Comfort offers Auto and seven manual heights from 90p to 540p.
- **Desktop builds retired.** The PWA is the only client. Existing desktop exports remain importable, and the archived rc.4 desktop builds below can still export a save.
- **Server.** The Linux server serves precompressed Brotli and gzip copies of the web client when present.

## Changes from rc.3 to rc.4

- **Approach and interact.** Select a distant target to walk into reach. Select it again to interact.
- **Guide.** The seated voxel Guide writes, looks up when you approach and offers the book during dialogue. Reduced motion switches poses immediately.
- **Offline updates.** The app retries cleanup of stale shell caches after interrupted activation in WebKit. It preserves pending updates and unrelated caches.

## Changes from rc.2 to rc.3

91 client tests pass and the Stryker mutation score is 95.82%.

- **Atrium maps.** The two plans at the atrium center are now floating hexagonal basalt slabs drawn as vector art with fixed labels. Each shows the planet and floor address, large room digits and a single amber Atrium marker. Regular floors show 16 rooms. The origin floor shows 15, because `::` is Aleph.
- **Aleph floor.** The floor keeps fixed nearest filtering without mipmaps, so it no longer switches between levels of detail. Wider joints, rings and marks with lower contrast reduce flicker.

The [rc.1 performance report](https://github.com/Lord-ZuzurNC/Babelion/blob/v0.1.0-rc.1/docs/perf/rc1.md) remains the latest full measurement.

## Changes from rc.1 to rc.2

Four PC fixes, with 88 client tests and a 95.59% mutation score.

- **Turn with the phone open.** Dragging the mouse outside the open phone turns the camera with your Comfort settings, without walking. A five-pixel threshold keeps clicks as clicks, and a second pointer, lost capture or a window switch cannot steer the turn. Touch behind the phone is unchanged.
- **Held books.** Clicking the held book puts it back, instead of taking the shelf book behind it.
- **Atrium maps.** The plans used a higher resolution, and room signs behind a plan were hidden.
- **Way home in the tour.** The guide sends you back to the fountain through the phone's Aleph (`::`) entry, choosing Home first if Favorites is open. It no longer mentions Back.

## Changes from beta 5 to rc.1

Betas 6 to 9 were internal steps and were never published. Their work shipped for the first time in rc.1 and carries over to later candidates.

- **Installable web app.** Install Babelion from a browser on HTTPS or `localhost`. The app shell works offline after one successful load. An update takes over once every Babelion tab is closed. The client also ships as a static ZIP.
- **Save export and import.** Comfort → Save exports and imports one versioned JSON file of at most 4 MiB: language, settings, favorites, 64 recent places and the last location. Import replaces existing data only after confirmation. Persistent storage is requested on demand and the browser may refuse it.
- **Touch.** The phone overlay is compact on touch screens, a drag looks the way the finger moves, and Comfort offers independent X and Y inversion. Landscape controls stay on screen.
- **Browsers.** Mouse, keyboard and simulated touch journeys pass on Chromium, Firefox and Playwright WebKit ([results](https://github.com/Lord-ZuzurNC/Babelion/blob/v0.1.0-rc.1/docs/compatibility.md)).
- **Performance.** Aleph no longer rewrites sign visibility every frame. Measurements for rc.1 were recorded in the [rc.1 performance report](https://github.com/Lord-ZuzurNC/Babelion/blob/v0.1.0-rc.1/docs/perf/rc1.md).
- **Atrium maps.** The two plans at the atrium center drew their detail in screen space over the low-resolution world, so they stayed readable from the front, reversed and at an angle, and remained clickable.

## Web app (official client)

Download [babelion-web-0.1.0-rc.5.zip](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.5/babelion-web-0.1.0-rc.5.zip) and check it against `SHA256SUMS`. Extract it and serve the folder over HTTP on `localhost`, or over HTTPS elsewhere. Any static server works. Opening `index.html` through `file://` does not work.

```sh
unzip babelion-web-0.1.0-rc.5.zip -d babelion-web
python3 -m http.server 8080 --bind 127.0.0.1 --directory babelion-web
```

Open `http://127.0.0.1:8080`. Once the phone shows **Ready offline.**, install from the phone's **Install Babelion** button or from the browser menu. Cache, settings and favorites belong to one origin (scheme, host and port), and the browser can evict them, so export your save.

**Moving from the desktop app.** The beta 5 desktop app has no save export. Install the rc.4 desktop build, export from Comfort → Save to your Downloads folder, then import the file in the web app. Keep the desktop app and its profile until the import is confirmed.

## Archived rc.4 desktop builds

The PWA is the only client built after rc.4. These unsigned rc.4 packages remain available for exporting existing saves.

- **Windows x64** — [Babelion_0.1.0-rc.4_x64-setup.exe](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/Babelion_0.1.0-rc.4_x64-setup.exe). The installer may need internet access to install WebView2.
- **Linux x86-64** — [DEB](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/Babelion_0.1.0-rc.4_amd64.deb) or [AppImage](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/Babelion_0.1.0-rc.4_amd64.AppImage). Use a recent WebKitGTK 4.1 system with WebGL 2. Ubuntu 24.04 is the build baseline. The AppImage sets `WEBKIT_DISABLE_DMABUF_RENDERER=1` unless you already set it. Launch with `WEBKIT_DISABLE_DMABUF_RENDERER=0` to try the other renderer.

Open **Phone → Server · HTTP test**, enter a server origin such as `https://library.example.org` and choose **Test**. This sends one request to `/health` and shows the remote version and response time. The game never loads remote executable code. Fountain counts remain simulated.

## Linux server

Choose the native package or Docker. Both serve the web client at `/` and a public JSON version at `/health`, bound to localhost by default. For a VPS, put an HTTPS reverse proxy in front of port 8080, forward both paths and preserve the health response's CORS header.

If a proxy or CDN injects scripts, set `Cache-Control: no-cache, no-transform` on `/` and `/index.html`. The worker checks the HTML against the packaged hash and rejects altered copies. [Check offline installation](compatibility.md#checking-a-public-deployment) after changing the proxy.

### Native

[amd64](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.5/babelion-server_0.1.0-rc.5_amd64.deb) for x86-64, [arm64](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.5/babelion-server_0.1.0-rc.5_arm64.deb) for 64-bit ARM, including compatible Raspberry Pi installations.

```sh
sudo apt install "./babelion-server_0.1.0-rc.5_$(dpkg --print-architecture).deb"
systemctl status babelion-server
curl -fsS http://127.0.0.1:8080/health
journalctl -u babelion-server -n 20
```

Set `BABELION_BIND` or `BABELION_ROOT` in `/etc/default/babelion-server` and run `sudo systemctl restart babelion-server`. The root must contain index.html and only public files. Avoid symlinks. CLI arguments such as `--bind 127.0.0.1:8081` override environment settings.

### Docker

Download [docker-compose.yml](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.5/docker-compose.yml) to an empty directory on Linux AMD64 or ARM64. Set `BABELION_LISTEN` to change the host address and port.

```sh
docker compose up -d
curl -fsS http://127.0.0.1:8080/health
docker compose down
```

The image is `ghcr.io/lord-zuzurnc/babelion-server:0.1.0-rc.5`. `latest` is untouched. Without registry access, load `babelion-server-0.1.0-rc.5-linux-amd64.tar.gz` (or `arm64`) from the release with `docker load -i` and run `docker compose up -d --pull never`.

## Browser previews

`https://lord-zuzurnc.github.io/Babelion/` serves the rc.4 preview and `/beta/` the rc.5 preview. Both are ephemeral: reloading or closing the tab erases game data, they cannot be installed, and save export, import and persistent storage are disabled. Neither replaces the downloads above.

## Known limitations

- **Hardware.** Linux tests included SwiftShader and an RTX 4070 Ti. Edge ran in a Windows 11 VM. Phone and tablet profiles were emulated.
- **Safari.** Safari on macOS and iOS is untested. WebKit coverage comes from Playwright WebKit only. Installation is verified only on Chromium for Linux.
- **Human testing.** No first-time player playtest and no hands-on test on physical devices have been run.
- **Storage.** A fresh profile refused persistent storage in Chromium and WebKit. Firefox gave no answer within 5 s.
- **Desktop migration.** Tested on Linux only.
- **Scope.** Solo play, no readable pages, simulated fountain counts, unsigned packages.

## Earlier prereleases

[v0.1.0-rc.2](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.2) (Candidate) added the four PC fixes listed above. It stays published with its web, desktop, server and Docker downloads.

[v0.1.0-rc.1](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.1) (Candidate) was the first Genesis candidate and the first prerelease with the PWA as the official client. It stays published with its web, desktop, server and Docker downloads.

[v0.1.0-beta.5](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-beta.5) (Orientation) stays published with its desktop, server and Docker downloads. It added four corridors to four junctions with paired rooms, the phone map and atrium plans, the confirmed Ø exit, Aleph floor levels of detail with integer scaling, and fixes for held movement through doorways and moss blocking books.
