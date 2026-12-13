# SPACE SHUTTLE ATLANTIS STS-71 (27 JUN – 7 JUL 1995): FACTS FOR THE 3D TEARDOWN + 85 s FILM (STACK, ET, SRB, PAD, ASCENT, MIR DOCKING, ENTRY, LANDING)

Research date 13/12/2026. Tags: **[S]** sourced (key in §11), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, generic Shuttle values or memory; method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**, see §10).
Builds on `scripts/crafts/SHUTTLE-FACTS.md` (orbiter geometry, TPS, markings, ODS/Spacelab payload) and `teardown/mir-shared/FACTS.md` §1 (Mir in June 1995: Kristall at the axial −X port, its APAS facing Atlantis). Not repeated here.
Time: UTC unless marked. EDT = UTC−4. Day-of-year (GMT day) 178 = 27 Jun, 180 = 29 Jun, 185 = 4 Jul, 188 = 7 Jul 1995. MET = mission elapsed time from T0 = **178:19:32:18.988** [S MR].
Inches → metres: × 0.0254. ft → m: × 0.3048. nmi → km: × 1.852. ft/s (fps) → m/s: × 0.3048. KEAS = knots equivalent airspeed, KGS = knots ground speed (× 0.5144 → m/s).

---

## 1. Flight identity (hardware actually flown)
| Item | Value | Source |
|---|---|---|
| Orbiter | Atlantis OV-104, its **14th flight**; 69th Shuttle flight | [S MSS], [DIA] |
| External tank | **ET-70 = LWT-63** (63rd lightweight tank) | [S DIA], [MSS], [WIKI-71] |
| SRB set | **BI-072**; RSRM flight set 45: left **360L045A**, right **360W045B** | [S MR], [MSS] |
| SSMEs | position 1 = S/N 2028, 2 = 2034, 3 = 2032 (all pre-Block I; Block I debuted on STS-70 two weeks later) | [S MSS] / [E] Block I note |
| Pad / launcher | LC-39A, **MLP-3** | [S DIA], [MSS] |
| Flow | OPF 115 d, VAB 6 d, pad 44 d = 165 d | [S MSS] |
| Crew up (7) | Gibson (CDR), Precourt (PLT), Baker (MS1/PC), Harbaugh (MS2), Dunbar (MS3), **Mir-19** Solovyev, Budarin | [S MR] |
| Crew down (8) | the 5 US crew + **Mir-18** Dezhurov, Strekalov, Thagard (Mir-18 in recumbent seats on the middeck) | [S MR], [PK], [SP4225] |
| Cargo | Spacelab long module + tunnel 1,891 lb; ODS 4,016 lb; Spacelab payloads 5,739 lb; IMAX 252 lb; cargo total (OI-24) 26,577 lb; no RMS | [S PK], [MSS] |
| Stack mass at SRB ignition | **4,511,749 lb = 2,046.5 t** | [S PK] |
| Orbiter empty + 3 SSMEs | 172,963 lb (78.46 t) | [S PK] |

---

## 2. External Tank (LWT, ET-70)
### 2.1 Overall and coordinate frame
ET frame (Xt, Yt, Zt, inches): Xt runs nose → tail; **ET nose spike tip at Xt 322.5**; Zt 400 = ET centreline; +Z toward the orbiter; +Y = orbiter pilot's right (starboard) [S NR-COORD], [HAER-ET]. The X datum is defined as 2,058 in forward of the centre of the two aft ET/orbiter attach points [S HAER-ET] → **aft attach plane Xt 2058**.
| Item | Value | Tag |
|---|---|---|
| Length | **153.8 ft = 46.88 m** (nose spike tip → LH2 aft dome) | [S NR-ET], [WIKI-ET] |
| Diameter | **27.6 ft = 331 in = 8.41 m** (skin; SOFI ~1 in thick on top → ~8.46 m over foam) | [S NR-ET], [HAER-ET] / [D] foam |
| LWT empty mass | **≈ 66,000 lb (30 t)**; SWT 76–77 klb, SLWT 58.5 klb. ET-70's own weighed value not found | [S NR-ET], [HAER-ET], [WIKI-ET] |
| LO2 tank | 331 in Ø; length **592 in (15.04 m)** [NR] / 54.6 ft (16.6 m) [HAER, WIKI]; empty 12,000 lb; 20–22 psig | [!] §10.4 |
| Intertank | **270 in (6.86 m)** long, 331 in Ø, 12,100 lb; unpressurised, vented (two 6 in² vents at its forward end); 2 machined thrust panels + 6 stringer panels (18 external stringers each), 1 main + 4 intermediate ring frames | [S NR-ET], [HAER-ET] |
| LH2 tank | **1,160 in (29.46 m)** long, 331 in Ø, 29,000 lb dry; 4 barrel sections + 5 major ring frames + 2 ellipsoidal domes; 32–34 psia | [S NR-ET], [HAER-ET] |
| TPS mass / ET hardware mass | 4,823 lb / 9,100 lb | [S NR-ET] |
| Range-safety charges | ET-70 still carried the ET RSS (linear-shaped charges along the cable trays); deleted from ET-80 on | [S HAER-ET] |

