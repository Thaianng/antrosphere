# Observed disk-integrated phase curves: `tests/phase_curves.json`

Built 2026-11-19 for the per-pixel phase correction f(α) = Φ_obs(α) / Φ_law(α) (see `albedo_check.md` §3.4). Nothing
else in the repository was changed.

**What the file holds.** For each of the 42 bodies, `dmag[i] = m(α_i) − m(0)` on the grid
0 0.25 0.5 1 1.5 2 3 4 5 6 8 10 12 15 20 25 30 35 40 45 50 60 70 80 90 100 110 120 130 140 150 160 170 180 (deg), so
Φ_obs = 10^(−0.4·dmag) and Φ_obs(0) = 1. Interpolate in dmag, not in Φ. A value of 30 at 180° means dark. `q` is
2∫Φ sinα dα computed from the finely sampled curve (0.01° steps below 2°, 0.05° above), not from the 34-point grid.

**Read before using.**
1. **The Moon needs a different p for its curve to be self-consistent: p = 0.15, not 0.12.** Φ is normalised to the
   true zero-phase brightness, including the opposition surge. The table's 0.12 comes from Allen's V(1,0) = +0.21, the
   intercept of a law that is linear near 0° and so has no surge. The ROLO model's own zero-phase disk-equivalent
   reflectance at 553.8 nm is 0.155 (A(7°) = 0.098). With p = 0.12 and this curve, the Moon would be about 25 % too dark
   at every phase above ~6°. The other corrected albedos from `albedo_check.md` are already in `photometry.json` and
   were used here: Earth 0.242, Vesta 0.38, Pallas 0.15, Charon 0.38, 67P 0.062.
