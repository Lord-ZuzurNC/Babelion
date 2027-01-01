# Genesis v0.1.0-rc.6 validation

Local candidate on 2027-01-01. No release, tag, registry upload, public Pages change or VPS deployment. The owner is gathering first-visit and motion-comfort feedback. See the [candidate notes](../GENESIS.md) and [previous recovery drill](p3.md).

## Release and upgrade paths

- The offline policy test checks matching client, server and Compose versions, tag eligibility, Debian ordering and the newest stable tag. A simulated publish step used stand-ins for GitHub and Docker writes. Both release channels selected the expected flags. The stable ARM64 package in that simulation was a metadata fixture. The real hosted workflow has not run on this branch.
- Debian 13.8 on QEMU/KVM, two vCPUs, 4 GiB, temporary overlay. Verified the published rc.5 amd64 package against its SHA-256 list. Installed rc.5, upgraded to rc.6, then upgraded to a local simulation built as application version 0.1.0 and Debian version 0.1.0-stable.1. The enabled service retained the custom loopback port 8123. Health returned the matching application version and the index and worker were available at all three stages and after reboot into the simulated stable.
- Native amd64 and cross-built arm64 packages reported the intended architectures and dependencies on libc6 and libgcc-s1. For the arm64 rehearsal, the temporary packaging copy selected arm64 explicitly and debhelper used target libraries. QEMU user mode ran the server from the extracted arm64 package and again against the arm64 Docker filesystem. Both served health and the game. A native ARM installation and container boot remain CI checks.
- Built both Docker images locally. The read-only amd64 container served the expected version, Brotli content and gzip content. Validated Compose and checked SHA-256 sums on six local artifacts. The web ZIP made with Python was 197,866 bytes and matched the uncompressed files in the server build. CI uses zip, so archive bytes can differ.

## Client and server checks

- Stryker scored 96.22% across 14 modules (95% threshold). It killed 1,466 mutants, with 11 timeouts, 58 survivors and no uncovered mutants. All 61 touch mutants were killed after strengthening the tests. The 58 survivors also occurred before adding touch coverage, including 46 in controls. They remain test gaps unless proven equivalent.
- 117 client tests and a production build. The touch tests check labels and language changes, primary and secondary presses, capture, cancellation, simultaneous pointers, walking speed, independent keyboard Shift and resets. The Chromium multi-touch test used a 390 × 844 phone viewport. Pressing Run alone did not move the player.
- Chromium 156, Firefox 159 and Playwright WebKit 27.2 each passed five interaction modes and the PWA restart, offline, update and cache checks. WebKit ran in the Playwright 1.65.1 container after host library loading failed. This does not cover Safari. In a separate Chromium run, switching the local server from a rebuilt rc.5 to the real rc.6 assets preserved the older open tab, activated the new version after restart and passed another offline launch.
- Chromium and Firefox passed all 19 touch layouts each. The six languages, Guide, Comfort, portability, orientation, atrium and phone camera checks passed. Local Pages builds used rc.5 as the root and an rc.6 preview under `/beta/`. Both passed the ephemeral-storage test. Physical Pixel and desktop migration results in the [compatibility matrix](../compatibility.md) belong to earlier builds.
- Rust formatting, locked Clippy with warnings denied, two Rust tests, release build and 60 extra loopback checks passed. These exercised long names, byte ranges, HEAD, encodings, method rejection and health. Five traffic tests passed. No npm vulnerabilities were reported at install time.

## Performance

Linux x86-64, Intel Core i7-13700KF, Node 26.7.0, Chromium 156.0.8078.159. Production builds from the beta.5 and rc.5 tags and the candidate working tree. Summing per-file `gzip -9cn` on each client dist gives 179,889 bytes for beta.5, 193,248 for rc.5 and 195,720 for rc.6. The candidate adds 2,472 bytes (1.28%) over rc.5.

### Browser journeys

