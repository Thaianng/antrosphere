# True colours of Solar System bodies: research notes

Data file: `tests/true_colors.json` (41 entries). It is rebuilt by
`source/colors_dl/build_true_colors.py`, which reads only the files downloaded into
`source/colors_dl/` (that folder is not committed). Run it with `python -I build_true_colors.py`.

Trust labels: **[src]** I read the number in the source during this research. **[calc]** I computed it from
sourced data. **[summary]** The number came only from a search-engine summary. **[unverified]** The number is from memory or is my
own assumption. In the JSON, `trust` describes the weakest input that went into that body's colour.

## 1. Conventions and pipeline

* **Output:** linear sRGB with D65 primaries and white, scaled so that Y = 0.2126R + 0.7152G + 0.0722B = 1.
  * `abs` is the reflectance times the solar spectrum. A grey body comes out as **[1.0975, 0.9768, 0.9432]**, which is the
    Sun's own colour from the ASTM spectrum. As a check, a 5772 K blackbody through this code gives [1.1126, 0.9753, 0.9129]. The brief's
    reference value is [1.110, 0.976, 0.912], so the pipeline agrees to 0.3%.
  * `rel_sun` is the reflectance under an equal-energy illuminant, white-balanced so that a grey body gives [1,1,1]. Use it while
    the renderer lights bodies with white sunlight. If the renderer later tints sunlight with the Sun's own colour, use `abs` instead.
* **Colour-matching functions:** CIE 1931 2°, 1 nm, 360–830 nm, from cvrl.org `ciexyz31_1.csv` [src file].
* **Solar spectrum:** ASTM G173-03 extraterrestrial column (Gueymard 2004 composite, SMARTS 2.9.2; I used the copy in pvlib's
  `ASTMG173.csv`). It is a measured composite, not a blackbody.
* **XYZ → linear sRGB:** the IEC 61966-2-1 D65 matrix. No body fell outside the gamut, so no desaturation was needed. The code
  would desaturate toward white at constant Y if one did.
* **Spectra:** resampled to 1 nm by linear interpolation. Beyond the ends of the data they are held flat, except where a
  body's note says "extended". In that case the first 40 nm of slope is continued toward 360 nm, because red objects keep
  getting darker into the UV.
* **Band data (method "colour-index"):** I fit a smooth reflectance curve, piecewise-linear on 20 nm nodes with a
  second-difference penalty, so that its solar-weighted, photon-counting band averages equal the measured band values. The filter
  curves are Bessell U, B, V, Rc, Ic and SDSS u, g, r, i, z from the SVO filter profile service. Colour indices are first turned
  into band reflectance ratios using solar U−B 0.166, B−V 0.653, V−Rc 0.356 (Ramírez et al. 2012 [unverified]; the B−V and V−R
  values match the brief).
  * **Validation (`explore2.py`):** I took the true spectra of Jupiter, Saturn, Neptune, Titan, Mars, Io, Mercury, Pluto and
    Europa, reduced each to its own band values, and refit. With UBVRI the method reproduces the spectrum's rel_sun within
    **1–3% per channel**, and up to 5% in B for Saturn and Mars. With **B, V, R only** the error grows to **≤10%** (Mars,
    Neptune). Colour-index entries built from B−V alone carry this larger error.
* **Cross-check fields:** every body has `synthetic_B_minus_V`, computed from its curve. Bodies whose input spectrum is an
  absolute albedo also have `p_v_from_spectrum`.

Scripts in `source/colors_dl/`:

| Script | What it does |
|---|---|
| `colorlib.py` | Colour-matching functions, solar spectrum, conversion matrix, band fit |
| `mallama_bands.py` | Mallama 2017 Table 7 |
| `moon_rolo.py` | ROLO model of the Moon |
| `build_true_colors.py` | Builds the JSON |
| `explore1.py`, `explore2.py` | First look at the data, and validation of the band fit |
| `pdftxt.py`, `xlsx.py` | Readers for PDF and xlsx files (pypdf is installed locally in `pylib/`) |

Downloaded data:

| Folder | Contents |
|---|---|
| `karkoschka/` | Karkoschka 1994 spectra |
| `madden/` | Madden & Kaltenegger 2018 catalog |
| `rolo/` | ROLO coefficients |
| `gaia/` | Gaia DR3 TAP query result |
| `sbn/` | DeMeo class means |
| `filters/` | Filter curves |
| `papers/` | PDFs and extracted text: Mallama 2017, Filacchione 2012 and 2013, Tinaut-Ruano 2023, Mayorga 2020, Payne 2025, Cruikshank 1982, Wargnier 2025 |

## 2. Per body

### Giant planets and Titan: Karkoschka 1994 full-disk albedo, 300–1000 nm [calc]
* **Source:** Karkoschka 1994, Icarus 111, 174. The tables are hosted by the PDS Atmospheres node at
  `atmos.nmsu.edu/planetary_datasets/infrared{jupiter,saturn,uranus,neptune,titan}.txt`. They have 1755 rows each at 0.4 nm, with
  full-disk albedo near opposition (phase about 6° for Jupiter and Saturn).
* **Cross-check against Mallama et al. 2017 Table 7 [src]:** I fitted the UBVRI/ugriz band albedos for the same planets
  (`mallama_bands.py`).
  * Jupiter: rel_sun [1.02–1.03, 1.01, 0.81–0.84]; Karkoschka gives [1.019, 1.013, 0.820]. **Agrees.**
  * Saturn: Mallama gives [1.15–1.32, …, 0.64–0.70]; Karkoschka gives [1.129, 0.996, 0.662]. Mallama's own JC and Sloan sets
    disagree at the 10% level for Saturn.
  * Uranus and Neptune agree to about 5–10% in R.
* **Synthetic B−V:** Jupiter 0.861, Saturn 1.068, Neptune 0.390 [calc]. Mallama's photometric values are 0.86, 1.07 and 0.41 [src],
  which is excellent agreement. For Uranus, 0.551 here against 0.50 in Mallama.
* **Saturn:** Karkoschka's value is for the globe; p(550) = 0.478, against Mallama's ring-free globe p_V = 0.499 [src]. Seasonal hemisphere
  changes, such as the blue northern winter hemisphere in 2008–2017, shift it by a few percent.
* **Uranus and Neptune pitfall:** Voyager 2's Neptune images were contrast-stretched, so the planet looked too blue. Irwin et al.
  2024 (MNRAS 527, 11521) [summary]: both planets are a similar pale greenish blue; Uranus is less blue because of thicker aerosol;
  the gap is largest at the solstices; and Uranus's disc colour cycles with season. The Karkoschka spectra are from 1993, eight
  years after Uranus's southern solstice.
* **Titan:** this is the haze disc. rel_sun is [1.249, 0.973, 0.531], an orange-tan. Synthetic B−V is 1.23.
* **Independent check:** Payne et al. 2025 (PSJ, arXiv:2508.13368) Table 10 gives eye-filter RGB, not sRGB, normalised to the maximum
  channel [src]: Jupiter 0.99/1/0.87, Saturn 1/0.98/0.71, Titan 1/0.94/0.58, Uranus 0.82/0.90/1, Neptune 0.71/0.70/1. These have the same
  ordering and similar ratios to my `abs` values.

### Mercury: MESSENGER MASCS spectrum [calc]
* **Source:** Izenberg et al. 2014 global mean, as digitised by Mallama et al. 2017 and distributed in the Madden & Kaltenegger 2018
  catalog (zenodo 3930987).
* **Phase:** the MASCS geometry is phase 45°, so the spectrum is somewhat phase-reddened compared with opposition.
* **Comparison:** the Mallama Table 7 band fit is redder (rel_sun B 0.70–0.78, against 0.82 here). Synthetic B−V is 0.85, against
  Mallama's synthetic 0.97 [src, Table 3]. Payne 2025 gives eye-RGB 1/0.98/0.87 and B−V 0.86 [src].
* **Uncertainty:** about ±4% in R and ±8% in B. Mercury is a brownish grey, a little less red than the Moon.

