# MARS 3 LANDER (M-71, 4M No. 172) — MISSION TIMELINE & PHYSICS FACTS (teardown page + ~70 s film)

Research date 06/12/2026. Hardware sizes are in `scripts/crafts/MARS3-FACTS.md` (not repeated here). Every number has a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate, or only seen in a search-result snippet / secondary source (reason given), **[!]** sources conflict (all values listed, with the one to use). **MODEL** = no source; a modelling choice that must not appear on screen as a fact.
Abbreviations: UT = UTC; MSK = Moscow time (in Dec 1971 = UT+3); S = lander separation; E = entry interface; TD = touchdown; Tx = start of surface transmission; SA = descent vehicle (спускаемый аппарат); AMS = automatic Martian station (the 358 kg sphere); LTST = local true solar time; Ls = areocentric solar longitude.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [PERM] | V. G. Perminov (Lavochkin lead designer), *The Difficult Road to Mars*, NASA Monographs in Aerospace History 15 (SP-4515), 1999, ch. 4 "Project M-71" (PDF text read): https://www.nasa.gov/wp-content/uploads/2023/04/sp-4515.pdf . Designed descent logic + eyewitness account of 2 Dec 1971. |
| [SID] | A. Siddiqi, *Beyond Earth*, NASA SP-2018-4041, entries 125 Mars 2, 126 Mars 3, 127 Mariner 9, 142 Mars 6 (PDF text read): https://www.nasa.gov/wp-content/uploads/2018/09/beyond-earth-tagged.pdf |
| [NSSDC-L] | NASA NSSDCA, "Mars 3 Lander" 1971-049F (live site unreachable; Wayback copy of 28 Feb 2024 read): https://web.archive.org/web/20240228040219/https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1971-049F — the only source with a full minute-by-minute descent ("uncertainty in the absolute times … about 3 minutes"). |
| [NSSDC-O] | NSSDCA "Mars 3" orbiter 1971-049A (Wayback copy read): https://web.archive.org/web/2023/https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1971-049A |
| [GK24] | Yu. M. Gektin, A. V. Kostachuk (Russian Space Systems), "Анализ и обработка сигналов, полученных со спускаемого аппарата «Марс-3»", *Ракетно-космическое приборостроение и информационные системы* 11(1), 3–12, 2024 (PDF read in full): https://spacedevice.ru/uploads/1_Gektin_Kostachuk_44b2203c5c.pdf . Uses Selivanov's surviving prints of the signal + the Lavochkin M-71 design volume (RGANTD f.213 op.5-1 d.186). **Best source for the image/signal story.** |
| [RUWP] | ru.wikipedia "Марс-3" (raw wikitext read 06/12): https://ru.wikipedia.org/wiki/Марс-3 — descent narrative in MSK (from Lavochkin/Asyushkin 2010), cyclogram, orbit elements. Secondary → used [S] only where it quotes a primary, else [E]. |
| [ENWP] | en.wikipedia "Mars 3", "Mars 2" (raw read): https://en.wikipedia.org/wiki/Mars_3 — secondary; "70 lines", "110 s", "13:52" are unsourced → [E]. |
| [ML] | D. P. Mitchell, "Soviet Mars Images" (read): http://mentallandscape.com/C_CatalogMars.htm — "about 20 seconds … 79 scan lines". |
| [HZ] | JPL Horizons API, queried 06/12/2026 (DE441 / mar099): Mars from Earth geocentre, and Sun + Earth from a site at 45° S, 158° W (202° E), 1971-12-02 13:40–14:00 UT. |
| [ZUR] | R. W. Zurek, "Martian great dust storms: an update", *Icarus* 50, 288 (1982) (PDF text read): https://www.mars.asu.edu/christensen/classdocs/Zurek_MartianDustStorms_icarus_82.pdf |
| [HABR] | habr.com 1071808 "Призрачный сигнал «Марса-3»" (2025, read) — popular summary of [GK24] → [E]. |
| Search-only | Mariner 9 TV team (Masursky/Leovy et al. 1972): optical depth at orbit insertion "near unity in the south polar region to probably greater than 2 over most of the planet"; Pang & Hord 1973 (UVS): south-polar dust cloud thick 26 Nov–2 Dec 1971, τ ≈ 1; Toon et al. 1977: IRIS aerosol τ ≈ 1.5 early → 0.2 by orbit 200. All **search snippets only** → [E]. |
| Not reached | NSSDC live site (timeouts); ADS abstracts (empty pages); Marov & Petrov, *Icarus* 19, 163 (1973) (the Soviet science report; would give illumination + descent atmosphere). Ulivi/Harland not consulted. |

