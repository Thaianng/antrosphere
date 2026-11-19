# Black-hole view: research notes (Sgr A*, M87*)

Data: `tests/blackhole_model.json`. Scripts: `source/bh_dl/bh_tracer.py` (numpy-only reference tracer) and
`source/bh_dl/build_model.py` (builds the JSON and the previews). Papers and their extracted text are in `source/bh_dl/papers/`.

Trust labels used below:

* **[src]**: read in the paper itself (arXiv/journal PDF → pdftotext → read).
* **[calc]**: computed by the scripts from sourced inputs.
* **[summary]**: from a web-search summary only.
* **[unverified]**: from memory, or an assumption I adopted.

Units: M = GM/c² (r_g). Position angles (PA) are measured east of north.

---

## 0. Key results

| Quantity | Value | Trust |
|---|---|---|
| Sgr A* mass | 4.297 ± 0.012 × 10⁶ M☉ (GRAVITY 2022) | src |
| Sgr A* distance R0 | 8275 ± 9 ± 33 pc (GRAVITY 2021) | src |
| θ_g Sgr A* | **5.126 µas** (Keck/Do 2019: 4.92) | calc |
| r_g Sgr A* | 6.345 × 10⁹ m = 0.0424 AU; GM/c³ = 21.2 s | calc |
| EHT Sgr A* ring | 51.8 ± 2.3 µas; W/d 30–50 %; A 0.04–0.3; PA unconstrained; 2.4 Jy | src |
| Sgr A* orientation (GRAVITY flares) | i = 155 ± 5° (clockwise), Ω = 177 ± 24°; L points away from Earth; observer-side pole at PA 87° | src / calc |
| M87* θ_g | 3.8 ± 0.4 µas (EHT 2019); 3.62 (EHT 2025); **3.16 ± 0.08 (stars, 2026)** | src |
| M87* ring | 42 ± 3 µas, A 0.20–0.27, PA 150–200° (2017); 43.3 µas, PA ≈ 209° (2018) | src / summary |
| Model ring, M87* (i = 17°, 20 µas blur) | d = 10.99 M = **41.8 µas**, A = 0.20, bright/faint 2.2 | calc |
| Model ring, Sgr A* (i = 30°, γ = −0.85, 20 µas blur) | d = 51.9 µas (fitted), A = 0.36, bright/faint 4.5 | calc |
| Critical curve (shadow edge at ∞) | b_c = √27 = 5.196 M → 53.3 µas (Sgr A*), 39.5 µas (M87*) | calc |
| Synge shadow radius at r = 10, 30, 100, 1000 M | 27.695°, 9.6327°, 2.9486°, 0.29742° | calc |
| Deflection α(b) for b = 5.3, 6, 8, 10, 20, 50, 100 M | 203.855°, 98.514°, 49.202°, 33.827°, 13.530°, 4.8749°, 2.3619° | calc |
| Sgr A* in V (unreddened, extrapolated) | quiescent M_V ≈ +4.7 (≈ the Sun); flares M_V ≈ 0 to −2 | calc |
| Luminance of Sgr A*'s optical glow | **~10⁵–10⁶ cd/m²** quiescent, 10⁷–10⁸ in flares | calc |
| NSC sky from inside (V, no extinction) | μ_V ≈ 10–14 mag/arcsec²; mean 0.5–1.9 cd/m² at 1–0.01 pc | calc |
| S2 seen from the hole | M_V ≈ −3.6 ± 0.4; ~110 lx (apocentre) to ~3 × 10⁴ lx (pericentre) | calc |

**The main correction to the brief:** the visible-light view from 30 r_g is not "lensed starlight and essentially no disc".
Sgr A* emits only about one solar luminosity in V. But it comes from a region a few r_g across. Its surface brightness is
therefore 10⁵ times higher than the brightest starlit sky the NSC can provide. It fills tens of degrees around the shadow.
If the near-IR spectrum continues into the optical, the eye would see a white glowing haze with a black shadow in it, and
the lensed galaxy would be lost in its glare. See §A4.

---

## A. Sgr A*

### A1. Mass, distance, θ_g

* **GRAVITY 2022** (A&A 657, L12, Table B.1): four-star fit (S2, S29, S38, S55): M = 4.297 ± 0.012 × 10⁶ M☉, R0 = 8277 ± 9 pc [src].
* **GRAVITY 2021** (A&A 647, A59, eq. 38): R0 = 8275 ± 9 (stat) ± 33 (sys) pc, with M = 4.297 ± 0.013 [src].
  This is what `milkyway_model.json` uses, so I keep 8275.
* **GRAVITY 2019** (A&A 625, L10): 8178 ± 13 ± 22 pc and 4.152 × 10⁶ M☉ [src]. The 2021 optical-aberration correction supersedes it.
* **Do et al. 2019** (Science 365, 664), Keck: 3.964 ± 0.047 ± 0.026 × 10⁶ M☉ and 7946 ± 50 ± 32 pc with GR fixed
  (3.984 × 10⁶ and 7971 pc with the redshift parameter free) [src].
  Rescaled to 8277 pc with M ∝ R0² it gives 4.299 × 10⁶ (GRAVITY 2022 Table B.1) [src].
  So Keck and VLTI agree on M/R0², and disagree by 4 % on R0.
