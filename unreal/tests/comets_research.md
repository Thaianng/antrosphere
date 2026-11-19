# Comet calibration research (coma, dust tail, ion tail)

Researched 2026-11-19 for the six comets in `Antrosphere/Data/bodies.json`. The numbers are in `comets.json`. This file explains where each number comes from and how far to trust it.

Trust levels used below:
- **[src]**: read in the cited source during this research.
- **[summary]**: taken from a search-engine summary of the source; the full text was not read.
- **[calc]**: computed here with Python from the bodies.json orbits.
- **[unverified]**: recalled from memory, not checked.

---

## 1. Brightness law and which M1/K1 to use

The total visual magnitude is m1 = M1 + 5 log Δ + K1 log r, with K1 = 2.5 n.

**Do not use the JPL SBDB M1/K1 for total brightness, except for Halley.** I pulled every SBDB record with `sbdb.api?phys-par=1` [src]:

| comet | SBDB M1 / K1 | SBDB M2 / K2 | origin |
|---|---|---|---|
| 1P | 5.5 / 8.0 | 13.6 / 5.0 | ICQ Comet Handbook 2005 |
| 2P | 15.8 / 4.5 | none | autocmod fit to 1650 MPC observations |
| Hale-Bopp | 4.8 / 4.0 | none | autocmod fit, "assumed slope" |
| 12P | 5.0 / 15.0 | 11 / 10 | MPC data tape |
| 67P | 12.9 / 7.5 | none | autocmod fit to 3528 observations |
| NEOWISE | 12.1 / 12.25 | none | autocmod fit to 871 observations |

The "autocmod" values are fits to astrometric magnitudes. Those are CCD measurements of the inner coma, taken with short exposures and small apertures. With the bodies.json orbits they predict +5.2 for Hale-Bopp (observed −0.7), +5.9 for NEOWISE (observed ~1) and 14.1 for Encke (observed ~7.5) [calc]. They describe a different quantity, so they are useless here.

**I used Seiichi Yoshida's piecewise fits** (aerith.net, read directly [src]). He fits visual and CCD total magnitudes separately for each apparition. comets.json stores them as `segments: [t0, t1, M1, K1, lag]`, with t in days from perihelion. "log r(t − L)" means r is evaluated L days earlier, so the light curve peaks L days after perihelion. For 67P, L = +40. For 12P after perihelion, "r(t + 10)" gives L = −10.

**Phase angle.** These are apparent magnitudes with no phase correction. Dust brightness depends strongly on phase angle. Womack et al. 2021 [src] get Hale-Bopp m(1,1) = −1.74 / −1.92 after a phase correction, against the uncorrected Yoshida M1 ≈ −1.0. If the renderer applies a dust phase function (forward scattering), lower M1 to the 0° value first. Otherwise NEOWISE (phase angle 80–110°) and Hale-Bopp will come out wrong.

### Halley
Halley needs two sets. The ICQ/SBDB set 5.5 / 8 matches before perihelion [calc]: it gives 6.7 on 1985-11-15 and 5.5 on 1986-01-10, against 5th mag observed in early January (Kronk) [summary]. After perihelion it is about 1.5 mag too faint. It gives 4.7 on Feb 24, but IAUC 4183 lists 3.0–3.9 for Feb 21–25 [src]. It gives 4.6 on Apr 10, when Halley was briefly 2nd–3rd mag.

My own fit after perihelion, **M1 = 4.0, K1 = 8**, gives 3.2 (Feb 24), 3.0 (Apr 6, the best value with elongation ≥ 20°) and 4.7 (Apr 25, "5th mag by late April") [calc]. That fits the reports to within about 0.5 mag. The asymmetry is real. Schleicher et al. 2015 [src] find Afρ twice as high after perihelion (10^4.65 against 10^4.32 cm at 1 AU), and Green & Morris 1987 found the light curve peaked about 60 days after perihelion (as cited by Womack 2021 [src]). The Green & Morris parameters themselves were not found. M1_post = 4.0 is my fit to scattered reports (±0.5).

