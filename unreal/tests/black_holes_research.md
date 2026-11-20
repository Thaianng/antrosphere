# More black holes: research notes (Cyg X-1, Gaia BH1–3, OGLE-2011-BLG-0462, V404 Cyg, M31*, TON 618)

Companion to `tests/blackhole_research.md` (Sgr A*, M87*). Compiled 2026-11-20. Derived numbers come from
a numpy script (constants: G, c, M☉ = 1.989e33 g, L☉ = 3.828e33 erg/s, L_Edd = 1.26e38 (M/M☉) erg/s, M_V☉ = 4.81).

Trust labels:

* **[src]**: read in the paper (arXiv abstract page or the full text in HTML/ar5iv).
* **[summary]**: from a web-search summary or a secondary page (Wikipedia/NED/SIMBAD via Wikipedia); not re-read in the paper.
* **[calc]**: computed here from the sourced inputs.
* **[unverified]**: from memory or an assumption; check before relying on it.

Angles: inclination i is between the orbital (or disc) angular momentum and the line of sight; i > 90° means clockwise on the sky.

---

## 1. Cygnus X-1 (HMXB, persistent, wind-fed)

**Position** (Gaia DR3, ICRS ≈ J2000): RA 19h58m21.67574s, Dec +35°12′05.7845″ [summary]. Proper motion (VLBA): μα* = −3.804 ± 0.005, μδ = −6.312 ± 0.006 mas/yr [src].

**Distance**: 2.22 (+0.18/−0.17) kpc, VLBA parallax 0.458 ± 0.035 mas; Gaia EDR3 ≈ 0.47 ± 0.04 mas after zero-point correction (Miller-Jones et al. 2021, *Science* 371, 1046, arXiv:2102.09091, doi:10.1126/science.abb3363) [src].

**Masses and orbit** (Miller-Jones 2021, refit of Orosz 2011 optical data) [src]:

| Quantity | Value |
|---|---|
| M_BH | 21.2 ± 2.2 M☉ (90 % CI 17.4–24.8) |
| M_star | 40.6 (+7.7/−7.1) M☉ |
| Inclination | 27.51° (+0.77/−0.57); astrometric sense clockwise (i = 153.0 ± 0.8°) |
| Period | 5.599829 d (Brocksopp et al. 1999, A&A 343, 861) [summary] |
| Semi-major axis | a = 0.244 AU (0.231–0.256) = 52.4 R☉; a_star = 0.0838 AU; a_BH = 0.160 ± 0.013 AU |
| Eccentricity | 0.0189 (0.0163–0.0217); ω = 306.6° |
| Ω (node) prior | 64 ± 1° (assumes jet ⟂ orbit); uniform prior gives 95 ± 18° |
| Jet PA on sky | −26° (east of north), stable |

**Companion HDE 226868 (V1357 Cyg)**: O9.7 Iab [summary]; R = 22.3 ± 1.8 R☉; T_eff = 31.1 ± 0.7 kK; log g = 3.348; log L/L☉ = 5.63 (+0.07/−0.08); Roche-lobe filling factor 0.96 (median; 95 % lower limit 0.92) [src]; synchronous rotation. V = 8.72–8.93 (variable, GCVS), B−V = +0.81 [summary]. A_V ≈ 3.3 (from E(B−V) ≈ 1.1) [unverified]. Wind Ṁ ≈ 2.6 × 10⁻⁶ M☉/yr (older calibration used by MJ21) [src].
*Disagreement*: Ramachandran et al. 2025 (A&A 698, A37, arXiv:2504.05885, UV+optical non-LTE) find a lighter donor, ≈ 29 M☉, and M_BH = 12.7–17.8 M☉ (inclination-dependent), with Ṁ ≈ 3–5 × 10⁻⁷ M☉/yr and v∞ ≈ 1200–1800 km/s [src]. Use 21.2 M☉ as default, 13–18 as the alternative.

**Spin a\*** (strongly model-dependent; no consensus):

| Method / paper | a\* |
|---|---|
| Continuum fitting, Zhao et al. 2021 (ApJ 908, 117, arXiv:2102.09093) with MJ21 mass/i/d | > 0.9985 (3σ), aligned; 0.9696 if spin is 15° misaligned [src] |
| Continuum + reflection jointly, Zdziarski et al. 2024 (ApJL, arXiv:2402.12325), soft state | 0.87 (+0.04/−0.03) with free i = 39 ± 1°; 0.90 ± 0.01 at i = 27.5° [src] |
| Same, with a warm Comptonising disc skin | ≲ 0.1 (0 +0.07) [src] |
| Reflection (Tomsick 2014, Walton 2016) | ≈ 0.9–0.97 [summary] |
| XRISM Resolve hard state, Zdziarski et al. 2026 (ApJL, arXiv:2605.24664) | relxill → 0.99; relxillCp/reflkerrD → 0.0 (+0.17); combined data allow any spin; R_in < 10 r_g [src] |
| IXPE soft-state polarisation, Niedźwiecki et al. 2026 (A&A, arXiv:2603.10870) | "strongly favours low spin" [src] |

Recommendation: default a\* = 0.95 (the "classic" high-spin picture) with a toggle to 0.1; label as disputed.

**Spin–orbit (mis)alignment**: not established. IXPE (Krawczynski et al. 2022, *Science* 378, 650, arXiv:2206.09972) measured PD = 4.01 ± 0.20 % (2–8 keV) with the polarisation angle along the radio jet; the PD is higher than expected for i = 27.5°, suggesting the inner flow is seen more edge-on than the orbit (Zdziarski 2024 fits i ≈ 39°) [summary]. MJ21 astrometry is consistent with an aligned jet; natal kick ≈ 9 km/s limits misalignment to ≲ 10° [src].

