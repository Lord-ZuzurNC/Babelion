# <img src="client/src/aleph.svg" width="48" alt=""> <img src="client/src/babelion.svg" width="220" alt="Babelion">

English · [Français](README_fr.md)

Explore a vast 3D library in pixel art. Walk between shelves, take a door to a random room and save your favorite places on your in-game phone.

<sub>Try it in your browser, no install: [rc.2 preview](https://lord-zuzurnc.github.io/Babelion/) (Candidate) · [rc.3 preview](https://lord-zuzurnc.github.io/Babelion/beta/) (Candidate).</sub><br>
<sub>Demo game data is temporary: reloading or closing the tab erases it. These demos cannot be installed as an app, and save export, import and persistent storage are disabled on both. Neither is an official release.</sub>

## Play Genesis · v0.1.0-rc.3

Release candidate for Genesis v0.1.0, not a stable release. See the [release notes and known limitations](docs/GENESIS.md).

**First visit?** At the fountain in Aleph, choose **Talk to the guide** then **Show me**. Follow the messages on your phone. You can pause, resume or leave the tour at any time.

**1. Get the web app.** You can play offline without an account or a server. Download [babelion-web-0.1.0-rc.3.zip](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.3/babelion-web-0.1.0-rc.3.zip), extract it to a `babelion-web` folder and serve it on `localhost`, for example with `python3 -m http.server 8080 --bind 127.0.0.1 --directory babelion-web`. Then open `http://127.0.0.1:8080`. Opening `index.html` through `file://` does not work. Once the phone shows **Ready offline.**, you can install it as an app.

Desktop alternative · [Windows 64-bit (.exe)](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.3/Babelion_0.1.0-rc.3_x64-setup.exe) · [Linux (.deb)](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.3/Babelion_0.1.0-rc.3_amd64.deb) · [Linux (AppImage)](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.3/Babelion_0.1.0-rc.3_amd64.AppImage)

On Windows, run the `.exe`. On Linux, open the `.deb` in your software installer or allow the AppImage to run in its file properties.

**2. Choose your language and reticle, then click Origin.** Click the floor to walk and drag to look around. Try **Phone → Random** to discover another library.

**3. Want to try a server?** Open **Phone → Server · HTTP test**.

- **Existing server** — Enter the address your host gave you, such as `https://library.example.org`, then click **Test**.
- **Your own server** — On a Linux PC, install the AMD64 server package alongside the game. Enter `http://127.0.0.1:8080` and click **Test**.

Server downloads · [Linux PC (AMD64)](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.3/babelion-server_0.1.0-rc.3_amd64.deb) · [Linux ARM64 (Raspberry Pi)](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.3/babelion-server_0.1.0-rc.3_arm64.deb) · [Docker Compose](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.3/docker-compose.yml)

**What works in this prerelease?** The test shows the server version and response time. You still play solo. You can pick up books, but reading and multiplayer are coming later.

<details>
<summary>Using Docker or a Raspberry Pi</summary>

With Docker, download the Compose file and run `docker compose up -d` in its folder. On the same PC, test `http://127.0.0.1:8080`.

For a Raspberry Pi running 64-bit Linux, choose the ARM64 server. By default, the server only accepts connections from its own machine. To reach it from another PC, follow the [hosting guide](docs/GENESIS.md) to set up HTTPS and enter that address in the game.

</details>

[Installation help](docs/GENESIS.md) · [Previous prerelease (beta 5)](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-beta.5) · [Game guide](#explore) · [Contribute](#contribute) · [Architecture](#architecture) · [Measurements](#measurements) · [Roadmap](ROADMAP.md)

## Explore

**Phone → Comfort** lets you change the reticle, its color and outline. If quick turns feel uncomfortable, try a rotation limit of 180°/s or lower the horizontal and vertical sensitivities. Gentle animations are on by default. Choose Off to freeze Aleph and skip travel effects. Automatic framing limits the horizontal field of view on wide screens. Manual angles are vertical. Automatic resolution uses 180p at window heights of 540 pixels and above, 135p from 405 to 539 and 90p below that.

Change the language under **Phone → Language**. The game remembers it on this device.

**Linux AppImage.** Pixel art stays sharp by default with the WebKit DMA-BUF renderer disabled. If you see graphics issues or reduced performance, try `WEBKIT_DISABLE_DMABUF_RENDERER=0 ./Babelion_0.1.0-rc.3_amd64.AppImage`. The DEB keeps the system default.

> Everything that can be written has already been written.<br>
> Everything that can be seen already exists.<br>
> Everything that can be heard echoes somewhere.<br>
> All that remains is to find it.<br>
> Welcome to Babelion.

### A first walk through the prototype

Open **Phone** to see your coordinates and shortcuts. Select **Dial a GEO** or start typing to unfold the keypad. Use the bottom **::** key to insert both colons. **Home** folds the keypad without clearing your input. **Close** puts the phone away.

Select **Lamp** to light the shelves with your left hand. Click a spine to hold a volume on the right. With the phone out, click a visible spine or use **Book** to reach for the center of the view. You need a free hand. Select **Put back** to put the volume back. Closing the phone moves the book to your right hand. Travel returns it to its shelf.

Open **Phone → Fountain · Simulation** to try a count or simulate a disconnect. With animations enabled, automatic mode changes the simulated number every five seconds. A single gold stem means zero. A blank face means disconnected. Read groups of four digits from top to bottom. For example, 10,000 shows a 1 on a floating basalt column above the zero.

1. Start on **Aleph ℵ**, the floating island at `::`. This is the only place with a fountain. Click or tap **0 · Origin** to reach the first reading room, `::1`.
2. Click the floor to walk towards a shelf. Drag to look around. Pick a book spine you can recognize.
3. Go back with **Back**. In the hall, take **5 · Recall**. You should be facing the same book at the same distance.
4. Look for the two arches and take **Next** to the next room. Turn around again and take **Previous** to come back. Walk through an opening or select its arch. Rooms are paired (`::2` with `::3`, and so on) by an opening that costs no shelf. `::1` has no `::0` partner. A hall joins each junction to the atrium by corridor. Each of the four identical junctions has five accesses, the hall and four rooms, plus a wall. The phone shows a local plan, and a foldable tablet shows it on larger screens. **Back** takes you to Aleph and **Recall** can return you to a passage.
5. Enter **Stairs** in the atrium. Select **↑ Up** or **↓ Down** (Page Up or Page Down) to follow the floating steps one floor at a time. Turn around for the arch back to the atrium.
6. In **Lift**, select **Choose floor** or click a tablet on the slab. The left numeral stands for 16 floors and the right one shows the current floor. Choose a stop from 0 to F. Reduced motion skips the ride. **Back** during a ride leaves for Aleph and preserves the departure landing for recall.
7. Back in the hall, try **1 · Random** for a random room address. Try `::1` and `::2` for two rooms on the same planet. Dial `8::` for a cold library, `3::` for gilded shelves or `b::` for ruins.

The phone edge shows the last simulated network total above the local count. Try **Fountain · Simulation** for decimal equivalents. Until Nexus supplies real presence, the demo uses half the total on Aleph and a quarter in a building.

| To… | Use |
|---|---|
| Walk or run | WASD or ZQSD, hold Shift to run. On touchscreens, hold an arrow and **Run** |
| Look around | Drag, or use the left and right arrows to turn |
| Travel | Click a door, face it and press Enter, or open **Phone** with Tab |
| Return | Right-click or choose **Back** |

Use **Phone → Controls** to change the four walking keys and the run key. Each key can serve only one action. The arrow keys stay available. Changes are saved on this device when browser storage is available. Use **Reset keys** to restore the defaults. On touchscreens, hold a direction with one finger and drag the scene with another to look around.

With normal animations, a jump folds the scene into **::** and opens onto the destination. **Random** reveals all 16 hexadecimal digits in four rows, including leading zeroes. A key press or tap dismisses the effect. With reduced motion, check the address at the top of the screen. If a room cannot be prepared, **Retry** retries the same destination and **Back** keeps your current view.

The phone accepts `::` for the hall, `::1` for the first room, `*` for a random destination and `~` for the last saved location. A partial path like `1.0.a` selects a region in the planned atlas. Add `::` to turn it into a room address. An invalid address leaves you in place. Recall remembers your exact position for the open session.

### Finding and sharing rooms

Tap the coordinate line just below **Babelion**. **Copy GEO** copies the full room address. **Share** opens the system share sheet where supported. Only the address is shared. Your favorite name stays private. Passages have no room address.

Enter a name and select **Add to favorites**. Open **Favorites** to travel, rename or remove a saved room. **History** keeps the last 64 distinct rooms, most recent first. Aleph and passages are excluded. Clearing history takes two taps and leaves favorites intact.

Both lists stay in this browser on this device. Clearing site data removes them. If storage is unavailable, the affected list works for this session only and the phone shows a warning.

## Contribute

### Run locally

Use Git, Node.js 26 with npm, Python 3.11+ for documentation checks and a WebGL 2 browser. From the repository root, run the following commands. The main branch includes the interactive scene.

```sh
python3 scripts/check_docs.py
cd client
npm ci
npm run dev
```

Open the local URL printed by Vite. No game server or account is required. The game supports English, French, German, Spanish, Italian and Portuguese.

### Verify a change

Run these commands in `client/`.

| Command | What it checks |
|---|---|
| `npm test` | Node's regression tests for the checked-out branch |
| `npm run build` | Strict TypeScript checks and a production build in `dist/` |
| `npm run test:mutation` | Stryker changes one piece of logic at a time and reruns the tests |

For example, replacing `geo > maxGeo` with `geo >= maxGeo` wrongly rejects the last room. A good test detects that change. For each survivor, decide whether behavior actually differs. If it does, add a small regression test. Inspect timeouts separately. The configured minimum overall score is 95%. Stryker runs during development only.

Start with [the product requirements](PRODUCT.md) and [the acceptance criteria](ROADMAP.md). Keep a step on its own branch. Record the checks and open questions before merging. See [the contributor instructions](AGENTS.md) for branch cleanup and [the design guide](DESIGN.md) for visual changes.

## Architecture

### What runs today

The TypeScript address module is independent of Three.js. It parses an address, normalizes it and keeps a snapshot of the last room position and camera angles. A visit to the hall preserves that snapshot. The prototype draws a 3D scene on a small canvas and places readable controls on top at display resolution.

A GEO contains 16 hexadecimal digits, or 64 bits. Store it as a `bigint` in JavaScript. An eight-byte value identifies one location within a depth. Zero is reserved for the hall. A single `::` expands to the missing zeros. When writing a GEO, compress the longest run of zeros, choosing the first in a tie.

### How a book will get its address

The [proposed text format](docs/CORE.md) gives each page 40 lines of 80 symbols from a 29-symbol alphabet. A book contains 410 pages. There are therefore `Q = 29^3200` possible pages and `N = Q^410` possible books. A room holds `4 × 5 × 32 = 640` books.

One layer of rooms cannot hold all those books. The proposal adds a nonnegative depth `D`. For a room number `g` between 1 and `G = 2^64 − 1`, use one-based wall, shelf and book numbers.

```text
slot = ((wall − 1) × 5 + shelf − 1) × 32 + book − 1
rank = (D × G + g − 1) × 640 + slot
```

Room 1 at depth zero contains ranks 0 through 639. Room 2 begins at 640. Reject ranks at or above `N` because the final room can be partial. Division by 640 recovers the room index and the remainder gives the slot. The page number moves the reader within that volume.

For direct access to page 203, the proposed decoder needs the first block and block 202, counting from zero. Indexing the blocks avoids regenerating 409 other pages. Importing an arbitrary full address may still require reading the entire address. The shuffle and the native and WebAssembly implementations still need validation.

### Saving bytes and rendering work

- **Pixels.** At 16:9, 160 × 90 means 14,400 pixels per frame, one quarter of 320 × 180. The client draws locally. Reducing the resolution changes rendering work, not the number of bytes sent by a server.
- **Geometry.** The prototype groups shelves and book spines into instances of the same box. It updates one library instance buffer on arrival and reuses two scenes and skips rendering when neither camera nor scene changes.
- **Addresses.** A compact GEO takes eight bytes. A full book rank can require 796,709 bytes. A short fingerprint can check an address but cannot reconstruct every book.
- **Presence.** The proposed 18-byte movement packet uses 4 bytes for the session, 6 for position, 4 for orientation, 2 for animation and flags, and 2 for sequencing. Batching can share the zone identifier. A server can discard stale motion updates while preserving reliable travel events.

For `P` moving players at 10 updates per second and at most `K` recipients per player, the estimated outgoing payload is `180 × P × min(P − 1, K)` bytes/s. With 1,000 players and 32 recipients that is 5.76 MB/s before framing. This is a calculation for a future server. See [the protocol proposal](PRODUCT.md).

### Build and test the web app

The progressive web app is the official client. See the [transition and its contracts](ROADMAP.md#client-transition--beta-6-to-stable). Earlier downloads stay published and the desktop build below stays available until stable validation.

- **Build.** Run `npm ci` then `npm run build` in `client/`. The complete client is written to `client/dist`.
- **Serve.** Host `client/dist` on any static server. The service worker needs HTTPS or `localhost`. On plain HTTP elsewhere the game loads but cannot be installed or cached.
- **Offline.** After one successful load, the browser reopens the game without a network. Before that first load nothing is cached.
- **Install.** Wait for the **Ready offline.** status in the phone. If the browser offers installation, the phone shows an **Install Babelion** button. Otherwise install from the browser itself (address bar or menu, **Add to Home Screen** on mobile). There is no installer to download.
- **Update.** A new version takes over after every Babelion tab and window is closed.
- **ZIP archive.** Extract it and serve the folder over HTTP on `localhost` (or HTTPS elsewhere). Opening `index.html` through `file://` does not work.
- **Per-origin limits.** Cache, settings and favorites belong to one origin (scheme, host and port). `http://localhost:8080` and `https://library.example.org` do not share them, and the browser can evict them.
- **Save.** In a regular web app (not the demos), **Comfort** has a **Save** section. Export writes one versioned JSON file with your language, settings, favorites, history and last location. Import replaces the current data after you confirm. Persistent storage is requested only when you ask for it, and the browser decides whether to grant it.
- **Move from the desktop app.** Use the rc.3 desktop build: export the save, which goes to your Downloads folder, then import it in the web app. The beta 5 desktop app has no export. Until you have imported, do not uninstall the desktop app or delete its profile.
- **Test.** Run `node scripts/perf/pwa.mjs` against the production build to check registration, the offline reload and the update path.

Betas 6 to 9 were never released. Beta 6 (Universality) and beta 7 (Portability) are archived, with the beta 7 local results in the [roadmap](ROADMAP.md#portability--v010-beta7). Beta 8 (Compatibility) is archived, with automated results on three browser engines in [docs/compatibility.md](docs/compatibility.md). Beta 9 (Performance) is archived and no longer served, with measurements in [docs/perf/beta9.md](docs/perf/beta9.md). The rc.1 candidate is measured in [docs/perf/rc1.md](docs/perf/rc1.md) and is no longer served. The first demo above is rc.2: rc.1 plus four PC fixes (camera drag with the phone open, held-book return, atrium plan occlusion and the guide's way home through the phone's Aleph entry), with 88 client tests and a 95.59% mutation score. The second demo is rc.3: floating hexagonal basalt atrium plans with fixed vector labels and one amber Atrium marker (16 rooms per floor, 15 on the origin floor), and an Aleph floor with fixed nearest filtering, no mipmaps and wider, lower-contrast engraving to reduce flicker, with 91 client tests and a 95.82% mutation score. The rc.1 measurements remain the latest full performance pass. Real hardware, Safari and human playtests are still open. Beta 6 local results on one machine, not guaranteed: 65 client tests, six languages at five sizes. In Chromium (SwiftShader, persistent profile, `localhost`), with the Rust server stopped, a new browser process opened Aleph offline and reached `::1`, the CDP installability check returned no error and `/health` is not cached. A real OS installation and other browsers are still to be checked. `gzip -9cn` per file over `dist`, HTTP excluded: 179,889 B before, 183,882 B after. Over 100 trips at 960 × 540, before → after: median 46.7 → 46.7 ms, p95 52.7 → 52.9 ms, p99 170.9 → 158.8 ms, total 4,992 → 5,030 ms, JS heap delta +273,032 vs +274,244 B, frame p50 16.7 ms.

### Build the distributions

With the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) installed, run `npm ci` in `client/`, then `npm exec -- tauri build --bundles deb,appimage -- --locked` on Linux or replace `deb,appimage` with `nsis` on Windows. The desktop embeds the web build.

For the Linux server, build the web client first. Run `cargo build --manifest-path server/Cargo.toml --release --locked` from the repository root. Start `server/target/release/babelion-server --root client/dist` for development. Run `scripts/package-server.sh` with debhelper installed or `docker build -t babelion-server .` on the target architecture. The container copies the native binary and web build.

## Measurements

[Performance v0.0.13b](docs/perf/README.md) compares 1 to 100 sessions across Aleph, four rooms and private rooms. The client shares passage textures and uploads only the active part of reused instance buffers. The network experiments run separately from the offline game.

### Earlier prototypes

One production build of the Movement prototype (tag `v0.0.4b`) ran in headless Chromium 155 on Linux with an Intel Core i7-13700KF and software WebGL. After warm-up, the test used a 390 × 844 CSS viewport, a 42 × 90 drawing buffer and emulated touch. Each timed cycle returned to the hall and reopened the saved room by phone, waiting one animation frame after each transition.

| Measurement | Result |
|---|---|
| Production HTML, CSS and JavaScript, Vite gzip estimate | 140.63 kB total |
| 100 round trips | 3.32 s |
| Round-trip duration, p50 / p95 / p99 | 33.3 / 33.6 / 33.8 ms |
| JavaScript heap after forced collection, before → after | 4.55 → 4.72 MB |

These timings include the two frame waits. They do not measure raw frame cost or prove sustained 60 fps. A single heap comparison cannot establish leak freedom. Total process memory, GPU usage, physical phones and live network traffic remain unmeasured.

Fountain adds 1.17 kB over Atrium (143.51 kB total gzip estimate). A Chromium software-rendered run of 100 round trips between Aleph and the previous room measured 33.3 ms median and 33.5 ms p95 per round trip. JavaScript heap after forced collection went from 4.84 to 4.95 MB. These trip timings include two animation frames.

To compare builds, keep the same device, browser, viewport and cache state. Record the commit and the gzip sizes from `npm run build`. Repeat the same route 100 times, verify both destinations on each trip and report the timing distribution separately from memory. The initial budgets are [listed in PRODUCT.md](PRODUCT.md).

## License

[MIT](LICENSE)
