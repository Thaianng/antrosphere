# Deep-sky objects: sources, method, checks

Catalogue: `tests/dso_catalog.json` (89 objects). Images: `source/dso_dl/<id>/T_dso_<id>.png`. Raw downloads and per-object
`result.json` (every intermediate number) are in `source/dso_dl/<id>/`. Scripts are in `source/dso_dl/_scripts/`. The contact sheet
(sRGB, asinh stretch, deliberately hard, so faint residuals show) is `source/dso_dl/_preview/sheet.jpg`.

Trust labels used everywhere: **[src]** read in the named catalogue or service output; **[calc]** computed here; **[summary]** from a
search-engine summary only (none used); **[unverified]** from memory.

## 1. What was reachable (2026-11-19)

| service | state | used for |
|---|---|---|
| CDS (hips2fits, VizieR, SIMBAD) | down (404) | none |
| MAST, NED | connection failed | none |
| Legacy Surveys viewer `fits-cutout` (layers `ls-dr10`, `ps1`, `sdss`) | works (rate-limits: 429/408) | all broadband images |
| NASA SkyView (`SHASSA-CC`, `H-Alpha Comp`) | works | H-alpha maps of large nebulae |
| HEASARC TAP (BINARY VOTable only) | works | RC3, Harris 2010 `globclust`, Acker 1992 `plnebulae`, `messier`, UNGC `neargalcat`, Sharpless `hiiregion` |
| HyperLEDA `fG.cgi` | works | galaxy distance moduli (mod0) |
| ESA Gaia TAP (sync and async) | works | star masks, proper-motion membership, Magellanic Cloud flux maps, V calibration (GSPC) |
| SVO filter service | works | DECam, PS1, SDSS, Gaia, Bessell B/V response curves |

DSS2 and Mellinger were not used, as the brief asked.

## 2. Method (`process.py`: galaxies, globulars, PNe, M42, M1, M78, M11)

1. **Cutout**: a Legacy viewer FITS cutout in TAN projection, north up, east left, at most 1024 px on the long side. The field
   is the D25 ellipse × 2.0 for spirals or × 3.0 for ellipticals/S0 (RC3 T ≤ −1); globulars get 8 r_h and PNe at least 4′.
   Units are nanomaggies per *native* pixel (ls 0.262″, ps1 0.25″, sdss 0.396″); × (output/native pixel)² gives nanomaggies per
   output pixel. This was checked on Gaia GSPC stars (`test_units.py`) [calc].
2. **Layer choice** (`configs.py`, `_meta/overrides.json`, with a reason for each object): DR10 removes the smooth light of large
   galaxies (M33 lost 1.0 mag, M101 0.6 mag), while SDSS DR9 frames keep it (within ±0.15 mag of RC3 for most). So SDSS is used
   for most large northern galaxies, DR10 in the south, and PS1 where neither is good.
3. **Background**: a plane (quadratic above 1°) fitted to the outer 12 % of the field, outside the protected ellipse. For SDSS
   there is also a per-row border-median offset (drift-scan strips).
4. **Foreground stars**: Gaia DR3 sources (G ≤ 19, 17.5 or 15 by field size), masked with radius r = 1630″ · 1.396^(−G) (the
   Legacy Surveys DR9 bright-star law), at least 2 FWHM. Inside the object ellipse a star is removed only if it is clearly
   foreground (parallax S/N > 5, proper motion S/N > 5, or G < 12), with 0.6 × the radius. Outside the ellipse a residual mask
   (5σ above a 4-px median) is added. Masked pixels are filled by normalised convolution.
   - *Globulars and M11*: members (proper motion within 1.5 mas/yr + 3σ of the cluster mean) are kept. Inside the cluster only
     stars with a significant parallax are removed, as are members with G < 9.5 (HYG draws them).
   - *PNe*: every star is removed except within the nucleus radius (the whole nebula for PNe under 2′, else 0.15 × diameter).
     The residual mask also runs on the nebula outside that radius.
   - *M42*: every Gaia source is removed, the Trapezium cluster stars too. Within 9′ of the centre the mask radius is capped at
     18″, because the nebula outshines the halo.

   The fraction of light removed is in each entry's `star_removal`.