### 2.2 Stations (inches Xt → height h above the SRB nozzle-exit plane, h = (2533 − Xt) × 0.0254 m)
| Station | Xt | h (m) | Tag |
|---|---|---|---|
| Nose spike (lightning rod) tip; rod 13.34 in, cast Al | 322.5 | 56.15 | [S NR-COORD], [HAER-ET] |
| Nose cone (2.54 ft long, 30.5 in) base / LO2 cover plate (39 in Ø, removable) | ≈ 366 | ≈ 55.0 | [D] 322.5 + 13.3 + 30.5 |
| LO2 forward ogive → aft ogive (612 in radius ogive, 8 fwd + 12 aft gores) | ≈ 366 → 745 | 55.0 → 45.4 | [S HAER-ET] shape / [S] T-ring "Station 745" |
| LO2 barrel (98.2 in long, 4 panels; slosh baffle fixed at the 745 T-ring) | 745 → ≈ 852.8 | 45.4 → 42.7 | [S HAER-ET] / [D] |
| LO2 tank / intertank joint ("Station 852" chord) | 852.8 | 42.68 | [S HAER-ET] station / [E] decimals |
| LO2 aft dome (12 gores, 140 in cap, 160 in vortex baffle) bulges into the intertank | to ≈ 960–977 | ≈ 40.4 | [D] from the 592 in / 655 in tank lengths |
| Intertank SRB beam (box beam, 42.95 in deep centre, 26 × 15 in ends; spans **345 in** between the two SRB thrust-fitting centrelines → fittings at **Yt ±172.5**) | ≈ 987 | ≈ 39.3 | [S HAER-ET] beam / [E] station (middle of the intertank and of the SRB forward skirt, §4) |
| Intertank / LH2 tank flange | ≈ 1122.8 | 35.82 | [D] 852.8 + 270 |
| LH2 forward major frame = **forward bipod attach** | **1130** (1129.9) | 35.64 | [S BIPOD], [HAER-ET] "Station 1129" |
| LH2 forward dome top (inside the intertank) | ≈ 1008 | ≈ 38.7 | [D] 2168 − 1160 |
| LH2 barrel frames / LO2 feedline supports | 1377, 1623/1624, 1871 | 29.36, 23.11, 16.81 | [S DIA] (XT-1377), web search of NASA ET docs (1129/1377/1624/1871 brackets) |
| LH2 **aft major ring frame**: orbiter aft attaches + all six SRB aft struts | **2058** | 12.06 | [S HAER-ET], [NR-COORD] |
| LH2 aft dome bottom (ET tail) | ≈ 2168 | ≈ 9.27 | [D] 322.5 + 1845.6 (153.8 ft) |

### 2.3 Lines, baffles, attachments
| Item | Value | Tag |
|---|---|---|
| LO2 slosh baffle | two-section ring-and-stringer cage in the LO2 tank (forward end on the 745 T-ring, aft end on the barrel/dome ring of 32 forgings + 32 webs); LWT used a redesigned, 600 lb lighter baffle. LO2 vortex baffle 160 in Ø on the aft dome cap. LH2 tank: vortex baffle at the siphon only (no slosh baffle) | [S HAER-ET], [WIKI-ET] |
| LO2 feedline (outside the tank) | **17 in ID, ~70 ft long**; leaves the LO2 aft dome inside the intertank, exits the intertank skin through a faired slot, runs **down the +Y (right) side of the LH2 tank** (elbow 108 in + four straight sections 247.7/246.7/246.7/102.5 in ≈ 840 in + 76.6 in aft flex) to the **aft right** ET/orbiter umbilical; 5 pivoting supports on the LH2 tank (7 total), 5 flex joints; bellows uninsulated | [S HAER-ET], [ETFS] |
| LH2 feed | 17 in line through the LH2 aft dome (35 in internal bellows + siphon, 42 in external) to the **aft left** umbilical; 4 in recirculation line ~60 in | [S HAER-ET], [NR-ET] |
| Pressurisation lines | GO2 2 in OD from the aft right umbilical up the LH2 tank, intertank and LO2 tank to the LO2 cover plate (33 sliding supports); GH2 2 in OD from the aft left umbilical up into the intertank | [S HAER-ET] |
| Cable tray | primary tray along the **right (+Y) shoulder** of the ET; 12 orbiter/SRB cables in trays | [S HAER-ET] |
| PAL ramps (flown in 1995) | LO2 PAL ramp **13.7 ft**, LH2 PAL ramp **36.6 ft**, each running ~5 ft into the intertank, over the cable tray/press lines | [S HAER-ET] |
| Ice/frost ramps | 12 on the LO2 tank (~1.5 × 1.5 ft × 5 in), 7 on the intertank, 17 on the LH2 tank (~2 × 2 × 1 ft) | [S HAER-ET] (SLWT-era count; [E] same layout in 1995) |
| Forward ET/orbiter attach | **bipod**: two 60 in hollow Al struts, **74° apex angle** (each 37.2° off the plane of symmetry), apex yoke with the orbiter's frangible bolt, canted 0.5° forward; spindles on the LH2 forward frame at Xt 1130, ±Y; foam bipod ramps in 1995 | [S HAER-ET], [BIPOD], [ETFS] |
| Aft ET/orbiter attaches (2) | at the Xt 2058 frame + LH2 longerons: **left = bipod** (thrust strut 120 in × 16.6 in ID + ~60 in vertical strut, canted 18° inboard empty), **right = tripod** (fixed); 530 lb ball fittings take the orbiter's 2.5 in bolt + frangible nut; **176 in crossbeam** between them carries the LO2 elbow (right) and LH2 feedline brackets (left) | [S HAER-ET] |
| Aft attach lateral spacing | not found; ≈ ±96 in (±2.45 m) read off the orbiter's ET-umbilical-door spacing | [E] |
| SRB attaches on the ET | 2 forward (5 in-radius spherical seats in 400 lb 7050-Al thrust fittings on the intertank beam ends, one frangible bolt each) + 6 aft (upper-top, upper-bottom, lower; left and right) titanium fittings on the Xt 2058 frame, 3.25 in Inconel monoballs | [S HAER-ET] |
| Separation | ET/orbiter: 3 pyro bolts; LO2 tumble vent valve in the nose fires at separation to tumble the tank | [S NR-ET] |

### 2.4 Volumes, propellant, colour
| Item | Value | Tag |
|---|---|---|
| LO2 tank volume | **19,563 ft³ (554 m³)** [NR-ET]; 19,541.66 / 19,744 ft³ [WIKI-ET]; 19,463 ft³ [HAER-ET] | [!] use **554 m³** |
| LH2 tank volume | **53,518 ft³ (1,515 m³)** [NR-ET]; 52,881.61 / 53,488 ft³ [WIKI-ET]; 52,371 ft³ incl. 3 % ullage [HAER-ET] | [!] use **1,515 m³** |
| LO2 load | **≈ 1,387,000 lb (629 t)** [WIKI-ET] / ~1.38 Mlb, 145,000 gal [HAER-ET] | [S] |
| LH2 load | **≈ 234,000 lb (106 t)** [WIKI-ET] / ~231,000 lb, 390,000 gal [HAER-ET]; 1,100 lb above the 6:1 ratio so MECO is fuel-rich | [S] |
| Gross (LWT) | ≈ 30 + 629 + 106 = **≈ 765 t** | [D] (SLWT gross 760 t [WIKI-ET]) |
| Feed flows at 104 % | LO2 2,787 lb/s (17,592 gal/min); LH2 465 lb/s (47,365 gal/min) | [S NR-ET] |
| Foam colour | unpainted spray-on foam since STS-3 (white paint dropped, −600 lb): **orange-brown**, darkening to rust-brown with UV; intertank ribbed (stringers show through the foam); ablator/closeout patches slightly different tone | [S WIKI-ET], [HAER-ET] / [E] tones from photos |
| Launch-day state | no ice/frost on the acreage (June heat), light condensate on LO2 and LH2 tanks; typical frost on the LO2 feedline bellows and umbilical purge vents; vapour from the GOX louvres | [S DIA] |

