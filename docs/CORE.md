# Text world specification • Proposal to validate before 0.2

## Domain

Proposed ordered alphabet `abcdefghijklmnopqrstuvwxyz ,.`, meaning a through z followed by space U+0020, comma and period. This profile excludes accents. Chat language is independent. Freeze the order with reference vectors before publication. Each page contains 40 lines of 80 symbols without encoded line breaks. Each volume has 410 pages. A full room contains 640 books and 262,400 pages.

Let Q = 29^3200 and N = Q^410. A book rank in [0, N) requires at most 6,373,672 bits, or 796,709 bytes or 1,593,418 hexadecimal digits. A fixed-width page block requires 1,944 bytes. A short hash cannot reversibly identify all N books. Short addresses cover a subset.

## Working grammar

- An explicit GEO contains 16 dot-separated hexadecimal digits. Accept either case. One `::` fills at least one zero position. Canonicalize to lowercase and compress the longest zero run, taking the first on ties. Normalize to eight bytes before comparison. Preserve internal zeros. Without compression, fewer than 16 digits denote an atlas path.
- Depth D uses unsigned hexadecimal without leading zeros. `::` abbreviates zero. For internal compression, use the number of digits of the maximum D as the width and allow one `::` run between contiguous hexadecimal digits. Prefer minimal uncompressed form when shorter. The slash separates the two compression domains.
- FULL = `D/GEO#wall.shelf.book.page`. Document fields use one-based decimal indexes with upper bounds 4, 5, 32 and 410. Reject negative values, fractions, unexpected characters, oversized addresses, two compressions in one field and overflow. Check length before conversion. A book bookmark omits the page and opens at 1. Include version, media type and normalized address in exchanges. Define the binary container before freezing the format.
- Reserve GEO zero at every depth for the same lobby outside the catalog. Reject book addresses in the lobby. Circulation coordinates cannot be published as books. This simplifying choice needs confirmation.

## Rank and inverse

G = 2^64 − 1 usable rooms per full depth. For g from 1 to G, wall m, shelf e and book l, use exact integer arithmetic.

~~~text
slot = ((m - 1) * 5 + e - 1) * 32 + l - 1
r = (D * G + g - 1) * 640 + slot
Dmax = (N - 1) div (640 * G)
~~~

Accept only r < N. The final depth and room may be partial. The number of rooms with books is ceil(N / 640). Invert using Euclidean division, where divmod returns the quotient and remainder.

~~~text
room, slot = divmod(r, 640)
D, g0 = divmod(room, G)
wallShelf, l0 = divmod(slot, 32)
m0, e0 = divmod(wallShelf, 5)
g, m, e, l = g0 + 1, m0 + 1, e0 + 1, l0 + 1
~~~

Each remainder spans exactly the range of the field removed, so these divisions reverse the layout. Page numbers are cursors within a book. Pages 1 and 410 have the same book rank. Reference cases are rank 0 → `::/::1#1.1.1.1`, 639 → `::/::1#4.5.32.1`, 640 → `::/::2#1.1.1.1` and 640G → `1/::1#1.1.1.1`.

## Direct reading and search

Split r into 410 base-Q digits, least significant first. Call the first digit B0. A permutation is a reversible shuffle without duplicates. Deterministic means identical inputs always produce identical outputs. Modulo returns the remainder, as in 17 mod 5 = 2.

A simple candidate to test has no security role. P0 = F(B0), where F is a fixed permutation over the page domain. For each other index i, Pi = (Bi + offset(version,B0,i)) mod Q. Derive a reproducible 3,200-symbol offset by specifying parameter encoding and conversion. To prevent bias with uniform bytes, retain bytes below 232 and take the remainder modulo 29. The choice of F and generator remains open. A simple shift of the first page would make neighboring pages too similar.

To invert, recover B0 using the inverse of F, subtract each offset modulo Q and reconstruct the rank. Each remaining step is bijective for fixed B0. Exhaustively test a miniature using the same conventions. To search for an excerpt, choose a page, position and padding, set B0 if needed and compute the affected blocks. Display the constructed occurrence. Finding every occurrence is out of scope.

**Actual cost.** Reading and converting an arbitrary FULL address into blocks may touch the entire address. Separate cold import from indexed reading. Consider a local fixed-width or sparse container with implicit zeros for direct access to B0 and Bi alone. Validate every block < Q, size and format consistency. Small GEO values have zero upper blocks. Never regenerate the other 409 pages to read page 203.

## Acceptance before freezing the format

Test 0, N−1, N, floor and depth boundaries, canonical serialization, repeated characters, full-text inversion, expired aliases, corrupted imports and offline reading. Compare native Rust, WASM and two browsers byte for byte. Commit versioned vectors. Changes to permutation, alphabet or byte order require a new version while retaining support for older versions.
