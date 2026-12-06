# Falcon Heavy (demo flight FH-1, 06/02/2018): hardware, pad and landing sites

Research date 06/12/2026. Mission timeline, webcast readouts, Sun, weather, orbit: `teardown/falconheavy-shared/FACTS.md`.
Falcon 9 hardware that is the same on every Falcon core (tank build, Merlin 1D, Octaweb, leg mechanism, cold-gas thrusters, OCISLY deck, Octagrabber, MVac, fairing build, LC-39A TE height, HIF) is in `scripts/crafts/FALCON9-FACTS.md` and is **not repeated here**. Refer to it by section number (F9 §n).
Tags: **[S]** sourced (read this session, key given), **[D]** derived (arithmetic shown), **[E]** estimate, secondary source, search-result snippet or read off a photo/webcast frame, **[M]** MODEL (no source; drawn to look right, never shown on screen as fact), **[!]** sources conflict (values listed, the one to use in **bold**).

## Sources (short keys)
| Key | Source |
|---|---|
| [KIT] | SpaceX, *Falcon Heavy Demonstration Mission* press kit, Feb 2018, 2 pp. (PDF read; mirror, the spacex.com original `falconheavypresskit_v1.pdf` is gone): https://mail.nbbd.com/events/spacex/180206-falcon-heavy-presskit.pdf |
| [FUG] | SpaceX *Falcon User's Guide*, May 2025 (PDF text read): https://www.spacex.com/assets/media/falcon-users-guide-2025-05-09.pdf |
| [SXW] | SpaceX Falcon Heavy vehicle page figures (spacex.com renders empty to the fetcher; numbers read from the verbatim mirror at Wevolver): https://wevolver.com/specs/falcon-heavy-block-5 ; original https://www.spacex.com/vehicles/falcon-heavy |
| [WFH] | en.wikipedia "Falcon Heavy" (index only): https://en.wikipedia.org/wiki/Falcon_Heavy |
| [WFHT] | en.wikipedia "Falcon Heavy test flight" (index only; grid-fin text cites Space.com [SPC42]): https://en.wikipedia.org/wiki/Falcon_Heavy_test_flight |
| [SPC42] | Space.com, Lewin, "'Crazy Things Can Come True': Elon Musk Reacts…", 07/02/2018: https://www.space.com/39618-elon-musk-falcon-heavy-spacex-reaction.html (cited via [WFHT], not opened) |
| [WRD] | en.wikipedia "Elon Musk's Tesla Roadster": https://en.wikipedia.org/wiki/Elon_Musk%27s_Tesla_Roadster |
| [HZ] | JPL Horizons, object −143205 "Tesla Roadster (spacecraft)", solution #11 header (API read 06/12/2026): https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='-143205'&OBJ_DATA=YES |
| [JSR] | J. McDowell, *Jonathan's Space Report* No. 745, 08/02/2018: https://planet4589.org/space/jsr/back/news.745.txt |
| [GCAT] | McDowell GCAT launch and satellite catalogues (TSV read): https://planet4589.org/space/gcat/tsv/launch/launch.tsv , https://planet4589.org/space/gcat/tsv/cat/satcat.tsv |
| [LL2] | The Space Devs Launch Library 2, FH Demo record (landing pads with coordinates, downrange): https://ll.thespacedevs.com/2.3.0/launches/?net__gte=2018-02-06T20:00:00Z&net__lte=2018-02-06T21:30:00Z&mode=detailed |
| [NSF-s] | NASASpaceflight.com articles (2017/11 "SpaceX aims for late-December launch of Falcon Heavy", 2018/01 static fire, 2018/02 launch). **Pages refused (403)**; text known only from search-engine snippets → every [NSF-s] row is [E] |
| [TES-s] | Teslarati, "Falcon Heavy completes successful rehearsal… launch pad hardware" (Jan 2018) and LZ-pad EA article. **Refused (403)**; snippets only → [E] |
| [WLC13] | en.wikipedia "Cape Canaveral Launch Complex 13": https://en.wikipedia.org/wiki/Cape_Canaveral_Launch_Complex_13 |
| [W39A] | en.wikipedia "Kennedy Space Center Launch Complex 39A": https://en.wikipedia.org/wiki/Kennedy_Space_Center_Launch_Complex_39A |
| [KSC-FS] | NASA KSC fact sheet LC-39 (via search snippet: "347 feet from ground level to the tip of the lightning mast", 80 ft fibreglass mast): https://www3.nasa.gov/centers/kennedy/pdf/167416main_LC39-08.pdf |
| [WC] | SpaceX webcast "Falcon Heavy Test Flight", 06/02/2018, 34:19 long: https://www.youtube.com/watch?v=wbSwFU6tY1c (720p downloaded, frames read this session; T0 = 22:00.0 into the video) |
| Refused / not reached | spaceflightnow.com (403, all pages), nasaspaceflight.com (403), teslarati.com (403), spaceflight101.com (403), engadget (empty), web.archive.org (blocked for the fetcher), spacex.com vehicle page (JS shell, empty). No public SpaceX drawing gives nose-cone, strut or core-spacing dimensions. |