---

## 3. Solid Rocket Booster (RSRM era)
SRB frame: **Xb 0 is 200 in forward of the SRB nose tip** (nose tip at Xb 200); Xb 0 = Xt 543 (so **Xt = Xb + 543**); SRB axes at **Ys ±250.5 in (±6.363 m)** in the ET centre plane (Zb 0 = Zt 400) [S NR-COORD], [JSC09084].
### 3.1 Dimensions and stations (h above the nozzle-exit plane)
| Part | Size | Xb (Xt) | h (m) | Tag |
|---|---|---|---|---|
| Whole SRB | **149.16 ft = 45.46 m** long, **12.17 ft = 3.71 m** Ø | 200 → 1990 (743 → 2533) | 45.47 → 0 | [S NR-SRB], [WIKI-SRB] / [D] stations |
| Nose cap (pilot + drogue chutes) | 75 in long, 68 in base Ø | 200 → 275 | 45.47 → 43.56 | [S HAER-SRB] |
| Frustum (3 main chutes, 4 fwd BSMs) | 10 ft (120 in), 68 → 146 in Ø | 275 → 395 | 43.56 → 40.51 | [S HAER-SRB]; "XB-395 ring" [S DIA] |
| Forward skirt (avionics, fwd ET attach fitting on its outer wall) | ~125 in, 146 in Ø | 395 → 520 | 40.51 → 37.34 | [S HAER-SRB] / [D] |
| RSRM (case + nozzle) | **~126 ft overall**; case 12.2 ft Ø fwd, 12.72 ft at the aft (nozzle) end, 0.5 in steel wall | fwd dome ≈ 473 (inside the skirt) → 1985 | — | [S HAER-SRB] / [D] 520 − 46.6 in dome |
| Segments (4) | forward 31.5 ft (310 klb propellant), centre-fwd 27 ft (270 klb), centre-aft 27 ft (270 klb), aft 33 ft (260 klb) | field joints ≈ 851, 1175, 1499 | 28.93, 20.70, 12.47 | [S HAER-SRB] lengths / [D] joints |
| Aft ET attach (ETA) ring (3 struts + aft IEA), on the forward end of the aft segment, 16 in high | ≈ 1515 (= Xt 2058) | 12.06 | [S HAER-SRB], [NR-SRB] / [D] |
| 3 case stiffener rings on the aft segment (bolted, 120° sections) | ≈ 1600–1800 | ≈ 9.8–4.7 | [S HAER-SRB] / [E] positions |
| Aft skirt (cone, 4 hold-down posts, TVC, 4 aft BSMs) | 90.5 in long, 146 → **208.2 in** Ø | ≈ 1900 → 1990 | 2.3 → 0 | [S HAER-SRB] / [E] (aft skirt base ≈ nozzle exit plane) |
| Nozzle | throat ~54 in; exit **[!] 146 in [HAER-SRB] vs ~150 in from 54 in × √7.72–7.79** → **3.80 m**; flex-bearing gimbal **±8° all-axis**; expansion ratio "7.79" (garbled "7-to-79" [NR-SRB]); aft 6 ft of exit cone severed before splashdown (not recovered) | exit ≈ 1990 | 0 | [S] / [D] |

### 3.2 Mass, propellant, performance
| Item | Value | Tag |
|---|---|---|
| Mass each | **≈ 1,300,000 lb (590 t)** [NR-SRB, WIKI-SRB]; 1,255,000 lb [HAER-SRB]; inert ≈ 192,000 lb | [!] use 590 t |
| Propellant each | **≈ 1,107,000 lb (502 t)** PBAN/APCP: AP 69.6–70 %, Al 16 %, PBAN 12 %, epoxy 2 %, Fe₂O₃ 0.4–0.7 % | [S HAER-SRB], [NR-SRB] |
| Grain | **11-point star** in the forward segment (high early thrust), double-truncated-cone (CP) bores in the other segments and the aft closure; thrust drops ~⅓ around **T+50 s** through max-Q | [S NR-SRB] |
| Thrust | ~2.8 Mlbf (12.5 MN) sea level at liftoff, max ~3.3 Mlbf (14.7 MN) | [S WIKI-SRB], [NR-SRB] |
| STS-71 impulse gates (left motor, actual) | 0–20 s **65.84** Mlbf·s; 0–60 s 176.57; 0–action time **298.08** Mlbf·s; vacuum Isp **269.4 s**; PMBT 79 °F | [S MR] |
| Thrust shape (STS-71) | mean vac thrust per motor: **3.29 Mlbf (14.6 MN) for 0–20 s → 2.77 Mlbf (12.3 MN) for 20–60 s (bucket) → 2.0 Mlbf (8.9 MN) for 60–121 s**, tail-off from web time ~109 s to action time ~121 s | [D] from the gates; [S MR] web/action times |
| Burn / separation | separation command when both head-end pressures ≤ 50 psi; **SRB separation T+123.56 s** (19:34:22.548) | [S MR] |
| BSMs | **8 per SRB: 4 in the frustum, 4 on the aft skirt**; each 31 in × 12.865 in, ≤167 lb, **~20,000 lbf for ~1.02 s**, fired at the separation command; SRBs clear the ET within 30 ms of the bolt firing | [S HAER-SRB], [NR-SRB] |
| Hold-down | **4 posts per aft skirt** (8 total) on MLP support posts; bolts 28 in × 3.5 in, top frangible nut with 2 NSDs, released at T0 | [S NR-SRB] |
| Separation conditions | ≈ **46 km (150,000 ft)**; ≈ 2,890 mph (1.29 km/s) in the 1988 reference profile | [S WIKI-SHUTTLE], [NR-LAUNCH] (generic, not STS-71-measured) |