## 1. Arrival (2 Dec 1971)

| Event | Value | Tag |
| --- | --- | --- |
| Launch (context) | **28 May 1971, 15:26:30 UT**, Proton-K/Blok D, Baikonur | [S] [SID]; [!] [PERM] English text says "May 19 and 21" (translation slip; 19 May = Mars 2) → use 28 May |
| Course corrections | 8 Jun, 14 Nov, **2 Dec 1971** (3rd, computed on board by the autonomous optical navigation — first planetary use) | [S] [SID], [PERM]; [RUWP]: optical angle sensor took Mars' position **7 h before arrival**, the computer (S-530) worked out the burn with no command from Earth [E] |
| Separation | **09:14 UT** (= 12:14 MSK [RUWP] ✓); NSSDC: ±3 min | [S] [SID], [NSSDC-L], [RUWP] |
| Distance at separation | design: landing programme starts **46,000 km from Mars** (same figure flown on Mars 6 in 1974) | [S] [PERM] (design); flight value not found → use 46,000 km |
| Separation → arrival | "**4 h 35 min** before reaching Mars" [NSSDC-O]; "4.5 hours later began entry" [SID]; [D] 09:14 → 13:47 = 4 h 33 min | [S]/[D] |
| Pyro release from orbiter | pyrotechnic devices; orbiter first oriented so the SA leaves in the required direction | [S] [PERM], [RUWP] |
| Transfer motor | solid ("gunpowder") motor on the joint frame fires **900 s (15 min) after separation**, **Δv = 120 m/s**, moving the SA from the orbiter's flyby hyperbola onto a collision (entry) trajectory | [S] [PERM]; "15 min" [NSSDC-L], [RUWP] |
| Δv direction | not given; ≈ across the velocity, toward Mars (lowers periapsis from ~1,500 km altitude to below the entry interface) | MODEL |
| Turn to entry attitude | **150 s after the burn** the control system turns the SA so its axis = future airflow vector (cone forward) | [S] [PERM] |
| Spin-up | gyroscopic stabilisation by **2 small solid motors on the rim** of the braking cone | [S] [RUWP]; [PERM] says the same "gunpowder engines" turn it about its axis |
| Joint frame release | frame (transfer motor, N₂ bottles, control unit, gas jets) jettisoned after spin-up | [S] [PERM], [RUWP]; time: not given → S + ~20 min MODEL |
| Despin | [!] [RUWP]: two other rim motors stop the spin **before entry**, by the programme timer; [PERM]: despin fires when entry deceleration **reaches 2 g** → use [PERM] (designer) |
| Approach speed (v∞) | [D] from entry 5.7–5.8 km/s at r ≈ 3,500 km: v∞ = √(v² − 2GM/r) = **2.8–3.0 km/s** (GM_Mars 42,828 km³/s²) | [D] |
| Orbiter insertion burn | same day, after the SA left; KTDU-425A cut off early → orbit far too long | [S] [PERM], [SID]; burn clock time **not found** → MODEL ≈ at periapsis, ~13:3x–14:0x UT |
| Cause of short burn | [!] [PERM]: control system mis-counted gyro-integrator pulses and stopped the engine (untested software); [NSSDC-O]: "partial loss of fuel" → use [PERM] |
| Resulting orbit | [!] periapsis **1,500 km**, period **12 d 19 h** [PERM]; **1,530 × 214,500 km, 60.0°** [SID]; **1,500 × 211,400 km, e 0.95548, i 60°, 12.79 d** [RUWP infobox] (its text also says "12 d 16 h 3 min"); planned period **25 h** [PERM], [NSSDC-O]. Check [D]: 1,500 × 211,400 km → a = 109,839 km, T = 2π√(a³/GM) = **12.79 d**, e = 0.9555 ✓; 1,530 × 214,500 → 13.07 d ✗ → **use 1,500 × 211,400 km, 12.8 d, i 60°** |
| Consequence | no 2nd lander session: orbiter came back only every ~12.8 d; SA batteries designed for **2–3 days** | [S] [GK24] |
| Mars 2 (context) | lander released **27 Nov 1971**; onboard computer applied a needless 3rd correction → entry too steep, entry ≈ **6 km/s**, chutes never opened, crash = **first human-made object on Mars** | [S] [SID], [PERM]; 6 km/s [ENWP] → [E]; [!] [PERM] English dates the Mars 2 correction "21 Nov" → use 27 Nov |
| Mars 2 crash site | [!] **4° N, 47° W** [SID], [RUWP]; 45° S, 313° W [ENWP] → use 4° N 47° W, say "không rõ chính xác" |
| Mars 2 orbiter | insertion **20:19 UT 27 Nov**, **1,380 × 25,000 km**, 48.9°, **1,080 min** (planned 1,440) | [S] [SID]; [D] a = 16,580 km → T = 18.0 h ✓ |
| Mariner 9 (context) | orbit insertion **00:18 UT 14 Nov 1971** (915.6 s burn): **first spacecraft to orbit another planet**, 18 days before Mars 3 | [S] [SID] |

