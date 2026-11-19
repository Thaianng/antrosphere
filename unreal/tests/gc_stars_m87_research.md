# Galactic-centre bright stars, M87 and Kerr checks: research note

Data: `tests/gc_stars_m87.json`. Every number there is stored as `{value, unit, uncertainty, source, trust}`. Trust levels: **src** (copied from a paper or table), **calc** (computed here from src values), **unverified** (from memory or an assumption).

Build: in `source/bh_dl2/`, run `build_gc.py`, then `build_m87.py`, then `build_kerr.py`, then `build_gc_m87.py`, each with `python -I`.

Inputs are arXiv PDFs and VizieR TSVs in `source/bh_dl2/b1`–`b6`.

Conventions are the same as `blackhole_model.json`:

- Sky basis: (east, north, away from Earth), which is right-handed.
- Galactocentric axes: x = Sun→GC, y = l 90°, z = NGP.
- R0 = 8275 pc, so 1″ = 0.040119 pc and DM = 14.589.
- M(Sgr A*) = 4.297e6 Msun.
- A V = 0 star gives 2.54e-6 lux.
- Luminance L = 10.8e4 · 10^(−0.4 μ_V) cd/m².

---

## 1. Bright stars of the nuclear star cluster

### Catalogue

The catalogue holds 1067 de-duplicated stars within 25.5″ of Sgr A*. The JSON keeps the 300 brightest in intrinsic V, down to M_V = −0.73. Those 300 carry 99 % of the catalogued V light.

| Group | Source of positions, K and kinematics | Source of Teff and M_V |
|---|---|---|
| 207 young O/WR/B stars | von Fellenberg+2022 T4 (36 orbits) and T5 (159 stars), Paumard+2006, Yelda+2014, Feldmeier-Krause+2015 (FK15), Do+2013 | see methods below |
| 6 AGB stars / supergiants | Blum+2003 T2 positions, tied to the Sgr A* frame with Yelda T8 (rms 0.19″) | Blum T6 |
| IRS 7 | Yelda T8 | Paumard+2014 |
| 86 untyped bright giants | Yelda+2014 Table 8 | assumed |

How M_V was derived:

- **Martins+2007 stars (18, all WR or Ofpe/WN9):**
  - M_bol comes from their log L, rescaled from 7.62 to 8.275 kpc (+0.072 dex).
  - BC_V(Teff) comes from the Mamajek table.
  - Error ±0.6 mag.
- **Other WR/Ofpe stars:**
  - M_V = M_K + (V−K)₀, using the class mean implied by the Martins stars: Ofpe −1.37, WN8 −0.68, WC9 −0.87.
  - Error ±0.8 mag.
- **Typed OB stars:**
  - M_K plus the Mamajek (V−Ks)₀ for the subtype.
  - Error ±0.5 mag.
- **Cool stars (Blum):**
  - A_K is rescaled by ×0.77 from the Mathis law to a modern NIR law.
  - DM is 14.589.
  - BC_V comes from Levesque+2005 Table 6 (MARCS).
  - Below 3200 K the BC_V is extrapolated, and long-period variables swing by several magnitudes in V.
- **Untyped young stars:**
  - The type is inferred from M_K, with Teff 28 kK when M_K < −4. This is **unverified**, ±0.7 mag.
- **Untyped giants:**
  - Teff(M_K) is an assumed red-giant/AGB relation. This is **unverified**, ±0.8 mag.
- **Bow-shock sources (IRS 1W, IRS 10W):**
  - K is dominated by dust, so M_V is set to −5.5 ± 1.5 (**unverified**).

Local extinction: A_Ks comes from the FK15 map value for each star, median 2.64 (σ 0.15). IRS 7 uses 3.18 (GRAVITY 2021).

Colour is a Planck spectrum at Teff, passed through the tabulated CIE 1931 functions and converted to linear sRGB with Y = 1.

### Brightest in V