Headless Chromium with SwiftShader, 960 × 540 viewport, fresh profile and warmed scene. Each run measures 100 return trips after ten warmups and 120 frame intervals during a walk. Values are p50 / p95 / p99 in milliseconds. Heap growth is the difference in used JS heap bytes after forced collections. The first four runs overlapped other validation workloads. The beta.5 entry action predates the approach mechanic, so its original harness was used. One historical run missed the initial entry and was repeated.

| Run | 100 trips, ms | Trip percentiles | Walk percentiles | Heap growth, B |
| --- | ---: | --- | --- | ---: |
| beta.5 A | 5,141 | 48.6 / 52.6 / 135.9 | 16.7 / 16.8 / 83.3 | 258,900 |
| rc.6 A | 5,424 | 51.4 / 55.6 / 143.5 | 16.7 / 33.3 / 66.7 | 107,484 |
| rc.6 B | 11,988 | 87.3 / 247.1 / 318.1 | 16.7 / 50.1 / 133.3 | 120,496 |
| beta.5 B | 6,955 | 67.0 / 83.5 / 91.5 | 16.7 / 33.3 / 50.0 | 283,984 |
| rc.5 isolated | 5,276 | 50.6 / 54.7 / 56.7 | 16.7 / 16.8 / 83.4 | 105,340 |
| rc.6 isolated | 5,372 | 51.2 / 54.8 / 56.0 | 16.7 / 16.7 / 16.8 | 107,340 |

The last two runs were sequential, rc.5 first, after mutation testing finished. A single pair does not establish a speed change.

### Synthetic rendering

Chromium with SwiftShader, batched rendering, 30 warmup and 120 timed frames per case with synchronous pixel readback. Each column gives the maximum across 15 cases (1, 10, 32, 64 or 100 simulated participants together, spread or isolated). Run with `node scripts/perf/render.mjs client batch 360` or substitute 90 or 180. Beta.5 ran during other checks. Candidate rows use the sequential rerun. These are stress tests, not device frame rates.

| Build | Height | Draw calls | p50 ms | p95 ms | p99 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| beta.5 | 90 | 18.0 | 12.0 | 14.1 | 18.2 |
| rc.6 | 90 | 17.0 | 12.3 | 12.9 | 13.9 |
| beta.5 | 180 | 18.0 | 12.0 | 13.0 | 13.6 |
| rc.6 | 180 | 17.0 | 11.9 | 12.9 | 13.1 |
| rc.6 | 360 | 17.0 | 12.1 | 13.5 | 14.0 |

### Hardware endurance

The RTX 4070 Ti run used a separate headless Chromium process with hardware acceleration, verified through ANGLE. Over 304 seconds, 9,000 trips and 46 samples, heap use after forced collection went from 5,594,284 to 5,869,996 bytes. DOM nodes ranged from 1,950 to 1,952. Per-process VRAM samples ranged from 56 to 74 MiB. GPU process resident host memory increased from 290,080 to 329,900 KiB (+38.9 MiB), including a step near 242 seconds. Other work ran concurrently. This short run cannot establish a leak or a plateau. Monitor this trend separately from VRAM.

### Traffic

The local TCP harness ran 15 five-second cases for 1, 10, 32, 64 and 100 participants. All 100-participant cases sent 90,000 upstream bytes. Downstream totals were 8,910,000 bytes together, 2,160,000 spread across four groups and zero when isolated. With everyone together, delivery took 43.5 / 148.8 / 227.9 ms and the relay used 1,485 ms of CPU during the run under load. This is a local synthetic relay, not a production player capacity measurement.

The separate simulator emitted 90 scenarios. For 100 moving participants together over ten seconds in optimized mode, upstream was 260,000 payload bytes or 320,000 framed. Downstream was 5,554,000 payload bytes or 5,594,000 framed. These projections exclude TLS and transport overhead. Genesis does not ship multiplayer.
