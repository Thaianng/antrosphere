# VIKING 1 LANDER (VL-1, "Thomas Mutch Memorial Station") — FACTS (teardown page + ~75 s film)

Research date 01/12/2026. Every number has a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate, or found only in a search-result snippet / secondary source and not read in a primary source (reason given), **[!]** sources conflict (all values listed, with the one to use). **MODEL** = no source gives it; the value is a modelling choice and must not appear on screen as a fact.
Abbreviations: VL = Viking Lander; VO = Viking Orbiter; S = time of lander separation from the orbiter; TD = terminal descent; HGA = high-gain antenna (S-band, direct to Earth); UHF = relay link to the orbiter; GCSC = Guidance, Control and Sequencing Computer; GCMS = gas chromatograph mass spectrometer; XRFS = X-ray fluorescence spectrometer; RTG = radioisotope thermoelectric generator; LLT = local lander time; ERT = Earth-received time; UT = UTC. 1 ft = 0.3048 m, 1 lb = 0.45359 kg.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [CR] | C. G. Cooley (Martin Marietta), *Viking 75 Project — Viking Lander System Primary Mission Performance Report*, **NASA CR-145148**, April 1977 (118 pp., PDF read in full via text extraction): https://ntrs.nasa.gov/api/citations/19770022101/downloads/19770022101.pdf . The builder's own as-flown report: separation→landing event table (S + seconds), masses in lb, aeroshell drawing, landed configuration figure, first-image description. **Primary source for this file.** |
| [NSSDC] | NASA NSSDCA Master Catalog, "Viking 1 Lander" 1975-075C (read this session): https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1975-075C |
| [SID] | A. Siddiqi, *Beyond Earth: A Chronicle of Deep Space Exploration 1958–2016*, NASA SP-2018-4041, entry 150 "Viking 1" (PDF text read): https://www.nasa.gov/wp-content/uploads/2018/09/beyond-earth-tagged.pdf |
| [MUD] | D. J. Mudgway, *Telecommunications and Data Acquisition Systems Support for the Viking 1975 Mission to Mars — The Viking Lander Monitor Mission May 1980 to March 1983*, JPL Publication 82-107 / NASA CR-170378, 15 May 1983 (PDF read; incl. Appendix F "Recovery strategy log for Viking Lander 1" and Appendix H "Viking facts"): https://ntrs.nasa.gov/api/citations/19830017477/downloads/19830017477.pdf |
| [SP4212] | E. C. Ezell & L. N. Ezell, *On Mars: Exploration of the Red Planet 1958–1978*, NASA SP-4212, ch. 8 "Viking Lander: Building a Complex Spacecraft" (read via fetch summary): https://solarviews.com/history/SP-4212/ch8-1.html |
| [PDS] | PDS Geosciences, Viking Lander host description (VL-2 file, same design; read via fetch summary): https://pds-geosciences.wustl.edu/viking/urn-nasa-pds-vl_rocks/document/viking_lander_2_host.txt |
| [NASA-IMG] | NASA Science, "First Photograph Taken on Mars Surface" caption (read): https://science.nasa.gov/resource/first-photograph-taken-on-mars-surface-2 ; JPL "Slice of History" (read): https://www.jpl.nasa.gov/images/slice-of-history-hello-mars-you-have-a-new-friend-viking/ |
| [JPL83] | JPL news "Attempts to communicate to Viking Lander 1 concluded", 12 Apr 1983 (read): https://www.jpl.nasa.gov/news/attempts-to-communicate-to-viking-lander-1-concluded/ |
| Search-only | Leg length 1.3 m and footpad 30.5 cm: search-result snippet of a NASA-hosted history text, not read in full → **[E]**. Aeroshell 70° half-angle, SLA-561 ablator, disk-gap-band chute, camera optics: from general Viking literature I did not open this session → **[E]**. |

## 0. Geometry frame and build sheet

### 0a. Axes (follow the Viking convention where it exists)