* **θ_g = GM/(c²R0) = 5.126 µas** [calc]. EHT Paper I Table 1 quotes 5.125 ± 0.009 ± 0.020 µas for VLTI and 4.92 ± 0.03 ± 0.01 µas for Keck [src].
  The EHT's own image-based value is 4.8 (+1.4 −0.7) µas [src], consistent with both but 20× less precise.
* Distance modulus 14.589 [calc].

### A2. Spin, inclination and orientation on the sky

* **EHT 2022** (Papers I, V): all edge-on models fail. Only two fiducial GRMHD models pass every constraint: MAD, prograde spin (a* = 0.5 or 0.94),
  i = 30°, R_high = 160 [src]. Spin is otherwise unconstrained.
  The ring's brightness-asymmetry PA is **not** constrained (Paper I Table 1 note a) [src]. EHT cannot distinguish i from 180° − i.
* **GRAVITY 2023** (A&A 677, L10, Table 2): NIR flares orbit at R = 8.9 (+1.5 −1.3) r_g with a period of 60 ± 3 min.
  Their inclination is i = 154.9 ± 4.6°, so the motion is clockwise on the sky; polarimetry alone gives 157 ± 5°.
  The orbit's position angle is Ω = 177 (+24 −23)° [src]. The flares' angular momentum lines up with the clockwise stellar disc.
* EHT Paper VII (2024, polarisation) cites GRAVITY astrometry and Wielgus 2022 230 GHz polarimetry as evidence of clockwise motion [src].
* [calc] In the orbit convention of §A6, the flare angular momentum L = (north −0.020, east −0.424, away +0.906).
  It points **away** from Earth, 25° from the line of sight. Its sky projection is at PA 267°.
  The pole facing Earth projects to **PA 87°**. In the model image (clockwise flow, observer-side pole at PA 87°), the Doppler-bright side is at PA ≈ 357° (north).
  This is a model prediction, not an observation.
* Recommendation: spin axis along the GRAVITY flare normal (i = 155°, Ω = 177°), Schwarzschild metric.
  At i ≈ 25–30°, Kerr with a* ≤ 0.94 changes the shadow size by only a few per cent [unverified].
  If Kerr is added later, a* = 0.5–0.94 prograde is what the EHT favours.

### A3. EHT 2017 results (Paper I Table 1)

* Ring diameter 51.8 ± 2.3 µas = 10.1 M with GRAVITY θ_g.
* Fractional width 30–50 %. Brightness asymmetry A = 0.04–0.3, i.e. bright/faint = (1+2A)/(1−2A) = 1.2–4. Asymmetry PA not constrained.
* Shadow diameter 48.7 ± 7.0 µas [src].
* Flux at 230 GHz: benchmark 2.4 Jy (the movie total in Paper III is 2.3 Jy).
  The fractional variability is about 9 % across days and 4–13 % within a night, an order of magnitude more than scintillation [src].
* L_bol = 6.8–9.2 × 10³⁵ erg/s (Paper V). L_Edd = 5.2 × 10⁴⁴ erg/s, so L/L_Edd ≈ 1.5 × 10⁻⁹ [src].
* Variability: GM/c³ = 21 s, and the orbital period at the ISCO is ~30 min [calc/unverified]. The image changes within minutes.
  The EHT ring is a 12-hour average and the published picture is one mode among several.

### A4. Visible and near-IR light: what the eye would see

**Measured (NIR)** [src, GRAVITY 2020, A&A 638, A2]:

* The median dereddened K flux is 1.1 ± 0.3 mJy at 2.2 µm, with A_Ks = 2.43 ± 0.07.
* Percentiles: 5 % is 0.3, 95 % is 5–12 mJy. Fluxes below 0.1 mJy are hardly ever seen.
* Flares reach ~10 mJy several times a day. The record is 70 mJy (Do 2019).
* Spectral slope: flares ≈ +0.5 in the source's own notation (I read this as νF_ν ∝ ν^0.5, i.e. F_ν ∝ ν^−0.5). The quiescent slope is ≈ −2 (Gillessen 2006 via GRAVITY 2020).
* νL_ν(2.2 µm, median) = 3.3 L☉ [calc].

**Optical, extrapolated** [calc]. A power law from 2.2 µm to 0.55 µm, D = 8275 pc, no extinction:

| state | F_V (mJy) | V from Earth, unreddened | M_V | νL_ν(V) |
|---|---|---|---|---|
| quiescent, α = −3 | 0.017 | 20.8 | +6.2 | 0.2 L☉ |
| quiescent, α = −2 | 0.069 | 19.3 | **+4.7** | 0.8 L☉ |
| median, α = −0.5 | 0.55 | 17.1 | +2.5 | 6 L☉ |
| flare 10 mJy | 5.0 | 14.7 | +0.1 | 58 L☉ |
| flare 70 mJy | 35 | 12.5 | −2.0 | 410 L☉ |