5. **Colour**, per pixel: a 5 × n matrix maps the band fluxes to linear sRGB (via CIE 1931 2° XYZ, D65), V_AB and photopic lux.
   - *Continuum objects*: least squares over blackbodies of 3000–25000 K, reddened to E(B−V) = 0, 0.25 and 0.5 (CCM89, R_V 3.1),
     plus the ASTM G173 solar spectrum, through the SVO filter curves. The median colour residual is about 0.6 % and the Sun is
     reproduced to about 1 % [calc].
   - *Emission objects*: three components are solved exactly from g, r, i: a flat-f_ν continuum (or a power law, or a reddened
     continuum), the H-alpha family and the H-beta/[O III] family. Intra-family line ratios are literature values from memory
     [unverified]; they set only the colour within each family.
   - Out-of-gamut colours are mapped toward white at constant luminance.
   - M33 (SDSS strips): luminance from SDSS, chromaticity from DR10.
   - Omega Cen and 47 Tuc (only r and z cover the field): the 2-band colour came out blue, so per-channel gains set the mean
     colour to a blackbody of the Harris (2010) B−V [src]: 0.78 → 5145 K and 0.88 → 4774 K [calc].
   - *Scotopic note* (in every entry): at night-sky light levels the eye sees these objects without colour. rgb is the photopic
     colour of a long linear exposure.
6. **V calibration**: V_AB comes from the matrix. V(Vega) − V_AB = 0.1676 − 0.2436 (g−r), fitted to 539 Gaia DR3 GSPC stars with
   0.012 mag scatter [calc] (`_meta/v_offset.json`; a constant 0.047 is used for emission spectra).
7. **Noise**: pixels below 8σ get a σ = 3 px blur. A soft floor (weight 0 at 2σ, 1 at 4σ of the smoothed border) blanks the
   empty sky, except inside the object ellipse. A 4 % cosine taper softens the edges. The light lost to the floor is
   `noise_cut_frac` in result.json.
8. **flux_fraction_in_image**: elliptical growth curve of the cleaned image, with an exponential tail beyond the field [calc].
9. **PNG**: 16-bit linear RGB, row 0 = north. `y_sum` = Σ(0.2126 R + 0.7152 G + 0.0722 B) in raw units. Every delivered PNG was
   read back and its y_sum recomputed; they agree to better than 0.1 %.

**How to draw**: E = 2.54e-6 · 10^(−0.4 vmag_total) lux · flux_fraction_in_image, and E_px = E · Y_px / y_sum.
- For galaxies and globulars, `vmag_total` is the catalogue value: RC3 V_T = B_T − (B−V)_T (plus any galaxies kept in the field),
  or Harris V_t. The image gives only the distribution.
- For PNe, nebulae, M1, M78 and M11, `vmag_total` is the image's own synthetic V.
- Line emitters also carry `vmag_photopic_equiv` (their true photopic illuminance through the stellar factor).

## 3. Nebulae (`nebula.py`) and the Magellanic Clouds (`magclouds.py`)

**Large H II regions** (M8, M16, M17, M20, NGC 2237, NGC 7000, NGC 1499, IC 1396, Carina, 30 Doradus):
- *H-alpha source*: surface brightness from continuum-corrected SHASSA (dR → R, 47.64″ native pixels) or from the Finkbeiner
  (2003) composite (R, 150″ pixels, 6′ FWHM [src: SkyView survey page]).
- *Units*: SkyView's Clip sampler conserves flux per pixel, so value × (native/output pixel)² = surface brightness [calc].
  Without this, M42 had come out at V 8.7.
- *Stars*: residuals of Gaia stars with G < 11 are masked and filled.
- *Detail and colour*: where PS1 covers the field, its high-pass (scales below the survey FWHM) is added, and the blue/red
  family ratio and the continuum come from PS1 per pixel. Elsewhere, H-alpha/H-beta and the continuum share are literature
  values [unverified].