| # | Star | Type | K | Teff (K) | M_V | z (pc, + = behind) |
|---|---|---|---|---|---|---|
| 1 | IRS 16NE (E39) | Ofpe/WN9 | 9.2 | 19 000 | −9.4 ± 0.8 | statistical |
| 2 | IRS 16SW (E23, S97) | Ofpe/WN9 | 9.9 | 19 000 | −8.7 ± 0.8 | −0.041 (orbit) |
| 3 | IRS 16NW (E19) | Ofpe/WN9 | 11.0 | 17 500 | −8.6 ± 0.6 | statistical |
| 4 | IRS 16C (E20, S96) | Ofpe/WN9 | 9.7 | 19 500 | −8.3 ± 0.6 | +0.052 (orbit) |
| 5 | IRS 33E (E41) | Ofpe/WN9 | 11.0 | 18 000 | −8.1 ± 0.6 | −0.143 (disk model) |
| 6 | IRS 13E2 (E51) | WN8 | 10.8 | 29 000 | −7.9 ± 0.6 | statistical |
| 8 | IRS 34W (E56, R85) | Ofpe/WN9 | 11.4 | 19 500 | −7.3 ± 0.6 | 0.000 (orbit) |
| 19 | IRS 7 | M1 I | 7.4 | 3600 | −6.7 ± 0.5 (variable) | statistical |

Where z is known:

| How z is known | Stars |
|---|---|
| From the full orbit | 26 |
| From Paumard's Beloborodov clockwise-disk solution | 14 |
| Assumed on the clockwise-disk plane (i = 130°, Ω = 96°, Yelda) | 13 |
| Statistical draw (see placement) | 247 |

### Sign checks

- **Orbits:** positions predicted by the von Fellenberg orbits match Yelda's measured positions to 0.009″ (median). Radial-velocity signs agree for 10/10 stars.
- **Orbit normal:** L = r × v for S2 matches the analytic normal (cos Ω sin i, −sin Ω sin i, −cos i).
- **Paumard's Z axis:** L = r × v for his disk stars lies along the clockwise-disk normal, with median cos = 0.98. So his Z means "away from Earth".
- **Disk normals:** Yelda's clockwise-disk normal is (−0.08, −0.76, +0.64). Paumard's is (−0.14, −0.86, +0.50). They agree within 4°.

### Light budget

The smooth model is the Nuker NSC with M/L_V = 2 (as in `blackhole_model.json`). All values are in Lsun, V band.

| Region | Young catalogued | Old catalogued | Smooth model, cylinder | Smooth model, sphere |
|---|---|---|---|---|
| R < 0.25 pc | 2.6e6 (100 stars) | 1.7e4 | 1.14e5 | 3.3e4 |
| R < 0.5 pc | 3.8e6 (185 stars) | 5.7e4 | 3.6e5 | 1.2e5 |
| R < 1 pc | 4.0e6 (211 stars) | 9.1e4 | 1.07e6 | 4.5e5 |

What this means:

- **Young stars dominate the visible light** in the central half parsec, by about 10× over the whole old population.
- **The young stars are extra light.** They are not part of the old population's M/L_V = 2.
- **Their summed L_bol is 3.9e7 Lsun** inside 0.5 pc. Literature estimates are about 2e7 (unverified). So the M_V values derived from M_K for untyped stars may be about 0.3 dex too bright.

Inside R < 8″ (0.32 pc), the old light in the smooth model is 1.74e5. It splits as:

| Component | L_V (Lsun) | Share |
|---|---|---|
| Presumed giants with K < 17 | 3.0e4 | ≈ 17 % |
| Statistical extension with the KLF for K = 16–21 | 1.8e4 | |
| Unresolved: main sequence and subgiants, plus normalisation error | 1.26e5 | ≈ 72 % |

### Statistical completion (labelled STATISTICAL in the JSON)

- **K luminosity function (KLF):**
  - N(K) ∝ 10^(0.26 K), from Gallego-Cano+2018 for 11 < Ks < 14.5. Our own fit over 10–14 gives 0.33.
  - It is normalised to the observed count of 97 stars with K = 14–15 inside 8″.
  - Observed counts collapse above K = 16; the predicted count for 16–17 is 321.
- **Giant surface density:**
  - Σ ∝ R^−0.24 for 0.04–0.5 pc, R^−0.62 for 0.2–1 pc, and R^−0.73 for 0.5–1.5 pc. About 100 giants are missing inside 0.3 pc.
  - Young stars follow R^−0.93.
