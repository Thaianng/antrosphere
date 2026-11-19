# Milky Way model for the galactic view: research notes

Companion to `tests/milkyway_model.json`. The JSON and the previews are produced by
`source/milkyway_dl/build_model.py` and `source/milkyway_dl/mwmodel.py`. The model is
written so that the look comes from measured structure, luminosity, colour and dust.

Trust labels follow `true_colors.json`:

* **[src]**: read in the paper itself. For this file the arXiv PDFs were downloaded and read as text.
* **[calc]**: computed by the build script from sourced inputs.
* **[summary]**: taken from a web-search summary only.
* **[unverified]**: from memory, or an assumption adopted here.

Papers read in full text (arXiv):

* GRAVITY 2019 (1904.05721) and GRAVITY 2021 (2101.12098)
* Bennett & Bovy 2019 (1809.03507)
* Bland-Hawthorn & Gerhard 2016 (BHG16, 1602.07702)
* Jurić et al. 2008 (astro-ph/0510520)
* McMillan 2017 (1608.00971)
* Chen et al. 2019 (1902.00998)
* Wegg & Gerhard 2013 (1308.0593) and Wegg, Gerhard & Portail 2015 (WGP15, 1504.01401)
* Sormani et al. 2022 (2204.13114)
* Licquia, Newman & Brinchmann 2015 (LNB15, 1508.04446) and Licquia & Newman 2015 (1407.1078)
* Flynn et al. 2006 (astro-ph/0608193)
* Drimmel & Spergel 2001 (DS01, astro-ph/0101259)
* Eilers et al. 2019 (1810.09466)
* Launhardt, Zylka & Mezger 2002 (astro-ph/0201294)
* Anderson et al. 2014 (1312.6202)
* Poggio et al. 2021 (2103.01970)
* Gaia Collaboration, Drimmel et al. 2023 (2206.06207)
* Reid & Brunthaler 2004 (astro-ph/0408107)
* Reid et al. 2019 (1910.03357)

---

## 0. Key numbers at a glance

| Quantity | Value | Trust |
|---|---|---|
| R0, Sun to Sgr A* | **8.275 ± 0.009 (stat) ± 0.033 (sys) kpc** (GRAVITY 2021) | src |
| Sun above the plane, z☉ | **20.8 ± 0.3 pc** (Bennett & Bovy 2019) | src |
| Thin disc: scale length / height | **2.6 ± 0.5 kpc / 300 ± 50 pc** (BHG16) | src |
| Thick disc: scale length / height | **2.0 ± 0.2 kpc / 900 ± 180 pc**; 12 ± 4 % of the local surface density (BHG16) | src |
| Bar angle / long-bar half-length | **27–33° (model 28°) / 5.0 ± 0.2 kpc** (WG13, WGP15) | src |
| Bar pattern speed | **37.5 km/s/kpc** (P17 model used by Sormani 2022); literature range 33–43 | src |
| Spiral arms | 4 major arms + the Local arm, log-periodic with kinks, mean pitch ≈ 10° (Reid 2019) | src |
| Warp | z_w = 0.060 (R − 7.72)^1.33 sin(φ − 17.5°) kpc, giving **0.83 kpc at R = 15 kpc** (Chen 2019) | src |
| Total L_V / M_V | **≈ 3.0 × 10¹⁰ L☉,V / −21.37 ± 0.4** (BHG16 Table 2); this model gives 2.95 × 10¹⁰ | src / calc |
| Integrated colour, seen face-on from outside | **B−V = 0.744 (+0.068 −0.054), g−r = 0.682** (LNB15) | src |
| Same colour as linear sRGB (Y = 1) | **[1.233, 0.947, 0.843]** (the Sun is [1.0975, 0.9768, 0.9432]) | calc |
| Local V surface brightness (solar column) | **24.35 L☉/pc² = 22.93 V mag/arcsec²** (Flynn 2006) | src |
| From M31 (769 kpc) | **m_V ≈ 3.6**, seen 68.6° from face-on from the south, 2.2° across | calc |
| From 50 kpc | **m_V ≈ −2.6 face-on, −1.7 edge-on**; from the LMC −2.5 | calc |

---

## 1. Frame and coordinates

### Sun–Galactic-centre distance

* **R0 = 8.275 ± 0.009 ± 0.033 kpc** [src, GRAVITY 2021, eq. 38].
  * GRAVITY 2019 gave 8.178 ± 0.013 ± 0.022 kpc [src]. The 2021 paper models optical aberrations, which removes the systematic difference between the 2017–18 single-beam data and the 2019–20 dual-beam data.
  * A later GRAVITY paper (2022) gives 8.277 ± 0.009 ± 0.030 kpc [unverified].
  * Reid 2019 masers give 8.15 ± 0.15 kpc [src].
  * Use 8.275 kpc.
* **Sgr A\***
  * Position: J2000 17h45m40.0409s −29°00′28.118″ [src, Reid & Brunthaler 2004], which is (l, b) = (359.94425°, −0.04616°) [calc].
  * Mass: 4.297 × 10⁶ M☉ [src, GRAVITY 2021].

### Height of the Sun

* **z☉ = 20.8 ± 0.3 pc** [src, Bennett & Bovy 2019, from the Gaia DR2 vertical density].
* BHG16 recommend 25 ± 5 pc [src].
* Reid 2019 used 5.5 pc for the masers.

### ICRS → galactic rotation

