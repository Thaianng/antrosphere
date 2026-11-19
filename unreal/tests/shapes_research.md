# Small-body shapes and rotation states — research notes (2026-11-19)

Output: `tests/shapes_manifest.json` (one entry per body) and
`source/shapes_dl/<id>/shape.obj` (plain OBJ, km, 1-based CCW-outward triangles,
body-fixed frame, +Z = positive (right-hand-rule) pole, +X = prime meridian).
Each body folder also has `check.json` (conversion log); `source/shapes_dl/_checks.json`
has the final re-verification of every OBJ. Raw downloads are in `<id>/dl/`, scripts in
`source/shapes_dl/_scripts/` (all parsing ran with `python -I`).

Rotation convention in the manifest (as the renderer uses it):
`RA = pole_ra + pole_ra_rate·T`, `Dec = pole_dec + pole_dec_rate·T` (T = Julian centuries
from J2000 TDB), `W = w0 + w_dot·d + w_ddot·d²` (d = days from J2000 TDB; `w_ddot` is
the d² coefficient, i.e. half of dω/dt — the same as the third SPICE PCK `PM` term).

## Result summary

| id | shape | triangles | R_vol (km) | literature R | Δ | rotation |
|---|---|---:|---:|---:|---:|---|
| phobos | Willner+2014 DLR (HRSC) | 274,874 | 11.108 | 11.08–11.10 | +0.25% | IAU 2015 (corr.), + librations in notes |
| deimos | Thomas (Viking), ESA DSK v02 | **5,040** | 6.232 | 6.2 | +0.5% | IAU 2015 (corr.), + librations in notes |
| eros | NEAR Gaskell ICQ Q=64 | 49,152 | 8.427 | 8.42 | +0.08% | IAU 2015 |
| bennu | OSIRIS-REx OLA v021 3.25 m | 196,608 | 0.2446 | 0.2449 | −0.12% | OREx PCK v17 incl. YORP |
| apophis | Brozović+2018 radar v233s7 | **3,996** | 0.1679 | 0.170 ± 0.02 | −1.2% | best uniform fit to the NPA CK (approximation) |
| 67p | OSIRIS SPC SHAP5 199k | 199,448 | 1.648 | 1.65 (V 18.8) | −0.1% | IAU 2015 = Cheops frame (2014 spin) |
| vesta | Dawn gravity-team SPC ICQ Q=128 | 196,608 | 261.459 | 261.4 | +0.02% | Dawn grv PCK (2022) |
| pallas | Marsset+2020 ADAM (DAMIT 4395) | **3,200** | 256.359 | 256.5 | −0.05% | Marsset+2020 spin → IAU form |
| ceres | Dawn gravity-team SPC ICQ Q=128 | 196,608 | 469.714 | 469.7 | 0.00% | Dawn grv PCK (2017) |
| halley | — (not reachable) | – | – | | | none (NPA rotator) |
| encke, halebopp, ponsbrooks, neowise | — (none exists) | – | – | | | none |

Bold = below the requested 20k–300k triangle range because nothing finer is published
(Pallas, Apophis) or reachable (Deimos).

## Sources (per body)

* **Phobos** — shape: NAIF `generic_kernels/dsk/satellites/phobos_2014_09_22.bds`
  (Willner, Shi & Oberst 2014, PSS 102:51, input `Willner_phobosv41.shp`, frame IAU_PHOBOS).
  Rotation: NAIF `pck00011.tpc` BODY401 = Archinal et al. 2018 + its correction.
  The 3.1 M-plate Gaskell `phobos512.bds` was skipped (too large, "demonstration only").
* **Deimos** — shape: ESA SPICE `MARS-EXPRESS/kernels/dsk/DEIMOS_K005_THO_V02.BDS` (Thomas,
  Viking; v02 of May 2023 fixed a 180° rotation and the west-longitude handling of v01).
  Rotation: `pck00011.tpc` BODY402.
* **Eros** — NAIF `generic_kernels/dsk/asteroids/eros/near-a-msi-5-erosshape-v1_0_64q.bds`
  (NEAR-A-MSI-5-EROSSHAPE-V1.0, Q=64; frame 2000433 = IAU_EROS). Rotation `pck00011` BODY2000433.
* **Bennu** — NAIF `pds/pds4/orex/orex_spice/spice_kernels/dsk/bennu_g_03250mm_alt_obj_0000n00000_v021.bds`
  (AltWG, Barnouin, OLA data, Daly+2020), frame IAU_BENNU. Rotation `.../pck/bennu_v17.tpc`:
  RA 85.45864, Dec −60.36468, W = 150.48977 + 2011.143058731885 d + 2.0e-6 d².
  The 2.0e-6 is the PCK W2 term = ½ of the YORP acceleration (4e-6 deg/day²; PCK states
  1e-7 uncertainty on W2). Residual ~0.023° sinusoid over the Bennu year (YORP variation).