**Luminosity / states** (L_Edd(21.2 M☉) = 2.7 × 10³⁹ erg/s [calc]):
* Hard state: L ≈ 1 % L_Edd ≈ 3 × 10³⁷ erg/s (Zdziarski 2026 XRISM paper) [src].
* Soft state: F_bol ≈ 1.1–1.2 × 10⁻⁷ erg cm⁻² s⁻¹, disc ≈ 88 % (Zdziarski 2024) → L ≈ 6.5 × 10³⁷ erg/s ≈ 2.4 % L_Edd [calc]; Ṁ_disc ≈ 0.23–0.42 × 10¹⁸ g/s [src]. Soft/hard bolometric ratio ≈ 1.5–3 [summary].
* Soft-state disc temperature: diskbb kT_in ≈ 0.4 keV (Zdziarski 2024 "≈0.4 keV"; BeppoSAX 1996: 0.43 keV) [src/summary]; colour correction f_col 1.3–1.9 depending on model. A Novikov–Thorne-like disc with Ṁ = 0.34e18 g/s gives T_max = 2.0 / 4.2 / 6.7 × 10⁶ K (0.18 / 0.36 / 0.57 keV) for a\* = 0 / 0.9 / 0.998 [calc], consistent.

**Outer disc radius**: no measurement. Upper bound = 0.9 × BH Roche lobe: r_L,BH = 0.324 a = 1.2 × 10¹² cm = 17 R☉ (Eggleton) → R_out ≲ 1.1 × 10¹² cm [calc]. Wind-captured disc is expected to be much smaller than a Roche-lobe disc (El Mellah et al. 2019, arXiv:1810.12933) [summary]; a precession argument needs ~4 × 10¹¹ cm (arXiv:astro-ph/0503186) [summary]. Use R_out ≈ 1 × 10¹¹ cm (≈ 3 × 10⁴ r_g) as default.

**Jet**: yes. Steady compact jet in the hard state (quenched in the soft state), PA −26°; radio photosphere 0.5–5 mas downstream [src]. A jet-blown ring/bow-shock nebula ~5 pc away (Gallo et al. 2005, Nature 436, 819); time-averaged jet power 4–14 × 10³⁶ erg/s (Russell et al. 2007, MNRAS 376, 1341) [summary].

---

## 2. Gaia BH1 (dormant, nearest known BH)

El-Badry et al. 2023a, MNRAS 518, 1057, arXiv:2209.06833, doi:10.1093/mnras/stac3140 [src]. Gaia DR3 4373465352415301632, in Ophiuchus.

| Quantity | Value |
|---|---|
| RA, Dec | 262.17120816°, −0.58109202° = 17h28m41.09s, −00°34′51.9″ [calc] |
| Parallax / distance | 2.09 ± 0.02 mas; 477 ± 4 pc (abstract rounds to 480 pc) |
| M_BH | 9.62 ± 0.18 M☉ |
| P, a, e, i | 185.59 ± 0.05 d; 1.40 ± 0.01 AU; 0.451 ± 0.005; 126.6 ± 0.4° |
| Periastron / apastron | 0.77 / 2.03 AU [calc] |
| Star | G dwarf, 0.93 ± 0.05 M☉, 0.99 ± 0.05 R☉, T_eff 5850 ± 50 K, log g 4.55, L = 1.06 L☉, [Fe/H] −0.2 |
| Magnitudes | G = 13.77; E(B−V) = 0.30; V ≈ 14.1 [calc from G, T_eff, reddening; not measured here] |
| Accretion | dormant; L_X ≲ 3 × 10³⁰ erg/s (ROSAT, 0.1–2.4 keV); VLASS radio non-detection |

Independently found by Chakrabarti et al. 2023 (AJ 166, 6) with a consistent mass [unverified number]. Nearest known BH by a factor ≈ 3 (claim in the abstract) [src].

## 3. Gaia BH2 (dormant, red giant companion)

El-Badry et al. 2023b, MNRAS 521, 4323, arXiv:2302.07880, doi:10.1093/mnras/stad799 [src]. Gaia DR3 5870569352746779008, in Centaurus.

| Quantity | Value |
|---|---|
| RA, Dec | 207.56971624°, −59.2390050° = 13h50m16.73s, −59°14′20.4″ [calc] |
| Parallax / distance | 0.859 ± 0.018 mas; 1.16 ± 0.02 kpc |
| M_BH | 8.94 ± 0.34 M☉ |
| P, a, e, i | 1276.7 ± 0.6 d; 4.96 ± 0.08 AU; 0.5176 ± 0.0009; 34.87 ± 0.34°; Ω = 266.9°, ω = 130.9° |
| Periastron | 2.39 AU [calc] |
| Star | red giant, 1.07 ± 0.19 M☉, 7.77 ± 0.25 R☉, T_eff 4604 ± 87 K, log g 2.71, L = 24.6 ± 1.6 L☉, [Fe/H] −0.22, [α/Fe] +0.26 |
| Magnitudes | G = 12.28; E(B−V) = 0.20; V ≈ 12.7 [calc, estimate] |
| Accretion | dormant; Chandra F_X(0.5–7 keV) < 5.1 × 10⁻¹⁵ cgs → L_X < 8 × 10²⁹ erg/s [calc]; MeerKAT < 34 µJy (2σ) |

## 4. Gaia BH3 (dormant, most massive stellar BH in the Milky Way)

Gaia Collaboration, Panuzzo et al. 2024, A&A 686, L2, arXiv:2404.10486, doi:10.1051/0004-6361/202449763 [src]. Gaia DR3 4318465066420528000, in Aquila. Values from the preliminary DR4 "combined" solution.

| Quantity | Value |
|---|---|
| RA, Dec (J2016.0) | 294.8278625°, +14.9309796° = 19h39m18.69s, +14°55′51.5″ [calc] (high proper motion: μ = (−28.3, −155.2) mas/yr, so J2000 is ≈ 2.5″ north) |
| Parallax / distance | 1.6933 ± 0.0164 mas (parallax error underestimated); 590.6 ± 5.8 pc |
| M_BH | 32.70 ± 0.82 M☉ |
| P, e, i | 4253 ± 98 d (11.6 yr); 0.7291 ± 0.0048; 110.58 ± 0.10° |
| a | star's orbit a₁ = 16.17 ± 0.27 AU; relative orbit a ≈ 16.5 AU [calc]; periastron ≈ 4.5 AU, apastron ≈ 28.6 AU [calc] |
| Star | very metal-poor halo giant, 0.76 ± 0.05 M☉, 4.936 ± 0.016 R☉, T_eff 5212 ± 80 K, log g 2.93, log L = 1.208 (16 L☉), [Fe/H] = −2.56 ± 0.11 |
| Magnitudes | G = 11.23; A₀ = 0.71; V ≈ 11.5 [calc, estimate] |
| Kinematics | systemic RV −357.3 km/s (halo; ED-2 stream) |
| Accretion | dormant; no X-ray limit verified here |

