"""Compare the C++ AstroMath (via UAstroLibrary) with the web atlas reference (tests/astro_reference.json)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json
import unreal
from ue_common import *

ref = json.loads((UNREAL_DIR / "tests" / "astro_reference.json").read_text())
worst_planet = worst_moon = 0.0
for row in ref:
    for pid, p in row["planets"].items():
        v = unreal.AstroLibrary.planet_position_au(pid, row["jd"])
        worst_planet = max(worst_planet, max(abs(v.x - p[0]), abs(v.y - p[1]), abs(v.z - p[2])))
    m = unreal.AstroLibrary.moon_geocentric_km(row["jd"])
    worst_moon = max(worst_moon, max(abs(m.x - row["moon"][0]), abs(m.y - row["moon"][1]), abs(m.z - row["moon"][2])))
log(f"astro check: planets max |Δ| = {worst_planet:.3e} AU, Moon max |Δ| = {worst_moon:.3e} km")
if worst_planet > 1e-9 or worst_moon > 1e-3:
    raise SystemExit("astro check FAILED")
log("astro check OK")
