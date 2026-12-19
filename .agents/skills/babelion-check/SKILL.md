---
name: babelion-check
description: Check Babelion changes affecting addresses, design or reference documents.
---

1. Read the diff and locate the relevant contract in PRODUCT.md and docs/CORE.md.
2. Run python3 scripts/check_docs.py from the root. For CSS changes, compare components, colors and focus states with DESIGN.md.
3. For parser changes, check zero aliases, the first book, overflow and the partial final room. Compare vectors with application tests when available.
4. Report discrepancies by file and provide a reproduction test. Distinguish proofs, miniature tests and assumptions.