## 1. Identity of the vehicle (FH-1)
| Item | Value | Tag |
|---|---|---|
| Centre core | **B1033.1**, new, "Heavy core" (Block 3 era); lost at sea | [S] [JSR], [GCAT] "001/B1033.1"; "newly built because it needs to support stronger forces" [WFHT]; Block 3 [E] [WFHT] |
| Side boosters | **B1023.2** (first flight Thaicom 8, 27/05/2016) and **B1025.2** (first flight CRS-9, 18/07/2016), both Falcon 9 Full Thrust first stages converted with nose cones | [S] [JSR], [GCAT] "B1023.2,B1025.2", [KIT] (Thaicom 8 / CRS-9) |
| Which booster landed where | **B1023 → LZ-1, B1025 → LZ-2** | [S] [LL2]; nextspaceflight agrees [E]. ([WLC13] tables list both, ambiguously) |
| Axis names | centre, **+Y booster**, **−Y booster**; +Y and −Y structurally identical; z points to zenith when the vehicle lies horizontal | [S] [FUG] |
| Second stage | standard Falcon 9 S2, MVac "with Extended Nozzle" | [S] [FUG] (same S2/fairing as F9), [HZ] |
| Payload | Tesla Roadster (midnight cherry) + "Starman" mannequin in a SpaceX suit | [S] [KIT], [HZ] |

## 2. Overall dimensions and mass
| Item | Value | Tag |
|---|---|---|
| Height | **70 m** (229.6 ft) with standard fairing (same stack height as F9) | [S] [SXW], [FUG] (F9 figure), [WFH] |
| Width (across the three cores) | **12.2 m** (40 ft; [SXW] lists it as "diameter 12.2 m / 39.9 ft") | [S] [SXW], [WFH] |
| Core diameter | 3.66 m each | [S] [FUG] |
| Core centreline spacing | **≈ 4.27 m** = (12.2 − 3.66)/2; gap between skins ≈ 0.61 m | [D] from [SXW] width (assumes 12.2 m is skin-to-skin of the outer boosters, legs stowed) |
| Liftoff mass | **1,420,788 kg** | [S] [SXW]; [WFH] 1,420,000 |
| Core first stage (each) | 42.6 m tall, dry 22,200 kg, fuelled 433,100 kg | [S] [SXW] (2017-era figures, same as [WFT] in F9 §1–2) |
| Liftoff thrust | **22,819 kN** (5,130,000 lbf) = 27 × 845 kN | [S] [FUG], [SXW]. [!] The 2016–2018 side boosters and B1033 were not Block 5; their real Merlin ratings are not published → show "≈ 22.8 MN", **use 22,819 kN** |
| Liftoff T/W (nominal) | 22,819 / (1,420.8 t × 9.807) = **1.64** | [D] |
| Burn times (nominal, website) | side boosters **154 s**, centre **187 s**, S2 397 s | [S] [SXW]. Demo: BECO 149 s, MECO 184 s [KIT] |

