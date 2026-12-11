# INTERNATIONAL SPACE STATION, CONFIGURATION OF 1–2 DECEMBER 2025 ("FULL HOUSE": ALL 8 PORTS OCCUPIED), FACTS FOR THE 3D TEARDOWN (EXTERIOR + INTERIOR WALK-THROUGH)

Research date 11/12/2026. Tags: **[S]** sourced (key in §8), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, drawings, memory or secondary source: method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**).
Frame: ISS body frame (ISS Analysis Coordinate System): **+X = forward (velocity, toward Harmony/PMA-2), +Y = starboard (Columbus side), +Z = nadir (Earth)** [S] [PIMS-TEA]. `scripts/crafts/iss.mjs` uses three.js +x = ISS +X, +y = ISS −Z (zenith), +z = ISS +Y; keep that mapping.
Time: UTC unless marked (EST = UTC−5).

## 0. Corrections to `scripts/crafts/iss.mjs` (2020 builder, values "from memory")

| `S` key / code | iss.mjs | Correct | Tag |
|---|---|---|---|
| `harmony` | L 7.2, r 2.2 (Ø 4.4) | **L 6.706 m, Ø 4.48 m** (ESA). NASA guide 6.7 × 4.3 m; 7.2 × 4.4 m is ASI's figure | [!] [ESA-N2] / [G15] / ASI → **6.706 × 4.48** |
| `unity` | L 5.5, r 2.3 (Ø 4.6) | L 5.5 m; Ø **4.3 m** in [G15]; 4.57 m (15 ft) in older NASA material | [!] [G15] vs [E] memory of old NASA fact sheets → **4.4 m** [M] midway until a drawing is found |
| `zarya` | L 12.6 | **12.99 m** [G15], [KIT], [TSPK]; 12.56 m only on Wikipedia | [!] → **12.99** |
| `zvezda` | L 13.1, Ø 4.15 (r 2.1) | OK: 13.1 m, Ø 4.15 m (large section); small section Ø **2.9 m** — the builder draws one fat cylinder | [S] [G15], [ZAK]; small section [S] RuSpace via [RUS-AG] |
| `pma` | r0 0.95, r1 1.4, L 1.9 | **L 1.86 m, Ø 1.9 m wide end → 1.37 m narrow end, the two end rings offset 28 in (0.71 m) sideways** (a bent cone, not a straight one) | [S] [G15] |
| `ida` | r 0.95, L 0.45 | **height 42 in = 1.07 m** [S] NASA; mass 526 kg [E] secondary (NASA blog: ~1,000 lb); outer Ø ~2.4 m [E] secondary; passage Ø 0.8 m [S] `DRAGON-FACTS.md` | [S]/[E] |
| `truss.L` 109 | used as truss length | 109 m is the span **across the arrays** (outer wing edge to outer wing edge). The truss itself P6–S6 is **95 m** [G15] (NASA facts page: 94 m) | [S] [G15], [NFF] |
| `ieas` ±37, ±53 | IEA centres | ±53 + half a wing (5.8) gives 118 m span, > 109 m. Use **inboard pairs ≈ ±32.5 m, outboard pairs ≈ ±48.4 m** (see §4.1 derivation) | [E]/[D] |
| SARJ at ±29 | | **≈ ±26 m** (between S3 and S4, 6–7 m outboard of the S1/S3 joint) | [E] §4.1 |
| `wing` 34.7 × 11.6 | | OK: **35.05 × 11.58 m** (115 × 38 ft); active blanket length 107 ft (32.6 m) | [S] [LM06] |
| `radiator` 23.3 × 3.4 × 3 | | OK [S] [ATCS]: 3 ORUs per wing, **8 panels** per ORU, white Z-93 | [S] |
| PV radiator 3.4 × 13 | | **3.12 × 13.6 m**, 7 panels, one per IEA | [S] [ATCS] |
| Zarya wings drawn deployed | | **Furled since Oct 2007**; short folded stacks (port stack up to ~1 m more extended than the CAD model) | [S] [NTRS-FGB] |
| Zvezda wings 2 × 13 m | | span **29.7 m** tip to tip, 76 m² | [S] [G15], [RKS] |
| Missing entirely | | Nauka (+ERA, + its 2 arrays, span 23.9 m), Prichal, Rassvet, Poisk, Leonardo PMM, BEAM, Bishop, Kibo airlock, JEMRMS, Canadarm2/MBS/Dextre, ELCs, AMS-02, iROSAs, HRS on P1/S1 only | — |
| Visiting vehicles | Dragon on IDA-2, Progress MS-14, Soyuz MS-16 on Poisk (May 2020) | For 1 Dec 2025 see §1.3 | [S] |
| Kibo ELM-PS position | at 45 % of PM length | ELM-PS hatch is in **JPM bay 6 overhead** (bay 1 = Harmony end) per the 2025 rack chart; check against photos | [S] [SAMS25] / [E] |
| Cupola | 7-sided cylinder Ø 2.0–2.9, 1.4 m | **Ø 2.955 m, height 1.5 m**, 6 trapezoid windows + top round window **Ø 80 cm**, 1,880 kg | [S] [ESA-CUP], [G15] |

## 1. Configuration date, crew, docked vehicles

### 1.1 Date [M] with sources
**Model epoch: 2025-12-02 00:00 UTC [M].** This is the first time in ISS history that all **8 docking/berthing ports were occupied at once** [S] [B1201]. The window opens when Cygnus XL was re-berthed to Unity nadir on the morning of Mon 1 Dec 2025 (EST; clock time not found) [S] [B1201]. It closes when Soyuz MS-27 undocked from Prichal on 9 Dec 2025 at 01:41 UTC (8 Dec 20:41 EST) [S] [B1208].
- **Expedition 73**: Expedition 74 began when MS-27 undocked [S] [B1210].
- **Expedition 73 commander on that day:** not verified. [E] Probably Sergey Ryzhikov, who took over from Takuya Onishi in Aug 2025 (memory, verify).

### 1.2 Crew on board: 10 [S] [B1201], [B1210]
| Name | Agency | Arrived on | Launch | Leaves on |
|---|---|---|---|---|
| Sergey Ryzhikov | Roscosmos | Soyuz MS-27 | 8 Apr 2025 [S] | MS-27, 9 Dec 2025 |
| Alexey Zubritsky | Roscosmos | Soyuz MS-27 | 8 Apr 2025 | MS-27 |
| Jonny Kim | NASA | Soyuz MS-27 | 8 Apr 2025 | MS-27 |
| Zena Cardman | NASA | Crew-11 Dragon *Endeavour* | 1 Aug 2025; docked 2 Aug 2025 06:27 UTC (2:27 a.m. EDT) [S] [B0802] | Crew-11 |
| Mike Fincke | NASA | Crew-11 | ″ | ″ |
| Kimiya Yui | JAXA | Crew-11 | ″ | ″ |
| Oleg Platonov | Roscosmos | Crew-11 | ″ | ″ |
| Sergey Kud-Sverchkov | Roscosmos | Soyuz MS-28 | 27 Nov 2025; docked 12:34 UTC [S] [B1127] | MS-28, ~Jul 2026 [S] [B1201] |
| Sergei Mikaev | Roscosmos | Soyuz MS-28 | ″ | ″ |
| Chris Williams | NASA | Soyuz MS-28 | ″ | ″ |

Sleeping places [S] [NASA-HO]:
- 7 permanent crew quarters: 4 in Harmony, 1 in Columbus (CASA), 2 in Zvezda.
- Nauka adds a third Russian cabin [S] [RKS].
- With 10 aboard, the extra crew "camp out" in Kibo, Quest or a docked vehicle [S] [NASA-HO]. Which person slept where is [M].

### 1.3 Docked vehicles by port (2025-12-02) [S]
| Port | Vehicle | Arrived | Source |
|---|---|---|---|
| Harmony forward (+X), PMA-2/IDA-2 | **Cargo Dragon CRS-33 (C211)**, with "boost trunk" | 25 Aug 2025 | [S] [B0226], [SAMS-AG] |
| Harmony zenith (−Z), PMA-3/IDA-3 | **Crew-11 Crew Dragon C206 *Endeavour*** | 2 Aug 2025 06:27 | [S] [B0802] ("space-facing port of Harmony") |
| Harmony nadir (+Z), CBM | **HTV-X1** (JAXA) | captured/berthed 29 Oct 2025 (US date) | [S] [CS-HTVX]; NASA image captions iss073e09890xx |
| Unity nadir (+Z), CBM | **Cygnus XL, NG-23** (ship name not looked up) | berthed 18 Sep 2025; unberthed and parked on Canadarm2 ~24–26 Nov for Soyuz MS-28 clearance; re-berthed morning of 1 Dec 2025 | [S] [B1201], [AW-CYG] |
| Rassvet nadir | **Soyuz MS-28** | 27 Nov 2025 12:34 | [S] [B1127] |
| Prichal nadir | **Soyuz MS-27** | Apr 2025 | [S] [B1201], [B1208] |
| Poisk zenith (−Z) | **Progress MS-31 (92P)** | 5 Jul 2025 21:25 | [S] [B0705] |
| Zvezda aft (−X) | **Progress MS-32 (93P)** | 13 Sep 2025 ~17:27 | [S] [B0913] |