From Earth, A_V ≈ 30 [unverified, typical GC value] puts it at V ≈ 43–51. It has never been seen optically.

**SED**: the submillimetre bump peaks at ν ~ 0.3–1 THz [unverified]. L_bol ≈ 7–9 × 10³⁵ erg/s ≈ 200 L☉ [src].
Only ~0.5 % of that is emitted in V.

**Surface brightness** — the key point:

* The NIR comes from within ~10 r_g (flares at 9 r_g, GRAVITY 2023). For an emitting disc of radius R_em seen from far away: I_ν = F_ν/(π (R_em θ_g)²).
* Luminance L = 683 ∫ I_λ ȳ dλ [calc]:
  * R_em = 5 r_g: 1.0 × 10⁶ cd/m² quiescent (α = −2), 7 × 10⁷ in a 10 mJy flare.
  * R_em = 10 r_g: 2.6 × 10⁵ and 1.8 × 10⁷ cd/m².
* Lensing conserves I_ν/ν³. A static camera at 30 r_g sees the same luminance, times g⁴ ≈ (1−2/30)⁻² ≈ 1.15.
* For comparison: a frosted lamp is ~10⁵ cd/m², a white cloud in sunlight ~10⁴, and the NIR-inferred glow is a weak "Sun-luminosity" source spread over a ~100 R☉-sized region.
* The starlit NSC sky is ~1 cd/m² (§A5). The lensed galaxy and the NSC behind the hole are therefore **10⁵–10⁶× fainter** than the flow.

**Colour** [calc], linear sRGB with Y = 1:

| spectrum | linear sRGB |
|---|---|
| F_ν ∝ ν⁻² | [1.20, 0.95, 0.91], a warm white |
| F_ν ∝ ν⁻⁰·⁵ | [0.98, 0.98, 1.29], a blue-white |
| F_ν ∝ ν⁻³ | [1.36, 0.92, 0.71], a pale orange |

**Conclusion.** "Lensed starlight + essentially no visible disc" holds only if the quiescent optical spectrum cuts off exponentially
between 2 µm and 0.5 µm. That is possible for the thermal tail of a ~10¹¹ K electron population [unverified] and cannot be tested (A_V ≈ 30).
During flares the NIR-to-X-ray synchrotron spectrum must pass through the optical, so a bright optical glow certainly exists then.

For the renderer:

* Default visible mode: draw the flow as a glow with the 230 GHz model's geometry. Normalise it to M_V ≈ +4.7 for quiescence, with a stated factor-~10 uncertainty, and flare excursions up to M_V ≈ −2.
* Add a clearly labelled toggle "hide accretion flow (shows lensing of the background only)".
* With auto-exposure on the glow, the stars vanish. This is physically right.

### A5. The nuclear star cluster

**Structure** [src]:

* Mass 2.5 ± 0.4 × 10⁷ M☉ (Schödel 2014). Other published values span 2.1–4.2 × 10⁷ (Neumayer 2020).
  `milkyway_model.json` carries 1.8 × 10⁷ via BHG16, which sits within that range.
* r_eff = 4.2 ± 0.4 pc at 4.5 µm (7.2 ± 2.0 pc in Ks, Fritz 2016). Axis ratio q = 0.71.
* L_4.5µm = 4.1 × 10⁷ L☉, L_Ks = 5.2 ± 3.0 × 10⁷ L☉.
* About 80 % of the mass is old (>5 Gyr K/M giants and red clump). About 200 young O/WR/B stars sit inside 0.5 pc.

**Density** (Schödel 2018, A&A 609, A27): a 3D Nuker law,
ρ(r) = ρ(r_b) 2^((β−γ)/α) (r/r_b)^−γ [1 + (r/r_b)^α]^((γ−β)/α), with r_b = 3.1 pc, γ = 1.11 (abstract: 1.13 ± 0.03 ± 0.05), β = 3.8, α = 10 (fixed) [src].

* Normalised to 2.5 × 10⁷ M☉ it gives ρ(0.01, 0.1, 1 pc) = 2.25 × 10⁷, 1.75 × 10⁶, 1.36 × 10⁵ M☉/pc³ and M(<1 pc) = 9.0 × 10⁵ M☉ [calc].
* The paper's Table 3 gives 2.7 × 10⁷, 2.0 × 10⁶, 1.5 × 10⁵ and 1.0 × 10⁶ [src]: agreement within 10–17 %.

**V luminosity** [calc]:

* L_Ks, an old metal-rich colour (V−Ks) ≈ 3.1 [unverified] and (V−Ks)☉ = 1.54 give L_V ≈ 1.2 × 10⁷ L☉.
* I adopt M/L_V = 2.0, so L_V = 1.25 × 10⁷ L☉ and M_V ≈ −13.0. The uncertainty is a factor of ~2.
* The young stars in the central 0.5 pc add blue light that this M/L does not include.
* Colour ≈ a 4300 K blackbody [unverified approximation].

