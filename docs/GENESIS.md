# Genesis · 0.1.0-rc.6 candidate

This release candidate is for testing. The [validation report](perf/rc6.md) records the automated checks. The unaided first visit and player comfort checks are still pending.

The progressive web app (PWA) is the official client and plays offline. The server is optional. Multiplayer and readable pages are not part of Genesis.

## rc.6 candidate: changes since rc.5

- **Touch Run toggles.** On touch screens, tap **Run** once to run and again to walk. The button shows its pressed state. One thumb can then hold a direction while another finger looks around. Run only changes speed and never starts walking. It turns off when the phone or another dialog opens, or when the window loses focus. The keyboard run key is still held, as before.
- **Landscape tablets.** On a landscape touch screen taller than 700 CSS pixels, the phone uses the compact one-row navigation, so it fits an 820-pixel-high tablet without scrolling. Shorter landscape screens use the phone landscape layout. See the [touch layout checks](compatibility.md#genesis-after-rc5). No physical tablet was used.
- **Hardened systemd service.** The Debian package's unit adds capability, address-family, device, kernel, namespace and system-call restrictions while keeping `DynamicUser`. In the same Debian 12 VM, `systemd-analyze security` went from 8.1 to 1.2 ([upgrade check](perf/systemd.md)). The web root must stay readable by all users and outside `/home`.
- **HTTP keep-alive.** The server sends small responses immediately. Reused local HTTP/1.1 connections no longer wait about 40 ms per response ([follow-up](perf/p3.md#local-http-follow-up)).
- **Long paths.** A request whose file name is too long for the filesystem returns 404 instead of 500, and a file stays available when only its compressed sidecar name would be too long.
- **Dependencies.** three 0.188, Vite 8.4.6 and Tokio 1.55. Stryker's minimatch dependency is pinned to 11.0.31, fixing Dependabot alert #7. Stryker runs during development only.
- **Evidence.** [P3 validation](perf/p3.md) records remote HTTPS, offline installation on a Pixel 8 Pro with Firefox, local HTTP load, backup restores and an isolated Debian 13 rebuild. Those load figures come from the rc.5-based build at `49161d4`, before the HTTP fixes. The fixes were deployed later from `151c273`.

## Web app (official client)

Use `babelion-web-0.1.0-rc.6.zip` from the candidate assets and verify it against `SHA256SUMS`. Extract it and serve the folder over HTTP on `localhost`, or over HTTPS elsewhere. Any static server works. Opening `index.html` through `file://` does not work.

```sh
unzip babelion-web-0.1.0-rc.6.zip -d babelion-web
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

Use the matching `.deb` from the candidate assets for amd64 or arm64.

```sh
sudo apt install "./babelion-server_0.1.0-rc.6_$(dpkg --print-architecture).deb"
systemctl status babelion-server
curl -fsS http://127.0.0.1:8080/health
journalctl -u babelion-server -n 20
```

Set `BABELION_BIND` or `BABELION_ROOT` in `/etc/default/babelion-server` and run `sudo systemctl restart babelion-server`. The root must contain index.html and only public files, be readable by all users and sit outside `/home`. Avoid symlinks. Bind addresses take `IP:PORT`, not a hostname. CLI arguments such as `--bind 127.0.0.1:8081` override environment settings.

### Docker

Download `docker-compose.yml` from the candidate assets to an empty directory on Linux AMD64 or ARM64. Set `BABELION_LISTEN` to change the host address and port.

```sh
docker compose up -d
curl -fsS http://127.0.0.1:8080/health
docker compose down
```

The image is `ghcr.io/lord-zuzurnc/babelion-server:0.1.0-rc.6`. `latest` is untouched. Without registry access, load `babelion-server-0.1.0-rc.6-linux-amd64.tar.gz` (or `arm64`) from the release with `docker load -i` and run `docker compose up -d --pull never`.

## Browser previews

The rc.6 Pages configuration targets rc.5 at the root and rc.6 under `/beta/`. Both previews discard data on reload. Installation, save transfer and persistent storage are disabled there.

## Known limitations

- **Human testing.** Unaided first-time play and feedback on motion comfort remain pending for this candidate.
- **Devices.** One physical phone was tested: Firefox on a Pixel 8 Pro running Android 17, on the rc.5-based build. Other phones, tablets and 21:9 framing use simulation. Hardware GPU runs used an RTX 4070 Ti on Linux. Edge ran in a Windows 11 VM.
- **Apple platforms.** Safari, macOS and iOS are outside the Genesis test scope. WebKit coverage comes from Playwright WebKit only.
- **Installation.** Installation is verified on Chromium for Linux and, through the home screen, on Firefox for Android.
- **Storage.** A fresh profile refused persistent storage in Chromium and WebKit. Firefox gave no answer within 5 s.
- **Desktop migration.** Tested on Linux only.
- **Operations.** Public cutover and recovery without the NAS remain untested. HTTP load figures are local and cannot predict VPS or multiplayer capacity.
- **Scope.** Solo play, no readable pages, simulated fountain counts, unsigned packages.

## Genesis changelog

Cumulative feature history of Genesis v0.1.0, newest first. Betas 6 to 9 were internal and never published. Their work shipped first in rc.1.

### rc.6 (candidate)

Touch Run toggle, landscape tablet phone layout, hardened systemd unit, HTTP keep-alive and long-path fixes, dependency updates and P3 evidence. Details above.

### rc.5

- **Resolution.** On first use, Comfort starts at 360p on desktop and Auto on touch devices. A saved choice, including Auto, always wins. Comfort offers Auto and seven manual heights from 90p to 540p.
- **Desktop builds retired.** The PWA is the only client. Existing desktop exports remain importable, and the archived rc.4 desktop builds can still export a save.
- **Server.** The Linux server serves precompressed Brotli and gzip copies of the web client when present.

### rc.4

- **Approach and interact.** Select a distant target to walk into reach. Select it again to interact.
- **Guide.** The seated voxel Guide writes, looks up when you approach and offers the book during dialogue. Reduced motion switches poses immediately.
- **Offline updates.** The app retries cleanup of stale shell caches after interrupted activation in WebKit. It preserves pending updates and unrelated caches.

### rc.3

- **Atrium maps.** The two plans at the atrium center became floating hexagonal basalt slabs drawn as vector art with fixed labels: planet and floor address, large room digits and one amber Atrium marker. Regular floors show 16 rooms. The origin floor shows 15, because `::` is Aleph.
- **Aleph floor.** Fixed nearest filtering without mipmaps, with wider, lower-contrast joints, rings and marks to reduce flicker.

### rc.2

- **Turn with the phone open.** Dragging the mouse outside the open phone turns the camera without walking. A five-pixel threshold keeps clicks as clicks. A second pointer, lost capture or a window switch cannot steer the turn.
- **Held books.** Clicking the held book puts it back instead of taking the shelf book behind it.
- **Atrium maps.** Higher-resolution plans. Room signs behind a plan are hidden.
- **Way home in the tour.** The guide sends you back through the phone's Aleph (`::`) entry.

### rc.1 (with betas 6 to 9)

- **Installable web app.** The PWA became the official client: install from HTTPS or `localhost`, offline app shell after one load, updates after every Babelion tab closes, and a static ZIP.
- **Save export and import.** One versioned JSON file of at most 4 MiB with language, settings, favorites, 64 recent places and the last location. Import replaces data only after confirmation. Persistent storage on request.
- **Touch.** Compact phone overlay, drag that looks the way the finger moves and independent X and Y inversion.
- **Browsers.** Mouse, keyboard and simulated touch journeys on Chromium, Firefox and Playwright WebKit ([results](https://github.com/Lord-ZuzurNC/Babelion/blob/v0.1.0-rc.1/docs/compatibility.md)).
- **Performance.** Aleph stopped rewriting sign visibility every frame ([rc.1 report](https://github.com/Lord-ZuzurNC/Babelion/blob/v0.1.0-rc.1/docs/perf/rc1.md)).
- **Atrium maps.** Plan detail drawn in screen space so it stays readable over the low-resolution world.

### beta 1 to beta 5

- **beta 5 · Orientation.** Four corridors to four equal junctions, paired rooms, phone and tablet plans, atrium plans, the confirmed Ø exit and Aleph floor levels of detail with integer scaling. Fixes for held movement through doorways and moss blocking books.
- **beta 4 · Comfort.** Automatic ultrawide framing, gentle or disabled ambient motion, reticle choices, separate horizontal and vertical sensitivity, an optional rotation limit and adaptive 180p, 135p or 90p resolution.
- **beta 3 · First visit.** Optional fountain guide with offline phone tasks, route hints, GEO and favorites.
- **beta 2 · Identity and languages.** Arch and lettering identity, six languages, keyboard navigation and a WebKit scene refresh fix.
- **beta 1.** First Genesis prerelease, with desktop builds, a Linux server and Docker.

### Prototype steps v0.0.1b to v0.0.13b

Foundation, GEO coordinates, reciprocal room architecture, movement with remapping and touch, Aleph and planetary atmosphere, atrium, the Cistercian fountain, the phone with lamp and held books, circulation through wings and corridors, stairs and lift, GEO travel effects, copy, share, favorites and history, and the [v0.0.13b performance baseline](perf/README.md). See the [roadmap](../ROADMAP.md#genesis-progress) for each step.

## Preview: Codex v0.2.0

Codex is the next milestone and is not in development for Genesis. It plans a Rust/WASM text engine with a reader that opens pages as spreads, a guided first page, FULL book-and-page addresses, import, export and inverse search. See the [text format proposal](CORE.md) and the [roadmap](../ROADMAP.md#codex-reader--v020).

## Earlier prereleases

[v0.1.0-rc.5](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.5) (Candidate) introduced the PWA-only distribution.

[v0.1.0-rc.4](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.4) (Candidate) was the last release with desktop builds. It stays published for save export.

[v0.1.0-rc.3](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.3), [v0.1.0-rc.2](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.2) and [v0.1.0-rc.1](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.1) (Candidate) stay published with their web, desktop, server and Docker downloads. rc.1 was the first prerelease with the PWA as the official client.

[v0.1.0-beta.5](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-beta.5) (Orientation) stays published with its desktop, server and Docker downloads.
