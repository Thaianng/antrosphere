# MARINER 4 (Mariner IV, flight spacecraft MC-3) — FACTS (teardown page + ~75 s film)

Research date 01/12/2026. Every number has a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate, or found only in a secondary source / a garbled OCR table and not confirmed (reason given), **[!]** sources conflict (all values listed, with the one to use). **MODEL** = no source gives it; the value is a modelling choice and must not appear on screen as a fact.
Units: the JPL reports use inches/lb; 1 in = 0.0254 m, 1 lb = 0.4536 kg, 1 mile = 1.6093 km. Times are **GMT = UTC**. JPL was on **PDT = UTC − 7** in July 1965 (check: picture recording began 00:18 GMT and Goldstone saw it 12 min later "at 5:30 p.m., July 14, California time" [S] [EP39]). NSSDCA quotes US times as "EST" (UTC − 5). Vietnamese captions can use **giờ Việt Nam hiện nay (UTC+7)** [D]; do not claim it was the clock time in Hanoi in 1965.
Identity: Mariner Mars 1964 built three spacecraft; **MC-2 flew as Mariner 3** (5 Nov 1964, shroud did not separate), **MC-3 flew as Mariner 4**, MC-4 was the spare [S] [TR740] (chronology and Table "Mariner IV / MC-3 / Agena 6932").

## Sources (short keys)