## 5. OGLE-2011-BLG-0462 / MOA-2011-BLG-191 (isolated BH, astrometric microlensing)

| Paper | Mass | Distance |
|---|---|---|
| Sahu et al. 2022, ApJ 933, 83, arXiv:2201.13296 | 7.1 ± 1.3 M☉ | 1.58 ± 0.18 kpc [summary] |
| Lam et al. 2022, ApJL 933, L23, arXiv:2202.01903 | 1.6–4.4 M☉ (BH or NS) | — [summary] |
| Mróz, Udalski & Gould 2022, ApJL 937, L24, arXiv:2207.10729 | 7.88 ± 0.82 M☉ | 1.49 ± 0.12 kpc [src] |
| Lam & Lu 2023, ApJ, arXiv:2308.03302 (new HST; bias from a star 0.4″ away) | 6.0 (+1.2/−1.0) M☉ | [src] |
| **Sahu et al. 2025, ApJ, arXiv:2503.07820** (8 HST epochs over 6 yr) | **7.15 ± 0.83 M☉** | **1.52 ± 0.15 kpc** [src] |

Consensus: a BH of ≈ 6–8 M☉ at ≈ 1.5 kpc; adopt 7.15 ± 0.83 M☉, 1.52 kpc (Sahu 2025).
Event (Sahu 2025) [src]: RA 17h51m40.208s, Dec −29°53′26.50″ (J2000, toward the bulge); t_E = 273 ± 6 d; θ_E = 5.50 ± 0.31 mas (= 8.4 AU at the lens [calc]); peak A ≈ 400 (2011 July); source at 7.1 ± 1.7 kpc. Lens absolute proper motion (−5.12 ± 0.25, +3.22 ± 0.16) mas/yr; relative to source 7.35 mas/yr; space velocity relative to local stars 51.1 ± 7.5 km/s. No lens light: I > 25.1; no companion > 0.2 M☉ within ~2000 AU.

**X-ray**: Chandra 2024 limit L_X(0.5–7 keV) < 3.3 × 10²⁹ erg/s ≈ 3.6 × 10⁻¹⁰ L_Edd (Mereghetti et al. 2025, MNRAS, arXiv:2507.16359) [src/summary]; earlier archival limit F_X < 9 × 10⁻¹⁵ cgs (Mereghetti et al. 2022, ApJ 934, 62, arXiv:2206.07480) [summary].
**Bondi estimate** [calc]: Ṁ_B = 4π(GM)²ρ/v³ with v = 51 km/s, μ = 1.4: Ṁ_B ≈ 2 × 10¹⁰ (n/0.1 cm⁻³) g/s → Ṁc² ≈ 1.7 × 10³¹ (n/0.1) erg/s. A 2025 population model gives L_acc ~ 2 × 10³² erg/s for this BH (arXiv:2506.23427) [summary]. The Chandra limit therefore requires η_X ≲ 2 × 10⁻³ (n = 1) – 2 × 10⁻² (n = 0.1): radiatively inefficient flow plus reduced Ṁ (outflows), as expected.
**Other isolated BH candidates**: none confirmed. Lam 2022's four other candidates are < 2 M☉; a handful of dark-lens candidates (e.g. OGLE-2016-BLG-0293, OGLE-2018-BLG-0483, -0662 from Gaia/Spitzer analyses) await Gaia DR4 epoch astrometry [summary]. Expected Galactic population ~10⁸ isolated BHs (Lam & Lu 2023) [src].

## 6. V404 Cygni (brief)

M_BH = 9.0 (+0.2/−0.6) M☉, i = 67° (+3/−1) (Khargharia et al. 2010, ApJ 716, 1105); d = 2.39 ± 0.14 kpc (VLBI parallax, Miller-Jones et al. 2009, ApJ 706, L230) [summary]; P = 6.47 d, K3 III donor [unverified P]; a\* > 0.92 (reflection, NuSTAR, Walton et al. 2017, ApJ 839, 110, arXiv:1609.01293) [src]. 2015 outburst: L_Edd = 1.13 × 10³⁹ erg/s; bolometric flux exceeded Eddington in 3 % of Swift spectra, i.e. peaks ≈ 1–few L_Edd (Motta et al. 2017, MNRAS 471, 1797, arXiv:1707.01076) [src]. Has a wide tertiary at ~3500 AU (Burdge et al. 2024, Nature) [unverified].

## 7. M31* (Andromeda nucleus)

**Mass**: 1.4 × 10⁸ M☉, 1σ (1.1–2.3) × 10⁸ (Bender et al. 2005, ApJ 631, 280, arXiv:astro-ph/0509839; P3 Keplerian disc) [summary]. Others: ≈ 1.0 × 10⁸ (Brown & Magorrian 2013, MNRAS, arXiv:1303.3635, orbit superposition; > 1.2 × 10⁸ weakly excluded) [src]; 1.02 × 10⁸ (Peiris & Tremaine 2003) [src via citation]; 5.6 ± 0.7 × 10⁷ (Salow & Statler 2004) [src]. Adopt 1.4 × 10⁸ with alternative 1.0 × 10⁸.
**Distance**: 761 ± 11 kpc (μ₀ = 24.407 ± 0.032, HST NIR Cepheids, Li et al. 2021, ApJ 920, 84, arXiv:2107.08029) [src]; 1″ = 3.69 pc [calc]. (Older: 785 ± 25 kpc, McConnachie 2005.)
**Position**: RA 00h42m44.31s, Dec +41°16′08.2″ (J2000; P2/M31* as adopted by DiKerby et al. 2025, arXiv:2502.01365) [src]; uncertainty ~0.1–0.2″. The BH sits in P3 (UV peak), ≈ 0.03″ from the bulge centre; P2 is ≈ 0.08″ away; P1 ≈ 0.5″ (≈ 1.8 pc) on the far side [src].
**Activity**: quiescent 1999–2005 L_X(0.5–8 keV) ≲ 10³⁶ erg/s ≈ 10⁻¹⁰ L_Edd; flare 2006 Jan 6 at 4.3 × 10³⁷ erg/s (Li et al. 2011, ApJL 728, L10, arXiv:1011.1224) [summary]; elevated state ≈ 10³⁶ erg/s since 2006, still in 2024 (DiKerby 2025) [src]. L_Edd(1.4e8) = 1.8 × 10⁴⁶ erg/s → λ ≈ 6 × 10⁻¹¹ (X-ray), ≲ 10⁻⁹ bolometric [calc]. Unresolved radio source at the nucleus [summary].
**Spin axis**: no constraint. Proxy = normal of the nuclear discs (P1+P2 eccentric disc and P3 are nearly coplanar, Bender 2005):
* Brown & Magorrian 2013: i = 57° to the line of sight, line-of-nodes PA = 55° [src].
* Lockhart et al. 2018 (ApJ 854, 121, arXiv:1710.01394, Keck/OSIRIS): Euler angles [θl, θi, θa] = [−33 ± 4°, 44 ± 2°, −15 ± 15°]; precession Ω_P = 0.0 ± 3.9 km/s/pc [summary].
* Bender 2005 P3: i ≈ 55–58° [summary]. The nuclear disc is tilted relative to the M31 galactic disc (i ≈ 77°, PA ≈ 38°) [src for the misalignment; galactic PA unverified]. Rotation prograde with the galaxy.
* Suggested axis: i = 55°, PA(nodes) = 55°. Shadow diameter ≈ 19 µas (1.4e8 M☉) [calc]. Sphere of influence GM/σ² ≈ 17–24 pc (σ = 160 km/s) [calc].

