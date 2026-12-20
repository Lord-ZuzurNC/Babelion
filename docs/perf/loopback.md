# Local TCP relay • v0.0.13b

Run `node scripts/perf/loopback.mjs` from the repository root with Node 26. The [benchmark](../../scripts/perf/loopback.mjs) opens an ephemeral port on `127.0.0.1` for each case. Allow about 75 seconds. It prints one JSON record per case.

A single Node process hosts the test relay and one TCP connection per simulated player. Every player sends a moving [18-byte pose](../../scripts/perf/traffic.mjs) every 100 ms for 50 ticks, starting together. The relay forwards each pose immediately to all other players in that room. Aleph has one room, spread assigns players round-robin to four rooms, and isolated gives each player a private room. The script checks IDs, room membership, sequence order, total records and received bytes per socket. Backpressure or incomplete delivery by the end of the last tick fails the run.

## Results

One pass on Linux 7.3.8 x86-64, Intel Core i7-13700KF, 24 logical CPUs, 62.6 GiB usable RAM, Node 26.7.0. No browser, graphics, cache or production node involved. Each interval includes sending, receiving and waiting for ticks. Connection setup, teardown and percentile calculation are outside the interval.

Each upload and delivery contributes one latency sample. Both clocks start just before the sender writes. Upload ends when the relay reads the pose, delivery when a peer reads it. Times include scheduling on the shared event loop. Percentiles use nearest rank. A dash means no recipient. Up and down count actual TCP stream bytes read by the relay and all clients respectively. Peak client rate is the busiest player's combined up and down averaged over the run in decimal kB/s.

| Players | Layout | Time ms | Uploads | Deliveries | Up B | Down B | Peak client kB/s | Upload p50/95/99 ms | Delivery p50/95/99 ms | CPU ms | RSS MiB |
|---:|---|---:|---:|---:|---:|---:|---:|---|---|---:|---:|
| 1 | Aleph | 5000.22 | 50 | 0 | 900 | 0 | 0.180 | 0.072 / 0.110 / 0.506 | — | 12.8 | 55.4 |
| 1 | spread | 5000.59 | 50 | 0 | 900 | 0 | 0.180 | 0.068 / 0.084 / 0.092 | — | 10.4 | 56.5 |
| 1 | isolated | 5000.29 | 50 | 0 | 900 | 0 | 0.180 | 0.069 / 0.075 / 0.084 | — | 9.8 | 56.6 |
| 10 | Aleph | 4999.35 | 500 | 4500 | 9000 | 81000 | 1.800 | 0.171 / 0.289 / 0.344 | 0.318 / 0.502 / 0.665 | 36.6 | 58.4 |
| 10 | spread | 4999.92 | 500 | 800 | 9000 | 14400 | 0.540 | 0.098 / 0.120 / 0.224 | 0.150 / 0.200 / 0.283 | 15.6 | 63.7 |
| 10 | isolated | 5000.02 | 500 | 0 | 9000 | 0 | 0.180 | 0.082 / 0.106 / 0.128 | — | 12.0 | 63.9 |
| 32 | Aleph | 4999.84 | 1600 | 49600 | 28800 | 892800 | 5.760 | 0.967 / 1.820 / 2.597 | 1.974 / 3.322 / 3.710 | 122.8 | 66.7 |
| 32 | spread | 4999.82 | 1600 | 11200 | 28800 | 201600 | 1.440 | 0.354 / 0.502 / 0.601 | 0.653 / 0.769 / 1.000 | 39.8 | 68.4 |
| 32 | isolated | 5000.01 | 1600 | 0 | 28800 | 0 | 0.180 | 0.162 / 0.193 / 0.316 | — | 20.7 | 68.7 |
| 64 | Aleph | 5000.02 | 3200 | 201600 | 57600 | 3628800 | 11.520 | 3.109 / 5.829 / 6.233 | 6.691 / 7.550 / 8.167 | 301.6 | 72.3 |
| 64 | spread | 5000.12 | 3200 | 48000 | 57600 | 864000 | 2.880 | 0.940 / 1.542 / 1.636 | 1.885 / 2.151 / 2.300 | 96.6 | 73.4 |
| 64 | isolated | 4999.64 | 3200 | 0 | 57600 | 0 | 0.180 | 0.257 / 0.323 / 0.358 | — | 26.5 | 76.6 |
| 100 | Aleph | 5000.87 | 5000 | 495000 | 90000 | 8910000 | 17.997 | 7.196 / 14.329 / 15.441 | 16.383 / 18.556 / 19.771 | 691.8 | 82.0 |
| 100 | spread | 5000.36 | 5000 | 120000 | 90000 | 2160000 | 4.500 | 2.159 / 3.764 / 3.944 | 4.471 / 4.937 / 5.089 | 201.7 | 83.1 |
| 100 | isolated | 4999.27 | 5000 | 0 | 90000 | 0 | 0.180 | 0.364 / 0.456 / 0.515 | — | 31.9 | 83.7 |

CPU includes user and system time of all clients, relay and instrumentation. RSS is the highest process resident size sampled at tick boundaries, including retained memory from earlier cases and latency arrays. The maximum Node writable queue observed immediately after each write was zero bytes in every case. Kernel buffers were outside this measurement.

## Interpretation

At 100 players, distributing the crowd across four rooms cut peer deliveries from 495,000 to 120,000 and combined bandwidth per player from 18.0 to 4.5 kB/s. The [ordinary room target](../../PRODUCT.md#10-budgets-and-validation) is under 10 kB/s. Even before framing, full same-room forwarding exceeds that reference at 64 and 100 players in Aleph. The four-room cases remained below it for pose bytes alone.

The sockets carry fixed-size records with TCP_NODELAY. These counts exclude TCP/IP headers, acknowledgments, retransmissions, WebSocket framing, batch envelopes and TLS. No distance tiers, drops, travel, disconnects, rendering or external network delays were exercised. Repeat against the Nexus node on separate machines with framed traffic and slow readers before drawing capacity conclusions.