The rotation is computed from the Hipparcos definition (ESA 1997, Vol. 1 §1.5.3). The galactic north pole is at α = 192.85948°, δ = +27.12825°. The ascending node of the galactic plane on the equator has l_Ω = 32.93192°.

```
r_gal = A · r_icrs
A = [[-0.0548755604, -0.8734370902, -0.4838350155],
     [+0.4941094279, -0.4448296300, +0.7469822445],
     [-0.8676661490, -0.1980763734, +0.4559837762]]
```

* Rows are the galactic x (l = 0, b = 0), y (l = 90°) and z (NGP) axes expressed in ICRS.
* My construction reproduces the published Hipparcos matrix to 5 × 10⁻¹¹ [calc].
* It is the IAU 1958 definition carried to J2000. Reid & Brunthaler (2004, appendix) give the J2000 NGP as 12h51m26.282s, +27°07′42.01″, with θ = 122.932°. Their position-angle remark is a reminder that the B1950 → J2000 transfer needs care.

### Galactocentric frame

This is astropy's `Galactocentric` convention.

* Origin at Sgr A\*.
* **+x** points from the Sun towards the Galactic centre. The Sun is at x ≈ −R0.
* **+y** points towards l = 90°, the direction of rotation at the Sun.
* **+z** points to the North Galactic Pole.
* The disc therefore turns **clockwise when seen from the NGP**.

Exact transform (`mwmodel.helio_gal_to_galcen`):

1. Galactic unit vector × distance.
2. Rotate by Rz(l_GC), then Ry(b_GC), so that Sgr A\* lies on +x.
3. Subtract (R0, 0, 0).
4. Tilt by θ = asin(z☉/R0) so the Sun sits at (−8.27497, 0, +0.0208) kpc.

Simple form, good to better than 10 pc: x = d cos b cos l − R0, y = d cos b sin l, z = d sin b + z☉.

### Azimuth

All spiral, warp and bar angles use Reid's azimuth β: **β = 0 towards the Sun, increasing in the direction of rotation.** In this frame x = −R cos β, y = R sin β.

* The near end of the bar lies at β = +28° (first quadrant, l > 0).
* Chen's warp azimuth runs in the same sense. The northern (z > 0) side of the warp peaks at β = 107.5°, towards the 1st and 2nd quadrants, as in HI.

---

## 2. Stellar discs

### Thin disc

* **R_d = 2.6 ± 0.5 kpc, h_z = 300 ± 50 pc** (exponential) [src, BHG16 §5.1].
  * BHG16 combine 15 IR papers. The value drops to 2.5 ± 0.4 kpc without GLIMPSE.
  * Jurić 2008: 2.6 kpc / 300 pc (corrected for binary bias) [src].
  * McMillan 2017: 2.50 kpc [src].
  * DS01 NIR: 2.26 kpc [src].
* **Thin-disc mass:** 3.5 ± 1 × 10¹⁰ M☉ [src].

### Thick disc

* **R_d = 2.0 ± 0.2 kpc, h_z = 900 ± 180 pc** [src, BHG16]. This uses the high-[α/Fe] definition.
* Local density ratio f_ρ = 4 ± 2 %. Surface-density ratio f_Σ = 12 ± 4 % [src].
* Mass: 6 ± 3 × 10⁹ M☉ [src].
* **Disagreement:**
  * Jurić 2008 find L = 3.6 kpc and a local density ratio of 12 % [src].
  * McMillan 2017 uses 3.02 kpc.
  * The thick-disc scale length is the least certain disc number, and it is degenerate with the normalisation.

### Light normalisation

The local surface brightness is the best-measured luminosity quantity. Flynn 2006 (Table 5) gives, for the solar column [src]:

| Component | Σ_V (L☉/pc²) | μ_V (mag/arcsec²) |
|---|---|---|
| Thin disc | 19.92 | 23.14 |
| Thick disc | 4.43 | 24.78 |
| Total | 24.35 | 22.93 |

The Sun sits between arms. Flynn adds about 10 % for the azimuthal average, using NIR arm models.

What the model adopts:

* **Thin disc Σ_V(R0) = 21.9 L☉/pc²** [calc].
* **Thick disc Σ_V(R0) = 2.5 L☉/pc²** [unverified compromise].
  * Flynn's 4.43 L☉/pc² with R_d = 2 kpc would give the thick disc 7 × 10⁹ L☉. At BHG16's mass that implies M/L_V ≈ 0.9, too low for an old population.
  * BHG16's 12 % surface-mass fraction with M/L_V ≈ 2.5 gives about 1.5 L☉/pc².

### Radial profile

* **Disagreement:** Lian et al. 2024 (Nature Astronomy 8, 1302) [summary] measure an age-resolved surface-brightness profile.
  * It is flat between 3.5 and 7.5 kpc and exponential outside.
  * The half-light radius is R50 = 5.75 ± 0.38 kpc.
* The single-exponential model here has R50 ≈ 3.5 kpc in V, because the bulge counts in it.
* If the renderer later adopts a broken profile, keep the solar-column normalisation fixed.

### Truncation and flare

* **Truncation:**
  * DS01 find a stellar cut-off at 10.5 kpc in the NIR (soft) [src].
  * Minniti 2011 put the edge at 13.9 kpc; Sale 2010 at 13 kpc [unverified].
  * Cepheids reach at least 20 kpc (Chen 2019) [src].
  * Model: an extra e-folding of 1 kpc beyond R = 14 kpc [unverified].