## 3. Side boosters (what differs from an F9 first stage)
| Item | Value | Tag |
|---|---|---|
| Top | **aerodynamic nose cone in place of the interstage** ("nose-cones mounted outboard serving as strap-on boosters") | [S] [WFH]; replaces-interstage wording [E] [TES-s] |
| Nose-cone shape | conical/ogive with a rounded tip, white, its tip roughly level with the top of the centre-core interstage | [E] [WC] frames T−7:55 and the pad shots |
| Nose-cone height | **not published**; photo estimate ≈ 4.5–5 m (the boosters end about where the centre interstage ends: 42.6 + ~4.6 ≈ 47 m) | [E] photo / **[M] use 4.6 m** |
| Nose-cone material | **not published** (composite is likely, like the interstage and fairing; not confirmed) | gap; [M] draw as white composite |
| Grid fins | **larger, sturdier titanium** grid fins on the side boosters, because the nose cone changes their aerodynamics | [S] [WFHT] citing [SPC42] |
| Grid-fin position | near the top of the tank, just below the nose-cone joint (where an F9 has them on the interstage) | [E] photos |
| Legs | 4 per booster, F9 type (F9 §5) | [S] [WFH] "each core includes four extensible landing legs" |
| Engines | 9 × Merlin 1D, 8-around-1 (F9 §3) | [S] [FUG] |
| Paint/soot | both boosters flown before (2016): sooted engine section and lower tank under fresh white paint on the upper part is how they appeared on the pad | [E] [WC]/photos; draw lightly sooted |

## 4. Centre core
| Item | Value | Tag |
|---|---|---|
| Structure | **thicker tank walls**; carries the booster separation system | [S] [FUG] "The center core consists of thicker tank walls and carries the booster separation system" |
| Why new | Musk: they had to "redesign the center core airframe"; loads, aerodynamics, vibration, acoustics all changed | [S] [WFH] (Musk ISS R&D conf., 19/07/2017) |
| Top | standard 4.5 m interstage + S2 above (F9 §1) | [S] [FUG] |
| Grid fins | **conventional aluminium** grid fins (aero ≈ a normal F9) | [E] [WFHT] (sentence uncited) |
| Throttle | full power for a few seconds at liftoff, then **throttles down**; throttles back up after side-booster separation | [S] [WFH]; consistent with webcast acceleration (FACTS §3) [D] |
| Cross-feed | **none** (dropped, Musk 2016) | [S] [WFH] |
| Relight engines | centre + 2 outer (3-engine burns); landing burn planned on 3 engines | [S] Musk via [JSR] and Space.com (see FACTS §6) |

## 5. Booster-to-core attachment and separation
| Item | Value | Tag |
|---|---|---|
| Attach points | each side booster joined to the centre core **at the base engine mount** (aft) and **at the forward end of the centre-core LOX tank** (forward) | [S] [FUG] |
| Kit wording | "connected to the center core at its base and at the vehicle's interstage" | [S] [KIT] — [!] "interstage" level (2018 kit) vs **"forward end of the LOX tank"** (2025 FUG). The top of the LOX tank is right below the interstage, so both point to the same zone; **use the FUG wording** |
| Forward mechanisms | **two pneumatic pusher separation mechanisms** per booster; they hold during ascent, then actively push the booster away after shutdown | [S] [FUG] |
| Aft mechanisms | **two identical pusher mechanisms** per booster; they force the booster base laterally away from the core | [S] [FUG] |
| Total | 8 pneumatic pushers (2 fwd + 2 aft per side) | [D] |
| Type | pneumatic (helium), low shock, long stroke, no pyrotechnics, flight hardware re-testable | [S] [FUG] |
| Strut look | short truss/strut fittings bridging the ~0.6 m gap at both levels; shape not published | [E] photos / [M] |
| Pad interface | at LC-39A two "compression bridges" on the TEL reaction frame carry part of the mating brackets that bolt the side cores to the core | [E] [NSF-s] |