- **Placement for unknown z:**
  - Draw z from p(z | R) ∝ ρ(√(R² + z²)).
  - Old stars use ρ = the Nuker profile. Young stars use ρ ∝ r^−1.93, steepened beyond 0.5 pc (that cut is an assumption).
  - Each star carries one seeded draw. The JSON tabulates |z| quantiles (0.1–0.9) at R = 0.02–1 pc.
  - Example at R = 0.1 pc: the median |z| is 0.36 pc for giants and 0.09 pc for young stars.

---

## 2. M87

### (a) Position and distance

| Quantity | Value | Trust |
|---|---|---|
| RA, Dec | 12:30:49.42, +12:23:28.0 (Ferrarese+2006) | src |
| l, b | 283.78°, 74.49° | calc (matrix verified on Sgr A*) |
| Distance | 16.8 ± 0.8 Mpc, so 1″ = 81.45 pc and DM = 31.13 | src |

### (b) Light profile

**Source profile:**

- KFCB 2009 Table 3, V band, 98 points from 0.017″ to 2444″ along the major axis.
- Corrected for A_V = 0.072 and circularised as r√(1−ε).

**Extrapolation:**

- Inward of 0.017″ (1.4 pc): I ∝ R^−0.27, from Lauer+2007 (γ). That gives j ∝ r^−1.3.
- Outward of the last point: I ∝ R^−1.69.

**Deprojection:** spherical Abel. Reprojecting the result recovers the input to within 0.5 % from 1 pc to 50 kpc.

**Effective radius and total light:**

- R_e = 704″ along the major axis, which is 536″ or 43.7 kpc circularised (KFCB Sérsic fit, n = 11.8, cD halo). 5 R_e = 218 kpc.
- Total light inside 5 R_e: V_T = 8.13, against 8.30 from KFCB.

**Sky seen from inside:**

Formula: Σ = ∫ j_V ds along the ray, out to 5 R_e. Then μ_V = 26.382 − 2.5 log Σ and L = 10.8e4 · 10^(−0.4 μ) cd/m².

Assumptions:

- Flat space and no extinction.
- A ray that hits the hole stops at 2 r_g (M = 5.38e9).

| r (pc) | μ_V toward centre | μ_V away | μ_V mean | L toward centre (cd/m²) | L away | L mean | j_V (Lsun/pc³) |
|---|---|---|---|---|---|---|---|
| 0.01 | 15.48 | 15.70 | 15.44 | 0.069 | 0.057 | 0.072 | 5.0e5 |
| 0.1 | 15.13 | 16.37 | 16.11 | 0.095 | 0.030 | 0.039 | 2.7e4 |
| 1 | 14.99 | 16.99 | 16.77 | 0.109 | 0.017 | 0.021 | 1.05e3 |
| 10 | 14.94 | 17.39 | 17.18 | 0.114 | 0.012 | 0.015 | 76 |
| 100 | 14.89 | 18.09 | 17.75 | 0.120 | 0.0063 | 0.0086 | 6.3 |

- At r = 0.01 pc, toward-centre is fainter than at 0.1 pc because the hole blocks the far half of the cusp.
- The 2D luminance table is `m87.sky_from_inside.luminance_table`: r from 1e-3 to 1e4 pc (21 values) × cos ψ from −1 to 1 (33 values).
- Rows with r < 10 r_g are not physical in flat space.
- j_V(r) is tabulated in `profile.j_V_table`.

**Mass-to-light and colour:**

- M/L_V = 3.48 outside and 8.7 at the centre (Liepold+2026). Gebhardt+2011 gives 9.1.
- Colour: (g−z)₀ = 1.51, from g−z 1.56 minus E = 0.05 (extinction coefficients unverified). That matches a 4390 K blackbody, linear sRGB [1.32, 0.94, 0.63]. The 4300 K value used for the GC cluster is essentially the same colour.

### (c) Nucleus, knots and inner flow

| Object | Flux | V | Position | Trust |
|---|---|---|---|---|
| Nucleus, quiescent | F606W 0.424 mJy (Prieto+2016) | 17.40 (M_V −13.7) | (0, 0) | calc |
| Nucleus, active 2005 | 1.02 mJy | 16.45 | | calc |
| HST-1, 1998 | 19.8 µJy (Perlman+2001) | 20.7 | 0.86″ at PA 290° | calc |
| HST-1, March 2005 peak | 1.40 mJy (Perlman+2011) | 16.1 | 0.86″ at PA 290° | calc |
| Knot A | 1.086 mJy, α −0.84 | **16.4** | 12.3–12.6″ (Meyer+2013) | calc |