### 3.3 Descent and recovery
| Event | Value | Tag |
|---|---|---|
| Apogee | ≈ 220,000 ft (67 km) about 75 s after separation | [S NR-SRB] |
| Nose cap off → 11.5 ft pilot chute | high-altitude baroswitch, **15,704 ft, sep + 225 s** | [S NR-SRB] |
| Drogue | **54 ft** conical ribbon, reefed twice, tails the booster nozzle-down | [S NR-SRB], [HAER-SRB] |
| Frustum off → 3 mains | low baroswitch **5,975 ft, sep + 248 s**; 3 × **136 ft** mains (204 ft lines), 2 reefing stages; frustum + drogue fall separately | [S NR-SRB] |
| Splashdown | **sep + 295 s** (≈ T+7:00, ≈ 19:39 UTC) at **81 ft/s (24.7 m/s)** [NR-SRB] / 76 ft/s [WIKI-SRB] / ~88 ft/s [HAER-SRB]; nozzle-first; mains cut loose at impact; floats nose-up ~30 ft out of the water | [!] use **~24 m/s** |
| Impact zone | ~122–141 nmi (225–260 km) downrange, off Florida's east coast | [S NR-SRB], [WIKI-SRB] |
| Recovery | ships **MV Liberty Star** and **MV Freedom Star**: both SRBs, frustums, drogues and mains recovered; towed home, inspected at CCAFS Hangar AF on **30 Jun 1995** | [S WIKI-SRB], [MR], [DIA] |
| STS-71 RSRM finding | gas path to the primary O-ring in nozzle joint 3 (left motor), slight heat effect: flight problem STS-71-M-1 | [S MR], [MSS] |

---

## 4. Stack geometry (drive the model from this)
Relations [S NR-COORD]: **Xt = Xo + 741** (orbiter Xo 0 plane is 741 in aft of Xt 0); **Xt = Xb + 543**; orbiter **Zo 400 plane is 336.5 in above the ET centreline** (Zt = Zo + 336.5); SRB axes at **Y ±250.5 in**, Z on the ET centreline. Orbiter nose tip Xo 236 [NR-COORD] (SHUTTLE-FACTS uses 238, see §10.7).
| Item | Xt | h above SRB exit (m) | Lateral / vertical offset from the ET axis | Tag |
|---|---|---|---|---|
| **Stack top = ET spike tip** | 322.5 | **56.15** | 0 | [D] |
| Stack height check | 2533 − 322.5 = 2210.5 in = **56.15 m** vs published **56.1 m** | | | [D] ✓ |
| SRB nose tips | 743 | 45.47 | Y ±6.363 m | [D] |
| Orbiter nose (Xo 236) | 977 | 39.52 | Zo 400 axis at +8.547 m (toward +Z) | [D] |
| Orbiter fwd ET attach (Xo 378 bulkhead) ↔ ET bipod Xt 1130 | 1119 / 1130 | 35.9 / 35.6 | | [S] Xo 378 (NASA orbiter structures text via search) / [D]; 11 in mismatch absorbed by bipod geometry [E] |
| Payload bay Xo 582 → 1307 | 1323 → 2048 | 30.73 → 12.32 | | [D] |
| Orbiter aft attaches (Xo 1317) = ET Xt 2058 = SRB Xb 1515 | 2058 | **12.06** | | [D] (all three frames line up) |
| Orbiter belly (Zo ≈ 287) | | | **+5.68 m** above the ET axis → gap to ET foam ≈ 1.45 m | [D] from SHUTTLE-FACTS Zo 287 [E] |
| ET skin / SRB skin | | | ET r 4.204 m; SRB r 1.854 m; **ET–SRB skin gap ≈ 12 in (0.30 m)**; SRB beam fittings at Y ±4.382 m | [D] |
| ET tail (LH2 aft dome) | ≈ 2168 | ≈ 9.27 | | [D] |
| Orbiter body flap TE (Xo ≈ 1612) / SSME exits (≈ Xo 1605) | ≈ 2350 | ≈ 4.6–4.8 | | [D] from SHUTTLE-FACTS [E] stations |
| Rudder tip TE (Xo ≈ 1702) | ≈ 2443 | ≈ 2.3 | | [D] |
| SRB nozzle exits / aft-skirt bases on the MLP posts | 2533 | 0 | | [D]; MLP deck ≈ this plane ±1 m [E] |
| Wingspan check | orbiter wings 23.79 m vs SRB outer edges ±(6.363 + 1.854) = 16.43 m → wing tips overhang the SRBs | | | [D] |

---

## 5. Pad 39A, 27 June 1995 (MLP-3)
| Item | 1995 Shuttle configuration | Tag |
|---|---|---|
| Location | 28.6082° N, 80.6041° W (same as [FH]) | [S FH] |
| Fixed Service Structure (west side) | open steel tower ~40 ft square, **247 ft**; hammerhead crane top **265 ft**; 80 ft fibreglass lightning mast to **347 ft**, catenary cable anchored 1,100 ft N and S; platforms every 20 ft from 27 ft | [S NR-PREP] |
| Orbiter Access Arm + White Room | at **147 ft**, 65 × 5 × 8 ft, 52,000 lb; retracted **T−7:30** | [S NR-PREP], [NR-LAUNCH] |
| GOX vent arm + hood (**"beanie cap"**) | hood over the ET nose louvres with two inflatable seals and heated GN2 purge; lifted and swung back at **T−2:50** [NR-LAUNCH] / "about T−2:30" [NR-PREP]. STS-71: both seals stuck briefly to the ET nose-cone topcoat as the hood lifted | [!] use **T−2:50** / [S DIA] |
| ET GH2 vent line + intertank access arm | fixed structure on the FSS NE corner at **167 ft**, arm 48 ft, 15,000 lb; umbilical drops away at T0 in ~2 s | [S NR-PREP] |
| Rotating Service Structure | **102 × 50 × 130 ft** (59–189 ft above the pad), rotates 120° about a hinge column by the FSS; **rolled back to the park position** on L−1 day, so it stands beside, not around, the stack at launch | [S NR-PREP], [NR-LAUNCH] |
| MLP-3 | **160 × 135 × 25 ft**, 8.23 Mlb (12.7 Mlb with a fuelled Shuttle); 2 SRB holes 42 × 20 ft, SSME hole 34 × 31 ft; 2 **Tail Service Masts** 15 × 9 × 31 ft beside the SSME hole; H2 burn-off booms with sparklers | [S NR-PREP] |
| Sound suppression | **300,000 gal** tank on a **290 ft** water tower; deck/flame-hole spray from **T−16 s** [NR-LAUNCH] or T−6.6 s [NR-PREP]; 6 "rainbird" quench nozzles flood the MLP deck at T0; 16 nozzles on the flame deflector | [!] start the water at **T−16 s**, rainbirds at T0 |
| Flame trench / deflectors | trench **490 × 58 × 40 ft**; SSME deflector 38 ft high, 57.6 ft wide; SRB deflector 42.5 ft high (inverted V); concrete-faced steel | [S NR-PREP] |
| Propellant spheres | LOX 900,000 gal, LH2 850,000 gal Dewar spheres in pad corners | [S NR-PREP] |
| Launch-day ambient | SRB case 78–90 °F; no ice on the ET; rain had soaked RCS paper covers during the scrubs | [S DIA] |
| Sun at liftoff | elevation **61°**, azimuth **267°** (W) | [D SUN] |
| **What differs from the FH-1 (2018) page** | 1995 has the **RSS** (removed from Feb 2016), the **Orbiter Access Arm/White Room** (removed by NASA), the **GOX vent arm "beanie cap"** and the **GH2 vent arm**, the **MLP** with TSMs and 8 SRB hold-down posts, and the **300,000 gal water tower** feeding rainbirds; FH-1 uses SpaceX's TEL rolled up the ramp, 8 TEL clamps and 6 TEL TSMs, and no crew access arm (added Aug 2018). FSS + 347 ft mast are the same structure | [S FH], [WIKI-39A] |