- *Result*: V is synthetic. These images are coarse (48″ or 6′ resolution under the PS1 detail) and look blocky at the edges.

**M42** was redone from SDSS g, r, i. The Orion scans cover the whole field, and only the Trapezium core (about 1 arcmin²)
saturates. The alternatives failed: SHASSA saturates (about 9 × 10⁴ dR) over the inner ~20′ and bleeds along whole rows, and
PS1 is broken in the core.
- V = 2.79 for the 1.3° × 1.5° field (M42, M43 and NGC 1973-77).
- The fitted continuum is 61 % of V (scattered light plus nebular continuum). The line part alone is V ≈ 3.8, close to the
  visual catalogue value 4.0 [src: HEASARC Messier].
- H-alpha is 2.3e-7 erg cm⁻² s⁻¹ (observed) [calc], against 1.95e-7 from the saturated SHASSA map.
- ι Ori and c Ori (NGC 1977) leave smooth filled discs; HYG draws the stars on top.

**LMC and SMC**: every reachable broadband survey subtracts the sky per CCD and removes the Clouds' smooth light, so the images
are built from Gaia instead.
- *Members*: Gaia DR3 sources with G 9–21, parallax S/N < 5, and proper motion within 1.5 mas/yr (LMC) or 1.2 mas/yr (SMC) of
  the Cloud's mean, (1.85, 0.30) and (0.73, −1.23) [unverified]. That gives 14.7 M LMC and 2.4 M SMC member sources.
- *Flux map*: summed server-side into 0.02° bins with async TAP. The first run was cut at 50 000 rows; MAXREC fixed it.
- *Colour*: from BP and RP only, because crowding inflates the BP/RP windows and a BP/G/RP fit went blue. Per-channel gains then
  match a blackbody of the RC3 (B−V)_T: 0.51 → 6498 K and 0.45 → 6902 K [calc].
- *Emission*: SHASSA H-alpha with the line model (LMC V_emission 4.53, SMC 6.64).
- *Scaling*: the stellar part is scaled so stars + emission = RC3 V_T (0.40 and 2.25) [src]. Resolved members carry about 48 %
  (LMC) and 49 % (SMC) of V_T; these are upper bounds, because of crowding.
- *Caveats*: Milky Way stars that share the proper-motion window show as faint speckle. 30 Doradus also has its own entry
  (`inside: lmc`).

## 4. Background map (`skymap_check.py`)

For each footprint, the excess of `source/T_Sky_Diffuse.png` over a 1.4–2.2 × annulus, in lux with the renderer's DIFFUSE_NITS
[calc]. Objects with more than 15 % of their light in the map, or larger than 60′, get a `mask_ellipse`. That is 14 objects:
M33, LMC, SMC, M4, M8, M16, M17, NGC 2237, NGC 7000, NGC 1499, IC 1396, Carina, 30 Dor and M42.

**Finding**: in bright regions the map holds far more light than the objects have:

| object | map light / object light |
|---|---|
| LMC | 4.2 × |
| SMC | 2.3 × |
| Carina | 16 × |
| North America (NGC 7000) | 114 × |
| California (NGC 1499) | 99 × |
| IC 1396 | 140 × |

The map is a star-removed 8-bit photograph scaled to the mean sky brightness, so its bright features are not photometric.
Around NGC 7000 and IC 1396 the annulus also does not separate the nebula from the Cygnus and Cepheus Milky Way. If those ellipses
are blanked and the quads drawn instead, these regions become much fainter than the map shows now. Which brightness is right is
a question about the map, not about these objects: our H-alpha fluxes follow the calibrated surveys.

## 5. Flux check, star removal and colour per object

All values are [calc] from result.json, except "V used" (see section 2).

### Galaxies (42)