* **Flare:** the disc flares in HI and Cepheids [src, Chen 2019 Fig. 4, qualitative]. The model uses h_z ∝ exp((R − R0)/10 kpc) beyond R0 [unverified]. It is a visible but minor effect.

### Warp

From Chen 2019, Table 1 (classical Cepheids, R0 = 8.0 kpc), power-law fit [src]:

* **z_w = a (R − R_w)^b sin(φ − φ_w)** with R_w = 7.72 ± 0.27 kpc, a = 0.060 ± 0.012, b = 1.33 ± 0.08, φ_w = 17.5 ± 1.0 (± 3 sys)°.
* The line of nodes points 17.5° from the Sun–GC line, not along it, and it is leading. It twists beyond R ≈ 12 kpc.
* The stellar warp follows the HI warp to 15 kpc.
* The linear alternative is R_w = 9.26 kpc, a = 0.148 kpc/kpc.
* The DS01 dust warp starts at 7.0 kpc (quadratic, 72.8 pc/kpc²) [src].
* The model applies one warp to the stars and the dust together.

---

## 3. Bulge, bar, long bar

### Box/peanut bulge (WG13, VVV red-clump stars) [src]

* Bar angle **27 ± 2°**. The error is mostly systematic.
* Exponential scale lengths along the axes (0.70 : 0.44 : 0.18) kpc, axis ratios 10 : 6.3 : 2.6.
* The face-on projection is 1 : 2.1 out to 2 kpc.
* An X-shape appears above about 400 pc, strongest at x = 1.5 ± 0.2 kpc.

### Long bar (WGP15) [src]

* Bar angle 28–33°. Half-length **5.0 ± 0.2 kpc** for the two-component bar, 4.6 ± 0.3 kpc for the thin bar alone.
* Scale heights: a thin bar of 180 pc and a super-thin bar of 45 pc, the latter mostly at the bar ends.
* Masses (BHG16): about 7 × 10⁹ M☉ (thin) and 3 × 10⁹ M☉ (super-thin).

### Pattern speed

| Source | Ω_p (km/s/kpc) | Trust |
|---|---|---|
| BHG16 | 43 ± 9 | src |
| Portail 2017 best | 40 | src, via Sormani 2022 |
| P17 model used by Sormani 2022 (fits VIRAC proper motions and gas l–v) | **37.5** | src |
| Sanders 2019 | 41 ± 3 | unverified |
| Clarke & Gerhard 2022 | 33.3 ± 1.8 | unverified |

Corotation falls at about 6 kpc.

### Density law used: Sormani et al. 2022

This is an analytic fit to the Portail 2017 made-to-measure model. It has three barred components:

* bar1: boxy/X-shaped, with the X strength α = 0.626.
* bar2: an extended boxy component.
* bar3: the long-bar "ansae".

The equations are in the JSON and in `mwmodel.s22_*`. The PDF text extraction mangled them, so I reconstructed them and checked them by integration. They give 1.274 / 0.337 / 0.217 × 10¹⁰ M☉, against the published 1.28 / 0.33 / 0.22 [calc]. The fit's axisymmetric disc is not used.

### How the bar sits on the discs

This is where definitions conflict.

* BHG16 / Portail 2015: 1.4–1.7 × 10¹⁰ M☉ of stars in the VVV box (±2.2 × ±1.4 × ±1.2 kpc), including the inner disc [src].
* Licquia & Newman 2015: bulge + bar = 0.91 ± 0.07 × 10¹⁰ M☉ as an excess over the disc, B/T = 0.15 [src].
* McMillan 2017: bulge 0.92 × 10¹⁰ M☉ [src].

The model runs both exponential discs to the centre and scales the Sormani bar by 0.6. That gives a 0.97 × 10¹⁰ M☉ excess, close to the excess definition [calc]. It uses M/L_V = 3.0 for the old bulge [unverified, SSP models] and 2.0 for the long bar [unverified]. The axisymmetric alternative (McMillan 2017 bulge) is in the JSON.

---

## 4. Nuclear components

* **Nuclear stellar disc** [src, Launhardt 2002; BHG16]:
  * Radius 230 ± 20 pc, scale height 45 ± 5 pc, break radius 90 pc.
  * Mass 1.4 ± 0.6 × 10⁹ M☉.
  * The nuclear bulge luminosity is 2.5 ± 1 × 10⁹ L☉ (NIR/bolometric).
  * Model: an exponential of 75 pc × 45 pc with M/L_V = 2.5 [unverified]. It is 2 % of L_V, all inside 0.3 kpc.
* **Nuclear star cluster** [src, Schödel 2014 via BHG16]:
  * Half-light radius 4.2 ± 0.4 pc, axis ratio 0.71.
  * Mass 1.8 ± 0.3 × 10⁷ M☉, L_4.5µm = 4.1 × 10⁷ L☉.
  * It is a point of light at galactic scale.
* **Sgr A\*** is at the origin by construction.
* The central pixel of the face-on image is dominated by the NSD: μ_V ≈ 15.8 mag/arcsec² at a resolution of 50 pc. Seen from outside, the real Galactic centre is hidden behind the nuclear dust (CMZ) in any view near the plane. The model has no CMZ dust; add it if a close-up of the centre is ever needed.

---

## 5. Spiral arms

### Form (Reid et al. 2019, ApJ 885, 131)