* **Apophis** — shape: NAIF `ORX/kernels/dsk/apophis_g_25000mm_rad_obj_0000n00000_v001.bds`
  (Brozović+2018 radar model, frame APOPHIS_CK from `orx_v15.tf`). Rotation: OSIRIS-APEX CKs
  `ORX/kernels/ck/apophis_npa_220101_330101_cuni_A_v1.bc` and `..._nominal_pravec_v1.bc`
  (type-3 CK, base frame ECLIPJ2000, artificial SCLK = TDB ms past J2000).
  Also checked: DAMIT tumblers 3 (Pravec+2014) and 6 (Brož+2026 / Ďurech+2026) and the RAMSES
  `apophis_v01.tpc` (radii only; orientation deliberately left to CK).
* **67P** — ESA SPICE `ROSETTA/kernels/dsk/ROS_CG_K199_OSPCLPS_N_V1.BDS` = SHAP5 199k
  (Jorda+2016; `CG_SPC_SHAP5_199K_CART`), frame 67P/C-G_CK (Cheops). Rotation: IAU 2015 =
  Rosetta `ROS_CG_ROT_1408_1409_V10.TPC` (Scholten+2015 Cheops frame).
* **Vesta** — NAIF `DAWN/kernels/dsk/dawn_vesta_grv_icq0128_v1.bds` (Dawn gravity team, 2022)
  with its own PCK `DAWN/kernels/pck/dawn_vesta_grv221108_v1.tpc` (Park+2025).
* **Pallas** — DAMIT model 4395 (Marsset+2020), `stored_files/open/51211/shape.txt`, spin from the
  model page / `spin.txt` (λ 42, β −15, P 7.81322 h, t0 2433827.77154, φ0 0) and the authors'
  `IAUspin` (RA 44, Dec 1, W 41.7 + 1105.818241 d).
* **Ceres** — NAIF `DAWN/kernels/dsk/dawn_ceres_grv_icq0128_v2.bds` with
  `DAWN/kernels/pck/dawn_ceres_grv171219_v1.tpc`.

## Checks run

1. **DSK/DAF readers.** No SPICE toolkit available (pip install not permitted), so I wrote
   pure-numpy readers (`dsk_read.py` for DAS/DSK type 2, `daf_read.py` + `apophis_ck.py`
   for DAF/CK type 3). Validated by matching every DSK's vertex/plate counts and bounds with
   the DSKBRIEF summaries in the files' comment areas, and the CK by recovering the published
   angular-momentum direction (mean body +Z = RA 118.786, Dec −79.408 vs file comment
   118.7906, −79.4087) and Euler-angle periods (P_ψ = 262.96 h vs 263 h).
2. **Mesh validity** (re-read from the written OBJ): every model is closed (0 boundary
   edges), 2-manifold (0 edges with >2 faces), consistently wound (no directed edge used
   twice), Euler characteristic 2 (genus 0), signed volume > 0 (outward CCW).
   SHAP5 had 2 zero-volume "fins" (pairs of identical facets with opposite winding, 4 facets);
   removed. SHAP4S 200k (DLR, also tried) had 4 open edges and 4.6% too little volume, and
   SHAP2 195k had non-manifold edges and +6% volume — both rejected.
3. **Size** — volume-equivalent radius vs literature: all within 0.5% except Apophis −1.2%
   (well inside the radar ±12%). Volumes: Eros 2506 km³ (2503 ± 25), Phobos 5741 km³ (5742 ± 35),
   67P 18.76 km³ (18.8 ± 0.3), area 47.8 km² (46.9 ± 2.5), Vesta 7.487e7 km³ (7.497e7), Pallas
   D = 512.7 km (513 ± 6), Bennu 0.0613 km³ (OLA v021) vs 0.0615 (SPC v20 era).
4. **Centroid** (volume centroid, constant density): ≤ 40 m for Eros, Bennu, Apophis, 67P,
   Pallas; Vesta 1.4 km, Ceres 1.0 km (CoF–CoM offsets, ≤ 0.3% of R); Phobos 0.50 km and Deimos
   0.39 km (model origin = frame origin as published). Not recentred: the origin is the
   ephemeris centre the rotation model refers to.
5. **Frame sanity** — the axis of maximum inertia (uniform density) vs +Z for principal-axis
   rotators: Eros 0.02°, Bennu 0.69°, Vesta 0.51°, Ceres 0.79°, Phobos 0.60°, 67P 3.4°,
   Deimos 5.6° (coarse model), Pallas 6.0° (AO/light-curve model). Long (min-inertia) axis
   longitude: Phobos 2.2°, Deimos 175° (≡ −5°, i.e. along the Mars-facing X), Eros 170.6°.