## 2. Entry, descent, touchdown

### 2a. Clock times — conflicts

| Event | [NSSDC-L] | [SID] | [RUWP] (MSK → UT) | [ENWP] infobox | Use |
| --- | --- | --- | --- | --- | --- |
| Entry | **13:47 UT** | ~13:44 (S + 4.5 h) | 16:44 MSK = **13:44 UT** | — | **13:47** (±3 min) |
| Touchdown | **13:50:35 UT** | **13:47 UT** | — | 13:52 | **13:50:35** |
| Tx start | **13:52:05** (TD + 90 s) | 13:50:35 ("immediately after landing") | TD + 1.5 min | 13:52 | **13:52:05** |
| Last signal | 13:52:25 (+20 s) | +14.5 s (or 20 s) | ≥ 62 s ([GK24]) | 13:53:50 (+110 s) | see §3 |

[!] Reading: [SID] attaches NSSDC's entry time to "landing" and NSSDC's landing time to "transmission"; NSSDC's own chain (entry → TD "a little over 3 minutes", TD + 90 s = Tx) is self-consistent and matches [RUWP]'s 1.5 min → **use the NSSDC chain, say on screen "khoảng 13:50 UTC"**. No source states whether these are Mars-event times or Earth-received times. Lander data reached Earth only by **playback from the orbiter's tape**, later ([GK24], [PERM]), so they are most likely reconstructed event times. Do **not** add the light time on screen.

### 2b. Sequence (design logic [PERM] + flight narrative [RUWP], [NSSDC-L])

