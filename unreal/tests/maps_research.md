# Global surface maps from real spacecraft data: research notes (2026-11-19)

All delivered maps are in `source/maps_dl/<id>/T_<id>.png`, and every entry is listed in `tests/maps_manifest.json`. Nothing in `source/universe` was touched. The scripts are in `source/maps_dl/_scripts/`; the check previews (feature positions circled) are in `source/maps_dl/_preview/<id>_check.jpg`. `sheet_delivered.jpg` shows all the maps on one sheet.

Trust tags:
- **[src]**: read in the product label, README or file header.
- **[calc]**: computed here.
- **[summary]**: from a search-result summary or a secondary page. Many NASA and USGS product pages time out or return 403, so some facts come only from summaries.
- **[unverified]**: not checked.

## Output convention and method

All maps share one convention:
- equirectangular projection
- planetocentric latitude
- east-positive longitude
- left edge −180 E, centre 0, top +90 N

How the maps were made:
- **Source direction.** I checked every source to confirm that east increases to the right. For each body I placed gazetteer features on the result. The positions come from the USGS nomenclature KMZ (`_nomen/`, east longitudes) [src].
- **Downsampling.** Maps are area-averaged with PIL BOX. No-data pixels are excluded by normalised convolution [calc].
- **Upsampling.** Lanczos is used only when needed and never above 2×. The one exception is Titan's 4 km base at 2.03×; on 74.5 % of its area that base is overlaid with 450 m detail.
- **Rolling to the −180 edge.** The longitude roll is applied after resizing, as an exact whole number of pixels.
- **Gaps.** Unimaged areas are filled with the flat mean of the imaged pixels, or with the zonal mean for giant planets. No structure is invented. `coverage_real` is the area-weighted (cos lat) fraction of real imagery [calc].
- **Bands.** Greyscale is the default. For Schenk colour maps I took the 568 nm channel. For colour sources I used Rec.709 luma, computed in linear light for SVS and Ames products.

## Per body (task priority order)

### Titan: `T_titan.png` 8192, near-IR surface map
- **Visible light.** Titan's surface is invisible in visible light; it is a uniform orange haze. The current flat orange map is physically right for the visible view [summary]. This map is the Cassini ISS 938 nm methane-window surface map, so it should be used under the haze or as a labelled "surface (938 nm)" view.
- **Sources** [src]:
  - Base: USGS PIA19658 4 km global mosaic, 4040×2020, 0..360 E.
  - Detail: USGS Titan ISS globe 65S–45N 450 m average mosaic, 36000×11001 at 0.01°, top edge 45.008 N.
- **Blend** [calc]:
  - The detail was fitted to the base with gain 0.715 and offset 28.1.
  - Output = base low-pass (1/64 scale) + detail high-pass, using a feathered weight. This removed a seam at 45 N.
  - Detail is excluded south of 48 S between 60 and 180 E, where it shows south-polar cloud.
- **Meridian check.** Menrva, Sinlap, Selk and Kraken Mare sit on their marks. The Ontario Lacus mark is about 7° from the lake's centre but still inside the lake.
- **Rejected:**
  - Cassini SAR mosaics: radar, and patchy.
  - VIMS-based maps (Seignovert et al.): not visible light, and a licence I did not check [unverified].

### Phobos: `T_phobos.png` 8192
- **Source:** USGS Viking global mosaic, 40 ppd, DLR control network, −180..180 E [src].
- **Check:** Stickney appears at −51.7 E, 0.3 N, against the gazetteer's −49 E, 1 N. The 3° offset is well within the 9 km crater.
- **Rejected:** Mars Express SRC 16 ppd, which is lower resolution [calc].
- **Shading:** the mosaic has baked shading from mixed illumination.