**The sky seen from inside** [calc]. This is the line-of-sight integral of j_V = ρ/2.0, plus the nuclear stellar disc of `milkyway_model.json`, with no extinction.
μ_V = 4.81 + 21.572 − 2.5 log₁₀(∫j ds [L☉/pc²]) and L = 10.8 × 10⁴ · 10^(−0.4 μ_V) cd/m².

| position | towards Sgr A* | perpendicular | away | mean luminance | scalar illuminance |
|---|---|---|---|---|---|
| 0.01 pc | 10.1 mag/″² (9.6 cd/m²) | 12.0 | 12.1 (1.5 cd/m²) | **1.9 cd/m²** | 24 lx |
| 0.1 pc | 9.9 (11 cd/m²) | 12.6 | 12.8 | 1.1 cd/m² | 14 lx |
| 1 pc | 10.7 (5.7 cd/m²) | 13.5 | 13.9 | **0.5 cd/m²** | 6 lx |
| 4.2 pc | 11.0 | 15.3 | 15.6 | 0.16 cd/m² | 2 lx |

The NSD adds < 5 % inside 1 pc. So the smooth NSC sky is ~10⁴× brighter than the darkest sky from Earth orbit (~23 mag/″²),
about as bright as a sky in civil twilight [unverified comparison].

Much of this light is in resolved stars:

* A K giant with M_V ≈ +1 at 0.1 pc has V ≈ −9.
* The ~100 O/WR stars of the central 0.5 pc (M_V ≈ −4 to −7 [unverified]) are, from 0.05–0.5 pc, at V ≈ −14 to −20: moonlight to dim daylight.

Recommendation: treat the Nuker integral as the diffuse floor, add the HYG-like discrete bright stars on top, and render both with lensing.
The local extinction inside the central parsec (minispiral dust) is ignored here; it is patchy and mostly small [unverified].

### A6. S-stars (sky frame and elements)

**Convention** [src convention + calc check]. This is the visual-binary convention:

* Ω is the PA of the ascending node, measured east of north. The ascending node is where the star moves away from Earth.
* i < 90° means counter-clockwise on the sky; i > 90° means clockwise.
* Thiele–Innes constants, with north = A X + F Y, east = B X + G Y, z_away = C X + H Y:
  * A = a(cos ω cos Ω − sin ω sin Ω cos i)
  * B = a(cos ω sin Ω + sin ω cos Ω cos i)
  * F = a(−sin ω cos Ω − cos ω sin Ω cos i)
  * G = a(−sin ω sin Ω + cos ω cos Ω cos i)
  * C = a sin ω sin i, H = a cos ω sin i
  * X = cos E − e, Y = √(1−e²) sin E
* **Check:** S2's Newtonian radial velocity comes out at +3811 km/s on 2018-04-24 and −1687 km/s on 2018-07-31.
  Do 2019 (Fig. 1) observed +3966 and −1626 km/s, including ~+200 km/s of relativistic redshift near pericentre. The sign and the convention are right.
* Caution: (north, east, away) is a left-handed triad. Cross products need a sign flip (the bug I hit; fixed in `orbit_normal`).

**Elements** [src: GRAVITY 2022 Table B.1 for S2, S29, S38, S55; periods and m_K from GRAVITY 2022 Deep Images Table 5].
Osculating at the apocentre epochs.

| star | a (″) | e | i (°) | Ω (°) | ω (°) | t_peri | P (yr) | m_K | type | M_V [calc] | Teff |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S2 | 0.12495 | 0.88441 | 134.70 | 228.19 | 66.25 | 2018.3789 | 16.046 | 13.95 | B0–B3 V | −4.0 (−3.3 from L) | 28 500 K [src, Habibi 2017] |
| S29 | 0.3975 | 0.9693 | 144.37 | 7.00 | 205.79 | 2021.4104 | 91.04 | 16.6 | early-type, ~B5 V | −0.8 | ~15 700 K |
| S38 | 0.14254 | 0.8145 | 166.65 | 109.45 | 27.17 | 2022.7044 | 19.55 | 17.0 | late-type (K giant) | +2.5 | ~4600 K |
| S55 | 0.10440 | 0.7267 | 158.52 | 314.94 | 322.78 | 2021.6940 | 12.25 | 17.5 | unknown, ~B8–9 V | +0.3 | ~11 500 K |
| S62* | 3.588 mpc | 0.976 | 72.76 | 42.62 | 122.61 | 2003.33 | 9.9 | 16.1 | ? | −1.5 | guess |
| S4711* | 3.002 mpc | 0.768 | 114.71 | 131.59 | 20.10 | 2010.85 | 7.6 | 18.4 | early-type | +1.6 | guess |

\* Peißker et al. 2020 (ApJ 899, 50), a single NACO-based analysis.
GRAVITY 2022 (Deep Images, App. D.2–D.3) does **not** find S62_Peißker where predicted. GRAVITY's own "S62" (m_K 18.9) moves linearly.
Treat both orbits as contested.

Absolute magnitudes:

* M_V = m_K − 14.589 − A_K(2.43) + (V−Ks)₀ [calc]. The dwarf colours (V−Ks)₀ come from the Pecaut & Mamajek 2013 table (read online) [src]. S38's giant colour (V−K ≈ 2.5) is [unverified].
* S2's two estimates differ by 0.6 mag: K-based −4.0; Habibi log L = 4.35 with BC_V = −2.80 gives −3.3. Use −3.6 ± 0.4.
* Pericentres [calc]: S2 119.5 AU (2818 r_g), S29 101 AU (2381 r_g), S38 219 AU, S55 236 AU. Contested: S62 17.8 AU (419 r_g), S4711 144 AU.
  Kepler periods with M = 4.297 × 10⁶: S62 9.71 yr, S4711 7.43 yr; Peißker's 9.9 and 7.6 yr assume 4.1 × 10⁶.

From near the hole, S2 is a small sun:

* V ≈ −20.5 at 1000 AU.
* Illuminance ~110 lx at apocentre and ~3 × 10⁴ lx at pericentre (see the JSON).

### A7. Sky orientation and the galactic frame

* Sgr A*: RA 266.41683708°, Dec −29.00781056° (Reid & Brunthaler 2004) [src]; l = 359.94425°, b = −0.04616° [calc].
* At Sgr A*, galactic north (+b) points to **PA 301.40°** and +l to **PA 31.40°**. The Galactic plane runs NE–SW at PA 31.4°/211.4° [calc].
* JSON `sky_to_galactic_matrix` gives v_gal = M · v_sky, where sky = (east, north, away from Earth) and gal = (towards l = 0, towards l = 90°, NGP):
  * x_gal ≈ +away
  * y_gal = 0.521 east + 0.854 north
  * z_gal = −0.854 east + 0.521 north
* The galactocentric axes of `milkyway_model.json` are parallel to this triad to ~0.1°.

---

## B. M87*

| quantity | value | trust |
|---|---|---|
| distance | 16.8 ± 0.8 Mpc | src (EHT I) |
| mass, EHT 2019 | 6.5 ± 0.2 ± 0.7 × 10⁹, θ_g = 3.8 ± 0.4 µas | src |
| mass, EHT 2025 multi-epoch | 6.16 (+0.71 −0.57) × 10⁹, θ_g = 3.62 µas | src (as quoted by Liepold 2026) |
| mass, stellar dynamics | **5.38 ± 0.13 ± 0.22 × 10⁹, θ_g = 3.16 ± 0.08 µas** (JWST + Keck, Liepold 2026); 5.37 × 10⁹ (Liepold 2023); 6.6 × 10⁹ at 17.9 Mpc (Gebhardt 2011) | src |
| mass, gas dynamics | 3.5 (+0.9 −0.7) × 10⁹ at 17.9 Mpc (Walsh 2013) | src |
| inclination | 17° (approaching jet); spin points away from Earth | src |
| jet PA | ≈ 288° | src (EHT VI) |
| rotation | clockwise on the sky; the south side approaches | src (EHT I) |
| 2017 ring | d = 42 ± 3 µas; w < 20 µas; A = 0.20–0.27; PA 150–200° (148–176° per day); contrast > 10:1; compact flux 0.5–0.6 Jy | src |
| 2018 ring | d = 43.3 (+1.5 −3.1) µas; PA ≈ 209°, i.e. ~30° counter-clockwise of 2017 | summary |

The masses disagree. The stellar-dynamical θ_g (3.16 µas) implies d/θ_g = 13.3 for a 42 µas ring.
The Schwarzschild critical curve is 10.39 M and my thin model gives 10.6–11.0 M.
So either the EHT emission sits further out than the GRMHD library assumes, or the stellar-dynamical mass is low.
For rendering the ring in µas use the EHT θ_g = 3.8 µas. For M87*'s physical size use 6.5 × 10⁹ M☉, and note that it is uncertain by ~20 %.

Optical [unverified, except the HST-1 flare history from Perlman 2003 / NTRS 2012]:

* The nucleus is at V ≈ 16.5–17.5.
* HST-1 flared more than 100× between 2000 and 2005, then faded.
* Knot A is the brightest outer knot, V ≈ 17–18.
* Nothing at horizon scale is optically resolved; the 2 kpc jet is what HST sees.

---

## C. The "1.3 mm radio like EHT" emission model

### C1. Recommended model (one, shader-friendly)

The **equatorial optically thin model of Gralla, Lupsasca & Marrone 2020** (PRD 102, 124004; eq. 6, 7, 12, 13; App. B) [src], with a = 0.

* **Intensity**: march the camera ray backwards. At the m-th crossing of the equatorial plane (m = 0, 1, 2), at radius r_m:

  I_ν,obs = Σ_m f_m · g(r_m)³ · J(r_m), with f₀ = 1 and f_{m≥1} = f = 1.5.

  * GLM use g⁴ (bolometric). g³ is the exact I_ν/ν³ transfer for a flat (α = 0) source spectrum, appropriate at the 230 GHz peak.
  * f mimics the extra path length of a thick flow in the photon rings.