| # | Step | Value | Tag |
| --- | --- | --- | --- |
| 1 | Entry speed | **5.8 km/s** [PERM] (design), [RUWP]; **5.7 km/s** [NSSDC-L], [ENWP] → [!] say "gần 5,8 km/s" or "≈ 21.000 km/h" | [S] |
| 2 | Flight-path angle | "**less than 10°**" [NSSDC-L]; "close to the planned angle" [RUWP] | [S]; exact value MODEL 9° |
| 3 | Entry interface altitude | not given | MODEL 110 km |
| 4 | Peak deceleration | not given. [D] Allen–Eggers ballistic peak a = v² sin γ / (2eH), H ≈ 11.1 km: γ 10° → **9.5–9.9 g**, γ 8° → 7.6–7.9 g; at v ≈ 0.61 v_E ≈ **3.5 km/s** | [D] (not on screen as a measurement) |
| 5 | Despin | at **2 g** on the rising load; then airflow keeps it stable | [S] [PERM] |
| 6 | Pilot chute | ~**100 s** after the 2 g point, the g-ratio recorder (DOU) fires the **extraction motor** on the pilot-chute compartment lid and the pilot chute, when speed < **Mach 3.5** (still supersonic); a programme timer (PVM) starts | [S] [PERM], [RUWP]; Mach 3.5 ≈ 800 m/s [D, a ≈ 230 m/s] |
| 7 | Torus cut, main chute out | [!] **2.1 s** later [PERM] / **1.5 s** [RUWP] an elongated shaped charge cuts the toroidal parachute-instrument container; lid pulled off by the pilot chute drags out the **reefed** main chute | [S] → use 2.1 s |
| 8 | Main chute deploy | "in **10 s** the main parachute … would start to be deployed" | [S] [PERM] |
| 9 | Disreef | at **transonic** speed, by PVM command | [S] [RUWP], [NSSDC-L] |
| 10 | Braking cone off + altimeter on | **1–2 s after disreef**: cone jettisoned, radar-altimeter antennas open (PVM T4/T6) | [S] [RUWP], [PERM] |
| 11 | Chute descent rate | design **≤ 65 m/s** [PERM]; "about 60 m/s" [RUWP]; "60–110 m/s" at engine start [NSSDC-L] → [!] use 60–65 m/s | [S] |
| 12 | Soft-landing motor | radar altimeter fires it at **16–30 m** depending on speed [PERM]; **20–30 m** [RUWP], [NSSDC-L]; at the same moment a small rocket pulls the main chute **sideways** so it can't cover the station | [S] |
| 13 | Station release | when vertical speed is down to **6.5 m/s**, the low-altitude altimeter cuts the metal ribbons; the parachute container + motor are steered away by small thrusters | [S] [PERM], [RUWP] |
| 14 | Touchdown speed | design: station falls free "**not more than 12 m/s**" [PERM]; flight: "a reported **20.7 m/s**" [NSSDC-L] → [!] say "khoảng 20 m/s" only with "theo báo cáo"; foam shell (200 mm) takes the hit | [S] |
| 15 | Entry → TD | "**a little over 3 minutes**" | [S] [NSSDC-L]; [D] 13:47:00 → 13:50:35 = 3 min 35 s. Analog: Mars 6 (same design, 1974) entry 09:05:53, chute 09:08:32 at ~20 km and ~600 m/s, TD 09:11:05 = 5 min 12 s [S] [SID] |
| 16 | Site | **45° S, 158° W (= 202° E)** [PERM], [NSSDC-L], [ENWP]; **44.90° S, 160.08° W** [SID]; floor of **Ptolemaeus crater**, between Electris and Phaethontis, between small craters Belyov and Tyuratam [RUWP] → use "45° Nam, trong hố Ptolemaeus" | [S]/[E] |
| 17 | Hardware seen from orbit | MRO/HiRISE candidates (chute, retro-rocket, heat shield, lander) found by Russian volunteers led by V. Egorov, NASA release 11 Apr 2013 | [S] [SID], [RUWP]; NASA page not read → wording "có thể" |

### 2c. MODEL timeline for animation (fits 3 min 35 s; only the bold anchors are sourced)