### 12P/Pons–Brooks
Yoshida's set 4.6 / 9.5 gives 5.0 on 2024-04-03. Visual observers reported 3.8–4.0 on Apr 3–4 (LESIA records, Wikipedia: peak 3.8) [summary]. Visual estimates of large comae usually run brighter than CCD ones, so I also list a visual-anchored set **3.6 / 9.5**. Pick the CCD or the visual convention, then use it for all six comets. Yoshida's fits mostly follow the visual brightness for the bright comets.

## 2. Peak check, computed from the bodies.json orbits

Method [calc]: Kepler propagation of the bodies.json `small` elements, treated as J2000 ecliptic elements. Earth comes from the Standish approximate elements (EM barycentre). Both are good to well under 0.01 AU, which is plenty for magnitudes. The script searched ±200 days around Tp.

| comet | formula | computed peak | observed peak | verdict |
|---|---|---|---|---|
| Halley | 5.5/8 before Tp, 4.0/8 after | 3.04 on 1986-04-06 (elong. ≥ 20°); 3.0 at Tp, elongation 10° | ~2.5 (2.1–3.0), early April 1986 | fits within ~0.5 mag |
| Encke | Yoshida 2023 | 7.65 on 2023-10-15 (elong. 20°); 7.47 on 10-20 (elong. 14°) | 7–8 expected (ALPO) | fits |
| Hale-Bopp | Yoshida, 1997 orbit | −0.72 on 1997-03-29 | −0.7 to −0.8, ~3 days before perihelion (Womack) | fits |
| Hale-Bopp | Yoshida, bodies.json orbit | −0.97 on 1997-03-27 | | wrong orbit, see below |
| 12P | Yoshida | 4.61 at Tp (2024-04-21); 4.98 on 04-03 | 3.8–4.0 on 04-03/04 (visual) | ~1 mag faint vs visual |
| 12P | visual-anchored 3.6/9.5 | 3.98 on 04-03 | 3.8–4.0 | fits |
| 67P | Yoshida, lag 40 d | 12.09 on 2015-09-20 | ~12 CCD total (peak activity 2–3 weeks after Tp) | consistent |
| NEOWISE | Yoshida | 0.96 on 2020-07-05; 2.03 on 07-15 | ~1 (0.5–1) early July; ~2 mid-July | fits |

**Bug found in the app data.** The Hale-Bopp elements in bodies.json (q 0.8905, Tp = JD 2450537.13 = 1997 Mar 29.6) are the SBDB solution osculating at a 2022 epoch. Planetary perturbations since 1997 moved them. The 1997 perihelion was really T = 1997 Apr 1.137 TT with q = 0.9141. The 1997 osculating set is e = 0.9950638, i = 89.43006°, Ω = 282.47071°, ω = 130.58879°, epoch 1997 Mar 13 (MPEC 2017-T14, via Yoshida) [src]. If the app shows Hale-Bopp in 1997, those elements are needed. The other five orbits match their apparitions to within hours.

## 3. Physical character for each comet

### Dust and gas balance
I judged `dust_fraction` (the share of visual light from the dust continuum) from three things: log A(0)fρ/Q, the visible appearance, and each comet's A'Hearn class. It is an estimate, not a measurement.
- **Encke 0.2**: optically gas-rich. The dust-to-gas mass ratio is <0.1 in the visible but 10–30 in the IR, because the mass sits in grains of 20 µm and larger (Rosenbush 2021, citing Reach 2000 and Lisse 2004 [src]). Afρ is only 57–92 cm at 1.05 AU.
- **Halley 0.5**: the reference "typical" comet. A(0)fρ = 2.1×10⁴ cm before perihelion and 4.5×10⁴ after; Q(OH) is about 2×10²⁹ s⁻¹ [src].
- **12P 0.5**: composition typical (log C2/CN = 0.10). Afρ 1.6–1.9×10⁴ cm at 0.93 AU [src]. Outbursts are dust-rich: A(0)fρ/CN rises tenfold [src].
- **67P 0.7**: weak gas emission; Afρ peaked at about 400 cm (1000 cm at 0° phase) [src].
- **Hale-Bopp 0.7**: Schleicher 1997 [src] measured dust 100× and gas 20× Halley's at the same r.
- **NEOWISE 0.6**: Afρ about 10⁴ cm at 0.6 AU and 80–110° phase [summary]. Q(H2O) peaked at 5.3×10³⁰ s⁻¹ at 0.32 AU [src abstract]. The dust tail looked dominant partly because forward scattering at high phase boosted it.

