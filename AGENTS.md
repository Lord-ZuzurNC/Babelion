# Babelion • Repository instructions

Read [CODEX.md](CODEX.md) for current status, [PRODUCT.md](PRODUCT.md) for requirements and [ROADMAP.md](ROADMAP.md) for acceptance criteria. For engine work, read [CORE](docs/CORE.md). For UI work, read [DESIGN.md](DESIGN.md), tokens.css and globals.css.

## Stack and conventions

Write repository documentation, comments and identifiers in English. Reply in the user's language. Use strict TypeScript and Three.js for the client, shared Rust and WASM for text, and Tokio and Axum for the node. Keep conversion functions independent of rendering and networking. Never convert GEO values to JavaScript Number or use a hash to reverse a book. Preserve local reading, version compatibility and the `::` symbol.

## Setup and verification

- Inspect `git status --short` and existing manifests. This documentation package does not yet include a client or server.
- Run `python3 scripts/check_docs.py` at the repository root with Python 3.11+. After design changes, run the [linter](https://design.dev/ai/design-md-linter/) again on DESIGN.md alone.
- Once a Cargo workspace exists, run `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings` and `cargo test --workspace`. For the client, use declared scripts and the package manager indicated by the lockfile.
- Deliver focused changes, regression tests and a summary of checks run or blocked. Update CODEX.md after each milestone. Keep secrets, chat history and player keys out of the repository.

## Specialists

See [SKILLS.md](SKILLS.md). Review profiles are optional. When delegation is requested, define the scope and consolidate findings before changing contracts.