| id | survey | V used | V image | Δ | star light removed (field) | flux in image | rgb_mean (Y=1) | light also in bg map |
|---|---|---|---|---|---|---|---|---|
| m33 | sdss | 5.72 | 5.84 | 0.12 | 0.470 | 1.000 | 1.14, 0.95, 1.03 | 0.031 |
| lmc | Gaia DR3 member-star flux map + SHASSA H-alpha | 0.40 | 1.17 | 0.77 | – | 1.000 | 1.02, 0.99, 1.04 | 4.155 |
| smc | Gaia DR3 member-star flux map + SHASSA H-alpha | 2.25 | 3.05 | 0.80 | – | 1.000 | 0.99, 0.99, 1.10 | 2.303 |
| m51 | sdss | 8.05 | 8.02 | -0.03 | 0.061 | 0.999 | 1.18, 0.96, 0.87 | 0.000 |
| m81 | sdss | 6.94 | 6.92 | -0.02 | 0.214 | 0.999 | 1.28, 0.95, 0.68 | 0.019 |
| m82 | sdss | 8.41 | 8.26 | -0.15 | 0.119 | 0.998 | 1.29, 0.95, 0.67 | -0.000 |
| m101 | sdss | 7.86 | 8.02 | 0.16 | 0.477 | 0.997 | 1.10, 0.97, 1.05 | 0.104 |
| m104 | sdss | 8.00 | 8.17 | 0.17 | 0.079 | 1.000 | 1.29, 0.95, 0.68 | -0.001 |
| m83 | ls-dr10 | 7.54 | 7.70 | 0.16 | 0.274 | 1.000 | 1.16, 0.97, 0.87 | 0.001 |
| ngc253 | ls-dr10 | 7.19 | 7.36 | 0.17 | 0.288 | 0.999 | 1.23, 0.96, 0.75 | 0.076 |
| m87 | sdss | 8.55 | 8.54 | -0.01 | 0.282 | 0.962 | 1.27, 0.95, 0.71 | 0.007 |
| m63 | sdss | 8.59 | 8.56 | -0.03 | 0.157 | 1.000 | 1.22, 0.95, 0.82 | 0.015 |
| m64 | sdss | 8.52 | 8.47 | -0.05 | 0.061 | 1.000 | 1.23, 0.95, 0.78 | 0.031 |
| m94 | sdss | 8.24 | 7.94 | -0.30 | 0.082 | 0.999 | 1.21, 0.96, 0.81 | 0.006 |
| m106 | sdss | 8.41 | 8.30 | -0.11 | 0.166 | 0.999 | 1.20, 0.96, 0.82 | 0.000 |
| ngc4565 | sdss | 9.58 | 9.54 | -0.04 | 0.274 | 0.998 | 1.29, 0.94, 0.73 | 0.010 |
| ngc891 | ps1 | 9.93 | 10.38 | 0.45 | 0.884 | 1.000 | 1.40, 0.93, 0.52 | 0.001 |
| m49 | ls-dr10 | 8.35 | 8.46 | 0.11 | 0.225 | 0.998 | 1.26, 0.95, 0.69 | 0.000 |
| m58 | sdss | 9.66 | 9.65 | -0.01 | 0.076 | 1.000 | 1.25, 0.95, 0.75 | -0.009 |
| m59 | sdss | 9.63 | 9.69 | 0.06 | 0.264 | 0.987 | 1.27, 0.95, 0.74 | 0.001 |
| m60 | sdss | 8.73 | 8.62 | -0.11 | 0.136 | 1.000 | 1.27, 0.95, 0.73 | 0.000 |
| m61 | sdss | 9.65 | 9.60 | -0.05 | 0.094 | 1.000 | 1.13, 0.97, 0.94 | 0.000 |
| m65 | sdss | 9.33 | 9.26 | -0.07 | 0.161 | 1.000 | 1.27, 0.95, 0.72 | 0.000 |
| m66 | sdss | 8.92 | 8.85 | -0.07 | 0.137 | 1.000 | 1.20, 0.96, 0.84 | 0.000 |
| m74 | sdss | 9.39 | 9.38 | -0.01 | 0.307 | 1.000 | 1.15, 0.96, 0.92 | -0.002 |
| m77 | sdss | 8.87 | 8.92 | 0.05 | 0.125 | 0.999 | 1.20, 0.96, 0.81 | 0.000 |
| m84 | sdss | 9.11 | 9.07 | -0.04 | 0.207 | 1.000 | 1.28, 0.95, 0.71 | 0.000 |
| m85 | ls-dr10 | 8.92 | 8.83 | -0.09 | 0.134 | 1.000 | 1.23, 0.96, 0.75 | 0.000 |
| m86 | sdss | 8.77 | 8.65 | -0.12 | 0.118 | 0.991 | 1.27, 0.95, 0.74 | -0.003 |
| m88 | sdss | 9.63 | 9.48 | -0.15 | 0.139 | 1.000 | 1.25, 0.95, 0.77 | 0.000 |
| m89 | sdss | 9.75 | 9.70 | -0.05 | 0.222 | 0.999 | 1.27, 0.95, 0.71 | 0.000 |
| m90 | sdss | 9.47 | 9.60 | 0.13 | 0.136 | 0.992 | 1.19, 0.95, 0.91 | 0.006 |
| m91 | sdss | 10.15 | 10.12 | -0.03 | 0.075 | 1.000 | 1.25, 0.95, 0.75 | 0.000 |
| m95 | sdss | 9.73 | 9.69 | -0.04 | 0.115 | 1.000 | 1.22, 0.96, 0.79 | 0.000 |
| m96 | sdss | 9.25 | 9.22 | -0.03 | 0.086 | 1.000 | 1.25, 0.95, 0.75 | 0.000 |
| m98 | sdss | 10.14 | 10.05 | -0.09 | 0.108 | 1.000 | 1.24, 0.95, 0.77 | 0.007 |
| m99 | sdss | 9.87 | 9.79 | -0.08 | 0.093 | 1.000 | 1.14, 0.97, 0.93 | 0.012 |
| m100 | sdss | 9.35 | 9.38 | 0.03 | 0.095 | 0.986 | 1.18, 0.96, 0.88 | 0.000 |
| m102 | sdss | 9.89 | 9.90 | 0.01 | 0.191 | 0.993 | 1.25, 0.95, 0.78 | 0.000 |
| m105 | sdss | 8.80 | 9.13 | 0.33 | 0.091 | 1.000 | 1.26, 0.95, 0.73 | 0.000 |
| m108 | sdss | 10.03 | 10.07 | 0.04 | 0.188 | 0.998 | 1.19, 0.96, 0.87 | 0.000 |
| m109 | sdss | 9.83 | 9.97 | 0.14 | 0.268 | 1.000 | 1.22, 0.96, 0.80 | -0.005 |