### Afρ at 1 AU (cm)
| comet | value | basis |
|---|---|---|
| Halley | 2.1e4 pre / 4.5e4 post | A(0°)fρ, green continuum, Schleicher et al. 2015 Table 2 polynomial at log r = 0 [src] |
| Encke | ~75 | 92 ± 26 / 57 ± 12 at 1.05 AU and 47° phase [src] |
| Hale-Bopp | ~7e5 (5e5–1e6) | visual Afρ ≈ 2×10⁶ r^−1.5 cm, which Womack says is 2–4× above instrument values [src] |
| 12P | ~1.7e4 | 15,622 and 19,481 cm at 0.93 AU [src]; >1e5 during outbursts |
| 67P | 400 (1000 at 0°) | Snodgrass 2017 [src] |
| NEOWISE | ~5e3 | 1e4 / 4.3e3 / 1.6e3 cm in late July and early August [summary]; amateur 5998 cm on 07-22 [summary]. Uncertain. |

### Activity onset (r, AU)
- Halley: ~6 AU inbound (coma 1984–85) [unverified]. The bodies.json orbit gives r = 6.09 AU on 1984-10-01. The well-known outburst at 14.3 AU outbound in 1991 is also unverified.
- Encke: steep brightening from ~110 days before perihelion (r ≈ 1.5 AU) [src, Yoshida].
- Hale-Bopp: discovered active at 7.15 AU [calc] as 10.5 mag; CO detected at 6.7 AU [src, BAA]. The coma on a 1993 pre-discovery plate at r = 13.0 AU [calc distance; plate unverified]. Weiler 2003 measured dust activity out to 12.8 AU outbound [summary]. CO drove activity down to ~2.6–3 AU [src].
- 12P: first outburst on 2023-07-20 at 3.88 AU [src]; OH from 2.66 AU, the water snow line [src]. Already active at recovery at 11.9 AU [summary + calc].
- 67P: ~4.3 AU (Rosetta saw a coma in March 2014) [unverified; distance calc].
- NEOWISE: active at discovery at 2.09 AU [calc].

### Tails
Physical lengths in comets.json come from L = Δ sin θ / sin(α − θ). Here θ is the apparent length and α the phase angle at that date [calc]. This assumes an anti-solar straight tail, which suits ion tails. Dust tails curve, so their values are only rough.

- **Halley**: on 1986-02-22 the red and blue tails were 4.1°, CO+ 1.8° and CN 0.57°. On 02-24 CO+ reached 9.2° (5.4×10⁷ km). Seven separate tail rays appeared on 02-23 (IAUC 4183) [src]. Late March: dust 8–10° (2×10⁷ km). In late April the apparent length passed 25° because the tail pointed almost at Earth (α = 26°) [summary].
- **Encke**: a faint ion tail only in deep images, with a disconnection event on 2023-10-14 [summary, BAA]. The visible dust tail is essentially absent. My lengths of 1° (ion) and 0.1° (dust) are estimates.
- **Hale-Bopp**: blue ion tail ~20° from dark sites in mid-March 1997, about 1.5×10⁸ km (APOD 1997-03-14; Kronk 15–20°) [summary]. Dust tail 10–15° visually [estimate]. At least 12 synchronic bands lay 1.5–3° from the nucleus, each 1–3′ wide [src, BAA]. **Sodium tail**: narrow, straight and anti-solar, 6.6° long and under 10′ wide, about 4×10⁷ km (Cremonese et al. 1997) [src BAA; ING press release says ~50 Mkm]. A second, diffuse sodium tail lay over the dust tail.
- **12P**: ion tail ~2° with filaments in mid-February 2024 and ~5° from March (4×10⁷ km) [summary]. Visual tail 1–1.5° in early April [summary]. Outbursts produced a horned coma, shaped by radiation pressure, and dust shells expanding at 0.13–0.25 km/s [src].
- **67P**: dust tail 20–30′ in deep images (Sep–Nov 2015) [summary]. On 2015-10-08 the Liverpool Telescope traced it at least 400,000 km [summary, ESA]. Rosetta also recorded many small outbursts.
- **NEOWISE**: amateur estimates around 07-18 put the dust tail at 15° visually and 25° in photos, and the ion tail at 40–45° in photos [summary; amateur values]. A sodium tail was confirmed on 2020-07-13 [summary]. **Striae** formed two syndynic bands with a depleted gap between β = 0.82 and 1.20 (Afghan et al. 2024, PSJ) [summary]. Manzini 2021 fits the tail axis with β 0.1–0.7, measures dust shells at 1.11 km/s and a 7.8 h rotation, and finds grains of 0.8–800 µm [src abstract].

