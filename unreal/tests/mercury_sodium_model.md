# Mercury's sodium exosphere and tail: a model for the particle sim

Numbers for code are in `mercury_sodium_model.json`. This file explains where they come from. Researched 2026-11-22.

Confidence key: **[computed]** = derived here from primary data, and repeatable. **[measured]** = a published observation. **[derived]** = simple arithmetic on published numbers. **[model choice]** = a sensible assumption, not a measurement.

---

## 1. Radiation-pressure acceleration on Na

### Method [computed]
I did not copy a figure. I recomputed the g-factor from the solar spectrum itself:

- Solar spectrum: Kurucz (2005) high-resolution solar irradiance, Thuillier et al. (2004) absolute calibration, at 1 AU, vacuum wavelengths, about 0.0006 nm sampling. Source: `http://kurucz.harvard.edu/sun/irradiance2005/irradthu.dat` (19.5 MB, copy in `source/mercury_dl/kurucz/`).
- Lines (NIST, vacuum): D2 589.1583 nm, f = 0.6405; D1 589.7558 nm, f = 0.3199.
- g_i = (πe²/m_e c) · f_i · F_ν(λ_i(1 − v/c)), with F_ν in photons cm⁻² s⁻¹ Hz⁻¹. An atom receding at +v sees the solar spectrum redshifted, so it samples the solar spectrum at λ₀(1 − v/c).
- a = Σ g_i · h/(m_Na λ_i) = g × 0.02945 m s⁻² per (photon s⁻¹). Re-emission is isotropic, so it adds no net push.
- Scaling: g, a ∝ 1/r².

Checks:
- The solar D-line cores in the atlas sit at +0.56 km/s (gravitational redshift minus convective blueshift). So the minimum g is at **v ≈ −0.5 km/s**, not at 0. This creates the small asymmetry between the inbound and outbound legs.
- Off-line continuum at 1 AU: g_total ≈ 16.2 s⁻¹, a ≈ 0.48 m s⁻².
- Line minimum at 1 AU: g_total = 0.78 s⁻¹, a = 0.023 m s⁻². That is a factor of ~20 below the continuum.

### Table at 1 AU (selected rows; the full grid is in the JSON: −20…+20 km/s every 0.5, and −150…+150 every 5)

| v (km/s) | g_D1 | g_D2 | g_total (s⁻¹) | a (m s⁻²) |
|---|---|---|---|---|
| −10 | 2.73 | 4.55 | 7.28 | 0.215 |
| −8 | 2.19 | 3.66 | 5.85 | 0.172 |
| −6 | 1.36 | 2.18 | 3.54 | 0.104 |
| −4 | 0.59 | 0.94 | 1.53 | 0.045 |
| −2 | 0.32 | 0.54 | 0.85 | 0.025 |
| −0.5 | 0.29 | 0.49 | 0.78 | 0.023 |
| 0 | 0.30 | 0.50 | 0.80 | 0.023 |
| +2 | 0.48 | 0.78 | 1.26 | 0.037 |
| +4 | 1.11 | 1.80 | 2.92 | 0.086 |
| +6 | 1.98 | 3.33 | 5.31 | 0.157 |
| +8 | 2.56 | 4.35 | 6.91 | 0.204 |
| +10 | 2.93 | 4.96 | 7.89 | 0.232 |

