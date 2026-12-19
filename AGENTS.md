# Babelion • Repository instructions

Read [CODEX.md](CODEX.md) for current status, [PRODUCT.md](PRODUCT.md) for requirements and [ROADMAP.md](ROADMAP.md) for acceptance criteria. For engine work, read [CORE](docs/CORE.md). For UI work, read [DESIGN.md](DESIGN.md), tokens.css and globals.css.

## Stack and conventions

Write repository documentation, comments and identifiers in English. Reply in the user's language. Use strict TypeScript and Three.js for the client, shared Rust and WASM for text, and Tokio and Axum for the node. Keep conversion functions independent of rendering and networking. Never convert GEO values to JavaScript Number or use a hash to reverse a book. Preserve local reading, version compatibility and the `::` symbol.

## Setup and verification

- Inspect `git status --short` and existing manifests. The client lives in `client/`. Check ROADMAP.md for the current stage.
- Run `python3 scripts/check_docs.py` at the repository root with Python 3.11+. After design changes, run the [linter](https://design.dev/ai/design-md-linter/) again on DESIGN.md alone.
- Once a Cargo workspace exists, run `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings` and `cargo test --workspace`. For the client, use declared scripts and the package manager indicated by the lockfile.
- Deliver focused changes, regression tests and a summary of checks run or blocked. Update CODEX.md after each milestone. Keep secrets, chat history and player keys out of the repository.

## Specialists

See [SKILLS.md](SKILLS.md). Review profiles are optional. When delegation is requested, define the scope and consolidate findings before changing contracts.

## Lightweight implementation

- Prefer existing code, platform APIs and the smallest readable change that meets the contract. Remove dead work. Keep validation, accessibility and deterministic behavior.
- Compare production gzip bytes, runtime allocations and frame cost for client changes. For protocol changes, count both payload and framed bytes. Record the baseline and conditions. Source line count is not a size metric.
- Justify new runtime dependencies with measured benefits. Keep test tools out of the shipped client.
- Run the client tests and build. Run `npm run test:mutation` in `client/` for changes to covered logic. Review survivors and timeouts, add meaningful regressions, and explain equivalent mutations. Preserve the ordinary tests.

## Branch lifecycle

Use one branch per step as specified in ROADMAP.md. Keep `docs/babelion` for parallel documentation. Record changes, validation and remaining work in ROADMAP.md and CODEX.md. After the applicable acceptance checks pass, integrate into `main`, verify the pushed commit and tags, then delete the merged step branch locally and remotely. Preserve unmerged work and the documentation branch.
