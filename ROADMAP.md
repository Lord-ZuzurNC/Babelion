# Babelion roadmap

## Genesis progress

**Candidate v0.1.0-rc.6 (local, unpublished).** [Validation and measurements](docs/perf/rc6.md) cover the touch Run toggle, fresh builds, offline upgrades, local Pages previews, Linux packages and Docker. The [candidate notes](docs/GENESIS.md) include a cumulative changelog and a Codex preview. Human playtests remain with the project owner. Before stable, record an unaided first visit and feedback on movement, turns and stationary views. Do not treat scripted tests as comfort ratings.

**Genesis validation after rc.5.** The [current test scope](docs/compatibility.md) supersedes older device requirements. The [P3 checks](docs/perf/p3.md) passed for remote HTTPS, offline startup on a Pixel 8 Pro and selected file restores from both the NAS and Hetzner. The first scheduled 03:00 Paris off-site sync passed. The [isolated Debian 13 rebuild](docs/perf/p3.md#isolated-debian-13-rebuild) passed from the full Hetzner snapshot. Public cutover and recovery without the NAS remain untested. A repeat on rc.6 is optional. Tablet touch and 21:9 framing use simulation. Apple platforms are out of scope. Remaining field checks include an unaided first visit and player feedback on motion comfort.

The [HTTP follow-up](docs/perf/p3.md#local-http-follow-up) removed the 40 ms delay on reused local connections and fixed HTTP 500 responses for oversized static paths. The P3 measurements from `49161d4` predate these changes. They were deployed later from `151c273`, and the deployed server binary and web files were verified on 2027-01-01.

The [systemd upgrade](docs/perf/systemd.md) and [rc.4 desktop export to PWA](docs/perf/migration.md) passed on Linux amd64. [Display simulations](docs/perf/displays.md) passed in Chromium and Firefox. The [memory comparison](docs/perf/endurance.md) found stable JavaScript use after collection over two ten-minute sessions. The hardened server unit reduced the systemd exposure score from 8.1 to 1.2 in the same VM. A [hardware run](docs/perf/rtx.md) showed stable VRAM over 27,000 trips. Resident host RAM rose on both rendering paths and fell partially during the SwiftShader idle checks.

**Candidate v0.1.0-rc.5.** rc.4 plus the pixel PWA below: desktop starts at 360p and touch devices at Auto, a saved choice always wins, Tauri packaging is retired and the Linux server serves precompressed Brotli and gzip assets. Existing desktop exports remain importable and the archived rc.4 desktop builds stay linked for save export. 107 client tests, the production build, the documentation check and locked server checks pass. Packaging runs in Genesis CI.

**Pixel PWA after rc.4.** On first use, desktop defaults to 360p and devices with a coarse primary pointer retain Auto. A saved choice, including Auto, always wins. Manual 90p, 135p, 180p, 240p, 270p, 360p and 540p coexist with unchanged Auto tiers. Curved scenery and H2 are unchanged. The resolution changes alone added 40 gzip bytes summed per file. On Chromium 156 and RTX 4070 Ti, 120 warm rotating frames per scene at 1280 × 720 gave identical median and p99 intervals (16.7 and 16.8 ms) at 180p and 360p. GPU timer p95 rose from 0.23 to 0.62 ms in Aleph and 0.49 to 1.02 ms in Origin. At 960 × 540 after ten warmups, 100 recall trips took 3317.9 and 3318.7 ms, with 33.3 ms median in both cases. Sampled JS allocations were 5.16 and 4.89 MB respectively, subject to sampling noise. Physical mobile costs remain unknown.

107 tests passed. Stryker scored 96.05% on configured files with 51/51 view mutations detected, 58 survivors and 11 timeouts overall. Chromium verified resolution persistence, cross-origin save import, and offline updates. No hosted CI or release for this branch.

**Candidate v0.1.0-rc.4.** rc.3 plus the Aleph interactions and Guide H2 below, and a service worker fix for the intermittent WebKit stale-cache failure. A restart could cut activation short and leave the previous shell cache. Every navigation now repeats the idempotent pruning, except while a newer worker is installing or waiting, so offline play and other scopes' caches are kept. scripts/perf/pwa.mjs failed on the old worker with a restored stale cache, then passed five consecutive runs in WebKit 27.2 and one each in Chromium and Firefox with the fix. 107 client tests, the production build, the documentation check and locked server checks pass. Desktop packaging runs in Genesis CI.

**Guide H2 — ivory voxel Guide.** The seated Guide becomes an ivory voxel figure with shorter legs, drawn in one instanced call. It writes in its book until the visitor comes within 2.5 m of the seat and offers the book when spoken to. With motion off or reduced, its poses snap. 107 client tests pass, including 8 new ones. The configured mutation suite remains at 96.07% (1,407 killed, 11 timeouts, 58 survivors). It covers reach (65/65), but excludes the rendering and dialog modules. The build, five traffic cases, Rust and Linux Tauri checks and scripted game flows passed. Chromium, Firefox and WebKit compatibility and PWA checks passed on reruns. An intermittent WebKit stale-cache failure at line 235 of scripts/perf/pwa.mjs also occurs on the 06 prototype. H2 then passed it twice. Portrait and landscape passed on emulated Pixel, Galaxy S24, Galaxy Fold (both screens) and iPhone. On a temporary Windows 11 VM, Edge 152 passed the web approach and dialog at 320 × 180. Physical phones and the installer remain untested.

From the 06 prototype to H2, production dist grew from 191,939 to 193,550 bytes (sum of per-file gzip -9). On an RTX 4070 Ti with Chromium 156 at 960 × 540 rendering 180p, the median walking frame interval over 120 frames was 16.7 ms for both. After 10 warmups, 100 Aleph/recall trips had a median of 33.3 ms for both. The 95th percentile was 33.6 vs 33.5 ms in isolation and 35.1 vs 42.6 ms during mutation testing. CDP allocation sampling, median of three runs, estimated 4.52 vs 4.70 MB per 100 trips.

**After rc.3 — Aleph interactions.** Distant world targets now start a walk without activating on arrival. The Guide reads an open book beside a three-dimensional Ø. Tests cover the six portal edges, room thresholds, clamping and unreachable stops. All 99 client tests passed. Stryker detected 65/65 reach mutations and scored 96.07% overall (1,407 killed, 11 timeouts, 58 survivors). Of the survivors, 46 are in existing controls, especially atrium collision and blocked walks. The rest are in bindings, GEO, numerals, scramble and tour. No timeouts occurred in reach or controls.

Chromium 156 with SwiftShader passed guide, atrium, phone camera, orientation, comfort, journey, languages, portability and three emulated mobile layouts. Touch approach, stair shortcuts and lift Enter also passed locally. Physical touch, hardware GPU and Windows installer checks remain open.

Compared with rc.3 on an i7-13700KF at 960 × 540, production HTML, CSS and JS excluding the service worker grew from 187,090 to 187,843 bytes (gzip -9 per file). Both builds entered Origin by phone for comparison, then ran 10 warmups and 100 Aleph/recall trips. Total time was 5.06 vs 4.89 s, p50/95/99 46.5/74.5/96.8 vs 46.4/49.2/49.9 ms. Walking frame intervals over 120 frames were 16.7/16.8/83.3 vs 16.7/16.8/66.7 ms. After forced GC, heap grew by 173 vs 179 kB. Separate CDP allocation sampling at 4096-byte intervals estimated 4.70 vs 4.68 MB over 100 trips including collected objects. Single software-rendered runs cannot establish a speedup.

**Atrium readability follow-up.** Both inward-facing plans use screen-space detail over the pixel world. Chromium with SwiftShader at 180p passed front, reverse, rear occlusion, angled view and click checks. The production build and 80 tests passed. Main JS and CSS grew by 579 bytes combined with gzip -n. Stryker scored 95.45% on its configured modules, which exclude the atlas. Check real mobile GPUs before release.

**Candidate v0.1.0-rc.2 (PR #17).** Four PC fixes after rc.1. Dragging outside an open phone turns the camera, with a five-pixel threshold and tested handling of extra pointers, lost capture and the phone box edges. Clicking the held book puts it back instead of taking the shelf book behind it. Higher-resolution atrium plans hide signs behind walls. The guide sends visitors home through the phone's Aleph (`::`) entry, choosing Home first when Favorites is open. 88 client tests pass and Stryker scores 95.59%. No new performance pass was run: the [rc.1 measurements](docs/perf/rc1.md) remain historical. Real hardware, Safari and human playtests are still open.

**Candidate v0.1.0-rc.3.** The two atrium plans become floating hexagonal basalt slabs drawn as vector art with fixed SVG labels: a planet and floor header, large room digits and one amber Atrium marker. Regular floors show 16 rooms and the origin floor 15, because `::` is Aleph. The Aleph floor keeps fixed nearest filtering without mipmaps, with wider, lower-contrast joints, rings and marks to reduce flicker. 91 client tests pass and Stryker scores 95.82%. The [rc.1 measurements](docs/perf/rc1.md) remain the latest full performance pass. Real hardware, Safari and human playtests are still open.

[v0.1.0-rc.3](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.3) is the third Genesis candidate prerelease ([release notes](docs/GENESIS.md)). [v0.1.0-rc.1](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.1) and [v0.1.0-rc.2](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.2) were the first and second candidates. They and [v0.1.0-beta.5](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-beta.5) stay published. Betas 6 to 9 were never released. The rc.2 and rc.3 builds are served as [previews](#github-pages-previews).

| Step | Version | Status | Evidence and remaining work |
|---|---|---|---|
| Foundation | [v0.0.1b](https://github.com/Lord-ZuzurNC/Babelion/tree/v0.0.1b) | Merged, tagged | Clean npm install, strict type check, production build and documentation checks passed. |
| Coordinates | v0.0.2b | Merged, tagged | GEO parsing, canonical form, random selection and pose restoration. Main adds regression and mutation tests after the tag. |
| Architecture | v0.0.3b | Merged, tagged | Reciprocal room passages, floor boundaries, a simulated fountain and four walls of shelves. Tested in Chromium and with seven GEO tests. |
| Movement | v0.0.4b | Merged, tagged | Remapping, storage, collision handling, drag, ground clicks and simultaneous touch inputs tested. A physical phone check remains part of Genesis validation (v0.1.0-rc.1). |
| Atmosphere | v0.0.5b | Merged, tagged | Aleph ℵ, floating arches, planetary palettes and motifs, deterministic room details. Checked all six arches and identical rendering after revisiting a room. |
| Atrium | v0.0.6b | Merged, tagged | Enlarged Aleph, raised gold numeral, suspended arches and 32 simulated standing positions. Online capacity tests belong to Nexus v0.3.0. |
| Fountain | v0.0.7b | Merged, tagged | Animated streams and raised Cistercian strokes on six faces. Verified all digits, 9,999, 10,000, stacked groups and disconnection in Chromium. |
| Phone | v0.0.8b | Merged, tagged | Amber phone, retractable keypad, oil lamp and hand occupancy. Book selection only. Page reading belongs to Codex v0.2.0. |
| Circulation | v0.0.9b | Merged, tagged | Four wings with corridors, junctions, vestibules and a central atrium. Walkable thresholds, reciprocal exits and passage recall. |
| Verticality | v0.0.10b | Merged, tagged | Suspended stairs, engraved lift and sixteen stops. Tested floor boundaries, touch controls and interrupted rides. |
| Travel | v0.0.11b | Merged, tagged | GEO fold, 16-cell Chance reveal, staged room generation, retry and reduced motion. |
| Navigation | v0.0.12b | Merged, tagged | Full GEO copy and native sharing, named local favorites, 64 recent rooms. Reload, concurrent tabs and storage failures tested. |
| Performance | v0.0.13b | Merged, tagged | [Rendering, images, local relay and framed simulation](docs/perf/README.md). Physical GPU, mobile hardware and production networking remain open. |
| Genesis beta | v0.1.0-beta.1 | Prerelease | [Desktop, Linux server and Docker](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-beta.1). Test WebView compatibility and remote HTTPS before stable v0.1.0. |
| Identity and languages | v0.1.0-beta.2 | Prerelease | 01A arch and 02A lettering, transparent language transitions, six languages, keyboard navigation and a WebKit scene refresh fix. The AppImage defaults to sharp pixel rendering and respects WebKit overrides. |
| First visit | v0.1.0-beta.3 | Prerelease | Optional fountain guide, offline phone tasks, route hints, GEO and favorites. [Packages](docs/GENESIS.md) |
| Comfort | v0.1.0-beta.4 | Prerelease | Automatic ultrawide framing, motion, look controls, reticles and adaptive resolution. [Packages](docs/GENESIS.md) |
| Orientation | v0.1.0-beta.5 | Prerelease | Four corridors and four equal junctions, paired rooms, local plan, exit, automatic rendering and fixes. [Packages](docs/GENESIS.md) |
| Universality | v0.1.0-beta.6 | Archived, not released | Installable PWA, offline app shell, non-interrupting updates and a static ZIP archive. [Contracts](#universality--v010-beta6) |
| Portability | v0.1.0-beta.7 | Archived, not released | Save export and import, migration from the Tauri desktop, persistent storage. Other hardware still to test. [Contracts](#portability--v010-beta7) |
| Compatibility | v0.1.0-beta.8 | Archived, not released | Browser, mobile and touch QA. [Automated results](docs/compatibility.md) on Chromium, Firefox and Playwright WebKit. Safari and physical devices still open. [Contracts](#compatibility--v010-beta8) |
| Performance | v0.1.0-beta.9 | Archived, not released | Optimize and measure the PWA before the candidate. Measurements in [docs/perf/beta9.md](docs/perf/beta9.md). Real hardware and Safari still open. [Contracts](#performance--v010-beta9) |
| Candidate | v0.1.0-rc.1 | Prerelease | PWA ZIP as the official client, desktop alternatives, Linux server packages and Compose. [Release notes](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.1) · [Measurements](docs/perf/rc1.md). Real hardware, Safari and human playtests still open. [Contracts](#candidate--v010-rc1) |
| Candidate | v0.1.0-rc.2 | Prerelease | rc.1 plus four PC fixes: camera drag with the phone open, held-book return, atrium plan occlusion and the guide's way home. 88 tests, 95.59% mutation score. [Prerelease and release notes](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.2). Real hardware, Safari and human playtests still open. |
| Candidate | v0.1.0-rc.3 | Prerelease | rc.2 plus floating hexagonal atrium plans with fixed vector labels and an Aleph floor with less flicker and no mipmaps. 91 tests, 95.82% mutation score. [Prerelease](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.3) · [Release notes](docs/GENESIS.md). Real hardware, Safari and human playtests still open. |
| Candidate | v0.1.0-rc.4 | Prerelease | Atrium plans and approach interactions. Final desktop packages for save export. |
| Candidate | v0.1.0-rc.5 | Prerelease | PWA-only client, default 360p desktop and Auto touch. |
| Candidate | v0.1.0-rc.6 | In preparation | Touch Run toggle, tablet layout, hardened service and HTTP fixes. |
| Genesis | v0.1.0 | Planned | Stable PWA, static archive, Linux server packages and Docker Compose distribution. |

Navigation passes 44 ordinary tests. Stryker scored 97.85% across GEO, circulation, controls, Aleph dimensions, bindings, style seeds, hand occupancy, places and numerals (763 killed, nine timeouts and 17 survivors). The five surviving numeral mutations divide by a mirror sign instead of multiplying by it. Both operations are identical for ±1.

After Fountain, each extra group floats on a separate basalt column. Chromium checks covered all six moving portals and stationary controls with reduced motion.

Keep lightweight regression checks on every step. Reserve a full performance pass for the last step before each minor or major release. On every performance branch, compare 1, 10, 32, 64 and 100 sessions together in Aleph, spread over four rooms and isolated. Repeat the same journeys before and after changes, with independent rendering and network reviews. Keep measured, simulated and projected costs separate. Extend the [baseline](docs/perf/README.md) with larger populations and real transports as they become available.

### Comfort · v0.1.0-beta.4

A beta 3 tester reported smooth gameplay but discomfort during movement, fast turns and prolonged stationary views of the fountain or background on a 21:9 display. Check these separately before stable Genesis v0.1.0. Compare 16:9 and ultrawide framing at the same turn speed, then compare sensitivity settings. For idle views, compare animated Aleph with a fixed session count and animation disabled. Verify that any comfort setting keeps guide cues and click targets aligned. Confirm comfort with player feedback independently of frame timing.

- Adapt field of view to the viewport and allow manual adjustment.
- Offer normal, gentle (default) and disabled ambient animation.
- After language selection, preview no marker, a dot, the four dots of `::` and a cross. Offer ten colors and an optional contrasting edge. Keep these settings editable.
- Adjust horizontal and vertical sensitivity independently. The optional rotation limit starts disabled and discards excess input without inertia.
- Default to automatic 180p, with 135p or 90p for short windows. All three are also selectable. Keep display scaling separate from world generation and network traffic.

### Orientation · v0.1.0-beta.5

- Lead four corridors from the atrium to four equal junctions. Each has five accesses (hall and four rooms) and one wall. Only exception: on the origin floor, junction A has four accesses (hall and rooms 1, 2 and 3) because `::` is Aleph. Every other junction on every floor serves four rooms. `client/test/circulation.test.ts` asserts this.
- Pair rooms 0–1, 2–3 and so on without losing shelves. `::1` has no `::0` partner. Wings A and C are not linked.
- Add a local phone plan, a tablet plan that unfolds from the phone at any screen size, two facing panels at the atrium center, a prepared offline group palette and a guide step that asks the visitor to consult the map.
- Exit with the phone Ø button, the fountain medallion or `Ø::` on a physical keyboard. Confirm first. The three routes are unchanged. Exit A is validated: the real phone floats, the fingerless arms come apart into letters (turquoise on Aleph, amber in the library), the screen shows Ø and then goes black. The world stays intact. With animations off, cut straight to the end. The web client shows an end screen.
- Draw the Aleph floor with discrete levels of detail (nearest mipmaps) and, in Auto resolution only, upscale the game image by whole-number factors. rc.3 replaced the mipmaps with fixed nearest filtering and lower-contrast engraving.
- Fix Ranger, held movement and moss.
- Treat `scripts/perf/shimmer.mjs` as an experimental comparison outside production.
- Check the layout, pairs, exit paths and the three fixes on touch and keyboard. `scripts/perf/orientation.mjs` covers cancelling, the immediate cut with animations off and the full exit sequence in normal motion.

### Client transition · beta 6 to stable

The PWA became the sole official client in rc.5. Earlier validation plans below are historical. The current Genesis progress section defines the device scope.

- v0.1.0-beta.5 stays published and every existing release, download link and tag keeps working.
- Desktop sources and packaging were retired. Published downloads remain available for migration through rc.4.
- The Linux server packages and Docker images are kept. The game server stays independent of the client: the PWA plays solo with no server, and a server can serve the client without being required by it.

Each step below lists contracts that a check can pass or fail. An unchecked contract is not a feature.

### GitHub Pages previews

- The root `https://lord-zuzurnc.github.io/Babelion/` serves the rc.4 preview (Candidate). `/beta/` serves the rc.5 preview. After rc.6 publication, the prepared Pages build moves rc.5 to the root and rc.6 to `/beta/`.
- Both are ephemeral: reloading or closing the tab erases game data, and neither can be installed. Save export, import and persistent storage are therefore disabled on both.
- Neither preview is a release. No tag, package or download exists for betas 6 to 9. The rc.1 to rc.5 downloads come from their GitHub prereleases.

### Universality · v0.1.0-beta.6

Archived. Not released.

- **Build.** `npm run build` in `client/` writes the complete client to `client/dist`, including the web manifest and the service worker.
- **Secure context.** The service worker registers only over HTTPS or on `localhost`. On plain HTTP elsewhere the game still loads and plays online, with no installation and no offline cache.
- **Installation.** A browser that supports installation offers Babelion from its own menu or prompt. The installed app opens in its own window on the same origin and the same data.
- **Offline app shell.** After one successful load that completes the cache, reloading with the network off opens the game and reaches a room. Nothing is promised before that first load.
- **Per-origin limits.** Cache, settings, favorites and history belong to one origin (scheme, host and port). Another address starts empty. The browser can evict the data unless storage is persistent, which belongs to beta 7.
- **Update without interruption.** A new version downloads in the background. The running session keeps its version, position and settings. The new version takes over at the next launch or after the visitor accepts.
- **Static ZIP archive.** The release attaches `client/dist` as a ZIP. Unpacked behind any static HTTPS host, or served on `localhost`, it meets the contracts above with no Babelion server.
- **Servers.** The Linux packages and Docker image still serve the client and health JSON. The HTTP test from the phone still works. Solo play never depends on it.
- **Mobile adjustment.** The phone overlay is compact on touch screens. A touch drag looks the way the finger moves by default (right looks right, down looks down) and Comfort offers two independent options, off by default, to invert the touch X and Y axes. Mouse and pen look are unchanged.
- **Check.** `node scripts/perf/pwa.mjs` covers registration, the offline reload and the update path against a production build.

Local results, not published. Measured on one machine, not guaranteed.

- 65 client tests pass. The language check covers six languages at five sizes.
- Chromium with SwiftShader and a persistent profile on `localhost`: with the Rust server stopped, a new browser process opened Aleph offline and reached `::1`. The CDP installability check returned no error. `/health` is not cached.
- Installation passed in isolation on Chromium for Linux under Xvfb, with a temporary profile and temporary XDG directories: the phone's **Install Babelion** button, confirmation in the native dialog, shortcuts created, standalone window, standalone relaunch with the server stopped, uninstallation and shortcuts removed.
- Pending update passed: with a tab open, the update stayed waiting and the tab reached `::1`. The new content appeared at the next start.
- Still open: other operating systems, other browsers and physical devices.
- Size, `gzip -9cn` per file over `dist`, HTTP excluded: 179,889 B before, 183,882 B after.
- Journey, 100 trips at 960 × 540, before → after: median 46.7 → 46.7 ms, p95 52.7 → 52.9 ms, p99 170.9 → 158.8 ms, total 4,992 → 5,030 ms, JS heap delta +273,032 vs +274,244 B, frame p50 16.7 ms.

### Portability · v0.1.0-beta.7

Archived, no longer served on Pages. Not released. Local results:

- 79 tests pass.
- Real migration passed: Tauri on Linux (WebKitGTK, temporary profile) to Chromium. French, the Tauri test favorite and the place `::1` arrived intact.
- Export and import passed between 2 distinct Chromium origins.
- Cancelling an import changes nothing. Invalid, oversized and future-version files are refused.
- Persistent storage permission: granted and refused, both simulated.
- Limits: the JSON file is at most 4 MiB, history keeps 64 recent places, favorites have no arbitrary limit.
- After an import, the last location is resumed once, at a safe spot. Later launches start at Aleph.
- Still open: other hardware.

- **Export and import.** In a regular PWA, the **Save** section of Comfort exports language, settings, favorites, history and last location to one versioned JSON file and imports it on another origin or device. Import replaces the existing data, only after confirmation. A malformed or newer file is refused and existing data stays untouched.
- **Tauri migration.** A desktop build compatible with beta 7 exports the save to the Downloads folder. Imported into the PWA, it gives the same favorites, settings and last location. The published beta 5 has no export. As a precaution, the visitor keeps the desktop app and its profile until the import is confirmed.
- **Persistent storage.** The app requests persistent storage only on the visitor's request and shows whether the browser granted it, which depends on the browser. A refusal changes nothing else.
- **Demos.** On the Pages previews the Save section is disabled. See [GitHub Pages previews](#github-pages-previews).

### Compatibility · v0.1.0-beta.8

Archived. Not released. The automated results on Chromium, Firefox and Playwright WebKit are in [docs/compatibility.md](docs/compatibility.md). For Genesis, Safari and physical tablets are superseded by the [current QA scope](#genesis-progress). The Pixel 8 Pro trial is recorded there.

- Run the mouse-only, keyboard and touch journeys on current Chromium, Firefox and Safari, desktop and mobile, and on physical phones and tablets.
- Record per browser whether installation, offline reload, update and persistent storage work. Publish the table, including failures.
- A browser without service workers or installation still plays online.

### Performance · v0.1.0-beta.9

Archived, formerly the frozen preview at the Pages root. Not released. An intermediate step before rc.1, to optimize and measure early. It replaces none of the final validations of the candidate. Measurements are in [docs/perf/beta9.md](docs/perf/beta9.md).

- Measure before and after every optimization, on the same journeys and the same machine. Keep measured, simulated and projected costs separate.
- Keep an optimization only if every contract from beta 6 to beta 8 still passes.
- Record the machine, browser and renderer with each figure. A software-rendered run is not a hardware result.
- See the current compatibility matrix for later hardware runs and scope changes.

### Candidate · v0.1.0-rc.1

Linux validation on the candidate passed 80 client tests and five traffic tests. Chromium 155, Firefox 159 and Playwright WebKit 27.2 each passed five input journeys and the offline restart, update and cache checks. Chromium also launched offline after explicitly selecting standalone mode in a temporary profile. Save round trips between web origins passed. The packaged rc.4 desktop export and PWA import passed on Linux.

- Run the full performance pass described above against the PWA and compare it with beta 5. The beta 9 measurements do not stand in for it.
- Repeat every contract from beta 6 to beta 9 on the candidate build.
- Publish stable v0.1.0 only after these pass. Desktop packaging was subsequently retired in rc.5.
- Record the candidate measurements in [docs/perf/rc1.md](docs/perf/rc1.md) with machine, browser and renderer. The current hardware scope and pending human playtests are listed above.
- [Release notes](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.1). The prerelease shipped the PWA ZIP, Tauri desktop installers as alternatives, Linux server DEBs for amd64 and arm64, Compose, Docker archives and `SHA256SUMS`. Beta 5 stays published.
- [rc.2](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.2) carries the four PR #17 fixes listed in [Genesis progress](#genesis-progress) with the same assets. [rc.3](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-rc.3) adds the atrium plan and Aleph floor changes listed there, also with the same assets. Every point above still applies to both.

### Codex reader · v0.2.0

Documentation only for now. Page numbering and the mathematics in [CORE](docs/CORE.md) do not change. Present the book as spreads:

- **Outer cover.** Covers 1 and 4 are each plain, with no pattern or text.
- **Inside front cover.** The book title.
- **Page 1.** Alone, with Next or Choose.
- **Pages 2–3, then 3–4, up to 408–409.** Sliding double pages with Previous, Next and Choose.
- **Page 410.** Alone, with Previous or Choose.
- **Inside back cover.** The immutable pseudonym of the book's first reader, the discoverer. Network authority arrives later with Nexus v0.3.0.

### Reader Card · Nexus v0.3.0

Documentation only, no implementation. Requirements are in [PRODUCT](PRODUCT.md#7-identity-messages-and-traces). Acceptance:

- The guide offers the card only after the completed tutorial, the phone later. Declining keeps local anonymous play intact.
- Opt-in sync to a chosen home node is end-to-end encrypted on the client. The node stores no keys and offers no reset. Local device settings never sync. Offline edits on two devices converge without silent loss.
- A second online session takes over only by explicit transfer. Device linking uses a confirmed ephemeral QR; revoking a device ends its access.
- Offline recovery is separate from linking. Front PNG: encrypted identity QR. Back PNG, dated with the export node and a privacy warning: independent ordered QR fragments of an encrypted, authenticated snapshot, read left to right. Scanning in any order or importing the image works; mixed, missing or corrupted sets are rejected. No QR holds a raw key.
- Size limits and a file fallback are set after a benchmark of real saves; the 10 KB target is unmeasured.
- Recovery words: 12 random mnemonic words (128 bits) from a maintained library, generated once on the client, downloadable as a library-receipt PNG. No cache, persistence or telemetry; temporary resources are released after download or close; no claim of erasing downloads. Restoring the identity alone restores no saves, and the player is told so.
- The smartphone companion for the PC in-game phone can be switched on or off at any time. Home-node migration stays in scope for Constellation v0.5.0.

## Milestones

Version v1.0.0 targets the first public demonstration of the complete text experience. The 0.x releases validate individual risks. Names and scope may change.

| Version | Deliverable | Exit criteria |
|---|---|---|
| v0.1.0 Genesis | Local scene, lobby, six labeled arches, fountain, walking, basic phone, GEO, doors 0/1/5 and an [optional first visit](#optional-first-visit) | Complete mouse-only, keyboard and touch journeys. Restore the exact last location outside the lobby. Preserve position on error. Keep memory stable over 100 trips. Label unavailable social doors. |
| v0.2.0 Codex | Rust/WASM text engine, reader and guided first page, FULL, import, export and inverse search | Exhaustive collision-free miniature, rank boundaries, isolated page 203, offline bookmark reopening and native/browser parity. |
| v0.3.0 Nexus | Tokio node, sessions, presence, groups, chat, door 3, identity and optional [Reader Card](#reader-card--nexus-v030): opt-in end-to-end encrypted save sync to a home node; ephemeral QR device pairing, distinct from the offline QR backup (front PNG identity QR, back PNG segmented encrypted snapshot); 12-word recovery receipt PNG; optional smartphone companion that can be toggled at any time | Two clients meet and separate. Reading survives outages. Verify chat cleanup, disconnection, zone changes and load up to 1,000 simulated clients. Animate only the avatar of a player who leaves voluntarily. Scramble the silhouette of one who disconnects by accident into pixels, with no blur. |
| v0.4.0 Vestigia | Door 2, posts, likes, routes, collections and visits | Demonstrate signing, hiding, ranking, deduplication and pagination of 3,200 traces concentrated on one page and then dispersed. |
| v0.5.0 Constellation | Door 4, full atlas, federation, Docker, recovery and Reader Card home-node migration. [Planetary identities](#planetary-identities--constellation-v050): publish the visual generator and its mathematical specification alongside the atlas | Two participating nodes share a discovery, disconnect and converge without duplicates. Test density and 10,000 sessions where possible. For planetary identities, verify deterministic reconstruction, compatibility of asset families, distribution and collision measurements, versioning and reference vectors. |
| v0.6.0 Echo | Game sound: sound effects and ambient music for the game itself. Distinct from v3.0.0 Sonus audio content | Settings adjust effects and music volume separately, with a mute. Check accessibility: no information carried by sound alone and reduced-motion and comfort choices respected. Load audio lightly, after the first playable frame and outside the initial bundle. |
| v1.0.0 Logos | Stable text world, all doors, PWA, published formats and protocol | Complete PRODUCT acceptance tests, save compatibility, documented hardware benchmarks and standalone reconstruction instructions. Publish deviations. |
| v2.0.0 Imago | Images with versioned resolution, palette and pixel order | Decode a region and reproduce a reference image on two devices. Provide display controls. |
| v3.0.0 Sonus | Audio with defined duration, channels and sample rate | Reproducible seeking, opt-in playback, bounded volume and collections. |
| v4.0.0 Motus | Video with defined duration and frame rate | Chunked playback, frame seeking, immediate stop and stable memory use. |
| v5.0.0 Omnia | Binary files of defined sizes | Verified explicit export, no automatic execution and preserved older destinations. |

## First Genesis iteration

1. Inspect the repository and choose minimal build tooling. Isolate client, core and node. Avoid remote fonts.
2. Implement GEO parsing and return to the last location outside the lobby as pure functions. Test `::`, `::1`, `1.0.a::`, invalid `1::2::3`, all 16 digits set to f and the distinction between paths and travel.
3. Build a graybox scene with camera, collisions, an adjacent room and a reciprocal doorway. Check orientation, keys, ground clicks and mobile resizing.
4. Add the fountain, signs, phone and fog. Check 0, 5, 6, 9,999 and 10,000 on the counter with clearly labeled simulated data.
5. Measure compressed size, frame time and resources after 100 round trips. Record results, limitations and the next task in CODEX.md.

## Optional first visit

Genesis beta 3 includes steps 1–5. A returning beta tester who previously got lost completed the tour in a few minutes. A first-time playtest remains open before stable v0.1.0. Extend it in Codex v0.2.0 when the reader is available. The goal is for a new visitor to understand what they can explore, how to get home and how to find a place again without consulting the README.

The only being who witnessed the creation of Babelion sits on the rim of the fountain. They created Aleph, outside time and space, to guide visitors. Make the seated figure visible from the arrival point and offer a short invitation to talk. Visitors can walk straight past. Only accepting the invitation starts the tour.

Start with a short message from the guide. “Every possible book has a place here. Even a story you haven’t written yet. Shall we find one?” Send one small task at a time through the phone. Let the player put the phone away. Completing the action in the world triggers the guide’s acknowledgment and next message.

1. **Find a shelf.** Take door 0, Origin, to `::1`. Approach a shelf and pick any book. In Genesis v0.1.0, put it back. In Codex v0.2.0, open and read a page before returning the book.
2. **Find home.** Open the phone and choose Aleph (`::`) to return to the fountain. If Favorites is open, choose Home first. Explain that `::` always means Aleph and that door 5, Recall, leads back to the last place visited.
3. **Explore freely.** Take door 1, Random. Let the visitor choose a direction, follow a corridor into an atrium and leave by another wing. If they wander off, offer a hint from their current location and keep the way home visible.
4. **Dial a place (GEO, Genesis v0.1.0).** Ask the visitor to type `b::` on the phone and travel. Explain that GEO locates a room. Point out the double-colon key if needed. Confirm arrival on the ruined planet by comparing the parsed destination, accepting equivalent spellings. A typo leaves the visitor in place with a chance to retry.
5. **Find the place again.** Inspect the room’s coordinates and save a favorite. Return to Aleph and reopen the room from Favorites. Point out History and address sharing.
6. **Follow a page (FULL, Codex v0.2.0).** The guide sends a clickable full address with a short readable label. Explain that FULL identifies a particular book and page. Following it takes the visitor to the shelf and opens a mysterious account of Babelion and the creation of Aleph. Confirm the step when the correct page opens, then leave the next destination to the visitor.

**The story already exists in the library.** Prepare one rendering of the story per supported language using the [catalog alphabet and inverse](docs/CORE.md). Derive and verify each versioned FULL address through the normal text engine. The page must be reproducible offline from its address alone. Keep the long address behind the link and let the visitor inspect or copy it. Changing the interface language updates the guide’s link to the corresponding edition. A page already open or bookmarked keeps its address and text.

Keep the guide’s messages local and translated. They work offline before Nexus v0.3.0 chat exists. Allow visitors to pause, resume or leave at any step without locking doors or losing their place. Keep the current task available on the phone without repeating completed steps.

**Acceptance.** Watch a first-time player complete the route without outside instructions, then return to Aleph unaided. Verify that ignoring the guide leaves free exploration unchanged and that a detour or an early return never strands an active tour. Check that `b::` still leads to ruins. In Codex v0.2.0, follow each localized link and reopen its address offline in a different interface language. Verify the same book, page and text.

## Planetary identities · Constellation v0.5.0

Ship this work with the v0.5.0 Constellation atlas, before v1.0.0 Logos. Keep the visual rules in a dedicated `docs/PLANETS.md` and link them from the atlas and design guide. Keep book ranking and inversion in [CORE](docs/CORE.md).

The first seven hexadecimal GEO digits give 28 bits, or 268,435,456 planet prefixes. The remaining 36 bits address locations within each planet. Store versioned generators and compatible asset families instead of enumerating all planets. Specify which properties come from each scale, how seeds map to choices, what constitutes a repeated identity and which differences remain visible at 160 × 90. Measure repetition and publish examples across clients before freezing the format. Aleph is outside this system.

## Deferred proposals

Not assigned to a version and not implemented. Each proposal needs its own review before it enters a milestone.

- **Setup methods.** Let the Debian package install unattended and launch a separate setup command for first use. Offer the same choices in a lightweight Docker setup page published only on the host loopback interface. Require a one-time setup credential and disable the page after setup. Both interfaces open with **Interactive** and **Manual** and end with **Install Babelion Server**.
- **Interactive setup.** Audit Debian 13, packages and hardening before making changes. Review proposed changes with the operator, including the Caddy hostname and systemd service. Verify key login in a separate session before disabling SSH password login. Record rollback steps. Docker setup handles the container only. Keep host administration and the Docker socket outside the web interface.
- **Manual setup.** Provide a checklist of prerequisites, hardening and configuration. Let the operator return and rerun checks. Explain which missing prerequisites prevent startup and which affect federation permissions.
- **Federation trust.** Record the installation method separately from verification. Each peer decides whether to trust a node for a specific capability under a versioned policy. Require fresh evidence from an accepted verifier, with expiry and revocation. A node's own report cannot establish host security. Offer identical checks to both setup paths. Restrict unverified peers and explain what failed or expired.
- **Security updates.** Distribute signed notices identifying affected versions and fixes. Let each operator choose notification only or automatic updates from configured package repositories with local maintenance and reboot windows. Rebuild and redeploy container images separately from host patches. Federation messages cannot execute commands on peers.
- **Private federation over Tailscale.** Optional, never a required dependency. Give federation its own least-privilege identity and access rules, isolated from administration and backup access.

## Decisions before publication

- **v0.1.0-rc.1.** Choose reference devices for the full performance pass.
- **v0.2.0 Codex.** Freeze address vocabulary and the text profile after proof and measurement. Settle the first-visit rules for the FULL step.
- **v0.3.0 Nexus.** Choose node storage. Define lobby authority and counter scope.
- **v0.5.0 Constellation.** Define federation conflict handling before claiming a worldwide total.

## Branches and releases

Keep each step on its own branch until its acceptance checks pass. Merge validated work into `main`, verify the remote commit and keep the release tag. Delete merged step branches locally and remotely. Keep `docs/babelion` available for parallel edits to the README, roadmap and handoff. Sync it with `main` before editing, then check links and merge the documentation back.

Use full SemVer for new tags and preserve v0.0.1b through v0.0.13b. Prefix Git tags with `v` and omit it in manifests. Use `codex/vX.Y.Z-beta.N-step` or the corresponding channel for branches. Counters start at one.

| Channel | Git tag | Publication |
|---|---|---|
| Development | `v0.2.0-alpha.1` | Tag only. Use `v0.2.0-alpha.1.1` for a correction to step one. |
| Beta | `v0.1.0-beta.1` | GitHub prerelease, installers, Compose and versioned Docker. |
| Candidate | `v0.1.0-rc.1` | Same as beta. |
| Stable | `v0.1.0` | GitHub release, PWA client as a static ZIP with no client installers, Linux server packages, Compose and versioned Docker. Update latest only on the newest stable line. |

For a blocking or security fix to Genesis, test `v0.1.1-beta.1` and publish `v0.1.1` as Genesis after approval. Keep Codex development on `v0.2.0-alpha.N`. Debian uses the literal beta version. For stable packaging use `0.1.0-stable.1` because dpkg sorts plain `0.1.0` below `0.1.0-beta.1`. Check the upgrade path before publication.