### Globular clusters (27)

| id | survey | V used | V image | Δ | star light removed (field) | flux in image | rgb_mean (Y=1) | light also in bg map |
|---|---|---|---|---|---|---|---|---|
| omegacen | ls-dr10 | 3.68 | 3.93 | 0.25 | 0.145 | 0.991 | 1.19, 0.96, 0.79 | 0.006 |
| 47tuc | ls-dr10 | 3.95 | 4.66 | 0.71 | 0.027 | 0.967 | 1.25, 0.95, 0.71 | 0.003 |
| m13 | ls-dr10 | 5.78 | 5.94 | 0.16 | 0.075 | 0.981 | 1.05, 0.99, 0.94 | 0.002 |
| m22 | ps1 | 5.10 | 4.89 | -0.21 | 0.327 | 0.956 | 1.21, 0.97, 0.68 | 0.021 |
| m4 | ps1 | 5.63 | 5.79 | 0.16 | 0.290 | 0.961 | 1.18, 0.98, 0.70 | 0.187 |
| m5 | ls-dr10 | 5.65 | 6.20 | 0.55 | 0.030 | 0.982 | 1.07, 0.98, 0.98 | 0.000 |
| m3 | ls-dr10 | 6.19 | 6.56 | 0.37 | 0.070 | 0.986 | 1.07, 0.98, 0.97 | 0.014 |
| m92 | ps1 | 6.44 | 6.77 | 0.33 | 0.052 | 0.978 | 1.07, 0.98, 1.01 | 0.000 |
| m15 | ls-dr10 | 6.20 | 6.80 | 0.60 | 0.096 | 0.966 | 1.07, 0.98, 1.02 | 0.000 |
| m2 | ls-dr10 | 6.47 | 6.90 | 0.43 | 0.066 | 0.989 | 1.03, 0.97, 1.17 | 0.001 |
| m10 | ps1 | 6.60 | 6.81 | 0.21 | 0.192 | 0.990 | 1.17, 0.98, 0.72 | 0.003 |
| m12 | ls-dr10 | 6.70 | 7.26 | 0.56 | 0.159 | 0.983 | 1.15, 0.97, 0.82 | -0.002 |
| m53 | ls-dr10 | 7.61 | 7.81 | 0.20 | 0.051 | 0.976 | 1.05, 1.00, 0.89 | 0.000 |
| m55 | ls-dr10 | 6.32 | 6.44 | 0.12 | 0.321 | 0.987 | 1.07, 0.99, 0.90 | -0.002 |
| m30 | ls-dr10 | 7.19 | 7.63 | 0.44 | 0.040 | 0.965 | 0.99, 1.01, 0.94 | 0.002 |
| m80 | ps1 | 7.33 | 7.78 | 0.45 | 0.088 | 0.988 | 1.21, 0.96, 0.75 | -0.002 |
| m79 | ls-dr10 | 7.73 | 8.24 | 0.51 | -0.016 | 0.981 | 1.02, 0.99, 1.04 | -0.000 |
| m68 | ls-dr10 | 7.84 | 8.19 | 0.35 | 0.172 | 0.921 | 1.04, 1.00, 0.91 | 0.001 |
| m62 | ps1 | 6.45 | 6.44 | -0.01 | 0.246 | 0.982 | 1.28, 0.99, 0.32 | 0.063 |
| m19 | ps1 | 6.77 | 6.73 | -0.04 | 0.290 | 0.993 | 1.32, 0.95, 0.53 | -0.020 |
| m54 | ps1 | 7.60 | 7.56 | -0.04 | 0.214 | 0.978 | 1.24, 0.97, 0.62 | 0.000 |
| m9 | ps1 | 7.72 | 7.53 | -0.19 | 0.266 | 0.974 | 1.31, 0.95, 0.52 | -0.002 |
| m14 | ps1 | 7.59 | 7.63 | 0.04 | 0.188 | 0.970 | 1.47, 0.92, 0.40 | -0.004 |
| m107 | ls-dr10 | 7.93 | 8.53 | 0.60 | 0.352 | 0.995 | 1.19, 0.97, 0.76 | 0.004 |
| m56 | ps1 | 8.27 | 8.48 | 0.21 | 0.583 | 0.995 | 1.23, 0.96, 0.69 | -0.001 |
| m72 | ls-dr10 | 9.27 | 9.38 | 0.11 | 0.410 | 0.991 | 1.10, 0.98, 0.92 | 0.002 |
| m75 | ps1 | 8.52 | 8.57 | 0.05 | 0.061 | 0.984 | 1.23, 0.96, 0.68 | 0.000 |

