"""Run with system Python: a unit UV sphere as OBJ (radius 100 = 1 m in Unreal units), fine enough that the limb
stays smooth from low orbit (512 segments: the facet sagitta is ~120 m on Earth). UVs are equirectangular with the
seam vertices duplicated. OBJ (x, y, z) is the geographic frame (x → 0°/0°, y → 90°E, z → north); Unreal's OBJ import
flips Y only (checked with probe_sphere.py), so it lands as Unreal (x, -y, z): north +Z, east of 0° towards -Y."""
import math, sys
from pathlib import Path

LON, LAT = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (512, 256)
out = Path(__file__).resolve().parents[1] / "source" / f"SM_Sphere_{LON}.obj"
lines = []
for j in range(LAT + 1):
    phi = math.pi / 2 - math.pi * j / LAT
    for i in range(LON + 1):
        lam = 2 * math.pi * i / LON - math.pi
        x, y, z = math.cos(phi) * math.cos(lam), math.cos(phi) * math.sin(lam), math.sin(phi)
        lines.append(f"v {100*x:.6f} {100*y:.6f} {100*z:.6f}")
for j in range(LAT + 1):
    for i in range(LON + 1):
        lines.append(f"vt {i/LON:.6f} {1 - j/LAT:.6f}")
for j in range(LAT + 1):
    phi = math.pi / 2 - math.pi * j / LAT
    for i in range(LON + 1):
        lam = 2 * math.pi * i / LON - math.pi
        x, y, z = math.cos(phi) * math.cos(lam), math.cos(phi) * math.sin(lam), math.sin(phi)
        lines.append(f"vn {x:.6f} {y:.6f} {z:.6f}")
W = LON + 1
for j in range(LAT):
    for i in range(LON):
        a, b, c, d = j * W + i + 1, j * W + i + 2, (j + 1) * W + i + 2, (j + 1) * W + i + 1
        if j != 0: lines.append(f"f {a}/{a}/{a} {d}/{d}/{d} {b}/{b}/{b}")
        if j != LAT - 1: lines.append(f"f {b}/{b}/{b} {d}/{d}/{d} {c}/{c}/{c}")
out.write_text("\n".join(lines) + "\n")
print("sphere", out, LON, LAT)
