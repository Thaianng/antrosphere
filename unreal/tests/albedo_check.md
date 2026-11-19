# Albedo and photometry cross-check: `Data/photometry.json`

Checked 2026-11-19 against the literature. The file was not modified. "OK" means within about 10 % of the best
literature value, or inside its stated spread. "WRONG" means outside that, or physically inconsistent.

## Summary: WRONG items and corrections

| item | table | corrected | why |
|---|---|---|---|
| `bodies.earth.p` (and the "0.434" in `earth._doc` and README) | 0.434 | **0.242** (+0.005/−0.004) | Robinson 2026, PSJ 7, 12: the first consistent fit to all Earth phase data. The 0.434 (Mallama et al. 2017, NASA fact sheet) and the older 0.367 (Allen's) are 30–40 % too high. Consequence: the Lambert Earth at Bond 0.30 gives p = 0.20, so it is **~17 % too dark at full phase, not "about 2×"**. Fix README line 84 and the `earth._doc` sentence. |
| `sun.center_luminance_cd_m2` | 2.0e9 | **2.36e9** (with 128 klx and u = 0.6), or **2.44e9** with 132.8 klx | 2.0e9 is roughly the disc-MEAN luminance. Mean = E/Ω = 128 000 / 6.794e-5 sr = 1.88e9 cd/m². Eddington darkening: mean/centre = 1 − u/3 = 0.8, so centre = 2.36e9. As it stands, the drawn disc integrates to only 108.7 klx, 15 % less than the 128 klx used for lighting. |
| `bodies.pallas.p` | 0.101 | **~0.15** (0.12–0.17) | Marsset et al. 2020, Nat. Astron. 4, 569 (SPHERE size, D ≈ 513 km). With H = 4.13, D = 1329/√p·10^(−H/5) gives p ≈ 0.15. 0.101 is an old IRAS-era value. |
| `bodies.vesta.p` (marginal) | 0.423 | **0.38** ± 0.04 | Dawn FC global average at 554 nm (Li et al. 2013, Icarus 226, 1252). 0.4228 is the IRAS value; it is 11 % high. |
| Light model: Lommel–Seeliger comment "p = w" | p = w | **p = w·P(0)/8** (isotropic scatterers: p = w/8) | See §3. The renderer's normalisation L = p·(E/π)·2μ0/(μ0+μ) is correct. Only the name is wrong: that coefficient is the normal albedo, not the single-scattering albedo. Fix the comment at `py/build_universe_assets.py:68`. |
| Light model: phase behaviour / energy (not a table value, but the largest photometric error) | pure LS and Lambert, scaled to p | add a disc phase function | LS scaled to p has phase integral q = 1.637, so its Bond albedo is 1.64 p. For the Moon that is 0.20 instead of 0.11. Enceladus would reflect 2.25 × the incident power, versus a real Bond albedo of 0.81. The quarter Moon is drawn **4.1× too bright** (LS Φ(90°) = 0.377 vs 0.091 measured). The Lambert giants (A = 1.5 p) have Bond 0.66–0.81 against measured 0.29–0.50, so they are 1.6–2.4× too bright away from full phase. See §3.4. |

Borderline or uncertain but kept as OK: Apophis 0.35 (thermal fits give 0.24–0.33; radar plus H gives 0.35 ± 0.10);
Charon 0.41 (≈ 0.38 is now quoted); Iapetus 0.25 (two-tone, 0.04–0.45); comet albedos other than 67P,
Halley and Encke are assumed, not measured; `solar_lux_1au` 128 000 (3.6 % low: 132 800 is better);
`night_cd_m2` 0.3 (right order, probably low by up to ~2–3×).

---

## 1. Bodies (V-band geometric albedo p)

| body | table p | literature p | source | verdict |
|---|---|---|---|---|
| mercury | 0.142 | 0.142 | Mallama, Krobusek & Pavlov 2017, Icarus 282, 19 (V band); NASA fact sheet | OK |
| venus | 0.689 | 0.689 | Mallama et al. 2017 | OK (1.5 p = 1.034 is capped at 1, so the rendered p is 0.667, −3 %) |
| earth | 0.434 | **0.242 +0.005/−0.004** | Robinson 2026, PSJ 7, 12 (arXiv 2507.22258). Older values: 0.434 Mallama 2017, 0.367 Allen's | **WRONG**. Not used to scale Earth's map, but it is quoted as the target in the docs. |
| moon | 0.12 | 0.12 (from V(1,0) = +0.21; Bond 0.11) | NASA Moon fact sheet; Allen's Astrophysical Quantities | OK |
| mars | 0.170 | 0.170 | Mallama et al. 2017 | OK |
| jupiter | 0.538 | 0.538 (Bond 0.503 ± 0.012) | Mallama et al. 2017; Bond: Li et al. 2018, Nat. Commun. 9, 3709 | OK |
| saturn | 0.499 | 0.499, globe only (Bond 0.342) | Mallama et al. 2017; Hanel et al. 1983 | OK |
| uranus | 0.488 | 0.488 (Bond 0.300) | Mallama et al. 2017; Pearl et al. 1990 | OK |
| neptune | 0.442 | 0.442 (Bond 0.290) | Mallama et al. 2017; Pearl & Conrath 1991 | OK |
| pluto | 0.52 | 0.52 (0.44–0.61 with longitude and epoch; normal reflectance 0.08–1.0); Bond 0.72 ± 0.07 | NASA Pluto fact sheet; Buratti et al. 2017, Icarus 287, 207 | OK, varies |
| ceres | 0.090 | 0.090 ± 0.003 (Dawn: 0.094 at 550 nm) | Li et al. 2006; Ciarniello et al. 2017 | OK |
| phobos | 0.071 | 0.071 ± 0.012 | Thomas et al. 1996; old JPL sat_phys_par | OK |
| deimos | 0.068 | 0.068 ± 0.007 | Thomas et al. 1996; old JPL sat_phys_par | OK |
| io | 0.63 | 0.63 ± 0.02 | old JPL sat_phys_par / NASA Jovian satellite sheet | OK |
| europa | 0.67 | 0.67 ± 0.03 | same | OK |
| ganymede | 0.43 | 0.43 ± 0.02 | same | OK |
| callisto | 0.22 | 0.20–0.23 ± 0.02 (trailing and leading hemispheres) | Buratti 1991, Icarus 92, 312 | OK |
| mimas | 0.962 | 0.962 ± 0.004 | Verbiscer et al. 2007, Science 315, 815 (includes the opposition surge) | OK |
| enceladus | 1.375 | 1.375 ± 0.008 (Bond 0.81 ± 0.04) | Verbiscer 2007; Howett et al. 2010 | OK as p; see §3.4 for the energy problem |
| tethys | 1.229 | 1.229 ± 0.005 | Verbiscer 2007 | OK |
| dione | 0.998 | 0.998 ± 0.004 | Verbiscer 2007 | OK |
| rhea | 0.949 | 0.949 ± 0.003 | Verbiscer 2007 | OK |
| titan | 0.22 | 0.22 (Bond 0.265 ± 0.03) | NASA / JPL; Bond: Li et al. 2011 | OK |
| iapetus | 0.25 | 0.04–0.45 by hemisphere (Cassini Regio 0.03–0.05, trailing side 0.5–0.6 locally) | Verbiscer et al. 2018, in *Enceladus and the Icy Moons of Saturn*, 323 | OK as a sphere mean. Varies strongly: the map must carry the dichotomy. |
| miranda | 0.32 | 0.32 | Karkoschka 2001, Icarus 151, 51 (HST F547M) | OK (Miranda not independently confirmed in this check) |
| ariel | 0.53 | 0.532 | Karkoschka 2001 | OK. These are ~30 % above the old Voyager values (0.39 etc.) because they include the near-zero-phase upturn. |
| umbriel | 0.26 | 0.259 | Karkoschka 2001 | OK |
| titania | 0.35 | 0.347 | Karkoschka 2001 | OK |
| oberon | 0.31 | 0.314 | Karkoschka 2001 | OK |
| triton | 0.76 | 0.76 (JPL) / 0.72 (NASA fact sheet) | JPL sat_phys_par (old); Williams, Neptunian satellite sheet | OK |
| charon | 0.41 | ~0.38 (normal reflectance 0.20–0.73); Bond 0.25 ± 0.03 | Weaver et al. 2016 (Science; "Charon ~0.38"); Buratti et al. 2017 | OK (−7 %). 0.38 preferred. |
| vesta | 0.423 | **0.38 ± 0.04** at 554 nm | Li et al. 2013, Icarus 226, 1252 (Dawn FC) | **WRONG (marginal, +11 %)** → 0.38 |
| pallas | 0.101 | **0.12–0.17, ≈ 0.15** | Marsset et al. 2020, Nat. Astron. 4, 569 | **WRONG** → 0.15 |
| eros | 0.25 | 0.23 (Li et al. 2004) – 0.29 ± 0.02 (Domingue et al. 2002); SBDB 0.25 | NEAR MSI/NIS photometry | OK, uncertain |
| bennu | 0.044 | 0.044 ± 0.002 | Lauretta et al. 2019, Nature 568, 55; Hergenrother et al. 2019 | OK |
| apophis | 0.35 | 0.30 +0.05/−0.06 (Müller et al. 2014, Herschel); 0.24–0.33 (Licandro et al. 2016, A&A 585, A10); 0.286 (2017 TPM re-fit); 0.35 ± 0.10 (Brozović et al. 2018, radar D = 340 m) | as listed | OK, uncertain. Thermal fits favour ~0.30; radar size plus H favours 0.35. Either is defensible. |
| halley | 0.04 | 0.04 (+0.02/−0.01) | Giotto/Vega (Keller et al. 1986); Lamy et al. 2004 review | OK |
| encke | 0.046 | 0.047 ± 0.023 | Fernández et al. 2000; Lamy et al. 2004 | OK |
| halebopp | 0.04 | not measured (nucleus never isolated); 0.04 ± 0.03 assumed | Fernández 2002 review; arXiv 1807.07993 | OK as an assumption, unmeasured |
| ponsbrooks | 0.04 | not measured; 0.04 is the conventional comet value (nuclei 0.02–0.06) | Lamy et al. 2004 | assumed |
| 67p | 0.059 | 0.062 ± 0.002 at 550 nm (VIRTIS); 0.065 ± 0.002 at 649 nm (OSIRIS) | Ciarniello et al. 2015, A&A 583, A31; Fornasier et al. 2015, A&A 583, A30 | OK (0.062 slightly better) |
| neowise | 0.04 | not measured; 0.04 assumed | as for comets | assumed |

Notes:
- All p values from V(1,0) or zero-phase extrapolation include the opposition surge. This matters for how the renderer
  uses them (§3.4).
- JPL `sats/phys_par` no longer lists albedos (checked: only GM, radius and density). Satellite values here come from
  the older JPL table and NASA fact sheets as quoted by the sources above, or from the primary papers.
- NASA NSSDC fact-sheet pages timed out during this check. Fact-sheet values are quoted from the secondary citations
  above (Wikipedia infoboxes and the Mallama 2017 table).

## 2. Constants

| key | table | literature | verdict |
|---|---|---|---|
| `solar_lux_1au` | 128 000 lx | Luminous solar constant 133 334 lx (CIE V(λ)) for TSI 1366.1 W/m² (Darula, Kittler & Gueymard 2005, Sol. Energy 79, 559). Scaled to TSI 1361 W/m² (Kopp & Lean 2011; IAU 2015 B3 nominal) that is **≈ 132 800 lx**. 128 klx is an older, widely copied figure. | OK (−3.6 %, 0.05 EV). Suggest 132 800. |
| `sun.radius_km` | 695 700 | 695 700 km (IAU 2015 Resolution B3 nominal) | OK |
| `sun.teff_k` | 5772 | 5772 ± 0.8 K (IAU 2015 B3; Prša et al. 2016) | OK |
| `sun.center_luminance_cd_m2` | 2.0e9 | Solid angle at 1 AU: Ω = 6.794e-5 sr. Mean luminance = E/Ω = 1.88e9 (128 klx) or 1.95e9 (132.8 klx). Centre = mean/(1 − u/3) = **2.36e9** (128 klx, u = 0.6) or 2.44e9 (132.8 klx); 2.32–2.40e9 with u = 0.56. | **WRONG** (−15 %). 2.0e9 is the mean, not the centre. Either set 2.36e9, or derive it in code from `solar_lux_1au`, Ω and u so the two can never disagree. |
| `sun.limb_u` | 0.6 | The Eddington approximation gives exactly I(μ)/I(1) = 0.4 + 0.6μ. The observed linear coefficient near 550 nm is ≈ 0.56–0.60 (Neckel & Labs 1994; Allen's). It is strongly chromatic: ≈ 0.8 at 400 nm, ≈ 0.45 at 800 nm (the limb is redder). | OK. A per-channel u would give the redder limb. |
| `sun.granulation` | 0.06 | Observed continuum rms granulation contrast ≈ 7 % at ~600 nm (Hinode); ~14 % in simulations at full resolution | OK (visual parameter) |
| `sky_mean_cd_m2` | 1.5e-4 | 1.5e-4 cd/m² ≈ 22.2 V mag/arcsec² (L = 10.8e4·10^(−0.4 m)). From space at 1 AU: darkest sky (ecliptic pole, high galactic latitude) ≈ 23.3 mag/arcsec² ≈ 5e-5; Milky Way plane ≈ 20–21 mag/arcsec²; whole-sky mean of starlight plus zodiacal light ≈ 200–300 S10 ≈ 1.7–2.5e-4 (1 S10 = 8.3e-7 cd/m²) (Leinert et al. 1998, A&AS 127, 1) | OK as an order of magnitude. Zodiacal light (about half the total near the ecliptic) fades beyond ~3 AU, so the outer-planet sky is darker. |
| `rings.saturn.mean_if` | 0.4 | Low-phase I/F: B ring ≈ 0.4–0.6, A ring ≈ 0.3–0.4, C ring and Cassini Division ≈ 0.05–0.15 (Voyager/Cassini; Cuzzi et al. 2009, Saturn from Cassini-Huygens) | OK, uncertain. Depends on which radii the texture mean covers. Varies with ring opening and phase. |
| `earth.bond_albedo` | 0.30 | 0.29 (Stephens et al. 2015, Rev. Geophys. 53, 141); CERES EBAF ≈ 0.293; NASA fact sheet 0.306 | OK |
| `earth.cloud_thick_albedo` | 0.8 | Optically thick clouds (τ ≳ 50) have albedo ≈ 0.7–0.9; deep convective cores ≈ 0.75–0.8 | OK |
| `earth.cloud_top_km` | 6 | No single value. Low cloud tops (1–3 km) dominate by area; high cloud 8–15 km; global-mean estimates fall at a few km depending on instrument (MISR stereo lower, ISCCP/MODIS higher). | OK, uncertain. Only parallax and shadow length depend on it; 4–6 km is defensible. |
| `earth.night_cd_m2` | 0.3 | (a) ISS night photos at EV100 ≈ −2: saturation luminance L_sat = 78/(0.65·S)·N²/t = 1.2·2^EV100 = **0.30 cd/m²**, so 0.3 = "just white" is self-consistent. Saturated cores are therefore ≥ 0.3. (b) VIIRS DNB: 1 nW cm⁻² sr⁻¹ = 1e-5 W m⁻² sr⁻¹. With an in-band luminous efficacy of ~250–400 lm/W for HPS/LED street light (my estimate; DNB covers 500–900 nm), that is ≈ 2.5–4e-3 cd/m² per nW cm⁻² sr⁻¹. Bright cores of 100–300 nW (international airports ~150) then give ≈ 0.3–1.2 cd/m² at the top of the atmosphere. | OK as an order of magnitude, probably low by up to ~2–3× for the brightest cores. The `_doc` wording "a few hundred nW ↔ 0.3 cd/m²" is about 3× off; 0.3 cd/m² ↔ ~100 nW. |
| `earth.night_floor` / `night_gamma` | 0.03 / 1.5 | display-mapping choices, nothing to check | n/a |
| `glare` formula | CIE 146:2002 | L_veil/E = 10/θ³ + (5/θ² + 0.1p/θ)(1 + (A/62.5)⁴) + 0.0025p, θ in degrees, valid 0.1°–100° (CIE 146:2002, Vos & van den Berg). Matches the `_doc` exactly. | OK |
| `glare.age` / `pigment` | 25 / 0.5 | CIE 146: p = 0 very dark eyes, 0.5 brown, 1.0 light blue/green; age in years | OK |
| `glare.ciliary_corona` | 0.8 | Ciliary corona from lens fibres: Simpson 1953 (JOSA 43, 14); Spencer et al. 1995 (SIGGRAPH). Assigning it to the CIE 10/θ³ term is a modelling choice, since the CIE equation is empirical and does not separate the causes. Mean factor 1 keeps the CIE total. | OK (artistic, labelled) |

## 3. Light-model checks

### 3.1 Lambert sphere: p = 2/3 · A_L. **Correct.**
At zero phase a Lambert surface has radiance factor A_L·μ. The disc average weighted by projected area is
∫μ·μ dΩ / ∫μ dΩ = 2/3, so p = 2A_L/3. The phase integral is q = 3/2, so the Bond albedo is p·q = A_L. Checked numerically:
p/A_L = 0.6667, q = 1.500, Φ(90°) = 0.318 = 1/π. "Lambert albedo = 1.5 p, capped at 1" is therefore the right inverse.
Venus is the only body that hits the cap (1.034 → 1.0, −3 %).

### 3.2 Lommel–Seeliger sphere: "p = w" is **wrong** for the single-scattering albedo w.
For a half-space of isotropic single scatterers with single-scattering albedo w, the LS bidirectional reflectance is
r = (w/4π)·μ0/(μ0 + μ), so the radiance factor is I/F = (w/4)·μ0/(μ0 + μ) (Hapke 2012, *Theory of Reflectance and
Emittance Spectroscopy*). At zero phase μ0 = μ, so I/F = w/8 uniformly over the disc (no limb darkening), and

  **p = w·P(0)/8**, i.e. **p = w/8** for isotropic scatterers.

A pure LS surface therefore cannot exceed p = 0.125 unless P(0) > 1. Real p values up to 1.375 come from back-scattering
phase functions and the opposition effect (shadow hiding plus coherent backscatter).

**Renderer normalisation, correct as implemented.** To give the disc a target p, write the law with the coefficient
set to p:

  L = p · (E/π) · 2μ0/(μ0 + μ)

At zero phase the radiance factor is p everywhere on the disc, so the geometric albedo is exactly p (checked numerically:
disc average = 1.000·p). This is what `py/build_universe_assets.py:68` does. Its comment calls the coefficient "w";
rename it to p (the normal albedo) and drop "p = w", or write p = w·P(0)/8 if w is meant.

### 3.3 Earth: p ≈ 0.434 vs Bond 0.30. **Outdated.**
Robinson (2026, PSJ 7, 12; arXiv 2507.22258) fits all ground and spacecraft Earth photometry and finds
**p_V = 0.242 +0.005/−0.004**, 30–40 % below the widely quoted values (0.434 from Mallama et al. 2017, 0.367 from Allen's).
With Bond 0.294 that gives Earth's phase integral q ≈ 1.21. The Lambert Earth at Bond 0.30 has p = 0.20, so at full phase
it is ~17 % too dark, not "about 2×". Fix README line 84 and the `earth._doc` sentence ("0.434 vs 0.2"). If wanted, a
full-phase gain of 1.2 fading out by α ≈ 60° would bring Earth to p ≈ 0.24 without changing the Bond albedo much.

### 3.4 Phase behaviour and energy: the largest remaining error
Both laws are scaled so the zero-phase disc has the measured p. Measured p includes the opposition surge, and real
bodies fall off with phase much faster than LS or Lambert. Numerical disc-integrated phase functions Φ(α):

| α | LS (scaled) | Lambert | Moon, measured (V = 0.21 + 0.026α + 4e-9α⁴) | asteroid H,G (G = 0.15) |
|---|---|---|---|---|
| 5° | 0.993 | 0.996 | ~0.85 (surge) | 0.68 |
| 10° | 0.976 | 0.985 | 0.79 | 0.55 |
| 30° | 0.859 | 0.881 | 0.49 | 0.30 |
| 60° | 0.620 | 0.609 | 0.23 | 0.14 |
| 90° | 0.377 | 0.318 | 0.091 | 0.054 |

Consequences:
- **Airless bodies (LS):** q_LS = 16(1 − ln 2)/3 = 1.637, so the Bond albedo is 1.64 p. Moon: 0.20 vs 0.11. Vesta:
  0.62 vs 0.20. Enceladus: 2.25, which reflects more power than it receives (real Bond 0.81). The quarter Moon is 4.1×
  too bright, a 30°-phase Moon 1.8×. For p > 1 the LS law also breaks energy conservation locally: the directional-
  hemispherical reflectance at normal incidence is 1.227 p = 1.69 for Enceladus.
- **Lambert giants:** the Bond albedo equals 1.5 p: Jupiter 0.81 (measured 0.503), Saturn 0.75 (0.342), Uranus 0.73
  (0.300), Neptune 0.66 (0.290), Titan 0.33 (0.265), Venus 1.0 (0.76). Right at full phase, but 1.6–2.4× too bright
  at large phase. Mars (0.255 vs 0.25) is fine.
- The README's "Approximations: no opposition surge or Hapke roughness" understates this. It is a factor of 2–4 at
  common viewing phases, not a small correction.

Recommended fix, in keeping with "accuracy first, verify numerically": keep the per-pixel law for the shape of the disc
(LS or lunar-Lambert), and multiply the lit radiance by a per-body disc phase correction f(α) = Φ_obs(α)/Φ_law(α),
where α is the Sun–body–camera angle. It is one scalar per body per frame. f(0) = 1, so p is preserved, and the
Bond albedo comes out right. Sources for Φ_obs:
- Planets: Mallama & Hilton 2018, "Computing apparent planetary magnitudes for The Astronomical Almanac"
  (arXiv 1808.01973), with magnitude–phase polynomials for each planet.
- Moon: V(1,α) = 0.21 + 0.026|α| + 4×10⁻⁹α⁴ (Allen's).
- Asteroids and comets: the H,G or H,G1,G2 system (67P has G ≈ −0.13, Fornasier 2015).
- Icy moons: Verbiscer et al. 2007/2018 phase curves.
For better limb behaviour at intermediate phase, the McEwen (1991) lunar-Lambert law
r ∝ 2L(α)·μ0/(μ0 + μ) + (1 − L(α))·μ0 is the standard planetary-photometry choice, with L(α) going from 1 near
opposition to ~0 at high phase.

### 3.5 Smaller points
- Map mean vs p: `photometry.py` rescales the cos-latitude area-weighted map mean to p. Geometric albedo is a
  projected-area-weighted disc average at one sub-observer longitude, so for strongly patterned bodies (Iapetus, Pluto,
  Earth) the full-phase brightness will differ from the tabulated p by up to tens of percent depending on the facing
  hemisphere. That is real behaviour, provided the map mean equals the rotational average p.
- Lambert targets: the map mean is set to A = 1.5 p, which holds exactly only for a uniform disc. Fine.
- The Sun's disc luminance and `solar_lux_1au` should be derived from each other (§2). Otherwise the visible disc and
  the light it casts disagree (now 108.7 klx vs 128 klx).

## Sources
- Robinson, T. D. 2026, PSJ 7, 12, "Inferring and Interpreting the Visual Geometric Albedo and Phase Function of Earth" — https://arxiv.org/abs/2507.22258
- Mallama, Krobusek & Pavlov 2017, Icarus 282, 19 — https://arxiv.org/abs/1609.05048
- Mallama & Hilton 2018, planetary magnitudes for The Astronomical Almanac — https://arxiv.org/abs/1808.01973
- Geometric albedo table (Bond + p with refs) — https://en.wikipedia.org/wiki/Geometric_albedo
- Darula, Kittler & Gueymard 2005, Sol. Energy 79, 559 — https://www.sciencedirect.com/science/article/abs/pii/S0038092X05000320
- CIE luminous solar constant definition — https://cie.co.at/eilvterm/17-29-098
- Buratti et al. 2017, Icarus 287, 207 (Pluto/Charon) — https://arxiv.org/abs/1604.06129
- Weaver et al. 2016 small moons of Pluto (Charon ~0.38) — https://arxiv.org/pdf/1604.05366
- Li et al. 2013 Vesta (Dawn FC) — https://arxiv.org/abs/1310.4165
- Marsset et al. 2020 Pallas — https://en.wikipedia.org/wiki/2_Pallas (infobox citation)
- Domingue et al. 2002; Li et al. 2004 (Eros) — https://arxiv.org/pdf/1208.3993
- Müller et al. 2014; Licandro et al. 2016 (Apophis) — https://www.aanda.org/articles/aa/full_html/2016/01/aa26888-15/aa26888-15.html ; https://arxiv.org/pdf/1703.06689
- Brozović et al. 2018 (Apophis radar) — https://iawn.net/obscamp/Apophis/apophis_properties.shtml
- Fornasier et al. 2015; Ciarniello et al. 2015 (67P) — https://www.aanda.org/10.1051/0004-6361/201525901
- Fernández et al. 2000 (Encke); Hale–Bopp nucleus — https://arxiv.org/pdf/0809.1959 ; https://arxiv.org/pdf/1807.07993
- Karkoschka 2001 (Uranian satellites) — https://ui.adsabs.harvard.edu/abs/2001Icar..151...51K/abstract
- Buratti 1991 (Callisto) and Verbiscer et al. 2018 (Iapetus), via https://en.wikipedia.org/wiki/Callisto_(moon) and https://en.wikipedia.org/wiki/Iapetus_(moon)
- Titan, Triton, Ceres infobox values — https://en.wikipedia.org/wiki/Titan_(moon) , https://en.wikipedia.org/wiki/Triton_(moon) , https://en.wikipedia.org/wiki/Ceres_(dwarf_planet)
- VIIRS DNB reference radiances (airports ~150 nW cm⁻² sr⁻¹) — https://arxiv.org/pdf/2409.13111 ; https://arxiv.org/pdf/2510.02977
- JPL satellite physical parameters (no albedos any more) — https://ssd.jpl.nasa.gov/sats/phys_par/
- Not fetched; cited from memory, so treat with care: Verbiscer et al. 2007 Science 315, 815 (Saturn icy-moon p);
  Howett et al. 2010; Li et al. 2018 (Jupiter Bond); Stephens et al. 2015; Hapke 2012; McEwen 1991; Neckel & Labs 1994;
  Leinert et al. 1998; CIE 146:2002; Simpson 1953; Spencer et al. 1995; Allen's Moon phase law.
