# <img src="client/src/aleph.svg" width="48" alt=""> <img src="client/src/babelion.svg" width="220" alt="Babelion">

**Product and technical requirements • First edition • MIT**

Babelion is a shared 3D world where people explore every work a finite format can represent. Two readers opening the same page in the same world version must see identical characters, even after every server disappears. The network lets people meet and share discoveries.

[Roadmap and release criteria](ROADMAP.md) · [Mathematical specification](docs/CORE.md) · [Interface](DESIGN.md) · [Codex handoff](CODEX.md)

> Everything that can be written has already been written.  
> Everything that can be seen already exists.  
> Everything that can be heard echoes somewhere.  
> All that remains is to find it.  
> Welcome to Babelion.

## 1. Scope and decisions

The project centers on the name Babelion, the `::` symbol, whole books, on-demand reading, very low resolution rendering, proximity multiplayer and self-hosted nodes. Performance figures are targets to measure. The detailed grammar, quotas, palette and release boundaries are working proposals. This initial documentation ships without a playable build.

- Readers can enter a room without an account, find a book again and take its address offline.
- Explorers can walk across a floor, change scale and save their route.
- Groups can meet at the fountain, travel together, split up and compare discoveries.
- Operators can run independent nodes, set local community rules and opt into federation.
- The first major release covers text. Each future medium gets its own versioned format. No blockchain, travel transactions, economy or mandatory relaying.

**Reference journey.** Enter `::`, take door 0, walk to a shelf, open page 203, copy its address, return to the fountain and take door 5 back to the room. A second device imports the bookmark and opens that page without fetching its text over the network.

## 2. Geography and navigation

A building has 16 floors of 16 reading rooms. An ordinary hexagon has four walls of books and two passages. Two neighbors per room can only form chains or cycles. Circulation spaces hold no book slots. A six-way atrium opens onto four corridors, one per wing, and two shafts for stairs or elevator. Each corridor ends at a junction. The four junctions are identical hexagons with five accesses, the hall and four rooms, plus one solid wall. Rooms are paired by address (0–1, 2–3 and so on) through a shared opening that removes no shelf. On the origin floor `::1` has no `::0` partner because `::0` is Aleph, so `::1` stays single. Wings A and C have no direct link. Check connectivity and reciprocal doors before adopting a layout.

A player in a passage keeps a local circulation zone ID and relative position. GEO coordinates identify rooms. Circulation areas do not increase the number of rooms used to calculate exploration progress. Two panels face each other at the center of the atrium. The phone shows a local plan of the current floor, and a foldable tablet repeats it on tablet-sized screens. Provide a clear arrival point for every destination. Fog reveals glimpses of distant floors across the shaft without simulating every floor.

The explorer shows, in order, multiverse, universe, supercluster, cluster, galaxy, solar system, planet, continent, country, region, department, city, neighborhood, building, floor and room. Each selection adds a hexadecimal digit. Display 16 children and the current path. Switch scenes from points of light to spheres, maps, city blocks and interiors. Use `..` to go up. Geographic level and document depth are independent.

## 3. Addresses and phone

| Input | Behavior |
|---|---|
| `::` | Aleph ℵ, the universal lobby |
| `::1` | First room at depth zero |
| `1.2.0` | Select a territory in the atlas |
| `1.2.0::` | Travel to the room obtained by filling the remaining digits with zeros |
| `::/::1#2.4.17.203` | Depth zero, first room, wall 2, shelf 4, book 17, page 203 |
| `*` | Pick a valid GEO at random |
| `~` | Last destination outside the lobby |
| `@username` | View a profile. Joining requires consent. |

The player is right-handed. Draw the phone with the right arm and an optional oil lamp with the left. Use simple silhouettes without fingers. A book takes the right hand first, then the left if the phone is out. Refuse a book when both hands are occupied. Return it before travel.