* **Emissivity** (Johnson SU), GLM eq. 12:

  J(r) = exp(−½ [γ + asinh((r−µ)/σ)]²) / √((r−µ)² + σ²).

  Profile 1: γ = −3/2, µ = r_+ = 2M, σ = M/2.
* **Velocity and redshift**, with the observer at infinity and λ = L_z/E of the photon (= −α sin i on the screen, with α positive on the receding side):
  * r ≥ 6M, Keplerian: g = √(1 − 3/r) / (1 − λ r^(−3/2)).
  * 2M < r < 6M, plunging with the ISCO E = √(8/9) and L = √12 (Cunningham 1975):
    * u^t = E/(1−2/r), u^φ = L/r², u^r = −(1/3)(6/r − 1)^(3/2).
    * g = 1 / (u^t − λ u^φ − p_r u^r).
    * p_r = s √(1 − b²(1−2/r)/r²) / (1−2/r), with s = +1 when the photon moves outward at emission.
* **For a camera at finite r**: multiply by the camera's own g³ = (1−2/r_cam)^(−3/2) for a static camera. A moving camera also adds its Doppler factor.
* **Flux scale**: normalise ΣI over the image to 2.4 Jy (Sgr A*) or 0.55 Jy (M87*).
  This gives a peak brightness temperature T_b = I c²/(2kν²):
  * unblurred: 3.3 × 10¹⁰ K (M87*), 2.1 × 10¹¹ K (Sgr A*, fitted model)
  * blurred: 4.8 × 10⁹ K (M87*), 2.3 × 10¹⁰ K (Sgr A*) [calc]
* **Fitted parameters**:
  * M87*: θ_g 3.8 µas, i = 17°, profile 1, f = 1.5, clockwise. The observer-side pole points to PA 288°, so the bright side is predicted at PA 198°.
  * Sgr A*: θ_g 5.126 µas, i = 30° (EHT) or 25° (GRAVITY), clockwise, observer-side pole PA 87° (GRAVITY flares).
    **γ = −0.85** (instead of −1.5), so that the 20 µas-blurred ring is 51.8 µas.
    The bright side is predicted at PA ≈ 357° ± 24°; the EHT does not constrain it.

Why not a RIAF (Broderick 2016)? It needs a volume integral along the ray (density, temperature and B-field power laws, synchrotron j_ν), which costs ~10× more per pixel.
It also adds 4–6 more parameters that the EHT does not constrain at a 12-hour average.
The thin model reproduces the EHT ring diameter, width after blur, and asymmetry to within the observational ranges (below).
A RIAF can be added later as an upgrade, by integrating dI/ds = g² j_ν along the same rays.

### C2. Validation (reference tracer, observer at infinity, 401² pixels, FOV 24 M)

The ring is measured EHT-style: peak radius and FWHM per azimuth, A = |∫I e^{iθ}|/∫I, and bright/faint from the 10° smoothed ring maximum and minimum.

| case | d unblurred | d with 20 µas blur | w unblurred / blurred | A unblurred / blurred | bright/faint (unbl./bl.) | flux in n = 0 / 1 / 2 |
|---|---|---|---|---|---|---|
| M87*, i = 17°, profile 1 | 10.57 M = 40.2 µas | 10.99 M = **41.8 µas** | 0.46 M / 7.7 M = 29 µas | 0.26 / **0.20** | 3.0 / **2.2** | 0.89 / 0.105 / 0.0035 |
| M87*, g⁴ | 10.66 M | 11.87 M = 45.1 µas | | 0.33 / 0.25 | 3.9 / 2.8 | |
| M87*, f = 1 | 10.57 M | 11.11 M = 42.2 µas | | 0.26 / 0.20 | 2.9 / 2.2 | |
| Sgr A*, i = 30°, profile 1 | 10.56 M = 54.1 µas | 10.99 M = 56.3 µas | 0.45 / 5.7 M = 29 µas | 0.44 / 0.35 | 6.8 / 4.4 | 0.87 / 0.12 / 0.004 |
| Sgr A*, i = 30°, γ = −0.85 (fit) | 10.48 M = 53.7 µas | 10.13 M = **51.9 µas** | 0.35 / 5.2 M = 26.8 µas | 0.46 / 0.36 | 7.7 / 4.5 | 0.83 / 0.16 / 0.006 |
| Sgr A*, i = 25° | 10.57 M | 11.04 M = 56.6 µas | | 0.38 / 0.30 | 4.9 / 3.4 | |
| Sgr A*, i = 60° (excluded) | 10.51 M | 10.64 M | | 0.73 / 0.59 | 40 / 16 | 0.77 / 0.22 / 0.008 |