- Viking drawings label the lander with **±Y and ±Z** across the body and the legs "Leg 1 / Leg 2 / Leg 3" ([CR] Fig. I-4 to I-7) [S]; X is the capsule axis, but its sign convention is not legible in the scanned report → **MODEL for three.js**:
- **three.js lander frame (MODEL)**: origin at the **ground plane under the body centre**. **+Y = up** (body → RTG covers → HGA mast). **Leg 1 at azimuth 0 on +Z**, Leg 2 and Leg 3 at ±120°. [CR] Fig. VI-17 (VL-1 sampling-area map) puts the **sampler boom between Footpad 2 and Footpad 3**, with the two **RTG covers** on the far side; [NSSDC] says both cameras are "mounted on one long side of the base" [S]. So: **sampler + both cameras on the long face between Leg 2 and Leg 3 (−Z side)**, **meteorology boom** on its mast near Leg 1, **HGA** on its mast on the top deck. Anything finer is MODEL.
- **Entry stack frame**: capsule axis = three.js **Y**; aeroshell (heat shield) at −Y (front), base cover + parachute mortar at +Y (back). In entry the capsule flies at **angle of attack −11.1° (planned)**, trimmed "about 2° higher negative" [CR] [S] → tilt the axis ~13° off the velocity vector for the hypersonic shots.
- **Landed orientation of VL-1**: **Leg 1 azimuth 321.6° E of N** (targeted 320°), **tilt 3.0°** toward azimuth 285.2° [CR] Table V-11 [S]. Use these for the Chryse diorama (north = scene −Z, MODEL).

### 0b. Lander body + legs (build sheet)

| Part | Value | Tag / source |
| --- | --- | --- |
| Body ("base") | **six-sided aluminium base, alternate sides 1.09 m and 0.56 m** | [S] [NSSDC] |
| Body footprint check | hexagon with alternating long/short sides → irregular hexagon ≈ **1.5 m across** | [S] [PDS] "about 1.5 m across"; [D] |
| Body thickness | **not found → MODEL ≈ 0.46 m** (box looks about 1/3 of its width in photos) | MODEL |
| Ground clearance (body underside) | **≈ 22 cm** | [S] [PDS] |
| Legs | **3**; each = main strut assembly (with crushable shock absorber) + **A-frame carrying the footpad**; pyros release, **springs deploy** them **7 s after aeroshell separation** and lock | [S] [CR] §V.H; [!] [NSSDC] says 8 s → use 7 s (builder) |
| Footpad triangle | footpads form an **equilateral triangle, 2.21 m per side** → pad circle radius = 2.21/√3 = **1.276 m** | [S] [NSSDC]; [D] |
| Footpad | circular, **30.5 cm (12 in)** diameter; leg length **1.3 m** | [E] search snippet (NASA-hosted text, not read) |
| Leg stroke at landing | ≈**3 in (7.6 cm)** expected on the harder-hitting legs at 8.2 ft/s; VL-1 leg 2 probably touched first | [S] [CR] |
| Width overall | "**3 m at its widest point**" | [S] [SP4212] |
| Height overall | "**2 m tall from the footpads to the tip of the large disk S-band high-gain antenna**" | [S] [SP4212] |
| Terminal descent engines | **3**, equally spaced around the body, **600 lbf (2,669 N) max each**, hydrazine monoprop, **18 small nozzles per engine** (spread the plume to protect the site); throttle **276 → 2,667 N** | [S] [CR], [NSSDC] |
| Roll engines | **4** (identical to the RCS thrusters) | [S] [CR] Fig. I-8 "Roll Engine (4" |
| TD propellant tanks | **2** spherical tanks on the body | [S] [CR] Fig. I-8 |
| RTGs | **2 × SNAP-19** (Pu-238) on top of the body **under wind covers**; total **81.7 W** (VL-1, preseparation), ≥60 W guaranteed at the bus; landed bus got **68–70 W**; up to **120 W of heat** piped into the body by thermal switches | [S] [CR]; "30 W each" [NSSDC] [!] (that is per-RTG electrical at the RTG; use ~35–40 W each [D: 81.7/2 = 40.9 W] for 1976) |
| Batteries | **4 × 24-cell NiCd, ~8 A·h, 28 V** | [S] [CR], [NSSDC] |
| HGA | **steerable parabolic S-band dish** on a mast, 2-axis; 20 W TWTA; direct-to-Earth **8⅓ bit/s** engineering, **250/500/1000 bit/s** science | [S] [CR] |
| HGA diameter | **not found → [E] ≈ 0.76 m (30 in)** (commonly quoted, not read) | [E] |
| UHF antenna | **low-gain turnstile over a ground-plane grid reflector**, **381 MHz**, transmitter **1 / 10 / 30 W**, **4 or 16 kbit/s** to the orbiter | [S] [CR], [NSSDC] |
| S-band low-gain antenna | yes (backup command path) | [S] [CR] |
| Tape recorder | **4 tracks × 10 Mbit** (= 40 Mbit) | [S] [CR], [NSSDC] |
| Computer | GCSC, two sides, **18,432 words** each | [S] [CR]; [NSSDC] "6,000-word command memory" (different count) |
| Cameras | **2 facsimile cameras** (360° cylindrical scan), both on one long side of the body; view **from the footpads to 40° above the horizontal**; modes: high-res, survey, colour, IR, stereo; outer window dusted by a CO₂ jet from a nozzle on the camera stow post | [S] [CR], [NSSDC] |
| Camera optics/geometry | **[E]**: elevation 1.3 m above ground, 0.8 m apart, IFOV 0.04° (high-res) / 0.12° (survey), 512-pixel lines (general Viking literature, not read) | [E] |
| Sampler arm | **10-ft (3.05 m) furlable tube boom** (a roll-out steel ribbon) with collector head + backhoe + magnets; reaches a **≈130 sq ft (12 m²)** field in front of the lander | [S] [CR] |
| Meteorology boom | deployed by pin-puller **≤7 min after touchdown**; temperature, wind speed, wind direction | [S] [CR] |
| GCMS, biology (3 experiments), XRFS funnel | inside / on top of the body; XRFS has a funnel on the deck; biology processor and distribution assembly (PDA) cover pyro-deployed ~6 min after landing | [S] [CR] |
| Seismometer | 3-axis, on the body; **VL-1's never uncaged** (dead) | [S] [CR], [SID] |
| Test targets, magnifying mirror, magnet cleaning brush, flag/bicentennial plate, colour grid | yes | [S] [CR] Fig. I-8 |
| Science payload mass | **≈ 91 kg** | [S] [NSSDC] |