The phone edge repeats the fountain total above a local count for the current building or for Aleph itself. Distinguish zero from disconnection. Four Cistercian numbers form a :: square on the back, visible to other players when the phone is raised. The rows read 29 and 40, then 80 and 410.

The retro monochrome phone opens on demand. Provide home, dialer, coordinates, book scanner, history, local favorites, contacts, messages, groups, atlas, discoveries, collections, routes, statistics, network, a reminder of the tutorial and settings. The group palette is prepared locally and makes no network request until Nexus. Display the active depth. A bare GEO uses that depth except `::`, which always returns to the lobby. Remember depth when returning to the last destination. Copy long identifiers in full even when previews are abbreviated. Support `.babelion` import and export, then evaluate `babelion://` links. Show source and destination before following a received link. Invalid input leaves the player in place.

During loading, distort the phone and then the scene, reveal the destination and restore control. Prepare the new scene separately. On failure keep the original position, explain the problem and offer a retry. With reduced motion, use a cut and a text status. Never delay arrival to complete an animation.

Leave the game from the phone **Ø** button, from the medallion on the fountain or by typing `Ø::` on a physical keyboard. Always ask for confirmation first. The real phone floats, the fingerless arms come apart into letters (turquoise on Aleph, amber in the library), the screen shows Ø and then goes black. The world stays intact. Keep it short, or cut it when animations are off. The desktop app closes its window. The web client shows an end screen.

## 4. Aleph ℵ and the fountain

Aleph is the universal lobby at `::`. It exists outside time and space, everywhere and nowhere. Its architecture is unique and independent of the planetary generator. Only Aleph has a fountain. Six portals float beyond a walkable stone island amid suspended steps and fragments. The steps are scenery in Genesis. Select a portal directly.

Aleph spans 48 m between opposite sides. Its 8.4 m basin surrounds a basalt monolith with the gold numeral in relief on all six faces. Allow several groups to gather and move independently. At a radius of 8 m, 32 evenly spaced positions have a center-to-center distance of 16 × sin(π / 32), about 1.57 m. This layout check makes no claim about server capacity.

| Door | Function and acceptance criteria |
|---|---|
| 0 Origin | Reach `::1` at depth zero from any instance. |
| 1 Chance | Draw eight bytes with `crypto.getRandomValues`. Reject the lobby and out-of-range destinations. Animate 16 digits in 16 noisy regions of the game image without capturing the desktop. |
| 2 Discoveries | Sort accessible posts by date or likes. A place leads to a safe arrival point. A bookmark positions the reader at the book and opens the page. |
| 3 Expeditions | Public, friends-only or private groups. The leader proposes a GEO. Members confirm or opt into automatic travel, then move freely. Support leaving, disbanding, transferring leadership and attaching a route. |
| 4 Observatory | Recursive zoom, reversible selections, visible address and confirmation at building or room level. |
| 5 Reminiscence | Restore the last valid position and orientation outside the lobby. With no history, stay in the lobby. Passing through `::` never overwrites the saved location. |

Build a hexagonal fountain with pixelated water, a central monolith and gold seams. Compose a Cistercian numeral from instanced segments controlled by masks. Place units at top right, tens at top left, hundreds at bottom right and thousands at bottom left. Before mirroring, the Babelion variant uses an upward triangle for 5 and a downward triangle for 6. Visually check all ten digits and their combinations. A bare stem is the proposed zero. Above 9,999, add one sculpture per additional four-digit group. Provide an accessible decimal equivalent.