## 4. Colours (linear sRGB, D65, luminance Y normalised to 1)

Method [calc, `color.py` in the session scratchpad]:
- **Sunlight** is modelled as a 5772 K Planck curve. The real solar spectrum has Fraunhofer lines and a slightly different visible slope, so expect errors of a few % per channel.
- **CIE 1931 2° colour matching** uses the Wyman–Sloan–Shirley 2013 analytic fit.
- **XYZ to linear sRGB** uses the standard D65 matrix.
- **Out-of-gamut emissions** are mixed toward (1,1,1) at constant Y until no channel is negative.

Sunlight itself comes out as **[1.110, 0.976, 0.912]**. If the engine treats sunlight as white, use the `rel_sun` values. They equal the colour divided by the solar colour.

### (a) Dust tail
Comet dust is redder than sunlight by a linear reflectivity gradient S′ (%/100 nm, normalised at 550 nm). Measured values:
- **Encke**: 9.4 ± 3.1 (spectroscopy) and 8.5 ± 2.7 (photometry). Earlier work gives 8.9–13 [src].
- **12P**: B−V 0.71, V−R 0.41, R−I 0.38 against solar 0.65, 0.36, 0.33 [src]. That is Δ ≈ 0.056 mag per ~100 nm, so S′ ≈ 5.5.
- **67P**: g−r = 0.62 against the Sun's 0.45 [src]. Δ = 0.17 mag over 146 nm gives S′ ≈ 11–12.
- **Halley, Hale-Bopp, NEOWISE**: no measurement retrieved. I used the typical S′ = 8. The 5–18 range for comet dust (Jewitt & Meech 1986) is unverified.

| S′ | linear sRGB (Y = 1) | relative to sunlight |
|---|---|---|
| 0 (= sunlight) | 1.110, 0.976, 0.912 | 1, 1, 1 |
| 5.5 (12P) | 1.157, 0.968, 0.852 | 1.042, 0.992, 0.934 |
| 8 (generic) | 1.179, 0.965, 0.825 | 1.062, 0.988, 0.904 |
| 9 (Encke) | 1.187, 0.963, 0.814 | 1.069, 0.987, 0.892 |
| 12 (67P) | 1.212, 0.959, 0.781 | 1.092, 0.982, 0.857 |

The dust tail is therefore a slightly warm white. Its colour difference from sunlight is only 5–10 % per channel.

### (b) Ion tail
The CO+ comet-tail system (A²Π–X²Σ⁺) has its strongest bands at 400–430 nm (about 401 and 426 nm). There are weaker bands near 368–380 and 437–475 nm, plus N2+ at 391.4 nm. The band list and weights are [unverified]. The result does not depend on them: the chromaticity stays at x ≈ 0.15–0.17, y ≈ 0.01–0.03 for any reasonable weights. That point is beyond the sRGB blue primary, toward violet.
- Raw linear sRGB (Y = 1): [+4.6, −5.4, +53.9].
- Gamut-mapped: **[1.566, 0.000, 9.242]**, a deep blue-violet.
- With a weak red H2O+ contribution (615–700 nm), which 12P showed in its anti-sunward spectrum [src], the colour shifts to **[2.65, 0, 6.05]**.

