# Genesis beta 9 performance

## Full client

First pass of [`scripts/perf/journey.mjs`](../../scripts/perf/journey.mjs) per production build: beta.5 (client at its tag), beta.8 (`9896ffd`) and beta.9.

Conditions: Linux, i7-13700KF, 62.6 GiB, Node 26.7, Vite 8.4.4, headless Chromium 155 (SwiftShader), 960×540 viewport, Auto quality rendering at 320×180.

| Measure | beta.5 | beta.8 | beta.9 |
|---|---:|---:|---:|
| `dist` size, sum of per-file `gzip -9cn`, bytes | 179,889 | 188,245 | 188,267 |
| JS heap used before the 100 trips, bytes | 5,133,412 | 5,191,204 | 5,176,560 |
| JS heap used after the 100 trips, bytes | 5,393,256 | 5,464,932 | 5,435,856 |
| Heap growth over the 100 trips, bytes | 259,844 | 273,728 | 259,296 |
| Trip p50 / p95 / p99, ms | 45.4 / 48.2 / 54.0 | 44.9 / 48.4 / 50.8 | 44.9 / 48.3 / 60.6 |
| 100 trips total, ms | 4,697.1 | 4,729.4 | 4,753.3 |
| Walk frame interval p50 / p95 / p99, ms | 16.7 / 16.7 / 33.4 | 16.7 / 16.8 / 33.3 | 16.7 / 16.8 / 33.4 |
| 120 walk frames total, ms | 2,099.9 | 2,066.7 | 2,099.8 |
| Buffer upload entering `::2` / `::1`, bytes | 143,032 / 141,512 | 143,032 / 141,512 | 143,032 / 141,512 |
| Sign `hidden` mutations, 120 idle frames in Aleph | 180 | 180 | 0 |
| Signs visible in Aleph | 3 | 3 | 3 |

- **Trip**: room `::1` to Aleph and back by recall, one animation frame awaited after each step. 100 timed trips follow 10 warm-up trips. Percentiles are nearest-rank.
- **Heap**: `Runtime.getHeapUsage().usedSize`, each reading taken right after a forced garbage collection.
- **Walk**: 120 `requestAnimationFrame` intervals with the forward key held.
- **Sign mutations**: `hidden` attribute mutation records on `.sign` elements over 120 frames, standing still in Aleph after 30 settling frames. A separate DOM probe reports the same counts (1.5 per frame before, 0 in beta.9), 12 labels, and the same three visible signs at the same positions in all three builds: Origine, Hasard, Réminiscence. It records 0 mutations and 0 visible signs in room `::1` for all three.

### Interpretation

- The one clear difference is the sign visibility writes: 180 → 0 over 120 frames, with the same three signs shown.
- No FPS gain is demonstrated. Walk intervals are the same within 0.1 ms at every percentile, and 120 frames take 2,099.8 ms in beta.9 against 2,099.9 ms in beta.5 (about 57 fps both).
- Trip p50 and p95 are within 0.5 ms across builds. Trip p99 is worse in beta.9 on this pass: 60.6 ms against 54.0 (beta.5) and 50.8 (beta.8). With 100 samples the p99 is the second-slowest trip of a single pass. The follow-up below checks whether this gap repeats.
- Heap growth over 100 trips is within 15 kB across builds.
- The gzip total rises 8,356 bytes from beta.5 to beta.8 and 22 bytes from beta.8 to beta.9.

### Limits

Four additional runs per build compared beta.8 and beta.9, with the first repeat in reverse order. Across five runs of 100 trips each, the median of the trip medians was 44.9 ms for beta.8 and 45.6 ms for beta.9. Trip p99 ranged from 50.8 to 164.1 ms and 57.7 to 166.6 ms respectively. Both builds had two runs above 140 ms at p99. All five runs kept three signs visible, with 180 mutations in beta.8 and zero in beta.9.

These measurements cover one machine with a software rasteriser. Frame spikes remain unresolved. Repeat on physical GPUs before drawing conclusions about presentation or the 60 fps budget.

## Rendering

`scripts/perf/render.mjs` bundles `scripts/perf/render.js` against a given client tree and renders a synthetic library scene in headless Chromium. Raw rows: [beta9-render.csv](beta9-render.csv).

Conditions: Linux 7.3.8 x64, i7-13700KF, 62.6 GiB, Node 26.7, Chromium 155.0.8059.79 (SwiftShader). beta.5 and beta.9, batch mode, 90p and 180p, three layouts × five user counts. Each case times 120 frames after 30 warm-up frames. Every frame ends with a 1-pixel `readPixels` to force completion.

| Height | beta.5 max p95 | beta.9 max p95 |
|-------:|---------------:|---------------:|
| 180p   | 12.8 ms        | 12.9 ms        |
| 90p    | 12.8 ms        | 13.3 ms        |

All 30 beta.9 checksums match beta.5 (30/30). The checksum covers the last frame only, so intermediate frames remain unchecked. Frame times come from one pass per case: no statistical conclusion is drawn on whether they differ.

Limits: synthetic scene, no DOM labels exercised, no physical GPU (software rasteriser), so absolute timings do not transfer to real devices.

```sh
for h in 90 180; do node scripts/perf/render.mjs "$base/client" batch "$h"; done  # $base: checkout of each preview
```

