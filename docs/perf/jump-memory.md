# Jump memory

Compares rc.6 with the working tree fix in `client/src/jump.ts`. See the [rc.6 validation](rc6.md).

## Change

rc.6 copies the destination world into the jump canvas on every animated jump. With soft motion, the working tree skips that copy for an ordinary jump and only fades the source. Jumps that show a chance address still copy the destination. An ordinary Aleph–Origin round trip with soft motion goes from four world copies to two.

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

In a separate 35-minute rc.6 control, private RAM grew 52.7 MiB/h by default and 11.4 MiB/h with software compositing, with hardware WebGL unchanged. Compositor controls changed the growth, but they do not attribute it to a specific Chromium component. No browser flags are recommended. The RTX 4070 Ti was a real GPU; other physical devices and other browsers were untested.

With GNU `gzip -9cn` over all web files, the total grows from 195,720 to 195,727 bytes.