## 6. Second stage and the Roadster
| Item | Value | Tag |
|---|---|---|
| S2 | 12.6 m, Ø 3.66 m, 111.5 t fuelled, 4.0 t dry, MVac 981 kN vac, 348 s, 397 s nominal burn | [S] [SXW]; build F9 §12 |
| Nozzle | "Merlin 1D Vacuum second stage with Extended Nozzle" | [S] [HZ] |
| Mission kit | the demo S2 flew a **~6 h coast with three burns** (FACTS §7). A grey thermal band on long-coast S2s is a later "mission extension kit" item [WFH]; **whether FH-1's S2 had a grey band: not checked** | gap |
| Payload stack | MVac S2 → **Payload Attachment Fitting** → **Tesla Roadster on a mount** | [S] [HZ] |
| Adapter | custom-made payload adapter; car "permanently mounted … in an **inclined** position above the payload adapter" | [S] [WRD]; never separated [JSR] ("I assume…"), NASA history page "permanently attached" |
| Mount angle | **not published**. Pre-launch photos (Musk, Dec 2017) show the car nose-up on a sloping cradle | [E] / **[M] 20–30° nose-up tilt, car centreline offset from the stage axis** |
| Plaque | on the attachment fitting between S2 and car, names of **> 6,000** SpaceX employees | [S] [HZ] |
| Cameras | 3 cameras; front and side cameras on tubular booms from the adapter; video for ~4 h | [S] [WRD]; boom visible in [WC] T+4:03 to 4:15 (two struts lower right) |
| Roadster mass | [!] **~1,250 kg with batteries** ([HZ], ~800 kg without ESS) vs ~1,300 kg [WRD] vs 1,000 kg placeholder [GCAT] → **use 1,250 kg** | [!] |
| Car size | 3.9 m long, 1.1 m high (GCAT "Box" 3.9 × 1.1 × 3.9) | [S] [GCAT]; real Roadster width ~1.85 m [E] |
| Onboard | "DON'T PANIC!" on the dash screen ([WC] T+4:19), towel, Hot Wheels Roadster + mini Starman on the dash, Arch 5D disc (Asimov *Foundation*), "Made on Earth by humans" on a circuit board | [S] [WC], [HZ], [WRD] |
| Starman pose | right hand on the wheel, left elbow on the door sill | [S] [WRD]; [WC] |
| Fairing | standard Ø 5.2 m, 13.1–13.2 m composite fairing (F9 §1), "FH" logo on it | [S] [FUG] (same fairing), [WC] (logo) |

## 7. LC-39A as configured for FH-1
| Item | Value | Tag |
|---|---|---|
| Pad position | **28.6082° N, 80.6041° W** | [S] [FUG]; [LL2] 28.60823, −80.60428 |
| TE / TEL | the 39A transporter-erector(-launcher) was built for **both F9 and FH**; rolls the vehicle up the ramp from the HIF (F9 §10: 212 ft TE, 2.9° ramp) | [S] [W39A], [FUG] |
| FH launch mount | built on 39A over the existing structure in 2015 | [S] [W39A] |
| Hold-down clamps | **8** launch clamps on the TEL for FH | [E] [NSF-s] ("eight hold down clamps … attached to the reaction frame of the TEL"), [TES-s] ("one of the TEL's eight separate launch clamps"). F9's east/west clamps had to be removed because they clash with the side-core engines [E] [NSF-s] |
| Clamp release | hydraulic release at T−0 after the computer checks engine health | [S] [FUG] (all Falcon) |
| Tail service masts | **six** TSMs at the base of the TEL (umbilicals released at T−0, plus S2 and fairing umbilicals on the strongback) | [E] [NSF-s] (snippet). Layout (2 per core?) not published → [M] |
| Strongback | still at the vehicle at **T−7:55** (arm at fairing level), retracted by **T−3:34** in the webcast | [S] [WC] frames; exact retract time not shown |
| Fixed Service Structure | **347 ft (105.8 m)** to the tip of the 80 ft fibreglass lightning mast (Shuttle-era FSS kept by SpaceX) | [S] [KSC-FS] (snippet) — [!] [W39A] "former 350-foot (110 m) height" → **use 347 ft** (NASA fact sheet, mast tip) |
| RSS | the Rotating Service Structure was being removed from Feb 2016 (still being dismantled Aug 2017); in the FH-1 webcast only the FSS lattice tower stands beside the rocket | [S] [W39A]; [WC] frames |
| Crew access arm | **not yet installed** at FH-1 (fitted Aug 2018) → do not draw it | [S] [W39A] |
| Flame trench | Apollo/Shuttle trench under the pad, reused (F9 §10); dimensions not read | [S] F9 §10 |
| Other pad items | water-tower-like tall structure and lightning-protection masts around the pad; light towers left of the vehicle | [S] [WC] frames |

