# Compatibility: v0.1.0-beta.8

Automated results for the production build (`client/dist`) served on `localhost`, on Linux x64. They cover three browser engines driven by Playwright. They say nothing about Safari or about physical devices.

## Engines

| Engine | Version | Setup |
| --- | --- | --- |
| Chromium | 155.0.8059.79, system build | SwiftShader software rendering |
| Firefox | 159.0 | Headed under Xvfb, `webgl.force-enabled` |
| WebKit | Playwright WebKit 27.2 | Playwright's own build. **Not Safari.** |

## Results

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

## Scope

- The PWA rows apply to the normal ZIP build. The temporary Pages demos ship without a service worker.
- A separate Chromium test under Xvfb used a temporary profile and isolated desktop folders. The phone install button opened the native prompt. After confirmation, two shortcuts appeared. The installed app reopened standalone with the server stopped. Uninstalling removed both shortcuts.
- Persistent storage was refused on a fresh profile in Chromium and WebKit. Firefox is undetermined: it gave no answer within 5 s. Do not assume saved data is protected from eviction in any engine.

## Still open

- Safari, on macOS and iOS.
- Physical Android phones, iPhones and tablets.
- Installation outside Chromium on Linux.
- Installability on Firefox and WebKit.

## Reproduce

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