- The earlier note gave knot A as "V 17–18". That was wrong.
- The nucleus's optical slope is α = −0.80 (F475W to F814W).
- The 230 GHz to V spectral index is −0.93 (taking 0.55 Jy) or −1.00 (taking 0.98 Jy for the VLBI core).

**Inner-flow upper bound** (method of section A4): put all of the 0.40 mJy V flux inside a radius R_em.

| Mass | R_em = 5 r_g | R_em = 10 r_g |
|---|---|---|
| 5.38e9 | 1.6e7 cd/m² | 3.9e6 cd/m² |
| 6.5e9 | 1.1e7 cd/m² | 2.7e6 cd/m² |

Caveats are as in A4, and stronger here:

- At 0.1″ (8 pc, 3e4 r_g), HST cannot separate the horizon-scale flow from the jet base.
- The horizon-scale synchrotron spectrum may cut off below the optical.
- So the true glow could be 10–1000× fainter.

**Jet opening angle** (**unverified**, from memory): about 60° apparent near the base, 10–20° in the parabolic zone, a few degrees for the kpc knots.

**Mass:** I recommend **5.38e9** (Liepold+2026) for all physical scales.

- It is a dynamical measurement, independent of any emission model, and precise to 5 %.
- Liepold 2023 and the Chang+2025 re-analysis of the EHT data (θ_g 2.93–3.44 µas) both agree with it.
- The EHT value of 6.5e9 assumes a GRMHD-calibrated α = d/θ_g of 10.7–11.5.
- With 5.38e9, θ_g = 3.16 µas and the 42 µas ring is 13.3 M across. That is larger than the critical curve (9.8 M = 30.9 µas).
- So in the renderer, place the 230 GHz emission so that the lensed ring comes out at 42 µas (emission peaking around r ≈ 5–6 r_g). Do not rescale the hole.
- Keep 6.5e9 as a switch.

### (d) Orientation

All vectors are in (east, north, away):

- **Approaching jet:** j = (sin i sin PA, sin i cos PA, −cos i) = **(−0.278, +0.090, −0.956)**, with i = 17° and PA 288°.
- **Disk angular momentum and spin:** L = −j = **(+0.278, −0.090, +0.956)**. It points away from Earth; its sky projection is at PA 108°.
- **Galactic frame:** the matrix at M87 is in the JSON, as are j and L in galactic axes.

Sign checks:

- **Rule:** with PA increasing (counter-clockwise on the sky), L points toward Earth. M87 rotates clockwise, so L points away. ✓
- **South point:** the point at PA 180° moves with velocity (+0.96 east, 0 north, −0.28 away). Moving east means PA is decreasing, which is clockwise, and the point is approaching. ✓
- **Approaching side:** the most negative v_away on the ring is at **PA 198°**. The EHT bright side is at 150–200° (209° in 2018). ✓

---

## 3. Kerr checks (G = c = M = 1)

### (a) Critical curve (Bardeen)

Formulas:

- λ = −(r³ − 3r² + a²r + a²) / (a(r − 1))
- η = r³(4a² − r(r − 3)²) / (a²(r − 1)²)
- α = −λ / sin θo
- β = ±√(η + a² cos²θo − λ² cot²θo)

Screen axes:

- **α:** the observer's right.
- **β:** up, along the projected spin.
- **Approaching side:** prograde orbits land at α < 0, so the flattened edge and the approaching side are on the left.
- **M87:** β points to PA 108°, the flattened side is at PA 198°, and +α points to PA 18°.

| Case | Visible r_p | α_min | α_max | Vertical extent | Mean diameter |
|---|---|---|---|---|---|
| a = 0.94, θo = 17° | 2.082–2.937 | −4.226 | 5.506 | 9.834 | **9.784** |
| a = 0.5, θo = 25° | 2.636–3.150 | −4.684 | 5.554 | 10.269 | **10.254** |

- The 12 points per curve (r_p, λ, η, α, ±β) are in the JSON.
- Check: as a → 0 the curve tends to 2√27 = 10.392.
- GLM 2020's n = 2 ring is 9.75 M for (a = 0.94, 17°), consistent with 9.78.

