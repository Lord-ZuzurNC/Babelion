# Jump memory

Compares rc.6 with the fix from `6f8cc5b` in `client/src/jump.ts`. See the [rc.6 validation](rc6.md).

## Change

rc.6 copies the destination world into the jump canvas on every animated jump. With soft motion, `6f8cc5b` skips that copy for an ordinary jump and only fades the source. Jumps that show a chance address still copy the destination. An ordinary Aleph–Origin round trip with soft motion goes from four world copies to two.

## Method

Each build ran 30 minutes in headless Chromium 156 on Linux with an RTX 4070 Ti, at a 960 × 540 viewport. Both used the production build instrumented with Three.js stats. Each run used its own browser in parallel, one run per case. The slope is a least-squares fit of GPU process private RAM (Clean plus Dirty) after 600 s. VRAM is reported separately and is not included. Each of the four stress runs made 53,800 round trips with no WebGL context losses.

## Results

| Case | Slope (MiB/h) | Final private (MiB) | Trip p95 (ms) |
| --- | --- | --- | --- |
| 360p rc.6 | +52.2 | 122.3 | 33.6 |
| 360p fix | +42.9 | 129.5 | 33.6 |
| 540p rc.6 | +48.8 | 120.4 | 33.6 |
| 540p fix | +43.4 | 116.6 | 33.6 |

The slopes were verified independently from the raw samples. At 360p the fixed build ended with more private RAM despite its lower slope, because it started higher. Final VRAM was 56–58 MiB at 360p and 96–99 MiB at 540p. A 30-minute realistic mixed session ended at 123.6 MiB for rc.6 and 123.4 MiB for the fix.

A two-hour mixed session on rc.6 made 119 trips and grew 6.7 MiB/h with no losses or failures.

## Limits

In a separate 35-minute rc.6 control, private RAM grew 52.7 MiB/h by default and 11.4 MiB/h with software compositing, with hardware WebGL unchanged. Compositor controls changed the growth, but they do not attribute it to a specific Chromium component. No browser flags are recommended. These desktop results do not cover mobile devices.

With GNU `gzip -9cn` over all web files, the total grows from 195,720 to 195,727 bytes.

## Firefox

Firefox 159 ran headed on Linux with the RTX 4070 Ti in hardware mode at 360p, each run in its own browser process in parallel. Memory is total private RAM of the browser process tree, which is not comparable with the Chromium GPU process figures above. All 24 completed jump animations passed the visual check.

Four simultaneous runs each made 54,000 round trips at a 30/s target (28.9–30 completed trips/s actual), with no errors and no context losses. Cumulative trip p50/p95/p99 was 25.9/44.8/52.9 and 26.4/47.2/54.3 ms for rc.6, 27.7/46.8/55.4 and 23.6/44.5/54.0 ms for the fix.

Slopes were computed independently. Over elapsed time [600, 1800) s, while all browsers ran, rc.6 grew 141.8 and 126.3 MiB/h and the fix 98.7 and 95.5 MiB/h. From 600 s to each run's end, rc.6 grew 136.3 and 125.5 MiB/h over total durations of 1800 and 1810.4 s, and the fix 163.0 and 94.1 MiB/h over total durations of 1870.3 and 1800 s. The slowest fix run jumped from 459 to 518 MiB after the other browsers closed; shared pages may have become private, and no cause was established. These results do not prove the fix removes a leak.