E+0 s **13:47:00** entry 5.8 km/s, γ 9° · E+40 s 2 g, despin · E+65 s peak ≈ 9 g · E+140 s pilot chute (Mach 3.5) · E+142 s torus cut · E+152 s main reefed · E+175 s disreef → +1.5 s cone off, altimeter on · E+176…212 s on chute ≈ 60 m/s · E+213 s motor at 25 m · E+214 s release at 6.5 m/s · **E+215 s TD 13:50:35** · **TD+90 s 13:52:05 Tx**. All non-bold offsets = MODEL.

## 3. On the surface

| Item | Value | Tag |
| --- | --- | --- |
| Post-landing script | design: **15 s** after TD inflate the displacing bag; **2 s** later shaped charge cuts the top cover, compressed air throws it off; then pyro lock opens, **4 pyro-pushers** open the petals (righting the sphere), instruments deploy, transmitters + cameras on | [S] [PERM] |
| Prep time | **1.5 min** to deploy (cover off, upright, met mast out, soil instruments out) | [S] [RUWP] (Lavochkin cyclogram), [GK24] |
| Antennas | 4 elastic aerials spring up as the petals open | [S] [PERM] |
| Relay | UHF to the **orbiter**, recorded on tape, played back to Earth later at **¼ speed**; **no live link to Earth** | [S] [GK24]; [PERM]: playback began after the orbiter regained 3-axis attitude (1st star-sensor cover failed → ~1 h delay) |
| Planned data | **72,000 bit/s** in two independent channels; panorama **500 × 6,000** pixels; session **18–23 min**; 2nd session 0.7–5 min | [S] [PERM] |
| Cyclogram | cycles of **4 min 34 s** (4 min 22 s panorama + 12 s other science); **5 cycles** in session 1 (22 min 50 s); PrOP-M starts moving at each cycle start, stops halfway to measure | [S] [GK24], [RUWP] (archive RGANTD f.213) |
| Comm window | **18 min from chute opening** → 11–16 min of link after landing | [S] [GK24] |
| Cameras | 2 × **Ya-198** (Lunokhod-type) telephotometers, **30°** vertical FOV, **4 lines/s**; filters orange **OS-14** and yellow-green **ZhZS-13** (≥ 20× darker); both on at once on two frequencies | [S] [GK24] |
| What came back | [!] **14.5 s** [PERM]; **20 s** [NSSDC-L], [ML], Asyushkin 2010; **110 s** [ENWP, unsourced]; [GK24]: clean video only ~**19–20 s** (**77 lines** cam 1 = 19.25 s, **78 lines** cam 2 = 19.5 s), but the whole recorded signal lasted **≥ 62 s** (≈ 20 s noise-like, then video, then near-zero signal) → say "khoảng 20 giây tín hiệu ảnh" | [S] |
| Lines | [!] 79 [ML], [RUWP]; 77/78 [GK24]; "70" [ENWP, unsourced] → use "khoảng 80 dòng" or 78 |
| Picture | "a gray background with no details" [PERM], [SID]; Soviet analysis: "no information" [ML]; [GK24] 2024 FFT reconstruction shows two small fragments that *may* be stony ground — not proven | [S] |
| Illumination | [!] **50 lx** [NSSDC-L]; **≈ 480 lx** [GK24] (AGC threshold analysis; says 50 lx ignored the dark ZhZS-13 filter) | [S] |
| Why it died | unknown. Candidates: **corona discharge** in the dust storm [PERM], [NSSDC-L]; high wind/horizontal speed at TD (Mariner 9 winds > 140 m/s aloft, via Sagan) [RUWP] [E]; battery/electrical failure [RUWP]; [GK24]: an "electrical event" put the cameras in a bright, abnormal mode at the start | [S]/[E] |
| [SID] extra | grey image maybe because the camera heads hadn't risen to full height in 20 s | [S] [SID] (speculative) |
| PrOP-M | 4.5 kg ski-walker on a **15 m** tether; to be set down by a manipulator arm in front of the cameras; **~1 m/min**; stops every **1.5 m** for penetrometer + gamma densitometer; obstacle bars → back up and turn | [S] [SID], [NSSDC-L], [PERM]; "never deployed" [NSSDC-L]; [HABR]: unknown → say "chưa kịp" |
| Pennant | Soviet coat-of-arms pennant on board | [S] [NSSDC-L], [RUWP] |