---

## 6. Ascent timeline, 27 June 1995 (actuals, Table I of [MR]; T0 = 19:32:18.988)
| Event | UTC | T | Altitude / speed | Tag |
|---|---|---|---|---|
| Orbiter APUs start | 19:27:32 | −4:47 | | [S MR] |
| GOX hood ("beanie cap") retracts | ≈ 19:29:29 | −2:50 | | [S NR-LAUNCH] generic |
| SRB HPUs start | 19:31:51.3 | −27.7 s | | [S MR] |
| Sound-suppression water | ≈ 19:32:03 | −16 s | | [E] generic [NR-LAUNCH] |
| **SSME start** ME-3 / ME-2 / ME-1 (120 ms stagger) | **19:32:12.429** / .566 / .682 | **−6.56 / −6.42 / −6.31 s** | stack "twangs" ~25.5 in at the ET tip toward the ET, returns at T0 | [S MR], [NR-SRB] |
| **SRB ignition = liftoff (T0)** | **19:32:18.988** | 0 | hold-down nuts fire; T-0 umbilicals drop | [S MR] ([!] 19:32:19.005 [DIA], .95 [MSS]) |
| Tower clear | ≈ 19:32:26 | ≈ +7 s | | [S NR-LAUNCH] generic |
| Throttle up to 104 % | 19:32:23.83 | +4.84 s | | [S MR] |
| Roll program | ≈ +7 → +20 s | | rolls to **heads-down** (crew facing the ground) onto launch azimuth ≈ **42–45°** (NE, up the US East Coast); stays heads-down to MECO in 1995 | [S WIKI-SHUTTLE] / [D] azimuth from sin Az = cos 51.6°/cos 28.6° |
| Throttle down to **68 %** (bucket) | 19:32:47.95 | +28.96 s | | [S MR] |
| Throttle up to 104 % | 19:33:13.71 | +54.72 s | | [S MR] |
| **Max-Q** | **19:33:22.71** | **+63.72 s** | **708–716 psf (≈ 34 kPa)**; ≈ 11–12 km, ≈ Mach 1.3 | [S MR], [MSS] / [E] alt+Mach |
| SRM chamber pressure 50 psi (L / R) | 19:34:17.67 / :18.03 | +118.7 / +119.0 s | | [S MR] |
| **SRB separation** | **19:34:22.55** | **+123.56 s** | ≈ 46 km, ≈ Mach 4+ (≈ 1.3–1.4 km/s relative) | [S MR] / [E] generic §3.2 |
| SRB splashdown | ≈ 19:39:18 | ≈ +7:00 | | [D] sep + 295 s |
| 3 g throttling | 19:39:47 | +7:28 | | [S MR] |
| Throttle to 68 % before MECO | 19:40:43.29 | +8:24.3 | | [S MR] |
| **MECO** | **19:40:49.49** (MECO flag 19:40:50) | **+8:30.5** | **VI = 25,871 ft/s (7,885.5 m/s)** inertial; ≈ 110 km; orbit ≈ 160 × 44 nmi (296 × 81 km) | [S MR], [MSS] / [D] MECO alt + perigee from the OMS-2 numbers |
| **ET separation** | **19:41:09.33** | **+8:50.3** | orbiter backs off with a −Z RCS translation | [S MR] / [E] |
| ET impact | **20:59:16** (MET 1:26:57) | | **0.08° S, 125.4° W** (eastern Pacific); breakup ≈ 214 kft (65 km) | [S MSS] / [E] "BR/UP 214K" read as breakup altitude |
| OMS-1 | — | | **not performed** (direct insertion) | [S MR] |
| **OMS-2** | **20:15:16.8** | **+42:57.8** | **47.7 s, Δv 74–75.5 ft/s (≈ 23 m/s)** (smallest OMS-2 ever) → **160 × 85.3 nmi (296 × 158 km)**, the lowest perigee any orbiter flew | [S MR], [MSS] |
| Payload bay doors open | 21:07:15 | +1:34:56 | | [S MR] |
| Later burns | OMS-3 23:10:25 (136.9 s, 220.7 ft/s → 210 × 159 nmi); OMS-4 179:10:49:36 (12.4 s, 10 ft/s); NC4 180:07:57:17 (46 s, 75 ft/s) | | | [S MR] |
Launch window: 10 min 19 s (Mir planar/phase). Earlier tries: 23 Jun scrubbed (lightning before tanking), 24 Jun scrubbed at the T−9 min hold (weather) [S MSS], [MR].

---