Refresh every few seconds. Show what the counter covers, active sessions on the known network and collection time. Distinguish disconnection from zero. Allow stone movement and low tones to be disabled. The creator cited [notae-elegantissimae](https://github.com/alelouis/notae-elegantissimae) for study. Design the segments independently and verify the license before reusing material.

## 5. Controls, books and rendering

| Input | Action |
|---|---|
| WASD or ZQSD, Shift | Walk and run, with remappable keys |
| Mouse movement or drag | Look around |
| Left click or tap | Take a book, interact, use a door or walk to the nearest reachable point |
| Right click or Back | Put away or return |
| Wheel or swipe | Turn pages or scroll menus |
| Tab, Escape | Phone, then menu or close according to context |

Click, tap or press Enter to interact within 2.5 m on the ground. Approach Aleph portals from the corresponding edge of the island. For distant targets, the first input starts walking and a second input activates the target once in range. If no valid stopping point exists, the player stays put. On-screen controls and the stair and lift shortcuts remain available throughout their respective landings.

Manual movement cancels automatic walking. Prioritize UI controls, then objects, then the floor. While typing, suppress world shortcuts, release the pointer and preserve Tab navigation. Provide explicit touch controls and a back button. The entire reference journey must work with a mouse alone.

Each wall has five shelves of 32 books. Raycast against the shelf face and convert local coordinates to row and column. Test edges and gaps. Animate only the selected volume. Read, turn pages, jump to a page, copy the bookmark and put the book back. Other players retain access to the book. See the [Codex reader](ROADMAP.md#codex-reader--v020) for spreads and covers.

Aim for quiet, brutalist PS1 architecture. Use simulated light, 32–128 px textures and nearest filtering. Disable antialiasing, dynamic shadows and computed reflections. Render internally at 160 × 90 at 16:9, adapting the width to the viewport, upscale with visible pixels and keep the interface and reading view at native resolution. Start with a 20–40 m view distance. See [DESIGN.md](DESIGN.md) for color and typography.

- Keep geometry, collisions and interactions in the active room. Prefetch neighboring metadata. Pool objects and release GPU resources when rooms leave the cache.
- Cull by view frustum, then visible portals with clipping planes and a distance limit. Handle cycles, abrupt turns and shafts. Keep necessary collisions behind the camera.
- Beyond 10 m, use a single shelf texture. From 3 to 10 m, use rows. Below 3 m, instance individual books. Share meshes and texture atlases. Measure draw calls.
- Derive visual parameters from the canonical address and a versioned domain for each scale. The first seven hexadecimal GEO digits identify the planet. Choose a compatible set of materials, lighting and architectural motifs once per planet. Vary proportions, ornament placement and bindings by location. Keep addresses, book slots and passages independent of the visual seed. Decoration and graphics settings never change pages.

## 6. Network and presence

The PWA is the single official target client ([transition](ROADMAP.md#client-transition--beta-6-to-stable)). Support offline solo play after one successful load over HTTPS or on `localhost`, connected clients and voluntary servers. Installation is optional and offered by the browser. The game server is independent of the client and never required for solo play. The minimal server manages sessions, groups, subscriptions and social events. Clients compute books, scenery and pages locally. A closed browser never acts as a node. No full peer mesh is required.

**Proposed movement packet**, 18 payload bytes before framing. Use big-endian integers, pending shared test vectors. Include the zone and its generation in the batch envelope. Reject batches from a previous zone after travel.

| Offset | Field | Bytes |
|---|---|---:|
| 0 | Server-assigned session | 4 |
| 4 | Local X, Y, Z quantized to 16 bits each | 6 |
| 10 | Yaw and pitch | 4 |
| 14 | Animation | 1 |
| 15 | State flags | 1 |
| 16 | Wrapping sequence number | 2 |

Send at 10 Hz while moving and interpolate on the client. Validate sessions, local bounds, sequence rollover, speed and zone transitions. Animate only the avatar when a player leaves voluntarily. Scramble the silhouette into pixels, with no blur, after an accidental disconnection. Replace stale positions before sending under congestion. Preserve reliable group and arrival events. Route by BLAKE3 of the versioned canonical location and verify the reference on conflict. Avoid repeatedly sending long coordinates.

Start with the current room and reachable rooms ahead, behind, above and below. Adapt to junction connectivity. On the client, filter by distance, view, portals and remaining occlusion. Distant group members may share coarse indicators with consent. Favor one logical lobby. Test 16 priority neighbors at 10 Hz, the next 16 at 5 Hz, 64 at 1 Hz and aggregate silhouettes farther away. Never present these silhouettes as exact positions. Add instances only if measurements require them and keep friends together.

**Incremental federation.** A root coordinates the lobby, directory, versions and statistics. Regional, community and personal nodes may form a tree or connect directly. The room host arbitrates presence. Provide event IDs, deduplication, expiry, loop prevention and resynchronization after partitions. If the root fails, retain reading, visits and local services while indicating incomplete data. Specify trust rules, naming conflicts and coordination between roots before 0.5. The global lobby still depends on its coordinator.

## 7. Identity, messages and traces

Generate Ed25519 identities locally with a 32-byte public key and 64-byte signatures. Use a maintained library, authenticate with a unique, short-lived, server-bound challenge and then use the session. Never send the private key. Provide encrypted export, recovery and a warning about key loss. No mandatory email. Sign persistent posts in a canonical versioned format. Signatures establish authorship. First observation is relative to a node and date, with no universal priority claim.

**Reader Card (Nexus, optional).** The guide offers it only after the completed tutorial, then the phone offers it later. Without it, play stays local and anonymous. The player chooses one home node. Sync is opt-in, private and end-to-end encrypted on the client: personal data only, never local device settings. The node holds no keys and cannot reset access. Resolve offline conflicts on reconnection without silent loss. One online session is active at a time and can be transferred. Link devices with a confirmed ephemeral QR code; linked devices stay listed and revocable. Future decisions, not implemented: offline recovery is separate from linking. The card front is a PNG with an encrypted identity QR. The back is a separate PNG, dated, naming the export node with a privacy warning, holding several independent ordered QR fragments of one encrypted, authenticated save snapshot, read left to right. The app scans fragments in any order or imports the image, and rejects mixed, missing or corrupted sets. Set size limits with a file fallback, and benchmark real saves first; the 10 KB target is unmeasured. Recovery words are approved as 12 random mnemonic words (128 bits) from a maintained library, generated once on the client and offered as a downloadable library-receipt PNG. No cache, persistence or telemetry; release temporary resources after download or close, and never claim to erase downloaded files. No QR holds a raw key, and no custom cryptography. Restoring the identity alone restores no saves. The real smartphone companion that controls the in-game phone on PC can be switched on or off at any time. Constellation migrates the card between home nodes.

Local, group and consensual private chat stays in memory. Proposed limits are 256 characters per message, 100 messages per history and five sends per ten seconds. Clear the session on disconnect and exclude message bodies from logs, telemetry and backups. Recipients can retain copies. Allow Latin letters, French accents, digits, spaces and the following punctuation.

~~~text
.,!?:;/#-_=+~"'^&*()@$%
~~~

Recognize only validated destinations. Display plain text without interpreting HTML. Attach long coordinates as bounded objects. Users can block, hide and leave. Each node enforces quotas, alias filters, publication rules and spam limits. Generated material can be offensive. Provide hiding and reporting controls for posts. Social traces are optional and cannot change the library.

| Public object | Syntax | Action |
|---|---|---|
| Discovery | `@username/#name` | Visit a place |
| Bookmark | `@username/$name` | Open a book or page |
| Route | `@username/%name` | Follow ordered stops separated by `&` |
| Collection | `@username/&&name` | Read items in `+` order or visit the originals |

Store structured lists, escape separators on export and bind objects to author keys. A community collection has an owner and authorized contributors. Show unavailable stops and allow skipping. Personal favorites stay local until explicitly published. Deduplicate likes by identity and object and allow withdrawal. Filter the atlas by popularity, dates, visits, comments, distance from origin or friends. Define distance before enabling that ranking.

Estimate 192 raw bytes per trace including compact reference and signature. 3,200 traces require 614,400 bytes regardless of distribution. Measure indexes, replication and deduplicated full addresses separately. Paginate dense areas. A digest alone cannot recover a destination.

## 8. Exploration and progress

Count a room upon actual entry, once per player and once per global reference set. Separate crossings, visits and first observations. Revisiting a room does not advance progress. Define anti-automation rules before public rankings. Show the first visitor’s username only with consent. Separate private local statistics from shared statistics.

Display exact counts, fractions and percentages by floor, building, neighborhood, city and depth. A full building has 256 rooms, a neighborhood 4,096 and a city 65,536, subject to reservations. Exclude the lobby and invalid addresses. Use scientific notation for nonzero values that would round to zero. Distinguish depth-zero progress from progress across Babelion.

Store sparse sets per depth. Compare sorted lists with Roaring 64. One million raw GEO values occupy 8 MB before indexing. A dense bitmap of 2^64 bits costs 2 EiB. Consider HyperLogLog for explicitly labeled federated estimates. It cannot prove who arrived first or whether an individual visited. Merge by union. Summing node counts would double-count visits.

## 9. Target architecture

| Layer | Decision and rationale |
|---|---|
| Client | TypeScript, Three.js and WebGL 2 for control over instancing and resolution. One PWA as the official target client: installable from the browser, offline app shell after a successful load, updates that do not interrupt a session. Data is per origin. Existing desktop saves can be imported from JSON. |
| Engine | Shared native and WebAssembly Rust, big integers or bounded blocks. Compare cost and size against JS BigInt. Run long computations in a Worker. |
| Local storage | IndexedDB for history, favorites, visits, imported files and settings. Version the app cache and recover after updates. |
| Node | Rust, Tokio for asynchronous I/O, Axum for HTTP and secure WebSockets. Bound queues and keep heavy computation off the network runtime. |
| Protocol | Versioned binary messages. Negotiate world and network versions. Reject incompatible versions without reinterpreting them. |
| Integrity | BLAKE3 for fingerprints and procedural parameters, Ed25519 for authorship. Compare WASM footprint with native SHA-256 before freezing the format. |
| Deployment | Static client, self-hosted Docker server and separate persistent storage. Server database selection remains open. |

After installation the client works without an account or node. Nodes receive no reading text by default. Document data visible to relays, including zone and presence. Provide reconnection, session expiry, bookmark export, restoration and data migration. Version media formats independently of the protocol and decoration. Never automatically execute discovered binaries.

## 10. Budgets and validation

| Metric | Initial target to verify |
|---|---|
| Compressed initial download | Under 5 MB including WASM, excluding optional music |
| Client memory | Under 100 MB incremental usage, measure GPU separately |
| Rendering | 60 fps at 320 × 180, about 16.7 ms per frame |
| Reading | Under 10 ms for a typical warm page, separating import and initialization |
| Network | Under 10 kB/s per client in an ordinary room. Also report actual framed traffic. |
| Concurrency | Make no capacity claims before testing. Aim for one shared logical lobby. |

At 10 Hz and 18 bytes, theoretical outgoing payload is 180 × N × min(N−1, K) bytes/s for K recipients per player. With 1,000 players, full broadcast uses 179.82 MB/s and K = 32 uses 5.76 MB/s. Measure density and selection cost before extrapolating from ten players.

Measure 1, 10, 100, 1,000 and 10,000 sessions, then 100,000 simulated sessions if infrastructure permits. Compare crowds, dispersed rooms, simultaneous crossings and lost connections. Record CPU, RAM, queues, inbound and outbound traffic, p50/p95/p99 latency, FPS, GPU resources and cache growth. Document hardware, browser, build, duration and population. Test modest desktops, touch devices, AZERTY and QWERTY. See [ROADMAP.md](ROADMAP.md) for acceptance tests.

## 11. Limits and open decisions

Exhaustiveness applies to the selected format. Finding a book does not establish truth. Text search should construct a compatible occurrence and disclose padding. This proves neither historical discovery nor uniqueness of an excerpt. Aliases depend on directories. Long self-contained identifiers remain necessary. Social service availability, address persistence and long-term interpreter support are separate concerns. Publish specifications and reference vectors before freezing version 1.
