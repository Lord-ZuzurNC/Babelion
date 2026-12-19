"""Contrôles autonomes du dossier de conception. Python 3.11+."""
from pathlib import Path
import math
import re
import tomllib

root = Path(__file__).resolve().parents[1]
for path in root.rglob("*.md"):
    if any(p in path.parts for p in (".git", "node_modules", "target")):
        continue
    for target in re.findall(r"\]\(([^)]+)\)", path.read_text(encoding="utf-8")):
        if ":" not in target and not target.startswith("#"):
            assert (path.parent / target.split("#")[0]).exists(), (path, target)
for path in (root / ".codex/agents").glob("*.toml"):
    agent = tomllib.loads(path.read_text(encoding="utf-8"))
    assert agent["name"] == path.stem and agent["developer_instructions"]
for path in (root / ".agents/skills").glob("*/SKILL.md"):
    assert f"name: {path.parent.name}\n" in path.read_text(encoding="utf-8")

css = (root / "tokens.css").read_text()
design = (root / "DESIGN.md").read_text()
for name, color in re.findall(r'^  ([\w-]+): "(#[A-F0-9]{6})"', design, re.M):
    assert f"--{name}: {color};" in css
for token in re.findall(r"var\((--[\w-]+)\)", (root / "globals.css").read_text()):
    assert token + ":" in css

assert math.ceil(410 * 3200 * math.log2(29)) == 6373672
G = 2**64 - 1
for rank in (0, 31, 32, 159, 160, 639, 640, G*640-1, G*640):
    room, slot = divmod(rank, 640)
    depth, zero_geo = divmod(room, G)
    shelf, book = divmod(slot, 32)
    wall, row = divmod(shelf, 5)
    assert (depth*G + zero_geo)*640 + (wall*5 + row)*32 + book == rank
assert pow(29, 1312000, 640) != 0
# Miniature de trois pages de deux symboles ternaires, permutation illustrative.
q = 9
seen = set()
for rank in range(q**3):
    key, b, c = (rank // q**i % q for i in range(3))
    pages = ((2*key+1) % q, (b+key+1) % q, (c+key+2) % q)
    k = (pages[0]-1)*5 % q
    assert rank == k + (pages[1]-k-1) % q*q + (pages[2]-k-2) % q*q*q
    seen.add(pages)
assert len(seen) == q**3
print("OK — liens, profils, styles, bornes du rang et 729 livres miniatures.")