**Starlight model j_V(r)** (extinction-corrected, A_V = 0.17 from Schlafly & Finkbeiner 2011 [unverified, NED value]; SFD 1998 gives 0.21, Peng 2002 used 0.24):
1. *Bulge* (Kormendy & Bender 1999, V band, as quoted by Brown & Magorrian 2013) [src]: Sérsic n = 2.19, scale radius R_s = 14.0″, central μ₀,V = 15.40 mag/″². Derived [calc]: b_n = 4.052, R_e = 300″ = 1.11 kpc, μ_e,V = 19.80 mag/″², I_e = 503 L☉,V/pc², m_V = 4.34 (circular; 4.57 for a/b = 0.81), M_V ≈ −20.0 to −20.2, L_V ≈ (0.85–1.05) × 10¹⁰ L☉. Consistent with Courteau et al. 2011 (ApJ 739, 20, arXiv:1106.3564): n = 2.2 ± 0.3, R_e = 1.0 ± 0.2 kpc (I/3.6 µm) [src]. Deprojection (Prugniel–Simien, spherical): j(r) = j₀ (r/R_e)^−p exp[−b_n (r/R_e)^{1/n}], p = 0.7332, j₀ = 12.8 L☉,V pc⁻³ [calc]. Values: 6.3e4 (0.01 pc), 1.1e4 (0.1), 1.9e3 (1), 2.5e2 (10), 19 (100), 0.29 (1 kpc), 1.0e−2 (3 kpc), 4e−5 L☉/pc³ (10 kpc). Observed flattening a/b ≈ 0.81 (Peng 2002) → use an oblate spheroid with q ≈ 0.8 if desired.
2. *Nucleus P1+P2* (Peng 2002, AJ 124, 294, arXiv:astro-ph/0204184, HST F555W) [src]: m_V = 13.12 ± 0.06, M_V = −11.55 → L_V = 3.5 × 10⁶ L☉ [calc]; mass 2.1 × 10⁷ M☉ (M/L 5.7). P1: r_e ≈ 1.0″ Sérsic n 1.3; P2: r_e 0.87″, n ≈ 1.0. Simple model: Sérsic n = 1, R_e = 0.9″ = 3.3 pc, p = 0.446, b = 1.678, j₀ = 2.07 × 10⁴ L☉/pc³ (j = 2.7e5 at 0.01 pc, 9.4e4 at 0.1, 2.1e4 at 1, 81 at 10 pc) [calc]. In reality the brightness is an eccentric disc with P1 (apoapsis crowding) offset ≈ 1.8 pc from the BH; KB99 nucleus exponential scale R_n = 0.88″ (3.3 pc), < 0.05 % of total light (Courteau 2011) [src].
3. *P3 / UV peak*: m_V = 19.07 → L_V ≈ 1.3 × 10⁴ L☉, r_e = 0.08″ ≈ 0.3 pc, young A stars (Bender 2005) [src/calc].
4. *Disc* (optional beyond ~3 kpc): exponential R_d = 5.3 ± 0.5 kpc, i ≈ 77° (Courteau 2011) [src]; V-band μ₀ not sourced here.

## 8. TON 618 (hyperluminous quasar)

| Quantity | Value |
|---|---|
| Position | RA 12h28m24.9s, Dec +31°28′38″ (NED via Wikipedia; FBQS J122824.9+312837) [summary] |
| Redshift | z = 2.219 (NED); [O III] systemic 2.226 (Shemmer 2004) [src] |
| Mass (Hβ) | log M = 10.82 → 6.6 × 10¹⁰ M☉; FWHM(Hβ) 10 527 km/s (fit), log λL5100 = 47.31 (H₀ 70, Ω_m 0.3) (Shemmer et al. 2004, ApJ 614, 547, arXiv:astro-ph/0406559) [src] |
| Mass (C IV) | 4.07 × 10¹⁰ M☉ (Ge et al. 2019, AJ 157, 148) [summary] |
| L_bol | 7 × λL5100 = 1.5 × 10⁴⁸ erg/s = 3.9 × 10¹⁴ L☉ (rescaled to Planck 2018) [calc] |
| Eddington ratio | 0.14 (Shemmer, own cosmology) [src]; 0.18 (6.6e10) – 0.29 (4.1e10) with Planck 2018 [calc] |
| Distances, Planck 2018 (H₀ 67.66, Ω_m 0.3111) | D_C = 5614 Mpc; D_L = 18 073 Mpc; D_A = 1744 Mpc; lookback 10.83 Gyr; 8.46 kpc/″ [calc] |
| Magnitude | V ≈ 15.9 [summary] |
| r_g | 650 AU (6.6e10); 400 AU (4.1e10) [calc] |