**ln(R / R_kink) = −(β − β_kink) tan ψ**, with ψ = ψ< for β ≤ β_kink and ψ> for β > β_kink. Positive ψ means R falls as β grows: trailing arms that wind inwards in the sense of rotation.

The fits assume R0 = 8.15 kpc. The model scales all radii by 8.275 / 8.15.

**Table 2 of Reid 2019** [src]:

| Arm | N | l_tan | β range (data) | β_kink | R_kink (kpc) | ψ< (°) | ψ> (°) | width σ at R_kink (kpc) |
|---|---|---|---|---|---|---|---|---|
| 3-kpc (near) | 3 | 337.0 | 15 → 18 | 15 | 3.52 ± 0.26 | −4.2 ± 3.8 | −4.2 ± 3.8 | 0.18 ± 0.05 |
| Norma | 11 | 327.5 | 5 → 54 | 18 ± 4 | 4.46 ± 0.19 | −1.0 ± 3.3 | 19.5 ± 5.1 | 0.14 ± 0.10 |
| Sct-Cen | 36 | 306.1 | 0 → 104 | 23 | 4.91 ± 0.09 | 14.1 ± 1.7 | 12.1 ± 2.4 | 0.23 ± 0.05 |
| Sgr-Car | 35 | 285.6 | 2 → 97 | 24 ± 2 | 6.04 ± 0.09 | 17.1 ± 1.6 | 1.0 ± 2.1 | 0.27 ± 0.04 |
| Local | 28 | – | −8 → 34 | 9 | 8.26 ± 0.05 | 11.4 ± 1.9 | 11.4 ± 1.9 | 0.31 ± 0.05 |
| Perseus | 41 | – | −23 → 115 | 40 | 8.87 ± 0.13 | 10.3 ± 1.4 | 8.7 ± 2.7 | 0.35 ± 0.06 |
| Outer | 11 | – | −16 → 71 | 18 | 12.24 ± 0.36 | 3.0 ± 4.4 | 9.4 ± 4.0 | 0.65 ± 0.16 |

Notes on the table:

* A β_kink without an uncertainty was fixed at a gap in the sources, not solved for.
* The fourth-quadrant tangencies carry Bronfman 2000 priors: 3-kpc 337°, Norma 328°, Sct-Cen 308°, Sgr-Car 283°, each ± 2°.

**Widths** [src]:

* In the plane: σ(R) = 336 pc + 36 pc/kpc × (R − 8.15).
* Vertical rms: 20 pc inside 7 kpc, then 20 + 36 (R − 7) pc.
* The mean pitch of the major arms is 10°.

### Arm identification (Reid 2019 §3.2, §8.1) [src]

The Galaxy has four major arms in massive young stars:

* **Norma–Outer.** Norma wraps behind the Galactic centre and becomes the Outer arm. The pitch angles were adjusted to join them.
* **Scutum–Centaurus–OSC.** It passes the parallax source G007.47 and returns in the 1st quadrant as the Outer-Scutum-Centaurus arm. Joining these segments is what argues for joining Norma and Outer too.
* **Sagittarius–Carina.** It has a 2 kpc gap at β ≈ 24°. The pitch is about 17° to the Carina tangency and reduced to 10° beyond it to follow CO.
* **Perseus.** Star formation is weak over about 8 kpc between l = 50° and 90°, and the arm may fade in the 3rd quadrant.

Two other features are not major arms:

* The **Local arm** is an isolated segment with strong star formation.
* The **3-kpc arms** belong to the bar.

### Gaia updates

* Poggio 2021, from Gaia EDR3 upper-main-sequence stars, and Gaia DR3 (Drimmel 2023), from OB stars and Cepheids [src, abstracts]:
  * The Local arm is at least 8 kpc long and reaches at least 4 kpc into the 3rd quadrant.
  * In the 3rd quadrant, Perseus has a larger pitch, and an outer arm continues Perseus.
  * Red giants show the bar kinematically but no clear spiral density.
* Cepheids trace arm segments to about 10 kpc from the Sun.

### Centre-lines for rendering

`arm_centrelines_for_rendering` in the JSON (`mwmodel.build_arms`) [calc] stores each arm as an ordered list of log-spiral segments, inner end first. Each segment has a **status**:

| Status | Meaning | Where |
|---|---|---|
| `measured` | inside the parallax data range | Table 2 |
| `tangency` | constrained by the CO/HI tangent longitude | Norma to β = −60°, Sgr-Car to the Carina tangency |
| `co_traced` | CO l–v trace with kinematic distances | Centaurus → OSC, Carina beyond the tangency |
| `gaia_young` | Gaia young-star overdensities | Local arm into the 3rd quadrant |
| `joined` | unmeasured: Reid's suggested connection | Norma → Outer behind the GC |
| `extrapolated` | fitted pitch continued | inner ends of Perseus and Sgr-Car, Outer-arm ends |

`preview_arms_status.png` shows them: measured segments in pale yellow, the rest in purple.

### Contrast: old stars against young stars and gas

* **Masers and HII regions** lie on the arms by construction; arm/inter-arm contrast is about 5–10 or more [summary].
* **Dust and gas:** arm/inter-arm about 2–4. In DS01 the 240 µm arm density ρ_a·g(R) is about 3× the disc density at R0 [src numbers, calc ratio].
* **Old stars** show weak arms.
  * Flynn 2006 (from Bissantz & Gerhard 2002) find the arms add only about 10 % to the NIR azimuthal mean at R0 and at most 13 % to the disc luminosity [src].
  * DS01 fit a K-band arm amplitude B_K = 1.28 ± 0.24, but the best-fit mean age of that arm population is 17.6 Myr. The K-band arms are young red supergiants, not old stars [src].
  * Gaia DR3 red giants show no clear spiral density [src].