Visiting-vehicle envelopes, for silhouettes only:

| Vehicle | Size | Tag |
|---|---|---|
| Crew/Cargo Dragon 2 | 8.1 m tall with trunk, Ø 4.0 m | [S] `scripts/crafts/DRAGON-FACTS.md` |
| HTV-X | 8.0 m long, Ø 4.4 m; arrays 18.2 m tip to tip; 16 t design launch mass (~14.5 t flown) | [S] [JAXA-HTVX]; span [E] secondary |
| Cygnus XL | Pressurised cargo module ~1.6 m longer than the enhanced Cygnus, Ø ~3.07 m | [S] [SFN-CYG]. [!] total length 6.5 m vs 7.9 m in secondary sources → **~7.9 m** [E]. Two round UltraFlex fan arrays [E] |
| Soyuz MS / Progress MS | ~7.2–7.5 m long, Ø 2.72 m, array span ~10.6 m | [E] secondary (Wikipedia infobox) |

## 2. Station-level numbers
| Item | Value | Tag |
|---|---|---|
| Mass | **419,725 kg** (925,335 lb) | [S] [NFF] (page 16 Jul 2024) |
| Pressurised volume | **1,005 m³** (35,491 ft³). [G15] 2015 gives 916 m³ (before PMM/BEAM/Bishop/Nauka/Prichal) | [S] [NFF] |
| Habitable volume | **388 m³** (13,696 ft³), excl. visiting vehicles | [S] [NFF] |
| Span across arrays | **109 m** (356 ft) end to end; 108.5 m in [G15] | [S] |
| Truss length | **94 m** (310 ft) [NFF]; 95 m P6–S6 [G15] | [S] |
| Pressurised-module length | **67 m** (218 ft) along the major axis [NFF]. 59 m PMA-2 to the aft Progress in [G15], 2015 | [S] |
| One array pair, tip to tip | **73 m** (239 ft) across both longitudinally aligned arrays | [S] [NFF] |
| Orbit, inclination | **51.6°** | [S] [G15] |
| Altitude, epoch | **≈ 420 km mean**. After the Progress MS-32 reboost of 19 Nov 2025 the mean altitude was **419.74 km** (+2.7 km) [S] [RG1119]. NASA allowed range 278–460 km [S] [G15]. Apogee/perigee on 1 Dec not found: needs a Space-Track TLE | [S]/[E] |
| Period | **92.97 min** at 420 km; 15.49 orbits/day [D]. NASA: "about every 90 minutes", "16 sunrises and sunsets" a day [S] [NFF] | [D] two-body, μ = 398,600.44 km³/s², R = 6,378.137 km |
| Speed | **7.66 km/s** (27,560 km/h) at 420 km [D]; NASA "five miles per second" [S] | [D] |
| Power | 8 legacy wings, each 31 kW at beginning of life → 26 kW after 15 years [S] [G15]. "8 solar arrays provide 75 to 90 kW" usable [S] [NFF]. On this date **6 iROSAs** were fitted, each "more than 20 kW" [S] [APPEL21]. [!] totals: NASA 2026 says the 8 iROSAs add >160 kW, ~28 kW each; CBS gives ~160 kW legacy and ~215 kW with all 8. **Show "≈ 200 kW peak, 6 of 8 iROSAs fitted" only as [E]** | [S]/[!] |
| Bus voltage | Primary **160 V DC**; secondary **124 V DC** via DDCUs; Russian segment **28 V** | [S] [G15], [RKS] |
| Array area | ~2,997 m² legacy ("an acre") | [S] [G15] |
| Windows (modules only, excluding vehicles) | Destiny 1 (Ø 50.9 cm); Cupola 7; Kibo PM 2; Zvezda 13; Nauka ≥ 2 (+ 1 in the cabin per Habr); Poisk "side windows" (count not found); Zarya, Rassvet, Prichal not found. **≥ 25** | [E] tally of §3/§5 sources |
| Docking/berthing ports | 8 active (all occupied this date) | [S] [B1201] |
| Attitude | Normally **+XVV / +ZLV TEA** (LVLH, torque-equilibrium offsets of a few degrees): +X along velocity, so Harmony/PMA-2 leads and the Russian segment trails; +Z nadir, so the Cupola, Rassvet and Prichal face Earth and Poisk, PMA-3/IDA-3, ELM-PS and Z1 face space [S] [PIMS-TEA]. **+YVV ("barbecue")** is used at high solar beta [S] [PIMS-TEA]. The station flies **−XVV** for Dragon trunk reboosts from the forward port [E]: from the NASA PIMS file name "-XVV Dragon SpX-33 Reboost 2026-01-23" | [S]/[E] |
| TEA offsets | Old handbook: yaw/pitch/roll ≈ (350°, 352°, 0°), configuration-dependent. A third-party quote of "yaw −4°, roll 0.9°, pitch −12…−2°" is unverified | [S] 2002–04 / [E] |

## 3. Pressurised modules

### 3.1 Connectivity graph (parent port → child), 2025-12-02
Port names: fwd = +X, aft = −X, stbd = +Y, port = −Y, zenith = −Z, nadir = +Z.

```
Unity (Node 1, axis X)
 ├─ fwd   CBM → Destiny (axis X) ── fwd CBM → Harmony (Node 2, axis X)
 │                                       ├─ fwd    CBM → PMA-2 → IDA-2 → [Cargo Dragon CRS-33]
 │                                       ├─ zenith CBM → PMA-3 → IDA-3 → [Crew-11 Dragon]
 │                                       ├─ nadir  CBM → [HTV-X1]
 │                                       ├─ stbd   CBM → Columbus (axis Y, extends +Y)
 │                                       └─ port   CBM → Kibo JEM-PM (axis Y, extends −Y)
 │                                                        ├─ zenith CBM (bay 6) → JEM ELM-PS (axis Z, up)
 │                                                        ├─ port-end EFBM → JEM Exposed Facility (extends −Y)
 │                                                        └─ port endcone: JEM airlock (to EF); JEMRMS base on the port end
 ├─ aft   CBM → PMA-1 (APAS) → Zarya FGB fwd APAS (axis X)
 │                                ├─ nadir (fwd sphere) SSVP → Rassvet MRM-1 (axis Z, down) ── nadir → [Soyuz MS-28]
 │                                ├─ zenith (fwd sphere): sealed, never used
 │                                └─ aft hybrid (active) → Zvezda PkhO fwd (passive)
 │                                       Zvezda (axis X)
 │                                        ├─ PkhO zenith → Poisk MRM-2 (axis Z, up) ── zenith → [Progress MS-31]
 │                                        ├─ PkhO nadir  → Nauka MLM-U (axis Z, down; cylinder up, docking sphere at the Earth end [E])
 │                                        │                  ├─ sphere fwd (+X) ASA-G → ERA science airlock (from Rassvet, 4 May 2023)
 │                                        │                  └─ sphere nadir SSVP-M → Prichal (5 free ports)
 │                                        │                                            ├─ nadir → [Soyuz MS-27]
 │                                        │                                            └─ fwd/aft/port/stbd hybrid: covered, empty
 │                                        └─ PrK aft SSVP → [Progress MS-32]  (PrK hatch normally closed: slow leak since 2019)
 ├─ zenith CBM → Z1 truss (→ S0 sits on Destiny's zenith, 4 struts)
 ├─ stbd  CBM → Quest airlock (axis Y: equipment lock inboard, crew lock outboard, EVA hatch faces +Y)
 ├─ port  CBM → Tranquility (Node 3, axis Y, extends −Y)
 │                 ├─ nadir CBM → Cupola
 │                 ├─ fwd   CBM → Leonardo PMM (extends +X)
 │                 ├─ aft   CBM → BEAM (extends −X)
 │                 ├─ port (axial end) CBM → Bishop airlock (extends −Y)
 │                 └─ zenith CBM: inhibited; Dextre parking fixture outside
 └─ nadir CBM → [Cygnus XL NG-23]
```
Sources:
- US/international ports: [S] [G15], [SAMS25] chart (labels NOD3 port end "NRAL" = NanoRacks airlock [E]), [B0802], [B1201], [CS-HTVX].
- Russian ports: [S] [TSPK], [RKS], [ZAK] via the Russian-segment research (§8 [RUS-AG]).
- Nauka orientation (sphere at the nadir end, airlock on +X, big window on −X): [E], inferred from Wikipedia text. **Confirm with one exterior photo.** [!] Zak calls the Zvezda-side port "forward".
- Bishop berthed on 2 Dec 2025: [E]. It is on the Apr 2025 chart; no 2025 removal was reported.
- Pirs left on 26 Jul 2021 [S] [B210726]. PMA-3 moved Node 3 → Harmony zenith in 2017 [E] (memory). PMM moved Unity nadir → Node 3 fwd in 2015 [S] [G15] (planned) / [E] done.