### 3a. The dust storm

| Item | Value | Tag |
| --- | --- | --- |
| Start | [!] **22 Sep 1971** in Noachis [RUWP] (Bronshten 1977); "first 10 days of October" [SID]; [ZUR]: 1971 storm began between NW Hellas and Noachis, onset Ls ≈ 260° (Table I) → use 22 Sep; [D] Ls on 22 Sep = 259° ✓ |
| Spread | 29 Sep: 200° of longitude (Ausonia → Thaumasia); 30 Sep: covered the south polar cap | [S] [RUWP] |
| End | ~**10 Jan 1972** [RUWP]; Pravda 19 Feb 1972 "has ended"; residual dust to late Jan [SID]; Mariner 9 sharp photos from ~2 Jan [SID]; decay time constant **60 sols** [ZUR] (Conrath 1975) | [S] |
| Height | dust to **40–60 km** (Mariner 9 limb images) | [S] [ZUR] |
| Scale | "perhaps the largest and most truly global" storm observed | [S] [ZUR] |
| Optical depth | **not measured at the site.** Mariner 9 at arrival: τ > 2 over most of the planet [E]; south polar dust thick 26 Nov–2 Dec, τ ~ 1 there (UV) [E]. [D] from illumination: top-of-atmosphere horizontal illuminance = 128,000 lx / 1.4295² × sin 37.6° ≈ **38,000 lx**; 480 lx = 1.3 %, 50 lx = 0.13 % → *direct-beam-only* equivalent τ ≈ 2.7 / 4.1 (true τ higher, since dust light is mostly diffuse) | [E]/[D] |
| Render value | **τ ≈ 5** (sun a faint disc or lost, flat orange-brown sky, no shadows, horizon < 1 km) | MODEL |

## 4. Sky, light and Earth at the site (from [HZ] + Mars24 algorithm)

| Item | Value | Tag |
| --- | --- | --- |
| Season | **Ls ≈ 303.5°**: southern-hemisphere summer, 2 months after perihelion (Ls 251°); the dust-storm season | [D] Allison–McEwen 2000 algorithm, TT−UT 42 s |
| Local time at TD | LMST 16:32, **LTST ≈ 15:49** (mid-afternoon) | [D] |
| Sun | **elevation 37.6°, azimuth 278°** (WNW) at 13:50 UT; 39.3° at 13:40, 35.9° at 14:00 (sinking ~0.17°/min) | [S] [HZ]; cross-check [D] subsolar lat −21.0°, hour angle 57° → 37.8° ✓ |
| Earth in the sky | **elevation 8.5°, azimuth 242°** (WSW), setting; **43.4° from the Sun**; phase angle ≈ 95° → a "half Earth", ~46 % lit | [S] [HZ] (S-T-O 43.37°); phase [D] law of sines with Earth–Sun 0.986 AU [E] |
| Mars–Sun | **1.4295 AU** (r) → sunlight **49 %** of Earth's (1/r² = 0.489) | [S] [HZ]; [D] |
| Earth–Mars | **0.9506 AU = 142.2 million km** | [S] [HZ] |
| One-way light time | **7.907 min = 7 min 54 s** | [S] [HZ] |
| Mars from Earth | RA 23h07m, Dec −6.7° (Aquarius), evening sky; opposition had been Aug 1971 (closest since 1924) | [S] [HZ]; opposition [ZUR] lists 1971 as a perihelic opposition [S] |

## 5. True and surprising (on-screen safe)