**Important for the sim:** look up g using each atom's **own** heliocentric radial velocity, not Mercury's. Atoms pushed down-tail at 10–60 km/s leave the Fraunhofer well. Their g rises toward the continuum (16 s⁻¹ at 1 AU, which is 4.9 m s⁻² at perihelion, more than Mercury's surface gravity). This runaway is why the tail grows so long.

### Over a Mercury year (orbit a = 0.38710 AU, e = 0.20563; maximum radial speed ±10.06 km/s) [computed]

| TAA (°) | r (AU) | v_r (km/s) | a (m s⁻²) | a / g_Mercury (3.70) |
|---|---|---|---|---|
| 0 | 0.3075 | 0 | 0.25 | 0.07 |
| 20 | 0.3107 | +3.4 | 0.70 | 0.19 |
| 40 | 0.3203 | +6.5 | 1.66 | 0.45 |
| **61.6** | 0.3377 | +8.85 | **1.90** | **0.514** (maximum) |
| 90 | 0.3707 | +10.1 | 1.70 | 0.46 |
| 120 | 0.4132 | +8.7 | 1.26 | 0.34 |
| 150 | 0.4511 | +5.0 | 0.61 | 0.16 |
| **183** | 0.4665 | −0.6 | **0.105** | **0.028** (minimum) |
| 210 | 0.4511 | −5.0 | 0.35 | 0.09 |
| 240 | 0.4132 | −8.7 | 1.11 | 0.30 |
| 290 | 0.3464 | −9.45 | 1.71 | 0.46 (second peak) |
| 330 | 0.3147 | −5.0 | 0.71 | 0.19 |

The JSON has every 5°.

**Literature cross-check:**
- Jasinski et al. (2021) say the g-value peaks at TAA 60° and 300° and is smallest at 180°.
- Schmidt et al. (EPSC2012-766) put the peak acceleration at about half of surface gravity.
- The Burger et al. abstract (EPSC-DPS2025-685) says g changes by more than 10× over a Mercury year.

My curve matches all three: a peak of 0.51 g, a range of 18×, and the same peak positions. The original curves are in Smyth & Marconi (1995, ApJ 441, 839) and Killen et al. (2009, ApJS 182, 667, doi:10.1088/0067-0049/182/2/667). I did not reach their tables online, so the comparison is qualitative.

**Uncertainty: ~5%.** This covers the irradiance calibration (2–3%), the f-values (<1%) and solar variability in the line core (a few %). Near the line minimum, the atoms' own thermal width (1200 K Na gives about 1.5 km/s FWHM) smooths g(v). This can raise the floor by up to ~20%. Hyperfine splitting (~0.002 nm) is negligible against the solar line width.

## 2. Photoionization lifetime [measured / compiled]

- **τ(1 AU) = 1.69 × 10⁵ s (47 h).** This is the quiet-Sun value from Huebner et al. (1992), and the Hale-Bopp sodium tail supports it (Cremonese et al. 1997, ApJ 490, L199, arXiv:astro-ph/9710022).
- Huebner & Mukherjee (2015, PSS 106, 11) give a rate of ~7 × 10⁻⁶ s⁻¹, which is ~1.4 × 10⁵ s or 37–40 h (as cited by the 2023 Phaethon paper, arXiv:2303.17625).
- **Range used: 1.3–1.7 × 10⁵ s.** An active Sun makes it ~20–30% shorter.
- Scaling: τ(r) = τ₁AU · r². That gives **1.2–1.6 × 10⁴ s (3.3–4.4 h) at perihelion** and **2.8–3.7 × 10⁴ s (8–10 h) at aphelion**.
- In the sim, fade each atom with survival = exp(−∫dt/τ(r(t))).
- Measured exospheric loss to photoionization: ~1 × 10²⁴ atoms/s, up to 4 × 10²⁴ at perihelion (Jasinski et al. 2021, GRL 48, e2021GL092980, CC BY 4.0). This is larger than the loss to radiation-driven escape.

## 3. Source

| Quantity | Value | Source |
|---|---|---|
| Dayside exospheric Na content | ~4 × 10²⁸ atoms | Jasinski et al. 2021 |
| Gross supply including re-adsorbed atoms | 6 × 10²⁵ atoms/s | Jasinski et al. 2021 (net is "much lower") |
| Net PSD source flux | 10⁶–10⁷ cm⁻² s⁻¹ | Burger et al. 2010, Icarus 209, 63 (MASCS flybys) |
| → net source over the dayside (3.74 × 10¹⁷ cm²) | **4 × 10²³ – 4 × 10²⁴ atoms/s** | [derived] |
| Escape into the tail (radiation-driven) | **5–13 × 10²³ atoms/s**; peak 1.26 × 10²⁴ at TAA 68° | Schmidt et al. 2010, Icarus 207, 9 |
| Tail flux on 2001-05-26 | ~1 × 10²³ atoms/s (1–10% of production) | Potter, Killen & Morgan 2002, MAPS 37, 1165 |

**Processes and launch speeds:**
- **Photon-stimulated desorption (PSD) dominates** (Burger 2010; Cassidy et al. 2015, Icarus 248, 547). Atoms leave as a Maxwellian of about 1200–1500 K, a mean of ~1 km/s. Lierle & Schmidt (2025, JGR Planets, arXiv:2505.23915) measured Na gas at 1200–1300 K at low and mid latitudes, about 200 K hotter at the poles and terminator.
- **Micrometeoroid impact vaporization** supplies up to ~15% (Burger 2010). It is hot (3000–5000 K) and dawn-enhanced.
- **Ion sputtering and electron-stimulated desorption** are minor and concentrated at high latitudes. They have a fast tail above 4 km/s.
- Tail atoms show velocities up to 4 km/s normal to the tail (Potter 2002), so an energetic component feeds the tail. Escape speed is 4.25 km/s, but radiation pressure lowers the effective barrier near the terminator.

**Recommended emitter [model choice]:**
- Position: dayside, weighted by cos(SZA).
- Speed: 70% from a 1300 K Maxwell flux distribution and 30% from a 4000 K one.
- Direction: cosine law about the local normal.
- Normalise so that the fraction escaping matches 0.5–1.3 × 10²⁴ atoms/s at tail-favourable TAA.

## 4. The observed tail

**Length**
- **~1400 R_M (~3.4 × 10⁶ km, ~1.5° on the sky)**: Baumgardner, Wilson & Mendillo 2008, GRL 35, doi:10.1029/2007GL032337. The Boston University press release says "more than 2.5 million km".
- **Up to ~1500 R_M**: Schmidt et al. 2010; repeated in Burger et al. EPSC-DPS2025-685.
- 40,000 km in 2001 and 80,000 km in 2002 from small fields of view (Potter et al. 2002 and their DPS 2002 abstract). Atoms reach 11 km/s at 40,000 km.
- **"24 million km"**: this comes from Spaceweather.com and was repeated by Live Science and Space.com for Sebastian Voltmer's 2023-04-12 image (TAA ≈ 66°, near the peak). Bellavia's EarthSky photos also use it. **It is not peer-reviewed.**
  - It is physically possible only as a very faint end, roughly 1 R or less. Atoms take ~1.3 × 10⁵ s to get there even at continuum g, which is about 5 photoionization lifetimes, so <1% survive.
  - Use 3.5 × 10⁶ km for the main tail. If you draw beyond that, make it a fading extension and label it.

**Brightness (column, Rayleighs)**

| Where | Brightness | Source |
|---|---|---|
| Dayside exosphere | ~0.4–6.5 MR | [derived] from N ≈ 10¹¹ cm⁻² and g at Mercury 3.6–65 s⁻¹ |
| Near-planet tail, MESSENGER flyby 1 (TAA ≈ 285°) | up to 40 kR | NASA PIA10396 (MASCS/UVVS) |
| 430 R_M (1.05 × 10⁶ km) | 100–200 R, typical ground-based | Schmidt et al. EPSC2010-419 |
| Same distance, STEREO HI-1 broadband | ~7 kR claimed | same abstract; the authors think it is probably not sodium |

Interpolated profile [low confidence]: **B(d) ≈ 40 kR · (d / 3 R_M)^−1.13**. That gives:
- ~10 kR at 10 R_M
- ~760 R at 100 R_M
- ~150 R at 430 R_M
- ~60 R at 1000 R_M
- ~40 R at 1500 R_M

The measured detection edge sits around tens of R. Make the sim's own density govern the result, and use this law only to check it.

**Seasons**
- Radiation pressure is strongest at TAA ~30–110° (outbound) and ~240–320° (inbound). It is weakest within about ±20° of perihelion and around 150–210° (aphelion).
- Schmidt et al. (2010) found that escape correlates with radiation pressure, with a maximum of 1.26 × 10²⁴ atoms/s at TAA 68°.
- **Caveat:** they saw no tail beyond 120 R_M on 14 Jan 2008 (TAA ≈ 285°, computed from J2000 elements) or in July 2008 (TAA ≈ 319°). The acceleration on 14 Jan 2008 is ~0.45 g, so the supply varies too. A reasonable approach is to modulate the source ±50% randomly per apparition.

**Direction and curvature**
- The tail points anti-sunward and lags behind Mercury's orbital motion, like a curved comet tail. In Mercury's rotating frame, the Coriolis lag is lateral offset / downtail distance ≈ (2/3) ω t, with ω = v_t / r ≈ 1.06 × 10⁻⁶ rad/s at TAA 60°.
- That gives about 1.3° at 10⁶ km and ~2.5° at 3.5 × 10⁶ km.
- Integrating particles in the heliocentric frame (Sun gravity + radiation pressure + Mercury gravity) reproduces this automatically. Mercury's gravity matters only within ~10 R_M.

## 5. Photometry: Rayleighs to luminance [computed]

- 1 R = 10¹⁰/(4π) = 7.958 × 10⁸ photons s⁻¹ m⁻² sr⁻¹.
- Mean photon energy, with D2:D1 weighted 2:1, is 3.3705 × 10⁻¹⁹ J. So 1 R = **2.682 × 10⁻¹⁰ W m⁻² sr⁻¹**.
- Photopic V(589 nm) ≈ 0.765 (CIE 1924, interpolated from 585/590 nm), so 683 × 0.765 = 522 lm/W.
- **1 R = 1.40 × 10⁻⁷ cd/m² (photopic)**, or 3.1 × 10⁻⁸ scotopic cd/m² (V′ ≈ 0.069, 1700 lm/W).

Examples:
- 1 MR (dayside) → 0.14 cd/m²
- 40 kR → 5.6 × 10⁻³ cd/m²
- 150 R → 2.1 × 10⁻⁵ cd/m²
- 10 R → 1.4 × 10⁻⁶ cd/m²

**Naked eye: no.**
- The brightest part of the tail, at 10⁶ km, is ~2 × 10⁻⁵ cd/m². That is ~10× below a perfectly dark sky (22 mag/arcsec² ≈ 1.7 × 10⁻⁴ cd/m²).
- Mercury is never more than 28° from the Sun, so it is only seen in twilight, where the sky is about 10⁻² to 1 cd/m².
- Near the planet the exosphere is drowned by Mercury's own disk.
- Voltmer, via Spaceweather.com: "Without such a filter, Mercury's tail is almost invisible to the naked eye."
- Every real image used a sodium-D narrowband filter (~1–10 nm) plus long, stacked, stretched exposures.

So the renderer must boost it by 10⁴–10⁶ and always show the label **"ảnh lọc sóng hẹp, phóng sáng"**. The hue should be the 589 nm sodium orange-yellow (sRGB ≈ (255, 200, 0) before tone mapping).

## 6. Reference images

| Image | What it shows | Licence | Local copy |
|---|---|---|---|
| NASA PIA10396 (2008-01-30) [link](https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia10/pia10396/PIA10396.jpg) | MESSENGER MASCS/UVVS flyby-1 Na tail, up to 40 kR | NASA, credit NASA/Univ. Colorado/JHU APL/CIW | `source/mercury_dl/ref_images/PIA10396.jpg` |
| NASA PIA19418 (2015-04-16) [link](https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia19/pia19418/PIA19418.jpg) (TIFF 36 MB also available) | 4-year MASCS composite of the exosphere and tail | NASA, credit NASA/JHU APL/CIW | `source/mercury_dl/ref_images/PIA19418.jpg` |
| Baumgardner et al. 2008 / BU press release ([EurekAlert](https://www.eurekalert.org/pub_releases/2008-02/bu-bua020508.php)) | 1.5° wide-field tail | BU press image, reference only | – |
| Voltmer 2023-04-12 ([Live Science](https://www.livescience.com/space/mercury/see-mercurys-giant-comet-like-tail-in-stunning-new-image-as-it-passes-close-to-the-sun)) | amateur Na-filter image, TAA 66° | © photographer, reference only | – |

I found no public BepiColombo sodium-tail image to use.

## Citations
- Baumgardner J., Wilson J., Mendillo M. 2008, GRL 35, doi:10.1029/2007GL032337
- Burger M.H. et al. 2010, Icarus 209, 63, "Monte Carlo modeling of sodium in Mercury's exosphere during the first two MESSENGER flybys"
- Burger M.H., Killen R.M., Vervack R.J., Schmidt C.A., EPSC-DPS2025-685, https://meetingorganizer.copernicus.org/EPSC-DPS2025/EPSC-DPS2025-685.html
- Cassidy T.A. et al. 2015, Icarus 248, 547
- Cremonese G. et al. 1997, ApJ 490, L199, arXiv:astro-ph/9710022
- Huebner W.F., Keady J.J., Lyon S.P. 1992, Ap&SS 195, 1; Huebner W.F. & Mukherjee J. 2015, PSS 106, 11
- Jasinski J.M. et al. 2021, GRL 48, e2021GL092980, doi:10.1029/2021GL092980 (https://pmc.ncbi.nlm.nih.gov/articles/PMC8243941/)
- Killen R.M. et al. 2009, ApJS 182, 667
- Kurucz R.L. 2005 solar irradiance, http://kurucz.harvard.edu/sun/irradiance2005/ ; Thuillier G. et al. 2004
- Lierle P. & Schmidt C. 2025, JGR Planets, arXiv:2505.23915
- Potter A.E., Killen R.M., Morgan T.H. 2002, Meteoritics & Planet. Sci. 37, 1165
- Schmidt C.A., Wilson J.K., Baumgardner J., Mendillo M. 2010, Icarus 207, 9, doi:10.1016/j.icarus.2009.10.017
- Schmidt C. et al. EPSC2010-419 (STEREO observations of extended emissions)
- Smyth W.H. & Marconi M.L. 1995, ApJ 441, 839

The journal/volume/page for Burger 2010, Cassidy 2015, Killen 2009, Smyth & Marconi 1995 and Huebner 1992/2015 come from memory and secondary citations. I did not open those papers.

Scripts used to compute the tables are not kept in the repo. To reproduce: integrate `irradthu.dat` as described in §1.