2. **Where an atmosphere makes a bright limb ring** (Venus near 180°, Titan above ~150°, Pluto's haze above ~115°,
   Earth's crescent), the observed disc brightness is not a surface property. A per-pixel factor times a Lambert or LS
   law cannot reproduce it: Φ_law → 0 while Φ_obs stays finite, so f → ∞. Clamp f (for example f ≤ 10). If the ring is
   wanted, draw it separately. Titan's `dmag` is deliberately negative above ~170° (Ag·Φ(180°) → 3.41 vs 0.227 at 0°).
3. Most Bond albedos in the literature are **bolometric**. p·q here is a V-band spherical albedo. For red or
   methane-absorbing bodies (Moon, Mars, giant planets, Titan) the two legitimately differ by up to 2×. That is not an
   error in the curve; see the "Bond albedo comparison" section.

## Summary table

"p used" is the albedo multiplied by q. It is the `photometry.json` value except where a correction is listed above.
"literature Bond" is as cited in the JSON `bond_source`.

| body | source | measured range (deg) | q | p used | p·q | literature Bond | p·q / Bond | comment |
|---|---|---|---|---|---|---|---|---|
| mercury | Mallama & Hilton 2018 Eq. 2 | 2-170 | 0.480 | 0.142 | 0.068 | 0.088 | 0.77 | matches NSSDC 0.068; 0.088 is the other quoted value |
| venus | M&H 2018 Eqs. 3-4 | 2-179 | 1.349 | 0.689 | 0.929 | 0.76 | 1.22 | V-band spherical albedo vs bolometric Bond (UV absorber, NIR CO2) |
| earth | Robinson 2026 HG fit (g = -0.33) | 6-145 | 1.341 | 0.242 | 0.324 | 0.294 | 1.10 | with p 0.242; Robinson physical model q 1.22 vs 1.34 for the HG fit |
| moon | ROLO (Kieffer & Stone 2005) + Allen >90 | 1.5-90 | 0.448 | 0.150 (table 0.12) | 0.067 | 0.11 | 0.61 | with p 0.15 (ROLO incl. surge); V-band vs bolometric (Moon is red) |
| mars | M&H 2018 Eqs. 6-7 | 0-50 | 1.011 | 0.170 | 0.172 | 0.25 | 0.69 | 50-120 is an approximation; bolometric Bond > V (red planet) |
| jupiter | M&H 2018 Eqs. 8-9 (Cassini) | 0-130 | 1.325 | 0.538 | 0.713 | 0.503 | 1.42 | bolometric Bond; CH4 absorbs in red/NIR |
| saturn | M&H 2018 Eqs. 11-12 (globe) | 0-6.5 (+ Pioneer model to 150) | 1.359 | 0.499 | 0.678 | 0.342 | 1.98 | bolometric Bond; CH4 |
| uranus | M&H 2018 Eq. 15 (Voyager) | 15.8-154 | 1.304 | 0.488 | 0.636 | 0.3 | 2.12 | Pearl Bond is 0.3-1.8 um, CH4-dark beyond 0.6 um |
| neptune | M&H 2018 Eq. 17 (Voyager) | 13.9-133 | 1.250 | 0.442 | 0.553 | 0.29 | 1.91 | as Uranus |
| pluto | Verbiscer et al. 2022 Hapke | 0.005-115 | 0.762 | 0.520 | 0.396 | 0.41 | 0.97 | their q 0.80 |
| ceres | H,G G=0.12 + Dawn VIR 0.036 mag/deg | 0-132 | 0.334 | 0.090 | 0.030 | — | — | no verified Bond |
| vesta | Li et al. 2013 Hapke (Dawn) | not verified | 0.506 | 0.380 | 0.192 | 0.2 | 0.96 | with p 0.38 |
| pallas | H,G G=0.11 (SBDB) | ~0-28 | 0.358 | 0.150 | 0.054 | — | — | with p 0.15; no Bond |
| eros | Li et al. 2004 Hapke (NEAR) | not verified | 0.455 | 0.250 | 0.114 | — | — | no Bond |
| bennu | H,G G=-0.031 (Hergenrother 2019) | 15-100 (ground) | 0.266 | 0.044 | 0.012 | 0.016 | 0.73 | within the +-0.005 error |
| apophis | H,G G=0.24 (Pravec 2014) | not verified | 0.443 | 0.350 | 0.155 | — | — | no Bond |
| halley | CLASS: 67P curve | - | 0.222 | 0.040 | 0.009 | — | — |  |
| encke | CLASS: 67P curve | - | 0.222 | 0.046 | 0.010 | — | — | Encke measured steeper (~0.06 mag/deg) |
| halebopp | CLASS: 67P curve | - | 0.222 | 0.040 | 0.009 | — | — |  |
| ponsbrooks | CLASS: 67P curve | - | 0.222 | 0.040 | 0.009 | — | — |  |
| 67p | Fornasier et al. 2015 Hapke 535 nm | 1.3-54 | 0.222 | 0.062 | 0.014 | 0.0123 | 1.12 | Fornasier Bond is from the same Hapke model |
| neowise | CLASS: 67P curve | - | 0.222 | 0.040 | 0.009 | — | — |  |
| phobos | Fornasier et al. 2024 Hapke (green) | 0.1-100 | 0.312 | 0.071 | 0.022 | 0.0157 | 1.41 | their Bond uses disk-resolved q 0.22-0.25 vs disk-integrated 0.31 |
| deimos | CLASS: Phobos shape scaled to q 0.38 | - | 0.380 | 0.068 | 0.026 | 0.0258 | 1.00 | matched by construction (Thomas et al. 1996 q) |
| io | Mayorga et al. 2020 Cassini GRN poly | 0-125 (data to ~140) | 0.772 | 0.630 | 0.486 | — | — | no verified Bond |
| europa | Mayorga et al. 2020 Cassini GRN poly | 0-120 | 0.978 | 0.670 | 0.655 | 0.68 | 0.96 | good |
| ganymede | Mayorga et al. 2020 Cassini GRN poly | 0-120 | 0.870 | 0.430 | 0.374 | 0.35 | 1.07 | good |
| callisto | Mayorga et al. 2020 Cassini GRN poly | 0-120 | 0.643 | 0.220 | 0.142 | 0.13 | 1.09 | good |
| mimas | CLASS: Rhea Hapke + CBOE to p | - | 0.633 | 0.962 | 0.609 | — | — | no Bond retrieved |
| enceladus | Verbiscer & Veverka 1994 Hapke + CBOE | 13-43 (+ HST near 0) | 0.696 | 1.375 | 0.957 | 0.81 | 1.18 | V vs bolometric; large phase extrapolated |
| tethys | CLASS: Enceladus Hapke + CBOE to p | - | 0.779 | 1.229 | 0.957 | — | — | no Bond retrieved |
| dione | CLASS: Rhea Hapke + CBOE to p | - | 0.610 | 0.998 | 0.609 | 0.63 | 0.97 | Howett 2014 revised Bond 0.44 would give 1.38 |
| rhea | Domingue et al. 1997 Hapke + CBOE | 2-68+ (Voyager) | 0.642 | 0.949 | 0.609 | 0.57 | 1.07 | good |
| titan | Garcia Munoz et al. 2017 (Cassini GRN) | 0-166 | 2.097 | 0.220 | 0.461 | 0.265 | 1.74 | their q 1.97; Bond bolometric (CH4) |
| iapetus | CLASS: dark C + Rhea mixture | - | 0.618 | 0.250 | 0.155 | — | — | no Bond retrieved |
| miranda | CLASS: lunar shape scaled to Bond | - | 0.625 | 0.320 | 0.200 | 0.2 | 1.00 | matched by construction (Veverka 1987 ~0.2) |
| ariel | CLASS: lunar shape scaled to Bond | - | 0.377 | 0.530 | 0.200 | 0.2 | 1.00 | matched by construction; q 0.38 is steep |
| umbriel | CLASS: lunar shape scaled to Bond | - | 0.385 | 0.260 | 0.100 | 0.1 | 1.00 | matched by construction |
| titania | CLASS: lunar shape scaled to Bond | - | 0.571 | 0.350 | 0.200 | 0.2 | 1.00 | matched by construction |
| oberon | CLASS: lunar shape scaled to Bond | - | 0.645 | 0.310 | 0.200 | 0.2 | 1.00 | matched by construction |
| triton | Verbiscer et al. 2022 Hapke | not verified (Voyager) | 1.019 | 0.760 | 0.775 | 0.81 | 0.96 | their q 0.94 |
| charon | Verbiscer et al. 2022 Hapke | 0-170 (NH) | 0.585 | 0.380 | 0.222 | 0.25 | 0.89 | their q 0.60; Buratti 2019 q 0.70, Bond 0.29 |

## Formulas and coefficients

All angles α are in degrees unless marked. "Δm" means m(α) − m(0).

### Planets: Mallama & Hilton 2018 (A&C 25, 10; arXiv 1808.01973). Equations copied from the PDF text.
- **Mercury** (Eq. 2, data 2–170°): Δm = 6.3280e-2 α − 1.6336e-3 α² + 3.3644e-5 α³ − 3.4265e-7 α⁴ + 1.6893e-9 α⁵ − 3.0334e-12 α⁶.
- **Venus** (Eqs. 3–4, data 2–179°): α ≤ 163.7: Δm = −1.044e-3 α + 3.687e-4 α² − 2.814e-6 α³ + 8.938e-9 α⁴.
  α > 163.7: V = 236.05828 − 2.81914 α + 8.39034e-3 α², so Δm = V + 4.384. The two pieces meet within 0.02 mag at 163.7°.
  Eq. 4 is continued to 180°. It has its minimum at 168°, which is the forward-scattering brightening of the H₂SO₄ haze.
- **Earth**: not M&H. See Robinson below.
- **Mars** (Eq. 6 for α ≤ 50°: Δm = 0.02267 α − 1.302e-4 α²; Eq. 7 for 50–120°: V = −0.367 − 0.02573 α + 3.445e-4 α²,
  so Δm = V + 1.601). M&H build Eq. 7 by averaging the Mercury and Earth curves: it is an approximation, not data.
- **Jupiter**: Eq. 8, α ≤ 12°: Δm = −3.7e-4 α + 6.16e-4 α². Eq. 9, 12–130°: Δm = −2.5 log10(1 − 1.507x − 0.363x² − 0.062x³
  + 2.809x⁴ − 1.876x⁵) − 0.033, with x = α/180. Eq. 9 is the Cassini ISS green fit of Mayorga et al. 2016.
- **Saturn, globe only**: Eq. 11, α ≤ 6°: Δm = −3.7e-4 α + 6.16e-4 α². Eq. 12, 6–150°: V = −8.94 + 2.446e-4 α + 2.672e-4 α²
  − 1.505e-6 α³ + 4.767e-9 α⁴, so Δm = V + 8.95. Eq. 12 is a fit to the Pioneer-based model of Dyudina et al. 2005, in red light.
- **Uranus** (Eq. 15, Voyager radiometer, Pearl et al. 1990, 15.8–154°): Δm = 6.587e-3 α + 1.045e-4 α².
- **Neptune** (Eq. 17, Voyager radiometer, Pearl & Conrath 1991, 13.9–133°): Δm = 7.944e-3 α + 9.617e-5 α².

### Earth: Robinson 2026, PSJ 7, 12 (arXiv 2507.22258), Eq. 14 ("happy accident")
Φ(α) = P_HG(θ; g) / P_HG(θ₀; g), with θ = 180° − α, g = −0.33, and P_HG(θ) = (1 − g²)/(1 + g² − 2g cosθ)^1.5. This
simplifies to Φ = [(1 + g)² / (1 + g² + 2g cosα)]^1.5. The fit's normalisation is f = 0.23. The physical-statistical
model gives p = 0.242, spherical albedo 0.294 and q = 1.22. The HG form is flat near 0° and gives q = 1.34. Data
coverage, read from Robinson Fig. 1: DSCOVR 6–12°, Earthshine 28–145°.

### Moon: ROLO, Kieffer & Stone 2005 (AJ 129, 2887)
ln A(g) = a0 + a1 g + a2 g² + a3 g³ + d1 e^(−g°/p1) + d2 e^(−g°/p2) + d3 cos((g° − p3)/p4), where g is the phase angle
(radians in the polynomial, degrees in the exponential and cosine terms). The selenographic and libration terms
(b1 Φ + b2 Φ³ + b3 Φ⁵, c1–c4) are set to 0, which averages waxing and waning.

Coefficients for 553.8 nm, from GOA-UVa `rimopy/data/coefficients.csv`, which states that they are the original Kieffer
& Stone values: a0 −2.12504, a1 −1.65970, a2 0.38409, a3 −0.20655, d1 0.37206, d2 −0.10745, d3 0.00347. Constants: p1
4.06054, p2 12.8802, p3 −30.5858, p4 16.7498.

Φ = A(g)/A(0). The ROLO model is valid for 1.5–90°. Above 90°, the curve adds the increments of Allen's V(1,α) = 0.21 +
0.026α + 4×10⁻⁹α⁴. That law is recalled from Allen's Astrophysical Quantities as quoted in `albedo_check.md`; its data
range was not re-verified.

### Hapke model (Pluto, Charon, Triton, Vesta, Eros, 67P, Phobos, Enceladus, Rhea, and the class templates)
The curves use the **analytic disk-integrated Hapke 1981/1984 formula**, the form the cited fits were made with. It is
written out in Fornasier et al. 2015, Eq. 4:

p·Φ(α) = K_r(α,θ̄) · { [ (w/8)((1 + B_SH(α)) P(α) − 1) + (r₀/2)(1 − r₀) ] · [1 − sin(α/2) tan(α/2) ln cot(α/4)]
          + (2/3) r₀² (sinα + (π − α) cosα)/π } · (1 + B_CB(α)) · K_por

The terms are:
- r₀ = (1 − √(1−w)) / (1 + √(1−w)).
- B_SH = B₀/(1 + tan(α/2)/h).
- B_CB = B_C0 [1 + (1 − e^(−z))/z] / [2(1 + z)²], with z = tan(α/2)/h_C.
- K_r = exp(−0.32 θ̄ √(tanθ̄ tan(α/2)) − 0.52 θ̄ tanθ̄ tan(α/2)), with θ̄ in radians.
- P(α) is either a single Henyey–Greenstein function, P = (1 − ξ²)/(1 + 2ξ cosα + ξ²)^1.5 (ξ < 0 back-scattering), or
  a two-term HG function, P = (1 + c)/2 · HG_back(b) + (1 − c)/2 · HG_fwd(b) (Hapke 2012 convention, c > 0 back).
- K_por = −ln(1 − 1.209 φ^(2/3)) / (1.209 φ^(2/3)), with φ = 1 − exp(−8h_S/3) (Helfenstein & Shepard 2011). It is used
  only for the Verbiscer et al. 2022 sets, as an overall factor; it does not change Φ.

**Checks.** The analytic formula reproduces published values:
- Phobos q 0.312, against 0.310 in Fornasier et al. 2024 Table 2.
- Enceladus q 0.906, against 0.92 ± 0.05 in Verbiscer & Veverka 1994.
- 67P: q 0.222 gives a Bond albedo of 0.0131, against 0.0123 in Fornasier et al. 2015.
- Pluto, Charon, Triton: q 0.76, 0.59, 1.02, against Verbiscer et al. 2022's 0.80, 0.60, 0.94.

**Numerical comparison.** I also integrated the same parameters numerically over the disc, with the facet-level
Hapke 1984 shadowing function S(i,e,ψ). This matches K_r below ~60° to better than 1 %, but is much darker above 90°.
For θ̄ = 30° and α = 120°, the shadowing factor is 0.39 numerically against 0.64 from K_r. The numerical q values are:

| body | Pluto | Charon | Triton | Vesta | Eros | 67P | Phobos | Rhea L | Enceladus |
|---|---|---|---|---|---|---|---|---|---|
| q | 0.69 | 0.55 | 0.84 | 0.50 | 0.44 | 0.22 | 0.30 | 0.73 | 0.89 |

The analytic values match the authors' published q better, so I used them. Treat the large-phase part of every Hapke
curve as ±0.3–0.5 mag uncertain.

A sanity check of the numerical integrator: w = 1 isotropic with no roughness gives p·q = 0.979. That is energy
conservation, to the accuracy of the 2002 H-function approximation.

Parameter sets used:
| set | w | P(α) | B₀ / h | B_C0 / h_C | θ̄ | source |
|---|---|---|---|---|---|---|
| pluto | 0.917 | b 0.60, c −0.77 | 0.21 / 0.035 | 0.18 / 0.00014 | 28 | Verbiscer et al. 2022 Table 14 |
| charon | 0.485 | b 0.059, c 1.95 | 1.00 / 0.19 | 0.47 / 0.0047 | 23 | same |
| triton | 0.9999 | b 0.63, c −0.94 | 0.47 / 0.495 | 0.17 / 0.00055 | 27 | same |
| vesta | 0.51 | ξ −0.24 | 1.7 / 0.07 | — | 18 | Li et al. 2013 via Li et al. 2015 Table 6 |
| eros | 0.43 | ξ −0.29 | 1.0 / 0.022 | — | 28 | Li et al. 2004 via Li et al. 2015 Table 6 |
| C-type avg (Iapetus dark half) | 0.037 | ξ −0.47 | 1.03 / 0.025 | — | 20 | Helfenstein & Veverka 1989 via Li et al. 2015 Table 6 |
| 67p (535 nm) | 0.037 | ξ −0.42 | 1.95 / 0.023 | — | 15 | Fornasier et al. 2015 Table 3 |
| phobos (green) | 0.074 | ξ −0.301 | 2.283 / 0.05728 | — | 24 | Fornasier et al. 2024 Table 1 |
| enceladus | 0.998 | ξ −0.399 | 0.21 / 0.014 | solved: 0.30 / 0.003 (assumed) | 14 | Verbiscer & Veverka 1994 |
| rhea L / T (0.55 µm) | 0.986 / 0.951 | b 0.575 / 0.567, c₂ 0.331 / 0.323 | 0.46 / 0.0071, 0.44 / 0.0074 | solved / 0.003 | 15 / 16 | Domingue, Hartman & Verbiscer 1997 Table IV |

Domingue's two-parameter HG is P = (1 − c₂)·HG_fwd(b) + c₂·HG_back(b), so c₂ is the weight of the back-scattering lobe
and the Hapke-2012 c is 2c₂ − 1. I fixed this convention by reproducing their 1995 physical albedos for Rhea: 0.894
computed against their 0.88 (leading), and 0.736 against 0.73 (trailing). The opposite convention gives 1.41 and 1.23.

**Saturnian icy moons.** The measured p values (Verbiscer et al. 2007) include a very narrow surge that the older Hapke
fits do not have. I added a coherent-backscatter term with an assumed width h_C = 0.003 rad and solved its amplitude
B_C0 so that the zero-phase p equals the table value. This changes only α ≲ 2°. The B_C0 values are in the JSON notes.

### Small bodies: IAU H,G (Bowell et al. 1989)
Δm = −2.5 log10[(1 − G) Φ₁ + G Φ₂], with Φ₁ = exp(−3.33 tan^0.63(α/2)) and Φ₂ = exp(−1.87 tan^1.22(α/2)). The G values,
read from the JPL SBDB API on 2026-11-19, are:
- Ceres 0.12, Pallas 0.11, Vesta 0.32, Eros 0.46: PDS3 / MPC 17257–8.
- Bennu −0.031: Hergenrother et al. 2019.
- Apophis 0.24: Pravec et al. 2014.

**Ceres** uses H,G(0.12) for α ≤ 7°, then the Dawn VIR linear slope of 0.036 mag/deg (Ciarniello et al. 2017,
7–132°), joined at 7°.

### Galilean satellites: Mayorga, Charbonneau & Thorngren 2020 (arXiv 2009.05467), Table 5, Cassini ISS CL1-GRN
f(α) = Σ cᵢ αⁱ, and Φ = f/f(0):
- Io: 0.621452, −9.898741e-3, 4.331736e-5, 1.745495e-8, −3.288270e-10.
- Europa: 0.660793, −5.872271e-3, −4.206296e-5, 5.690905e-7, −1.486222e-9.
- Ganymede: 0.428328, −6.268761e-3, 2.914738e-5, −5.598929e-8, 7.891153e-11.
- Callisto: 0.182535, −4.198701e-3, 4.260496e-5, −2.216542e-7, 4.628491e-10.

f(0) reproduces the table p values to within 0.04. The polynomials flatten (Europa) or turn negative (Ganymede and
Callisto, near 140°), so they are used only to 125° (Io) or 120° (the others).

### Titan: García Muñoz, Lavvas & West 2017 (Nat. Astron. 1, 0114; arXiv 1704.07460), Fig. 1, CL1_GRN (569 nm)
I digitised the red model curve by eye from the rendered figure, to about ±0.005 in Ag·Φ. Values of Ag·Φ:

| α | 0 | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 80 | 90 | 100 | 110 | 120 | 130 | 140 | 150 | 160 | 165 | 168 | 170 | 172 | 174 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ag·Φ | 0.227 | 0.222 | 0.214 | 0.199 | 0.181 | 0.165 | 0.147 | 0.131 | 0.116 | 0.101 | 0.087 | 0.076 | 0.067 | 0.064 | 0.068 | 0.076 | 0.109 | 0.134 | 0.175 | 0.21 | 0.27 | 0.36 |

The 0° and 180° (3.41) values are printed in the figure. The 176° (0.6) and 178° (1.3) values are my log-interpolation.
The result is q = 2.10, against the paper's 1.97.

### Extrapolation beyond the measured range ("Lambert-power continuation")
Φ(α) = Φ(α_m) · [Φ_L(α)/Φ_L(α_m)]^k, with Φ_L = (sinα + (π − α) cosα)/π. The exponent k makes dΔm/dα continuous at α_m.
This keeps the measured slope and sends Φ smoothly to 0 at 180°, at the Lambert sphere's (π − α)³ rate scaled by k.
Each body's k is in its JSON notes.

### Class templates
- Saturnian icy moons: Mimas and Dione use the Rhea Hapke curve; Tethys uses Enceladus. Each has its own CBOE, solved
  to match p.
- Iapetus: a flux mixture of 0.5 × (p 0.03, the C-type Hapke curve) and 0.5 × (p 0.47, the Rhea curve).
- Comet nuclei other than 67P use the 67P curve.
- Deimos uses the Phobos curve, with Δm scaled by 0.90 so that q = 0.38 (Thomas et al. 1996).
- Uranian moons use the lunar curve, with Δm scaled so that p·q equals the Voyager Bond estimate of Veverka et al. 1987:
  about 0.2, and about 0.1 for Umbriel. The scale factors are in the JSON.

## Bond albedo comparison

**Worst mismatches** (p·q / literature Bond), with explanations:
- **Uranus 2.12, Saturn 1.98, Neptune 1.91, Titan 1.74, Jupiter 1.42.** The literature values are bolometric: Pearl's
  radiometer covers 0.3–1.8 µm, and Hanel and Li are bolometric too. These atmospheres are methane-dark beyond about
  0.6 µm, so their V-band spherical albedo is far above the bolometric value. Garcia Munoz et al. themselves find q ≈ 2
  at 569 nm for Titan, consistent with this file (2.10). For the giants, q = 1.25–1.36 agrees with Robinson's remark
  that Jupiter's visual q is comparable to Earth's 1.22. Nothing here can be fixed by changing the extrapolated part:
  Uranus is measured to 154° and Neptune to 133°.
- **Phobos 1.41.** Fornasier et al. 2024 derive their Bond albedo (0.0157) from disk-resolved Hapke fits, with
  q 0.22–0.25. The disk-integrated fit used here gives q 0.31, the same value as their own disk-integrated Table 2.
  The mismatch is internal to the source.
- **Venus 1.22.** Venus's visible spherical albedo really is ~0.9. Its bolometric Bond albedo is lower because of the
  UV absorber and the near-IR CO₂ and H₂O bands. Venus is measured to 179°, so nothing was adjusted.
- **Enceladus 1.18, 67P 1.12, Earth 1.10.**
  - Enceladus: V band against bolometric, with an extrapolated large-phase part.
  - 67P: within 7 % of the same Hapke model's Bond albedo.
  - Earth: the HG fit gives q 1.34, against Robinson's physical model at 1.22. Pairing the curve with the fit's own
    f = 0.23 gives 0.308, 5 % above 0.294. The 145–180° continuation contributes < 0.01 to q, so changing it cannot
    close the gap.
- **Moon 0.61, Mars 0.69, Bennu 0.73, Mercury 0.77.**
  - Moon: with p = 0.155, p·q = 0.067–0.069. This matches Lane & Irvine's lunar q = 0.60 relative to the surge-free
    p ≈ 0.115 (0.07). The bolometric 0.11 is higher because the Moon is about twice as bright in the near-IR as in V.
  - Mars: red, and its bolometric Bond albedo exceeds its V-band value. Its large-phase curve is M&H's Mercury/Earth
    average, not data.
  - Bennu: within the ±0.005 uncertainty of the quoted Bond albedo.
  - Mercury: agrees exactly with the NSSDC comparison-table value 0.068, but not with the 0.088 also quoted.
- **Matched by construction** (not a test): Deimos, Miranda, Ariel, Umbriel, Titania, Oberon.
- **Within 10 %**: Pluto 0.97, Vesta 0.96, Europa 0.96, Triton 0.96, Dione 0.97 (the 2014 Dione revision to 0.44 would
  give 1.38), Rhea 1.07, Ganymede 1.07, Callisto 1.09, Charon 0.89.

No extrapolated part was changed to force agreement with a bolometric Bond albedo. In every case the V-band against
bolometric difference is the expected explanation.

## Curves that are class defaults or heavily extrapolated

- **Class defaults** (no body-specific phase data used):
  - Mimas, Tethys, Dione: Saturnian templates.
  - Iapetus: mixture.
  - Miranda, Ariel, Umbriel, Titania, Oberon: lunar shape scaled to the Bond estimate.
  - Deimos: Phobos shape.
  - Halley, Encke, Hale–Bopp, Pons–Brooks, NEOWISE: the 67P curve. Encke is measured steeper.
- **Heavily extrapolated** (measured range ≤ ~60°, or the large-phase part is a model):
  - Pallas: data to ~28°.
  - Mars: data to 50°, then M&H's approximation.
  - Saturn: Earth-based data to 6.5°; the rest is a Pioneer-based model in red light.
  - Enceladus: data to 43°.
  - 67P: data to 54°.
  - Rhea: data to ~68°+.
  - Vesta, Eros, Apophis, Triton: the data range was not verified here.
  - Pluto above 115°: the haze was excluded from the fit.
  - Earth below 6° and above 145°.
  - Moon above 90°: Allen's law.
  - Every Hapke curve above ~90°: analytic and numerical integration differ by 0.3–0.5 mag.

## Sources

**Read this session (PDF text, tables or figures inspected):**
- Mallama & Hilton 2018, arXiv 1808.01973.
- Robinson 2026, arXiv 2507.22258 (PSJ 7, 12).
- García Muñoz, Lavvas & West 2017, arXiv 1704.07460.
- Buratti et al. 2017, arXiv 1604.06129 (Pluto/Charon preliminary Bond, Triton q 1.16, lunar q 0.60).
- Verbiscer et al. 2022, PSJ 3, 95, Tables 3, 14 and 18 (iopscience page, via WebFetch summaries).
- Li et al. 2015, Asteroids IV, arXiv 1502.06302, Table 6.
- Fornasier et al. 2015, arXiv 1505.06888, Table 3 and text.
- Fornasier et al. 2024, arXiv 2403.12156, Tables 1–3 (via WebFetch summary).
- Domingue, Hartman & Verbiscer 1997, Icarus 128, 28 (NTRS 19980019869), Table IV and the 2P-HG definition.
- Domingue & Verbiscer 1997, Icarus 128, 49 (NTRS 19980027711): phase-angle coverage, OCR, approximate.
- Domingue, Lockwood & Thompson 1995, Icarus 115, 228 (NTRS 19970005123), Table II, Ap.
- Mayorga, Charbonneau & Thorngren 2020, arXiv 2009.05467, Table 5.
- Kieffer & Stone 2005 coefficients, via GOA-UVa rimopy on GitHub (data/coefficients.csv, coefficients.py).
- JPL SBDB API: H, G, albedo for Ceres, Pallas, Vesta, Eros, Bennu, Apophis.

**From search-result summaries, not read in full:**
- Verbiscer & Veverka 1994: Enceladus Hapke parameters, p 0.99, q 0.92.
- Buratti et al. 2019, ApJL 874, L3: Charon q 0.70, Bond 0.29, coverage to 170°.
- Ciarniello et al. 2017: Ceres β 0.036 mag/deg over 7–132°, w 0.14.
- Hergenrother et al. 2013/2019: Bennu slope 0.040 over 15–100°.
- Veverka et al. 1987: Uranian satellites, q 0.5–0.65, Bond about 0.1 and 0.2.
- Velikodsky et al. 2016: lunar coherent-backscatter amplitude about 8 %.
- Howett et al. 2010: Enceladus 0.81; Dione 0.63 as quoted. Howett et al. 2014: Rhea and Dione.
- The arXiv 2205.12805 compilation: Europa 0.68, Ganymede 0.32–0.39, Callisto 0.13.
- ROLO phase coverage of ±90°.

**Recalled from memory and not verified this session; treat with care:**
- Mercury Bond 0.088 (NSSDC / Mallama 2002).
- Venus Bond 0.76 (Haus et al. 2016).
- Mars Bond 0.25 (NSSDC).
- Hanel et al. 1983 Saturn 0.342.
- Li et al. 2011 Titan 0.265.
- Vesta Bond 0.20 (Li et al. 2013).
- Encke slope ~0.06 mag/deg (Fernández et al. 2000).
- Takir et al. 2015 Bennu Bond.
- The data range of Allen's lunar law.
- That the analytic K(θ̄,α) expression is the one used by every cited Hapke fit. Fornasier 2015 states it; for the
  others it is assumed.

## Python that was run
The scratch scripts are reproduced below. `build.py` reads `Antrosphere/Data/photometry.json`, imports `hapke.py`, and
writes `bodies.json` and `summary.json`. `emit.py` writes `tests/phase_curves.json` and the table above. Run with
Python 3.12 and numpy.


### `hapke.py`
```python
"""Hapke (1984 roughness, 2002 H-function, 2002/2012 SHOE+CBOE) disk-integrated phase curves.
r = (w/4pi) mu0e/(mu0e+mue) {[1+B_S(g)] P(g) + H(mu0e)H(mue) - 1} [1+B_C(g)] S(i,e,psi)
P(g): two-term HG, P = (1+c)/2 (1-b^2)/(1-2b cos g+b^2)^1.5 + (1-c)/2 (1-b^2)/(1+2b cos g+b^2)^1.5
      (c>0 = back-scattering)   or single HG with asymmetry xi (xi<0 back-scattering).
Disk integration on the sphere: F(alpha) ∝ ∫ (I/F) mu dA over lit & visible; p = that /(pi R^2) at alpha=0."""
import numpy as np

def H(x, w):
    g = np.sqrt(1 - w); r0 = (1 - g) / (1 + g)
    x = np.maximum(x, 1e-9)
    return 1.0 / (1 - w * x * (r0 + (1 - 2 * r0 * x) / 2 * np.log((1 + x) / x)))

def P2(g, b, c):
    cg = np.cos(g)
    return (1 + c) / 2 * (1 - b*b) / (1 - 2*b*cg + b*b)**1.5 + (1 - c) / 2 * (1 - b*b) / (1 + 2*b*cg + b*b)**1.5

def roughness(mu0, mu, psi, tb):
    """Hapke 1984 / 2012 eqs 12.46-12.55. returns mu0e, mue, S"""
    if tb <= 0:
        return mu0, mu, np.ones_like(mu0)
    t = np.tan(np.radians(tb))
    chi = 1 / np.sqrt(1 + np.pi * t * t)
    i = np.arccos(np.clip(mu0, -1, 1)); e = np.arccos(np.clip(mu, -1, 1))
    eps = 1e-6
    ti = np.tan(np.maximum(i, eps)); te = np.tan(np.maximum(e, eps))
    E1 = lambda tx: np.exp(-2 / (np.pi * t * tx))
    E2 = lambda tx: np.exp(-1 / (np.pi * t * t * tx * tx))
    E1i, E1e, E2i, E2e = E1(ti), E1(te), E2(ti), E2(te)
    si, se = np.sin(i), np.sin(e)
    eta0 = chi * (mu0 + si * t * E2i / (2 - E1i))
    eta = chi * (mu + se * t * E2e / (2 - E1e))
    s2 = np.sin(psi / 2)**2
    f = np.exp(-2 * np.tan(np.minimum(psi, np.pi - 1e-6) / 2))
    # case i <= e
    d1 = 2 - E1e - psi / np.pi * E1i
    mu0e_a = chi * (mu0 + si * t * (np.cos(psi) * E2e + s2 * E2i) / d1)
    mue_a = chi * (mu + se * t * (E2e - s2 * E2i) / d1)
    S_a = mue_a / eta * mu0 / eta0 * chi / (1 - f + f * chi * mu0 / eta0)
    # case e < i
    d2 = 2 - E1i - psi / np.pi * E1e
    mu0e_b = chi * (mu0 + si * t * (E2i - s2 * E2e) / d2)
    mue_b = chi * (mu + se * t * (np.cos(psi) * E2i + s2 * E2e) / d2)
    S_b = mue_b / eta * mu0 / eta0 * chi / (1 - f + f * chi * mu / eta)
    a = i <= e
    return np.where(a, mu0e_a, mu0e_b), np.where(a, mue_a, mue_b), np.where(a, S_a, S_b)

def IoF(alpha, mu0, mu, psi, par):
    w = par['w']; g = alpha
    if 'xi' in par:
        xi = par['xi']; P = (1 - xi*xi) / (1 + 2*xi*np.cos(g) + xi*xi)**1.5
    else:
        P = P2(g, par.get('b', 0.0), par.get('c', 0.0))
    tg = np.tan(g / 2)
    BS = par.get('BS0', 0.0) / (1 + tg / par['hS']) if par.get('BS0', 0) else 0.0
    if par.get('BC0', 0):
        hC = par['hC']; z = tg / hC
        zz = np.maximum(z, 1e-12)
        BC = par['BC0'] * (1 + (1 - np.exp(-zz)) / zz) / (2 * (1 + zz)**2)
    else:
        BC = 0.0
    m0e, me, S = roughness(mu0, mu, psi, par.get('tb', 0.0))
    K = par.get('K', 1.0)
    r = K * w / (4 * np.pi) * m0e / (m0e + me) * ((1 + BS) * P + H(m0e / K, w) * H(me / K, w) - 1) * (1 + BC) * S
    return np.pi * r

def disk(alpha_deg, par, n=400):
    """Return disk-integrated (I/F)-weighted flux / (pi R^2) = p*Phi(alpha)."""
    a = np.radians(alpha_deg)
    # observer along +z. sun direction in x-z plane at angle a from z.
    # sample the visible hemisphere uniformly in projected disk (x,y), so mu dA = dx dy
    xs = (np.arange(n) + 0.5) / n * 2 - 1
    X, Y = np.meshgrid(xs, xs)
    m = X*X + Y*Y < 1
    X, Y = X[m], Y[m]; Z = np.sqrt(1 - X*X - Y*Y)
    sun = np.array([np.sin(a), 0.0, np.cos(a)])
    mu = Z
    mu0 = X * sun[0] + Z * sun[2]
    lit = mu0 > 0
    X, Y, Z, mu, mu0 = X[lit], Y[lit], Z[lit], mu[lit], mu0[lit]
    # azimuth psi between planes (normal,sun) and (normal,obs)
    nrm = np.stack([X, Y, Z], 1)
    o = np.array([0, 0, 1.0])
    so = sun - nrm * mu0[:, None]; oo = o - nrm * mu[:, None]
    ns = np.linalg.norm(so, axis=1); no = np.linalg.norm(oo, axis=1)
    cpsi = np.where((ns > 1e-9) & (no > 1e-9), np.sum(so * oo, 1) / np.maximum(ns * no, 1e-12), 1.0)
    psi = np.arccos(np.clip(cpsi, -1, 1))
    I = IoF(a, mu0, mu, psi, par)
    dA = (2.0 / n)**2
    return np.sum(I) * dA / np.pi

def curve(par, alphas, n=400):
    v = np.array([disk(x, par, n) for x in alphas])
    return v

def K_from_hS(hS):
    """Helfenstein & Shepard 2011 / Hapke 2008: hS = -(3/8) ln(1-phi); K = -ln(1-1.209 phi^(2/3)) / (1.209 phi^(2/3))."""
    phi = 1 - np.exp(-8 * hS / 3)
    x = 1.209 * phi**(2 / 3)
    x = min(x, 0.999)
    return -np.log(1 - x) / x


def analytic(alpha_deg, par):
    """Hapke 1981/1984 disk-integrated (analytic) reflectance p*Phi(alpha), as in Fornasier et al. 2015 Eq. 4:
    I/F = Kr(a,tb) { [ w/8((1+B_SH)P - 1) + r0/2 (1-r0) ] [1 - sin(a/2) tan(a/2) ln cot(a/4)] + 2/3 r0^2 (sin a + (pi-a) cos a)/pi } (1+B_CB)
    Kr = exp(-0.32 tb sqrt(tan tb tan(a/2)) - 0.52 tb tan tb tan(a/2)) (tb in rad).  Porosity K applied as overall factor."""
    a = np.radians(np.asarray(alpha_deg, float))
    w = par['w']; g = a
    if 'xi' in par:
        xi = par['xi']; P = (1 - xi*xi) / (1 + 2*xi*np.cos(g) + xi*xi)**1.5
    else:
        P = P2(g, par.get('b', 0.0), par.get('c', 0.0))
    tg = np.tan(g / 2)
    BS = par.get('BS0', 0.0) / (1 + tg / par['hS']) if par.get('BS0', 0) else 0.0
    if par.get('BC0', 0):
        z = np.maximum(tg / par['hC'], 1e-12)
        BC = par['BC0'] * (1 + (1 - np.exp(-z)) / z) / (2 * (1 + z)**2)
    else:
        BC = 0.0
    gam = np.sqrt(1 - w); r0 = (1 - gam) / (1 + gam)
    with np.errstate(divide='ignore', invalid='ignore'):
        L = np.where(a > 1e-9, 1 - np.sin(a/2) * np.tan(a/2) * np.log(1 / np.tan(a/4)), 1.0)
    L = np.where(a >= np.pi - 1e-9, 0.0, L)
    tb = np.radians(par.get('tb', 0.0))
    Kr = np.exp(-0.32 * tb * np.sqrt(np.tan(tb) * tg) - 0.52 * tb * np.tan(tb) * tg)
    val = Kr * ((w/8 * ((1 + BS) * P - 1) + r0/2 * (1 - r0)) * L + 2/3 * r0**2 * (np.sin(a) + (np.pi - a) * np.cos(a)) / np.pi) * (1 + BC)
    return par.get('K', 1.0) * val
```

### `build.py`
```python
"""Build disk-integrated phase curves dmag(alpha) = m(alpha) - m(0) for the Antrosphere bodies.
Run: python build.py  -> writes bodies.json + summary.json next to this file and prints a summary."""
import json, numpy as np, hapke

GRID = [0, 0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90,
        100, 110, 120, 130, 140, 150, 160, 170, 180]
A = np.concatenate([np.arange(0, 2, 0.01), np.arange(2, 179.99, 0.05), [180.0]])   # fine grid, deg
R = np.radians
DARK = 30.0


def lambert_phi(a):
    a = R(a)
    return (np.sin(a) + (np.pi - a) * np.cos(a)) / np.pi


def lambert_power_ext(dm, am):
    """Continue dm beyond am as Phi(am) * [Phi_L(alpha)/Phi_L(am)]^k, k matching the dmag slope at am."""
    h = 0.5
    s = (np.interp(am, A, dm) - np.interp(am - h, A, dm)) / h
    sL = -2.5 * (np.log10(lambert_phi(am)) - np.log10(lambert_phi(am - h))) / h
    k = max(s / sL, 0.2)
    out = dm.copy()
    m = A > am
    out[m] = np.interp(am, A, dm) - 2.5 * k * np.log10(np.maximum(lambert_phi(A[m]), 1e-300) / lambert_phi(am))
    return out, k


def hg_iau(a, G):
    """IAU H,G (Bowell et al. 1989), simple exponential basis functions."""
    t = np.tan(R(a) / 2)
    p1 = np.exp(-3.33 * t ** 0.63)
    p2 = np.exp(-1.87 * t ** 1.22)
    with np.errstate(divide='ignore'):
        return -2.5 * np.log10((1 - G) * p1 + G * p2)


def hapke_dm(par, n=220):
    """Disk-integrated Hapke curve from the ANALYTIC Hapke 1981/1984 formula (hapke.analytic), the form the
    published fits used; returns (dmag on A, p)."""
    v = hapke.analytic(A, par)
    v = np.maximum(v, 1e-300)
    dm = -2.5 * np.log10(v / v[0])
    return dm, float(v[0])


def hapke_numeric_q(par, n=200):
    """Phase integral of the same parameters by direct numerical disc integration (Hapke 1984 roughness per facet)."""
    al = np.concatenate([np.arange(0, 2, 0.05), np.arange(2, 179.6, 1.0)])
    v = hapke.curve(par, al, n)
    return float(2 * np.trapezoid(v / v[0] * np.sin(R(al)), R(al))), float(v[0])


def q_of(dm):
    phi = 10 ** (-0.4 * np.minimum(dm, 60))
    return 2 * np.trapezoid(phi * np.sin(R(A)), R(A))


B = {}


def put(k, dm, mmax, source, bond, bsrc, notes):
    dm = np.where(np.isfinite(dm), dm, DARK)
    dm = np.minimum(dm, DARK)
    B[k] = dict(dm=dm, measured_max_deg=mmax, source=source, bond_albedo=bond, bond_source=bsrc, notes=notes)


a = A
# ---------------- planets: Mallama & Hilton 2018 ----------------
mer = (6.3280e-02 * a - 1.6336e-03 * a ** 2 + 3.3644e-05 * a ** 3 - 3.4265e-07 * a ** 4
       + 1.6893e-09 * a ** 5 - 3.0334e-12 * a ** 6)
mer, k = lambert_power_ext(mer, 170)
put('mercury', mer, 170,
    'Mallama & Hilton 2018, Astron. Comput. 25, 10 (arXiv 1808.01973) Eq. 2: 6th-order polynomial fit to SOHO + ground V photometry (Mallama et al. 2002), data 2-170 deg',
    0.088, 'NSSDC Mercury fact sheet, from Mallama et al. 2002 (recalled, not re-verified; the NSSDC planetary comparison table lists 0.068)',
    f'0-2 deg: polynomial extrapolated (it includes the coherent-backscatter surge). >170 deg: Lambert-power continuation, k = {k:.2f}.')

v3 = -1.044e-03 * a + 3.687e-04 * a ** 2 - 2.814e-06 * a ** 3 + 8.938e-09 * a ** 4
v4 = (236.05828 - 2.81914 * a + 8.39034e-03 * a ** 2) - (-4.384)
ven = np.where(a <= 163.7, v3, v4)
put('venus', ven, 179,
    'Mallama & Hilton 2018 Eqs. 3-4 (from Mallama et al. 2006): quartic for 0-163.7 deg, quadratic for 163.7-179 deg (forward scattering by H2SO4 haze); data 2-179 deg',
    0.76, 'Haus et al. 2016, Icarus 272, 178 (recalled; NSSDC lists 0.77)',
    'Glory: dmag slightly negative near 1-3 deg (real, Munoz et al. 2014). 179-180 deg: Eq. 4 continued, which keeps the forward-scattering brightening. dmag(180) stays ~4.8 mag because Venus near inferior conjunction is a lit haze ring; a per-pixel surface factor cannot make that ring (f -> infinity where the Lambert disc has no lit area), so clamp f in the renderer.')

g = -0.33
phiE = ((1 + g) ** 2 / (1 + g * g + 2 * g * np.cos(R(a)))) ** 1.5
ear = -2.5 * np.log10(phiE)
ear, k = lambert_power_ext(ear, 145)
put('earth', ear, 145,
    'Robinson 2026, PSJ 7, 12 (arXiv 2507.22258) Eq. 14 "happy accident" fit: Phi = P_HG(180-alpha; g = -0.33) / P_HG(180; g), f = 0.23; data DSCOVR 6-12 deg, EPOXI 58-77 deg, Galileo, LCROSS and Earthshine 28-145 deg (Robinson Fig. 1)',
    0.294, 'Robinson 2026: visual spherical albedo 0.294 +- 0.002 and phase integral 1.22 (physical-statistical model); bolometric 0.29 (Stephens et al. 2015)',
    f'0-6 deg: HG is flat, no surge (Robinson notes the physical model rises slightly to full phase: p 0.242 vs f 0.23). >145 deg: Lambert-power continuation, k = {k:.2f}; the HG alone would leave Phi(180) = 0.13. Pair with p = 0.242 (Robinson; now the photometry.json value).')

mars1 = 0.02267 * a - 0.0001302 * a ** 2
mars2 = (-0.367 - 0.02573 * a + 0.0003445 * a ** 2) - (-1.601)
mars = np.where(a <= 50, mars1, mars2)
mars, k = lambert_power_ext(mars, 120)
put('mars', mars, 50,
    'Mallama & Hilton 2018 Eq. 6 (0-50 deg, ground-based, Mallama 2007) and Eq. 7 (50-120 deg: mean of the Mercury and Earth curves, an approximation, not data)',
    0.25, 'NSSDC Mars fact sheet (recalled, not re-verified)',
    f'Measured only to 50 deg; 50-120 deg is the Mercury/Earth average of M&H; >120 deg Lambert-power continuation, k = {k:.2f}. The polynomial has no sub-degree surge. Longitude and season terms L(e), L(Ls) (up to +-0.06 mag) omitted.')

x = a / 180
j9 = (-2.5 * np.log10(np.clip(1 - 1.507 * x - 0.363 * x ** 2 - 0.062 * x ** 3 + 2.809 * x ** 4 - 1.876 * x ** 5, 1e-12, None))
      + (-9.428 + 9.395))
j8 = -3.7e-04 * a + 6.16e-04 * a ** 2
jup = np.where(a <= 12, j8, j9)
jup, k = lambert_power_ext(jup, 130)
put('jupiter', jup, 130,
    'Mallama & Hilton 2018 Eq. 8 (0-12 deg, Mallama & Schmude 2012) + Eq. 9 (12-130 deg: Cassini ISS green-filter albedo polynomial of Mayorga et al. 2016, AJ 152, 209, offset -9.428 to join at 12 deg)',
    0.503, 'Li et al. 2018, Nat. Commun. 9, 3709 (bolometric, 0.503 +- 0.012)',
    f'>130 deg: Lambert-power continuation, k = {k:.2f} (Mayorga et al. call their fit untrustworthy beyond ~130 deg). The Bond albedo is bolometric; the V-band spherical albedo is higher because Jupiter absorbs in the red and near-IR methane bands.')

s11 = -3.7e-04 * a + 6.16e-04 * a ** 2
s12 = (-8.94 + 2.446e-4 * a + 2.672e-4 * a ** 2 - 1.505e-6 * a ** 3 + 4.767e-9 * a ** 4) - (-8.95)
sat = np.where(a <= 6, s11, s12)
sat, k = lambert_power_ext(sat, 150)
put('saturn', sat, 6.5,
    'Mallama & Hilton 2018 Eq. 11 (globe only, 0-6 deg: Jupiter shape with the synthetic V1(0) = -8.95 from Karkoschka 1998 ring-plane-crossing spectra) and Eq. 12 (6-150 deg: digitised Pioneer-based model of Dyudina et al. 2005, red light)',
    0.342, 'Hanel et al. 1983 (Voyager IRIS), 0.342 +- 0.030 (as quoted in albedo_check.md)',
    f'Globe only, no rings. Earth-based data reach 6.5 deg; 6-150 deg is a model fit (red, not V). >150 deg Lambert-power continuation, k = {k:.2f}. Eqs. 11 and 12 join within 0.001 mag at 6 deg.')

ura = 6.587e-3 * a + 1.045e-4 * a ** 2
ura, k = lambert_power_ext(ura, 154)
put('uranus', ura, 154,
    'Mallama & Hilton 2018 Eq. 15: quadratic fitted to the Voyager 2 radiometer phase curve of Pearl et al. 1990 (data 15.8-154 deg)',
    0.300, 'Pearl et al. 1990, Icarus 84, 12 (0.300 +- 0.049)',
    f'No data below 15.8 deg (the quadratic gives 0.02 mag at 3 deg, more than the 0.003 mag Lockwood measured). >154 deg Lambert-power continuation, k = {k:.2f}. Latitude term omitted.')

nep = 7.944e-3 * a + 9.617e-5 * a ** 2
nep, k = lambert_power_ext(nep, 133)
put('neptune', nep, 133,
    'Mallama & Hilton 2018 Eq. 17: quadratic fitted to the Voyager 2 radiometer phase curve of Pearl & Conrath 1991 (data 13.9-133.1 deg)',
    0.290, 'Pearl & Conrath 1991, JGR 96, 18921 (0.290 +- 0.067)',
    f'No data below 13.9 deg. >133 deg Lambert-power continuation, k = {k:.2f}. The secular brightening (Eq. 16) is not a phase effect.')

# ---------------- Moon: ROLO (Kieffer & Stone 2005), 553.8 nm, libration terms zero ----------------
a0, a1, a2, a3 = -2.12504, -1.65970, 0.38409, -0.20655
d1, d2, d3 = 0.37206, -0.10745, 0.00347
p1, p2, p3, p4 = 4.06054, 12.8802, -30.5858, 16.7498


def rolo(gd):
    gr = R(gd)
    return (a0 + a1 * gr + a2 * gr ** 2 + a3 * gr ** 3 + d1 * np.exp(-gd / p1) + d2 * np.exp(-gd / p2)
            + d3 * np.cos((gd - p3) / p4))


moon = -2.5 / np.log(10) * (rolo(a) - rolo(0.0))
P_ROLO0 = float(np.exp(rolo(0.0)))     # ROLO disk-equivalent reflectance at alpha = 0 = geometric albedo (extrapolated)
P_ROLO7 = float(np.exp(rolo(7.0)))
m90 = np.interp(90, a, moon)
allen = lambda xx: 0.026 * xx + 4e-9 * xx ** 4
moon = np.where(a <= 90, moon, m90 + allen(a) - allen(90))
put('moon', moon, 90,
    "ROLO lunar disk-reflectance model, Kieffer & Stone 2005, AJ 129, 2887: 553.8-nm coefficients a0-a3, d1-d3 and constants p1-p4 as distributed in GOA-UVa rimopy (data/coefficients.csv, coefficients.py), libration terms set to zero; >90 deg: increments of Allen's Astrophysical Quantities law V(1,a) = 0.21 + 0.026 a + 4e-9 a^4",
    0.11, "NASA Moon fact sheet / Allen's Astrophysical Quantities (as cited in albedo_check.md); bolometric",
    "ROLO data cover 1.5-90 deg, waxing and waning averaged (odd selenographic terms zeroed); 0-1.5 deg from ROLO's exponential terms (the coherent-backscatter spike inside ~1 deg adds a few %: <= ~8% per Velikodsky et al. 2016). >90 deg: Allen's law increments (Rougier-era data; their range was not re-verified). "
    + f"IMPORTANT: this curve includes the opposition surge (0.45 mag between 0 and 6 deg) while the table p = 0.12 comes from Allen's V(1,0) = 0.21, a linear intercept without the surge. ROLO's own zero-phase disk-equivalent reflectance (= p) is {P_ROLO0:.3f} (A(7 deg) = {P_ROLO7:.3f}). Use p = 0.15 with this curve; with p = 0.12 the Moon would be ~25% too dark at every phase above ~6 deg.")

# ---------------- Hapke parameter sets ----------------
H = {}
H['pluto'] = dict(w=0.917, tb=28, b=0.60, c=-0.77, hS=0.035, BS0=0.21, hC=0.00014, BC0=0.18)
H['charon'] = dict(w=0.485, tb=23, b=0.059, c=1.950, hS=0.19, BS0=1.00, hC=0.0047, BC0=0.47)
H['triton'] = dict(w=0.9999, tb=27, b=0.63, c=-0.94, hS=0.495, BS0=0.47, hC=0.00055, BC0=0.17)
for kk in ('pluto', 'charon', 'triton'):
    H[kk]['K'] = hapke.K_from_hS(H[kk]['hS'])
H['vesta'] = dict(w=0.51, hS=0.07, BS0=1.7, xi=-0.24, tb=18)
H['eros'] = dict(w=0.43, hS=0.022, BS0=1.0, xi=-0.29, tb=28)
H['67p'] = dict(w=0.037, xi=-0.42, BS0=1.95, hS=0.023, tb=15)
H['phobos'] = dict(w=0.074, xi=-0.301, BS0=2.283, hS=0.05728, tb=24)
H['avgC'] = dict(w=0.037, hS=0.025, BS0=1.03, xi=-0.47, tb=20)


def dom(w, B0, h, b, c2, tb):
    """Domingue et al. 1997 2P-HG: c2 = weight of the back-scattering lobe -> Hapke-2012 c = 2 c2 - 1."""
    return dict(w=w, BS0=B0, hS=h, b=b, c=2 * c2 - 1, tb=tb)


H['rheaL'] = dom(0.986, 0.46, 0.0071, 0.575, 0.331, 15)
H['rheaT'] = dom(0.951, 0.44, 0.0074, 0.567, 0.323, 16)
H['enc'] = dict(w=0.998, xi=-0.399, BS0=0.21, hS=0.014, tb=14)

DM, P0 = {}, {}
for kk, par in H.items():
    DM[kk], P0[kk] = hapke_dm(par)
NUMQ = {kk: hapke_numeric_q(par) for kk, par in H.items()}
print('numeric-integration q,p:', {kk: (round(v[0], 3), round(v[1], 3)) for kk, v in NUMQ.items()})
print('Hapke base p:', {kk: round(float(v), 3) for kk, v in P0.items()})


def surge_tuned(base_list, weights, p_target, hC=0.003):
    """Flux-weighted mean of Hapke sets plus a narrow CBOE whose amplitude is solved so p = p_target."""
    def mean_p(bc):
        return sum(wt * float(hapke.analytic(0.0, dict(bp, BC0=bc, hC=hC) if bc > 0 else bp))
                   for bp, wt in zip(base_list, weights))
    p0 = mean_p(0.0)
    bc = 0.0
    if p_target > p0:
        lo, hi = 0.0, 6.0
        for _ in range(28):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if mean_p(mid) < p_target else (lo, mid)
        bc = (lo + hi) / 2
    tot = 0
    for bp, wt in zip(base_list, weights):
        pp = dict(bp, BC0=bc, hC=hC) if bc > 0 else bp
        dm_, p_ = hapke_dm(pp)
        tot = tot + wt * p_ * 10 ** (-0.4 * dm_)
    return -2.5 * np.log10(tot / tot[0]), p0, bc


PT = json.load(open(r'c:/space_web/unreal/Antrosphere/Data/photometry.json', encoding='utf-8'))['bodies']
pt = {kk: v['p'] for kk, v in PT.items()}

dm, p0, bc = surge_tuned([H['enc']], [1.0], pt['enceladus'])
put('enceladus', dm, 43,
    'Hapke fit of Verbiscer & Veverka 1994, Icarus 110, 155: w 0.998, HG g -0.399, B0 0.21, h 0.014, roughness 14 deg (whole-disk value; 6 deg disk-resolved); Voyager 13-43 deg + ground CCD; plus a narrow coherent-backscatter term (hC 0.003, assumed) whose amplitude is solved so p = 1.375 (Verbiscer et al. 2007, Science 315, 815)',
    0.81, 'Howett et al. 2010, Icarus 206, 573 (Cassini CIRS, bolometric, 0.81 +- 0.04)',
    f'Base Hapke p = {p0:.3f} (VV1994 quote p 0.99, q 0.92 for their older p). Added CBOE B_C0 = {bc:.2f} reproduces the amplitude of the HST near-zero surge; its width is assumed. >43 deg: Hapke extrapolation; Cassini large-phase data not used.')
dm, p0, bc = surge_tuned([H['rheaL'], H['rheaT']], [0.5, 0.5], pt['rhea'])
RH = dm
put('rhea', dm, 68,
    'Hapke 2P-HG fits of Domingue, Hartman & Verbiscer 1997, Icarus 128, 28, Table IV, 0.55 um, leading (w 0.986, B0 0.46, h 0.0071, b 0.575, c2 0.331, theta 15) and trailing (0.951, 0.44, 0.0074, 0.567, 0.323, 16) hemispheres averaged in flux; plus narrow CBOE (hC 0.003, assumed) solved so p = 0.949 (Verbiscer et al. 2007)',
    0.57, 'Howett et al. 2014 as quoted (0.59 +- 0.11 leading, 0.56 +- 0.13 trailing); the Howett et al. 2010 value was not retrieved',
    f'Base Hapke p (mean of L/T) = {p0:.3f} (Domingue et al. 1995 quote Ap 0.88 L / 0.73 T); added B_C0 = {bc:.2f}. Voyager clear-filter coverage 2-68 deg (Buratti & Veverka 1984); the largest phase in the Domingue data set was not verified.')
for kk, tmpl, lab in (('mimas', 'rhea', 'Rhea'), ('dione', 'rhea', 'Rhea'), ('tethys', 'enc', 'Enceladus')):
    base = [H['rheaL'], H['rheaT']] if tmpl == 'rhea' else [H['enc']]
    wts = [0.5, 0.5] if tmpl == 'rhea' else [1.0]
    dm, p0, bc = surge_tuned(base, wts, pt[kk])
    bond = {'mimas': None, 'dione': 0.63, 'tethys': None}[kk]
    bsrc = {'mimas': 'Howett et al. 2010 (value not retrieved)',
            'dione': 'Howett et al. 2010 as quoted by later work: 0.63 +- 0.15 (Howett et al. 2014 revise to 0.44 +- 0.13)',
            'tethys': 'Howett et al. 2010 (value not retrieved)'}[kk]
    put(kk, dm, None, f'CLASS DEFAULT: {lab} Hapke template (see {lab.lower()}) with its narrow CBOE re-solved so p = {pt[kk]} (Verbiscer et al. 2007)',
        bond, bsrc,
        f'No body-specific phase function retrieved (Buratti & Veverka 1984 measured Voyager phase coefficients 2-68 deg for Mimas, Tethys and Dione; not retrieved). Added B_C0 = {bc:.2f}.')

dark, bright = DM['avgC'], RH
fd, fb = 0.03 * 0.5, 0.47 * 0.5
iap = -2.5 * np.log10((fd * 10 ** (-0.4 * dark) + fb * 10 ** (-0.4 * bright)) / (fd + fb))
put('iapetus', iap, None,
    'CLASS DEFAULT: flux mixture of a dark C-type Hapke curve (Helfenstein & Veverka 1989 average C, via Li et al. 2015 Table 6; p ~0.03 over half the disc) and the Rhea curve (p ~0.47 over the other half)',
    None, 'Howett et al. 2010 / Blackburn et al. 2011 (values not retrieved)',
    'The real curve depends on which hemisphere faces the observer (Cassini Regio vs trailing side). The bright half dominates the flux, so the mixture is close to the Rhea shape.')

put('pluto', DM['pluto'], 115,
    'Hapke fit (Hapke 2012 form: SHOE + CBOE + roughness, porosity K from h_S after Helfenstein & Shepard 2011) of Verbiscer et al. 2022, PSJ 3, 95, Table 14: w 0.917, theta 28, b 0.60, c -0.77, hS 0.035, BS0 0.21, hC 0.00014, BC0 0.18 (HST 0.005-1.74 deg + New Horizons LORRI/MVIC, alpha > 115 deg excluded)',
    0.41, 'Verbiscer et al. 2022 Table 18: q_V 0.80 +- 0.10, A_B 0.41 +- 0.06 (Buratti et al. 2017 preliminary 0.72 +- 0.07 assumed Triton\'s q)',
    'New Horizons data above 115 deg were excluded by the authors (haze). >115 deg is Hapke extrapolation without the haze; real Pluto shows a bright haze ring at high phase.')
put('charon', DM['charon'], 170,
    'Hapke fit of Verbiscer et al. 2022 Table 14 (w 0.485, theta 23, b 0.059, c 1.95, hS 0.19, BS0 1.00, hC 0.0047, BC0 0.47; refit of Howett et al. 2021 New Horizons data); New Horizons coverage to 170 deg per Buratti et al. 2019, ApJL 874, L3',
    0.25, 'Verbiscer et al. 2022 Table 18: q_V 0.60 +- 0.06, A_B 0.25 +- 0.04 (Buratti et al. 2019: q 0.70 +- 0.04, A_B 0.29 +- 0.05)', '')
put('triton', DM['triton'], None,
    'Hapke fit of Verbiscer et al. 2022 Table 14 (w 0.9999, theta 27, b 0.63, c -0.94, hS 0.495, BS0 0.47, hC 0.00055, BC0 0.17; ground/HST near opposition + Voyager 2 disk-integrated data)',
    0.81, 'Verbiscer et al. 2022 Table 18: q_V 0.94 +- 0.04, A_B 0.81 +- 0.04',
    'Largest Voyager phase angle in the fitted data not verified. Forward-scattering surface (c < 0), so the curve is shallow.')

put('vesta', DM['vesta'], None,
    'Hapke fit of Li et al. 2013, Icarus 226, 1252 (Dawn FC), as tabulated in Li et al. 2015, Asteroids IV (arXiv 1502.06302) Table 6: w 0.51, h 0.07, B0 1.7, g -0.24, theta 18',
    0.20, 'Li et al. 2013 (Dawn), 0.20 +- 0.02 (recalled via albedo_check.md, not re-read)',
    'Phase range of the fitted data not re-verified (Dawn approach/orbit plus ground data near opposition). JPL SBDB H,G gives G = 0.32. Pair with p = 0.38 (Dawn; now the photometry.json value).')
put('eros', DM['eros'], None,
    'Hapke fit of Li et al. 2004 (NEAR MSI), via Li et al. 2015 Table 6: w 0.43, h 0.022, B0 1.0, g -0.29, theta 28',
    None, 'not retrieved', 'Phase range of the NEAR fit not re-verified. JPL SBDB H,G gives G = 0.46.')
put('67p', DM['67p'], 54,
    'Hapke fit to Rosetta OSIRIS disk-averaged photometry, Fornasier et al. 2015, A&A 583, A30 (arXiv 1505.06888) Table 3, 535 nm: w 0.037, g -0.42, B0 1.95, h 0.023, theta 15 (fixed); data 1.3-54 deg; H,G G = -0.13; linear slope 0.047 mag/deg (>7 deg)',
    0.0123, 'Fornasier et al. 2015 Table 3 (Hapke-derived, 535 nm)',
    '>54 deg: Hapke extrapolation; roughness was fixed, so the large-phase fall-off is uncertain.')
for kk in ('halley', 'halebopp', 'ponsbrooks', 'neowise', 'encke'):
    put(kk, DM['67p'], None, 'CLASS DEFAULT for comet nuclei: the 67P curve (Fornasier et al. 2015 Hapke, 535 nm)', None, 'none',
        {'encke': 'Encke nucleus is measured steeper (linear coefficient ~0.06 mag/deg, Fernandez et al. 2000, recalled) than 67P (0.047); the JFC mean is 0.053 +- 0.016 mag/deg (Snodgrass et al. 2011, quoted by Fornasier et al. 2015).',
         'halley': 'Halley nucleus was never observed over a phase range; template only.'}.get(kk, 'Nucleus phase curve not measured; template only. In practice the coma dominates the brightness.'))
put('phobos', DM['phobos'], 100,
    'Hapke fit to Mars Express HRSC/SRC disk-integrated photometry, Fornasier et al. 2024, A&A 686, A203 (arXiv 2403.12156) Table 1, green: w 0.074, g -0.301, B0 2.283, h 0.05728, theta 24; SRC 0.1-17 deg, HRSC mostly 10-100 deg; linear slope 0.0307 mag/deg',
    0.0157, 'Fornasier et al. 2024 Table 3 (green, disk-resolved Hapke); their Table 2 q ~0.31', '')
lo, hi = 0.3, 2.0
for _ in range(40):
    mid = (lo + hi) / 2
    lo, hi = (mid, hi) if q_of(mid * DM['phobos']) > 0.38 else (lo, mid)
sD = (lo + hi) / 2
put('deimos', sD * DM['phobos'], None, f'CLASS DEFAULT: Phobos curve (Fornasier et al. 2024) with dmag scaled by {sD:.2f} so that q = 0.38 (Thomas et al. 1996, quoted by Fornasier et al. 2024)',
    round(0.38 * 0.068, 4), 'q = 0.38 (Thomas et al. 1996, as quoted by Fornasier et al. 2024) times p 0.068 (a visual spherical albedo, not bolometric)',
    'Deimos is smoother (regolith-filled) than Phobos and less steep; only q was matched, the shape is that of Phobos.')

put('pallas', hg_iau(A, 0.11), 28,
    'IAU H,G (Bowell et al. 1989) with G = 0.11 (JPL SBDB, PDS3/MPC 17257); ground-based data', None, 'not found',
    'Earth-based phase angles reach only ~25-28 deg; beyond that the H,G basis functions are the extrapolation (they were built on asteroid data to ~120 deg). Pair with p ~0.15 (Marsset et al. 2020; now the photometry.json value).')
put('bennu', hg_iau(A, -0.031), 100,
    'IAU H,G with G = -0.031 (Hergenrother et al. 2019, Nat. Commun. 10, 1291, via JPL SBDB); ground-based linear slope 0.040 mag/deg over 15-100 deg (Hergenrother et al. 2013)',
    0.016, 'Takir et al. 2015 / Emery et al. 2014 as quoted in search results (~0.015-0.017 +- 0.005; not re-read)', '')
put('apophis', hg_iau(A, 0.24), None, 'IAU H,G with G = 0.24 (Pravec et al. 2014, Icarus 233, 48, via JPL SBDB)', None, 'not found',
    'Phase range of the Pravec fit not re-verified.')
cer = hg_iau(A, 0.12)
c7 = np.interp(7, A, cer)
cer = np.where(A <= 7, cer, c7 + 0.036 * (A - 7))
cer, k = lambert_power_ext(cer, 132)
put('ceres', cer, 132,
    'IAU H,G with G = 0.12 (JPL SBDB) below 7 deg; Dawn VIR linear slope beta = 0.036 +- 0.002 mag/deg over 7-132 deg (Ciarniello et al. 2017, A&A 598, A130)',
    None, 'not retrieved (Li et al. 2006 give one; not re-read)',
    f'Joined at 7 deg. Check: Ciarniello V(1,1,0) = 3.48 (linear intercept) vs H = 3.34 implies a 0.14 mag surge; H,G(0.12) gives {c7 - 0.036 * 7:.2f} mag. >132 deg Lambert-power continuation, k = {k:.2f}.')

GAL = {'io': ([0.621452, -9.898741e-3, 4.331736e-5, 1.745495e-8, -3.288270e-10], 125, None, 'Rathbun et al. 2004 (not retrieved)'),
       'europa': ([0.660793, -5.872271e-3, -4.206296e-5, 5.690905e-7, -1.486222e-9], 120, 0.68,
                  'Grundy et al. 2007 as compiled in arXiv 2205.12805 (0.68); a Galileo PPR re-analysis gives 0.64 +- 0.06'),
       'ganymede': ([0.428328, -6.268761e-3, 2.914738e-5, -5.598929e-8, 7.891153e-11], 120, 0.35, 'compilation in arXiv 2205.12805: 0.32-0.39'),
       'callisto': ([0.182535, -4.198701e-3, 4.260496e-5, -2.216542e-7, 4.628491e-10], 120, 0.13, 'compilation in arXiv 2205.12805: 0.13 (global)')}
for kk, (c, am, bond, bsrc) in GAL.items():
    f = sum(ci * A ** i for i, ci in enumerate(c))
    dm = -2.5 * np.log10(np.clip(f / c[0], 1e-9, None))
    dm, k = lambert_power_ext(dm, am)
    put(kk, dm, am,
        'Cassini ISS CL1-GRN disk-integrated polynomial, Mayorga, Charbonneau & Thorngren 2020 (arXiv 2009.05467) Table 5: f(a) = '
        + ' + '.join(f'{ci:.6e} a^{i}' for i, ci in enumerate(c)) + ' (a in deg); data mostly 0-25 deg, constraints at 60-140 deg',
        bond, bsrc,
        f'Normalised to f(0) = {c[0]:.3f} (~ table p). Used to {am} deg (the polynomial flattens or turns negative near 140); beyond, Lambert-power continuation, k = {k:.2f}. No resolved sub-degree surge (Europa\'s is very narrow: Hapke h = 0.0016, Domingue et al. 1997).')

URA = {'miranda': 0.2, 'ariel': 0.2, 'umbriel': 0.1, 'titania': 0.2, 'oberon': 0.2}
for kk, bond in URA.items():
    qt = bond / pt[kk]
    lo, hi = 0.3, 4.0
    for _ in range(40):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if q_of(mid * moon) > qt else (lo, mid)
    s = (lo + hi) / 2
    put(kk, s * moon, None,
        f"CLASS DEFAULT: this file's lunar curve with dmag scaled by {s:.2f} so that p*q equals the Voyager Bond albedo estimate of Veverka et al. 1987, JGR 92, 14895 (~0.2; ~0.1 for Umbriel)",
        bond, 'Veverka et al. 1987 (abstract: q 0.5-0.65, Bond ~0.1 Umbriel, ~0.2 the others; relative to Voyager-era p)',
        f'Veverka et al. found lunar-like roughness for Titania, Umbriel and Oberon (Ariel rougher). The table p (Karkoschka 2001) is ~30% above Voyager p because it includes the near-zero surge, so q relative to the table p is below Veverka\'s 0.5-0.65; target q = {qt:.2f}. Near-opposition shape (Karkoschka 2001, HST) not retrieved.')

tx = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 165, 168, 170, 172, 174, 176, 178, 180]
ty = [0.227, 0.222, 0.214, 0.199, 0.181, 0.165, 0.147, 0.131, 0.116, 0.101, 0.087, 0.076, 0.067, 0.064, 0.068, 0.076,
      0.109, 0.134, 0.175, 0.21, 0.27, 0.36, 0.6, 1.3, 3.41]
tit = -2.5 * np.log10(np.exp(np.interp(A, tx, np.log(ty))) / 0.227)
put('titan', tit, 166,
    'Cassini ISS CL1_GRN (569 nm) whole-disk phase curve and its Monte Carlo RT model, Garcia Munoz, Lavvas & West 2017, Nat. Astron. 1, 0114 (arXiv 1704.07460) Fig. 1; model curve digitised by eye (about +-0.005 in Ag*Phi), normalised to Ag*Phi(0) = 0.227; model limit Ag*Phi(180) -> 3.41 (their figure); 176-178 deg values interpolated (log) by me',
    0.265, 'Li et al. 2011 (bolometric, 0.265 +- 0.03, as cited in albedo_check.md); Garcia Munoz et al. 2017 give q = 1.97 at 569 nm',
    'Data 0-166 deg; above that the authors\' model. Twilight is brighter than full phase (forward-scattering haze): dmag < 0 above ~170 deg. A per-pixel surface factor cannot make the limb ring, so clamp f and draw the haze ring separately. The Bond albedo is bolometric (CH4 bands absorb in the near-IR), so p*q at 569 nm is far above it.')

order = ("mercury venus earth moon mars jupiter saturn uranus neptune pluto ceres vesta pallas eros bennu apophis halley "
         "encke halebopp ponsbrooks 67p neowise phobos deimos io europa ganymede callisto mimas enceladus tethys dione rhea "
         "titan iapetus miranda ariel umbriel titania oberon triton charon").split()
assert set(order) == set(B), set(order) ^ set(B)
pcorr = {'earth': 0.242, 'vesta': 0.38, 'pallas': 0.15, 'moon': 0.15}
out, rows = {}, []
for kk in order:
    b = B[kk]
    dm = b['dm']
    q = q_of(dm)
    vals = [round(float(np.interp(xx, A, dm)), 3) for xx in GRID]
    if kk not in ('venus', 'titan'):
        vals[-1] = DARK
    p = pcorr.get(kk, pt[kk])
    out[kk] = dict(dmag=vals, measured_max_deg=b['measured_max_deg'], source=b['source'], bond_albedo=b['bond_albedo'],
                   bond_source=b['bond_source'], q=round(float(q), 3), notes=b['notes'])
    rows.append((kk, float(q), p, pt[kk], p * q, b['bond_albedo']))
json.dump(dict(grid=GRID, bodies=out), open('bodies.json', 'w'), indent=1)
json.dump(dict(rows=rows, analytic_p={kk: P0[kk] for kk in P0}, numeric=NUMQ, analytic_q={kk: float(q_of(DM[kk])) for kk in DM}), open('summary.json', 'w'), indent=1)
for r in rows:
    ratio = '' if r[5] is None else f'{r[4] / r[5]:.2f}'
    print(f'{r[0]:<11s} q={r[1]:.3f} p={r[2]:.3f} pq={r[4]:.3f} bond={r[5]} ratio={ratio}  ' +
          ' '.join(f'{v:.2f}' for v in out[r[0]]['dmag'][::3]))
```

### `emit.py`
```python
"""Write c:/space_web/unreal/tests/phase_curves.json and the summary table rows for phase_curves.md."""
import json

D = json.load(open('bodies.json', encoding='utf-8'))
S = json.load(open('summary.json', encoding='utf-8'))
rows = {r[0]: r for r in S['rows']}
NQ = S['numeric']
HK = {'pluto': 'pluto', 'charon': 'charon', 'triton': 'triton', 'vesta': 'vesta', 'eros': 'eros', '67p': '67p', 'phobos': 'phobos',
      'enceladus': 'enc', 'rhea': 'rheaL'}
for k, h in HK.items():
    b = D['bodies'][k]
    extra = (f' Evaluated with the analytic disk-integrated Hapke 1981/1984 formula (roughness factor K(theta,alpha) = exp(-0.32 t sqrt(tan t tan(a/2)) - 0.52 t tan t tan(a/2))), '
             f'the form used by the original fits; direct numerical disc integration of the same parameters with the facet-level Hapke 1984 shadowing gives q = {NQ[h][0]:.3f}'
             + (' (leading hemisphere)' if k == 'rhea' else '') + ' instead, i.e. darker above ~90 deg.')
    b['notes'] = (b['notes'] + extra).strip()
D['bodies']['pluto']['source'] = D['bodies']['pluto']['source'].replace('Hapke fit (Hapke 2012 form: SHOE + CBOE + roughness, porosity K from h_S after Helfenstein & Shepard 2011)', 'Hapke fit (SHOE + CBOE + roughness; porosity K from h_S after Helfenstein & Shepard 2011, applied here as an overall factor)')
for b in D['bodies'].values():
    b['dmag'] = [0.0 if abs(v) < 5e-4 else v for v in b['dmag']]

DOC = ("Observed disk-integrated V-band (or nearest band) phase curves for the Antrosphere bodies. "
       "dmag[i] = m(alpha_deg[i]) - m(0) in magnitudes; Phi_obs(alpha) = 10^(-0.4*dmag), so Phi_obs(0) = 1 and p stays the zero-phase "
       "geometric albedo. Interpolate in dmag (not in Phi). 30 at 180 deg means dark. Negative dmag is real where it occurs "
       "(Venus glory near 1-3 deg, Titan forward-scattering haze above ~170 deg). measured_max_deg = largest phase angle covered by "
       "real data behind the curve (null = class default or range not verified); beyond it the curve is extrapolated as described "
       "in notes ('Lambert-power continuation' = Phi(am)*(Phi_Lambert(alpha)/Phi_Lambert(am))^k with k matching the measured slope "
       "at am). q = 2*integral Phi sin(alpha) dalpha computed from the fine-sampled curve. bond_albedo is the literature value "
       "(often bolometric, so not directly comparable with V-band p*q). One curve needs a different p from photometry.json to be "
       "self-consistent: moon p = 0.15 (ROLO zero-phase value including the opposition surge; the table's 0.12 is a surge-free intercept). "
       "Earth (0.242), Vesta (0.38), Pallas (0.15), Charon (0.38) and 67P (0.062) assume the corrected table values now in photometry.json. "
       "Built 2026-11-19; method, formulas and code in tests/phase_curves.md. Renderer note: f = Phi_obs/Phi_law diverges where the "
       "law's lit area vanishes (alpha -> 180); clamp it.")
out = {'_doc': DOC, 'alpha_deg': D['grid'], 'bodies': D['bodies']}
with open(r'c:/space_web/unreal/tests/phase_curves.json', 'w', encoding='utf-8') as f:
    f.write('{\n "_doc": ' + json.dumps(DOC, ensure_ascii=False) + ',\n')
    f.write(' "alpha_deg": ' + json.dumps(D['grid']) + ',\n "bodies": {\n')
    ks = list(D['bodies'])
    for i, k in enumerate(ks):
        b = D['bodies'][k]
        f.write(f'  {json.dumps(k)}: {{\n')
        f.write(f'   "dmag": {json.dumps(b["dmag"])},\n')
        f.write(f'   "measured_max_deg": {json.dumps(b["measured_max_deg"])},\n')
        f.write(f'   "source": {json.dumps(b["source"], ensure_ascii=False)},\n')
        f.write(f'   "bond_albedo": {json.dumps(b["bond_albedo"])},\n')
        f.write(f'   "bond_source": {json.dumps(b["bond_source"], ensure_ascii=False)},\n')
        f.write(f'   "q": {json.dumps(b["q"])},\n')
        f.write(f'   "notes": {json.dumps(b["notes"], ensure_ascii=False)}\n')
        f.write('  }' + (',' if i < len(ks) - 1 else '') + '\n')
    f.write(' }\n}\n')
chk = json.load(open(r'c:/space_web/unreal/tests/phase_curves.json', encoding='utf-8'))
assert len(chk['bodies']) == 42 and all(len(v['dmag']) == len(chk['alpha_deg']) for v in chk['bodies'].values())

LAB = {  # body: (short source, measured range, comment)
 'mercury': ('Mallama & Hilton 2018 Eq. 2', '2-170', 'matches NSSDC 0.068; 0.088 is the other quoted value'),
 'venus': ('M&H 2018 Eqs. 3-4', '2-179', 'V-band spherical albedo vs bolometric Bond (UV absorber, NIR CO2)'),
 'earth': ('Robinson 2026 HG fit (g = -0.33)', '6-145', 'with p 0.242; Robinson physical model q 1.22 vs 1.34 for the HG fit'),
 'moon': ('ROLO (Kieffer & Stone 2005) + Allen >90', '1.5-90', 'with p 0.15 (ROLO incl. surge); V-band vs bolometric (Moon is red)'),
 'mars': ('M&H 2018 Eqs. 6-7', '0-50', '50-120 is an approximation; bolometric Bond > V (red planet)'),
 'jupiter': ('M&H 2018 Eqs. 8-9 (Cassini)', '0-130', 'bolometric Bond; CH4 absorbs in red/NIR'),
 'saturn': ('M&H 2018 Eqs. 11-12 (globe)', '0-6.5 (+ Pioneer model to 150)', 'bolometric Bond; CH4'),
 'uranus': ('M&H 2018 Eq. 15 (Voyager)', '15.8-154', 'Pearl Bond is 0.3-1.8 um, CH4-dark beyond 0.6 um'),
 'neptune': ('M&H 2018 Eq. 17 (Voyager)', '13.9-133', 'as Uranus'),
 'pluto': ('Verbiscer et al. 2022 Hapke', '0.005-115', 'their q 0.80'),
 'ceres': ('H,G G=0.12 + Dawn VIR 0.036 mag/deg', '0-132', 'no verified Bond'),
 'vesta': ('Li et al. 2013 Hapke (Dawn)', 'not verified', 'with p 0.38'),
 'pallas': ('H,G G=0.11 (SBDB)', '~0-28', 'with p 0.15; no Bond'),
 'eros': ('Li et al. 2004 Hapke (NEAR)', 'not verified', 'no Bond'),
 'bennu': ('H,G G=-0.031 (Hergenrother 2019)', '15-100 (ground)', 'within the +-0.005 error'),
 'apophis': ('H,G G=0.24 (Pravec 2014)', 'not verified', 'no Bond'),
 'halley': ('CLASS: 67P curve', '-', ''), 'encke': ('CLASS: 67P curve', '-', 'Encke measured steeper (~0.06 mag/deg)'),
 'halebopp': ('CLASS: 67P curve', '-', ''), 'ponsbrooks': ('CLASS: 67P curve', '-', ''), 'neowise': ('CLASS: 67P curve', '-', ''),
 '67p': ('Fornasier et al. 2015 Hapke 535 nm', '1.3-54', 'Fornasier Bond is from the same Hapke model'),
 'phobos': ('Fornasier et al. 2024 Hapke (green)', '0.1-100', 'their Bond uses disk-resolved q 0.22-0.25 vs disk-integrated 0.31'),
 'deimos': ('CLASS: Phobos shape scaled to q 0.38', '-', 'matched by construction (Thomas et al. 1996 q)'),
 'io': ('Mayorga et al. 2020 Cassini GRN poly', '0-125 (data to ~140)', 'no verified Bond'),
 'europa': ('Mayorga et al. 2020 Cassini GRN poly', '0-120', 'good'),
 'ganymede': ('Mayorga et al. 2020 Cassini GRN poly', '0-120', 'good'),
 'callisto': ('Mayorga et al. 2020 Cassini GRN poly', '0-120', 'good'),
 'mimas': ('CLASS: Rhea Hapke + CBOE to p', '-', 'no Bond retrieved'),
 'enceladus': ('Verbiscer & Veverka 1994 Hapke + CBOE', '13-43 (+ HST near 0)', 'V vs bolometric; large phase extrapolated'),
 'tethys': ('CLASS: Enceladus Hapke + CBOE to p', '-', 'no Bond retrieved'),
 'dione': ('CLASS: Rhea Hapke + CBOE to p', '-', 'Howett 2014 revised Bond 0.44 would give 1.38'),
 'rhea': ('Domingue et al. 1997 Hapke + CBOE', '2-68+ (Voyager)', 'good'),
 'titan': ('Garcia Munoz et al. 2017 (Cassini GRN)', '0-166', 'their q 1.97; Bond bolometric (CH4)'),
 'iapetus': ('CLASS: dark C + Rhea mixture', '-', 'no Bond retrieved'),
 'miranda': ('CLASS: lunar shape scaled to Bond', '-', 'matched by construction (Veverka 1987 ~0.2)'),
 'ariel': ('CLASS: lunar shape scaled to Bond', '-', 'matched by construction; q 0.38 is steep'),
 'umbriel': ('CLASS: lunar shape scaled to Bond', '-', 'matched by construction'),
 'titania': ('CLASS: lunar shape scaled to Bond', '-', 'matched by construction'),
 'oberon': ('CLASS: lunar shape scaled to Bond', '-', 'matched by construction'),
 'triton': ('Verbiscer et al. 2022 Hapke', 'not verified (Voyager)', 'their q 0.94'),
 'charon': ('Verbiscer et al. 2022 Hapke', '0-170 (NH)', 'their q 0.60; Buratti 2019 q 0.70, Bond 0.29'),
}
lines = ['| body | source | measured range (deg) | q | p used | p·q | literature Bond | p·q / Bond | comment |',
         '|---|---|---|---|---|---|---|---|---|']
for k in chk['bodies']:
    r = rows[k]
    q, p, pq, bond = r[1], r[2], r[4], r[5]
    lab = LAB[k]
    pnote = f'{p:.3f}' + ('' if abs(p - r[3]) < 1e-9 else f' (table {r[3]})')
    lines.append(f'| {k} | {lab[0]} | {lab[1]} | {q:.3f} | {pnote} | {pq:.3f} | {"—" if bond is None else bond} | '
                 f'{"—" if bond is None else f"{pq / bond:.2f}"} | {lab[2]} |')
open('table.md', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('\n'.join(lines))
print(S['numeric'])
print({k: round(v, 3) for k, v in S['analytic_q'].items()})
```

Command: `python build.py && python emit.py` (in the scratch folder holding the three files; about 10 s).