Caveats on mass: single-epoch virial estimate; ±0.3–0.5 dex systematics (BLR radius–luminosity extrapolated to the top of the luminosity range, unknown BLR geometry/inclination, FWHM fitting: direct FWHM 14 905 km/s would give an even larger mass). Treat as (4–7) × 10¹⁰ M☉.
Thin disc? Yes, reasonably: λ ≈ 0.1–0.3 sits in the radiatively efficient, geometrically thin regime (0.01 ≲ λ ≲ 0.3). T_max ≈ 1.9 / 3.0 / 4.0 × 10⁴ K for a\* = 0 / 0.9 / 0.998 at 6.6e10 M☉, λ = 0.15 (Ṁ ≈ 70–390 M☉/yr) [calc]; so the disc peaks in the far-UV and looks blue-white. Caveats: beyond ~10²–10³ r_g a disc this massive becomes self-gravitating (Toomre Q < 1), so truncate at R_out ≈ 500–1000 r_g [unverified threshold]; broad-line region, jet (radio-loud) and a > 100 kpc Lyα nebula are present.

## 9. Cross-check: Sgr A*, M87*

* Sgr A*: 4.297 ± 0.012 × 10⁶ M☉, R₀ = 8275 ± 9 ± 33 pc (GRAVITY 2021/2022). Your 4.3e6 at 8.275 kpc is consistent.
* M87*: 5.37 (+0.37/−0.25) × 10⁹ M☉ at 16.8 Mpc (Liepold et al. 2023, stellar dynamics) vs 6.5 ± 0.7 × 10⁹ (EHT 2019) [unverified here; see blackhole_research.md]. 5.38e9 is fine.

---

## What a viewer would actually see (visible light)

| Object | What dominates | Estimated visible luminosity |
|---|---|---|
| Cyg X-1 | The O9.7 supergiant. M_V ≈ −6.1, L_V ≈ 2.4 × 10⁴ L☉,V, νL_ν(V) ≈ 7 × 10³⁷ erg/s; T_eff 31 kK → blue-white, it fills its Roche lobe (teardrop, 97 % of the lobe). | Disc (X-ray-hot thin disc, R_out 3 × 10¹⁰–10¹² cm): νL_ν(V) ≈ 1.4–3.5 × 10³⁴ erg/s, ~5 × 10⁻⁴ of the star (no irradiation; irradiation could raise it a few times) [calc]. Total X-ray 3–7 × 10³⁷ erg/s is invisible to the eye. Rendered disc colour = Rayleigh–Jeans limit (blue-white, x,y ≈ 0.24, 0.23). Jets: no visible emission (radio). |
| Gaia BH1 | A Sun-like G dwarf, L_V ≈ 1.1 L☉. BH dark; only lensing of background stars and of the companion. | No disc. L_X < 3 × 10³⁰ erg/s. |
| Gaia BH2 | Orange red giant (4600 K, 7.8 R☉), L_V ≈ 16 L☉ (est.). | No disc. |
| Gaia BH3 | Yellow metal-poor giant (5200 K, 4.9 R☉), L_V ≈ 13 L☉ (est.). | No disc. |
| OGLE-2011-BLG-0462 | Nothing but lensing of the dense bulge star field behind it (θ_E = 5.5 mas from Earth; physical R_E ≈ 8.4 AU at the lens). | Lens fainter than I = 25.1 (no light); Bondi Ṁc² ≈ 10³¹–10³² erg/s, actual L_X < 3 × 10²⁹ erg/s. |
| V404 Cyg (quiescence) | K3 III donor. In outburst, the irradiated disc dominates the optical. | — |
| M31* | Starlight: nucleus 3.5 × 10⁶ L☉,V within ~5 pc, bulge 10¹⁰ L☉,V; the double nucleus (P1 brighter, 1.8 pc off the BH) and a compact blue P3 cluster (≈10⁴ L☉,V) around the hole. | BH itself ≈ 10³⁶ erg/s (≈ 260 L☉, X-ray/radio) → no visible disc; render as a shadow lensing the stars, no disc (or a faint RIAF toggle). |
| TON 618 | The accretion disc: L_bol ≈ 1.5 × 10⁴⁸ erg/s ≈ 4 × 10¹⁴ L☉, outshining its host galaxy by ~10³ (host luminosity not sourced; assume ~10¹¹–10¹² L☉). | Disc peak far-UV (T_max 2–5 × 10⁴ K): blue-white; optical (rest) still ~10⁴⁷–10⁴⁸ erg/s. |

---

## Summary table

| Object | M (M☉) | d | a\* | i (deg) | Disc for renderer |
|---|---|---|---|---|---|
| Cyg X-1 | 21.2 ± 2.2 (alt 13–18) | 2.22 kpc | disputed: >0.9985 (CF) … ~0–0.1 | 27.5 (orbit), 39 (inner disc?) | yes, NT thin disc, L ≈ 0.01–0.025 L_Edd, R_out ~1e11 cm |
| Gaia BH1 | 9.62 ± 0.18 | 477 pc | unknown | 126.6 | none |
| Gaia BH2 | 8.94 ± 0.34 | 1.16 kpc | unknown | 34.87 | none |
| Gaia BH3 | 32.70 ± 0.82 | 590.6 pc | unknown | 110.58 | none |
| OGLE-2011-BLG-0462 | 7.15 ± 0.83 (range 6–8) | 1.52 kpc | unknown | — | none |
| V404 Cyg | 9.0 (+0.2/−0.6) | 2.39 kpc | >0.92 | 67 | quiescent (none); outburst ~L_Edd |
| M31* | 1.4 (+0.9/−0.3) × 10⁸ (alt 1.0e8) | 761 kpc | unknown | ~55 (nuclear disc proxy) | none (λ ~1e-10) |
| TON 618 | 6.6 × 10¹⁰ (Hβ), 4.1 × 10¹⁰ (C IV) | z 2.219, D_L 18.07 Gpc | unknown | unknown (type 1: < ~45) | yes, NT thin disc, λ 0.15–0.3 |

## Machine-readable values