### Deimos: `T_deimos.png` 4096, meridian UNVERIFIED
- **Source:** P. Stooke's cylindrical map, built from Viking images, served by USGS (`wms_basemaps/Deimos`). It is 3600×1800 and starts at 0 E per its world file [src]. It was upsampled 1.14×.
- **Licence:** unclear. Solarviews calls it public domain but has its own site copyright [summary]. Flag this before shipping.
- **Meridian:** not verified. Only tiny craters are named (Voltaire, Swift), and cross-correlating with the current map was inconclusive. A mirror error is possible.
- **Alternatives:** the NASA 3D Resources "Mars – Deimos" texture, which looks like the same data [summary]. No USGS controlled Deimos mosaic exists [summary].

### Umbriel, Ariel, Titania, Oberon, Miranda: 2048 each
- **Source:** JPL Solar System Simulator maps `ura{1..5}vuu2.tif`, 1440×720, centred on 0 E. These are the USGS (T. Becker) Voyager 2 mosaics [summary]. I upsampled them 1.42×.
- **Coverage:** Voyager 2 saw only the southern hemispheres. `coverage_real` is 0.32–0.40; the north is filled with the flat mean.
- **Checks:**
  - Umbriel: Wunda ✓
  - Titania: Gertrude, Ursula, Messina ✓
  - Oberon: Hamlet, Othello ✓
  - Miranda: Arden, Elsinore, Inverness ✓
  - Ariel: Kachina and Laica are plausible
- **No better public source exists.** The NASA 3D Resources maps carry the same data, and Ariel's is missing. A new USGS Uranian-satellite mosaic is in progress [summary]. The current app maps use the same data in colour, so these are not a resolution gain. They are greyscale with an honest fill.

### Galilean moons: 8192 each, USGS Voyager + Galileo SSI mosaics [src]
| Moon | Resolution | Coverage | Features checked ✓ |
|---|---|---|---|
| Io | 1 km | 1.0 | Loki, Pele, Prometheus, Tvashtar |
| Europa | 500 m | 0.995 | Pwyll, Conamara, Callanish |
| Ganymede | 1 km | 0.996 | Tros, Osiris, Galileo Regio |
| Callisto | 1 km | 0.991 | Valhalla, Asgard |

- Resolution varies by region; these are patchy mosaics.
- **Rejected:** Bland et al. 2021 Europa products, which are 92 separate observation mosaics rather than a global map [src XML].

### Saturnian mid-size moons: 8192 each, Schenk/LPI 2014 colour maps
- **Source:** Mimas PIA18437, Enceladus PIA18435, Tethys PIA18439, Dione PIA18434, Rhea PIA18438, Iapetus PIA18436. Each is IR–G–UV with the left edge at 0 E. I used the G channel (568 nm) [summary].
- **Why not DLR/USGS:** the DLR/USGS Cassini mosaics flatten albedo and include relief shading. This matters most for Iapetus, where Cassini Regio must stay dark, and for the leading/trailing dichotomy on Tethys and Dione. I compared both visually.
- **Clean-up:** I fixed 1–3 px dark frame lines with `clean_edges` and the 0/360 brightness step with `fix_seam`. Rhea keeps one slightly bright column.
- **Resolution [calc]:** Mimas 196 m (6356 px wide, upsampled 1.29×), Enceladus 99 m, Tethys 248 m, Dione 250 m, Rhea 399 m, Iapetus 393 m.
- **Checks:**
  - Mimas: Herschel ✓
  - Enceladus: Ali Baba, Samarkand ✓
  - Tethys: Odysseus, Penelope ✓
  - Dione: Creusa, Aeneas ✓, and the wispy terrain is near +90 E (trailing side) ✓
  - Rhea: Inktomi ✓
  - Iapetus: Cassini Regio is centred near −90 E (leading side) ✓, Engelier ✓
- **Caveat:** the polar caps are the mosaics' own smooth low-resolution fill. Coverage 1.0 only means there are no no-data pixels [unverified fraction].
- **Location:** the full-resolution PIA TIFFs moved to `assets.science.nasa.gov/.../photojournal/pia/pia18/pia184xx/PIA184xx.tif`. The old Photojournal JPEG links redirect to HTML.
- **Rejected:** PIA11116, an older Iapetus map.