### 3.2 Module table
Hatches:
- CBM hatch: square with rounded corners, **~50 in (1.27 m)** wide [S] [ELEM]; shape [E].
- IDA/PMA docking passage: **Ø 0.8 m** [S].
- Russian hybrid/SSVP hatch: round, **~0.8 m** (800 mm on Zarya [S] [TSPK]; 78.7 cm on Zvezda [E] Wikipedia).
- PMA ends: CBM side square-ish, APAS/IDA side round.

| Module | L (m) | Ø (m) | Mass (kg) | Launch | Builder | Attaches to | Racks / layout | Tag |
|---|---|---|---|---|---|---|---|---|
| **Unity** Node 1 | 5.5 | [!] 4.3 [G15] / 4.57 | 11,895 | 4 Dec 1998, STS-88 (2A) | Boeing | — (hub) | 4 rack positions, one bay; 6 CBMs | [S] [G15] |
| **Destiny** US Lab | 8.5 (9.2 with CBM) | 4.3 | 14,515 | 7 Feb 2001, STS-98 (5A) | Boeing | Unity fwd | 24 ISPR positions: 6 bays × 4 walls (13 science + 11 system); 1 window Ø 50.9 cm, nadir | [S] [G15] |
| **Harmony** Node 2 | 6.706 | 4.48 | 14,787 [G15]; 14,500 launch [ESA-N2] | 23 Oct 2007, STS-120 (10A) | Thales Alenia Space (ESA for NASA) | Destiny fwd | 8 racks (bays 4–5); 6 CBMs | [S] |
| **Tranquility** Node 3 | 6.706 | 4.48 | 17,992 [G15]; 15,500 launch, 19,000 on orbit [ESA-N3] | 8 Feb 2010, STS-130 (20A) | Thales Alenia Space | Unity port | 8 racks (bays 4–5) + ARED; 6 CBMs | [S] |
| **Cupola** | h 1.5 | 2.955 | 1,805 launch / 1,880 on orbit | with Node 3, STS-130 | Thales Alenia Space | Node 3 nadir | 7 windows, RWS, 2 crew | [S] [ESA-CUP] |
| **Quest** joint airlock | 5.5 | 4.0 (max) | 9,923 | 12 Jul 2001, STS-104 (7A) | Boeing | Unity stbd | Equipment lock (4 rack positions) + crew lock | [S] [G15] |
| **Columbus** | 6.9 (6.871 [E] ESA) | 4.5 (4.477 [E]) | 10,300 | 7 Feb 2008, STS-122 (1E) | EADS Astrium (ESA) | Harmony stbd | 16 positions: 10 ISPR payload (8 sidewall + 2 ceiling) + system/stowage; 4 external sites | [S] [G15], [ESA-COL] |
| **Kibo JEM-PM** | 11.2 | 4.4 (inner 4.2) | 15,900 | 31 May 2008, STS-124 (1J) | MHI (JAXA) | Harmony port | 23 rack positions (11 system + 12 ISPR: 10 payload, 1 freezer, 1 stowage); 2 windows on the port endcone; cargo airlock | [S] [G15], [JAXA-JPM] |
| **JEM ELM-PS** | 4.2 | 4.4 | 4,200 | 11 Mar 2008, STS-123 (1J/A) | MHI | JPM zenith | 8 rack positions | [S] [G15], [JAXA-JLP] |
| **JEM EF** (unpressurised) | 5.6 × 5.0 × 4.0 | — | 4,100 | 15 Jul 2009, STS-127 (2J/A) | JAXA/IHI [E] | JPM port end | Payload sites (12 [E] memory) | [S] [G15] |
| **Leonardo PMM** | 6.67 | 4.5 ext / 4.21 int | 4,428 (guide column; cargo capacity 9,000) | 24 Feb 2011, STS-133 | Thales Alenia (ASI) | Node 3 fwd | 16 positions (4 bays × 4); 76.7 m³ pressurised, 31 m³ habitable | [S] [G15] |
| **BEAM** (expandable) | ~4.0 | ~3.2 | not verified (≈1,400 [E] memory) | 8 Apr 2016, CRS-8; berthed 16 Apr, expanded 28 May 2016 [E] memory | Bigelow | Node 3 aft | Soft walls, ~16 m³, stowage (109–130 CTB) | [S] [EOP-BEAM]; dates [E] |
| **Bishop** airlock | 1.80 tall | 2.014 | ~1,059 | 6 Dec 2020, CRS-21; berthed 19 Dec 2020 | Nanoracks/Thales Alenia | Node 3 port end | Bell shape, 3.99 m³, no hatch of its own (Node 3 hatch) | [S] [EOP-BIS] |
| **PMA-1 / -2 / -3** | 1.86 | 1.9 → 1.37, 0.71 m offset | 1,589 / 1,376 / 1,183 | PMA-1/2: 4 Dec 1998 STS-88; PMA-3: 11 Oct 2000 STS-92 | Boeing | PMA-1 Unity aft; PMA-2 Harmony fwd; PMA-3 Harmony zenith | Bare tunnel | [S] [G15] |
| **IDA-2 / IDA-3** | 1.07 tall | ~2.4 outer, 0.8 passage | ~526 | IDA-2 CRS-9 (Jul 2016); IDA-3 CRS-18 (Jul 2019) | Boeing | on PMA-2 / PMA-3 | Docking ring | [S] height; rest [E] |
| **Zarya** FGB | **12.99** | 4.1 | [!] 24,968 [KIT] / 20,040 on orbit [TSPK] / 19,323 | 20 Nov 1998, Proton-K | Khrunichev (NASA/Boeing contract) | PMA-1 (fwd APAS) | PGO 64.5 m³ + GA sphere/adapter 7.0 m³ = 71.5 m³; stowage | [S] [RUS-AG] |
| **Zvezda** SM | 13.1 | 4.15 big / 2.9 small | [!] 20,295 on orbit [RKS] / 22,776 launch / 24,604 [G15] | 12 Jul 2000, Proton-K; docked 26 Jul 2000 | RKK Energia (Khrunichev hull) | Zarya aft | PkhO ball (3 ports) → working compartment → PrK; 89 m³ [!] (75 m³ Wikipedia), habitable 46.7 m³ | [S] [RUS-AG] |
| **Poisk** MRM-2 | 4.049 hull [RKS] / 4.9 [G15] | 2.55 | [!] 3,795 / 3,670 | 10 Nov 2009, Soyuz-U (Progress M-MIM2); docked 12 Nov 2009 | RKK Energia | Zvezda PkhO zenith | EVA airlock, 2 EVA hatches Ø 1 m on opposite sides (orientation [E]); 14.8 m³ [G15] / 12.5 [RKS] | [S] [RUS-AG] |
| **Rassvet** MRM-1 | 6.0 | [!] 2.35 [G15] / 2.2 bare hull | [!] 5,075 / 8,015 incl. Nauka cargo | 14 May 2010, STS-132; berthed 18 May 2010 | RKK Energia (SPP test-article hull) | Zarya nadir | Stowage; 17.4 m³ (5.8 m³ living); SRV-U-RS urine-water rig since 2018 | [S] [RUS-AG] |
| **Nauka** MLM-U | 13.12 | 4.25 | [!] 20,350 [RKS] / 24.2 t on orbit with radiator+airlock [ZAK] | 21 Jul 2021, Proton-M; docked 29 Jul 2021 13:29 | Khrunichev + RKK Energia | Zvezda PkhO nadir | Cylinder + spherical adapter; 70 m³ (Wikipedia 80.9 / 70 habitable); 2 arrays (span 23.9 m [ZAK]) | [S] [RUS-AG] |
| **Prichal** UM | 4.91 | sphere 3.3 | [!] 3,890 / ~4,000 / 4,650 | 24 Nov 2021, Soyuz-2.1b (Progress M-UM); docked 26 Nov 2021 | RKK Energia | Nauka nadir | Ball, 6 ports (1 used to Nauka, nadir used, 4 lateral covered); 19 m³ [!] 14 [ZAK] | [S] [RUS-AG] |
| **ERA science airlock** (ShK) | — | — | — | came up on Rassvet (2010) | RKK Energia | Nauka sphere fwd | Small airlock for ERA payloads | [S] [RUS-AG] |

