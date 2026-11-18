"""Run with system Python: a flat annulus OBJ per ringed body in Data/bodies.json → source/SM_Ring_<id>.obj.
Outer radius 100 (like SM_Sphere_512, so the body's scale = outer_km · 1000), inner = 100 · inner/outer, in the body's
equator plane (z = north). u runs across the ring (0 inner → 1 outer), matching the atlas ring textures; v = 0.5."""
import json, math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SEG = 512
bodies = json.loads((ROOT / "unreal/Antrosphere/Data/bodies.json").read_text())["bodies"]
for b in bodies:
    if not b.get("rings"):
        continue
    inner, outer = b["rings"]
    r0, r1 = 100 * inner / outer, 100.0
    lines = [f"# ring of {b['id']}: {inner}–{outer} km"]
    for i in range(SEG + 1):
        a = 2 * math.pi * i / SEG
        c, s = math.cos(a), math.sin(a)
        lines += [f"v {r0 * c:.5f} {r0 * s:.5f} 0", f"v {r1 * c:.5f} {r1 * s:.5f} 0"]
    lines += ["vt 0 0.5", "vt 1 0.5", "vn 0 0 1"]
    for i in range(SEG):
        a0, a1, b0, b1 = 2 * i + 1, 2 * i + 2, 2 * i + 3, 2 * i + 4   # inner/outer at angle i, then i+1
        lines += [f"f {a0}/1/1 {a1}/2/1 {b1}/2/1", f"f {a0}/1/1 {b1}/2/1 {b0}/1/1"]
    out = ROOT / "unreal/source" / f"SM_Ring_{b['id']}.obj"
    out.write_text("\n".join(lines) + "\n")
    print("ring", b["id"], out.name, f"inner {r0:.2f}")
