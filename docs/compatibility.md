# Compatibility

## Local rc.6 candidate

The [rc.6 validation report](perf/rc6.md) covers Chromium, Firefox and Playwright WebKit. All 38 phone and tablet cases passed again in Chromium and Firefox. Chromium also exercised the touch Run toggle with multiple pointers. The physical Pixel result below belongs to the earlier build.

## Genesis after rc.5

The following checks cover local builds and the [P3 deployment](perf/p3.md). The historical beta 8 matrix below records earlier results. Apple platforms are outside the current Genesis test scope.

| Check | Evidence |
| --- | --- |
| Physical phone | Firefox on a Pixel 8 Pro running Android 17 opened the installed PWA in airplane mode. Touch navigation from Aleph to Origin passed. A repeat on rc.6 is optional. |
| Touch layouts | After PR #27, all 19 cases passed in each of Chromium and Firefox. The phone panel fits without scrolling, and the close button remains reachable and at least 44 × 44 CSS pixels. |
| Android 17 emulator | Garbled text also appeared on a plain HTML control page with host GPU acceleration. The same text was readable at 10–64 px with SwiftShader. This points to the emulator graphics path. |
| Tablet | Simulated touch screens cover this requirement. No physical tablet was used. |

Run `node scripts/perf/mobile.mjs <url> [chromium|firefox]` with the setup below. The nine French layouts include 1180 × 820 and both sides of the layout switch at 1024 × 700 and 1024 × 701. The other five languages run at 390 × 844 and 1180 × 820.

## Additional checks on 2026-12-30

- [Memory endurance](perf/endurance.md) covered 21,500 trips across two ten-minute Chromium sessions. The JavaScript heap stabilised after collection. Process memory still needs monitoring.
- [Display checks](perf/displays.md) passed in Chromium and Firefox. The 21:9 camera kept the same turn angle as 16:9. The 120 display checks cover framing, motion and interactions. They do not measure subjective comfort.
- [Desktop migration](perf/migration.md) passed from the released Linux rc.4 AppImage to the current PWA. The imported save restored French, the named favourite and room `::1`.
- [Debian service upgrade](perf/systemd.md) passed in an isolated Debian 12 amd64 VM. Both the earlier staging package and the hardened test package restarted automatically on upgrade and preserved their configuration across reboot. The later [Debian 13 HTTPS check](perf/p3.md) used a tunnel.

## Checking a public deployment

For a tunnel, keep the HTTP listeners on loopback. Run the two requests below against the public hostname **without** `--resolve`. Verify that a new browser profile can install the service worker, restart offline and enter the world. A successful HTML response alone cannot confirm this. If an intermediary changes the HTML, send `Cache-Control: no-cache, no-transform` on both `/` and `/index.html`. Preserve the hash checks in the worker.

### Direct HTTPS proxy before public DNS

Use an existing HTTPS reverse proxy with the server bound to loopback. The proxy must have a certificate valid for the chosen hostname and forward both the root and `/health`. From another machine, substitute the actual hostname and server IP below. The temporary address override applies to curl alone.

```sh
host=babelion.example.org
ip=192.0.2.1
curl --resolve "$host:443:$ip" -fsS -D - "https://$host/health"
curl --resolve "$host:443:$ip" -fsS -o /dev/null -D - "https://$host/"
```

Check for HTTP 200 on both requests, the expected version in the health JSON, and the health headers `Cache-Control: no-store` and `Access-Control-Allow-Origin: *`. Certificate verification stays enabled. The direct-IP variant was not used for the tunnel deployment.

## Historical: v0.1.0-beta.8

Automated results for the production build (`client/dist`) served on `localhost`, on Linux x64. They cover three browser engines driven by Playwright. They say nothing about Safari or about physical devices.

### Engines

| Engine | Version | Setup |
| --- | --- | --- |
| Chromium | 155.0.8059.79, system build | SwiftShader software rendering |
| Firefox | 159.0 | Headed under Xvfb, `webgl.force-enabled` |
| WebKit | Playwright WebKit 27.2 | Playwright's own build. **Not Safari.** |

### Results

Each journey is a first visit: French intro, comfort panel, Aleph, phone, Origin `::1`.

| Check | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| Journey, mouse only | Pass | Pass | Pass |
| Journey, keyboard only | Pass | Pass | Pass |
| Journey, simulated touch 390 × 844 | Pass | Pass | Pass |
| Journey, simulated touch 820 × 1180 | Pass | Pass | Pass |
| Journey with no service worker and no install prompt (both simulated) | Pass | Pass | Pass |
| Web manifest and icons | Pass | Pass | Pass |
| Offline after a real browser process restart, server stopped, then reload | Pass | Pass | Pass |
| Update deferred until every tab is closed | Pass | Pass | Pass |
| `/health` never cached | Pass | Pass | Pass |
| `navigator.storage.persist()`, real call, fresh profile | `false` | No answer within 5 s (not a refusal) | `false` |
| Installability as reported by the browser (CDP) | Pass | Not verified | Not verified |
| Installation and offline standalone launch | Pass (Linux) | Not verified | Not verified |

Touch is emulated: a touch screen of the given viewport, with `isMobile` on Chromium and WebKit only, since Firefox refuses it. The touch journeys check that the pad and the forward tap respond. They do not measure the distance moved.

### Scope

- The PWA rows apply to the normal ZIP build. The temporary Pages demos ship without a service worker.
- A separate Chromium test under Xvfb used a temporary profile and isolated desktop folders. The phone install button opened the native prompt. After confirmation, two shortcuts appeared. The installed app reopened standalone with the server stopped. Uninstalling removed both shortcuts.
- Persistent storage was refused on a fresh profile in Chromium and WebKit. Firefox is undetermined: it gave no answer within 5 s. Do not assume saved data is protected from eviction in any engine.

### Still open (beta 8, superseded by the criteria above)

- Safari, on macOS and iOS.
- Physical Android phones, iPhones and tablets.
- Installation outside Chromium on Linux.
- Installability on Firefox and WebKit.

### Reproduce

From the repository root, with Node 26, an external Playwright installation, Chromium at `/usr/bin/chromium` (or set `CHROMIUM`) and `xvfb-run` for Firefox.

```sh
export PLAYWRIGHT_PATH=/absolute/path/to/node_modules/playwright
node "$PLAYWRIGHT_PATH/cli.js" install firefox webkit
npm --prefix client ci
npm --prefix client run build
```

Journeys, five modes per engine. Use two terminals.

Terminal 1, serve `client/dist` and leave it running:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory client/dist
```

Terminal 2, with `PLAYWRIGHT_PATH` exported there too:

```sh
node scripts/perf/compatibility.mjs chromium http://127.0.0.1:4173/
xvfb-run -a node scripts/perf/compatibility.mjs firefox http://127.0.0.1:4173/
node scripts/perf/compatibility.mjs webkit http://127.0.0.1:4173/
```

Stop the server with Ctrl+C in terminal 1 when done.

PWA: manifest, offline restart, deferred update, `/health`, `storage.persist()`. The script runs its own server and stops it for the offline steps.

```sh
node scripts/perf/pwa.mjs client/dist
BROWSER=firefox xvfb-run -a node scripts/perf/pwa.mjs client/dist
BROWSER=webkit node scripts/perf/pwa.mjs client/dist
```

Each script exits non-zero on failure. The `storage.persist()` answer is printed, not asserted.