### 3.3 Port direction summary (for the assembler)
| Points | Ports / things |
|---|---|
| **+X fwd** | PMA-2/IDA-2 (Dragon CRS-33), Leonardo PMM (from Node 3), Nauka-sphere airlock [E] |
| **−X aft** | Zvezda aft (Progress MS-32), BEAM (from Node 3) |
| **+Y stbd** | Columbus, Quest crew-lock EVA hatch |
| **−Y port** | Kibo + EF + JEM airlock, Node 3 axial end → Bishop |
| **−Z zenith** | PMA-3/IDA-3 (Crew-11), ELM-PS, Z1/S0 truss, Poisk (Progress MS-31), Node 3 zenith (closed) |
| **+Z nadir** | Cupola, HTV-X1 (Harmony), Cygnus XL (Unity), Rassvet (Soyuz MS-28), Nauka → Prichal (Soyuz MS-27) |

## 4. Truss and exterior

### 4.1 Integrated truss (port → starboard: P6–P5–P4/P3–P1–S0–S1–S3/S4–S5–S6; Z1 on Unity zenith)
| Segment | Length × section (m) | Mass (kg) | Flight | Carries | Tag |
|---|---|---|---|---|---|
| Z1 | 4.6 × 4.2 | 8,755 | STS-92, 11 Oct 2000 | 4 CMGs (98 kg wheels [S] [G15]), Ku-band antenna, plasma contactors | [S] [WP-ITS] |
| S0 | 13.4 × 4.6 | 13,971 | STS-110, 8 Apr 2002 | Centre; MBSUs, GPS antennas, rate gyros; sits on Destiny | [S] [WP-ITS], [G15] |
| S1 / P1 | 13.7 × 4.6 each | 14,124 / 14,003 | STS-112 (7 Oct 2002) / STS-113 (23 Nov 2002) | HRS radiator wing (3 ORUs) on a TRRJ; CETA carts; ammonia tanks | [S] |
| S3/S4, P3/P4 | 13.7 each assembly | 15,824 | STS-117 (8 Jun 2007) / STS-115 (9 Sep 2006) | SARJ between 3 and 4; S4/P4 IEA + 2 wings + PVR; S3/P3 payload sites (ELCs, AMS-02) + MT rails | [S] |
| S5 / P5 | 3.37 × 4.55 | 1,818 / 1,864 | STS-118 (Aug 2007) / STS-116 (Dec 2006) | Short spacers | [S] |
| S6 / P6 | 13.7 (S6) | 15,824 | STS-119 (15 Mar 2009) / P6: STS-97 (30 Nov 2000), moved to P5 on STS-120 | IEA + 2 wings + PVR; P6 also the old EEATCS radiators (retracted) [E] | [S]; P6 "18.3 m" in the table [!] |

[!] The press-kit segment lengths sum to ~102 m, against NASA's 94–95 m. Segment lengths include nested interfaces.

Model [M]:
- Scale so the S6 tip sits at **Y = ±47.5 m**.
- Joint positions [E]:

  | Joint | Y (m) |
  |---|---|
  | S0 / S1 | ±6.7 |
  | S1 / S3 | ±20.4 |
  | SARJ | ≈ ±26 |
  | S4 / S5 | ≈ ±32 |
  | S5 / S6 | ≈ ±35.5 |
  | S6 tip | ±47.5 |

