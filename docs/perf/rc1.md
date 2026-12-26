# Genesis v0.1.0-rc.1 performance

Baseline: beta.5, rebuilt from its tag. Candidate: rc.1, built at `2b2eb63`.

Conditions: Linux, i7-13700KF, Node 26.7, headless Chromium 155 (SwiftShader). Browser tests ran concurrently with other work on the machine, so timings are not used to claim a speed-up or a slowdown.

```sh
node scripts/perf/journey.mjs "$base/client/dist"   # beta.5
node scripts/perf/journey.mjs                       # rc.1
for h in 90 180; do node scripts/perf/render.mjs "$tree" batch "$h"; done  # $tree: each client tree
node scripts/perf/loopback.mjs
node scripts/perf/traffic.mjs
```

## Size

Sum of per-file `gzip -9cn` over `dist`: beta.5 179,889 bytes, rc.1 188,841 bytes (+8,952).

## Full client

Two runs of 100 trips per build. Run 1 measured beta.5 then rc.1. Run 2 used the reverse order. `ms` values are nearest-rank p50 / p95 / p99.

| Measure | beta.5 run 1 | rc.1 run 1 | beta.5 run 2 | rc.1 run 2 |
|---|---:|---:|---:|---:|
| Heap used before trips, bytes | 5,037,432 | 5,055,572 | 5,164,028 | 5,209,820 |
| Heap used after trips, bytes | 5,316,020 | 5,331,268 | 5,421,872 | 5,469,064 |
| Heap growth, bytes | 278,588 | 275,696 | 257,844 | 259,244 |
| Trip p50 / p95 / p99, ms | 45.1 / 49.3 / 164.0 | 46.9 / 52.8 / 61.1 | 45.2 / 49.6 / 60.9 | 46.0 / 50.9 / 58.4 |
| 100 trips total, ms | 4,844.5 | 4,914.3 | 4,755.2 | 4,896.5 |
| Walk interval p50 / p95 / p99, ms | 16.7 / 16.7 / 50.0 | 16.7 / 16.8 / 83.2 | 16.7 / 33.3 / 83.4 | 16.7 / 33.3 / 50.0 |
| Walk total, ms | 2,099.9 | 2,133.3 | 2,316.5 | 2,333.2 |
| Buffer upload `::2` / `::1`, bytes | 143,032 / 141,512 | 143,032 / 141,512 | 143,032 / 141,512 | 143,032 / 141,512 |
| Sign `hidden` mutations (idle in Aleph) | 180 | 0 | 180 | 0 |
| Signs visible in Aleph | 3 | 3 | 3 | 3 |

- **Signs:** rc.1 makes no sign mutations, compared with 180 for beta.5, in both runs. Both builds show the same 3 visible signs.
- **Heap:** growth stays between 257,844 and 278,588 bytes. The two builds differ by at most 2,892 bytes within the same run.
- **Trips:** rc.1 p50 is 0.8 to 1.8 ms higher and p95 is 1.3 to 3.5 ms higher than beta.5 in the same run. The tail varies widely. The 164.0 ms beta.5 p99 in run 1 is a single outlier, and the other three p99 values are 58.4 to 61.1 ms. With 100 samples, p99 is the second-slowest trip.
- **Walk:** p50 is 16.7 ms everywhere. p95 and p99 move between runs more than between builds, with p95 at 16.7–16.8 ms in run 1 and 33.3 ms in run 2.
- **Uploads:** both builds upload the same number of bytes.

These differences come from 2 concurrent runs per build, so they are too small to show a real change.

## Rendering (synthetic)

`scripts/perf/render.mjs` in batch mode at 90p and 180p, with 3 layouts × users 1/10/32/64/100. Each build ran one pass per case. Draw calls and triangle counts are identical across builds. All 30 rc.1 last-frame checksums match beta.5.

