# Mercury north pole: DEM, permanent shadow, radar-bright ice

Researched 2026-11-22. I checked every URL below with HTTP HEAD (200 OK) and downloaded all of them into `source/mercury_dl/`. The heights and masks were checked by reading the files.

## 1. Digital elevation models

### A. Recommended: PGDA "Mercury North Polar Topography" (Barker et al. 2021, improved MLA)
Product page: https://pgda.gsfc.nasa.gov/products/87 (curator E. Mazarico, NASA GSFC). These maps are better than the 2016/2017 PDS release; the PDS DR15/16 grid has track-to-track glitches.

| File | URL | Size | Downloaded |
|---|---|---|---|
| HDEM_65N250M.tif (heights) | https://pgda.gsfc.nasa.gov/data/MercuryDEMs/HDEM_65N250M.tif | 272,257,389 B | `source/mercury_dl/pgda_barker2021/HDEM_65N250M.tif` |
| HDEC_65N250M.tif (MLA shots per pixel) | https://pgda.gsfc.nasa.gov/data/MercuryDEMs/HDEC_65N250M.tif | 15,303,387 B | `source/mercury_dl/pgda_barker2021/HDEC_65N250M.tif` |
| HDEM_55N500M.tif (55–90°N, 500 m) | https://pgda.gsfc.nasa.gov/data/MercuryDEMs/HDEM_55N500M.tif | 138,636,382 B | not downloaded |
| HDEC_55N500M.tif | https://pgda.gsfc.nasa.gov/data/MercuryDEMs/HDEC_55N500M.tif | 11,734,047 B | not downloaded |
| SPICE PCK for the updated frame | https://pgda.gsfc.nasa.gov/data/MercuryDEMs/pck00010_msgr_v23.tpc | – | not downloaded |

**Format and projection** (read from the GeoTIFF tags):
- Size: 8600 × 8600, float32, deflate compression, 7 overview levels (COG-usable), NoData = NaN. Heights are in metres.
- Projection: polar stereographic, spherical, R = 2,439,400 m, centred at 90°N / 0°E, scale factor 1 (true at the pole), 250 m/px.
- Tiepoint: upper-left corner at x = −1,075,000 m, y = +1,075,000 m. That covers ±1075 km, about 65°N at the edges.
- Projection formulas:
  - x = 2R·tan((90−lat)/2)·sin(lon)
  - y = −2R·tan((90−lat)/2)·cos(lon)
  - col = (x + 1,075,000)/250 − 0.5
  - row = (1,075,000 − y)/250 − 0.5 (0-based pixel centres)
- Values range from −5651 to +3010 m. The history tag says the 2440-km grid was shifted by +0.6 km to sit on the 2439.4 km datum.
- Frame: the updated MESSENGER frame (Bertone et al. 2021), using the kernel above.

**Citations:**
- Barker M.K. et al. 2021, PSS 203, 105119, doi:10.1016/j.pss.2020.105119
- Bertone S. et al. 2021, JGR Planets 126, e2020JE006683
- Hamill C.D. et al. 2020, PSJ 1, 57
- Barker et al. 2022, PSJ 3, 188

**Licence:** no explicit licence stated. NASA GSFC data, freely downloadable; cite the papers above.

### B. Official PDS archive: MLA GDR v2 (MESS-E/V/H-MLA-4-GDR-V2.0, volume MESSMLA_2101, release 2017-05-12)
Base URL: https://pds-geosciences.wustl.edu/MESSENGER/mess-e_v_h-mla-3_4-cdr_rdr-data-v2/messmla_2101/gdr/

| File | Size | Downloaded |
|---|---|---|
| img/hdem_75n_250m.img | 52,428,800 B | `source/mercury_dl/pds_mla_gdr/hdem_75n_250m.img` |
| img/hdem_75n_250m.lbl | 4,503 B | yes |
| img/hdem_75n_250m.xml | 10,721 B | yes |
| jp2/hdem_75n_250m.jp2 (+ `_jp2.lbl`, `_aux.xml`) | 19,537,626 B | not needed |

**Format and projection:**
- Size: 5120 × 5120, LSB int16. Height = DN × 0.5 m, relative to OFFSET 2,439,400 m (per the label).
- Projection: polar stereographic, spherical, R = 2439.4 km, 250 m/px true at the pole, centre 90°N / 0°E, 75°N to the pole.
- Pixel ↔ lat/lon (from catalog/DSMAP_POLAR.CAT, 1-based I = sample, J = line):
  - X = (I − N/2 − 0.5)·250, Y = (J − N/2 − 0.5)·250
  - lon = atan2(X, Y), lat = 90 − 2·atan(0.5·√(X²+Y²)/2439400)
  - Lon 0° points down the image and 90°E points right.
- Licence: PDS, NASA public data (no restrictions; cite Smith/Zuber/Neumann MLA team).

**Datum warning:** the two DEMs disagree by a constant ~597 m. Kandinsky's floor is −3954 m in PDS and −3357 m in PGDA, and its rim ring is −1715 m and −1117 m. The absolute radius is the same (2436.04 km) only if the PDS data are really referenced to 2440 km despite the 2016 label change to 2439.4 km. **Use PGDA and its stated 2439.4 km datum.** Relative heights and depths agree to within a few metres.