- **Wing-pair centres [D/E]:**
  - Outboard pairs at **±48.4 m**, from 109/2 − 11.58/2 (NASA's 109 m span is measured to the outer wing edges).
  - Inboard pairs at **≈ ±32.5 m**, which leaves a ~4 m gap between the inboard and outboard wing edges where S5 and the PVR sit. Photos show a narrow gap.
- Truss centre about 6–7 m above Destiny's axis, at about Destiny mid-length [E] (iss.mjs 6.2 m is fine).

**SARJ** [S] [WP-ITS]:
- Ø ~3 m, ~1,130 kg.
- Rotates the whole outboard truss about Y, about 1 turn per orbit.
- 2 race rings; the starboard SARJ was damaged in 2007 and lubricated in 2008.

**BGA:** one per wing, rotating the wing about its long axis (seasonal beta) [S] [G15].

**Wings:** 8 SAWs, each **35.05 × 11.58 m** with 2 blankets of 32,800 cells either side of a mast [S] [LM06], [G15]. Blanket width is ~4.5 m each [E].

| IEA | Wings (channels) | Tag |
|---|---|---|
| P6 | 2B, 4B | [S] [WP-ROSA] |
| P4 | 2A, 4A | [S] [WP-ROSA] |
| S4 | 1A, 3A | [S] [WP-ROSA] |
| S6 | 1B, 3B | [S] [WP-ROSA] |

At beta = 0 the 2 wings of a pair point opposite ways along ±X, tip to tip 73 m [S] [NFF].

**iROSA on 2 Dec 2025: 6 fitted** [S] [WP-ROSA], [B230615]:

| Channel | IEA | Installed |
|---|---|---|
| 2B, 4B | P6 | Jun 2021 |
| 3A | S4 | Dec 2022 |
| 4A | P4 | Dec 2022 |
| 1A | S4 | Jun 2023 |
| 1B | S6 | Jun 2023 |

- **Not yet fitted: 2A (P4) and 3B (S6).** They were installed on 29 Oct and 5 Nov 2026, after the epoch [S].
- Size: [!] **18.3 × 6.0 m** (60 × 20 ft) [B230615] vs 63 × 20 ft [APPEL21]. Use **18.3 × 6.0**.
- Mass ~340 kg (750 lb) [S] CBS 2026.
- Mounting: on a mod-kit bracket at the mast-canister end. It covers the central part of the old wing, "between half and two-thirds" of its length, and shades a little more than half of it [S] [B230615], [WP-ROSA].
- Plane **canted 10°** above the legacy wing plane [S] [WP-ROSA].
- Booms: two composite roll-out booms along its long edges [E].

**Radiators:**

| Radiator | Size and layout | Tag |
|---|---|---|
| HRS (on P1 and S1) | 1 wing each = **3 radiator ORUs** on a radiator beam turned by a TRRJ. Each ORU **23.3 × 3.4 m, 8 panels, 1,123 kg**, white Z-93 coating; 35 kW per loop, 70 kW total | [S] [ATCS] |
| HRS stacking | The 3 ORUs sit side by side along Y and extend away from the truss, edge-on to the Sun [E] photos | [E] |
| PVR, one per IEA (4) | **3.12 × 13.6 m, 7 panels, 741 kg**, 14 kW each; fixed to the IEA, perpendicular to the truss | [S] [ATCS] |

### 4.2 Robotics
| Item | Values | Tag |
|---|---|---|
| Canadarm2 (SSRMS) | **17.6 m** (57.7 ft; CSA rounds to 17 m), Ø 0.36 m booms, **1,497 kg**, 7 joints (shoulder roll-yaw-pitch, elbow pitch, wrist pitch-yaw-roll), 2 identical Latching End Effectors, handles 116,000 kg | [S] [CSA-C2], [G15]. Two booms of "two 12-ft sections" ≈ 7.1–7.3 m each [E] |
| Canadarm2 cameras | 4 (2 with pan/tilt) on booms and LEEs | [S] KSC release via search |
| Mobile Base System | **5.7 × 4.5 × 2.9 m, 1,450 kg**, 4 PDGFs; rides the Mobile Transporter along rails on S3–S0–P3 | [S] [G15], [WP-ITS] |
| Dextre (SPDM) | **3.70 m tall, 2.37 m wide** (without arms), 2 arms of **3.51 m**, **1,850 kg** (CSA). [G15] gives 1,662 kg | [!] → **CSA** |
| Dextre parking | PDGF outside the Node 3 zenith port | [S] [G15] |
| Robot positions on 2 Dec 2025 | Not found. Canadarm2 had re-berthed Cygnus XL on 1 Dec, so it was probably still near Unity nadir [E] | [E] |
| JEMRMS | Main arm **10 m**, Small Fine Arm 2.2 m; base on the JPM port end; console in JPM aft wall bay 6 | [S] [G15], [SAMS25] |
| ERA | **11.3 m**, reach 9.7 m, 630 kg, 7 joints, 2 end effectors, 2 CFRP limbs of ~5 m; 4 base points on Nauka. Park position on the date not found | [S] [ESA-ERA], [EOP-ERA] |
| Strela cranes | One on Poisk (since Feb 2012), one on Zarya (since Aug 2012); ~1.8 m stowed, telescopes to ~14 m | [S] [RUS-AG] |

### 4.3 External payload sites (silhouette level)
| Site | Location | Tag |
|---|---|---|
| ELC-1…4 | 4 carriers on P3 and S3 (zenith and nadir faces). [E] memory: ELC-1 P3 nadir, ELC-2 S3 zenith, ELC-3 P3 zenith, ELC-4 S3 nadir. Each is a ~4.3 × 4.6 m flat pallet [E] | [S] count [G15]; placement [E] |
| AMS-02 | S3 upper inboard payload site; ~5 × 4 × 3 m, 7.5 t [E] memory | [S] location [G15] mention; size [E] |
| Columbus external | 4 sites on the Columbus starboard endcone [S] [G15]. ACES installed 2025 [E]. Bartolomeo platform on Columbus [E] | [S]/[E] |
| Kibo EF | Porch beyond the JPM port end, 5.6 × 5 × 4 m [S] [G15]. Payload sites ~12 [E] | |

### 4.4 Exterior colours and materials [E] from NASA photos unless tagged
- **US modules (Unity, Destiny, Quest, Nodes 2/3, PMM, Kibo):** a quilt of square **bare-aluminium / light-grey MMOD bumper panels** with white beta-cloth MLI patches; Nodes 2/3 and Columbus whiter.
- **MMOD shielding** [S] [G15]: Whipple shields on the aft, nadir and zenith faces; stuffed Whipple (Nextel + Kevlar) on the forward and side faces.
- **Russian modules (Zvezda, Zarya):** off-white / cream thermal blankets, some grey-green tinted panels, aluminium MMOD panels on Zvezda (23 SMDP panels [S] [RUS-AG]). Poisk, Rassvet, Prichal and Nauka white.
- **Handrails:** EVA handrails yellow-gold (US) [E].
- **PMAs:** white MLI.
- **Cupola:** silver window shutters, white blankets.
- **Arrays:** legacy blankets copper-gold to purple-brown depending on view angle, with a dark grid; back side cream/white Kapton. iROSA cells dark blue-black on a lighter frame. Masts grey.
- **Radiators:** matte white (Z-93) [S].
- **Truss:** grey aluminium plus white blanket boxes (ORUs).

## 5. INTERIOR, module by module
Generic US/ESA/JAXA interior:

| Item | Value | Tag |
|---|---|---|
| Rack ring | Rack ring around a square aisle, **4 corner standoffs** carrying utilities | [S] [AIAA10] |
| How racks mount | Racks pivot on the lower standoff and latch to the upper one; ~70 % of Destiny's cross-section is equipment | [S] [AIAA10] |
| ISPR rack | **~2.0 m high × 1.05 m wide × 0.859 m deep**, 1.57 m³; empty 104 kg, payload up to 700 kg; a system rack ~545 kg | [S] [ESA-ACLS], [AIAA10]; mass [E] Wikipedia |
| Aisle | Rack face to rack face **≈ 2.0 m square** | [D] fits a 4.2 m inner Ø with 0.86 m racks (rack back corner at r ≈ 1.93 m) |
| Clear translation path | ≥ 127 × 183 cm in the Lab | [S] [AIAA02] |
| Rack-front work envelope | 0.91 deep × 1.04 wide × 1.93 m high | [S] [AIAA02] |
| Lighting | **SSLA LED** lamps. Modes **4500 K** general (210 cd), **2700 K** pre-sleep (90 cd), **6500 K** phase-shift (420 cd), dimmable | [S] [SSLA] |
| Lamps per module | Lab 12, Node 1 8, Node 2 10 (+4 in CQs), Node 3 10, PMM 8, Columbus 8, JPM 17, JLP 4, Quest 4 | [S] [SSLA] |
| Colours | Off-white / light-grey rack fronts and closeouts, blue-grey and white cloth (Nomex) stowage bags, white Velcro patches, black/grey cable bundles, ThinkPad/HP laptops on arms, yellow and blue handrails/foot restraints | [E] photos; no written source found |

Wall naming: **O** overhead (zenith side), **D** deck (nadir side), **P/S** port/stbd (Destiny, Harmony, Unity, PMM), **A/F** aft/fwd (Node 3, Columbus, Kibo). Bay 1 is at the module's main hatch [S] [SAMS25].

### 5.1 Destiny (LAB): racks as of chart 2025-03-05, Increment 73 [S] [SAMS25]
Bay 1 = forward (Harmony) end.

| Bay | Overhead | Port | Deck | Starboard |
|---|---|---|---|---|
| 1 | EXPRESS-2 (ARIS) | **OGS** (O₂ generation + Sabatier) | AV-2 | MELFI-3 (−80 °C freezer) |
| 2 | ER-1 | ER-7 (holds Cold Atom Lab) | AV-3 | **MSG** glovebox |
| 3 | MSRR-1 | DDCU-1 (exercise-cycle spot) | **WORF over the Ø 50.9 cm nadir window** | **CIR** (combustion) |
| 4 | ER-6 | ER-11B | WSS | **FIR** (fluids) |
| 5 | RSR (CHeCS medical) | MSS/AV + **robotic workstation (RWS)** | AV-1 | MSS/AV + RWS |
| 6 | DDCU-2 | TCS | ARS (Lab CDRA) | TCS |

Notes:
- [!] The 2026-02-23 chart [SAMS26] shows MSRR-1 "gutted" and FIR removed. A rack swap was in work mid-Dec 2025 [S] [B1210], so **use the 2025 chart for 2 Dec**.
- Deck bays 4–6 are a CMRS crew-medical-restraint zone [S] chart legend.
- **FERGO** ergometer: 27 kg, unit 49 × 45 × 10 cm; Danish; replaced CEVIS in Nov 2023. It was in Destiny in Dec 2025 [S] [ESA-FERGO], [B1210]. Exact spot LAB1P3 [E].
- **Four-Bed CO₂ Scrubber** has been the primary US CO₂ scrubber since Jul 2025, in Destiny at the Lab CCAA [S] [ICES26]. Rack ER-11B position [E].
- No crew quarters in Destiny.

### 5.2 Harmony (NOD2) [S] [SAMS25]
Bays 4–5 at the Destiny end; the radial-port section is toward PMA-2.

| Bay | Overhead | Port | Deck | Starboard |
|---|---|---|---|---|
| 5 | **CQ-4** | **CQ-3** | **CQ-1** | **CQ-2** |
| 4 | DDCU JEM-1 | DDCU ESA-2 | DDCU ESA-1 | DDCU JEM-2 |

**Crew quarters** [S] [CQ]:
- Each fills one rack envelope, plus a bump-out into the aisle and a pop-up above.
- **2.1 m³ inside.** Door 51 × 102 cm, two inward-swinging halves.
- ~6.5 cm polyethylene radiation liner on the back wall.
- Inside: sleeping bag on the back wall, laptop, light, fan [E]. Heads toward the module axis.
- Aisle with CQs fitted ≥ 152 cm.

Forward of the CQs: the 4 radial hatches (Kibo port, Columbus stbd, PMA-3 zenith, HTV-X1 nadir) and the PMA-2 hatch fwd.

### 5.3 Unity (NOD1) [S] [SAMS25]
- Racks: O4 ZSR stowage, **P4 "N1 Galley"**, D4 RSR, S4 ZSR.
- 6 CBM hatches: fwd Destiny, aft PMA-1 to Zarya, port Node 3, stbd Quest, zenith Z1 (closed), nadir Cygnus XL (open on this date [E]).
- The crew dining table sits here [E]: ~1 m class, from photos, not dimensioned.

### 5.4 Tranquility (NOD3) [S] [SAMS25]
Module axis along Y. Bay 5 is the Unity end; the radial ports are at the outboard (−Y, Bishop) end.

| Bay | Overhead | Aft | Deck | Forward |
|---|---|---|---|---|
| 5 | AV-2 | LSR (ESA ACLS) → ZSR in 2026 | WRS-1 | **T2/COLBERT treadmill** |
| 4 | AV-1 | ARS-2 (CDRA, TCCS) | WRS-2 | **WHC toilet** |

**ARED:** at the overhead position by the (inhibited) zenith port. Bar travel 25.4–183 cm, two Ø 20.3 cm vacuum cylinders, up to 272 kgf [S] [ARED]. Frame ~2 × 1 m [E].

**T2:** in its own rack, on spring/damper isolation [S]. Belt ~0.5 m wide [E].

**UWMS toilet:**
- Installed in a Node 3 "toilet stall" in 2020. It is 65 % smaller and 40 % lighter than the WHC [S] [UWMS].
- It was out of nominal use in 2024. Its Dec 2025 status was not found [E]: model the stall, with the WHC as the toilet in use.
- The Russian-segment toilets are ASU in Zvezda and Nauka (§5.12).

**OGS:** in Destiny, not Node 3, on the 2025 chart [S]. [!] MSFC fact sheet: "four refrigerator-sized racks in Tranquility" (WRS-1/2, OGS, ARS) is out of date.

**Radial hatches:** nadir Cupola, fwd PMM, aft BEAM, port end Bishop.

### 5.5 Cupola [S] [ESA-CUP], [G15]
- 6 trapezoid side windows + 1 round top window **Ø 80 cm**, looking at nadir/Earth.
- Fused-silica and borosilicate panes, each window with a manually operated shutter (silver, outside).
- Inside it is a short drum entered from Node 3 through a CBM (the hatch shape is [E]).
- Holds 2 crew and the **Cupola robotic workstation** (RWS: 2 hand controllers, 3 video monitors, laptop) [S] that an RWS is there; layout [E].
- Side-window size: not found [E]. Scale from photos, ~0.6 × 0.9 m trapezoids [E].

### 5.6 Columbus (COL) [S] [SAMS25], [ESA-COL]
Axis +Y. Bay 1 is at the Harmony hatch.

| Bay | Overhead | Aft | Deck | Forward |
|---|---|---|---|---|
| 1 | FSL | ER-3 | system | EDR |
| 2 | ER-10B | EDR-2 | system | ER-9B |
| 3 | ZSR | EPM (holds PK-4) | system | **Biolab** |
| 4 | **CASA** (crew sleep) | HRF-2 | NASA stowage (E4D from 2026) | HRF-1 |

FSL was still in place in Dec 2025 and was decommissioned in 2026 [S].

### 5.7 Kibo JEM-PM (JPM) [S] [SAMS25], [JAXA-JPM]
Axis −Y. Bay 1 is at the Harmony end.

| Bay | Overhead | Aft | Deck | Forward |
|---|---|---|---|---|
| 1 | DMS-2 | MELFI-2 | ECLSS/TCS-1 | ER-5 |
| 2 | JRSR-2 | **SAIBO** | EPS-1 | MSPR-2 |
| 3 | JRSR-1 | **RYUTAI** | HDP/JBSR | **KOBAIRO** |
| 4 | ICS/PROX | **MSPR** | MELFI-1 | workstation |
| 5 | DMS-1 | ER-8 | EPS-2 | **Life Sciences Glovebox** |
| 6 | **hatch up to ELM-PS** | **JEMRMS console** | ECLSS/TCS-2 | ER-4 |

- **Port endcone:** the cargo **airlock** to the EF (max item 576 × 830 × 800 mm) [S] [JAXA-AL], with **2 windows** above it [S] [JAXA-JPM].
- A JAXA CO₂-removal demo was installed ~10 Dec 2025, after the epoch [S] [B1210].

**ELM-PS (JLP):** vertical cylinder, 8 rack positions. A1, A2, P1, P2 are ZSR; F1, F2, S1, S2 are HDP/JBSR [S] [SAMS25].

### 5.8 Leonardo PMM [S] [SAMS25]
16 positions; **7 empty** (bag stowage):

| Wall | Bay 1 | Bay 2 | Bay 3 | Bay 4 |
|---|---|---|---|---|
| O | empty | ZSR | empty | ZSR |
| P | empty | ZSR | empty | gutted ZSR |
| D | ZSR | ZSR | empty | ZSR |
| S | empty | gutted ZSR | empty | ZSR |

The aft endcone is stuffed with bags [S] [G15]. No crew quarter found.

### 5.9 Quest [S] [G15], [SAMS25]
| Part | Contents |
|---|---|
| Equipment lock (Unity side) | 4 positions: O stowage, A "CA Equip", D stowage, F avionics. EMU don/doff assemblies, battery charger, PSA, IRU |
| Crew lock (outboard) | Ø ~1.5 m × ~2.7 m [E] secondary. Outboard EVA hatch, round [E] |
| Outside | 2 O₂ + 2 N₂ tanks on the hull [S] |

### 5.10 BEAM / Bishop
| Module | Interior | Tag |
|---|---|---|
| BEAM | Soft-walled cylinder ~4 × 3.2 m, white fabric with bulkheads, packed with CTBs (109–130 bag-equivalents) | [S] [EOP-BEAM]; look [E] |
| Bishop | Small bell, Ø 2.0 × 1.8 m, payload/trash mounting rails. Separated only by the Node 3 port hatch | [S] [EOP-BIS] |

### 5.11 PMAs / IDAs
Bare conical tunnels, white/grey liner, cables. 0.8 m round docking hatch at the IDA end [E]/[S].

### 5.12 Russian segment [S] [RUS-AG] unless tagged
Convention: a defined **floor**, the Earth side (nadir), darker; walls and ceiling lighter [E]. No written colour source was found. Photos show cream/beige panels, a grey-blue floor, white cloth covers and linear light fixtures [E].

**Zvezda**, from fore to aft:

| Section | Size | Contents | Tag |
|---|---|---|---|
| **PkhO ball** | Ø ~2.2–2.5 m [E] | 3 hatches (fwd to Zarya, zenith to Poisk, nadir to Nauka); windows 12–14 (22.5 cm) | [S] |
| **Small-diameter section** | Ø 2.9 m, ~3.5 m long | Central post (main computer), TORU docking station with seat, Vozdukh panel | [S] |
| **Cone** | — | Transition from Ø 2.9 m to Ø 4.15 m | [S] |
| **Large-diameter section** | Ø 4.15 m, ~2.9 m pressurised length | Habitable compartment, details below | [S] |
| **PrK** | — | Small aft transfer chamber, hatch normally closed; window 10 (7.5 cm). The unpressurised aggregate compartment wraps it at Ø 4.15 m | [S] |

Inside the large-diameter section:
- **Folding galley table** at the forward-centre, with a fridge [S] exists; [E] position.
- **2 Kayuta cabins**, one on the port wall and one on the starboard wall: 0.73 × 0.85 × 1.89 m, each with a Ø 22.5 cm window [S] RuSpace; sides [E].
- **ASU toilet** at the aft end [S] exists; [E] wall.
- **BD-2 treadmill** in a floor pit, belt flush with the floor. It replaced TVIS in May 2013 [S] [TD9702A], [ZAK-BD2].
- **VELO** cycle: position not found [E].
- **Elektron-VM** in the aft habitable compartment [S].
- SFOG candles [S].
- **Windows:** 6 × 22.5 cm in the floor and window 9 nadir (16 in / 406 mm, motorised outer cover).

[!] Zvezda window count: **13** [S] NASA history page, [RUS-AG]. The numbering runs 1–14 with no 11.

**Other Russian modules:**

| Module | Interior | Tag |
|---|---|---|
| Zarya | Stowage corridor; instrument and living zones behind close-out panels, food trays. 6.7 m³ cargo; 6 NiCd batteries under the PGO-1 floor | [S] |
| Poisk | EVA airlock: Orlan suits, internal control console, 3 temporary workstations by the side windows, 2 EVA hatches Ø 1 m. Cargo 3 m³ | [S] |
| Rassvet | Cargo stowage, 5 (Roscosmos) or 8 (NASA) universal workstations [!]; SRV-U-RS urine-water rig | [S] |
| Nauka | 3rd crew cabin with window; 2nd ASU toilet + SRV-UM; Elektron-VM; galley; workshop; regional control post; ERA IVA laptop post; big window on the docking sphere (−X [E]); 9-in window in the airlock hatch. 14 internal workplaces | [S] |
| Prichal | Small ball, instrument + habitable zones, 5 hatches (4 covered) | [S] |

## 6. Life support and environment (panel numbers)
| Quantity | Value | Tag |
|---|---|---|
| Cabin pressure | **101.3 kPa (14.7 psi)**, ~21 % O₂ | [S] Wikipedia ISS ECLSS (cites NASAexplores); NASA (Takada) via search |
| Cabin temperature / humidity | **17.8–26.7 °C, RH 25–70 %** (ISS ECLS table) | [S] [ECLS12]. OCHMO: performance zone 20–25 °C, 30–60 % RH [S] |
| CO₂ | NASA-STD-3001 now limits 1-h average ppCO₂ to **≤ 3 mmHg** (older ISS limits 3.8–7.5 mmHg) | [S] [OCHMO-CO2] |
| US O₂ generation (OGA) | **5.1–20.4 lb/day = 2.3–9.25 kg/day** selectable when run continuously; design nominal 12 lb/day (5.4 kg); max supports 10.9 crew | [S] [AOGA25] |
| O₂ per person | **1.874 lb (0.85 kg)/day** | [S] [AOGA25] |
| Russian O₂ (Elektron-VM) | 25–160 L/h, **max 5.5 kg/day**, 1,340 W, 164 kg. [!] 5.13 kg/day on Wikipedia | [S] [GCTC22] |
| Backup O₂ | SFOG / TGK perchlorate candles: one ≈ 1 person-day; plus N₂/O₂ tanks on Quest | [S] |
| CO₂ removal, US | CDRA (Lab + Node 3) and the **Four-Bed CO₂ Scrubber (primary since Jul 2025)**; Sabatier on the OGS returns water and vents methane | [S] [ICES26], [MSFC-ECLSS] |
| CO₂ removal, Russian | **Vozdukh**: holds 6 mmHg for 6 crew at 20 L/h CO₂; 3 absorber beds, vacuum regenerated; LiOH backup at 3.3 person-days per canister | [S] [GCTC22] |
| Water recovery, US | WRS recovers **~98 %** of water since the Brine Processor (2023), up from 93–94 % | [S] [MSFC-ECLSS], [B-BPA] |
| UPA design load | **9 kg/day** (6 crew) | [S] via Wikipedia (Carter 2009) |
| Water recovery, Russian | SRV-K2M (condensate → drinking water); SRV-U-RS 82 % from urine | [S] [GCTC22] |
| Water per person | "about a gallon (3.8 L)/day" incl. food prep and hygiene; drink ~half a gallon (1.9 L) | [S] [MSFC-ECLSS] |
| Thermal (US) | 2 ammonia loops at 2.6–6.1 °C, 35 kW each (70 kW). Internal water loops: moderate temp 12.6–17 °C, low temp 4–10 °C | [S] [G15], [ATCS] |
| Thermal (Russian / JEM) | Triol inside; polymethylsiloxane outside on the Russian side; Fluorinert FC-72 on the JEM EF | [S] [G15] |
| Power per module | Not found (only Nauka: up to 2.5 kW for payloads) | [S] [ZAK] |
| Exercise | ≥ 2 h/day per astronaut | [S] [NFF] |

## 7. "Moments" with real data for the auto tour
| Moment | Data | Tag |
|---|---|---|
| Full house | 8 spacecraft docked, a first in 27 years (1 Dec 2025) | [S] [B1201] |
| Orbital sunrise / sunset | Every **≈ 93.0 min**, ≈ 15.5/day (NASA rounds to 16). Night lasts ~36 min at low beta, less at high beta | [D] / [E] |
| Soyuz MS-28 docking at Rassvet nadir | **27 Nov 2025, 12:34 UTC** | [S] [B1127] |
| Cygnus XL release-and-park, then re-berth by Canadarm2 to Unity nadir | Unberthed ~24–26 Nov 2025 for MS-28 clearance; re-berthed morning (EST) **1 Dec 2025** | [S] [AW-CYG], [B1201]; exact times not found |
| Soyuz MS-27 undocking from Prichal | **9 Dec 2025, 01:41 UTC** | [S] [B1208] |
| Reboost, Progress MS-32 | **19 Nov 2025**, ~14 min burn; raised the orbit 2.7 km (≈ +1.6 km apogee, +3.7 km perigee) to a 419.74 km mean | [S] [RG1119] |
| Reboost, Dragon CRS-33 boost trunk | First test **3 Sep 2025**: 5 min 3 s, perigee +~1.6 km [S] [B250903]. 26 Sep attempt stopped after 3 min 45 s [S] [B250925]. **7 Nov 2025** ~8.5 min [E] (PIMS handbook title + search summary). The station flies **−XVV** for these [E]. Dragon Dracos fire from the trunk at the forward port | [S]/[E] |
| Cupola over Vietnam | 51.6° inclination covers all of Vietnam, including Hoàng Sa and Trường Sa (8–23° N). A pass time for 1–2 Dec 2025 was **not computed** (no historical TLE reachable). To do it, take the Space-Track TLE for NORAD 25544 with epoch ~2025-12-01 and propagate with Skyfield; label Hoàng Sa and Trường Sa on the globe | [D]/[M] |
| HTV-X1 berthing (earlier) | Captured/berthed 29 Oct 2025 (US date) to Harmony nadir | [S] [CS-HTVX] |

## 8. Sources
| Key | Source |
|---|---|
| [G15] | NASA, *International Space Station Utilization Guide* 2015 (NP-2015-05-022-JSC), module, robotics, EPS, TCS, truss and assembly pages: https://www.nasa.gov/wp-content/uploads/2017/09/np-2015-05-022-jsc-iss-guide-2015-update-111015-508c.pdf (text extracted locally) |
| [NFF] | NASA, "Space Station Facts and Figures" (last updated 16 Jul 2024): https://www.nasa.gov/international-space-station/space-station-facts-and-figures/ |
| [B1201] | NASA ISS blog 1 Dec 2025, "Space Station First: All Docking Ports Fully Occupied, 8 Spacecraft on Orbit": https://www.nasa.gov/blogs/spacestation/2025/12/01/space-station-first-all-docking-ports-fully-occupied-8-spacecraft-on-orbit |
| [B0802] | NASA blog 2 Aug 2025, Crew-11 docks: https://www.nasa.gov/blogs/spacestation/2025/08/02/crew-11-docks-to-station-aboard-spacex-dragon |
| [B1127] | NASA blog 27 Nov 2025, Soyuz MS-28 docks: https://www.nasa.gov/blogs/spacestation/2025/11/27/three-new-crew-members-aboard-soyuz-dock-to-station |
| [B1208] | NASA blog 8 Dec 2025, Soyuz undocks: https://www.nasa.gov/blogs/spacestation/2025/12/08/soyuz-undocks-from-station-crew-heads-for-earth-return |
| [B1210] | NASA blog 10 Dec 2025, Expedition 74: https://www.nasa.gov/blogs/spacestation/2025/12/10/station-trio-back-on-earth-expedition-74-keeps-up-science-maintains-systems |
| [B0705] | NASA blog 5 Jul 2025, Progress 92 docks: https://www.nasa.gov/blogs/spacestation/2025/07/05/progress-cargo-craft-docks-to-station-resupplying-expedition-73/ |
| [B0913] | NASA blog 13 Sep 2025, Progress 93 docks: https://www.nasa.gov/blogs/spacestation/2025/09/13/progress-93-cargo-craft-docks-to-station-resupplying-crew/ |
| [B0226] | NASA blog 26 Feb 2026, CRS-33 Dragon departs (forward port, since 25 Aug 2025): https://www.nasa.gov/blogs/spacestation/2026/02/26/cargo-filled-dragon-departs-station-soon-on-nasa |
| [CS-HTVX] | collectSPACE, HTV-X1 arrival (29 Oct 2025): https://www.collectspace.com/news/news-102925a-jaxa-htv-x1-space-station-arrival.html |
| [AW-CYG] | Aviation Week, "ISS Resupply Capsule Unberthed To Prep For Soyuz Crew Arrival": https://aviationweek.com/space/operations-safety/iss-resupply-capsule-unberthed-prep-soyuz-crew-arrival |
| [SAMS25] | NASA GRC SAMS, POIWG 56 (2025-04-16), rack-topology chart "IC-3847, generated 2025-03-05, Increment 73": https://ntrs.nasa.gov/api/citations/20250003356/downloads/SAMS_Splinter_Session_POIWG_56_2025-04-16.pdf |
| [SAMS26] | NASA GRC SAMS, POIWG 58 (chart as of 2026-02-23): https://ntrs.nasa.gov/api/citations/20260002066/downloads/SAMS_Splinter_Session_POIWG_58_2026-04-15.pdf |
| [CQ] | NASA crew-quarters development paper: https://ntrs.nasa.gov/citations/20080013462 |
| [SSLA] | NASA 2016, Solid State Lighting Assembly: https://ntrs.nasa.gov/citations/20160005080 |
| [AIAA10] | AIAA 2010-6048 (rack architecture): https://spacearchitect.org/pubs/AIAA-2010-6048.pdf |
| [AIAA02] | AIAA 2002-6114 (US Lab translation path, work envelope): https://spacearchitect.org/pubs/AIAA-2002-6114.pdf |
| [ELEM] | NASA ISS elements deck (CBM hatch 50 in): https://nss.org/wp-content/uploads/2017/07/ISS-International-Space-Station-03-Elements.pdf |
| [KIT] | NASA/Kitmacher ISS Reference Guide (~2006), same nss.org file |
| [ESA-N2] / [ESA-N3] | ESA Node 2 / Node 3 specification pages: https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Node-3_Cupola/Node-3 (and ESA Node 2 page) |
| [ESA-CUP] | ESA Cupola: https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Node-3_Cupola/Cupola |
| [ESA-COL] | ESA Columbus: https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Columbus/Columbus_laboratory |
| [ESA-ACLS] | ESA Advanced Closed Loop System (ISPR 2 m × 1 m × 85.9 cm): https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Research/Advanced_Closed_Loop_System |
| [ESA-FERGO] | ESA, FERGO installed (Nov 2023): https://www.esa.int/ESA_Multimedia/Images/2023/11/FERGO_bike_installed_on_the_International_Space_Station |
| [JAXA-JPM] / [JAXA-JLP] / [JAXA-AL] | JAXA Kibo pages: https://iss.jaxa.jp/en/about/kibo/jpm , https://iss.jaxa.jp/en/about/kibo/jlp , https://iss.jaxa.jp/iss/kibo/al_e.html |
| [JAXA-HTVX] | JAXA HTV-X specifications: https://humans-in-space.jaxa.jp/en/htv-x/specifications/ |
| [SFN-CYG] | Spaceflight Now 14 Sep 2025 NG-23 preview (XL is 1.6 m longer), via search summary: https://spaceflightnow.com/2025/09/14/live-coverage-spacex-to-launch-new-improved-northrop-grumman-cygnus-xl-resupply-ship-to-the-space-station/ |
| [ATCS] | NASA, "ISS Active Thermal Control System overview" (HRS ORU 23.3 × 3.4 m, 8 panels; PVR 3.12 × 13.6 m, 7 panels): https://www.nasa.gov/wp-content/uploads/2021/02/473486main_iss_atcs_overview.pdf |
| [LM06] | Lockheed Martin release 14 Sep 2006 (wing 115 × 38 ft, active 107 × 38 ft) and NASA blanket description, via search |
| [WP-ITS] | en.wikipedia "Integrated Truss Structure" (pointer; table cites NASA "ISS Basics" poster) |
| [WP-ROSA] | en.wikipedia "Roll Out Solar Array" (channel/date list; 10° cant; pointer to NASA blogs) |
| [B230615] | NASA blog 15 Jun 2023, iROSA 60 × 20 ft (18.2 × 6 m), shades a little more than half of the old wing: https://www.nasa.gov/blogs/spacestation/2023/06/15/nasa-spacewalkers-finish-installing-roll-out-solar-array/ |
| [APPEL21] | NASA APPEL 29 Jun 2021 (63 × 20 ft, > 20 kW each): https://appel.nasa.gov/2021/06/29/astronauts-continue-space-station-power-upgrades |
| [CSA-C2] / [CSA-DX] | CSA data sheets: https://www.asc-csa.gc.ca/eng/iss/canadarm2/data-sheet.asp , https://www.asc-csa.gc.ca/eng/iss/dextre/data-sheet.asp |
| [ESA-ERA] / [EOP-ERA] | https://www.esa.int/ESA_Multimedia/Images/2021/06/European_Robotic_Arm_specs , https://www.eoportal.org/satellite-missions/iss-era |
| [EOP-BEAM] / [EOP-BIS] | https://eoportal.org/web/eoportal/satellite-missions/i/iss-beam , https://www.eoportal.org/satellite-missions/iss-bishop-airlock ; BEAM bag count NTRS 20190028889 |
| [ARED] | NTRS 20060028227 (ARED): https://ntrs.nasa.gov/citations/20060028227 |
| [UWMS] | ICES 2025-094 UWMS status: https://ntrs.nasa.gov/api/citations/20250004005/downloads/ICES%20094%20UWMS%204%2028%2025.pdf |
| [ICES26] | ICES 2026-114 (Four-Bed CO₂ Scrubber primary since Jul 2025): https://ntrs.nasa.gov/api/citations/20260007665/downloads/ICES-2026-114.pdf |
| [AOGA25] | ICES 2025-345 AOGA status (20.4 lb/day, 1.874 lb/crew-day): https://ntrs.nasa.gov/api/citations/20250005808/downloads/ICES_2025_345%20AOGA%20Status%205%2022%2025.pdf ; nominal 12 lb/day, 5.1–20.4 range from the ICES 2019 OGA paper (via search summary) |
| [MSFC-ECLSS] | NASA MSFC ECLSS fact sheet (2025; 98 % water, 1 gal/day): https://www.nasa.gov/wp-content/uploads/2025/08/g-657270-59-hp-environmental-control-and-life-support-system-eclss.pdf |
| [B-BPA] | NASA, water recovery milestone (98 %): https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station |
| [ECLS12] | NTRS 20120015343 (ISS ECLS table: 17.8–26.7 °C, RH 25–70 %): https://ntrs.nasa.gov/citations/20120015343 |
| [OCHMO-CO2] | NASA OCHMO CO₂ technical brief: https://nasa.gov/wp-content/uploads/2023/03/co2-technical-brief-ochmo.pdf |
| [NASA-HO] | NASA, "Top things to know about space station crew handovers" (Apr 2021): https://www.nasa.gov/missions/station/iss-research/top-things-to-know-about-space-station-crew-handovers/ |
| [PIMS-TEA] | NASA GRC PIMS ISS Handbook, TEA and YVV pages: https://gipoc.grc.nasa.gov/pims/pimsdocs/public/ISS%20Handbook/hb_qs_vehicle_Torque_Equilibrium_Attitude_(TEA).pdf ; reboost file list (e.g. "hb_vib_vehicle_Dragon_SpX-33_Reboost_2025-11-07", "-XVV Dragon SpX-33 Reboost 2026-01-23") |
| [RG1119] | Rossiyskaya Gazeta 19 Nov 2025 (Progress MS-32 reboost, +2.7 km, mean 419.74 km): https://rg.ru/2025/11/19/dvigateli-progressa-ms-32-podniali-orbitu-mks.html |
| [B250903] / [B250925] | NASA blogs: https://www.nasa.gov/blogs/spacestation/2025/09/03/nasa-spacex-complete-dragon-space-station-reboost/ , https://www.nasa.gov/blogs/spacestation/2025/09/25/space-medicine-protecting-crews-station-reboost-aborted/ |
| [B210726] | NASA blog 26 Jul 2021, Pirs undocked: https://blogs.nasa.gov/spacestation/2021/07/26/progress-77-and-pirs-undocked-from-station |
| [NTRS-FGB] | NTRS 20150003832 (ISAG photogrammetry: Zarya arrays less retracted than CAD): https://ntrs.nasa.gov/api/citations/20150003832/downloads/20150003832.pdf |
| [RUS-AG] | Russian-segment compilation (this session) from: Roscosmos module pages in translation https://suzymchale.com/articles/rkissrs.html ([RKS]); TsPK pages in translation https://suzymchale.com/articles/tspkissrs.html ([TSPK]); russianspaceweb.com (A. Zak: iss_fgb.html, iss_fgb2.html, iss_node.html, iss_sm_treadmill.html) ([ZAK], [ZAK-BD2]); NIIkhimmash/GCTC 2022 life-support review https://www.gctc.ru/media/files/Periodicheskie_izdaniya/ppk_2022_3_total_44/3_guzenberg_zeleznakov.pdf ([GCTC22]); NASA ISS Familiarization TD9702A https://ntrs.nasa.gov/api/citations/20250005232/downloads/International%20Space%20Station%20Familiarization.pdf ([TD9702A]); NASA Zvezda 20th-anniversary page (13 windows, 46.7 m³); Nauka radiator leak blog https://www.nasa.gov/blogs/spacestation/2023/10/09/international-space-station-operations-update/ ; Wikipedia Zvezda / Nauka / Prichal / Strela pages as pointers |
| Not reached | nasaspaceflight.com, space.com, caliber.az (403); web.archive.org (blocked); PIMS reboost PDFs (timed out); energia.ru / roscosmos.ru (no response); no rack chart dated Oct–Dec 2025; no historical TLE for 1 Dec 2025 |
