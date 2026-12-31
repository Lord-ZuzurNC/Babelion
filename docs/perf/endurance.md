# Genesis long-session memory test

Two sessions covered **21,500 trips**. The JavaScript heap after forced garbage collection ended at 5.95 MB in each run, about 0.30 MB above the initial measurement. Run 2 retained 178 event listeners and 1,959–1,961 DOM nodes after collection. There was no sustained JavaScript growth over this interval. Chromium's renderer and SwiftShader processes used more resident memory at the end. Ten minutes per run is insufficient to establish a plateau for those processes.

## Conditions

- The tested production files matched a clean build at `3ca9978` byte for byte.
- **Machine:** Linux 7.4, i7-13700KF (24 threads), 62 GiB RAM, Node 26.7.0, Playwright 1.65.1.
- **Browser:** headless Chromium 156.0.8078.159 with `--use-angle=swiftshader`. Rendering runs on the CPU: the RTX 4070 Ti was not used.
- **View:** viewport 960 × 540. Fresh PC profile at its default of 360p, so the world canvas is 640 × 360 (the script asserts this).
- Both runs used fresh profiles and routed only the page and its assets from disk. Chromium logged a script fetch error (404) once per run. A separate 500-trip check served the same build over local HTTP, waited for the service worker to become ready and returned HTTP 200 for `/sw.js`. It completed without console or page errors. Those trips are excluded from the endurance totals.
- **Load:** other work ran on the machine at the same time. Load average was 7.2 before run 1, 19.7 between the runs and 16.4 after run 2.

## Method

The measurement adapts [the journey test](../../scripts/perf/journey.mjs). It keeps the same trip and the same address checks: `#back` to Aleph, one frame, then phone recall to `::1`, one frame. All trips run in one tab. The setup walk to Origin and 10 warm-up trips come first, as in `journey.mjs`. The `bufferSubData` hook is left out because it adds work to every upload.

Each run continues until it reaches both 5,000 trips and 600 seconds, with a checkpoint every 250 trips. Each checkpoint records, in this order:

1. The natural JS heap, without forcing GC (`Runtime.getHeapUsage`).
2. DOM counters (`Memory.getDOMCounters`) and `Performance.getMetrics`.
3. A forced GC, then the JS heap again.
4. `VmRSS`, `RssAnon` and CPU ticks from `/proc` for every renderer and GPU process under the test's own browser.
5. DOM counters after GC (run 2 only. This step was added while run 1 was running).

Percentiles are nearest-rank. Trends are least-squares slopes per 1,000 trips, fitted over each third of the run after trip 1,000.

## Results

| Measure | Run 1 | Run 2 |
|---|---:|---:|
| Trips / timed duration | 9,750 / 603.8 s | 11,750 / 609.6 s |
| Trip p50 / p95 / p99 / max, ms | 59.3 / 82.9 / 93.3 / 254.9 | 51.4 / 55.4 / 70.4 / 265.7 |
| Window p50 range (250 trips each), ms | 50.9 – 82.7 | 50.7 – 52.3 |
| Latency slope, ms per 1,000 trips | −1.75 | +0.004 |
| Forced-GC heap: start → trip 1,000 → end, MB | 5.65 → 5.99 → 5.95 | 5.65 → 5.99 → 5.95 |
| Forced-GC heap max, MB | 6.07 | 6.06 |
| Forced-GC heap slope by third, MB per 1,000 trips | 0.02 / 0.00 / 0.01 | −0.01 / 0.00 / 0.00 |
| Natural heap range, MB | 5.98 – 7.47 | 5.94 – 7.39 |
| DOM nodes / listeners before GC, range | 1,960–2,536 / 181–247 | 1,959–2,367 / 178–217 |
| DOM nodes / listeners after GC, range | not recorded | 1,959–1,961 / 178 |
| Documents, after setup | 3 | 3 |
| Renderer RSS: start → trip 1,000 → end, MB | 429.5 → 431.5 → 437.2 | 432.9 → 433.4 → 442.9 |
| Renderer RssAnon: start → trip 1,000 → end, MB | 139.1 → 129.6 → 133.6 | 141.8 → 129.2 → 132.3 |
| Renderer RssAnon slope by third, MB per 1,000 trips | 1.25 / 0.63 / 0.22 | 0.09 / 0.40 / 0.30 |
| GPU process RSS: start → trip 1,000 → end, MB | 246.7 → 272.1 → 284.5 | 248.8 → 276.3 → 292.8 |
| GPU process RssAnon slope by third, MB per 1,000 trips | 1.57 / 3.31 / −0.26 | 0.91 / 2.38 / 0.93 |

From trip 1,000 to the end, the renderer RSS increased by 5.7 and 9.5 MB. SwiftShader process RSS increased by 12.4 and 16.5 MB over the same intervals. These measurements include shared pages. They do not identify which allocations were retained. All sizes use decimal MB.

## Limits

- Software rendering uses host RAM. No physical GPU memory was measured.
- Forced collection every 250 trips bounds the natural heap measurements. Only the second run tracked DOM counts after collection.
- Each session used one tab and one repeated travel route. Timing varied under concurrent load. A longer run with native allocation tracing would help explain the process memory trend.

## 30-minute run over loopback HTTP with the service worker

A third session ran **28,500 trips in 1,809 s**, followed by 60 s idle. After forced garbage collection the JavaScript heap ended at 5.97 MB, with 1,959 DOM nodes and 178 listeners, the same as at the start. The SwiftShader process's anonymous memory grew in the first 5 minutes, then fluctuated between 205.9 and 225.3 MB across all checkpoints in the remaining 25 minutes. Idle returned part of the process memory.

