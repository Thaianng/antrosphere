"""Generate independent audit fixtures, never importing the application's BaZi implementation.

Optional audit-only dependencies (not browser dependencies):
  python -m pip install --target out/bazi-audit/python --no-deps skyfield==1.55 jplephem==2.24 sgp4==2.27
  python scripts/bazi-reference.py
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sys
import urllib.request
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / "out/bazi-audit"
WORK.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(WORK / "python"))
import numpy as np
import skyfield
from skyfield.api import load, load_file
from skyfield.framelib import ecliptic_frame


def fetch(url, target):
    if not target.exists():
        with urllib.request.urlopen(url, timeout=60) as response:
            target.write_bytes(response.read())
    return target.read_bytes()


kernel_url = "https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp"
kernel_path = WORK / "de440s.bsp"
kernel = fetch(kernel_url, kernel_path)
ephem = load_file(str(kernel_path))
earth, sun = ephem["earth"], ephem["sun"]
ts = load.timescale(builtin=True)
# Month-opening Jie only. Seeds are civil dates, independent of the app or lunar-typescript.
indices = [19, 21, 23, 1, 3, 5, 7, 9, 11, 13, 15, 17]
seed_days = [5, 4, 5, 5, 5, 5, 7, 7, 7, 8, 7, 7]
years = np.repeat(np.arange(1900, 2100), 12)
months = np.tile(np.arange(1, 13), 200)
targets = np.tile(np.array(indices) * 15, 200)
jd = ts.utc(years, months, np.tile(seed_days, 200), 12).tt
for iteration in range(8):
    t = ts.tt_jd(jd)
    longitude = earth.at(t).observe(sun).apparent().frame_latlon(ecliptic_frame)[1].degrees
    error = (targets - longitude + 180) % 360 - 180
    jd = jd + error / 0.98564736
    print(f"JPL roots: iteration {iteration + 1}, max longitude residual {np.max(np.abs(error)):.12f} degrees", flush=True)
assert np.max(np.abs(error)) < 1e-8, "JPL longitude solver did not converge"
t = ts.tt_jd(jd)
terms = []
for i in range(len(years)):
    # Keep both time scales: pre-1972 UTC is proleptic; distant-future UTC leap seconds are unknown.
    terms.append([int(years[i]), indices[i % 12], round(float(jd[i]), 10), round(float((t.ut1[i] - 2440587.5) * 86400000), 3), round(t[i].utc_datetime().timestamp() * 1000, 3)])

# An independent apparent-solar-clock reference, evaluated each month across the birth-year range.
t = ts.utc(years, months, 15, 12)
ra = earth.at(t).observe(sun).apparent().radec(epoch="date")[0].hours
apparent_minutes = ((t.gast - ra + 12) % 24) * 60
mean_minutes = ((t.ut1 + 0.5) % 1) * 1440
eot = (apparent_minutes - mean_minutes + 720) % 1440 - 720
solar_clock = [[int(years[i]), int(months[i]), round(float(eot[i]), 9)] for i in range(len(years))]


def hko_year(year):
    url = f"https://www.hko.gov.hk/en/gts/astronomy/data/files/24SolarTerms_{year}.xml"
    raw = fetch(url, WORK / f"hko-terms-{year}.xml")
    tree = ET.fromstring(raw)
    rows = []
    for i, node in enumerate(tree.findall("Data")):
        if i % 2:
            continue
        month, day = int(node.findtext("M")), int(node.findtext("D"))
        hour, minute = map(int, node.findtext("hm").split(":"))
        dt = datetime(year, month, day, hour, minute, tzinfo=timezone.utc)
        rows.append([year, indices[i // 2], int(dt.timestamp() * 1000) - 8 * 3600000])
    assert len(rows) == 12, (year, len(rows))
    return {"year": year, "url": url, "sha256": hashlib.sha256(raw).hexdigest(), "rows": rows}


with ThreadPoolExecutor(max_workers=4) as pool:
    hko = list(pool.map(hko_year, [2024, 2025, 2026, 2027, 2028]))

result = {
    "provenance": {
        "generator": "scripts/bazi-reference.py (independent of application and lunar-typescript)",
        "skyfield": skyfield.__version__,
        "kernelUrl": kernel_url,
        "kernelSha256": hashlib.sha256(kernel).hexdigest(),
        "solarTermMethod": "Geocentric apparent solar longitude, true ecliptic/equinox of date; Newton roots in TT; DE440s + Skyfield IAU frame",
        "termColumns": ["year", "termIndexFromVernalEquinox", "TT Julian day", "UT1 epoch milliseconds (Skyfield Delta T)", "UTC epoch milliseconds (proleptic before 1972, no future leap seconds assumed)"],
        "eotColumns": ["year", "month (15th at 12:00 UTC)", "equation of time in minutes: apparent Greenwich solar time minus UT1 clock"],
        "hkoResolution": "Published to whole minutes; compare against its rounding precision, not exact seconds",
        "daySource": "https://www.hko.gov.hk/en/gts/astron2026/files/2026cal02.pdf",
        "daySourceMethod": "Visually transcribed from official monthly calendar, whose PDF uses vector outlines rather than extractable text",
    },
    "hko": hko,
    "dayAnchors": [["2026-02-01", "丙午"], ["2026-02-04", "己酉"], ["2026-02-09", "甲寅"], ["2026-02-16", "辛酉"], ["2026-02-17", "壬戌"], ["2026-02-28", "癸酉"]],
    "jplTerms": terms,
    "jplEquationOfTime": solar_clock,
}
destination = WORK / "reference.json"
destination.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf8")
print(f"Wrote {destination}: {len(terms)} JPL roots, {len(solar_clock)} solar-clock references, {sum(len(y['rows']) for y in hko)} HKO terms", flush=True)