### C. Illumination and permanent shadow
- **No north-pole-wide PSR raster is published as a download.** Deutsch et al. 2016 (Icarus 280, doi:10.1016/j.icarus.2016.06.015; NTRS 20160008397) mapped shadow over 65–90°N from MDIS images and MLA illumination modelling. They found all radar-bright deposits in craters ≥ 6 km lie in shadow by both methods. The paper is in `source/mercury_dl/papers/deutsch2016_ntrs.pdf`, but only as figures.
- **Prokofiev PSR package (Barker et al. 2022, PSJ 3, 188, doi:10.3847/PSJ/ac7d5a)**, from https://pgda.gsfc.nasa.gov/products/85:
  - Raw layers: https://pgda.gsfc.nasa.gov/data/Barker_Prokofiev/Barker_Prokofiev_raw.zip (43,044,279 B; downloaded and unzipped to `source/mercury_dl/pgda_barker2022_prokofiev/raw/`).
  - Full stack: `Barker_Prokofiev_stack_125mpp.cub` (53 MB, not downloaded).
  - Coverage: 83.5–87°N, 40–83°E, polar stereographic at 125 m/px (R = 2440 km in these GeoTIFFs).
  - Layers:
    - SfS DEM (km)
    - slope and azimuth
    - **maximum incident solar flux** (`maxincflx_1h_Prokofiev_SfS.tif`, 1080², 0 to 10,315 W/m²). **Flux = 0 is the PSR mask**; it covers 12.2% of the tile.
    - Tmax / Tav / Tmin
    - depths at which ice, sulfur, anthracene and coronene are stable
    - 6 MDIS WAC images and 2 simulated MDIS frames
- **Whole-pole Arecibo radar map.** This is a bonus inside that zip: `radar3b.map2.4rms.cub` (ISIS3 cube).
  - 2904², float32, tiled 484², data at byte 65537 (1-based).
  - Polar stereographic, R = 2439.7 km, 287.575 m/px, upper-left corner (−417,558.89, +417,558.89) m, 80.2–90°N.
  - This gives real radar-bright outlines for all north-polar craters. Use a threshold, e.g. above the 99th percentile (0.066).
  - Source: probably Harmon et al. 2011, Icarus 211, 37 (Arecibo 1999–2005); the zip does not say, so confirm in Barker et al. 2022.
- **Chabot et al. radar-bright outlines:** no public vector file found. Use the radar cube above instead.

## 2. Chosen crater: **Kandinsky**

| Property | Value | Source |
|---|---|---|
| Centre | **87.90°N, 79.90°E** (planetocentric, +East) | USGS Gazetteer of Planetary Nomenclature, Feature 15022 (listed as 280.10°W in +West 0–360) |
| | Wikipedia gives "281.22°E". That is the Gazetteer's second +West value (= 78.78°E), mislabelled. The DEM confirms the deep crater is at ~80°E (at 281°E there is only a 0.3-km dip) | checked against the DEM here |
| Diameter | 60 km (Gazetteer); 62 km (Neumann et al. 2013, Science 339, 296, "formerly J") | |
| Named | IAU, 2012-08-06, after Wassily Kandinsky | Gazetteer |
| Floor elevation | −3.83 km median, −3.95 km lowest at the PDS datum (−3.23 / −3.36 km PGDA) | [measured here, MLA 250 m] |
| Depth | rim ring (0.9–1.15 R) median to floor lowest point: **2.24 km**; highest rim to floor: **2.8 km** (both DEMs) | [measured here] |
| Radar-bright | Floor reflectance mean 0.061 vs 0.004 outside (15×); 92% of floor pixels (r < 0.7 R) above the map's 95th percentile | Harmon et al. 2011 radar cube, checked here; Wikipedia/PIA19411 |
| Permanent shadow | "Much of the floor is in permanent shadow" (Harmon 2011; Deutsch et al. 2016 maps). My horizon ray-cast on the MLA DEM gives **~47% of the 60-km disk (~1340 km²) in permanent shadow**, on the floor's south side | ray-cast here |
| Imaged ice | Chabot et al. 2014, Geology 42, 1051 (doi:10.1130/G35916.1): MDIS WAC images through scattered light show Kandinsky's floor; it is less cratered than the others, suggesting a young surface/deposit | |

**How the PSR mask was computed:**
- Sun at declination 0. Mercury's obliquity is ~0.03°.
- The Sun's angular radius is 0.867° at perihelion, its maximum.
- I cast 120 hour-angle rays every 3°, out to 80 km, with curvature drop d²/2R, on the PDS 250 m DEM.
- A pixel counts as PSR if the horizon is above the Sun's top limb at every hour angle.

**Output:** `tests/mercury_kandinsky_psr_250m.png`
- 361 × 361 pixels; white = permanent shadow.
- It is a window of the PDS `hdem_75n_250m.img`: 0-based lines 2442–2802 and samples 2732–3092 (same polar stereographic grid, 250 m/px), centred on the Gazetteer centre.
- Isolated white specks outside the crater are DEM noise or gaps. Use only the crater interior.
- Treat the mask as approximate (±1 px rim edges). It is not a published product.

**Why not the others:**
- Prokofiev (~112 km) is outside the 20–100 km range. It does have the only published per-crater illumination/temperature data (above), so use it if a bigger crater is fine.
- Tolkien (~50 km) and Chesterton (~37 km) are also deep (1.7–2.1 km) and lie at 88.5–88.8°N, but Kandinsky has the strongest documented radar signal of the three, plus MDIS imaging.

## 3. Reference imagery
- NASA PIA19411 "Water Ice on Mercury" (MDIS mosaic with radar-bright areas in yellow): https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia19/pia19411/PIA19411.jpg
- NASA SVS 30341, "Mercury's Permanently Shadowed Polar Craters": https://svs.gsfc.nasa.gov/30341

## Verification notes
- These were read from files or pages: URLs and sizes (HEAD), PDS label, DSMAP_POLAR.CAT, GeoTIFF tags, Gazetteer coordinates, Prokofiev readme, and the radar cube label.
- These were measured here: depth, floor heights, radar contrast and the PSR fraction.
- These come from secondary citations and were not opened: the journal volume/page/DOI for Chabot 2014, Neumann 2013 and Barker 2021.