### Conditions

- Same machine, browser, flags, viewport and 360p canvas as runs 1 and 2. An independent rebuild at `3ca9978` matched the served files byte for byte.
- A Node HTTP server on `127.0.0.1` (random port, `Cache-Control: no-store`) served `client/dist`. Nothing was routed or blocked. The test registered the build's own `sw.js` from a blank page on the same origin and waited for `navigator.serviceWorker.ready`. It then loaded `/` with a fresh profile and checked that the page was controlled by the service worker, at the start and again at the end. `sw.js` never claims clients, and reloading the app after a first visit made the setup walk flaky (the first page had already saved progress).
- Every file was requested once (`/sw.js` twice). The only console error was the 404 for the blank page's `/favicon.ico`.
- Checkpoints every 250 trips, the same as run 2. After the last trip: 60 s with no input and no forced GC, sampled every 10 s, then one forced GC.
- **Load:** heavy concurrent work. Load average was 23.4 at the start, about 31 at 21 minutes and 5.6 at the end (1-minute values).

### Results

| Measure | Run 3 |
|---|---:|
| Trips / timed duration | 28,500 / 1,809.4 s |
| Trip p50 / p95 / p99 / max, ms | 64.6 / 71.8 / 77.1 / 293.9 |
| Window p50 range (250 trips each), ms | 50.6 – 68.5 (first window 68.5, last 50.6) |
| Latency slope, ms per 1,000 trips | −0.49 |
| Forced-GC heap: start → trip 1,000 → end, MB | 5.65 → 6.02 → 5.97 |
| Forced-GC heap max / slope by third, MB per 1,000 trips | 6.07 / −0.01 / 0.00 / 0.00 |
| Natural heap range, MB | 5.99 – 8.39 (the maximum is the first checkpoint) |
| DOM nodes / listeners after GC, range | 1,959–1,961 / 178 |
| Documents after GC | 3 |
| Renderer RSS: start → trip 1,000 → end, MB | 448.0 → 446.7 → 460.9 |
| Renderer RssAnon: start → trip 1,000 → end, MB | 152.6 → 140.1 → 145.9 |
| Renderer RssAnon slope by third, MB per 1,000 trips | 0.40 / 0.30 / 0.05 |
| GPU process RSS: start → trip 1,000 → end (max), MB | 248.8 → 275.2 → 298.1 (303.8) |
| GPU process RssAnon: start → trip 1,000 → end, MB | 185.5 → 202.4 → 216.9 |
| GPU process RssAnon slope by third, MB per 1,000 trips | 0.91 / 0.64 / 0.09 |
| CPU time, renderer / GPU process | 362 s / 19,217 s (about 10.6 cores of SwiftShader) |

Samples every 4,750 trips (≈ 5 minutes):

| Trips | Seconds | GPU RSS | GPU RssAnon | Renderer RSS | Renderer RssAnon |
|---:|---:|---:|---:|---:|---:|
| 0 | 0 | 248.8 | 185.5 | 448.0 | 152.6 |
| 4,750 | 320 | 287.3 | 214.1 | 449.0 | 142.2 |
| 9,500 | 635 | 290.7 | 217.2 | 450.9 | 143.6 |
| 14,250 | 947 | 285.4 | 211.9 | 451.3 | 144.1 |
| 19,000 | 1,258 | 288.3 | 214.8 | 452.5 | 145.2 |
| 23,750 | 1,563 | 290.4 | 216.9 | 452.8 | 145.5 |
| 28,500 | 1,809 | 298.1 | 216.9 | 460.9 | 145.9 |

The five-minute samples above omit shorter fluctuations. Its RSS rose 7.7 MB in the last 5 minutes while RssAnon did not change, so that growth was in file-backed or shared pages. Renderer RssAnon rose 3.7 MB from minute 5 to the end, slowing to 0.05 MB per 1,000 trips in the last third.

**Idle 60 s** (from the end of the last checkpoint, no input):

| Measure | 0 s → 60 s, MB | After forced GC, MB |
|---|---:|---:|
| Natural heap | 5.97 → 6.04 | 5.97 |
| Renderer RSS / RssAnon | 461.0 / 146.0 → 449.7 / 143.2 | 447.2 / 140.7 |
| GPU RSS / RssAnon | 298.2 / 217.0 → 280.6 / 208.0 | 280.6 / 208.0 |

Within 10 seconds of idle, GPU RSS fell by 16.9 MB and GPU RssAnon by 8.3 MB. Both then stayed flat. The natural heap grew 0.07 MB in 60 s, all of it reclaimed by GC. With the world still rendering, idle CPU was 1.2 % of one core for the renderer and 8.1 % for the GPU process.

### Limits of run 3

- One run, one tab, one route. Host load was high and changing, so absolute trip times, and their fall from 68.5 to 50.6 ms per window, mostly reflect machine contention, not the app.
- SwiftShader uses host RAM and CPU. No real GPU memory or driver behaviour was measured. RSS and RssAnon do not identify which allocations persist.

## Independent 30-minute comparison

The original disk-routed setup completed 29,250 trips in 1,802.3 seconds. The worker request again returned 404. SwiftShader process RSS went from 246.8 to 290.5 MB and fell to 281.6 MB after 60 seconds without input and a final collection. The JavaScript heap ended at 5.97 MB after collection. Median trip time was 61.8 ms, p95 was 68.1 ms and p99 was 72.4 ms.

Both long sessions released some host memory while idle. They cannot establish which native allocations persist. The [hardware test](rtx.md) separately measured VRAM.