**Colours / look-dev** (all **[E]** from colour photos, not a spec): body sides covered in **gold-tinted / tan thermal blankets** and white paint; RTG wind covers **dark grey/black finned** cylinders; HGA dish **white**; sampler boom bright metal; footpads light grey. Mars ground: orange-brown fines with dark, pitted, angular rocks [NASA-IMG] [S for rock description].

### 0c. Entry stack (bioshield → descent capsule)

| Part | Value | Tag / source |
| --- | --- | --- |
| Bioshield | **two-piece outer capsule (cap + base)**; protects the sterilised capsule before/during launch; **cap jettisoned shortly after launch**; descent capsule separates from the **bioshield base** in Mars orbit | [S] [CR] |
| Descent capsule | **aeroshell (heat shield) + base cover (backshell) + lander** | [S] [CR] |
| Aeroshell diameter | **138 in = 3.505 m** (drawing, Fig. I-4); "entry vehicle diameter 3.5 m" | [S] [CR], [SP4212] |
| Aeroshell shape | blunt cone; **[E] 70° half-angle (140° cone)**, ablator **SLA-561** [E]. Drawing also shows "20 deg Typical" and "60.00 R" labels whose meaning is not legible → **MODEL: 70° sphere-cone, nose radius ≈ 0.88 m** | [E]/MODEL |
| Aeroshell hardware | deorbit propellant tanks (2), **RCS engine ports (4 places)**, radar altimeter antenna, stagnation temperature probe, sensor rails (3), pressure ports (4), **UAMS** (upper-atmosphere mass spectrometer), **RPA** (retarding potential analyzer) | [S] [CR] Fig. I-4/I-5; [SID] |
| Base cover | carries the **parachute in a mortar** on a **mortar truss**, pyro valve module; **HGA fairing** bump | [S] [CR] Fig. I-5 |
| Parachute | **16 m** diameter ("16 m diameter lander parachutes"); type **[E] disk-gap-band** | [S] [NSSDC]; [E] |
| Chute drag coefficient | **0.65–0.70** (slightly higher than expected) | [S] [CR] |
| Peak chute load | **≈ 11,000 lb (48.9 kN)** vs design limit 17,500 lb | [S] [CR]; [D] |
| Lander + capsule at launch | "**1,195 kg**" (lander and flight capsule) | [S] [SP4212] |