The model therefore splits the thin-disc light:

* **Old stars** carry broad arms: amplitude 0.25, width 3 × σ_Reid [unverified].
* **8 % of the thin-disc V light** is in stars younger than about 100 Myr [calc: SFR 1.65 M☉/yr × 100 Myr × M/L_V ≈ 0.07]. It is confined to the arms with width 2 × σ_Reid.
  * It is shifted downstream from the gas arms by Δβ = V0 τ (1/R − 1/R_C), with τ = 20 Myr and R_C = 6.66 kpc (DS01 eq. 29 and Table 2) [src formula and R_C, τ adopted].
  * This places the dust lanes on the upstream side of the young-star arms inside corotation, as in external grand-design spirals.
* Arm modulations are normalised so that every ring keeps its exponential azimuthal mean. The arms move light around; they do not add it.

---

## 6. Dust

### Model (DS01 disc + Reid arms)

* **τ_V/kpc = k · e^(−R/h_r) · sech²((z − z_warp)/h_z(R)) · (1 + A_d S_arm) / ⟨1 + A_d S_arm⟩_ring**
* **h_r = 0.28 R0** (DS01: 2.26 ± 0.16 kpc for R0 = 8 kpc).
* **h_z = 134.4 ± 8.5 pc**, flaring by 14.8 pc/kpc beyond 4.4 kpc [src, DS01 Table 1].
* Inside 0.5 R0 the density stays at its 0.5 R0 value times exp(−((R − 0.5 R0)/0.25 R0)²): DS01's central hole.
* DS01's arms have Gaussian half-width w = 64.1 pc/kpc × R. That is σ = 0.045 R, or 0.38 kpc at R0, close to Reid's 0.336 kpc. The model therefore puts the dust arms on Reid's centre-lines with A_d = 3 [calc from DS01 ρ_a/ρ_disc].
* DS01 reduce the Sgr-Car arm by a factor 0.41 [src]. Not applied.

### Normalisation

The azimuthal-mean midplane extinction at R0 is set to **1.0 mag/kpc in V** [unverified].

* Literature values run from about 0.7 mag/kpc (diffuse average over kpc paths) to the classic 1.8 mag/kpc.
* DS01 work in 240 µm units with κ_V = 0.0180 (MJy/sr)⁻¹ [src] and do not quote a single mag/kpc.

Checks on the result [calc]:

| Check | Model | Observed |
|---|---|---|
| A_V, Sun → Sgr A\* | 23.9 mag | A_Ks ≈ 2.4–2.7, i.e. A_V ≈ 20–45 depending on the extinction law [unverified] ✓ |
| Midplane A_V/kpc at the Sun's own azimuth (Local arm) | 1.28 mag/kpc | – |
| A_V, Sun → NGP | 0.22 mag | ≈ 0.05 [unverified] ✗ |

The NGP column is too high: the model has no Local Bubble, the ~100 pc cavity the Sun sits in. This only matters for the view from inside.

Face-on dust column (both halves) by radius:

| R (kpc) | A_V (mag) |
|---|---|
| 2 | 0.55 |
| 4 | 1.57 |
| 6 | 0.84 |
| 8.3 | 0.38 |
| 12 | 0.10 |

### Line of sight

* **A_V = 1.0857 ∫ τ_V ds**.
* Per-channel transmission is exp(−τ_V k_ch). With CCM89, R_V = 3.1, k = A_ch/A_V for linear sRGB is **[0.848, 1.014, 1.324]**. These come from the whole-Galaxy spectrum through a τ_V = 0.2 screen, so they are spectrally consistent [calc].
* A_B/A_V = 1.30, A_Hα/A_V = 0.82.
* The model is absorption only. Dust scatters about 60 % of what it intercepts in V, so a scattering renderer will show slightly brighter, bluer dust lanes face-on.

### What the dust does to the outside view [calc]

| View | Attenuation |
|---|---|
| Face-on | 0.28 mag, E(B−V) = 0.070 |
| Edge-on | 1.17 mag |
| Seen from M31 (i = 68.6°) | 0.57 mag |

Edge-on, the dust lane is the dominant optical feature: compare NGC 891 and NGC 4565.

---

## 7. HII regions and young stars

### WISE HII catalogue (Anderson 2014) [src]

* More than 8000 objects: about 1500 known HII regions, about 2500 radio-continuum candidates (about 95 % are real) and about 4000 radio-quiet candidates.
* About 1500 have distances.
* They are concentrated in the arms and the 4–8 kpc molecular ring, and more confined to the plane in the inner Galaxy.

### Total Hα

* The star-formation rate is 1.65 ± 0.19 M☉/yr (Licquia & Newman 2015, Kroupa IMF) [src].
* With log SFR = log L(Hα) − 41.27 (Kennicutt & Evans 2012) [unverified], **L(Hα) ≈ 3.1 × 10⁴¹ erg/s**, before dust [calc].
* With [NII], Hβ, [OIII] and [SII] at typical Galactic HII-region ratios [unverified], all the lines together give about 6.4 × 10⁴¹ erg/s = 1.7 × 10⁸ L☉.
* As luminance this is **about 0.4 % of the stellar luminance** [calc]. Hα sits where the eye's Y sensitivity is low.
* It is invisible in the whole-Galaxy colour. In the arms it shows as pink knots.
* Line colour: linear sRGB [2.24, 0.63, 1.03] at Y = 1 [calc]. It needs desaturation if clamped.
* Rough check: stellar continuum at 656 nm ≈ 1.4 × 10⁴⁰ erg/s/Å, so EW(Hα) ≈ 20 Å, typical of Sb–Sbc spirals [calc / unverified comparison].