## Network

Two sources, never mixed in one column:

- **Measured**: one pass of [`scripts/perf/loopback.mjs`](../../scripts/perf/loopback.mjs). Real TCP sockets on `127.0.0.1`, one Node process hosting a test relay and every client, `TCP_NODELAY`, unframed 18-byte poses at 10 Hz for 50 ticks (5 s). The relay forwards each pose at once to every other player in the room.
- **Simulated**: [`scripts/perf/traffic.mjs`](../../scripts/perf/traffic.mjs), `optimized` mode with all players moving for the full 100 ticks (10 s). Byte counting only, no sockets, no timing. It adds an 8-byte envelope, WebSocket binary headers and client masking, batches one frame per recipient per tick, and tiers delivery by distance rank (16 at 10 Hz, 16 at 5 Hz, up to 64 at 1 Hz, a count beyond).

Aleph is one shared room, spread is four rooms round-robin, isolated is one room per player. Linux 7.3.8 x86-64, Node 26.7.0.

| Players | Layout | Measured raw TCP max/client kB/s | Measured delivery p50 / p95 / p99 ms | Measured queue B | Measured CPU ms | Simulated framed optimized max/client kB/s | Simulated ÷ measured |
|---:|---|---:|---|---:|---:|---:|---:|
| 1 | Aleph | 0.180 | — | 0 | 12.5 | 0.320 | 1.78 |
| 1 | spread | 0.180 | — | 0 | 11.2 | 0.320 | 1.78 |
| 1 | isolated | 0.180 | — | 0 | 9.5 | 0.320 | 1.78 |
| 10 | Aleph | 1.800 | 0.313 / 0.472 / 0.554 | 0 | 33.3 | 2.060 | 1.14 |
| 10 | spread | 0.540 | 0.149 / 0.191 / 0.291 | 0 | 15.0 | 0.780 | 1.44 |
| 10 | isolated | 0.180 | — | 0 | 12.1 | 0.320 | 1.78 |
| 32 | Aleph | 5.761 | 1.988 / 2.994 / 3.368 | 0 | 116.9 | 4.670 | 0.81 |
| 32 | spread | 1.440 | 0.648 / 0.764 / 0.834 | 0 | 39.2 | 1.700 | 1.18 |
| 32 | isolated | 0.180 | — | 0 | 24.1 | 0.320 | 1.78 |
| 64 | Aleph | 11.521 | 7.093 / 7.739 / 8.234 | 0 | 323.2 | 5.318 | 0.46 |
| 64 | spread | 2.880 | 2.030 / 2.510 / 3.013 | 0 | 105.2 | 3.140 | 1.09 |
| 64 | isolated | 0.180 | — | 0 | 26.4 | 0.320 | 1.78 |
| 100 | Aleph | 17.999 | 17.572 / 20.077 / 21.375 | 0 | 747.2 | 5.914 | 0.33 |
| 100 | spread | 4.500 | 4.712 / 5.780 / 7.922 | 0 | 219.2 | 4.040 | 0.90 |
| 100 | isolated | 0.180 | — | 0 | 32.2 | 0.320 | 1.78 |

Measured columns:

- **Max/client** is the busiest player's upload plus download in TCP stream bytes, averaged over the run, decimal kB/s.
- **Delivery** runs from just before the sender's write to the peer's read, one sample per delivered pose, nearest-rank percentiles. It includes scheduling on the shared event loop. A dash means no recipient.
- **Queue** is the largest Node writable buffer seen right after any write. A write reporting backpressure would have failed the run; none did.
- **CPU** is user plus system time of the whole process over the 5 s run: relay, all clients and instrumentation together.

Simulated column: maximum across clients of mean framed bytes per second, upload plus download. p50, p95 and p99 across clients equal the maximum in all 15 cases.

### Comparison

The ratio compares two different policies, so it is not a framing overhead. Where few peers share a room, framing dominates and the simulated figure is higher: 320 B/s against 180 B/s for a lone player. At 32 or more players in one room, distance tiers outweigh the framing: at 100 players in Aleph the simulated 5.914 kB/s is a third of the measured 17.999 kB/s of full forwarding.

### Budget

[PRODUCT section 10](../../PRODUCT.md#10-budgets-and-validation) asks for under 10 kB/s per client in an ordinary room.

- **Measured**, full same-room forwarding, pose bytes only: 13 of 15 cases are under. Aleph exceeds it at 64 players (11.521) and 100 players (17.999).
- **Simulated**, framed and optimized: all 15 cases are under, the highest being 5.914 kB/s. This is a count of generated buffers. No relay implementing these tiers was run.

The worst measured delivery p99 is 21.375 ms (100 players, Aleph), against a 100 ms tick.

### Limits

- Loopback, one machine, one process, one pass: no network delay, loss or slow reader, and clients share the relay's event loop and CPU figure.
- Measured bytes exclude TCP/IP headers, acknowledgments, retransmissions, WebSocket framing and TLS. Kernel socket buffers are not observed.
- Simulated bytes exclude handshakes, heartbeats, TLS, TCP/IP and retransmissions. The masking key is fixed for reproducibility.
- The measured run lasts 5 s and the simulation 10 s. Both are compared as rates.
- Latency, queue and CPU exist only for the measured full-forwarding relay. None of them is known for the optimized policy.