6. **Rotation/frame consistency** — every shape is in the frame of the rotation given:
   Phobos/Deimos/Eros IAU_* frames; Bennu IAU_BENNU from the OREx project; Vesta/Ceres DSKs
   say they were built with exactly the grv PCK listed; 67P DSK frame = Cheops frame of the
   IAU model; Pallas spin derived for the DAMIT shape frame. Mission-vs-IAU comparisons:
   Vesta grv vs IAU 2015 attitude 0.05° (2011-09), 1.06° (2026-11); Ceres 0.06° (2015-03),
   0.29° (2026-11).
7. **Pallas spin conversion** — my DAMIT→IAU conversion reproduces the IAUspin files of the
   other two DAMIT Pallas models (W0 15.65 vs 15.6; 41.42 vs 41.4). For Marsset+2020 the
   DAMIT period is rounded (7.81322 h); with the authors' precise rate 1105.818241 deg/day the
   W0 is 41.61 (authors 41.7 with pole rounded to 44/1). Note t0 must be 2433827.77154: the
   page's rounded 2433827.8 shifts W by 33°.
8. **Apophis uniform approximation** — fitted 2022-01-01 → 2029-04-13 (pre-flyby):
   pole = L (118.786, −79.408), W0 186.74°, Ẇ 284.627 deg/day (P1 = 30.36 h; φ̇ 317.48 and
   ψ̇ −32.86 deg/day). W residual rms 2.1°, but the full attitude error is median 41°, max 54°
   because the short axis nutates 11–54° around L. Post-flyby (cuni_A prediction): L 67.51/−66.32,
   Ẇ ≈ 302.18 deg/day. Hourly quaternions for the whole 2022–2033 CK are in
   `source/shapes_dl/apophis/attitude_2022_2033_pravec_then_cuniA_1h.csv`
   (`C = q2m(q)` maps J2000 vectors into the shape frame; SPICE quaternion convention).

## Libration / periodic terms (not representable in the manifest's linear form)

* **Phobos**: pole RA −1.784 sin M1, Dec −1.075 cos M1 (M1 period 2.26 yr), W +1.424 sin M1
  and the forced libration −1.143 sin M5 at the 7.65-h orbital period (plus terms < 0.03°).
  Full coefficients and angles are in the manifest notes (from `pck00011.tpc`).
* **Deimos**: pole RA +3.09 sin M6, Dec +1.84 cos M6, W −2.74 sin M6 (M6 period ~54.5 yr) plus
  smaller terms; effectively a slowly varying ~3° tilt.
* **67P**: small wobble term (RA 0.32°, Dec 0.14°, W −0.288°).
* **Vesta**: periodic terms < 0.0007°; quadratic pole terms negligible.

## Uncertain / caveats

* **Unreachable archives**: `sbnarchive.psi.edu`, `pdssbn.astro.umd.edu` and
  `pds-smallbodies.astro.umd.edu/holdings` return a Cloudflare "Just a moment" challenge
  (HTTP 403) to curl; I did not try to get around it. ESA PSA FTP returns 401.
  `web.archive.org` could not be reached at all (timeouts). `3d-asteroids.space` 403,
  `echo.jpl.nasa.gov` shapes pages 403 (and no Apophis there). Everything used came from
  NAIF, the ESA SPICE server and DAMIT instead.
* **Halley**: only the Stooke ICQ model exists (on SBN) → no shape. No IAU rotation; NPA
  (Belton+1991: 3.69 d precession, ~7.1–7.4 d roll; competing 2.2 d solutions).
* **Encke, Hale-Bopp, Pons-Brooks, NEOWISE**: no shape models exist; no adopted pole/W
  (only rotation-period estimates from light curves / coma morphology), so rotation is null.
* **67P spin** changes every perihelion (12.40 h in 2014 → ~12.06 h after 2015). The model
  is exact for Aug–Sep 2014 only.
* **Apophis** values are an approximation by construction; the post-2029 spin is a prediction.
* **Deimos** has only 5k facets; Pallas 3.2k, Apophis 4k (finest published).
* The Vesta/Ceres/Bennu rotation models are mission (same-team) solutions, not the IAU
  2015 numbers; IAU alternatives are listed in the notes. Pallas IAU 2015 (33, −3,
  W 38 + 1105.8036 d, Carry 2010) has an unrelated prime meridian and must not be used with
  this shape.
* Phobos shape (DLR) and rotation (IAU) are from different teams but share the IAU_PHOBOS
  definition; the W0 change between IAU 2009 and 2015 is 0.13°.
* Halley/Hale-Bopp/Encke/NEOWISE rotation-period figures quoted above come from general
  literature knowledge and one web search, not from a downloaded table; treat as indicative.
