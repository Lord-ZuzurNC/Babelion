# Resuming Babelion in Codex

AGENTS.md is the automatic entry point for repository instructions. This handoff captures key decisions so work can continue without the original conversation.

**Foundation (v0.0.1b).** The client scaffold uses strict TypeScript, Vite and Three.js. From `client/` with Node 26 and npm, run `npm ci`, `npm test`, `npm run build` and `npm run dev`. No engine or server yet. See ROADMAP.md for tag and release rules.

**Creator's intent.** Build a world so vast that even visiting 1% of all books is out of reach, yet any work can always be found again. Prioritize a small footprint, extremely low resolution, proximity multiplayer and natural navigation on AZERTY keyboards and mobile devices. Explain technical choices clearly and challenge assumptions with measurements. The Babelion name and four-dot `::` mark are settled.

**Decisions to preserve.** Whole books with direct page access. Phone for long jumps, one shared lobby as the goal, six doors and a Cistercian fountain with an inverted 6. Start with a minimal self-hosted server before federation. No blockchain or network dependency for reading. Future media support must not delay Genesis.

**Main risk.** A 64-bit GEO covers only a small fraction of all books. The proposed model adds depth and allows a partial last room. Verify the implementation before claiming a bijection. The shuffle, performance and lobby capacity still need validation.

**Coordinates (v0.0.2b).** GEO parsing, canonical formatting, random selection and exact pose restoration work at depth zero. Run npm test for regression tests.

**Validation on main.** Run `npm run test:mutation` in `client/` after the ordinary tests. GEO scored 99.28% (134 killed, three timeouts and one survivor). The survivor removes the explicit zero-fill check. With the current grammar, 16 digits plus an internal compression require at least 32 characters, already rejected by the 31-character limit. Keep the explicit guard for clarity. Stryker uses the Node command runner and excludes tsconfig.json from its sandbox. Type checking remains part of the production build.

**Architecture (v0.0.3b).** Reciprocal arches connect consecutive GEO values within one floor. Zero is reserved for the lobby. Chromium passed the adjacent-room round trip and 100 phone cycles. The first floor contains 15 reading rooms because GEO zero is reserved.

**Movement (v0.0.4b).** Keyboard remapping and independent touch controls are available. The camera stays 30 cm clear of shelves and 25 cm clear of the fountain. The Chromium check compared the view before and after recall byte for byte and verified simultaneous walking, running and dragging via emulated touch. A real device check is still needed before stable Genesis. Next, implement the variable counter and validate its digit combinations. See ROADMAP.md for pending checks and README.md for prototype measurements.

**Atmosphere (v0.0.5b).** Aleph ℵ is the single place at `::` with its own island and fountain. The library generator uses `style/v1` and a folded FNV-1a hash of the planet prefix for compatible mood and motif selections. The full room GEO drives local detail. Four palettes and three motifs are a starting set. Combinations can repeat. The visual hash is independent of the future book format. Returning to `::1` after visiting three other planets produced an identical screenshot in Chromium. The production gzip estimate rose from 140.63 to 142.19 kB.

**Atrium (v0.0.6b).** Only Aleph uses the threefold scene scale. The viewpoint and walking speed stay at human scale. The collision radius is 4.5 m and the island edge has a 30 cm margin. All six distant arches respond to clicks. A temporary overhead view used 32 static figures, excluded from the build. The production gzip estimate is 142.34 kB.

**Fountain (v0.0.7b).** Six streams share the basin texture. Gold strokes retract and emerge over 1.6 seconds. Only Aleph redraws at rest during animation, at up to 10 Hz. The phone controls simulated counts and reduced motion. All 10,000 groups have distinct stroke sets. The next step is phone polish. Remove the scoped npm overrides once Stryker permits patched versions of minimatch and qs.

**Aleph follow-up.** Separate upper basalt columns and floating architecture share the fountain clock. The walkable island stays fixed. The production gzip estimate is 143.78 kB.

**Phone (v0.0.8b).** The phone and arms are screen overlays. The lamp adds one local point light to reading rooms. Volume numbers 1–640 identify shelf slots within a room for the hand prototype only. No page content yet. Chromium checked keyboard, simulated touch, landscape, invalid GEO, book handling, lamp and 100 round trips. Production gzip estimate 147.05 kB.

**Circulation (v0.0.9b).** Two reusable graphs cover the origin floor and all other floors. Wings A–D span slots 0–3, 4–7, 8–b and c–f, skipping Aleph. A and C share a shortcut. Each passage stores its local zone with the first valid floor GEO as an anchor. Never count that anchor as a visit. One scene is reconfigured for rooms and passages. Atrium sides 2 and 5 are reserved for Verticality (v0.0.10b). All 93 circulation mutants were killed. Chromium validated walking, clicks, exact passage recall, 100 round trips and simulated phone counters. The gzip estimate is 148.20 kB. Phone back engravings await visible remote avatars in Nexus.