The blue channel is so large only because violet light has very little luminance. In a luminance budget the ion tail should be a small share. These emissions sit where the eye's photopic response is weak, so the ion tail is hard to see by eye and photographs show it as blue.

### Coma gas and sodium
- **C2 Swan bands** at Δv = +1, 0, −1 (473.7, 516.5 and 563.6 nm; weights 0.35 : 1 : 0.45, unverified) give xy (0.229, 0.539). Gamut-mapped: **[0, 1.351, 0.474]**, a green with a slight cyan tint. CN at 388 nm adds almost nothing visually. In gas-rich comets (Encke, the 12P coma), mix this green into the inner coma.
- **Sodium D** (589 nm) gives **[2.531, 0.646, 0]**, yellow-orange. Use it for the Hale-Bopp and NEOWISE sodium tails.

## 5. Generic physics

### Radiation pressure parameter
β = C·Q_pr/(ρ_d·a), with C = 5.77×10⁻⁴ kg m⁻². That is β ≈ 0.577 Q_pr / (ρ[g cm⁻³] · a[µm]) (Agarwal, Kim, Kelley & Marschall 2024, Comets III, eq. 15 [src]). The net force is (1 − β)·GM/r².
- Silicates stay below β = 1 at any size. Absorbing grains can exceed 1 [src].
- Size distribution: dn/da ∝ a^−3.5, as used for 67P by Ishiguro 2008 [src].
- Visible tails: β ≈ 0.01–1. NEOWISE shows a bimodal β distribution [summary].
- Sample β range for the renderer: 10⁻³ to 1.2, log-uniform weighted by a^−3.5 cross-section, which favours small grains in brightness.

### Ejection speed
The law is v_ej = V0 · β^½ · (r/1 AU)^−½. Ishiguro 2008 eq. 2 uses u1 = u2 = ½ [src], and Agarwal 2024 eq. 29 uses the β^½ part. The β^½ dependence follows from gas-drag theory: v_ej ∝ (σ/m)^½ ∝ a^−½ and ∝ √Q_gas [src].
- **JFCs**: Ishiguro's 67P value V0 = 4.2 m/s for 5 mm grains (β ≈ 1.2×10⁻⁴) scales to **V0 ≈ 0.4 km/s at β = 1** [calc].
- **Bright long-period comets**: V0 ≈ 0.7 km/s [estimate]. This is capped by the gas speed. Measured references: NEOWISE dust shells at 1.11 km/s [src]; 12P CN gas at 1.03 km/s and outburst shells at 0.13–0.25 km/s ∝ r^−1.2 [src]; Hale-Bopp shells at 0.3 km/s [src, BAA].
- **Gas outflow speed**: v_gas ≈ 0.85 r^−0.5 km/s (Delsemme) [unverified].

### Dust coma size
- A 1/ρ profile out to the turnaround distance X = v²/(2 β g_sun(r)), where g_sun(1 AU) = 5.93×10⁻³ m s⁻².
- Example: v = 0.5 km/s and β = 0.5 give X ≈ 4×10⁴ km [calc].
- Dust brightness inside radius ρ: m = m_sun − 2.5 log(Afρ·ρ/(4Δ²r²)), with m_sun(V) = −26.76.
- Check: Halley at r = Δ = 1 AU, A(0)fρ = 2×10⁴ cm, ρ = 10⁵ km gives m = 4.4 at 0° phase, or about 5.4 at 50° phase. The total is ~5.5, consistent with a dusty coma that also has gas.

### Haser scale lengths at 1 AU, scaling ∝ r²
Values are parent / daughter, from A'Hearn et al. 1995 as listed in Vander Donckt 2026 Table 1 [src]:

| species | parent (km) | daughter (km) |
|---|---|---|
| OH | 2.4e4 | 1.6e5 |
| NH | 5.0e4 | 1.5e5 |
| CN | 1.3e4 | 2.1e5 |
| C3 | 2.8e3 | 2.7e4 |
| C2 | 2.2e4 | 6.6e4 |