### Open cluster (1)

| id | survey | V used | V image | Δ | star light removed (field) | flux in image | rgb_mean (Y=1) | light also in bg map |
|---|---|---|---|---|---|---|---|---|
| m11 | ps1 | 5.76 | 5.77 | 0.01 | 0.400 | 0.901 | 1.12, 0.98, 0.89 | 0.101 |

### Planetary nebulae (6)

| id | survey | V used | V image | Δ | star light removed (field) | flux in image | rgb_mean (Y=1) | light also in bg map |
|---|---|---|---|---|---|---|---|---|
| m57 | ps1 | 9.21 | 9.21 | 0.00 | 0.061 | 1.000 | 0.27, 1.22, 1.03 | 0.000 |
| m27 | ps1 | 8.46 | 8.69 | 0.23 | 0.827 | 1.000 | 0.14, 1.25, 1.03 | 0.003 |
| m97 | ls-dr10 | 10.59 | 10.59 | 0.00 | 0.264 | 0.997 | 0.04, 1.29, 1.01 | 0.000 |
| ngc6543 | ps1 | 8.89 | 8.89 | 0.00 | -0.653 | 1.000 | 0.00, 1.29, 1.06 | 0.000 |
| ngc7009 | ps1 | 8.64 | 8.64 | 0.00 | -0.261 | 0.999 | 0.00, 1.29, 1.04 | 0.000 |
| m76 | ps1 | 10.76 | 10.77 | 0.01 | 0.203 | 0.983 | 0.15, 1.24, 1.09 | -0.000 |