### (b) Redshift (GLM 2020, Appendix B)

**Keplerian orbits** (r ≥ r_isco):

g = √(r³ − 3r² + 2a r^(3/2)) / (r^(3/2) + a − λ)

**Plunge, after Cunningham** (r < r_isco):

g = 1 / (uᵗ − λ u^φ − s_r √R u^r / Δ)

where:

- u^r = −√(2/(3 r_ms)) (r_ms/r − 1)^(3/2)
- u^φ = γ_ms (λ_ms + aH) / r²
- uᵗ = γ_ms (1 + 2(1 + H)/r)
- H = (2r − aλ_ms) / Δ
- γ_ms = E_isco

**Checks:** uᵗ is continuous at the ISCO, and u·u = −1 to 1e-8 everywhere in the plunge.

| a | r₊ | r_isco | E_isco | L_isco | g(λ = 0) at ISCO |
|---|---|---|---|---|---|
| 0.94 | 1.3412 | 2.0236 | 0.81887 | 1.9381 | 0.311 |
| 0.5 | 1.8660 | 4.2330 | 0.91788 | 2.9029 | 0.603 |
| 0 | 2 | 6 | 0.94281 | 3.4641 | 0.707 |

**M87\* ring diameters** for a = 0.94 at 17°:

| Mass | θ_g | Critical curve | 2√27 |
|---|---|---|---|
| 5.38e9 | 3.161 µas | 30.9 µas | 32.9 µas |
| 6.16e9 | 3.619 µas | 35.4 µas | 37.6 µas |
| 6.5e9 | 3.819 µas | 37.4 µas | 39.7 µas |

The observed 42 µas ring is 13.3, 11.6 and 11.0 M across for these three masses.

### (c) Equatorial deflection, a = 0.9 (degrees; deflection = |Δφ| − π)

| b | Prograde | Retrograde | Schwarzschild |
|---|---|---|---|
| 6 | 58.7975 | captured (b_c = 6.832) | 98.5137 |
| 8 | 38.7326 | 71.8084 | 49.2016 |
| 10 | 28.9133 | 41.2818 | 33.8272 |
| 20 | 12.7734 | 14.3886 | 13.5296 |

The two methods agree to better than 1e-6°:

1. The Iyer & Hansen 2009 closed form: a cubic in u, partial fractions over u±, and incomplete elliptic integrals of the third kind (Carlson R_F and R_J, written here).
2. Gauss quadrature of the Carter-equation integrand dφ/dr.

The a = 0 runs reproduce the Schwarzschild values of `blackhole_model.json` to 1e-6°. Critical b at a = 0.9: 2.844 prograde, 6.832 retrograde.

---

## What to trust

1. **Solid (src, or calc from src):**
   - Martins-star M_V (±0.6).
   - IRS 7 (M_V −6.7, variable).
   - Positions and orbits of the young stars (orbit and sky checks pass).
   - Local A_K.
   - The M87 profile, its deprojection and the sky table (±15 %).
   - Nucleus, HST-1 and knot A magnitudes (±0.15).
   - The M87 orientation vectors.
   - All Kerr numbers (exact; two methods agree).
2. **Medium:**
   - WR/Ofpe stars Martins did not model, using the class (V−K)₀ (±0.8).
   - M_V of cool stars below 3200 K (extrapolated BC_V, Mira variability).
   - Blum positions (0.2″ frame tie).
   - The z of stars assumed on the clockwise disk (only about 20 % of young stars are truly members, and the disk is warped).
   - The M87 R_e choice: it changes only the outward sky at large r.
3. **Weak or unverified:**
   - M_V for untyped young stars and untyped giants (≈ 75 % of the 300 entries). Summed young L_bol is about 2× literature.
   - The dust-dominated IRS 1W and IRS 10W.
   - The giant Teff(M_K) relation.
   - The A_K law ratio (0.77).
   - The jet opening angle.
   - The g−z extinction coefficients.
4. **Statistical, not measured:**
   - Every `z_away_statistical`, the KLF completion and the unresolved remainder.
5. **Upper bound only:**
   - The M87 inner-flow luminance (1e6–1e7 cd/m²).
6. **Not physical:**
   - Rows of the M87 sky table with r < 10 r_g (flat space, no lensing).
   - Values at r = 0.01 pc are lensing-affected.
