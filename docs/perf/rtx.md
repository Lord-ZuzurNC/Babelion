# Genesis long-session test on a real GPU (RTX 4070 Ti)

This repeats [the SwiftShader long-session test](endurance.md) with hardware rendering. In 15 minutes the test made **27,000 trips**. The GPU memory used by the test's own browser stayed between 59 and 68 MiB with no trend. The JavaScript heap after forced garbage collection, renderer memory and DOM counts stayed level. Only the resident memory of the Chromium GPU process grew: 274.7 → 304.8 MB, 28.8 MB of that increase in anonymous memory, with growth slowing in the last third of the run.

## Conditions

- **Build:** `client/dist` from `3ca9978`, the same build as the SwiftShader runs.
- **Browser:** headless Chromium 156.0.8078.159, Playwright 1.65.1, Node 26.7.0. Flags were `--enable-gpu --ignore-gpu-blocklist`. A fresh temporary profile was created for the run and deleted at the end.
- **Renderer**, checked with `WEBGL_debug_renderer_info` and asserted by the script: `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 4070 Ti/PCIe/SSE2, OpenGL ES 3.2)`, driver 620.85.02.
- **View:** viewport 960 × 540, fresh PC profile at 360p, world canvas 640 × 360 (asserted).
- **Serving:** the page and its assets were routed from disk at `http://localhost/` and every other request was blocked. Nothing listened on a port. As in the SwiftShader runs, Chromium logged one 404 script fetch (the service worker) and two `ERR_FAILED` errors from blocked requests.
- **Load:** other work, including the SwiftShader study, ran during the test. Load average rose from 5.4 to 32.0.

## Method

The script is a temporary copy of the SwiftShader script, `/tmp/bbl-rtxcheck/rtx.mjs`. It makes the same trips with the same checks and the same 250-trip checkpoints, and runs for a fixed 900 seconds. Changes from the SwiftShader script:

- It uses the GPU flags above and a persistent context in a temporary profile.
- It asserts that the renderer is NVIDIA.
- At each checkpoint it records **VRAM** from `nvidia-smi pmon -s m`, framebuffer MiB per process. Only processes in the test's own browser tree are counted. In every sample that was the Chromium GPU process alone, listed as type `G`.

VRAM, in MiB as reported by the driver, is kept separate from RSS and RssAnon, which are host RAM in decimal MB read from `/proc`. They are never summed.

## Results

| Measure | RTX 4070 Ti (this run) | SwiftShader run 1 / run 2 |
|---|---:|---:|
| Trips / timed duration | 27,000 / 907.1 s | 9,750 / 603.8 s · 11,750 / 609.6 s |
| Trip p50 / p95 / p99 / max, ms | 33.3 / 34.7 / 36.5 / 106 | 59.3 / 82.9 / 93.3 / 254.9 · 51.4 / 55.4 / 70.4 / 265.7 |
| Latency slope, ms per 1,000 trips | 0.000 | −1.75 · +0.004 |
| Forced-GC heap: start → trip 1,000 → end, MB | 5.65 → 6.00 → 5.99 | 5.65 → 5.99 → 5.95 (both) |
| Forced-GC heap slope by third, MB per 1,000 trips | −0.01 / 0.00 / 0.00 | 0.02 / 0.00 / 0.01 · −0.01 / 0.00 / 0.00 |
| DOM nodes / listeners after GC, range | 1,959–1,961 / 178 | run 2: 1,959–1,961 / 178 |
| Renderer RSS: start → trip 1,000 → end, MB | 432.6 → 429.4 → 431.0 | 429.5 → 431.5 → 437.2 · 432.9 → 433.4 → 442.9 |
| Renderer RssAnon slope by third, MB per 1,000 trips | 0.42 / 0.34 / −0.07 | 1.25 / 0.63 / 0.22 · 0.09 / 0.40 / 0.30 |
| GPU process RSS: start → trip 1,000 → end, MB | 274.7 → 278.8 → 304.8 | 246.7 → 272.1 → 284.5 · 248.8 → 276.3 → 292.8 |
| GPU process RssAnon: start → end, MB | 79.8 → 108.6 | not tabulated |
| GPU process RssAnon slope by third, MB per 1,000 trips | 1.31 / 1.27 / 0.52 | 1.57 / 3.31 / −0.26 · 0.91 / 2.38 / 0.93 |
| **VRAM, own GPU process: start / end / range, MiB** | **64 / 65 / 59–68** | not applicable (no GPU used) |
| VRAM slope after the first quarter, MiB per 1,000 trips | 0.04 | — |

The median RTX trip took 33.3 ms. Across 109 checkpoints the GPU process used 59–68 MiB of VRAM. The same process gained 30.1 MB of resident host RAM. The anonymous portion rose by 28.8 MB, with the growth rate falling in the final third. The measurements do not identify the allocations involved or prove that growth will stop.

## Limits

The driver reports whole MiB at each checkpoint. Short peaks between measurements could be missed. The run covered one repeated route under concurrent load. Forced collection every 250 trips limits the time available for JavaScript objects to accumulate.