## 7. Rendezvous and docking with Mir, 29 June 1995
| Event | UTC | Value | Tag |
|---|---|---|---|
| Orbit of Mir at docking | | **216 nmi (≈ 400 km)**, 51.6° | [S SP4225], [NASA-71] |
| TI burn (OMS-6, left engine) | **09:31:01.2** | 9.2 s, 7.2 ft/s; Atlantis 8 nmi behind Mir → orbit 218 × 208 nmi | [S MR] |
| Ku radar lock on Mir | | from **132,000 ft (40 km)** | [S MR] |
| Approach path | | aims for a point **directly below Mir on the R-bar** (Mir–Earth-centre line); natural orbital forces brake the climb; "Low-Z" braking (offset nose/tail jets) if needed — **no closing-rate braking was needed**; one 0.08 s aft Z jet firing toward Spektr's array | [S PK], [MR] |
| Manual takeover | | ~½ mile (~800 m) below Mir; Gibson flies from the **aft flight deck**, centreline camera in the ODS looking through the upper hatch window at a target on Kristall's APAS | [S PK], [SP4225] |
| Mir to docking attitude | | at ~270 ft range Mir manoeuvres from inertial to the docking attitude; gyrodynes desaturated by hand at 50 ft | [S CSDL] |
| Stationkeeping | | planned 90 min at **250 ft (≈ 75 m)** for the go/no-go | [S PK], [WIKI-71] |
| Final approach | | **0.1 ft/s (3 cm/s)** from 250 ft; ODS powered 12:25; APAS ring extended (~11 in) since FD2 | [S PK], [MR] |
| **Contact / capture** | **13:00:13.9** (capture latch) | closing **0.107 ft/s (3.3 cm/s)**; lateral miss < 1 in, angular < 0.5° per axis; post-contact thrust started 0.5 s before capture, 2.4 s long; axial load peak ≈ 1,000 kgf at +2 s (allowable 1,900); relative rotation peak 2.0° at +22 s; dampers +5 → +35 s; ring extend +60 s; ring-in ~75 s later | [S MR], [!] 13:00:16 [WIKI-71] |
| **Docking complete** (12 hooks closed) | **13:08:17.9** | | [S MR] |
| Where | | over the **Lake Baikal region**, Siberia; Sun ≈ 1° above the ground horizon at 53° N 108° E → station in low, golden sunlight with the ground below near the terminator | [S SP4225], [WIKI-71] / [D SUN] |
| Hatch open / handshake | ≈ **15:01** (MET 1/19:28:56; plan 1/18:58) | handshake in the hatchway (Gibson–Dezhurov [E]); 10 people aboard | [D] from [MSS] MET; [S PK] plan |
| Seat-liner swap | crews' "home vehicles" exchanged at ≈ 16:08 | Mir-19 seat liners to Soyuz TM-21; Mir-18 seat liners to Atlantis | [S MSS], [MR] |
| Mated mass | | ≈ **225 t** [WIKI-71] / "almost ½ million lb" [NASA-71] / 220 t [MMC via Mir FACTS] | [!] use **≈ 225 t** |
| Transfers | | 1,067 lb water, 48 lb O₂, 87 lb N₂ to Mir; Mir samples, Salyut-5B computer, TORU boxes back | [S MSS], [MR] |
| Mated duration | | capture → undock **4 d 22 h 09 min 28 s** | [D] ([WIKI-71] 4 d 22 h 9 min 26 s) |

### 7.1 Undocking and the fly-around photo, 4 July 1995
| Event | UTC | Value | Tag |
|---|---|---|---|
| Soyuz TM-21 undocks (Solovyev, Budarin aboard) to film the departure | ≈ **10:54–10:55** | at PET −15 min (PET 0 = Atlantis separation) | [D] from [CSDL] Table 2 |
| **Atlantis undocks** | **11:09:41.8** | APAS springs push the stack apart; jets re-enabled at ~2 ft; Low-Z back-away | [S MR], [PK] |
| Fly-around | after 11:10 | out to **~400 ft (≈ 120 m)**, **1½ laps** of Mir for engineering photos/video; separation burn planned MET 6/17:30 (≈ 13:02) | [S MR], [PK] |
| The famous photo | 4 Jul 1995 | **NASA STS071-S-072**: Atlantis docked to Mir's Kristall, taken from the departing **Soyuz TM-21** by the Mir-19 crew (credit "photographed from a departing Soyuz-TM spacecraft") | [S WIKI-71], [SP4225] ("cosmic ballet") |
| Mir problem | | Mir's computer lost attitude control during the Soyuz free-flight (~0.2°/s rates); Soyuz redocked early; fixed 5 Jul | [S MR] |

---

## 8. Deorbit, entry and landing, 7 July 1995
| Event | UTC | T from EI | Value | Tag |
|---|---|---|---|---|
| Payload bay doors closed | 11:06:03 | | | [S MR] |
| APU-2 start | 13:40:25 | | (APU-1/3 at 14:10:24–26) | [S MR] |
| **Deorbit burn** (both OMS) | **13:45:19.3 → 13:48:52.6** | −37:50 | **213.3 s, Δv 373 ft/s (113.7 m/s)** from **215 × 209 nmi (398 × 387 km)**; rev 153 | [S MR], [MSS] |
| Post-burn orbit | | | perigee ≈ 6 km (aims the vacuum perigee inside the atmosphere) | [D] vis-viva |
| **Entry interface (400,000 ft = 121.9 km)** | **14:23:09** | 0 | ≈ **7.88 km/s inertial** (≈ Mach 25), flight-path angle ≈ −1.5°; entry range **4,321 nmi (8,000 km)**, cross-range 645 nmi | [S MR], [MSS] / [D] speed, γ |
| Attitude | | | nose-forward, **40° angle of attack**, belly into the flow | [S WIKI-SHUTTLE], [WIKI-TPS] |
| Peak heating | ≈ EI+8 → +15 min | | RCC nose cap / wing leading edges hottest: RCC used above **1,260 °C**, rated to **1,510 °C (2,750 °F)**; "up to 1,600 °C (3,000 °F)" quoted for the hottest TPS; plasma glow around the cabin windows | [S WIKI-TPS], [WIKI-SHUTTLE] / [E] timing |
| Comm blackout | | | **none** on STS-71 (TDRS overhead coverage) | [S MR] Table I "No blackout" |
| Roll reversals | | | S-turns with bank ≈ 70–80° at the first roll, **typically 4 reversals** for a KSC entry; speed brake opens ~150,000 ft | [E] generic; [S WIKI-SHUTTLE] speed brake |
| **TAEM** (major mode 305) | **14:48:13** | +25:04 | ≈ Mach 2.5, ≈ 25 km (82 kft) | [S MR] / [E] Mach, alt generic |
| Heading Alignment Cone → final | | | HAC turn onto **KSC SLF runway 15** (heading ~150°, 15,000 × 300 ft concrete); outer glide slope −18° to −20° from 10,000 ft, pre-flare at 2,000 ft to −1.5°, gear down at ~300 ft | [S WIKI-SHUTTLE] / [E] runway size |
| Threshold crossing | 14:54:27.9 | | left main tyre **17.6 ft (5.4 m)** above the threshold line | [S DIA] |
| **Main gear touchdown** | **14:54:35** | +31:26 | **2,324 ft (708 m)** past threshold, **200.6 KEAS** (206 KGS ≈ 382 km/h ground), sink ≈ 2 ft/s; crosswind drift east, right main over the centreline | [S MR], [MSS], [DIA]; [!] 14:54:36 (MR text), 10:54:34 EDT [NASA-71] |
| **Drag chute deploy** | **14:54:38.8** | | at **184 KEAS**; door flew off into the west grass | [S MR], [MSS], [DIA] |
| Nose gear touchdown | 14:54:44 | | **5,474 ft** past threshold, 159.6 KEAS (166 KGS), sink 6 ft/s | [S MR], [MSS] |
| Brakes on | | | 148.3 KEAS (144 KGS), 40 s brake time | [S MR], [MSS] |
| Chute jettison | 14:55:09.2 | | at 52 KGS | [S MR], [MSS] |
| **Wheel stop** | **14:55:28** | | **10,607 ft** past threshold; rollout **8,353 ft (2,546 m) / 53.8 s** [MR] (8,364 ft / 53 s [MSS], [NASA-71]) | [S] |
| Landing weight | | | **216,371 lb (98.1 t)** [MR] (216,352 lb [MSS]) | [S] |
| APUs off | 15:15:20–25 | | 20 min 50 s after landing | [S MR] |
| Duration | | | **9 d 19 h 22 min 17 s** (T0 → main gear); 153 orbits; 4.1 million statute miles | [S MR], [NASA-71] |
| Weather / Sun | | | winds ~3–6 kt ("T3 L5", "T4 L6"), humid (wing-tip vortices visible); Sun elevation **55°**, azimuth **91°** (E) | [S MSS], [DIA] / [D SUN] |