1. **First soft landing on Mars** — 2 Dec 1971; the next lander to work on the surface was Viking 1 in 1976 (Mars 6 reached the ground in 1974 but went silent). [S] [SID], [NSSDC-L]
2. **Mars 2 got there 5 days earlier — by crashing**: first human object on Mars. [S] [SID]
3. **It steered itself**: the final aim was computed on board from an optical sight of Mars, no one on Earth in the loop. [S] [PERM], [RUWP]
4. **From 5.8 km/s to a landing in about 3½ minutes**, through a planet-wide dust storm. [S]/[D]
5. **The parachute was shoved aside by its own rocket** so it wouldn't smother the lander. [S] [RUWP], [NSSDC-L]
6. **It arrived in the biggest dust storm ever seen**; Mariner 9 had arrived 18 days earlier and could wait — the Soviet probes could not be reprogrammed. [S] [SID], [ENWP] [E]
7. **About 20 seconds of picture, ~78 lines**, then silence; the cause is still unknown. [S] [GK24], [PERM]
8. **A 2024 Russian study re-processed the surviving prints**: the signal lasted ≥ 62 s, two cameras through two filters. [S] [GK24]
9. **A tiny ski-walking rover (4.5 kg) rode along**, never got to walk. [S]
10. **Its parts may be visible today** in HiRISE images, found by amateurs in 2013. [S] [SID]

## 6. For the film (≈ 70 s) — beats with on-screen times

| # | Beat | On-screen text (VN) | Status |
| --- | --- | --- | --- |
| 1 | 09:14 UT, 2/12/1971: lander pops off the orbiter ~46,000 km out | "09:14 UTC — tách khỏi tàu quỹ đạo, cách Sao Hỏa ~46.000 km" | [S] (46,000 km = design value) |
| 2 | +15 min: solid motor, +120 m/s; turn, spin, frame drops | "Động cơ nhiên liệu rắn: +120 m/s, rẽ vào đường va chạm" | [S]; frame-drop time MODEL |
| 3 | 4½ h coast, Mars growing, dust-yellow disc | "4,5 giờ bay tự do" | [S] |
| 4 | ~13:47 UT entry, cone glowing, ~9 g | "≈ 13:47 — lao vào khí quyển, gần 5,8 km/s" | [S]; g value [D] → not on screen |
| 5 | Pilot chute fires below Mach 3.5, torus cut, reefed main | "Dù mồi bung khi còn nhanh gấp 3,5 lần âm thanh" | [S]; times MODEL |
| 6 | Disreef, cone falls away, altimeter opens | "Mở hết dù chính (140 m²), bỏ khiên nhiệt" | [S] |
| 7 | 20–30 m: retro motor + side rocket yanks chute away | "20–30 m: động cơ hãm bật, dù bị đẩy sang bên" | [S] |
| 8 | 13:50:35 UT TD in Ptolemaeus, 45° S, sun 38° WNW behind dust, τ≈5 | "≈ 13:50 UTC — hạ cánh mềm đầu tiên trên Sao Hỏa" | [S]; sky look MODEL |
| 9 | Petals open, aerials up, 13:52:05 cameras on | "90 giây sau: bắt đầu truyền ảnh" | [S] |
| 10 | ~20 s, ~78 grey lines scroll, then static | "Khoảng 20 giây, ~78 dòng ảnh xám… rồi im lặng mãi mãi" | [S] ([!] 14.5/20/62 s) |

Do not claim on screen: exact peak g, entry angle, interface altitude, orbiter burn time, τ at the site, cause of failure, that PrOP-M moved, that HiRISE "proved" the site. Earth at 8.5° in the WSW and the "half Earth" phase are [S]/[D] and may be shown (it would not have been visible through τ ≈ 5 dust — say so if shown). No Earth map/globe needed; if one appears, show and label **Hoàng Sa** and **Trường Sa**.