```json
{
  "meta": {"compiled": "2026-11-20", "cosmology": {"name": "Planck2018", "H0": 67.66, "Om": 0.3111},
           "LEdd_per_Msun_erg_s": 1.26e38, "MV_sun": 4.81},
  "cyg_x1": {
    "ra_deg": 299.590316, "dec_deg": 35.201607, "dist_kpc": 2.22, "dist_err_kpc": [0.17, 0.18],
    "mbh_msun": 21.2, "mbh_err": 2.2, "mbh_alt_range_msun": [12.7, 17.8],
    "spin": {"default": 0.95, "continuum_fit_min": 0.9985, "cf_reflection_2024": 0.87, "low_spin_models": 0.1, "status": "disputed"},
    "incl_orbit_deg": 27.51, "incl_orbit_err_deg": [0.57, 0.77], "incl_inner_disc_deg_alt": 39,
    "sky_sense": "clockwise", "node_deg_prior": 64, "jet_pa_deg": -26,
    "period_d": 5.599829, "a_au": 0.244, "a_star_au": 0.0838, "a_bh_au": 0.160, "ecc": 0.0189, "omega_deg": 306.6,
    "star": {"name": "HDE 226868", "sptype": "O9.7 Iab", "mass_msun": 40.6, "mass_err": [7.1, 7.7], "mass_alt_msun": 29,
             "radius_rsun": 22.3, "teff_k": 31100, "logL_lsun": 5.63, "logg": 3.348, "V_mag": 8.9, "A_V": 3.3,
             "roche_fill": 0.96, "wind_mdot_msun_yr": 2.6e-6},
    "lum_hard_erg_s": 3e37, "eddr_hard": 0.01, "lum_soft_erg_s": 6.5e37, "eddr_soft": 0.024,
    "disc_mdot_soft_g_s": 3.4e17, "kTin_soft_keV": 0.4, "fcol": 1.7,
    "rout_cm_default": 1e11, "rout_cm_max": 1.1e12,
    "jet": true, "jet_power_erg_s": [4e36, 1.4e37],
    "spin_orbit_misaligned": "unknown; IXPE hints inner flow i>orbit, astrometry consistent with alignment (<~10 deg)",
    "visible": {"star_MV": -6.1, "star_LV_lsun": 2.4e4, "disc_nuLnu_V_erg_s": 3e34}
  },
  "gaia_bh1": {
    "gaia_dr3": "4373465352415301632", "ra_deg": 262.17120816, "dec_deg": -0.58109202,
    "plx_mas": 2.09, "dist_pc": 477, "dist_err_pc": 4, "mbh_msun": 9.62, "mbh_err": 0.18,
    "period_d": 185.59, "a_au": 1.40, "ecc": 0.451, "incl_deg": 126.6,
    "star": {"type": "G dwarf", "mass_msun": 0.93, "radius_rsun": 0.99, "teff_k": 5850, "L_lsun": 1.06, "logg": 4.55, "feh": -0.2,
             "G_mag": 13.77, "V_mag_est": 14.1, "EBV": 0.30},
    "state": "dormant", "Lx_limit_erg_s": 3e30, "note": "nearest known BH"
  },
  "gaia_bh2": {
    "gaia_dr3": "5870569352746779008", "ra_deg": 207.56971624, "dec_deg": -59.2390050,
    "plx_mas": 0.859, "dist_pc": 1160, "dist_err_pc": 20, "mbh_msun": 8.94, "mbh_err": 0.34,
    "period_d": 1276.7, "a_au": 4.96, "ecc": 0.5176, "incl_deg": 34.87, "Omega_deg": 266.9, "omega_deg": 130.9,
    "star": {"type": "red giant", "mass_msun": 1.07, "radius_rsun": 7.77, "teff_k": 4604, "L_lsun": 24.6, "logg": 2.71, "feh": -0.22,
             "G_mag": 12.28, "V_mag_est": 12.7, "EBV": 0.20},
    "state": "dormant", "Lx_limit_erg_s": 8e29
  },
  "gaia_bh3": {
    "gaia_dr3": "4318465066420528000", "ra_deg": 294.8278625, "dec_deg": 14.9309796, "epoch": 2016.0,
    "pm_mas_yr": [-28.317, -155.221], "plx_mas": 1.6933, "dist_pc": 590.6, "dist_err_pc": 5.8,
    "mbh_msun": 32.70, "mbh_err": 0.82, "period_d": 4253.1, "ecc": 0.7291, "incl_deg": 110.58,
    "a_star_au": 16.17, "a_rel_au": 16.5, "rv_sys_km_s": -357.3,
    "star": {"type": "metal-poor giant", "mass_msun": 0.76, "radius_rsun": 4.936, "teff_k": 5212, "logL_lsun": 1.208, "logg": 2.929,
             "feh": -2.56, "G_mag": 11.23, "V_mag_est": 11.5, "A0": 0.71},
    "state": "dormant"
  },
  "ogle_2011_blg_0462": {
    "ra_deg": 267.917533, "dec_deg": -29.890694, "mbh_msun": 7.15, "mbh_err": 0.83, "mass_range_msun": [6.0, 7.9],
    "dist_kpc": 1.52, "dist_err_kpc": 0.15, "source_dist_kpc": 7.1,
    "pm_abs_mas_yr": [-5.117, 3.217], "pm_rel_source_mas_yr": 7.35, "v_space_km_s": 51.1,
    "thetaE_mas": 5.496, "tE_d": 273.1, "Amax": 400, "Lx_limit_erg_s": 3.3e29,
    "bondi_mdotc2_erg_s_n1": 1.7e32, "other_confirmed_isolated_bh": 0
  },
  "v404_cyg": {"mbh_msun": 9.0, "mbh_err": [0.6, 0.2], "dist_kpc": 2.39, "dist_err_kpc": 0.14, "spin_min": 0.92,
               "incl_deg": 67, "period_d": 6.47, "outburst_2015_peak_eddr": 1.0},
  "m31_star": {
    "ra_deg": 10.684625, "dec_deg": 41.268944, "mbh_msun": 1.4e8, "mbh_range_msun": [1.1e8, 2.3e8], "mbh_alt_msun": 1.0e8,
    "dist_kpc": 761, "dist_err_kpc": 11, "pc_per_arcsec": 3.689, "A_V": 0.17,
    "Lx_erg_s": 1e36, "eddr": 6e-11, "spin": null,
    "axis_proxy": {"incl_deg": 55, "pa_nodes_deg": 55, "source": "nuclear eccentric disc (Brown & Magorrian 2013; Lockhart 2018 i=44)"},
    "bulge_sersic_V": {"n": 2.19, "Rs_arcsec": 14.0, "mu0_V": 15.40, "Re_pc": 1106, "mu_e_V": 19.80, "Ie_lsun_pc2": 503,
                       "LV_lsun": 1.05e10, "axis_ratio": 0.81,
                       "prugniel_simien": {"p": 0.7332, "b": 4.052, "j0_lsun_pc3": 12.83, "Re_pc": 1106}},
    "nucleus_P1P2": {"MV": -11.55, "LV_lsun": 3.5e6, "mass_msun": 2.1e7, "sersic_n": 1.0, "Re_pc": 3.32,
                     "prugniel_simien": {"p": 0.446, "b": 1.678, "j0_lsun_pc3": 2.066e4}, "P1_offset_pc": 1.8},
    "P3": {"LV_lsun": 1.3e4, "re_pc": 0.3}
  },
  "ton_618": {
    "ra_deg": 187.10375, "dec_deg": 31.477222, "z": 2.219,
    "mbh_msun": 6.6e10, "mbh_alt_msun": 4.07e10, "mass_method": "single-epoch virial Hbeta (Shemmer 2004); CIV (Ge 2019)",
    "lbol_erg_s": 1.5e48, "eddr": [0.14, 0.29],
    "dc_mpc": 5614, "dl_mpc": 18073, "da_mpc": 1744, "lookback_gyr": 10.83, "kpc_per_arcsec": 8.456,
    "thin_disc_ok": true, "disc_Tmax_K_a0_9": 3.0e4, "rout_rg_suggested": 1000
  },
  "sgr_a_star": {"mbh_msun": 4.297e6, "dist_kpc": 8.275},
  "m87_star": {"mbh_msun": 5.37e9, "dist_mpc": 16.8}
}
```