### Venus: band albedos [calc], the least certain planet
* **Data:** Mallama 2017 Table 7, photometric bands only: U, B, V, u′, g′, r′, i′. I left out Rc and Ic because Mallama derived them
  synthetically from MASCS and they are inconsistent with the rest.
* **Result:** rel_sun [1.054, 0.986, 0.980]; synthetic B−V 0.71 (Mallama's photometric value is 0.70 [src]).
* **Conflict:** older work gives B−V ≈ 0.82 [unverified], and Payne 2025 gives 0.92 [src], from a composite spectrum. Using
  those values in the fit gives rel_sun about [1.04–1.07, 1.00, 0.76–0.85].
* **Recommendation:** treat Venus as white with a faint cream tint. If you want a more saturated look, B ≈ 0.85 is a defensible
  middle value.

### Earth: EPOXI whole-disk bands [calc]
* **Data:** Mallama 2017 Table 7, which comes from EPOXI/Deep Impact (Livengood et al. 2011) [src]. I fitted UBVRcIc and ugriz together.
* **Result:** rel_sun [0.845, 1.026, 1.201]; p_V 0.434 matches Mallama's 0.434. B−V is 0.47.
* **Pitfalls:** EPOXI imaged Earth at 57–75° phase. Mallama normalised to phase 0 with a grey phase curve, so the Rayleigh blue may
  be slightly overstated at full phase. The JC-only and Sloan-only fits differ by about 5% in B.
* **Not done:** no cloud-free surface colour. I found no disc-integrated cloud-free spectrum, and the Madden "Earth" file is a
  noisy earthshine spectrum that starts at 450 nm.

### Moon: ROLO model [calc]
* **Source:** Kieffer & Stone 2005 (AJ 129, 2887) disk-reflectance model, 32 bands. The coefficients are the original K&S table as
  shipped in `rimopy/data/coefficients.csv`; the c and p constants come from `rimopy/coefficients.py`.
* **Method:** evaluated at phase 7° with libration 0. I smoothed with a cubic in ln(r), dropping the 764 nm and 928–942 nm
  atmospheric bands.
* **Phase reddening, synthetic B−V [calc]:** 0.870 at 2°, 0.883 at 7°, 0.900 at 15°, 0.919 at 30°, 0.945 at 60°, 0.960 at 90°.
  The literature full-Moon value is about 0.92 [unverified].
* **Uncertainty:** about 3%. Interpolating the raw bands linearly instead of with the cubic gives R +3%.
* **Rejected:** the Lundock et al. 2009 Moon spectrum in the Madden catalog. It starts at 450 nm and comes out blue.

### Mars: McCord integral-disk spectrum [calc]
* **Source:** McCord & Adams 1969 / McCord & Westphal 1971 integral-disk geometric albedo, 0.32–2.5 µm, from the Madden catalog.
  It covers mostly the bright regions and is averaged over seasons.
* **Result:** rel_sun [1.527, 0.899, 0.447]; synthetic B−V 1.347, against Mallama's photometric 1.36 [src].
* **Cross-check:** the Mallama band fits give [1.44–1.48, 0.91–0.93, 0.42–0.45].
* **Pitfalls:** spacecraft maps of Mars are usually over-saturated. Global dust storms brighten the planet by about 15% and redden it.

### Galilean satellites: telescopic spectra combined with Cassini ISS [calc]
* **Spectra:** Madden catalog files. Io is Fanale et al. 1974. Europa (trailing), Ganymede (leading) and Callisto (leading) are
  Spencer et al. 1995.
* **Cassini ISS:** Mayorga et al. 2020 (AJ 160, 238; arXiv:2009.05467) Table 5 gives whole-disc, all-longitude geometric albedos at
  zero phase [src]:

  | Moon | VIO 420 nm | GRN 568 nm | RED 647 nm |
  |---|---|---|---|
  | Io | 0.341 | 0.621 | 0.670 |
  | Europa | 0.554 | 0.661 | 0.671 |
  | Ganymede | 0.370 | 0.428 | 0.433 |
  | Callisto | 0.149 | 0.183 | 0.183 |

* **Disagreement:** the ground spectra and the ISS ratios differ by 5–10% at 420 nm. ISS makes Io redder in the violet and the
  icy moons less red; part of that is hemisphere choice. I used half of the tilt needed to match ISS (in log space), with Gaussian
  stand-ins for the WAC filters [my approximation].
* **Bracketing values:** each note gives both extremes, the spectrum alone and the full ISS match.
* **B−V comparison:** synthetic B−V is Io 1.01, Europa 0.83, Ganymede 0.79, Callisto 0.84. Classic UBV values, which I remember as
  1.17 / 0.87 / 0.83 / 0.86 [unverified], are redder. For Io they would give rel_sun ≈ [1.13, 1.00, 0.59].
* **Io pitfall:** Io's colour depends strongly on wavelength because of the sulphur absorption edge below about 500 nm. Galileo and
  Voyager colour composites are heavily enhanced.

### Saturn's icy moons, Iapetus and rings: Cassini VIMS visible slopes [calc from src slopes]
* **Source:** Filacchione et al. 2012 (Icarus 220, 1064; arXiv:1203.6230) and 2013 (ApJ 766, 76; arXiv:1301.6611).
  * S1 = (R.55 − R.35)/(0.2 µm·R.55) and S2 = (R.95 − R.55)/(0.4 µm·R.55), both normalised at 0.55 µm and given in /µm [src definitions].
  * Each body's reflectance is modelled as two straight lines through 350, 550 and 950 nm.
* **Values [src], with the value I used marked:**

  | Body | S1 (/µm) | S2 (/µm) | Notes |
  |---|---|---|---|
  | Mimas | 0.35–1.4 | −0.25 to 0.1 | Used the middle: 0.8 and −0.05 |
  | Tethys | 1.0 | 0.0 | |
  | Dione | 1.1 | −0.15 | |
  | Rhea | ≈1.5 | about 0 | S1 ≈1.5 near zero phase; range 1.2–2.2 |
  | Iapetus leading | 0.1–0.9 | 0.4 | Used 0.9 (low phase); S2 at 20–40° phase |
  | Iapetus trailing | ≈0.85 | ≈0.0 | |
  | A and B rings | 2.8–3.8 | 0.0–0.1 | B ring higher; used A = 3.0 and B = 3.5, with S2 = 0.05; at 30° phase |

* **Enceladus:** uses the actual VIMS disc spectrum from the Madden catalog. Its slope (S1 ≈ 0.14) is consistent with Filacchione.
* **Pitfalls:**
  * The two-line model is crude below 450 nm, where real spectra curve. This matters most for the rings, so treat their B channel
    as ±10%.
  * Ring colour gets redder with phase angle (S1 reaches 4.0 at 135°).
  * Slopes also depend on phase; the values here are for roughly 20–40° phase.
  * The `iapetus` entry is an albedo-weighted mix of the two hemispheres (0.04 and 0.5 [unverified]), so the bright side dominates.
    For a textured globe, use `iapetus_leading` and `iapetus_trailing`.
* **Rejected:** the Madden catalog's Rhea and Dione spectra (Lundock 2009). They start at 450 nm and are noisy.

### Uranian satellites: UBV [calc / unverified]
* **Titania and Oberon:** U−B and B−V from Degewij et al. 1980, as tabulated in Cruikshank 1982 (Satellites of Uranus,
  IAU Colloq.) Table III [src]: Titania 0.28 / 0.68, Oberon 0.22 / 0.69. Harris 1961 gives 0.25 / 0.62 and 0.24 / 0.65.
* **Ariel, Umbriel, Miranda:** I found no UBV values. These entries are neutral grey by assumption: B−V 0.66–0.68 ± 0.03, U−B 0.25
  [unverified].
* **Qualitative support:** Reitsema et al. 1978, via Cruikshank [src], put Umbriel, Titania and Miranda in one group and Ariel and
  Oberon in a slightly less red group. Buratti & Mosher 1991 [summary] found the satellites get redder with distance from Uranus.
* **All five:** V−R is set to solar (assumption).
* **Better source, not retrieved:** Karkoschka 2001 (Icarus 151, 51) has HST albedos in up to 25 filters.

### Neptune and Pluto systems
* **Triton [summary]:** B−V 0.70 ± 0.01 from HST (Pascu et al.), with the red side assumed neutral. Triton's colour varies over
  time (Hicks & Buratti 2004; Buratti et al. 2011).
* **Pluto [calc]:** Lorenzi et al. 2016 (A&A 585, A131) spectrum, 0.41–0.93 µm, joined to Protopapa's near-IR data, from the Madden
  catalog. I extended it below 410 nm.
  * Synthetic B−V is 0.98. Buie et al. measured 0.87 in 1997 and 0.954 in 2010 [summary]: Pluto has been reddening.
  * New Horizons colour images are enhanced; the disc average is a pale orange-tan.
* **Charon [summary]:** B−V 0.71 (Buie, Tholen & Wasserman 1997) and 0.7315 (Buie et al. 2010); I used 0.72. The red side is assumed
  neutral, and the red polar cap is not included.

### Asteroids
* **Ceres, Vesta, Pallas, Eros [calc]:** Gaia DR3 `sso_reflectance_spectrum`, 16 bands from 374 to 1034 nm, fetched by TAP query.
  * I applied the Tinaut-Ruano et al. 2023 (A&A, arXiv:2301.02157) blue-end corrections of 1.07, 1.05, 1.02 and 1.01 at 374, 418,
    462 and 506 nm [src]. These remove the known artificial near-UV reddening in DR3.
  * I dropped flagged points and the 638 nm band.
  * Synthetic B−V: Ceres 0.70, Vesta 0.75, Pallas 0.66, Eros 0.86.
* **Bennu [summary]:** OSIRIS-REx MapCam global slope of about −1%/100 nm over 0.44–0.89 µm (DellaGiustina et al. 2020; EPSC2020-481),
  modelled as a straight line. The colour is neutral dark grey.
* **Apophis [calc, proxy]:** DeMeo et al. 2009 Sq class mean, which starts at 450 nm, so I extended it into the UV. The Sq class for
  Apophis (Binzel et al. 2009; Reddy et al. 2018) is [unverified].
* **Phobos and Deimos [calc, proxy]:** I found no disc-integrated visible spectrum. Deimos uses the DeMeo D class mean, and Phobos
  the mean of D and T. Both are extended into the UV.
  * Wargnier et al. 2025 (A&A 703, A289) [src abstract]: geometric albedo 7.4% for Deimos against 7.1% for Phobos, and Deimos is
    slightly brighter in blue and green.
  * Phobos has a red unit and a bluer unit around Stickney.
  * Low certainty: about ±8%.

### Comets
* **67P/Churyumov–Gerasimenko [summary]:** Rosetta OSIRIS results from Fornasier et al. 2015 (A&A 583, A30).
  * The disc-averaged slope is 11%/100 nm at 1.3° phase and 16%/100 nm at 54°, with p = 0.065 at 649 nm.
  * Modelled as a straight line of 11%/100 nm normalised at 535 nm. The result is a dark brownish grey.
* **Halley:** omitted. I found no disc-integrated colour I could source during this research; Giotto's camera saw a very dark,
  roughly neutral-to-reddish nucleus [unverified]. If an entry is needed, use `comet_67p`.

## 3. General pitfalls
* **Phase reddening:** most regoliths get redder with phase angle. The Moon goes from B−V 0.87 to 0.96 between 2° and 90°;
  67P's slope goes from 11 to 16%/100 nm. The values here are near-opposition values unless the note says otherwise (Mercury 45°;
  Saturn system 20–40°).
* **Hemispheres:** Iapetus, Europa (leading/trailing), the Uranian satellites (leading side 2–23% redder, per Buratti & Mosher 1991
  [summary]) and Phobos (red and blue units) have hemispheric differences that a single disc colour cannot capture.
* **Season and time:** Uranus, Neptune, Saturn's hemispheres, Pluto (reddened from 1997 to 2010) and Triton all change colour
  over years.
* **Mission imagery:** Voyager's Neptune, enhanced-colour Pluto, Io composites and Mars maps are all more saturated than the real
  disc. The numbers here are deliberately "dull"; that is the true appearance.