* **Photon ring**: the n = 1 ring has diameter 10.62–10.68 M and width ~0.33 M, just outside the critical curve 2√27 = 10.392 M. The n = 2 ring is ~e^(−π)× thinner still.
* **Shadow edge** (observer at infinity) = the critical curve, b_c = √27 M = 5.196 M: diameter 53.3 µas (Sgr A*) or 39.5 µas (M87*, θ_g 3.8).
* **Inner shadow** (the direct image of the horizon, where rays hit r = 2M before reaching the disc) has an edge radius of 2.4–3.3 M at i = 17°, 2.0–3.5 M at 30° and 1.0–4.1 M at 60°. It is off-centre, hence the ranges (JSON). With this emissivity profile it is the dark core inside the bright n = 0 emission.
* **Comparison with the EHT**:
  * M87*: d 41.8 vs 42 ± 3 µas ✓; A 0.20 vs 0.20–0.27 ✓; blurred width 29 µas vs 27.5–29 µas (CLEAN, 20 µas beam) ✓.
  * Sgr A*, after the γ fit: d ✓ by construction; width 5.2 M = 26 µas, so W/d ≈ 0.5, at the top of the 0.3–0.5 range ✓.
    A ≈ 0.30–0.36 is at or above the EHT's 0.04–0.3. A thin Keplerian disc beams more strongly than GRMHD flows, so i ≈ 20–25° matches the asymmetry better.
  * The Sgr A* profile-1 ring (56 µas blurred) is 2σ too large. This is why γ is fitted for Sgr A* only.

### C3. Labelling

The 230 GHz image is not what an eye would see. Label the toggle:
**"1.3 mm radio (230 GHz), as imaged by the EHT · false colour · invisible to the eye"**.
In the blurred variant add **"blurred to EHT resolution (20 µas)"**.

The colour map is a false-colour ramp of brightness temperature (afmhot-like), never a physical colour.
In visible mode, the glow from §A4 uses the same geometry. The text should say it is extrapolated from near-IR measurements: "optical brightness extrapolated from near-IR; uncertain ×10".

---

## D. Lensing checks for the shader (Schwarzschild, M = 1)

Definitions:

* α(b) is the total deflection for a source and observer at infinity: α = 2Φ(b) − π, Φ = ∫₀^{u₀} du/√(1/b² − u² + 2u³), r_min = (2b/√3) cos[⅓ arccos(−3√3/b)].
* Camera at r_o, static. ψ is the angle between the pixel ray and the direction to the hole: sin ψ = (b/r_o)√(1−2/r_o).
* Δφ_in is the azimuth swept by the backward ray (in its own plane) from the camera to infinity when the ray first heads inward. Δφ_out is the same for a ray launched at 180° − ψ (heading outward).
* Flat space would give Δφ_in = 180° − ψ and Δφ_out = ψ.
* Quadrature and RK4 agree to < 10⁻⁷ deg.

| b (M) | r_min | α(b) ∞→∞ | r_o = 30: ψ | Δφ_in | Δφ_out | r_o = 1000: ψ | Δφ_in | Δφ_out |
|---|---|---|---|---|---|---|---|---|
| 5.3 | 3.4033 | **203.8548°** | 9.8271° | 373.6819° | 10.1730° | 0.30337° | 383.5512° | 0.30367° |
| 6 | 4.4534 | **98.5137°** | 11.1407° | 266.9807° | 11.5330° | 0.34343° | 278.1699° | 0.34378° |
| 8 | 6.7005 | **49.2016°** | 14.9292° | 213.7453° | 15.4563° | 0.45791° | 228.7432° | 0.45837° |
| 10 | 8.7889 | **33.8272°** | 18.7858° | 194.3758° | 19.4514° | 0.57239° | 213.2542° | 0.57297° |
| 20 | 18.9130 | **13.5296°** | 40.0953° | 151.9632° | 41.5664° | 1.14485° | 192.3836° | 1.14599° |
| 50 | 48.9683 | **4.87492°** | — | — | — | 2.86311° | 182.0089° | 2.86598° |
| 100 | 98.9846 | **2.36188°** | — | — | — | 5.73341° | 176.6227° | 5.73916° |

* At r_o = 30, rays with b > r_o/√(1−2/r_o) = 31.05 never reach the camera, so b = 50 and 100 do not exist there.
* Weak-field check at b = 100: 4/b + 15π/(4b²) + 128/(3b³) = 2.36178°, vs the exact 2.36188°.

**Shadow (Synge)**: sin ψ_sh = √27 √(1−2/r_o) / r_o.

| r_o (M) | ψ_sh | sin ψ_sh | naive asin(√27/r) |
|---|---|---|---|
| 10 | **27.6946°** | 0.464758 | 31.31° |
| 30 | **9.63273°** | 0.167332 | 9.974° |
| 100 | **2.94856°** | 0.0514393 | 2.979° |
| 1000 | **0.297421°** | 0.00519095 | 0.29772° |

Preview: `source/bh_dl/preview_lensing_r30M.png` shows a checkerboard sky seen from 30 M. The shadow is 9.63° in radius, and the orange ring is the Einstein ring of the point directly behind the hole.

---

## E. Recommendations for the renderer