| Height | beta.5 max p95 / p99, ms | rc.1 max p95 / p99, ms |
|---:|---:|---:|
| 90p | 13.4 / 15.0 | 13.0 / 14.0 |
| 180p | 15.7 / 21.5 | 14.4 / 15.7 |

- Aleph p50 ranges from 3.5 to 4.5 ms in both builds, and spread and isolated range from 9.8 to 12.5 ms.
- The highest beta.5 values at 180p (21.5 and 21.1 ms p99, isolated at 32 and 64 users) did not occur in rc.1. Because each case ran once on a shared machine, this is not evidence of an improvement.

## Network

The two sources are kept separate. Neither one ran real game multiplayer.

- **Measured (TCP loopback):** `scripts/perf/loopback.mjs`, one pass. A test relay and all clients run in one Node process on `127.0.0.1`. Each client sends an unframed 18-byte pose at 10 Hz for 5 s, and the relay forwards it to everyone in the same room.
- **Simulated:** `scripts/perf/traffic.mjs`, which counts bytes without opening sockets. The table uses `optimized` mode with all players moving for 100 ticks. Its value is the maximum across clients of framed upload plus download.

| Players | Layout | Measured max/client kB/s | Measured delivery p50 / p95 / p99 ms | Measured CPU ms | Queue B | Simulated optimized max/client kB/s |
|---:|---|---:|---|---:|---:|---:|
| 1 | Aleph | 0.180 | — | 13.2 | 0 | 0.320 |
| 1 | spread | 0.180 | — | 11.1 | 0 | 0.320 |
| 1 | isolated | 0.180 | — | 10.8 | 0 | 0.320 |
| 10 | Aleph | 1.800 | 0.314 / 0.466 / 0.537 | 33.7 | 0 | 2.060 |
| 10 | spread | 0.540 | 0.158 / 0.295 / 0.323 | 16.8 | 0 | 0.780 |
| 10 | isolated | 0.180 | — | 12.5 | 0 | 0.320 |
| 32 | Aleph | 5.761 | 1.965 / 2.227 / 2.335 | 114.3 | 0 | 4.670 |
| 32 | spread | 1.440 | 0.678 / 1.091 / 1.303 | 42.7 | 0 | 1.700 |
| 32 | isolated | 0.180 | — | 23.2 | 0 | 0.320 |
| 64 | Aleph | 11.519 | 7.987 / 12.920 / 14.175 | 394.3 | 0 | 5.318 |
| 64 | spread | 2.880 | 2.091 / 3.825 / 4.154 | 115.8 | 0 | 3.140 |
| 64 | isolated | 0.180 | — | 32.0 | 0 | 0.320 |
| 100 | Aleph | 18.002 | 19.456 / 24.348 / 28.451 | 847.1 | 0 | 5.914 |
| 100 | spread | 4.500 | 4.919 / 7.785 / 8.641 | 236.3 | 0 | 4.040 |
| 100 | isolated | 0.180 | — | 42.6 | 0 | 0.320 |

- **Budget:** the target is under 10 kB/s per client. In the measured runs, the Aleph room exceeds it at 64 players (11.519 kB/s) and 100 players (18.002 kB/s). In the simulation, all 15 cases are under it, with a maximum of 5.914 kB/s.
- **Broadcast comparison:** in the simulated `broadcast` mode, per-client traffic is the same for every layout: 0.320 / 2.840 / 9.000 / 17.960 / 28.040 kB/s for 1 / 10 / 32 / 64 / 100 players.
- **Delivery:** the worst measured p99 is 28.451 ms, with 100 players in Aleph, against a 100 ms tick. No write queued bytes.
- **Limits:** these results come from one machine and one process, with no delay, packet loss or TLS, and with a shared event loop. The simulated optimized policy has no relay behind it, so its latency, CPU use and queue size are unknown.

## Limits

This report covers one machine and a software rasteriser. Each build has only 2 journey runs and 1 render pass per case. Repeat the tests on physical GPUs and on a quiet machine before drawing conclusions about frame time.