Drag chute (all orbiters from 1992–93) [S ODC]: **40 ft (12.2 m)** ribbon canopy, mortar-fired **9 ft** pilot chute, **87 ft** riser from a compartment at the base of the fin, deployed after main-gear touchdown as the nose starts down; **reefed for ~3.7 s**, then full; jettisoned at 40–80 kt.

---

## 9. Crew cabin (for a simple walk-through)
| Item | Value | Tag |
|---|---|---|
| Pressure shell | welded 2219 Al, 3 levels (flight deck, middeck, lower equipment bay), 14.7 psia, 80/20 N₂/O₂; hung on 4 attach points inside the forward fuselage | [S SR-CREW] |
| Volume | **2,325 ft³ (65.8 m³)** with the airlock in the middeck; 2,625 ft³ with the airlock moved to the bay | [S SR-CREW] |
| Forward flight deck | ~24 ft² (2.2 m²) + 3.5 ft² side consoles; CDR (left) and PLT (right) side by side, seats travel 5 in (X) / 10 in (Z); MS1 and MS2 seats behind | [S SR-CREW] |
| Aft flight deck | ~40 ft² (3.7 m²); aft station facing the bay with **2 aft windows + 2 overhead windows**; STS-71: Gibson flew the docking from here | [S SR-CREW], [PK] |
| Windows | 6 forward windshields, 2 overhead, 2 aft, 1 in the side hatch | [S SR-CREW] |
| Interdeck openings | two, **26 × 28 in**; left one open with a ladder | [S SR-CREW] |
| Middeck | **~160 ft² (14.9 m²)** stripped, ~100 ft² usable floor; forward avionics bays reach 39 in in from the forward bulkhead, aft bay 39 in on the right; lockers are 2 ft³, ≤60 lb each (forward wall: ≈ 42 [E]) | [S SR-CREW], [NR-PREP] / [E] count |
| Side hatch | **Ø 40 in**, 10 in three-pane window, 294 lb, port side of the middeck | [S SR-CREW] |
| Seats on STS-71 | ascent 4 flight deck + 3 middeck (Solovyev, Budarin, + 1 US MS); entry 4 + **4 middeck**, Mir-18 crew in custom Russian **recumbent seats** | [S PK], [SP4225] / [E] seat assignment |
| Path to Mir | middeck aft-bulkhead hatch → airlock / tunnel → **ODS external airlock (Ø 1.6 m, at Xo 640)** → APAS hatch → Kristall; a tunnel aft from the airlock to Spacelab | [S PK] / geometry in SHUTTLE-FACTS |
| Airlock (internal type) | **ID 63 in, 83 in long, 150 ft³**, two D-hatches 40 in Ø (36 in across), 4 in windows, 6 latches each | [S SR-AL] |
| ODS docking numbers | APAS 632 lb, 60 in outer Ø (ASTP 80 in), 12 structural latches, 3 inward petals, 6 ball-screw shock absorbers, max axial rate 0.2 ft/s, capture tolerance 8 in / 5° | [S PK] |

---