## 1. Masses

| Item | Value | Source |
| --- | --- | --- |
| Separation mass (capsule leaving the orbiter) | **2,330 lb = 1,056.9 kg** [D: 2,330 × 0.45359] (estimated) | [S] [CR] Table V-13 |
| RCS/deorbit propellant | load **187 lb (84.8 kg)**; deorbit used **163 lb (73.9 kg)**; coast+entry 4.6 lb; margin 17.4 lb | [S] [CR] |
| Lander at TD ignition (after aeroshell gone, still on chute) | **1,498 lb = 679.5 kg** | [S] [CR] Table V-14 |
| TD propellant | load **185 lb (83.9 kg)**, used **151.9 lb (68.9 kg)**, margin **28.3 lb (12.8 kg)** | [S] [CR] |
| **Landed mass** | **1,345 lb = 610.1 kg** [D]; "about 610 kg" [PDS]; "about 600 kg" [NSSDC] | [S] |
| **[!]** Other "lander mass" figures | 572 kg / 657 kg [NSSDC Facts-in-Brief]; 571 kg [MUD App. H]; "lander (978 kg)" [SID] — different bookkeeping (dry vs. fuelled vs. with capsule). **Use 610 kg landed, 1,057 kg at separation** (builder's numbers) | [!] |
| Whole Viking 1 at launch | **3,527 kg** (orbiter + lander system) | [S] [SID] |

## 2. Launch, cruise, orbit

| Item | Value | Source |
| --- | --- | --- |
| Launch | **20 Aug 1975, 21:22:00 UT**, Titan IIIE-Centaur, LC-41 Cape Canaveral | [S] [SID]; date [CR] |
| Swap | the craft first meant to be Viking 1 had its batteries discharged; it became Viking 2 and the other launched first | [S] [SID], [CR] |
| Mars orbit insertion | **19 Jun 1976**; first orbit 1,500 × 50,300 km, then 1,500 × 32,800 km | [S] [SID], [CR] |
| Landing-site change | original Chryse site too rough in orbiter images; moved to western Chryse Planitia (landing slipped from 4 July) | [S] [SID]; 4 July [E] |

## 3. Separation → landing, 20 July 1976 (the film's spine)

**Event table, Lander 1, actual** ([CR] Table II-1 + Chapter V) [S], converted to UT [D] using **touchdown = 202/11:53:06 GMT** ([CR] Table VI-11, [SID], [NSSDC]):
S = 11:53:06 − 12,050 s (3 h 20 min 50 s) = **08:32:16 UT** [D].

| Event | S + s (actual / planned) | UT [D] | Conditions [S] [CR] |
| --- | --- | --- | --- |
| **Separation** from VO-1 | S + 0 | **08:32:16** | UHF on at 1 W (from 2 min before) |
| Start deorbit-burn orientation | S + 241 | 08:36:17 | accelerometers calibrated in first 4 min |
| **Deorbit burn** (12 RCS nozzles, 32 N class [NSSDC]) | S + 421 → S + 2,180.8 (burn **1,759.8 s**, required 1,757) | 08:39:17 → 09:08:37 | Δv ≈ **180 m/s** [NSSDC] |
| Coast (~2.5 h), RPA data relayed 71 s every 6.5 min | — | 09:09 → 11:35 | 180° roll to even out Sun heating on the base cover |
| UHF to 10 W | entry − 40 min | ≈ 10:55 | |
| **Entry** (defined at 800,000 ft = **243.8 km**) | S + 10,973 (planned same) | **11:35:09** | inertial **15,124.3 ft/s = 4.610 km/s**, flight-path **−16.99°**, at 12.70° N, 62.15° W |
| Aerodynamic phase | from 0.05 g | — | flew "almost horizontally over 100 miles"; no blackout; peak dynamic pressure **98 lb/ft² (4.7 kPa)**; peak aeroshell heating **20.9 Btu/ft²/s (237 kW/m²)**, total **1,035 Btu/ft² (11.8 MJ/m²)** [D conversions] |
| **Parachute mortar fire** | S + 11,942 (planned 11,932) | **11:51:18** | radar altitude **19,273 ft = 5.87 km**, **763 ft/s = 233 m/s**, **Mach 1.1**, path −53.4°, q 6.7 lb/ft²; inflation < 2 s |
| **Aeroshell jettison** | mortar + 7 s | 11:51:25 | TDLR channel 2 saw the shell fall away |
| Legs deploy + roll to set Leg 1 azimuth | aeroshell + 7 s | ≈ 11:51:32 | swivel in the riser isolates roll |
| Wind on chute | — | — | ≈ **85 ft/s (26 m/s)** for VL-1 |
| **TD engine ignition** | S + 12,004 (planned 11,992) | **11:52:20** | **4,787 ft = 1.459 km**, **175 ft/s = 53 m/s**, path −70°; mortar→ignition **62 s** |
| **Chute + base cover released** | ignition + 2 s | 11:52:22 | lander falls at idle thrust, "tip-up" to gravity turn |
| High thrust | ignition + ~12 s, for ~23 s at ~50 % | ≈ 11:52:32 → 11:52:55 | |
| Constant-velocity phase | from **63 ft (19 m)** (planned 55 ft) | ≈ 11:52:58 | RA ignored below 135 ft (41 m) |
| **Touchdown** (leg switch closes a pyro valve → engines off) | S + 12,050 (planned 12,035) | **11:53:06** | axial **8.2 ft/s = 2.50 m/s** (Table V-10; text says 8.1), lateral −0.5 ft/s, design 8 ± 3 ft/s; dust kicked up made engines throttle up in last 0.5 s |
| Local time at the site | LLT **0/16:13:12** (≈ 4:13 p.m.) | | [S] [CR] Table VI-11, [NSSDC] |
| **Earth-received time** | "landed safely on Mars at **5:12 a.m. PDT**" = **12:12 UT** [D: PDT = UT − 7] | | [S] [CR] §I.B; one-way light time ≈ **19 min** [D: 12:12 − 11:53] |

Check: TD phase ignition→touchdown = 12,050 − 12,004 = **46 s** [D]; [NSSDC] "about 40 seconds" (from retro start at 1.5 km) ✓.
Check: separation→touchdown **3 h 20 min 50 s** [D]; [CR] Fig. I-1 "entire entry-to-landing sequence takes about 10 minutes" (entry 11:35:09 → 11:53:06 = **17 min 57 s** [D]; the 10 min in Fig. I-1 is a rough cartoon caption).
**[!] Separation time**: 08:32:16 UT [D from CR], "08:32 UT" [SID] vs **"08:51 UT"** [NSSDC]. **Use 08:32 UT** (builder's table + Siddiqi agree).

**Landing site** [S]:

| Source | Lat / Lon | Note |
| --- | --- | --- |
| [CR] 1977 | **22.46° N, 48.01° W** (aerographic); targeted 22.4° N, 47.5° W; landing error **18.3 mi (29 km)** | elevation **−4,600 ft (−1.40 km)** below the 1976 mean surface |
| [SID] | 22.483° N, 47.94° W; "about 28 km from its planned target" | |
| [NSSDC] | **22.27° N, 312.05° E planetocentric** (= 47.95° W [D]) | planetocentric latitude is smaller than planetographic → consistent |

**On screen: "Chryse Planitia, 22,5° Bắc, 48° Tây"** (≈ 312° Đông). Do not show more decimals.

## 4. First image and first hours

| Item | Value | Source |
| --- | --- | --- |
| Start | **25 s after touchdown**, camera 2, real-time sequence | [S] [CR], [NSSDC] |
| Picture 1 | **60°-wide high-resolution image of a footpad**, then picture 2 a **300° survey panorama** | [S] [CR] |
| **[!] Which footpad** | **footpad 3** [CR] (text + Fig. II-5 caption "First image … Lander 1, Footpad 3"; Table V-11 / §V.A.6 "an image of footpad 3"); **footpad #2** [NASA-IMG] (NASA and JPL captions). **On screen just say "chân đáp của chính nó"**; do not number it |
| Content | rocks and fines; centre rock **≈10 cm**; scene centre **≈1.4 m** from the camera; dust deposited on the footpad at landing; a vertical dark band (≈1 min partial dimming by dust/cloud during the scan) | [S] [NASA-IMG] |
| How it reached Earth | UHF → orbiter (recorded) → Earth; initial relay link **15 min** | [S] [CR] |
| Scan time | ≈ **4 min** for the first image | [E] search snippet |
| Pyro deployments after TD | HGA, meteorology boom (by 7 min), biology PDA cover (~6 min) | [S] [CR] |
| Weather | air **−86 °C (before dawn) to −33 °C (afternoon)** | [S] [SID] |
| First soil sample | **28 Jul 1976** (sol 8) after the boom latch pin jammed on sol 2 and was freed on sol 5 | [S] [CR], [SID] |
| Pictures in primary mission | **450** (VL-1) | [S] [CR] |

## 5. Life and loss (to November 1982)

| Item | Value | Source |
| --- | --- | --- |
| Primary mission | first **43 sols**; ended at solar conjunction (**25 Nov 1976**) | [S] [CR] |
| Extended → Continuation → Monitor Mission | Nov 1976 – May 1978; May 1978 – Jul 1979; Viking Lander Monitor Mission (weekly weather + images) May 1980 → | [S] [SID], [MUD] |
| Renamed | **Thomas A. Mutch Memorial Station** (Jan 1981 [NSSDC] / Jan 1982 [SID]) [!] → say only "được đặt tên Trạm Tưởng niệm Thomas Mutch" without a year | [!] |
| Planned life | VLMM "expected to continue through the year **1994**" | [S] [MUD] |
| **Cause of loss** | batteries degrading since late 1981 → new battery-charging sequence uplinked by DSS-43 Canberra on **19 Nov 1982 (sol 2252)**; it was **written into the memory locations that held the HGA pointing parameters**; the dish no longer pointed at Earth; no downlink came; emergency declared **20 Nov 1982 00:00** | [S] [MUD] §III.D and App. F |
| Recovery | 26 Nov overwrite discovered; Dec 1982 – Feb 1983: long manual/automated command loads at **80 kW** (10–14 dB uplink margin through antenna side lobes), computer restart, UV switch close, spare TWTA string — no reply; effort **discontinued March 1983** | [S] [MUD]; JPL planned a last listen 5 May 1983 [S] [JPL83] |
| **[!] Date of loss** | last good contact / failure: **11 Nov 1982** "faulty command" [SID]; **13 Nov 1982** "contact lost" [NSSDC]; fatal uplink **19 Nov 1982**, emergency 20 Nov [MUD]. **Use "tháng 11/1982"** on screen; in notes, the JPL operations report (19 Nov) is the most primary |
| Surface life | 20 Jul 1976 → 19 Nov 1982 = **2,313 Earth days** [D: 6 yr = 2,191 d + 122 d] = **≈ 2,251 sols** [D: 2,313 / 1.02750] ✓ matches "SOL 2252" in [MUD] |

## 6. Physics a film can animate

- **Deorbit**: burn **1,759.8 s (29 min 20 s)** [S] [CR]; Δv "180 m/s" [S] [NSSDC]; propellant used 163 lb = 73.9 kg from a 1,056.9 kg capsule [S] [CR]. Check: Isp = Δv / (g₀ · ln(m₀/m₁)) = 180 / (9.81 × ln(1,056.9/983.0)) = 180 / (9.81 × 0.0725) = **≈ 253 s** [D], above what hydrazine monopropellant gives (≈ 220–230 s [E]; [CR] only says "greater than 160 lb-sec/lbm"). So one of the two numbers is rounded or defined differently. **Animate the burn time, not a Δv gauge.**
- **Entry**: 4.61 km/s at 243.8 km, γ −17° [S]; lifting entry (L/D higher than predicted) [S]; 17 min 57 s entry → touchdown [D].
- **Chute**: deploy at 233 m/s, Mach 1.1, 5.87 km; 62 s on chute; down to **53 m/s** at 1.46 km [S].
- **Terminal descent**: 3 engines × 18 nozzles; thrust range per engine 276–2,667 N [S]. Mars weight of the 680 kg lander = 680 × 3.71 = **2,523 N** [D] → hover needs ~32 % of full thrust of all three [D: 2,523 / 8,001]; "averaging about 50 % thrust level" for 23 s [S] gives net decel ≈ (0.5×8,001 − 2,523)/680 ≈ **2.2 m/s²** [D] (rough; mass falls by 69 kg during the burn).
- **Touchdown**: 2.5 m/s, tilt 3° [S]; legs stroke ~7.6 cm [S].
- **Power**: ~70 W electrical for the whole lander [S] → "less than one bright light bulb" (use with [D] note).
- **Delay**: Earth-received 19 min after the event [D] → the landing had already happened when the first signal arrived.

## 7. Vietnamese one-liners (on-screen captions)

1. **"20/7/1976, 08:32 UTC: tàu đổ bộ tách khỏi tàu quỹ đạo, bắt đầu hành trình 3 giờ 21 phút xuống Sao Hỏa."** ([CR] [D], [SID] [S])
2. **"Lá chắn nhiệt rộng 3,5 m lao vào khí quyển với 4,6 km/giây."** ([CR] [S])
3. **"Ở độ cao 5,9 km, dù 16 m bung ra khi tàu còn bay nhanh hơn tiếng động."** ([CR] Mach 1.1 [S], [NSSDC] 16 m [S])
4. **"7 giây sau, lá chắn nhiệt rơi đi; ba chân hạ cánh bật ra."** ([CR] [S])
5. **"Ở 1,5 km, ba động cơ — mỗi chiếc 18 vòi phun nhỏ để không cày nát mặt đất — đốt 46 giây."** ([CR] [S]/[D])
6. **"11:53:06 UTC: chạm đất ở 2,5 m/giây, đồng bằng Chryse."** ([CR], [SID] [S])
7. **"Tín hiệu báo tin tới Trái Đất 19 phút sau — khi mọi thứ đã xong."** ([CR] 5:12 a.m. PDT [S] → [D])
8. **"25 giây sau khi chạm đất, máy ảnh quét bức ảnh đầu tiên từ bề mặt Sao Hỏa: chính chân đáp của nó."** ([CR], [NSSDC] [S])
9. **"Nguồn điện: hai pin hạt nhân plutonium, tổng khoảng 70 W."** ([CR] [S])
10. **"Một cánh tay 3 m múc đất cho ba thí nghiệm tìm sự sống."** ([CR] 10-ft boom [S])
11. **"Nó sống 6 năm 4 tháng — gần 2.250 ngày Sao Hỏa."** ([MUD] [S]/[D])
12. **"Tháng 11/1982, một lệnh sửa pin ghi đè lên dữ liệu hướng ăng-ten. Đĩa ăng-ten quay khỏi Trái Đất mãi mãi."** ([MUD] [S])

## 8. Uncertainties / do not claim

- **Body thickness, HGA diameter, camera mast height/spacing, aeroshell cone angle and nose radius, chute type**: not read in a primary source → [E]/MODEL. The aeroshell **diameter 3.505 m** and footpad triangle **2.21 m** are solid.
- **Separation time** 08:32 (CR derived, SID) vs 08:51 (NSSDC). Use 08:32.
- **Leg deploy delay** 7 s (CR) vs 8 s (NSSDC).
- **First-image footpad**: 3 (Martin Marietta report) vs 2 (NASA/JPL captions). Don't number it.
- **Lander mass**: 610 kg landed (CR/PDS); other "lander" masses (571, 572, 657, 978 kg) are different definitions — never put two on screen.
- **Coordinates**: planetographic (22.46–22.48° N) vs planetocentric (22.27° N). Say "≈ 22,5° Bắc" or "22° Bắc".
- **Loss date**: 11, 13 or 19 Nov 1982 depending on source; the mechanism (battery-charge update overwrote HGA pointing data) is solid [MUD].
- **Deorbit Δv vs propellant** inconsistency (§6) — don't show a Δv number.
- RTG power: 81.7 W total at the RTGs in 1976; ~70 W delivered; "30 W each" (NSSDC) is a nominal/older figure.
- **Do not claim** Viking "found no life" or "found life": [SID] says the labelled-release results "could be construed" as a weak positive while GCMS found no organics at its detection limit. Caption 10 only says "tìm sự sống".
- No map of Vietnam is needed for this page; if any globe/map of Earth with Vietnam appears (e.g. a DSN-station world map), it must show and label **Hoàng Sa** and **Trường Sa**.