**Verticality (v0.0.10b).** Atrium sides 2 and 5 lead to stairs and lift. Only the floor nibble changes within the building, preserving the special origin anchor. Travel is guided between landings. Render at most three gallery levels above and below the current level with one reusable masonry batch and a separate lift slab. Tested 0–F boundaries, recall after an interrupted ride, reduced motion and touch in Chromium. All 142 circulation mutants were killed. Production gzip estimate 149.93 kB. Next, Travel (v0.0.11b).

**Travel (v0.0.11b).** Stage matrices and colors for up to 2,048 instances in a reusable CPU batch (155,648 bytes of attributes). Publish after generation succeeds. The overlay samples only the low-resolution game canvas after a WebGL draw. Controls and location update independently of the one-second effect. Chromium checks covered leading zeros, rapid input, interrupted effects, retry and reduced motion. In a Chromium software-rendered 960 × 540 run, after 100 warm-up jumps and 500 rapid jumps across four GEO values, forced-GC JS heap rose from 4.99 to 5.21 MB. Backing storage stayed at 954,795 bytes. Recheck with longer runs during Performance. Production gzip estimate 151.32 kB. Next, Navigation (v0.0.12b).

**Navigation (v0.0.12b).** Store 64 recent distinct canonical room GEO strings and named favorites in IndexedDB (babelion-navigation v1). Record only committed arrivals in reading rooms. Each list falls back to memory separately. Tested 70 rapid arrivals, two tabs, reload, denied storage, aborted writes and clipboard fallback. Native sharing was stubbed. All 35 places mutants were killed. Vite gzip estimate 153.27 kB. In Chromium software rendering, 100 warm round trips on a 390 × 844 touch viewport took 3.34 s (p50 33.3 ms, p95 35.7 ms, p99 36.8 ms). Forced-GC heap rose from 5.23 to 5.43 MB. Next, Performance (v0.0.13b).

## Provenance

Initial DESIGN, token, AGENTS and SKILL templates came from [design.dev](https://design.dev/ai/). Global styles, specifications and TOML profiles were adapted manually for [Codex](https://developers.openai.com/codex/subagents/). The original French DESIGN.md passed all 17 design.dev rules. That result applies to the original design file only.

**Performance (v0.0.13b).** [Baseline and commands](docs/perf/README.md). Shared passage maps save 320 KiB of generated RGBA data. Active-prefix updates saved 8.1% of WebGL sub-upload bytes on the measured room pair. Vite gzip estimate 153.34 kB. Repeat the 15-case matrix on every performance branch. The instanced crowd, TCP relay and simulated WebSocket batches are test fixtures. Physical devices, production multiplayer and long-run memory remain open. Next, Genesis v0.1.0 packaging and hardware acceptance.

**Genesis (v0.1.0-beta.1).** Use full [SemVer channels](ROADMAP.md#branches-and-releases) going forward. Independent Cargo projects in client/src-tauri and server. See [installation and HTTP test](docs/GENESIS.md). The Tauri window embeds the web client. Only the explicit probe reads a server version. Rust/Axum serves the web build and health JSON. No server tray, Windows server, 32-bit target or beta latest tag. Keep SHA-256 Git support in Actions. The Genesis workflow currently targets 0.1.0 betas only.

Production HTML, CSS and JS total 154.07 kB gzip estimate. Chromium 100 warm desktop trips took 4.49 s (p50/95/99 41.8/45.1/49.9 ms), forced-GC heap 4.73 → 4.99 MB. The touch run took 3.33 s. Linux Tauri/WebKitGTK reached local Axum under Xvfb. Next, test real VPS HTTPS, Windows and physical devices. Verify Debian version ordering before stable.

**Post-publication check.** The published Windows x64 setup passed installation, rendering Aleph and room 1 via Enter, and removal on a hosted Windows runner. Run Windows installer check manually with a trusted release tag. The two scene checks depend on the blue lobby and warm first room. Review the PNG artifacts when art changes. The public Compose file served the client and health endpoint on AMD64. Published SHA256SUMS matched all eight downloads.

**Identity and languages (unreleased).** Keep the 01A arch and experimental Alvéoles wordmark separate from the localized motto. English is the initial language. Store the choice under `babelion.language`. Maintain matching JSON keys and named placeholders in `client/src/locales` for en, fr, de, es, it and pt. Keep GEO, player input and generation seeds independent of language.

Run `node scripts/perf/languages.mjs` from the root after building the client with Playwright available and Chromium installed. It exercises five viewport sizes, both launch paths and the phone. The client passed 48 tests. Production gzip estimate is 164.33 kB. A Chromium run of 100 warm trips took 4.83 s with 44.6/49.8/147.5 ms at p50/95/99. Recheck the tail on hardware. Check both desktop WebViews and adapt the Windows smoke test for first launch before the next release.