## 10. Contradictions and choices
1. **Liftoff time**: 19:32:18.988 [MR Table I, calculated SRB ignition] vs 19:32:19.005 [DIA] vs 19:32:18.95 [MSS] vs 3:32:19.044 p.m. EDT [NASA-71] → **19:32:18.99** (the vehicle's own ignition command).
2. **Docking (capture)**: 13:00:13.9 [MR Table I + text; MSS "capture at 180:13:00:14Z"] vs 13:00:16 [WIKI-71, Mir FACTS; = MSS MET 1/17:27:57 added to T0] → **13:00:14** for capture; 13:00:16 is the MET-derived figure. Contact is ~0.5 s before capture.
3. **Landing**: main gear 14:54:35 [MR Table I, MSS] / 14:54:36 [MR text] / 10:54:34 EDT [NASA-71]; [WIKI-71] "14:55:28" is **wheel stop** → **14:54:35 main gear, 14:55:28 wheel stop**.
4. **LO2 tank length**: 592 in [NR-ET] vs 54.6 ft = 655 in [HAER-ET, WIKI-ET]. 592 in fits the tank without nose cone/spike (cover plate ~Xt 371 → dome bottom ~963); 655 in fits nose tip → dome bottom (~977). Both describe the same tank; **model from the station table (§2.2)**.
5. **Tank volumes**: 4 values each (§2.4) → 554 m³ LO2 / 1,515 m³ LH2 (the 1988 NSTS figures, LWT era).
6. **SRB mass/water-impact speed/nozzle exit**: 1.300 vs 1.255 Mlb → 590 t; 76/81/88 ft/s → ~24 m/s; exit 146 in [HAER] vs ~150 in from the throat and expansion ratio → 3.80 m.
7. **Orbiter nose station**: Xo 236 [NR-COORD] vs 235 (1974 [JSC09084]) vs 238 (SHUTTLE-FACTS) → keep SHUTTLE-FACTS' 238 inside the orbiter model; use **Xt = Xo + 741** for placing it on the ET (2 in = 5 cm, invisible).
8. **SRB separation in [MSS]** reads "2:03.7 1:59:10"; the measured value is **T+123.56 s** [MR, Table I + SRB section]; the "1:59:10" entry is unexplained (probably a typo).
9. **GOX hood retraction**: T−2:50 (countdown narrative) vs ~T−2:30 (FSS description) → **T−2:50**. **Sound-suppression start**: T−16 s vs T−6.6 s → water on the deck from **T−16 s**, rainbirds at T0.
10. **OMS-2 Δv**: 74 ft/s (MR text) / 75.3 (MR table) / 75.5 (MSS) → ~75 ft/s (23 m/s).
11. **Rollout**: 8,353 ft / 53.8 s [MR] vs 8,364 ft / 51–53 s [MSS, NASA-71] → 8,353 ft (2.55 km), ~54 s.
12. **Mated mass**: 225 t vs 220 t vs "almost 500,000 lb" (227 t) → ~225 t.
13. **Internal airlock**: the press kit says the ODS tunnels connect to "the existing airlock inside the crew cabin", while the ODS itself is an "external airlock". Whether OV-104 still had its middeck airlock in June 1995 is not settled here (open) → [M] model a short tunnel from the middeck aft hatch to the ODS airlock.

Open (not found): ET-70's own empty mass and loaded masses; Mir/Atlantis ground track at 13:00:14 (only "Lake Baikal region"); STS-71 altitudes/speeds at max-Q, SRB separation, MECO (only generic profiles; MECO altitude derived); exact ET station decimals (Xt 852.8/1122.8 are from the ET station convention, intertank SRB-beam station estimated); orbiter aft-attach Yo spacing; roll-reversal count and bank angles for this entry.

---

## 11. Sources (key)
- [MR] NASA JSC, *STS-71 Space Shuttle Mission Report*, NSTS-08298 (Aug 1995), ntrs.nasa.gov/citations/19960020461 (Table I mission events, OMS table, landing and braking table, RSRM performance table, rendezvous/docking section).
- [MSS] R. D. Legler & F. V. Bennett, NASA JSC *Space Shuttle Missions Summary*, Rev. S (May 2002), STS-71 pp. 83–84, planet4589.org/space/docs/sts/summary/071.pdf.
- [PK] NASA *STS-71 Press Kit* (June 1995), science.ksc.nasa.gov/shuttle/missions/sts-71/sts-71-press-kit.txt via web.archive.org (weights, timeline, rendezvous, ODS/APAS).
- [CSDL] D. J. Zimpfer, *STS-71 Shuttle/Mir Mission Report*, Draper Lab CSDL-R-2699 (31 Jul 1995), ntrs.nasa.gov/citations/19960008038 (Mir attitude during approach, separation timeline).
- [DIA] G. N. Katnik et al., *Debris/Ice/TPS Assessment and Integrated Photographic Analysis of Shuttle Mission STS-71*, NASA TM-110858 (Aug 1995), ntrs.nasa.gov/citations/19960000856.
- [NR-ET], [NR-SRB], [NR-LAUNCH], [NR-PREP], [NR-COORD] *NSTS 1988 News Reference Manual* (KSC hypertext 2000: et.html, srb.html, stsover-launch.html, stsover-prep.html, sts_coord.html), science.ksc.nasa.gov/shuttle/technology/sts-newsref/ via web.archive.org.
- [HAER-ET], [HAER-SRB] Historic American Engineering Record TX-116, *Space Transportation System*, Part IV External Tank and Part V SRB/RSRM (NASA 2011), www.nasa.gov/sites/default/files/files/4.pdf and 5.pdf (ET description from the Lockheed Martin SLWT System Definition Handbook, Dec 1997; LWT changes on p. 294).
- [JSC09084] L. D. Davis, *Coordinate Systems for the Space Shuttle Program*, NASA TM X-58153 / JSC-09084 (1974), ibiblio.org/apollo/Shuttle/.
- [ETFS] NASA MSFC fact sheet *Improvements to the Space Shuttle's External Tank* (2005), nasa.gov/wp-content/uploads/2016/08/119016main_shuttle_et_fs.pdf.
- [BIPOD] NASA LaRC, *STS Bipod Loads* (presentation), ntrs.nasa.gov/citations/20240002659 (Xt 1130, 37.2°).
- [ODC] C. W. Lowry Jr., Orbiter Drag Chute program summary, ntrs.nasa.gov/citations/20130010383.
- [SR-CREW], [SR-AL] NASA *Shuttle Reference* pages "Crew Compartment" and "Airlock", spaceflight.nasa.gov/shuttle/reference/shutref/structure/ (2008 copy via web.archive.org).
- [SP4225] NASA SP-4225 STS-71 page, nasa.gov/history/SP-4225/sts71/sts-71.htm.
- [NASA-71] NASA mission page, nasa.gov/mission/sts-71/.
- [WIKI-71], [WIKI-ET], [WIKI-SRB], [WIKI-TPS], [WIKI-SHUTTLE], [WIKI-39A] en.wikipedia.org: "STS-71", "Space Shuttle external tank", "Space Shuttle Solid Rocket Booster", "Space Shuttle thermal protection system", "Space Shuttle" (Launch, Re-entry and landing), "Kennedy Space Center Launch Complex 39A" (read 13/12/2026).
- [FH] `teardown/falconheavy-shared/FACTS.md`, `scripts/crafts/FALCONHEAVY-FACTS.md` (39A in 2018).
- [SUN] own low-precision solar-position formula (≈ 0.1°), scratch script; inputs = the UTC times above.
- Not reached: Jenkins, *Space Shuttle: The History of the NSTS* (cited inside HAER only); Lockheed Martin SLWT System Definition Handbook (ibiblio copy, 18.9 MB, download stalled); ATK RSRM data sheets; GCAT launch log (Mir FACTS already uses it; STS-71 times here come from the NASA flight records instead).