| Key | Source |
| --- | --- |
| [NSSDC] | NASA NSSDCA Master Catalog, Mariner 4, 1964-077A (read): https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1964-077A |
| [TR740] | JPL Technical Report 32-740, *Mariner Mars 1964 Project Report: Mission and Spacecraft Development, Vol. I* (1 Mar 1965), §B "Spacecraft Mechanical Configuration" and Table 48 weights (PDF text read): https://ntrs.nasa.gov/citations/19660019455 |
| [TR881] | JPL TR 32-881, *Mariner Mars 1964 Project Report: Mission Operations* (15 Jun 1966), trajectory and encounter (read): https://ntrs.nasa.gov/api/citations/19660026657/downloads/19660026657.pdf |
| [TR882] | JPL TR 32-882, *Spacecraft Performance and Analysis* (15 Feb 1967) (searched: −Z to Sun, burn time, 1967 plans): https://ntrs.nasa.gov/api/citations/19670009296/downloads/19670009296.pdf |
| [TR813] | JPL TR 32-813, *Mariner-Mars Science Subsystem* (Schutz et al.), incl. spacecraft summary and Allen & Mulling, TV subsystem (read): https://ntrs.nasa.gov/api/citations/19660027016/downloads/19660027016.pdf |
| [KLIORE] | A.J. Kliore, D.L. Cain, G.S. Levy, V.R. Eshleman, G. Fjeldbo, F.D. Drake, "Preliminary Results of the Mariner IV Occultation Measurement of the Atmosphere of Mars" (JPL, 1965; the peer-reviewed version is *Science* 149, 1243, 1965, not read) (PDF read): https://ntrs.nasa.gov/api/citations/19660022187/downloads/19660022187.pdf |
| [EP39] | NASA EP-39 / JPL, *Report from Mars: Mariner IV 1964–1965* (1966), encounter narrative, results, "Log of Mariner IV" (PDF read; the log table's columns are scrambled by OCR) : https://ntrs.nasa.gov/api/citations/19660013521/downloads/19660013521.pdf |
| [TM229] | JPL TM 33-229, *To Mars: The Odyssey of Mariner IV* (1965, pre-encounter) (read): https://ntrs.nasa.gov/api/citations/19650018349/downloads/19650018349.pdf |
| [PJ] | NASA Photojournal PIA14033 "First TV Image of Mars (Hand Colored)" (read): https://science.nasa.gov/photojournal/first-tv-image-of-mars-hand-colored |
| [CIT] | Caltech Magazine, "A Planet Painted by Hand" (2021) (read): https://magazine.caltech.edu/post/mars-first-photo-jpl |
| Not read | Leighton et al., "Mariner IV Photography of Mars: Initial Results", *Science* 149, 627 (1965); Kliore et al. *Science* 149, 1243 (1965); NASA SP-139 final project report; JPL TR 32-883 (science results). Crater counts below come from [EP39], which summarises Leighton's results. |

## 0. Geometry frame and build sheet

### 0a. Axes

- **Spacecraft roll axis = Z.** **−Z points to the Sun** [S] [TR882] (encounter-geometry figure labelled "−z (TO SUN)"). The **"top"** of the octagon is the **sunward** side: solar panels hinge at the top, the low-gain antenna rises from the top, the primary Sun sensors sit "atop pedestals" on the sunlit side [S] [TR740]. The **"bottom"** (+Z) faces away from the Sun: Canopus sensor "at the bottom of the spacecraft to minimize Sun illumination", scan platform "at the bottom center" [S] [TR740].
- **X and Y** lie in the plane of the octagon; two solar panels lie along **±X** (each carries **4 jets**: roll and yaw) and two along **±Y** (**2 jets** each: pitch) [S] [TR740]. 4 × 2 + 2 × 2 = **12 jets** [D] = NSSDC's "12 cold nitrogen gas jets" ✓.
- **Bays I–VIII** around the octagon; panels attach at **Bays I, III, V, VII**; the midcourse motor is in **Bay VIII**, between two panels; Canopus sensor under **Bay VIII**; Sun-sensor pedestals on **Bays II and VI**; Earth detector on the side of the Bay VI pedestal [S] [TR740]. Bay numbering direction and which bay faces +X: **MODEL** (put Bay I on +X, numbering counter-clockwise seen from the Sun).
- **three.js mapping**: three.js +Y = spacecraft **−Z** (Sun, "up"); three.js +X = spacecraft +X; three.js +Z = spacecraft +Y. Right-handed check [D]: X₃ × Y₃ = X × (−Z) = +Y = Z₃ ✓. Origin: centre of the octagon's **bottom ring**.
- Launch attitude: spacecraft sat on the Agena with its bottom ring on a conical adapter (feet at the 8 corners, V-band, 4 push-off springs) and the panels folded up near-vertical over it [S] [TR740].

### 0b. Bus and appendages (build to these)

| Part | Value | Tag / source |
| --- | --- | --- |
| Launch mass | **574.74 lb = 260.7 kg** ("corrected weight at launch", MC-3) [S] [TR740] Table 48; NSSDC **260.68 kg** ✓; [TR813] "575 lb" | [S] |
| Overall height | **9.5 ft ≈ 2.89 m** ([TR813] "9½ ft tall", OCR "9%") ; NSSDC **289 cm** | [S] |
| Span (deployed, tip to tip) | **22 ft 7½ in = 6.896 m** [S] [TR813] / [D]; NSSDC **688 cm** [!] (use **6.9 m**) |
| Octagon (bus) | **magnesium** primary structure [S] [NSSDC]; **≈18 in (0.457 m) high, 54.5 in (1.384 m) across the points** [S] [TR740] |
| Octagon across flats | 54.5 × cos 22.5° = **50.35 in = 1.279 m** [D]. **[!]** NSSDC "127 cm across the diagonal" = this flat-to-flat value. **Model: 1.384 m across corners, 1.279 m across flats, side length 0.53 m [D: 1.384 × sin 22.5°]** |
| Bay contents | 7 bays of electronics (6 standard chassis of 6 × 6 in subchassis + 1 with the **battery** inboard and **power regulator** outboard); 8th bay = **midcourse propulsion** [S] [TR740]. Fig. labels: Bay I power, data encoder & command, RF communications & video storage (tape), CC&S, attitude control, science & data automation [S] [TR740]/[TR813] figs (bay assignment MODEL) |
| Thermal | **louvers on six bays**; flexible **blankets on top and bottom**; **rigid polished aluminium shields** on the sides without louvers [S] [TR740] |
| **Solar panels** | **4**, each **71.4 × 35.5 in = 1.814 × 0.902 m** [S] [TR740]; NSSDC "176 × 90 cm" [!] (use TR740); total **70 ft² = 6.5 m²** [S] (4 × 1.814 × 0.902 = 6.55 m² [D]) |
| Panel cells | **28,224** solar cells [S] [NSSDC], [TR813] |
| Panel mounting | hinged at the **top of the octagon**, 2 points each (clevis + monoball); stowed folded up near-vertical, tips **0.6 in** inboard of vertical; released by pin-pullers and swung **≈90°** by torsion springs to lie **normal to the Sun line**; latched to a "cruise damper" [S] [TR740] |
| Panel layout | long side radial; width 0.902 m tangential, centred on the bay face [S for bay; layout MODEL] |
| **Solar pressure vanes** | at the **tip of each panel**, attached to the gas-jet manifold; folded along the back of the panel for launch; springs erect them to **35° to the panel plane**; **7 ft² = 0.650 m²** each [S] [TR740]; NSSDC 0.65 m² ✓. Driven by an actuator, with a bimetal strip for damping [S] |
| Vane shape | inboard edge **tapered away** from the panel end (clear of jet exhaust) [S]. Size MODEL from the span: 6.896 − (1.279 + 2 × 1.814) = **1.99 m** → ≈**1.0 m** radial reach per vane beyond the panel tip [D]; **MODEL trapezoid 1.0 m long × 0.80 m outer / 0.50 m inner width (0.65 m²)**, hinged at the tip, tilted 35° |
| **High-gain antenna** | **elliptical** paraboloid sector, **46 × 21 in = 1.168 × 0.533 m**, on-axis fed, **fixed**; on a support truss to the superstructure at 3 points; axis **38° from the roll axis**; clock angle **259°** (in the X-Y plane, from the Canopus sensor optical axis); fixed so it points at Earth at Mars arrival; "nests among the panels" [S] [TR740], [TR813] |
| HGA position | MODEL: dish centre **0.45 m** off-axis (on the 259° clock line), **0.55 m above the octagon top**; the 38° tilt leans the beam toward the sunward hemisphere [D: Earth was on the sunlit side of the sky as seen from Mariner; check against the 1965 geometry before rendering] |
| **Low-gain antenna** | **4-in (0.102 m) thin-wall aluminium tube**, **88 in = 2.235 m** long, parallel to the roll axis on top of the spacecraft; tube = waveguide + mast; top crimped into a **cruciform** aperture with a **7-in (0.178 m) ground plane**; braced at ~¼ height by **2 damped struts ~90° apart** (one to an octagon corner, one to the superstructure ring) [S] [TR740]; NSSDC "223.5 cm mast" ✓ |
| LGA position | "as near the spacecraft roll axis as practical" [S]; MODEL offset **0.20 m** from the axis |
| Height check | 0.457 (octagon) + 2.235 (LGA) = 2.69 m; + scan platform/camera below ≈0.2 m = **≈2.89 m** ✓ [D] |
| **Scan platform** | at the **bottom centre**; carries the TV camera, wide-angle acquisition sensor, narrow-angle Mars gate and a thermal simulator; instruments set **120° from the −Z axis** (i.e. 60° from the anti-Sun axis, 30° below the panel plane [D]); driven through a tube up the spacecraft centre by an actuator on top; scans **180°** in roll [S] [TR740] |
| **TV camera** | single **vidicon** (GEC, electrostatic, selenium target, tube No. 1343-010), **Cassegrain f/8, 12 in (305 mm) focal length**, beryllium primary **1.62 in (41 mm)**, field **1.05° × 1.05°**; raster 0.22 × 0.22 in; **200 lines × 200 elements, 6 bits (64 levels)**; exposure **200 ms** nominal; shutter disk with **4 filters** (2 blue-green, 2 orange-red) alternating; one picture every **48 s**, read out in **24 s**; camera head **≈3.5 lb**; TV subsystem **11.28 lb, 8.0 W** [S] [TR813] |
| Camera MODEL | barrel Ø 0.10 m × 0.35 m, white; Mars-gate and wide-angle sensors as two small black tubes beside it |
| **Magnetometer** | **helium** vector magnetometer, sensor **near the top of the low-gain antenna waveguide** (away from the bus, below the antenna top) [S] [TR740], [TR813] |
| **Ionization chamber + Geiger counter** | argon ion chamber + GM counter, **on the waveguide** for a wide view [S] [TR740] |
| Cosmic-dust detector | penetration + acoustic detectors [S] [TR813]; position MODEL (a flat plate on one bus side) |
| Cosmic-ray telescope | **3 gold-silicon** solid-state detectors, conical acceptance [S] [TR740]; position MODEL (on the bus side, pointing anti-Sun) |
| Trapped-radiation detector | **3 GM** tubes + **1 silicon surface-barrier** detector [S] [TR740]; MODEL on the bus side |
| Solar plasma probe | Faraday collector cup, looks toward the Sun (≈10° from the probe-Sun line) [S] [TR740]; angle [E] ([TR813] Table 1 OCR scrambled) ; MODEL on the sunward rim |
| Science subsystem total | **51.25 lb (23.2 kg)** [S]/[D], **21.56 W** cruise, **37.02 W** at encounter; half of the spacecraft's **34,000** electronic parts [S] [TR813] |
| **Midcourse motor** | **50 lbf (222 N)**, **anhydrous hydrazine** monopropellant with **N₂O₄ as starting fluid**; burns 50 ms to 100 s; **jet vanes** steer the jet ±5°; thrust axis roughly **normal to the roll axis**, through the CG; mounted in Bay VIII; capability for **two** burns (two sets of explosive valves), only one used [S] [TR813], [TR740] |
| Attitude gas | **2 half-systems**, each a **9-in sphere with 2.50 lb N₂**, inside the octagon; plumbing along a panel spar to manifolds **at the panel tips** (X: 4 jets, roll jets canted 21°; Y: 2 jets) [S] [TR740]; gyros: 3 [S] [NSSDC] |
| Sensors | 4 Sun sensors (2 primary on pedestals, 2 secondary underneath), Sun gate (±3°), **Canopus** star sensor, Earth detector, Mars sensors on the platform [S] [TR740], [NSSDC] |
| Adapter | conical transition section on the Agena; spacecraft feet at the **8 corners** [S] [TR740] |

**Colours / materials** (all **[E]**, from archive photos, not from a spec): octagon sides **polished aluminium** shields and bright **louver** blades; top/bottom blankets dark (black/gold multilayer); solar cells **deep blue-violet** on a light grey frame, panel backs light; HGA dish **white/light grey** honeycomb with a dark feed; LGA tube bare aluminium; vanes reflective (aluminised); camera white. No paint spec found.

### 0c. Power, data, radio

| Item | Value | Source |
| --- | --- | --- |
| Solar power | **640 W** near Earth → **310 W** at Mars; demand **260 W** max (manoeuvres), **140 W** in playback [S] [TR813]; NSSDC "310 W at Mars", "nominal power 170 W" | [S] |
| Battery | rechargeable **silver-zinc, 1,200 Wh** | [S] [TR813], [NSSDC] |
| Transmitter | **2,295 MHz** (S-band), **10 W** TWT (7 W cavity amplifier earlier; switched to TWT on **13 Dec 1964**) | [S] [TR813], [NSSDC], [EP39] |
| Receiver | **2,113 MHz**; LGA = command link all mission; HGA used for telemetry from **early March 1965** | [S] [TR813], [EP39] |
| Data rate | **33⅓ bit/s**, switched to **8⅓ bit/s** on **3 Jan 1965** by the CC&S | [S] [TR813], [EP39] |
| Commands | **[!]** 29 direct + 1 quantitative [TR813]; 29 direct + 3 quantitative [NSSDC]; command rate **1 bit/s** [S] [TR813] |
| **Tape recorder** | 2-track **endless loop**, **[!] 330 ft** [TR813] / "300 ft, ¼ in" [EP39]; capacity **5.24 × 10⁶ bits**; records at **10,700 bit/s**, plays back at **8⅓ bit/s** (≈10,000 : 1 [S]); TV data arrive at 83,333 bit/s and are buffered [S] [TR813]; tape speed ≈**13 in/s** recording [S] [EP39] |
| Bits per picture | 200 × 200 × 6 = **240,000 bits** [D] = "240,000 bits per picture" [S] [EP39]; "approximately 250,000 bits" with overhead [S] [TR813] |
| Time per picture | 240,000 / 8.333 = 28,800 s = **8.0 h** [D]; "required **8⅓ hr** for transmission" [S] [TR813]; between pictures **≈2 h** of engineering data [S] [EP39] → **≈10 h per picture cycle** [D]. On screen: "**khoảng 8 giờ cho một bức ảnh**" (or "~10 giờ" including the engineering gaps) |

## 1. Launch and cruise

| UTC | Event | Source |
| --- | --- | --- |
| **28 Nov 1964, 14:22:01.309** (09:22 EST) | Lift-off, **Atlas D 288D / Agena D 6932**, **Launch Complex 12**, Cape Kennedy; azimuth 90.5° | [S] [TR881], [TR740] |
| 14:27:23 | Atlas/Agena separation | [S] [NSSDC] |
| 14:28:14 → 14:30:38 | Agena burn 1 → parking orbit **188 km**, 7.80 km/s | [S] [NSSDC], [TR881] |
| 15:02:53 → 15:04:28 | Agena burn 2 (coast 32.25 min); injection **15:04:27.7** over the Indian Ocean (26.25° S, 68.82° E), 197.2 km, **11.448 km/s** | [S] [NSSDC], [TR881] |
| 15:07:09 | Spacecraft separation | [S] [NSSDC] |
| 15:15:00 | Solar panels deployed, scan platform unlatched | [S] [NSSDC] |
| ≈15:31 | Sun acquired ("16 minutes later") | [S] [NSSDC] |
| 29 Nov | Canopus lock (after repeated wrong-star locks; Canopus sensor problems through December) | [S] [EP39] (time in the log column is OCR-scrambled) |
| Pre-correction miss | **253,800 km**, arrival 17 Jul 01:27 | [S] [TR881] |
| **5 Dec 1964, 16:09:25** | **Midcourse manoeuvre**: −39.16° pitch + 156.06° roll turns, **16.70 m/s** (87 m/s capability), predicted burn **20.06 s**; at 2,022,400 km from Earth; new aim ≈10,000 km from Mars, arrival 15 Jul 01:46 (first attempt 4 Dec aborted, Canopus lost) | [S] [TR881], [TR882], [EP39] |
| 6 Dec 1964 | Plasma probe partly failed **[!]** ([NSSDC] 6 Dec; [EP39] log 5 Dec) | [S] |
| 28 Feb 1965 | Earth overtakes the spacecraft (18.9 million km behind Earth) | [S] [TR881] |
| Feb–Mar 1965 | Ionization chamber/GM failure **[!]** ([NSSDC] "February 1965"; [EP39] "GM tube failed March 3, ion chamber March 17") | [S] |
| 14 Jul 1965, 15:41:49 | Planetary science mode on | [S] [NSSDC] |
| Cruise | **≈7.5 months**, **228 days** to encounter (28 Nov 14:22 → 15 Jul 01:01 = 228 d 10.6 h [D]); path ≈325 million miles (≈523 million km [D]) | [S] [NSSDC], [TR881] fig., [EP39] |

## 2. The Mars flyby (14–15 July 1965)

| UTC (15 Jul) | PDT (14 Jul) | Event | Source |
| --- | --- | --- | --- |
| ≈00:17 | 17:17 | Narrow-angle Mars gate sees Mars **≈43.5 min** before closest approach, at **≈18,000 km** from Mars' centre; tape starts **1 min 12 s** later | [S] [TR881] |
| **00:18:36** | 17:18:36 | **TV picture recording begins** | [S] [NSSDC] ("00:18:36 UT"); [EP39] "0018 15 July GMT" |
| ≈00:43:48 | 17:43:48 | Recording ends after **25 min 12 s** (tape full; part of picture 22 recorded) [D: 00:18:36 + 25:12] | [S] [TR881] |
| **01:00:57–58** | **18:00:57** | **Closest approach** | [S] [NSSDC] 01:00:57; [TR881] 01:00:58.1 |
| 02:19:11 | 19:19:11 | Spacecraft passes behind Mars (event time at the spacecraft) | [S] [TR881], [NSSDC] |
| **02:31:11.2** | 19:31:11 | Signal lost **on Earth** (12 min light time) | [S] [KLIORE] |
| 03:13:04 | 20:13:04 | Spacecraft emerges, after **53 min 53 s** | [S] [TR881] |
| **03:25:08** | 20:25:08 | Signal reappears **on Earth** | [S] [KLIORE] |
| ≈11:43 | 04:43 | Playback begins, **≈8.5 h** after reacquisition | [S] [NSSDC], [EP39] |
| ≈13:00 | 06:00 | First lines of **picture 1** appear on Earth, "a long hour and 8 minutes" after playback start | [S] [EP39]; time [D] |

| Quantity | Value | Source |
| --- | --- | --- |
| Closest approach (altitude) | **9,846 km** above the surface [S] [NSSDC] = **6,118 miles** [S] [EP39] ✓ (6,118 × 1.6093 = 9,846 [D]) |
| Closest approach (from centre) | **13,201 km** [S] [TR881] (pre-encounter prediction 12,322 km; the error came from the AU value and attitude-control forces). **[!]** 13,201 − 9,846 = 3,355 km implied radius vs modern 3,390 km → altitude ≈9,810 km with a modern radius [D]. **Use "≈9.800 km"** |
| Speed at closest approach | **[!]** NSSDC "about 7 km/s relative to Mars"; [EP39] "Mars … going around the Sun more than 11,000 mph (≈4.9 km/s [D]) faster than Mariner"; [TR881] Table 4 (hyperbola) OCR-scrambled. **Do not caption a speed** |
| Distance to Earth | **216 million km** [S] [NSSDC]; "134 million miles" [S] [EP39] = 216 million km [D]; one-way light time **≈12 min** [S] [EP39] |
| Occultation entry | ray tangent at **50.5° S, 177° E** (between Electris and Mare Chronium), **day side**; spacecraft 25,570 km beyond the limb | [S] [KLIORE] |
| Occultation exit | **60° N, 34° W** (Mare Acidalium), **night side**; 39,150 km beyond the limb | [S] [KLIORE] |
| Mars orbit change | spacecraft's orbit tilt 8′ → 2.5°, period **529 → 587 days**; perihelion 147.49 → 165.84 million km | [S] [EP39], [TR881] |

### 2a. The pictures

| Item | Value | Source |
| --- | --- | --- |
| Count | **21 full pictures + 21 lines of a 22nd** | [S] [NSSDC]; [EP39] "21 pictures and a fragment of another" |
| Sequence | one frame every **48 s**, red/green filters alternating, **2 of every 3** recorded → overlapping pairs across the disk | [S] [TR813], [EP39]; check 1,512 s / 48 s × 2/3 = 21 [D] |
| Coverage | **≈1 %** of the surface, from ≈40° N, 170° E to 35° S, 200° E, then to the terminator at 50° S, 255° E | [S] [NSSDC] |
| Ranges | picture 1 at **10,500 miles (16,900 km [D])**, limb of Phlegra, red filter; picture 17 at **7,400 miles (11,900 km [D])** | [S] [EP39] |
| Picture 11 | **75-mile (≈120 km [D]) crater** with a 3-mile crater on its rim, Atlantis region, range 7,800 miles; area ≈170 × 150 miles; "one of the most remarkable scientific photographs of this age" | [S] [EP39] |
| Nominal resolution | **≈5 km** optical-surface resolution at the nominal miss distance | [S] [TR813] |
| Result | **more than 70 craters** (≈3 to 75 miles, ≈5–120 km [D]); Moon-like ancient surface; no canals; some crater floors near the terminator look **frosted** | [S] [EP39] (summary of Leighton et al.) |
| Playback | picture 1 complete about 8 h after its first line [E: EP39 log column scrambled]; first full playback ended ≈24 Jul; **every picture sent twice**; transmission ended **3 Aug 1965** | [S] [NSSDC]; dates [EP39] |

### 2b. The hand-coloured first image

- JPL **Telecommunications Section** staff, too impatient to wait for the processed picture, took the **real-time data translator** printout: **pixel numbers on paper strips**, stuck them **side by side**, made a **colour key** and **hand-coloured the numbers like a paint-by-numbers** picture; the framed result was given to JPL director **William H. Pickering** [S] [PJ], [CIT].
- Photo credit NASA/JPL-Caltech/**Dan Goods**, date 15 Jul 1965 [S] [PJ via search]. Coloured with **pastels** bought from an art store (team lead Richard Grumm) [E] (popular accounts only).
- It shows **picture 1** (the limb) [E: implied by "first TV image"; not stated on the Photojournal page].

### 2c. The occultation experiment (the atmosphere)

| Item | Value | Source |
| --- | --- | --- |
| Method | the **2,295 MHz** signal grazed the limb; refraction changed its phase by ≈30 cycles (atmosphere) and ≈10 cycles (ionosphere) out of ≈3 × 10¹² | [S] [KLIORE] |
| Scale height | **9 ± 1 km** (5-parameter fit 9.4 km) | [S] [KLIORE] |
| Surface refractivity | **3.6 ± 0.2 N-units** | [S] [KLIORE] |
| Temperature | **180 ± 20 K** (pure CO₂); 175 ± 20 K (80 % CO₂ + 20 % Ar) | [S] [KLIORE] |
| **Surface pressure** | **4.1–5.7 mb** (pure CO₂), **4.4–6.0 mb** (80/20); NSSDC **4.1–7.0 mb**; EP39 "4 to 7 millibars (0.4 to 0.7 % of Earth's)". Pre-Mariner estimates were **10–40 mb** from CO₂ bands [KLIORE]; older estimates **25 ± 15 mb**, published values spanning **≈14–200 mb** [EP39] **[!]** use **"4–7 mbar, chưa tới 1 % áp suất Trái Đất"** | [S] |
| Composition | CO₂ the main constituent | [S] [KLIORE] |
| Ionosphere | peak **9 × 10⁴ electrons/cm³** at ≈**80 miles (≈130 km [D])**, day side; undetectable on the night side | [S] [EP39] |
| Magnetic field | no radiation belts; magnetic moment far below Earth's (EP39 value OCR-damaged) | [S]/[E] [EP39] |

## 3. Later life (1965–1967)

| Date (UTC) | Event | Source |
| --- | --- | --- |
| 1 Oct 1965, 22:05:07 | Useful data end, **309.2 million km** from Earth (Earth–spacecraft geometry and power) | [S] [NSSDC] |
| 1966 | Intermittent telemetry re-established | [S] [NSSDC] |
| 1967 | Spacecraft returns toward Earth (closest approach to Earth in **Sept 1967**, per the TR881 orbit plot) | [S] [TR881] fig. 16 label |
| 15 Sep 1967 | **17 dust hits in 15 min** (micrometeoroid shower), attitude disturbed | [E] [NSSDC] (year inferred from context) |
| Oct 1967 | Used for tests in support of **Mariner 5** (Venus) | [S] [NSSDC] |
| 7 Dec 1967 | Attitude-control gas exhausted | [S] [NSSDC] |
| 10–11 Dec 1967 | **83** micrometeoroid hits | [S] [NSSDC] |
| **21 Dec 1967** | Communications terminated; the spacecraft stays in solar orbit | [S] [NSSDC] |
| Totals | **5.2 million bits** returned; mission cost **$83.2 million** | [S] [NSSDC] |

## 4. Vietnamese one-liners (on-screen captions)

1. **"28/11/1964: tên lửa Atlas-Agena phóng Mariner 4 từ mũi Kennedy."** (§1 [S])
2. **"Thân tàu là một hộp tám cạnh bằng magie, rộng 1,38 m, cao 46 cm."** (§0b [S]/[D])
3. **"Bốn tấm pin, mỗi tấm 1,8 × 0,9 m, với 28.224 tế bào quang điện. Sải cánh gần 7 m."** (§0b [S])
4. **"Ở đầu mỗi tấm pin là một cánh buồm nhỏ: ánh nắng đẩy lên nó để giữ thăng bằng cho tàu."** ([TR740] [S])
5. **"Sau 228 ngày bay, ngày 15/7/1965 Mariner 4 lướt qua Sao Hỏa, cách bề mặt khoảng 9.800 km."** ([NSSDC], [TR881] [S]/[D])
6. **"Trong 25 phút, camera chụp 21 bức ảnh, cộng thêm một phần bức thứ 22."** ([NSSDC], [TR881] [S])
7. **"Mỗi ảnh chỉ 200 × 200 điểm, 64 mức xám, ghi vào băng từ."** ([TR813] [S])
8. **"Ở 216 triệu km, tàu gửi về 8⅓ bit mỗi giây: khoảng 8 giờ cho một bức ảnh."** ([NSSDC], [TR813] [S]/[D])
9. **"Không chờ nổi máy tính, các kỹ sư JPL tô màu từng con số bằng tay: bức ảnh cận cảnh đầu tiên của Sao Hỏa."** ([PJ], [CIT] [S])
10. **"Sóng radio đi sát mép hành tinh cho thấy: áp suất bề mặt chỉ 4–7 milibar."** ([KLIORE], [NSSDC] [S])
11. **"Không kênh đào, không thành phố: chỉ có hố va chạm, hơn 70 cái, như Mặt Trăng."** ([EP39] [S])
12. *(spare)* **"Mariner 4 còn liên lạc với Trái Đất tới ngày 21/12/1967."** ([NSSDC] [S])

## 5. Key uncertainties (summary)

- **Octagon size**: 54.5 in across the points [TR740] vs "127 cm across the diagonal" [NSSDC]; resolved as points vs flats [D], but not confirmed by a drawing. Solar panel 1.814 × 0.902 m [TR740] vs 1.76 × 0.90 m [NSSDC]; span 6.896 vs 6.88 m.
- **Vane shape and size** beyond the 0.65 m² area and 35° tilt, **HGA truss geometry and offset**, LGA offset, positions of the dust detector, cosmic-ray telescope, trapped-radiation detector and plasma probe, bay numbering direction: **MODEL**. The HGA tilt direction (toward the sunward hemisphere) is inferred, not read.
- **Closest approach**: 9,846 km altitude [NSSDC/EP39] vs 13,201 km from the centre [TR881] (implies a 3,355 km radius); **flyby speed** conflicts (NSSDC 7 km/s vs other indications) → no speed on screen.
- **Surface pressure** range depends on assumed composition: 4.1–5.7 / 4.4–6.0 mb (preliminary JPL) vs 4.1–7.0 mb (NSSDC, the *Science* paper range, not read).
- **"~10 hours per image"**: the pure data time is ≈8–8⅓ h; ≈10 h includes the 2-h engineering gaps.
- Tape loop length 330 ft vs 300 ft; command count 29 + 1 vs 29 + 3; plasma-probe and ion-chamber failure dates differ by a day / a fortnight.
- The EP39 "Log of Mariner IV" has scrambled columns in the OCR text: times taken from it (Canopus lock, picture-1 completion) are **[E]**.
- Colours/materials are from photos only.