Notes on the JSON: `ra_deg`/`dec_deg` for Cyg X-1, OGLE, M31* and TON 618 are converted from the sexagesimal values above [calc]; V magnitudes marked `_est` are estimates from G, T_eff and reddening (Riello et al. 2021 G−V relation), not measurements.

---

## Orbital elements for placement

Added 2026-11-20 (follow-up). Dates: J2016.0 = JD 2457389.0 (Gaia, TCB; TCB−TT ≈ 20 s, negligible). Decimal years are Julian years, 2000.0 + (JD − 2451545.0)/365.25. "Today" means JD 2461364.5 (2026-11-20 0h UT).

### Conventions (read in the papers)

* **Gaia DR3 NSS (Halbwachs et al. 2023, A&A 674, A9, arXiv:2206.05726, App. A–B)** [src]: Thiele–Innes elements are A = a(cos ω cos Ω − sin ω sin Ω cos i), B = a(cos ω sin Ω + sin ω cos Ω cos i), F = −a(sin ω cos Ω + cos ω sin Ω cos i), G = −a(sin ω sin Ω − cos ω cos Ω cos i). The offsets are Δα\* = B X + G Y and Δδ = A X + F Y, with X = cos E − e and Y = √(1−e²) sin E [standard form; the Δα\*/Δδ mapping is unverified in the text]. Ω is the position angle of the node, measured from north toward east (the ascending node is defined as "where RA is increasing"). In astrometry-only solutions Ω ∈ [0°, 180°) because astrometry cannot tell Ω from Ω + 180° (paired with ω + 180°). ω is the periastron argument **of the photocentre orbit**, measured from that node in the direction of motion. i < 90° means direct (counter-clockwise on the sky, N → E); i > 90° means clockwise. For the spectroscopic component, ω₁ is measured "from the node where this component moves away from the Sun".
* **With a dark companion the photocentre is the star**, so ω = ω_star. In combined astrometry + RV fits (BH1 and BH2 by El-Badry, the BH3 combined solution) the RVs break the 180° ambiguity. The node is then the one where the **star recedes** (RV = γ + K[cos(ω+ν) + e cos ω]). El-Badry's RV-only ω agrees with the joint ω (BH1: 13.9 vs 12.8°), and BH2's Ω = 266.9° lies outside [0°, 180°), which shows the full range is used. For Gaia BH3 (Ω = 136.2°), the paper does not say explicitly that the RVs resolved the ambiguity [unverified].
* **Formulas in (east, north, away-from-Earth) axes**, consistent with the above. Let r = a(1 − e cos E) and u = ω + ν:
  north = r[cos Ω cos u − sin Ω sin u cos i]; east = r[sin Ω cos u + cos Ω sin u cos i]; away = r sin u sin i (positive = receding).
  Apply these to the star with a = a_star. The BH sits at −(M_star/M_BH) times the star's vector, or equivalently on the same formulas with ω + 180°.

### Gaia BH1 (El-Badry et al. 2023a, Table 1, joint Gaia + RV fit) [src]

P = 185.59 ± 0.05 d, e = 0.451 ± 0.005, i = 126.6 ± 0.4°, Ω = 97.8 ± 1.0°, ω = 12.8 ± 1.1° (star), a = 1.40 ± 0.01 AU (relative orbit), a₀ = 2.67 ± 0.02 mas (star about the barycentre, = 1.27 AU at 477 pc), γ = 46.6 ± 0.6 km/s, K ≈ 66.7 km/s.
T_p = JD 2457389.0 − 1.1 ± 0.7 = **JD 2457387.9** (2015.997). The RV-only fit puts the periastron 13 cycles later at T_p = JD 2457389 + 2411.8 = JD 2459800.8 (2022 Aug) [src]. (Astrometry-only values for comparison: Ω = 89.6, ω = −10.3, T_p = −12.0.)
Today: phase 0.427. Last periastron JD 2461285.3 (2026.668); next JD 2461470.9 (2027.176) ± 1.3 d [calc].

### Gaia BH2 (El-Badry et al. 2023b, Table 2, joint fit) [src]

P = 1276.7 ± 0.6 d, e = 0.5176 ± 0.0009, i = 34.87 ± 0.34°, Ω = 266.9 ± 0.5°, ω = 130.9 ± 0.4° (star), a = 4.96 ± 0.08 AU, a₀ = 3.719 ± 0.014 mas, γ = −4.22 km/s, K = 25.23 km/s.
T_p = JD 2457389 + 49.3 ± 1.4 = **JD 2457438.3** (2016.135).
Today: phase 0.075. Last periastron JD 2461268.4 (2026.621); next JD 2462545.1 (2030.117) ± 2.8 d [calc].

### Gaia BH3 (Gaia Collaboration, Panuzzo et al. 2024, Table 2, combined astrometric + RV solution) [src]