1. **Metric**: Schwarzschild is enough. Sgr A*'s spin is unknown; at i ≈ 25° Kerr only distorts the shadow slightly. Validate the shader against §D, both Δφ branches.
2. **Orientation**:
   * Sgr A*: put the spin axis (pole facing Earth) at PA 87°, inclined 25° to the line of sight (GRAVITY flares), with clockwise flow.
     In the galactocentric frame, the angular momentum is L = (+0.906, −0.239, +0.351) (x: Sun→GC, y: l = 90°, z: NGP), i.e. mostly pointing away from the Sun and tilted 21° towards the NGP (`flare_angular_momentum_galactic`).
   * M87*: observer-side pole at PA 288°, i = 17°, clockwise.
3. **Visible mode (default)**: use physical luminance.
   * The flow glows at 10⁵–10⁶ cd/m² (quiescent, extrapolated), 10⁷–10⁸ during flares.
   * NSC diffuse sky: ~1 cd/m², 5–10 cd/m² towards the centre.
   * S2 and the young stars are point sources with illuminances of 1–10⁴ lx.
   * Offer the labelled "hide accretion flow" toggle for the lensing view.
   * Apply g⁴ (bolometric) or g³ for luminance in the camera frame to the background sky as seen by a static or orbiting camera (aberration + Doppler + gravitational blueshift; 1.15× at 30 M for a static camera).
4. **EHT mode**: the §C1 formulas with the fitted parameters. An optional 20 µas Gaussian blur, applied in screen space after scaling by θ_g, gives the published look.
5. **Time variability** (optional): 9 % rms at 230 GHz over hours; the NIR median of 1.1 mJy is skewed log-normal with flares to 10–70 mJy lasting ~1 h, with hot spots orbiting at 9 r_g every 60 min (GRAVITY 2023).
6. **Do not use** the S62 or S4711 orbits as established. If drawn, mark them "contested".

## F. Disagreements and open points

* **R0**: VLTI 8275–8277 pc vs Keck 7935–7971 pc (4 %). M/R0² agrees, so θ_g differs: 5.13 vs 4.92 µas.
* **M87 mass**: EHT (6.2–6.5 × 10⁹, GRMHD-calibrated) vs stellar dynamics (5.38 × 10⁹) vs gas (3.5 × 10⁹).
* **Sgr A* ring orientation**: not measured by the EHT. The PA here is from GRAVITY flare kinematics (±24°).
* **Optical emission of Sgr A***: unmeasured; it is an extrapolation over a factor of 4 in frequency with an unknown slope.
* **NSC mass** 1.8 vs 2.5 × 10⁷ (BHG16 vs Schödel 2014), and the V mass-to-light ratio is a factor ~2 uncertain.
* **M87 2018** values are from search summaries; A&A blocked the download.
* **Spectral slope notation** in GRAVITY 2020 ("F ∝ ν^0.5" for flares) is ambiguous. I bracketed both readings.

## Sources (downloaded to `source/bh_dl/papers/`)

* **GRAVITY**:
  * 2019 A&A 625 L10 (1904.05721)
  * 2021 A&A 647 A59 (2101.12098)
  * 2022 A&A 657 L12 (2112.07478)
  * 2022 Deep Images A&A 657 A82 (2112.07477)
  * 2020 Flux distribution A&A 638 A2 (2004.07185)
  * 2018 orbital motions (1810.12641)
  * 2023 A&A 677 L10 (2307.11821)
* **Keck**: Do et al. 2019 Science (1907.10731).
* **S-stars**: Gillessen 2017 ApJ 837 30 (1611.09144); Habibi 2017 ApJ 847 120 (1708.06353); Peißker 2020 ApJ 899 50 (2008.04764).
* **EHT Sgr A***: Papers I, III, IV, V, VI (2311.08680, 2311.09479, 2311.08697, 2311.09478, 2311.09484); Paper VII (ESO-hosted PDF eso2406a-vii).
* **EHT M87**: Papers I, IV, V, VI (1906.11238, 1906.11241, 1906.11242, 1906.11243); VII (2105.01169).
* **M87 mass**: Gebhardt 2011 (1101.1954); Walsh 2013 (1304.7273); Liepold 2023 (2302.07884); Liepold 2026 (2611.05486).
* **Nuclear star cluster**: Schödel 2014 A&A 566 A47 (1403.6657); Schödel 2018 A&A 609 A27 (1701.03817); Neumayer, Seth & Böker 2020 A&ARv (2001.03626).
* **Emission and lensing**: Gralla, Lupsasca & Marrone 2020 PRD (2008.03879); Johnson et al. 2020 Sci. Adv. (1907.04329).
* **M87 optical**: Perlman et al. 2003 (astro-ph/0311161); Perlman 2011 (1109.6252).
* **Colours**: Pecaut & Mamajek 2013 dwarf colour table (pas.rochester.edu/~emamajek); CIE fit from Wyman, Sloan & Shirley 2013. The coefficients are from memory but validated: ∫ȳ dλ = 106.9 nm (CIE 106.86); a 5772 K blackbody gives [1.110, 0.976, 0.912] vs the solar [1.098, 0.977, 0.943] in true_colors.json; 6504 K gives [1.04, 0.98, 1.04].