### Placement

* HII regions and young stars go on the gas arms (Reid centre-lines, σ_Reid).
* Vertical: σ_z = 20 pc inside 7 kpc, plus 36 pc/kpc beyond [src].
* Bright young stellar light uses about 50 pc [unverified].
* Taper star formation inside about 3.5 kpc, the bar "desert", but keep the CMZ (R < 0.2 kpc) as a small active spot if desired.

---

## 8. Luminosity and colour

### Whole Galaxy [src]

**BHG16 Table 2** (from the LNB15 analogues):

* M_V = −21.37 ± 0.4, M_B = −20.70, M_I = −22.47.
* B−V = 0.73, g−r = 0.65.
* M/L_V = 1.70.

**LNB15 Table 3** (rest frame z = 0):

* M_V − 5 log h = −20.74 (+0.37 −0.39), i.e. −21.51 for h = 0.7.
* U−B 0.149, **B−V 0.744** (+0.068 −0.054), V−R 0.541, R−I 0.598.

**LNB15 Table 1:** g−r 0.682, u−r 2.043.

These are colours of Milky Way analogues seen from outside at modest inclination, so their own dust is included. The Milky Way is among the reddest and brightest spirals, a green-valley object.

Older estimates:

* de Vaucouleurs 1983: M_B = −20.2, B−V = 0.53.
* van der Kruit 1986, from Pioneer 10: M_B = −20.3, B−V = 0.83.

Flynn 2006: L_I = 3.8 ± 0.6 × 10¹⁰ L☉ (M_I ≈ −22.3) [src].

### Components in the model [calc]

The thin disc is normalised to the solar column, the thick disc as adopted above, and the bar by mass / M/L. Totals come from integrating the face-on render.

| Component | L_V (L☉) | Share |
|---|---|---|
| Thin disc, old | 2.02 × 10¹⁰ | 68 % |
| Thin disc, young (arms) | 1.0 × 10⁹ | 3.5 % |
| Thick disc | 3.9 × 10⁹ | 13 % |
| Bulge/bar (b/p) | 3.2 × 10⁹ | 11 % |
| Long bar | 6.5 × 10⁸ | 2 % |
| NSD | 5.7 × 10⁸ | 2 % |
| **Total** | **2.95 × 10¹⁰** | M_V = −21.37 |

The young share comes out at 3.5 %, not 8 %. Inside 3.5 kpc the young light is tapered, and where an arm is absent the light is not moved elsewhere (the ring normalisation has a floor). The total matches BHG16 exactly.

Bulge share in light ≈ 15 % (bar + NSD). The bulge-to-total mass ratio is 0.15 (Licquia & Newman 2015).

### Colours of the components

The B−V and V−I inputs are converted to spectra the same way as for `true_colors.json`:

1. Each colour index is turned into a band ratio relative to the Sun (U−B 0.166, B−V 0.653, V−Rc 0.356, R−I 0.345).
2. A smooth curve r(λ) is fitted so that the Sun × r(λ) has those Bessell UBVRI band averages (photon-weighted).
3. The SED is integrated against the CIE 1931 2° functions, XYZ is converted to linear sRGB (IEC 61966-2-1), and the result is normalised to Y = 1.

The method reproduces known spectra to about 2–3 % per channel (colorlib tests). As a check, the synthetic AB g−r of the LNB15 SED is 0.666, against the measured 0.682. The Sun comes out at 0.476 against 0.44–0.46.

| Component | Colour input | Linear sRGB (Y = 1) | Trust |
|---|---|---|---|
| Whole MW, face-on from outside (LNB15) | UBVRI | **[1.233, 0.947, 0.843]** | calc (src input) |
| Whole MW (BHG16) | UBVRI | [1.234, 0.945, 0.855] | calc |
| Thin disc, solar column (Flynn) | B−V 0.53, V−I 0.84 | [1.061, 0.976, 1.064] | calc |
| Solar column total (Flynn) | 0.58 / 0.90 | [1.094, 0.971, 1.011] | calc |
| Thick disc (Flynn) | 0.89 / 1.13 | [1.262, 0.949, 0.734] | calc |
| Bulge/bar (old, ~solar Z) | 0.95 / 1.20 | [1.296, 0.943, 0.689] | calc from unverified input |
| Young arm light (≤ 100 Myr) | 0.05 / 0.15 | [0.672, 1.023, 1.736] | calc from unverified input |
| Thin disc, old, calibrated (see below) | 0.63 / 0.92 | [1.120, 0.968, 0.962] | calc |
| Whole MW without dust (this model) | 0.674 | [1.154, 0.963, 0.917] | calc |
| Sun (reference) | – | [1.0975, 0.9768, 0.9432] | – |

**Calibration of the thin-disc colour.** The face-on render is made with the dust. Then the old thin-disc colour is solved so that the whole Galaxy, seen face-on through its own dust, has the LNB15 colour B−V = 0.744. Results:

* Old thin disc B−V = 0.63.
* Thin disc including the young light: 0.59. For comparison, the solar column is 0.53, which fits a disc that is redder inside the solar circle.
* **Whole Galaxy without dust: B−V = 0.674.**
* Face-on dust reddening E(B−V) = 0.070.

---

## 9. What an outside observer sees (calibration targets)

These come from the absorption-only model in V [calc]. Surface brightness does not depend on distance.

| Quantity | μ_V (mag/arcsec²) |
|---|---|
| Face-on, centre (50 pc pixel, NSD) | 15.8 |
| Face-on, ring at R0 | 23.1 (22.9 without dust; solar column measured at 22.93 [src]) |
| Edge-on, centre, peak (just off the dust lane) | 18.6 |
| Edge-on, centre, exact midplane (in the dust lane) | 22.2 |
| Edge-on, bulge at z = 1 kpc | 20.1 |
| Edge-on, projected R0, peak | 21.5 |

Sizes:

* R25 (face-on, B isophote at 25 mag/arcsec²) ≈ 11.8 kpc.
* R50 (V) ≈ 3.5 kpc. Lian 2024 [summary] give 5.75 kpc.

Total apparent magnitude in V (orthographic, including dust for that view):

| Observer | Distance | Inclination | m_V |
|---|---|---|---|
| Above the NGP (face-on) | 50 kpc | 0° | −2.6 |
| In the plane (edge-on) | 50 kpc | 90° | −1.7 |
| From the LMC | 49 kpc | 57° (from the south) | −2.5; the Galaxy spans about 35° |
| Above the NGP | 100 kpc | 0° | −1.1 |
| From M31 | 769 kpc | 68.6° (from the south) | **3.6**: naked eye, 2.2° across |

Seen from M31, the Milky Way is a 3.6-magnitude, slightly reddish smudge of 2.2°, comparable to how M31 looks to us (m_V ≈ 3.4).

### Analogues for a sanity check

* **Face-on:** M83 or NGC 1073/NGC 4314. BHG16 compare the projected b/p bulge to the "bar-lens" of NGC 4314.
* **Edge-on:** NGC 891 (closest in size and dust), or NGC 4565 (Sb with a boxy bulge and a sharp dust lane). Expect the same layered look: a thin dust lane of about 130 pc scale height cutting a disc of 300 pc scale height, a modest boxy bulge at about ±1 kpc, and a faint thick-disc envelope to 2–3 kpc at μ ≈ 24–25.

---

## 10. Rotation (only for a rotation animation)

* **Eilers 2019** [src]: v_c(R) = 229.0 ± 0.2 km/s − 1.7 ± 0.1 km/s/kpc × (R − R0) for 5–25 kpc. The systematic error is 2–5 % on v_c and 0.46 km/s/kpc on the slope.
* Inside 5 kpc the bar dominates. Use a rising curve, for example from McMillan 2017.
* McMillan 2017 NFW halo: ρ0 = 0.00854 M☉/pc³, r_h = 19.6 kpc, M_vir = 1.37 × 10¹² M☉ [src].
* Reid 2019: Θ0 = 236 ± 7 km/s for R0 = 8.15 kpc [src].
* One orbit at R0 takes 2π R0 / v_c ≈ 222 Myr [calc]. The bar turns once every 2π / Ω_p ≈ 164 Myr for Ω_p = 37.5 km/s/kpc [calc].

---

## 11. Where the literature disagrees

| Quantity | Range | Choice here |
|---|---|---|
| R0 | 8.18 (GRAVITY 2019) – 8.28 (GRAVITY 2021/22); masers 8.15 | 8.275 |
| z☉ | 5.5 (masers) – 20.8 (Bennett & Bovy) – 25 (BHG16) pc | 20.8 |
| Thin R_d | 2.15 (dynamical) – 2.6 (IR) – 3.0; or a broken profile (Lian 2024) | 2.6 |
| Thick R_d | 1.8 – 2.2 (high-α) vs 3.0 – 3.6 (geometric) | 2.0 |
| Thick normalisation | 4 % (BHG16) – 12 % (Jurić) of local density; Flynn's 18 % of local V light | 2.5 L☉/pc² |
| Bar angle | 27 (b/p) – 33° (long bar) | 28° |
| Ω_p | 33 – 43 km/s/kpc | 37.5 |
| Bulge mass | 0.9 (excess) – 1.7 × 10¹⁰ M☉ (box incl. disc) | 0.97 excess |
| Arm count | 4 major arms in young tracers (Reid); 2 dominant arms in old-star NIR (Drimmel 2000, Sct-Cen + Perseus) | 4 + Local, weak old arms |
| Norma–Outer and Sct-Cen–OSC joins | unmeasured behind the GC | joined, flagged |
| Total M_V | −21.37 (BHG16) – −21.51 (LNB15, h = 0.7); older works −20.5 | −21.37 |
| B−V | 0.53 (de Vaucouleurs) – 0.83 (van der Kruit); modern 0.73–0.744 | 0.744 (with dust) |
| Midplane A_V/kpc | 0.7 – 1.8 | 1.0 |

---

## 12. Recommendations for the renderer

### What matters at each scale

