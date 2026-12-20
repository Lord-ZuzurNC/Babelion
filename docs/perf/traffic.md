# Genesis v0.0.13b · Presence traffic simulation

Run from the repository root with Node 26. The [simulation](../../scripts/perf/traffic.mjs) has no dependencies or socket access.

```sh
node scripts/perf/traffic.test.mjs
node scripts/perf/traffic.mjs > /tmp/babelion-traffic.ndjson
```

The run on Linux x86-64, Intel Core i7-13700KF, Node 26.7.0 produced 90 deterministic rows. Each covers 10 simulated seconds at 10 ticks/s. Browser, resolution and cache state do not apply. This measures buffers generated for a candidate model of [PRODUCT sections 6 and 10](../../PRODUCT.md). It sets no protocol or server capacity guarantee.

## What changes the cost

One session per walker. The avatars move together at 3 m/s around an 8 m ring, keeping distance ranks constant. Session order breaks ties. The ring is a ranking fixture, without collision or room geometry checks. Aleph has one shared zone. Spread assigns players round robin to four separate rooms, so ten players split 3/3/2/2. Isolated gives each player a separate room.

1. **Broadcast** sends each pose to everyone except its sender, one frame each. This deliberately wasteful reference would expose positions across zones.
2. **Room** restricts delivery to the same zone. It assumes disconnected rooms. Adding subscriptions through visible portals would increase traffic.
3. **Batch** combines the room's updates into one frame per recipient per tick, skipping empty frames.
4. **Optimized** keeps the closest 16 at 10 Hz, the next 16 at 5 Hz and up to 64 more at 1 Hz. Once a second it includes only a count for anyone farther away. Every sender compares quantized pose, animation and flags with the last submission, excluding sequence. Each tier forwards the latest change since its previous delivery.
5. **Stagger** offsets each rank by its index modulo its period. In the 100-player moving Aleph fixture, the largest downstream frame falls from 1,742 to 570 bytes with the same aggregate traffic. This models steady state. A new subscription needs an initial snapshot or a wait of up to nine ticks.
6. **Stop** uses the optimized policy with everyone stopping after 5 s. One final change reaches every applicable tier. Distant counts continue at 1 Hz. Other modes have the same size whether moving or stationary.

Each movement record is 18 big-endian bytes per PRODUCT, with signed centimetres and hundredths of a degree for this fixture. Each frame adds a provisional 8-byte envelope (two unsigned 32-bit integers for zone handle and generation). An optional trailing unsigned 16-bit count is distinguishable by length. WebSocket binary headers add 2 B for up to 125 payload bytes or 4 B for the larger batches here. Client masking adds 4 B with a fixed key for offline reproducibility. A real WebSocket client must choose fresh unpredictable keys.

## Combined upload and download per client

Maximum across clients of the mean framed bytes/s for the run, including the envelope and masking. The JSON also reports nearest-rank p50, p95 and p99 over the individual client means. All three equal the maximum in these fixtures, including the uneven ten-player spread, where six players are in the larger rooms.

| Players | Layout | Broadcast | Room | Batch | Optimized | Stop |
|---:|---|---:|---:|---:|---:|---:|
| 1 | All layouts | 320 | 320 | 320 | 320 | 163.2 |
| 10 | Aleph | 2840 | 2840 | 2060 | 2060 | 1050.6 |
| 10 | Spread | 2840 | 880 | 780 | 780 | 397.8 |
| 10 | Isolated | 2840 | 320 | 320 | 320 | 163.2 |
| 32 | Aleph | 9000 | 9000 | 6020 | 4670 | 2395.2 |
| 32 | Spread | 9000 | 2280 | 1700 | 1700 | 867 |
| 32 | Isolated | 9000 | 320 | 320 | 320 | 163.2 |
| 64 | Aleph | 17960 | 17960 | 11780 | 5318 | 2776.8 |
| 64 | Spread | 17960 | 4520 | 3140 | 3140 | 1601.4 |
| 64 | Isolated | 17960 | 320 | 320 | 320 | 163.2 |
| 100 | Aleph | 28040 | 28040 | 18260 | 5914 | 3139.2 |
| 100 | Spread | 28040 | 7040 | 4760 | 4040 | 2067.6 |
| 100 | Isolated | 28040 | 320 | 320 | 320 | 163.2 |

The ordinary-room target is below 10,000 B/s per client. In the largest spread case, optimized movement takes 4,040 B/s. In Aleph at 100 players, batching alone still costs 18,260 B/s. Lowering distant update rates saves another 12,346 B/s per client.

## Server accounting

JSON fields `ingress` and `egress` contain exact counts and byte totals over 10 s. Divide by 10 for rates. `ingressBps` and `egressBps` already give framed bytes/s. Each continuously moving client uploads 10 packets in 10 frames every second, or 180 B of poses, 260 B of payload and 320 B framed. The stop case sends 51 packets per client over 10 s.

The table reports aggregate rates per second for 100 players. Payload includes pose bytes, envelopes and distant counts. Downstream figures count each delivered copy.

| Direction and case | Poses/s | Frames/s | Pose B/s | Payload B/s | Framed B/s |
|---|---:|---:|---:|---:|---:|
| In, moving | 1000 | 1000 | 18000 | 26000 | 32000 |
| In, stop | 510 | 510 | 9180 | 13260 | 16320 |
| Out, broadcast | 99000 | 99000 | 1782000 | 2574000 | 2772000 |
| Out, Aleph batch | 99000 | 1000 | 1782000 | 1790000 | 1794000 |
| Out, Aleph optimized | 30400 | 1000 | 547200 | 555400 | 559400 |
| Out, Aleph stop | 16160 | 550 | 290880 | 295480 | 297600 |
| Out, spread room | 24000 | 24000 | 432000 | 624000 | 672000 |
| Out, spread batch | 24000 | 1000 | 432000 | 440000 | 444000 |
| Out, spread optimized | 20000 | 1000 | 360000 | 368000 | 372000 |
| Out, spread stop | 10240 | 510 | 184320 | 188400 | 190440 |
| Out, isolated after filtering | 0 | 0 | 0 | 0 | 0 |

## Fidelity and limits

Rounding introduces at most 5 mm per position axis and 0.005° per angle. Holding the previous sample without interpolation at 3 m/s adds up to 0.3, 0.6 or 3 m of travel between updates at 10, 5 or 1 Hz before transport delay. The last three peers in the 100-player lobby have no individual position. A late batch delays several poses together. Synchronized tiers also produce bursts of up to 1,742 framed bytes per recipient (96 poses plus count, envelope and header).

There is no simulated packet loss. WebSocket delivery over TCP can stall behind a retransmission. An interrupted connection needs a fresh snapshot because unchanged poses stay silent. A future relay must keep reliable arrivals separate from replaceable motion, invalidate old zone generations and bound queues. Validate reconnections, stale snapshots, selection cost, crossings, latency and backpressure during Nexus. Handshakes, heartbeats, TLS, TCP/IP, retransmissions, social events and actual wire bytes are outside these numbers.