### Emission / reflection nebulae, SNR (13)

| id | survey | V used | V image | Δ | star light removed (field) | flux in image | rgb_mean (Y=1) | light also in bg map |
|---|---|---|---|---|---|---|---|---|
| m8 | SHASSA-CC + PS1 detail | 4.97 | – | – | – | 1.000 | 1.92, 0.67, 1.52 | 2.299 |
| m20 | SHASSA-CC + PS1 detail | 7.82 | – | – | – | 1.000 | 2.69, 0.48, 1.20 | -0.152 |
| m16 | SHASSA-CC + PS1 detail | 6.38 | – | – | – | 1.000 | 2.49, 0.58, 0.77 | 0.791 |
| m17 | SHASSA-CC + PS1 detail | 6.63 | – | – | – | 1.000 | 2.72, 0.54, 0.51 | 2.217 |
| ngc2237 | SHASSA-CC + PS1 detail | 5.02 | – | – | – | 1.000 | 1.90, 0.74, 0.89 | 0.391 |
| ngc7000 | H-Alpha Comp + PS1 detail | 7.61 | – | – | – | 1.000 | 3.89, 0.15, 0.90 | 113.573 |
| ngc1499 | H-Alpha Comp + PS1 detail | 7.57 | – | – | – | 1.000 | 3.82, 0.12, 1.42 | 98.956 |
| ic1396 | H-Alpha Comp + PS1 detail | 6.28 | – | – | – | 1.000 | 2.50, 0.53, 1.27 | 139.512 |
| ngc3372 | SHASSA-CC | 2.95 | – | – | – | 1.000 | 0.47, 1.15, 1.05 | 15.965 |
| ngc2070 | SHASSA-CC | 5.45 | – | – | – | 1.000 | 0.00, 1.29, 1.10 | 1.577 |
| m1 | ps1 | 9.12 | 9.24 | 0.12 | 0.587 | 1.000 | 1.25, 0.95, 0.77 | -0.003 |
| m42 | sdss | 2.79 | 2.79 | 0.00 | 0.178 | 1.000 | 0.82, 1.03, 1.23 | 0.737 |
| m78 | sdss | 8.24 | 8.20 | -0.04 | 0.147 | 0.947 | 1.00, 0.98, 1.20 | 0.002 |