## 8. Landing Zones 1 and 2 (old LC-13, Cape Canaveral AFS)
| Item | Value | Tag |
|---|---|---|
| LZ-1 centre | **28.485712° N, 80.542963° W** | [S] [LL2] (WP LC-13 site centre 28.4859, −80.5444 is 0.14 km west) |
| LZ-2 centre | **28.48775° N, 80.544964° W** (built for FH side boosters; first used on FH-1) | [S] [LL2]; first use [WLC13] |
| LZ-1 ↔ LZ-2 | **≈ 0.30 km**, LZ-2 at bearing 319° (NW) of LZ-1 | [D] haversine on [LL2] coords |
| LC-39A → LZ-1 / LZ-2 | **14.9 km** at 156° / **14.6 km** at 157° (SSE) | [D] haversine; [LL2] downrange 14.9 / 14.6 km |
| Pad size | [!] landing circle **86 m (282 ft)** each, with a 50 ft (15 m) hard-packed apron, 18 in deep ([TES-s] EA summary; WP LZ article) vs LZ-1 195 m (640 ft) and LZ-2 126 m (415 ft) ([WLC13]) → the larger figures are the cleared areas; **use 86 m for the concrete circle** | [!] |
| Look | flat concrete circle with the SpaceX X-in-circle mark, scrub and lagoons around, Atlantic beyond | [S] [WC] frames T+8:00–8:30 |
| Status today | final landing 01/08/2025 (Crew-11); LZ-1 reverting to SLC-13 | [E] search snippet |

## 9. OCISLY (centre-core target)
| Item | Value | Tag |
|---|---|---|
| Ship | *Of Course I Still Love You*, Atlantic; deck build as F9 §8 | [S] [KIT], F9 §8 |
| Position on 06/02/2018 | **not published** (FH-1 notices not found). For Arabsat-6A (2019) OCISLY sat ~990 km downrange; FH-1's core staged slower (MECO 9,539 km/h vs ~>10,000) and did a boostback (T+3:24) → nearer, a few hundred km | gap / [M] |
| Deck on the day | calm sea, empty deck, X-circle visible, T+8:33–8:39; camera whited out from T+8:40 | [S] [WC] |
| Damage | core hit ~100 m away; **two thrusters** knocked out, deck showered with shrapnel | [S] Musk via Space.com/search; see FACTS §6 |

## Pivots (GLB) suggested
- Booster-core joints: forward pusher pair at the core LOX-tank top (≈ z 38–40 m above the engine plane [M]); aft pusher pair at the engine-mount ring (z ≈ 1 m [M]); boosters hinge/translate outward ~0.5 m then fall away.
- Nose cone: separate node on each booster (tip at ≈ 47 m).
- Grid fins: titanium (side) vs aluminium (centre) materials on separate nodes.
- Roadster: child of the PAF on an inclined cradle node.

## Unknown (do not invent)
Nose-cone height and material; exact strut geometry; core centre spacing (only derived from 12.2 m); Roadster mount angle; TSM layout; OCISLY position; whether the FH-1 S2 carried a grey thermal band; real Merlin thrust levels on the 2016/2017 cores.
