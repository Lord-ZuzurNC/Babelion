# Genesis · 0.1.0

First stable release of Babelion. The progressive web app (PWA) is the official client and plays offline, solo, with no account and no server. An optional Linux server can host the client. Reading pages and multiplayer are not part of Genesis.

**[Downloads, install, hosting and known limitations](https://github.com/Lord-ZuzurNC/Babelion/blob/v0.1.0/docs/GENESIS-INSTALL.md)** · Try it in a browser: [stable demo](https://lord-zuzurnc.github.io/Babelion/) · [rc.5 preview](https://lord-zuzurnc.github.io/Babelion/beta/). Demo data is temporary, and the demos cannot be installed or export saves.

## Features since v0.0.1b

### World

- **Aleph ℵ.** A floating island at `::` with six labelled suspended arches, a raised gold numeral and an Aleph floor with fixed nearest filtering and low-contrast engraving to limit flicker.
- **Fountain.** Animated streams and raised Cistercian numerals on six faces show simulated visitor counts. Extra groups float on separate basalt columns.
- **Guide.** A seated ivory voxel Guide, drawn in one instanced call. It writes in its book, looks up when you come within 2.5 m, reads an open book beside a three-dimensional Ø and offers the book in dialogue. With reduced or no motion, its poses snap.
- **Library.** Reading rooms of 640 book slots on four shelved walls, four wings with corridors, four equal junctions, paired rooms, a central atrium, suspended stairs and an engraved lift with 16 stops.
- **Planets.** Palettes, motifs and room details derive deterministically from the address and look identical on every visit.

### Travel and addresses

- **GEO addresses.** 16 hexadecimal digits stored as `bigint`, `::` compression, canonical form, random destinations and exact pose recall.
- **Doors.** Origin (0), Random (1) and Recall (5) are open. Social doors are labelled unavailable. Room passages are reciprocal and remember where you came from.
- **Travel effects.** The GEO fold, a 16-cell Chance reveal and staged room generation, with retry. Motion Off skips them.
- **Exit.** The phone Ø button, the fountain medallion or `Ø::` on a keyboard, always after confirmation. The phone floats, its arms come apart into letters and the screen goes black. With motion off it cuts straight to the end screen.

### Maps

- **Phone plan.** A local floor plan on the phone that unfolds into a tablet at any screen size.
- **Atrium plans.** Two floating hexagonal basalt slabs with fixed vector labels: planet and floor header, large room digits and one amber Atrium marker. Regular floors show 16 rooms; the origin floor shows 15, because `::` is Aleph.

### Phone

- **Dialing.** A retractable keypad with a `::` key, copy and native share of a room address.
- **Navigation.** Named favorites and 64 recent rooms in IndexedDB, robust to reloads, concurrent tabs and storage failures.
- **Hands.** Carry an oil lamp in the left hand and pick up a book with a free hand. Select the held book to return it.
- **Server test.** An HTTP check that reads a server's `/health` version and response time.

### Movement and input

- Remappable keys (WASD or ZQSD), mouse look, ground clicks and collision handling.
- Approach-then-interact: a distant target starts a walk, a second selection interacts.
- Dragging outside the open phone turns the camera without walking.
- Simultaneous touch walking and looking, independent touch axis inversion and full keyboard navigation of the interface.

### First visit and comfort

- **Guided tour.** Optional, through the phone: find a shelf, find home, read the map, explore, dial `b::`, save and reopen a favorite. It can be paused, resumed or ignored.
- **Languages.** English, French, German, Spanish, Italian and Portuguese, with transparent language transitions.
- **View.** Automatic ultrawide framing, manual vertical field of view, separate horizontal and vertical sensitivity and an optional rotation limit.
- **Reticle.** None, dot, the four dots of `::` or a cross, in ten colours with an optional contrasting edge.
- **Motion.** Normal, gentle (default) or no ambient motion, and the system reduced-motion setting.
- **Resolution.** Auto targets 180p for windows 540 px tall and above, 135p from 405 to 539 px and 90p below, upscaled by whole-number factors. Manual choices: 90p, 135p, 180p, 240p, 270p, 360p and 540p. First use starts at 360p on desktop and Auto on touch devices. A saved choice, including Auto, always wins.

### Web app and saves

- Installable over HTTPS or `localhost`, offline after one load, updates once every tab is closed, ships as a static ZIP.
- Stale shell caches left by an interrupted WebKit activation are cleaned up on later visits, keeping pending updates.
- Comfort → Save exports and imports one versioned JSON file of at most 4 MiB, including desktop exports. Import replaces data only after confirmation. Persistent storage is requested on demand.

### Server and packaging

- A Rust/Axum binary serves the client, precompressed Brotli and gzip copies and a JSON `/health`.
- systemd DEBs for amd64 and arm64, a read-only, capability-free container, Docker Compose and offline image archives.
- Desktop builds are retired; archived rc.4 builds remain for save export.

### Since rc.5

- Version `0.1.0`, Docker `latest` tag and a stable GitHub release.
- Development dependency fix: the Stryker `minimatch` override moves from 11.0.19 to 11.0.31.

## Next: Codex · 0.2.0 preview

Codex will introduce a shared Rust/WASM text engine and a 410-page reader with covers and two-page spreads. FULL addresses will identify one book and page, with import, export and inverse search. The guided tour will gain a final step that opens a page offline from its address. See the [roadmap](https://github.com/Lord-ZuzurNC/Babelion/blob/main/ROADMAP.md#codex-reader--v020).