How to read the table: "V image" is the synthetic V of the cleaned field (for LMC/SMC, resolved members only). Δ > 0 means the
survey misses light.
- **Galaxies**: mostly within ±0.17 mag of RC3. The outliers are M94 at −0.30 (bright inner ring; RC3 V_T may be faint), M105
  at +0.33, and NGC 891 at +0.45 (PS1 sky subtraction and the dust lane; 88 % of the field's light was in stars).
- **Globulars**: the surveys saturate in the cores, so 0.2–0.7 mag is missing (47 Tuc 0.71, M15 0.60, M12/M107 0.56–0.60).
  `vmag_total` stays Harris, and the image core is too flat.
- **PNe**: the NGC 6543 and NGC 7009 cores saturate in PS1 and are filled. Their negative "star removed" values are the fill
  adding light. Their V (8.89, 8.64) is about 0.7 mag fainter than the catalogue visual values (~8.1, ~8.0 [unverified]).
  M27 (8.46) and M57 (9.21) lose their faint haloes to PS1 sky subtraction.

## 6. Not delivered (`not_delivered` in the catalogue)

| id | reason |
|---|---|
| M31 (and M32, M110 inside it) | In the SDSS M31 scans, per-frame sky subtraction leaves bright and dark strips across the disc, and PS1 and DR10 remove the disc. No clean linear mosaic was reachable, so M31 stays in the background map |
| Sculptor, Fornax dSph | DR10 removes most of the smooth light (image 0.7–1.6 mag faint); a bleed trail crosses Fornax |
| NGC 869 / 884 (Double Cluster) | HYG already holds most of their light (image V 6.6 / 6.8 vs total 4.3 / 4.4) |
| Horsehead / IC 434 | PS1 saturation trail; SHASSA alone does not show the Horsehead |
| Veil | only the 6′ Finkbeiner composite covers it, so the filaments become a blob |
| Helix (NGC 7293) | DR10 per-CCD sky steps; image 9.0 vs ~7.3 |
| M71, M28 | rich Milky Way / bulge fields with unremoved faint field stars (image 1.2 and 0.9 mag brighter than Harris) |
| NGC 5128 (Cen A) | DR10 covers two thirds of the field, and nothing else reaches dec −43 |
| Heart & Soul (IC 1805/1848) | SkyView H-Alpha Comp returns "no data" at dec +61 |
| NGC 3132 | no Legacy layer covers it (the DR10 cutout returns 500) |
| M69, M70 | no layer covers them |
| M45 nebulosity, Rho Oph | not attempted: reflection nebulae around bright stars need dedicated star subtraction, and Rho Oph is outside PS1/SDSS |

## 7. Known problems in delivered images

- M33: SDSS strips at the outer disc (the edges turn blue/yellow at the hard stretch); flux 5.84 vs RC3 5.72.
- 47 Tuc: thin dark DECam chip-gap lines through the centre.
- Globulars in rich fields (M22, M4, M9, M14, M19, M62, M107): faint field stars remain as speckle. Bright-star bleed residues
  (short yellow streaks) remain in M15, M107 and M13.
- M16, M17, M20, NGC 7000, NGC 1499, IC 1396: survey resolution 48″–6′; blocky edges, and holes where the soft noise floor cuts.
- M42: smooth filled discs at ι Ori and c Ori; the Trapezium core is saturated in SDSS.
- Carina and 30 Doradus: SHASSA only (no PS1 at dec −60/−69). The Carina core is saturated in SHASSA (25 630 px), so its V of
  2.95 understates its brightness.
- M76: odd outline (noise floor). M1: colour fringes on the filaments (band PSF differences).
- Distances of the nebulae, M1 and M11, and every line ratio, are [unverified]. Galaxy distances are HyperLEDA mod0 or UNGC [src].
- The comparison files `T_dso_<id>_<layer>.png` / `result_<layer>.json` left over from the layer tests are not referenced by the
  catalogue.

## 8. Reproduce

```
cd source/dso_dl/_scripts
python -I fetch_meta.py ; python -I probe_coverage.py ; python -I calibrate_v.py
python -I run_batch.py --galaxies --globulars --planetaries m1 m78 m11 m42 -j 3
python -I nebula.py m8 m20 m16 m17 ngc2237 ngc7000 ngc1499 ic1396 ngc3372 ngc2070
python -I magclouds.py lmc smc ; python -I anchor_bv.py omegacen 47tuc
python -I build_catalog.py ; python -I skymap_check.py ../_meta/skymap_objs.json ; python -I build_catalog.py
python -I sheet.py ../_preview/sheet.jpg <id>/T_dso_<id>.png::<id> ...
```

## 9. References

RC3: de Vaucouleurs et al. 1991. Harris 1996 (2010 edition). Acker et al. 1992 (Strasbourg-ESO PNe). UNGC: Karachentsev et al. 2013.
HyperLEDA: Makarov et al. 2014. SDSS DR9: Ahn et al. 2012. Legacy Surveys: Dey et al. 2019. Pan-STARRS1: Chambers et al. 2016.
SHASSA: Gaustad et al. 2001. H-alpha composite: Finkbeiner 2003. Gaia DR3: Gaia Collaboration 2023; GSPC: Montegriffo et al. 2023;
Gaia passbands and zero points: Riello et al. 2021 [unverified values]. CIE 1931 2° observer. CCM89: Cardelli, Clayton & Mathis 1989.
ASTM G173 solar spectrum. Filter curves: SVO Filter Profile Service.