### Giant planets: Hubble OPAL (Simon, Wong et al., CC BY 4.0 [summary])
| Planet | OPAL map | Filters | Output | Coverage |
|---|---|---|---|---|
| Jupiter | 2025a (cycle 32) | F631N/F502N/F467M | 4096 | 0.983 |
| Saturn | 2026a (cycle 33) | F631N/F502N/F467M | 2048 | 0.807 (north of 66.7 N hidden) |
| Uranus | 2026a (cycle 34) | F657N/F547M/F467M | 1024 | 0.486 (north only; south dark in 2026) |
| Neptune | 2026a (cycle 33) | F657N/F547M/F467M | 1024 | 0.895 (north of ~53 N unseen) |

- **Calibration:**
  - The FITS maps were converted to I/F with the README scale factors [src]. Minnaert limb correction was already applied by OPAL [src].
  - For Jupiter and Saturn, green was interpolated to 550 nm between 502 and 631 nm, which removed a pink cast.
  - One global exposure maps the 99.8th percentile to white, then sRGB encoding is applied.
  - The result is a sunlight-normalised reflectance approximation, not CIE true colour [calc]. The absolute level should come from the app's measured colours.
- **Geometry** [src README]:
  - FITS row 0 is north.
  - The left edge is 0 W with W decreasing to the right, so east runs to the right. Uranus (cycle 34) is mirrored and is flipped here.
  - Latitudes are planetographic and were converted to planetocentric.
  - The Great Red Spot sits at −22° and about 36 E (324 W System III). The GRS drifts, so the map is valid for its date.
- **Fixes:**
  - The limb masks were eroded by 3° (Jupiter), 5° (Saturn) and 10° (Uranus, Neptune).
  - Data are faded into the fill over 2–4° so there is no jagged edge.
  - Gaps use the zonal mean: interior gaps are interpolated, and polar caps take the mean of the 3° next to the edge.
  - For Uranus and Neptune, the colour ratio is smoothed over 4° while luminance stays per pixel, because filter-timing misregistration produced green and purple fringes around clouds. Faint dark halos remain around a few Neptune clouds at 40–50 N.
- **Saturn colour:** high latitudes look lavender. This may be real seasonal haze or exaggerated by the 3-filter approximation [unverified].
- **Rejected:**
  - Cassini 2000 Jupiter map (USGS copy has axes and labels; older).
  - USGS `saturn.tif` (a figure).
  - USGS Uranus/Neptune 520° JPGs (older OPAL renderings).
  - Solar System Scope maps, which are art. The current Neptune map shows the 1989 Great Dark Spot, which has dissipated.

### Pluto (8192, coverage 0.77) and Charon (8192, coverage 0.74)
- **Source:** USGS New Horizons 300 m mosaics, July 2017 [src].
- **Checks:** Sputnik Planitia straddles the ±180 edge as expected; Burney and Tombaugh Regio ✓; Charon's Mordor Macula ✓.
- **Fill:** the unseen south is a flat mean. The current maps invent a blurred south.

### Triton: 8192, coverage 0.67
- **Source:** USGS Voyager 2 colour mosaic ("GlobalFill"), 600 m, converted to luma.
- **Fill:** the product's own grey fill was treated as no-data and replaced by the flat mean (156 DN).
- **Checks:** Leviathan Patera, Ruach Planitia and Mahilani are plausible.
- **Rejected:** the orthographic clear-channel cube, which is not a global map.

### Ceres: 8192, coverage 0.96
- **Source:** DLR Dawn FC HAMO mosaic, 59 ppd (140 m).
- **Checks:** Occator, Kerwan, Ahuna ✓.
- **Problem:** topographic shading dominates, so lighting is doubled when the map is used on the shape model. I found no public low-incidence albedo global map.

### Vesta: 8192, coverage 0.99
- **Source:** DLR Dawn FC "iau" global mosaic, 62 m [calc]. Values 0 and 1 (polar night) were treated as no-data.
- **Coordinates:** the map is in the Claudia Double-Prime system, the same as the app's shape (W0 = 285.39, `tests/shapes_manifest.json`). Marcia and Calpurnia ✓.
- **Rejected:** Dawn-Claudia system products (offset by about 150°) [summary].

