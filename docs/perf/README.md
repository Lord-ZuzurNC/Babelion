# Performance · v0.0.13b

Genesis runs offline. The client now shares [passage artwork](images.md) and updates only the occupied portion of each reusable instance buffer. Crowd rendering and relay policies live in the benchmark scripts. They add no client dependency.

## Full game

Linux x86-64, Intel Core i7-13700KF, 62.6 GiB usable RAM, Node 26.7.0, Vite 8.4.4, headless Chromium 155.0.8059.79 with SwiftShader. One fresh page per production build, served from disk via Playwright. Desktop viewport 960 × 540, internal 160 × 90. Ten warm-up trips followed by 100 Aleph → recall cycles from room `::1`. Each transition waits for a browser animation frame and checks the address. Nearest-rank percentiles throughout.

| Desktop measurement | v0.0.12b | v0.0.13b |
|---|---:|---:|
| HTML + CSS + JS, Vite gzip estimate | 153.27 kB | 153.34 kB |
| Generated texture pixels, RGBA footprint | 1,024 KiB | 704 KiB |
| WebGL bufferSubData bytes per change between rooms 1 and 2 | 155,648 | 143,032 |
| 100 trips | 4.431 s | 4.421 s |
| Trip p50 / p95 / p99, ms | 41.8 / 45.0 / 51.8 | 41.9 / 45.4 / 51.8 |
| Forced-GC JS heap before → after, MB | 4.80 → 5.09 | 4.73 → 5.01 |
| 120 animation intervals walking, seconds | 2.050 | 2.050 |
| Walk p50 / p95 / p99, ms | 16.7 / 16.8 / 33.3 | 16.7 / 16.8 / 33.4 |

One box uses 16 matrix floats and three color floats. Replacing a room updates 1,882 × 76 bytes here instead of the full 2,048 slots. First allocation still reserves capacity. Generated images save 320 KiB before driver overhead. The download stays below 5 MB. At about 58.5 browser callbacks/s the desktop walk misses a strict sustained 60 fps. No clear end-to-end speedup. Callbacks do not prove presentation. Total incremental client memory, physical GPU timings and allocation remain unverified.

A separate emulated touch run (390 × 844, 42 × 90 buffer) measured 3.372 s for 100 warm trips, p50/95/99 of 33.4/37.2/39.0 ms and 5.15 → 5.36 MB forced-GC heap. Backing storage stayed at 958,895 bytes. These short runs cannot exclude slow leaks.

## Crowd experiments

Each cell gives **render p95 in ms / optimized framed bytes per second per busiest client**. Rendering and traffic are independent runs. Spread uses four rooms in round-robin order. Isolated users see zero peers.

| Sessions | Aleph | Spread | Isolated |
|---:|---:|---:|---:|
| 1 | 4.0 / 320 | 12.8 / 320 | 13.0 / 320 |
| 10 | 4.1 / 2,060 | 13.0 / 780 | 12.9 / 320 |
| 32 | 4.2 / 4,670 | 12.8 / 1,700 | 12.8 / 320 |
| 64 | 4.5 / 5,318 | 13.0 / 3,140 | 13.0 / 320 |
| 100 | 4.7 / 5,914 | 13.2 / 4,040 | 12.8 / 320 |

- [Local TCP relay](loopback.md) ran all 15 cases with separate sockets and full same-room fan-out. At 100 in Aleph it delivered 495,000 poses over five seconds. Full traffic exceeds the ordinary-room reference even before adding headers.
- [WebSocket simulation](traffic.md) constructs buffers offline. At 100 in Aleph, grouping and priority tiers reduce outbound frames from 99,000 to 1,000/s. Staggering cuts the peak frame from 1,742 to 570 bytes. Test interpolation and fresh arrivals before adopting the lower distant cadence. Frames and TCP segments have different boundaries.
- [Rendering CSV](render.csv) covers 160 × 90 and 320 × 180. The table uses 320 × 180. Each case renders one viewpoint with local peers represented by moving boxes. There is no network, UI or avatar animation rig. The camera pans at fixed simulation steps. Each run warms 30 frames then times 120, including a one-pixel synchronous readback per frame. The FPS column is uncapped throughput. Submission time covers JS and WebGL calls before the readback and may include driver stalls.

Individual uses the previous scene with one mesh per peer. Batch uses the new scene and one instanced crowd. Final frame checksums matched across all 30 pairs. At 100 in Aleph, the final draw count dropped from 115 to 17 for the same 7,284 triangles. Median submission fell from 0.2 to 0.1 ms at 320 × 180, near timer resolution. Throughput rose from 242 to 248 frames/s, within the variation seen across identical isolated rooms. Repeat on hardware before predicting gains.

The room alone submits 22,592 triangles. A discarded six-wall experiment tested each wall's axis-aligned bounds against the viewing frustum. From the entrance, all six remained visible on the final frame. At 100 spread, calls rose from four to nine with identical 13.3 ms p95 in a paired probe. Keep the single batch. Try finer bookshelf visibility tests only if hardware profiling warrants more buffers and picking complexity.

## Reproduce

Install client dependencies with `npm ci` in `client/`. From the repository root, use Chromium at `/usr/bin/chromium` and an external Playwright installation. Run one timed task at a time. The baseline uses the same Three.js version.

```sh
export PLAYWRIGHT_PATH=/absolute/path/to/node_modules/playwright
base=$(mktemp -d)
git archive v0.0.12b client globals.css tokens.css | tar -x -C "$base"
ln -s "$PWD/client/node_modules" "$base/client/node_modules"
npm --prefix "$base/client" run build
npm --prefix client run build
node scripts/perf/journey.mjs "$base/client/dist"
node scripts/perf/journey.mjs
for h in 180 90; do
  node scripts/perf/render.mjs "$base/client" individual "$h"
  node scripts/perf/render.mjs client batch "$h"
done
node scripts/perf/traffic.test.mjs
node scripts/perf/traffic.mjs
node scripts/perf/loopback.mjs
```