P = 4253.1 ± 98.5 d, e = 0.7291 ± 0.0048, i = 110.580 ± 0.095°, Ω = 136.236 ± 0.128°, ω = 77.34 ± 0.76° (photocentre = star), a₀ = 27.39 ± 0.49 mas, a₁ = 16.17 ± 0.27 AU (star), relative a ≈ 16.5 AU [calc], γ = −357.31 km/s.
T_p = **JD 2458177.39 ± 0.88 (TCB)**, given in the table as a full JD (not as days from 2016.0). That is JD 2457389.0 + 788.39 d, decimal year **2018.158** (2018 Feb 27.9 UT).
(Astrometry-only solution: T_p = JD 2458177.28, Ω = 136.200, ω = 77.77, i = 110.659, e = 0.7262, P = 4194.7 d.)
Today: phase 0.749. Next periastron JD 2462430.5 (2029.80). The ±98.5 d uncertainty is dominated by P [calc].

### Cygnus X-1

* **Ephemeris** (Brocksopp et al. 1999a, as adopted by Orosz et al. 2011, ApJ 742, 84, arXiv:1106.3689, Eq. 1) [src]: Min I = JD 2441163.529(±0.009) + 5.599829(±0.000016) E. "Min I is the time of the inferior conjunction of the O-star", i.e. the O star is nearest us and the BH is at **superior conjunction** (behind the star, phase 0 of the X-ray dips). The paper writes "JD", not HJD.
  Propagated: cycle 3607 gives a conjunction at JD 2461362.112 (2026-11-17.6). The accumulated period error is ±0.058 d [calc].
* **e and ω**: Orosz 2011 (Table 2) fits e = 0.018 ± 0.003 and ω = 307.6 ± 5.3° in the light-curve plus RV fit (ELC code). Miller-Jones 2021 refits e = 0.0189 (0.0163–0.0217) and ω = 306.6° (300.3–313.1), using the prior ω_BH = 127.6 ± 5.3° (= 307.6 − 180) [src]. So **ω = 306.6° is the O star's orbit** (the BH's is ω + 180°). Neither paper gives a periastron time.
* **Derived periastron time** [calc]: at the star's inferior conjunction the star is nearest us, so u = 270° and ν = −36.6°. That gives M = −35.32° and t_conj − T_p = −0.550 d.
  So T_p = Min I + 0.550 d, e.g. **T_p = JD 2441164.079** at the same epoch, or **JD 2461362.662** in the current cycle. Uncertainty: ±0.08 d from ω, ±0.06 d from P; e is tiny, so a circular orbit is fine for display.
* **Sky orientation (Miller-Jones 2021)** [src]: i = 27.51° (+0.77/−0.57). The motion on the sky is clockwise, so i = 153.0 ± 0.8° in the astrometric convention. Ω uses a Gaussian prior of 64 ± 1°, i.e. it assumes the jet (PA −26°) is perpendicular to the orbit. With a uniform prior the data give Ω = 95 ± 18°. a_star = 0.0838 AU and a_BH = 0.160 AU. The reference epoch of the astrometric fit is MJD 56198.0. I did not verify whether MJ21's Ω follows the "star recedes" node convention [unverified]. Use (i = 153°, Ω = 64°, ω_star = 306.6°) with the formulas above, and flag the node choice.

```json
{
  "orbital_elements_for_placement": {
    "conventions": {
      "Omega": "PA of ascending node, from north through east; ascending = node where the STAR recedes (RV>0) for RV-resolved fits",
      "omega": "argument of periastron of the luminous star (= photocentre for a dark companion)",
      "incl": "i>90 deg = clockwise on sky",
      "axes_formula": "north=r(cosO cos u - sinO sin u cos i); east=r(sinO cos u + cosO sin u cos i); away=r sin u sin i; u=omega+nu",
      "J2016_jd": 2457389.0
    },
    "gaia_bh1": {"P_d": 185.59, "e": 0.451, "i_deg": 126.6, "Omega_deg": 97.8, "omega_star_deg": 12.8,
                 "a_rel_au": 1.40, "a0_mas": 2.67, "Tp_jd": 2457387.9, "Tp_jd_err": 0.7, "Tp_rv_only_jd": 2459800.8,
                 "source": "El-Badry+2023a Table 1 joint fit; Tp quoted as JD-2457389 = -1.1"},
    "gaia_bh2": {"P_d": 1276.7, "e": 0.5176, "i_deg": 34.87, "Omega_deg": 266.9, "omega_star_deg": 130.9,
                 "a_rel_au": 4.96, "a0_mas": 3.719, "Tp_jd": 2457438.3, "Tp_jd_err": 1.4,
                 "source": "El-Badry+2023b Table 2 joint fit; Tp quoted as JD-2457389 = 49.3"},
    "gaia_bh3": {"P_d": 4253.1, "P_err_d": 98.5, "e": 0.7291, "i_deg": 110.580, "Omega_deg": 136.236, "omega_star_deg": 77.34,
                 "a_star_au": 16.17, "a_rel_au": 16.5, "a0_mas": 27.39, "Tp_jd_tcb": 2458177.39, "Tp_jd_err": 0.88,
                 "Tp_year": 2018.158, "Tp_minus_J2016_d": 788.39,
                 "source": "Gaia Collab. Panuzzo+2024 Table 2 combined astrometric+RV solution"},
    "cyg_x1": {"P_d": 5.599829, "P_err_d": 0.000016, "T_inf_conj_star_jd": 2441163.529, "T_inf_conj_star_err_d": 0.009,
               "T0_meaning": "inferior conjunction of the O star = superior conjunction of the BH",
               "e": 0.0189, "omega_star_deg": 306.6, "omega_bh_deg": 126.6,
               "Tp_jd_derived": 2441164.079, "Tp_jd_recent": 2461362.662, "conj_jd_recent": 2461362.112,
               "i_deg_astrometric": 153.0, "i_deg": 27.51, "Omega_deg": 64,
               "Omega_note": "prior assuming jet PA -26 deg is perpendicular; uniform prior gives 95+-18",
               "a_star_au": 0.0838, "a_bh_au": 0.160, "a_rel_au": 0.244,
               "source": "Brocksopp+1999 ephemeris via Orosz+2011 Eq.1; e, omega, i, Omega from Miller-Jones+2021; Tp derived here"}
  }
}
```