The table's text extraction offsets the rows by one line. I re-assigned the values to the standard A'Hearn 1995 set from memory; the numbers are in the PDF, but check the row assignment.

The physical H2O photodissociation lifetime is ~5–8×10⁴ s at 1 AU, giving a water scale length of ~5–8×10⁴ km at ~1 km/s [unverified, Huebner et al. 1992]. That is roughly the "~1e5 km" in the brief. The visible green C2 coma extends to ~10⁵ km.

### Ion tail direction
In the comet frame the tail runs along u = V_sw·r̂ − v_comet, with V_sw ≈ 400 km/s. The aberration angle satisfies tan ε = v⊥/(V_sw − v_r). The tail lags behind the comet's motion by ε ≈ 2–8° (Belton & Brandt 1966) [unverified]. A small azimuthal wind of a few km/s can be added. Ion tails are 10⁷–1.5×10⁸ km long; Hale-Bopp's estimate is ~1.5×10⁸ km [calc].

## 6. Notes on the bodies.json data (not changed)
- **Hale-Bopp**: the orbit is the 2022-epoch osculating set (section 2).
- **12P**: radius is 15 km with the fact text "~30 km". Ye 2020 gives only an upper limit of R ≤ 17 ± 6 km, contaminated by coma, and later estimates are ~2–6 km [summary]. I suggest about 6 km.
- **67P**: radius is 2 km; the volume-equivalent radius is ~1.65 km [unverified].

## Sources
- JPL SBDB API: https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=<designation>&phys-par=1 (1P, 2P, C/1995 O1, 12P, 67P, C/2020 F3)
- S. Yoshida, Comet catalogue: http://www.aerith.net/comet/catalog/ (0002P/2023, 0012P/2024, 0067P/2015, 1995O1/1995O1, 2020F3/2020F3)
- Schleicher et al. 2015, Icarus, Halley IHW photometry: https://arxiv.org/abs/1506.05392
- IAU Circular 4183 (1986): http://www.cbat.eps.harvard.edu/iauc/04100/04183.html
- Womack et al. 2021, Hale-Bopp visual light curve: https://arxiv.org/abs/2008.06761
- Schleicher et al. 1997, Science 275, 1913: https://pages.astro.umd.edu/~farnham/publications/hb_phot.pdf
- Weiler et al. 2003, A&A 403, 313 (abstract only)
- BAA Hale-Bopp retrospective: https://britastro.org/?p=215776 ; APOD 1997-03-14: https://apod.nasa.gov/apod/ap970314.html ; Kronk: https://www.cometography.com/lcomets/1995o1.html
- Vander Donckt, Jehin et al. 2026, A&A 705, A89, 12P: https://orbi.uliege.be/bitstream/2268/341702/1/aa56202-25.pdf
- Ye et al. 2020, RNAAS 4, 101: https://arxiv.org/abs/2007.01368 ; Jewitt & Luu 2025: https://arxiv.org/abs/2504.20316 (not read)
- Rosenbush et al. 2021, Encke 2013/2017: https://arxiv.org/abs/2101.04172
- Snodgrass et al. 2017, 67P perihelion: https://arxiv.org/abs/1610.06407
- Ishiguro 2008, 67P dust trail: https://arxiv.org/abs/0709.0344
- Agarwal, Kim, Kelley & Marschall 2024, "Dust Emission and Dynamics" (Comets III): https://arxiv.org/abs/2309.12759
- Combi et al. 2021, NEOWISE SWAN: https://arxiv.org/abs/2102.00074
- Manzini et al. 2021, NEOWISE coma: https://arxiv.org/abs/2109.02039
- Afghan et al. 2024, PSJ, NEOWISE dust and sodium tails (abstract): https://doaj.org/article/b41b3b67ea8f4ae9a4a4c2f7dab5c25f
- Wikipedia, Comet NEOWISE / 12P; Sky & Telescope; LESIA comet observation database; BAA comet section; ALPO newsletters (secondary sources, used for peak dates and amateur tail lengths)
- Wyman, Sloan & Shirley 2013, JCGT 2(2), CIE CMF analytic fit (method, from memory)