### Mercury: `T_mercury.png` 8192 albedo, plus `T_mercury_bdr_shaded.png` 16384
- **Primary:** USGS/ACT MDIS MD3 3-colour basemap, 64 ppd (665 m), 749 nm band. The band order R, G, B = 996, 749, 433 nm is from a summary [summary]. The map is photometrically normalised and shows albedo units and ray systems.
  - Checks: Hun Kal, Kuiper, Debussy, Hokusai, Nathair Facula and Caloris all on their marks.
  - Coverage 0.9985.
- **Alternative:** the 256 ppd BDR mosaic, read from its 1.42 GB `.ovr` overview at 46080 px. It is sharp, but it is a moderate-incidence morphology basemap with baked shading. Use it only as a labelled detail toggle.
- **Rejected:** the LOI low-incidence 166 m/256 ppd mosaic. It would be the best product, but it is 3.2–4.2 GB with no overviews (over the 2 GB limit) [src]. The Enhanced-colour mosaic was also rejected (false colour).
- **Open question:** whether the 8-bit stretch is linear [unverified].

### Moon: `T_moon.png` 16384 (plus `T_moon_color.png` 8192)
- **Source:** NASA SVS CGI Moon Kit (SVS 4720), `lroc_color_16bit_srgb_16k.tif` [summary]. It is LROC WAC Hapke-normalised 643/566/415 nm colour, so it has no shading. WAC covers 70N–70S, which is 94 % of the area [calc]; the poles come from LOLA albedo.
- **Conversion:** linear-light luminance, then sRGB encoding.
- **Checks:** Crisium and Tycho ✓.
- **Brightness:** the exposure is relative (linear mean 0.51).
- **Rejected:** the LROC WAC 100 m morphology mosaic (low sun, 6 GB).

### Mars: `T_mars.png` 16384 (plus `T_mars_color.png` 8192)
- **Source:** Viking MDIM 2.1 recoloured by NASA Ames. Overview level 1 (46080 px) was read by HTTP range requests; 151 MB was fetched [calc]. Output is luminance in linear light.
- **Checks:** Olympus Mons, Airy-0 (0 E), Syrtis Major and Hellas ✓.
- **Problems:** seasonal frost is baked into Hellas (bright), and the polar caps show seasonal extents.
- **Rejected:** MDIM 2.1 greyscale (albedo removed) and the 3.3 GB palette TIFF.

### Venus: recommendation, uniform cloud deck
- **Visible light:** Venus is a near-featureless cloud deck. The UV markings in the current SSS "atmosphere" map are invisible to the eye.
- **Recommendation:** render the visible planet untextured, using the measured spectral colour and a phase curve.
- **Radar map:** `T_venus_surface_radar.png` (Magellan C3-MDIR SAR, 2025 m, coverage 0.97) is radar backscatter at 12.6 cm, not light. Offer it only as a labelled "surface (radar)" toggle.
- **Checks:** Maxwell Montes, Alpha Regio and Aphrodite Terra ✓.

## Open problems
1. **Deimos:** east/west direction unverified and licence unclear.
2. **Baked shading:** Ceres, Vesta, Phobos, Deimos, the Schenk polar regions and the Mercury BDR alternative all contain baked shading. This doubles lighting on shape models.
3. **Relative levels:** every 8-bit map is relative. Absolute albedo and colour should come from the app's photometry and colour tables.
4. **Giant planets:** these are snapshots in time (2025–2026). Uranus's south and Saturn and Neptune's high north are fill.
5. **Titan:** the base is upsampled 2.03×, marginally over the 2× limit.
6. **Disk use:** raw downloads in `maps_dl` total about 7.5 GB. The largest folders are mercury (2.1 GB, including the 1.42 GB BDR overview and the 0.71 GB MD3 file), moon (1 GB) and mars (0.78 GB, a rejected greyscale COG that can be deleted).