* **> 100 kpc** (M31 distance): a small reddish lens. Only the total flux (m_V ≈ 3.6 from M31), the integrated colour [1.23, 0.95, 0.84] and the disc + bulge shape matter. Arms barely register; dust only as a slight reddening and a dark lane if seen near edge-on.
* **30 – 100 kpc:** the bar and the bulge/disc light ratio, the 4 major arms as subtle brightness and colour ripples (young light bluish), and the dust lanes. The warp shows edge-on at the disc ends (± 0.8 kpc at 15 kpc). The thick disc appears as a faint envelope in deep stretches.
* **3 – 30 kpc** (inside the galactic view, flying out): individual arm structure, HII knots, the Local arm, OB associations. The dust becomes 3D, so volumetric absorption matters. Close to the Sun, real stars (HYG) take over from the smooth model.
* **< 1 kpc:** local structure that this model does not contain: the Local Bubble, Gould Belt/Radcliffe Wave, molecular clouds. Use 3D dust maps (Edenhofer 2023, Lallement 2022) [summary] if this range is ever shown.

### Procedural approach that stays faithful to the data

1. **Luminosity-weighted density, not artistic layers.**
   * Evaluate each component's V-band luminosity density (`Model.components`) and multiply by its Y = 1 colour.
   * Integrate along rays with per-channel transmission exp(−τ_V k_ch).
   * This is what the previews do. In Unreal it is a volumetric ray-march, or a 3D texture of (emission RGB, τ_V) baked from these functions.
   * Suggested 3D texture: 40 × 40 kpc at about 50 pc in-plane, with a non-uniform z (10 pc near the plane).
2. **Stars as points only where resolved.** At galactic distances the light is a continuum. Only scatter sprites drawn from the young component (and a few giants from the old disc) when the camera is within a few kpc. Draw the sprite positions from the arm density so that clumping follows real arms, not noise.
3. **Dust:** volumetric absorption with the DS01 profile, warped with the stars, on Reid's arm centre-lines. Optionally add single scattering with albedo 0.6 and forward-peaked phase (g ≈ 0.6) for the glow of dust lanes near the bulge.
4. **HII:** additive emission with the line colour, tied to the gas arms. Total luminance must stay ≈ 0.4 % of the stars. Small-scale clumping (individual HII regions) can come from the WISE catalogue positions where distances exist (about 1500 objects); elsewhere, statistical sprinkling along the arms is allowed but should be labelled as such.
5. **Exposure:** physical. Surface brightness 22.9 mag/arcsec² at R0 is about 7.5 × 10⁻⁵ cd/m², from L = 1.08 × 10⁵ · 10^(−0.4 μ) cd/m² [calc]. Use the same photometric pipeline as the planets: L☉,V and M☉,V = 4.81. Brighten only with an exposure value, never by changing the model.
6. **Calibration tests** to automate:
   * Face-on R0-ring μ_V = 23.1 ± 0.3.
   * Integrated face-on B−V = 0.74 ± 0.06.
   * M_V = −21.37 ± 0.4.
   * m_V from M31 = 3.6 ± 0.5.
   * A_V to Sgr A\* = 20–45.
   * Edge-on attenuation about 1.2 mag.

### What must NOT be invented: the far side

* **Measured by parallax:** only the arcs in Table 2. These cover roughly a third of the disc on our side of the Galactic centre: β from about −23° to 115°, R from 4 to 13 kpc.
* **Kinematic only:** everything behind the bar and the GC (the Norma → Outer join, Sct-Cen → OSC, the inner Perseus and Sgr-Car ends). Kinematic distances fail near l = 0 and l = 180. Reid's Fig. 10 shows a dearth of sources within ±12° of the GC direction.

The renderer should:

1. Draw the far-side arms with the same smooth model, never with invented sub-structure (spurs, feathers, clusters) that implies knowledge. Unknown means smooth, not empty.
2. Offer an **"honest map" toggle** that tints or desaturates arm segments by status. `preview_arms_status.png` shows this: pale yellow = measured, purple = everything else. A "measured only" mode can render arms only where status is `measured`, `tangency`, `co_traced` or `gaia_young`.
3. Not place HII knots or bright young clusters along extrapolated segments as if catalogued. Use the WISE catalogue only where it has distances.
4. Never invent a "far side" bar asymmetry. The b/p bulge was fitted assuming 8-fold symmetry (WG13), and the long bar is fitted on the near side.
5. Keep the warp's sign and line of nodes from Chen 2019. Beyond 15 kpc the HI warp grows asymmetric (larger in the north). Do not exaggerate it.
6. Label the Sun's position and the "zone of avoidance" behind the GC if a caption is ever shown.

---

## 13. Files

* `tests/milkyway_model.json`: all parameters (value, unit, uncertainty, source, trust) plus the computed checks.
* `source/milkyway_dl/mwmodel.py`: density functions, arm centre-lines, dust, frame transforms, extinction law.
* `source/milkyway_dl/build_model.py`: computes colours, renders and calibration numbers, and writes the JSON. Run with `python -I build_model.py`; it takes about 7 minutes.
* Preview images:
  * `source/milkyway_dl/preview_faceon.png`: from the NGP, 50 pc pixels, ±20 kpc, Sun marked yellow.
  * `preview_edgeon.png`: observer at +y, true aspect. `preview_edgeon_z_x2.png` has z stretched ×2.
  * `preview_m31view.png`: as seen from M31.
  * `preview_faceon_dust_AV.png`: log A_V column.
  * `preview_arms_status.png`: arm segments by status.
  * All use an asinh stretch of the V-band luminance with softening at 23 mag/arcsec², so they are visual checks, not calibrated photographs.
* `source/milkyway_dl/build_log.txt`: numbers printed by the last build.
