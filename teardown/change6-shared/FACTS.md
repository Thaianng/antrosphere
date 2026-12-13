# CHANG'E-6 (嫦娥六号, 2024): FACTS FOR THE 3D TEARDOWN + 85 s FILM (FOUR MODULES, FAR-SIDE LANDING, DRILL + SCOOP, LUNAR-ORBIT DOCKING, SKIP RE-ENTRY)

Research date 13/12/2026. Tags: **[S]** sourced (key in §9), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, drawings, envelope maths or a secondary source; method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**, see §8).
Builds on `videos/MAT-TRANG/HS-12/research/claims.v2.json` (sample science, ages, water; not repeated here) and the illustrative `change5` build in `scripts/planetary-spacecraft-illustrations.mjs` (shapes only, no sourced dimensions).
CE-6 is the flight spare of Chang'e-5 (CE-5), "作为嫦娥五号的备份" [S RMRB-0628]. Where a CE-6 number is not published, the CE-5 design value is given and marked **(CE-5)**; treat it as the CE-6 value unless §8 says otherwise.
Frame [M]: launch stack axis = three.js +y. Top to bottom at launch: **ascender → lander → returner (inside the adapter cone) → orbiter** ("从上到下依次是上升器，着陆器、返回器和轨道器" [S HQ20b]). On the Moon, +y = local up; lander +z = north (the panorama looking north at Chaffee, §4).
Time: UTC unless marked. Beijing time BJT = UTC+8 (Chinese releases are in BJT). BST = UTC+1. "T+" = time since launch 2024-05-03 09:27:29 UTC.

---

## 1. The spacecraft: stack, modules, mechanisms

### 1.1 Whole stack [S unless tagged]
| Item | Value | Tag / source |
|---|---|---|
| Composition | 4 modules (轨道器 orbiter, 返回器 returner, 着陆器 lander, 上升器 ascender), 15 subsystems (CE-5) | [S HU21], [HQ20b] |
| Launch mass | **8,350 kg** [CNSA via WP-CE6]; 8,300 kg [CNS-0626]; 8,250 kg = sum of GCAT pieces; CE-5 8,200 kg ("不大于8200 kg") | [!] §8.1 |
| Stowed envelope | **Ø 4.414 m × 7.155 m** (CE-5, launch configuration) | [S HU21] |
| Stack height | "大约7.2米" | [S HQ20b] |
| Fairing | Long March 5 "5200Z" fairing: 12.267 m long, static envelope Ø 4.5 m (cylinder section) | [S PEI21] |
| Pairings in flight | orbiter + returner = 轨返组合体; lander + ascender = 着上组合体 | [S HU21] |
| Separations | 6 separations in the mission (CE-5); the orbiter alone has 5 separation planes, joined by multi-point separation nuts (no clamp bands) | [S HU21], [TP20] |
| Heritage | CE-6 = CE-5 backup; long storage, then re-verified | [S RMRB-0628] |

### 1.2 Mass budget (kg)
| Piece | GCAT (wet / dry) [S GCAT] | Chinese sources | Use [M] |
|---|---|---|---|
| Orbiter 轨道器 | 3,406 / 950 | "自身1吨多", carries "约3吨推进剂" (CE-5) [S EM20, read via search excerpt] | **3,400 wet, 950 dry** |
| Orbiter–lander adapter 连接支架 (cone) | 250 | — | **250** |
| Docking/transfer mechanism (truss) | 50 | 1/15 the mass of a Shenzhou peripheral docking unit [S IFENG20] | **50** |
| Returner 返回器 | 335 | "约300 kg" (CE-5 design constraint) [S CCL21]; "300多公斤" [S EM20] | **330** |
| Lander 着陆器 | 3,700 / 1,000 | 3,200 projected [WP-CE6]; 2,900 [S HUIJI]; up to 3,800 fuelled, dry >1 t [S EOP] | **2,900 wet** |
| Ascender 上升器 | 509 / 215 | ~700 [WP-CE5]; 769 [S HUIJI]; "约为三四百公斤" at docking [S 81CN] | **770 at landing, ~700 at liftoff, ~350 at docking** [D §2.4] |
| Lander + ascender | 4,209 (GCAT sum) | "3.7吨的着陆上升组合体" (CE-5) [S EM20] | **3,670** |
| Orbiter + returner at docking | — | "将近2000公斤" [S 81CN]; "2.3吨左右" [S CNS-201208, via search excerpt] | **~2,100** |
| Jinchan mini-rover | 5 (?) | "重约5千克" [S WP-ZH-CE6] | **5** |
| Sample returned | — | **1,935.3 g** (plan 2,000 g) | [S LI24], [XH-0628] |
Check [D]: 3,670 (lander+ascender) + 330 (returner) + 4,350 (orbiter + adapter + truss, by difference) = 8,350 kg. GCAT's split (3,706 kg orbiter side) is the other consistent reading; the film never shows module masses on screen except the 8.35 t total and the 1,935.3 g.

### 1.3 Orbiter 轨道器 (SAST / CASC 8th Academy)
| Item | Value | Tag |
|---|---|---|
| Shape | Cylinder + 2 solar wings ("Cyl+2 pan") | [S GCAT] |
| Body | 2.0 m long, Ø 4.0 m (GCAT round values) | [S GCAT] / [E] |
| Model body | Ø 3.8 m × 2.0 m drum, 8 flat facets, propellant tanks inside; engine bell centred below | [M] (fits the Ø 4.414 m envelope with the lander legs outboard) |
| Solar arrays | 2 wings, tip-to-tip span ~10 m (GCAT flags it "?") | [E GCAT] → model **9.5 m**, 2 × 3 panels [M] |
| Power | max power demand > 2,000 W; power-distribution mass ≤ 75 kg (CE-5) | [S JDSE-0007, abstract via search excerpt] |
| Main engine | 1 × **3,000 N** orbit-control engine | [S STD-0509] |
| LOI burn | CE-6: 8 May 02:12 UTC, on the far side, relayed by Queqiao-2; CE-5: ~400 km above the Moon, 3,000 N for ~17 min | [S XH-0508], [S CGTN-201128] |
| Propellant | ~2,450 kg (3,406 − 950) | [D GCAT] |
| Payload on top | adapter cone (250 kg, 0.8 m tall, Ø 2.0 m) carrying the lander; returner inside/under it; docking truss (50 kg, 0.8 × 2.0 m) on top of the returner | [S GCAT] (parent links: truss → returner, adapter → orbiter) |
| Jettison order | lander+ascender (30 May) → adapter (~6 Jun, stays in lunar orbit) → docking truss + ascender (7 Jun) → returner (25 Jun) | [S GCAT]; CE-5: "轨返组合体与对接舱分离" [S XM20] |
| After the mission | Earth flyby, then Sun–Earth L2 (captured ~9 Sep 2024); back near the Moon Dec 2025 | [S WP-CE6], [S GCAT] (dates "?") |

### 1.4 Returner 返回器 (CAST)
| Item | Value | Tag |
|---|---|---|
| Shape | Shenzhou-like "球冠钟形体" (spherical-cap heat shield + bell/cone afterbody); front frame and engine bay deleted vs the test capsule; heat-shield radius, side-wall cone angle and lug layout optimised | [S CCL21] |
| Size | Volume ≈ 1/8 of a Shenzhou return capsule (CE5-T1 test capsule) | [S IFENG14, via search excerpt] |
| Diameter | **≈ 1.25 m** = 2.5 m (Shenzhou) × (1/8)^(1/3) | [D] |
| Height | ≈ 1.1–1.25 m (same scaling of Shenzhou's ~2.5 m) | [D]/[E] → model 1.15 m [M] |
| GCAT size field | 2.0 × 4.0 m "Cone frustrum" (copied from the orbiter; ignore). CE5-T1 RV: 1.4 × 1.4 m "Rounded cone" | [S GCAT] |
| Mass | ~300 kg design (CE-5); 335 kg GCAT | [S CCL21], [GCAT] |
| Trim | Centre of mass Xcg ≤ 520 mm (unique stable trim), Ycg ≈ −42 mm → lift/drag ≥ 0.2 | [S CCL21] |
| Control | Bank-angle steering with its own thrusters ("需要在返回器配置较多的推力器及燃料") | [S PEI21] |
| Navigation | GPS + SINS; predictor–corrector guidance ("全数字全系数自适应预测校正制导") | [S CCL21], [RMRB-0626] |
| Parachutes | 2 stages: drogue 2 m², then main ≈ 50 m² (red-white); main slows "数百公里每小时" to ≤ 50 km/h (≤ 14 m/s) | [S RMRB-0626] |
| Sample container | Sealed container, pushed in from the ascender through a 200–300 mm channel | [S XH-0605] |

### 1.5 Lander 着陆器 (CAST)
| Item | Value | Tag |
|---|---|---|
| Main engine | 1 × **7,500 N variable-thrust** (YF-36 per [HUIJI]); throttle 1.5–7.5 kN | [S XH-0603], [EOP] |
| Thrusters | 16 × 150 N [S HUIJI] vs "28 thrusters of 10 N and 150 N" [S EOP] | [!] §8.6 |
| All propulsion | 3 propulsion systems (lander, orbiter, ascender) with **77** thrusters/engines in total (CE-5, CASC 6th Academy) | [S RMRB-201204, via search excerpt] |
| Legs | **4** "着陆缓冲机构": each = 1 main strut + 2 auxiliary struts + 1 footpad; deployed before landing; a touchdown switch in the footpad shuts the engine on contact | [S XH-0603], [RMRB-0603] |
| Footpads | 4 round, basin-shaped "大脚掌" with an "arch" | [S RMRB-0603] |
| Body size | "about 3 meters" across as seen by LRO | [S LROC] |
| Model body | 8-sided box 3.0 m across flats, 1.5 m tall; footpad circle Ø 4.6 m; footpads Ø 0.5 m; deck 1.9 m above ground with legs stroked | [E from photos + envelope] / [M] |
| Solar arrays | 2 wings | [S EOP]; span not found → model 6.0 m tip-to-tip [M] |
| Ascender mount | Ascender sits on the top deck; the lander is the launch pad ("临时塔架") | [S RMRB-201204, via search excerpt] |
| Domestic payloads (CE-5 heritage) | landing camera, panoramic camera on a turntable, lunar mineral spectrometer (LMS), lunar regolith penetrating radar (LRPR), flag system | [S CAS via search excerpt], [SINA-0604] |
| LRPR | 12 antennas around the drill, array 1.56 m long, centre 2 GHz (1–3 GHz), ~5 cm vertical resolution, ~3 m depth; 4 soundings (1 before, 3 after drilling) | [S LRPR25] |
| Arm camera | A camera on the robotic arm photographed INRRI after landing | [S INRRI25] |
| After the mission | No radioisotope heaters: not built to survive the lunar night | [S XM20] (CE-5), [Space.com via search excerpt] (CE-6) |

### 1.6 Ascender 上升器 (CAST)
| Item | Value | Tag |
|---|---|---|
| Shape | "Box + 2 pan" 1.5 × 1.5 m, solar span 3.0 m | [S GCAT] |
| Model | short octagonal prism 1.5 m across, 1.0 m tall, 4 spherical tanks, 2 fixed panels (3.0 m span), engine in the centre of the base; 3 docking rods on top at 120° around the sample-container hatch | [E photos/animation] / [M] |
| Engine | 1 × **3,000 N**, "in the middle" of the ascender; fires ~**6 min** | [S CNS-0604], [RMRB-0605] |
| Ascent phases | vertical rise → attitude adjustment → orbit injection | [S RMRB-0605] |
| Target orbit | 15 × 180 km (CE-5 design); orbit accuracy better than 5 km (CE-5 flight) | [S HU21] |
| Liftoff mass | ~**700 kg**: 3,000 N ÷ (Isp 315 s × g0) = 0.97 kg/s × 360 s ≈ 350 kg propellant, + ~350 kg left at docking | [D] (Isp assumed [E]) |
| Thrust/weight | 3,000 N ÷ (700 kg × 1.62 m/s²) ≈ 2.6 at liftoff | [D] |
| Navigation | own sensors for autonomous position and attitude on the surface | [S XH-0604] |
| End | Released 7 Jun with the docking truss; impact ~7–8 Jun near 39–40°S, 180°E (GCAT "?"; amateur tracking) | [S GCAT], [WP-ZH-CE6] |

### 1.7 Docking and sample transfer (CASC 8th Academy, 805 Institute)
| Item | Value | Tag |
|---|---|---|
| Type | "抱爪式" weak-impact capture: the orbiter grabs a nearly motionless ascender ("相对速度为零") | [S HU21], [81CN] |
| Claws | **3 K-shaped claws** on the orbiter side close on **3 rods** on the ascender's docking face; claws 120° apart | [S CNS-0606], [EOP] |
| Sequence | **21 s** in total: 1 s capture, 10 s correction, 10 s locking | [S IFENG20] |
| Accuracy | relative position error ≤ 5 cm; mm-level alignment needed for the transfer | [S 81CN], [TP20] |
| Transfer | ratchet "连杆棘爪式" mechanism: **2 sets of inverted-triangle pawls, 4 strokes**, one-way like a cable tie, pull the container into the returner | [S IFENG20] |
| Channel | 200–300 mm wide | [S XH-0605] |
| Radar | microwave radar (orbiter) + transponder (ascender), works from **100 km to 20 m** | [S HQ20] |
| Camera | dual-band monitoring camera recorded the docking | [S CD-0607] |
| Tests | 661 docking tests, 518 transfer tests on the ground (CE-5) | [S IFENG20] |

### 1.8 Sampling: drill, arm, scoop, container
| Item | Value | Tag |
|---|---|---|
| Two methods | drill (钻取, one spot, keeps layering) + robotic arm scoop (表取, several spots); each backs up the other | [S XH-0604], [S via search excerpt] |
| Drill design depth | "钻进深度可达到2 m左右" | [S PEI21] |
| **Drill depth reached** | **1.1 m** ("最终钻取采样深度达到了1.1米", chief designer Hu Hao) | [S XH-0701] |
| Drill core mass | < 20 % of the total; ≈ 325 g (1,935.3 − ~1,610) | [S CCTV-0921] / [D] |
| Core handling | core in a bag; sliced in 1.5 cm depth steps, 100+ sub-samples | [S CCTV-0921] |
| Scoop | **8 scoops from one place, each ≤ 3 cm deep**, ~1,610 g in total | [S LI24], [CCTV-0921] |
| Scoop marks | the trench pattern on the surface looked like the character "中" | [S SINA-0604] |
| Arm | 4-DOF (CE-5) [S EOP]; reach 3.7 m, 120° working sector [S via search excerpt] | [E] |
| Sampler head | one end scoops, shovels and grabs; the other end drills shallowly into hard targets and grips with petals | [S via search excerpt] |
| Sampling time | effective surface work "不到20个小时" (CE-5: ~19 h; 20.58 h in [JIN21]); efficiency ~30 % better than CE-5 | [S XH-0604], [XH-0701] |
| Surface stay | landing → liftoff = **49 h 15 min** ("约49小时") | [D], [S CNS-0604] |
| Storage | samples sealed ("封装") in a storage device carried by the ascender | [S XH-0604] |

### 1.9 Flag
| Item | Value | Tag |
|---|---|---|
| Material | basalt fibre ("石头版" flag), fibre 1/3 of a hair's diameter; built by CASIC Sanjiang + Wuhan Textile University | [S RMRB-0605b], [S via search excerpt] |
| Mass | **11.3 g** (CE-5 flag: 12 g) | [S RMRB-0605b], [WP-CE5] |
| Deployed | after sampling, 3 Jun (BJT); photo released 4 Jun | [!] §8.8 |
| Size | not found | open |

### 1.10 Jinchan 金蟾 mini-rover ("移动相机")
| Item | Value | Tag |
|---|---|---|
| Mass / size | ~5 kg; ~0.3 m long, ~0.1 m tall (GCAT "?") | [S WP-ZH-CE6], [GCAT] |
| Form | box with wheels (4); cameras on both faces; small solar cells on top and bottom faces, so it works whichever side lands up | [S WP-ZH-CE6], [S via search excerpt] |
| Stowage | hung on the outside of a lander side panel during cruise and landing | [S via search excerpt] |
| Use | after sampling (3 Jun) it dropped off, drove itself to a spot, chose the angle and photographed the lander + ascender together | [S XH-0604], [CNS-0604] |
| Builder | CASC; not announced before launch | [S WP-CE6] |
| Status | "TX" (terminated) ~4 Jun 2024 | [S GCAT] |

### 1.11 International payloads
| Payload | Owner | Numbers | Tag |
|---|---|---|---|
| DORN (radon) | France (IRAP/CNES) | 4.5 kg, 25 × 27 × 42 cm; worked **32 h** on the surface (CNSA) / 19 h of data (EGU); 158 MB returned | [S CNES, via search excerpt], [RMRB-0628], [EGU25-DORN], [XH-0701] |
| NILS (negative ions) | ESA / Sweden (IRF) | ToF + 127° cylindrical electrostatic analyser, 160° scan, −400 V post-acceleration; first data **280 min** after landing; off 3 Jun 14:20 UTC; **3 h 50 min** of operation; 3.9 MB | [S EPSC22], [ESA-NILS], [RMRB-0628], [XH-0701] |
| INRRI (retroreflector) | Italy (INFN-LNF) + AIRCAS | **8 fused-silica cube corners**, 1/2-inch faces, dome, **25 g**; bracket 51 mm tall, 52 g; on the lander **top panel**; first LRO/LOLA return 31 Jul 2024 | [S INRRI25] |
| ICUBE-Q (lunar smallsat) | Pakistan (IST) + SJTU | 7 kg (GCAT), 9.0 kg launch / 6.5 kg dry (WP); 2 cameras 1280 × 720; released **8 May 08:14:36 UTC** near apolune; orbit 200 × 8,600 km (12 h) | [S GCAT], [WP-ICUBE], [RMRB-0605] |

---

## 2. Timeline (UTC; BJT in brackets where the release used it)

### 2.1 Master table
| UTC | BJT | T+ | Event | Source |
|---|---|---|---|---|
| 2024-03-20 00:31:28 | 08:31 | — | Queqiao-2 launch, Long March 8 Y3, Wenchang | [S WP-QQ2] |
| 2024-04-08/09 | | — | Queqiao-2 ↔ CE-6 (still on the ground) link test | [S BJN-0412] |
| **2024-05-03 09:27:29.132** | 17:27 | 0 | Launch, **Long March 5 Y8**, Wenchang | [S WP-ZH-CE6], [WP-CE6] |
| ~10:04 | | +37 min | Spacecraft separates; trans-lunar orbit 200 km × ~380,000 km | [S WP-ZH-CE6]; GCAT 267 × 386,843 km, i 24.5° |
| **2024-05-08 02:12** | 10:12 | 4 d 16 h 44 m | Lunar orbit insertion (far side, via Queqiao-2) into a 12 h orbit (~200 × 8,600 km) | [S XH-0508], [GCAT] |
| 05-08 08:14:36 | 16:14 | 4 d 22 h 47 m | ICUBE-Q released near apolune | [S GCAT], [RMRB-0605] |
| May (date [E]) | | | Orbit lowered to ~200 km circular, **retrograde, i = 137°** ("月球逆行轨道") | [S GCAT], [WP-CE6], [RMRB-0628] |
| **2024-05-30** | | 26 d | Lander+ascender separate from orbiter+returner (minute not published) | [S GCAT], [WP-ZH-CE6] |
| after 05-30 | | | Two descent-orbit burns → 15 × 200 km ellipse (CE-5 design) | [S HU21] |
| **06-01 22:09** | 06-02 06:09 | 29 d 12 h 41 m | Powered descent: 7,500 N engine on, ~18 km up | [S XH-0603], [RMRB-0603] |
| **06-01 22:23:16** | 06:23:15.861 | 29 d 12 h 55 m | **Touchdown**, Apollo basin, SPA, far side | [S GCAT], [WP-ZH-CE6] |
| 06-02 03:03 | | | NILS starts science (landing + 280 min) | [D ESA-NILS] |
| 06-02 → 06-03 | | | Drill (1.1 m) + 8 scoops; LRPR before/after drilling; DORN running | §1.8 |
| 06-03 | | | Jinchan photo of lander + ascender; flag unfurled | [S XH-0604], [RMRB-0605b] |
| 06-03 14:20 | | | NILS switched off (15:20 BST) | [S ESA-NILS] |
| **06-03 23:38:10** | 06-04 07:38 | 31 d 14 h 10 m | **Ascender liftoff**, 3,000 N for ~6 min | [S XH-0604], [CNS-0604] |
| 06-04 → 06-06 | | | 4 ascender orbit trims; handover point 50 km ahead and 10 km above the orbiter; orbiter closes in | [S CNS-0606] |
| **06-06 06:48** | 14:48 | 33 d 21 h 20 m | **Docking** (3 claws, 21 s); orbit ~190 km circular | [S CNS-0606], [GCAT] |
| **06-06 07:24** | 15:24 | 33 d 21 h 56 m | Sample container inside the returner | [S CNS-0606] |
| 06-06 | | | Adapter cone released (stays in lunar orbit) | [S GCAT] ("?") |
| 06-07 | | | Ascender + docking truss released; impact ~7–8 Jun, ~39–40°S 180°E | [S GCAT] ("?"), [WP-ZH-CE6] |
| 06-07 → 06-20 | | | "环月等待" ~13–14 days for the return window | [S WP-ZH-CE6], [HQ24] |
| **06-20 ~15:38** | ~23:38 | 48 d 06 h | 1st trans-Earth injection burn | [S GCAT "?"]; WP "around 15:00" |
| **06-21 ~09:23** | | 48 d 23 h 55 m | 2nd TEI burn, leaves the Moon (+1 later course correction) | [S GCAT "?"], [WP-ZH-CE6]; amateurs: 21 Jun [WP-CE6] |
| **06-25 ~05:20–05:22** | 13:20 | 52 d 19 h 54 m | Nav update, then **returner separates ~5,000 km above the South Atlantic**; orbiter avoidance burn | [S RMRB-0626], [GCAT 05:22] |
| **06-25 05:41** | 13:41 | 52 d 20 h 13 m | **First entry, ~120 km, near 11 km/s**, over the Atlantic | [S RMRB-0626] |
| ~05:45–05:55 | | | Skip out over the Indian Ocean, coast, second entry | [S RMRB-0626]; times [E from CCL21 Fig. 6] |
| ~05:58 | | | ~20 km: chute attitude; ~10 km: drogue (2 m²) then main (~50 m²) | [S RMRB-0626]; time [E] |
| **06-25 06:07** | 14:07 | 52 d 20 h 39 m | **Landing, Siziwang Banner, Inner Mongolia, 42°20′43″N 111°25′05″E** | [S RMRB-0626], [GCAT], [WP-ZH-CE6] |
| 06-28 | | | Samples handed to CAS; mass **1,935.3 g** announced | [S XH-0628], [XH-0701] |
Mission length: 52 d 20 h 39 min ("53天、11个飞行阶段") [D], [S RMRB-0626].

### 2.2 Descent profile (drive the landing clock from this)
| Phase | Altitude / state | Duration | Tag |
|---|---|---|---|
| Descent orbit | 15 × 200 km (CE-5 design, PDI at the 15 km perilune) / "约18公里" at engine start (CE-6 report) | — | [!] §8.4 |
| Main braking (主减速) | 7,500 N near full thrust; also steers along-track to miss known large hazards ("单向航程控制") | ~10 min [E] | [S XH-0603], [ZHANG24] |
| Fast attitude adjustment (快速调整) | pitch-up toward vertical, "逐渐接近月表" | ~1 min [E] | [S XH-0603] |
| Approach (接近) | visible-light camera picks a safe area by light/dark (coarse avoidance) | ~1–2 min [E] | [S XH-0603] |
| **Hover (悬停)** | **100 m above the chosen point**; laser 3-D scan (lidar) for fine avoidance ("粗精接力") | ~20–30 s [E, not published] | [S XH-0603], [ZHANG24] |
| Avoidance + slow vertical descent (避障, 缓速下降) | lateral shift to the final point, then slow vertical descent | ~1 min [E] | [S XH-0603] |
| Engine cut-off | "即将到达月面时发动机关闭"; footpad switch; CE-5 cut-off ~4 m | — | [S XH-0603], [EOP] |
| Free fall + touchdown | from 2–4 m: 2.6–3.6 m/s (+ residual descent rate, ~3.9 m/s at 1.5 m/s) | <2 s | [D] v = √(v0² + 2·1.62·h) |
| Total | 22:09 → 22:23:16 = **~14 min** ("约15分钟") | | [S RMRB-0603] / [D] |
Notes: CE-6 did **not** raise the avoidance altitude as CE-4 did (propellant limits); it merged part of the pinpoint-landing method into hazard avoidance [S ZHANG24]. Site selection used CE-2 maps: 7 m/pixel DOM, 20 m DEM [S RMRB-0603]. Best available lunar maps "~2 m" resolution [S XH-0701].

### 2.3 Ascent and rendezvous (CE-5 design numbers unless CE-6 given)
| Item | Value | Tag |
|---|---|---|
| Ascent burn | ~6 min, 3,000 N | [S CNS-0604] |
| Ascent orbit | 15 × 180 km; perilune 15 km chosen for the rendezvous | [S HU21] |
| Long-range guidance | ground-controlled; at the handover point the ascender is in a 210 km circular orbit coplanar with the orbiter, 50 km ahead, 10 km above | [S HU21] (CE-5), [CNS-0606] (CE-6: 50 km ahead, 10 km above) |
| Short-range + docking | autonomous; orbiter chases | [S HU21], [CNS-0606] |
| Docking → transfer | CE-6 06:48 → 07:24 = 36 min; CE-5 21:42 → 22:12 UTC = 30 min | [D], [S WP-CE5] |
| Liftoff → docking | 2 d 7 h 10 min | [D] |

### 2.4 Skip re-entry (半弹道跳跃式) numbers
| Item | Value | Tag |
|---|---|---|
| Separation | ~5,000 km altitude; ~20 min coast to entry (CE-5) | [S RMRB-0626], [CCL21] |
| Entry interface | **h = 120 km, v = 10.66 km/s** (CE-5 nominal); CE-6 "接近第二宇宙速度", "7–11 km/s" during entry | [S CCL21], [RMRB-0626] |
| Entry angle | −5.75° ± 0.2° design; CE-5 flew −5.748° | [S CCL21] |
| Corridor | −4.9° (skip-out limit) to −6.2° (too steep) | [S CCL21] |
| Peaks (1st dive) | heat-flux peak at 62.77 km; load/dynamic-pressure peak at 60.81 km; load ≤ 7 g design, < 5 g flown (CE-5) | [S CCL21] |
| Skip out | exit at **v = 7.04 km/s** (CE-5 nominal); CE-6 skipped out over the Indian Ocean | [S CCL21], [RMRB-0626] |
| Skip apex | ~125–135 km for a 1–2° exit flight-path angle | [D] two-body ellipse from 120 km, 7.04 km/s |
| Second entry | at ~7.04 km/s (same energy) | [S CCL21] |
| Chutes | attitude change at ~20 km; drogue at ~10 km (CE-5: 11.29 km); main ≈ 50 m²; ≤ 50 km/h at touchdown | [S RMRB-0626], [CCL21] |
| Range | 5,600–7,000 km design; CE-5 flew 6,515 km | [S CCL21] |
| Times | separation → landing ~50 min (CE-5 design); CE-6: 05:22 → 06:07 = 45 min; entry → landing 26 min | [S CCL21], [D] |
| Accuracy (CE-6) | landing-point forecast to "十几米"; chute-opening point 200+ m; landing "16公里" (as printed, see §8.10); CE-5 1.3 km | [S XH-0701], [CCL21] |
| Model curve | altitude vs time: 120 km at t = 0 → 61 km min at ~100 s → apex ~130 km at ~400 s → 2nd entry 120 km at ~650 s → 10 km at ~1,000 s → ground at ~1,560 s | [M] fitted to CCL21 Fig. 6 axes and the 26 min total |

---

## 3. Relay: Queqiao-2 (鹊桥二号)
| Item | Value | Tag |
|---|---|---|
| Why needed | The Moon keeps one face to Earth; at the CE-6 site **Earth stays ~40–42° below the horizon** for the whole stay, so every command and image (LOI burn on the far side, descent, sampling, ascent) goes through a relay | [D SKY], [S XH-0508] |
| Launch | 2024-03-20 00:31:28 UTC, Long March 8 Y3, Wenchang | [S WP-QQ2] |
| Mass / antenna | ~1,200 kg incl. 488 kg propellant; **4.2 m** umbrella dish | [S WP-QQ2], [GCAT] |
| Lunar capture | 24 Mar 2024 16:46 UTC | [S GCAT], [WP-QQ2] |
| Mission orbit | entered **2 Apr 2024**: "24小时周期的环月大椭圆使命轨道", a lunar elliptical **frozen** orbit, sun-synchronous ("太阳同步冻结轨道") | [S BJN-0412], [ZHOU24] |
| Orbit numbers | planned 200 × 16,000 km, i 62.4°; actual **254 × 16,941 km, i 119.25°, P 26.18 h**; GCAT (Sep 2024) 306 × 16,895 km, i 119.5° | [!] §8.5; [S WP-QQ2], [GCAT]; period check 26.19 h [D] |
| Farthest from surface | "约1.6万公里" | [S RMRB-0603] |
| Why this orbit | closer than Queqiao (Earth–Moon L2) → higher data rate; long visibility of the south/far side; frozen → almost no station-keeping fuel | [S BJN-0412], [RMRB-0603] |
| 12 h phase | a later 12 h orbit is planned for CE-7/CE-8 (date not confirmed) | [S ZHOU24 index], [WP-QQ2] |
| Tests | with CE-4 on 6 Apr; with CE-6 on the ground 8–9 Apr | [S BJN-0412] |

---

## 4. Landing site, light, local time
| Item | Value | Tag |
|---|---|---|
| Coordinates | **41.6385°S, 153.9852°W (206.0148°E), ±30 m** (LRO NAC) | [!] §8.3; [S LROC] |
| Elevation | **−5,256 m** (below mean lunar radius) | [S LROC] |
| Setting | southern mare of the **Apollo basin** (peak-ring basin, **492 km**, centre 36.1°S 208.3°E) inside **South Pole–Aitken** (~2,500 km) | [S LROC], [LI24] |
| Local geology | flat basalt plain between the peak ring and the southern rim, ~halfway between two wrinkle ridges; lava flowed east from south of **Chaffee S**; ejecta rays cross the site (mainly NW–SE); ≥ 13 % foreign material | [S LROC], [LI24] |
| Lander spot | on the rim of an eroded crater **~50 m wide, ~3 m deep** (C1, ~51 m) | [S LROC], [LI24], [LRPR25] |
| Surface look | relatively flat, sparse rocks, no large boulders; dark grey-black soil with more light grains than CE-5 | [S LRPR25], [LI24] |
| Blast zone | bright halo 10–30 m radius, traces to ~50 m | [S LROC] |
| Panorama | colour mosaic looking **north** before scooping: **Chaffee crater** on the horizon, a footpad and pushed-up soil in the foreground | [S SINA-0604] |
| Descent images | first frame: several >10 km craters lower and right, dark basalt upper middle; last frame after landing: flat ground under the lander, a few bright rocks | [S SINA-0604] |
| Regolith | fine, weathered layer ~**1.7 m** over coarse unweathered ejecta to ≥ 3 m (LRPR); bulk density 0.983 g/cm³, grain density 3.035 g/cm³; 95 % of grains 1.1–11 µm by number, mass mean 39 µm | [S LRPR25], [LI24] |
| **Sun at touchdown** | **elevation 36.7°, azimuth 45° (NE)** | [D SKY] |
| Sun at ascent (3 Jun 23:38) | elevation 46.1°, azimuth 14° | [D SKY] |
| Local solar time | landing ≈ **09:40** lunar "clock" (24 h = 1 synodic day); ascent ≈ 11:20 | [D SKY] |
| Lunar day at the site | sunrise 28 May 2024 ~12:20 UTC; local noon ~4 Jun 18:30 UTC (max elevation 47.0°); sunset 12 Jun ~00:40 UTC | [D SKY] |
| LRO view 7 Jun | Sun ~40° | [S LROC] |
| Shadows | at landing a shadow is 1.34 × the object's height, pointing SW (azimuth ~225°) | [D] 1/tan 36.7° |
| Earth | 40–42° below the horizon (never visible) | [D SKY] |
| Sky [M] | black sky, Sun disc only; no Earth; stars not visible in exposed frames | [M] |
SKY method: Skyfield + JPL DE440s for Sun/Earth vectors; IAU 2009 lunar rotation model (Archinal et al. 2011) for the site frame; check: max elevation 47.0° = 90° − (41.6° + subsolar latitude 1.3°).

---

## 5. Module dimensions for the model (one table) [E/M unless tagged]
| Part | Size (m) | Basis |
|---|---|---|
| Launch stack | Ø 4.414 × 7.155 | [S HU21] |
| Orbiter drum | Ø 3.8 × 2.0; engine bell Ø 0.35, 0.45 long | GCAT 2.0 × 4.0 [S]; bell [E] |
| Orbiter wings | 2 × 4.3 m long, 1.6 m wide; total span 9.5 | GCAT "10 ?" [E] |
| Adapter cone 连接支架 | Ø 2.0 base, 0.8 tall | [S GCAT] |
| Returner | Ø 1.25, height 1.15; heat shield sphere radius ~1.5 (Shenzhou-like ratio) | [D] volume 1/8 Shenzhou; radius [E] |
| Docking truss + 3 K-claws | Ø 2.0 ring frame, 0.8 tall; claws ~0.25 long at 120° | [S GCAT] size; claws [E] |
| Lander body | 8-sided, 3.0 across flats, 1.5 tall | [S LROC "about 3 m"], [E] |
| Lander legs | 4; footpad circle Ø 4.6; main strut ~1.9 long; footpads Ø 0.5 | [E] (must stow inside Ø 4.414) |
| Lander wings | 2, total span 6.0 | [M] |
| Panoramic camera | on a turntable on the lander deck, ~1.2 m above the deck | [S via search excerpt] turntable; height [E] |
| Drill | on the lander side; 2 m drill string (design), core ~Ø 3 cm | [S PEI21]; diameter [E] |
| Arm | 4 DOF, reach 3.7 m, scoop ~0.3 × 0.15 m | [S EOP], [E] |
| Ascender | octagon 1.5 across, 1.0 tall; 2 panels, span 3.0 | [S GCAT], [E] |
| Sample container | Ø ≤ 0.2 (must pass a 200–300 mm channel), ~0.3 tall | [D XH-0605] |
| Jinchan | 0.30 × 0.20 × 0.10, 4 wheels Ø 0.08 | [S GCAT] length; rest [E] |
| Flag | 0.6 × 0.4 on a short mast arm | [M] (size not found) |
| INRRI | dome Ø ~0.054 on a 51 mm bracket, lander top panel | [S INRRI25]; dome size [E from 8 × 1/2-inch CCRs] |

---

## 6. Numbers worth showing in the film (all [S] or [D])
| Beat | On-screen number |
|---|---|
| Launch | 3 May 2024 · Long March 5 · 8.35 t |
| Why a relay | Earth below the horizon at the site → Queqiao-2, 4.2 m dish, 24 h orbit, ~16,000 km high point |
| Landing | 1 Jun 22:23 UTC · 7,500 N · hover at 100 m · ~14 min powered descent · 41.6°S 154.0°W · −5,256 m |
| Sampling | drill 1.1 m · 8 scoops ≤ 3 cm · < 20 h of work · 49 h on the surface |
| Jinchan + flag | 5 kg rover photo · 11.3 g basalt flag |
| Ascent | 3 Jun 23:38 UTC · 3,000 N · ~6 min |
| Docking | 6 Jun 06:48 UTC · 3 claws · 21 s · container moved by 07:24 |
| Return | 25 Jun · split at 5,000 km · enters at 120 km, ~11 km/s · skips once · chute at 10 km · lands 06:07 UTC |
| Result | 1,935.3 g · first far-side samples · 53 days |

---

## 7. Animation clocks [M]
| Film time (85 s) | Sim event | Sim clock (UTC) |
|---|---|---|
| 0–8 s | stack on LM-5, fairing jettison, separation | 05-03 09:27 → 10:04 |
| 8–14 s | LOI on the far side, relay link line to Queqiao-2 | 05-08 02:12 |
| 14–18 s | four-module split: lander+ascender drop away | 05-30 |
| 18–32 s | powered descent, hover 100 m, lidar fan, touchdown | 06-01 22:09 → 22:23:16 |
| 32–46 s | drill to 1.1 m, 8 scoops, sealing, Jinchan drive-off + photo, flag | 06-02 → 06-03 |
| 46–54 s | ascender liftoff, 6 min burn compressed to 4 s | 06-03 23:38:10 |
| 54–64 s | rendezvous, 3 claws close (21 s real → 3 s), ratchet transfer (4 strokes) | 06-06 06:48 → 07:24 |
| 64–70 s | ascender + truss jettison, TEI burns | 06-07, 06-20/21 |
| 70–82 s | separation at 5,000 km, skip curve, plasma, drogue, main chute | 06-25 05:22 → 06:07 |
| 82–85 s | capsule on the grass at Siziwang, "1,935.3 g" | 06-25 06:07 |

---

## 8. Contradictions and choices
1. **Launch mass**: 8,350 kg [CNSA via WP-CE6] vs 8,300 kg [CNS-0626] vs 8,250 kg (sum of GCAT pieces) vs 8,200 kg (CE-5 spec) → **8,350 kg** (CNSA English release); "8.35 t".
2. **Ascender mass**: 509 kg (GCAT) vs ~700 kg (WP) vs 769 kg (HUIJI) vs 300–400 kg at docking (81CN) → **~770 kg at landing, ~700 kg at liftoff, ~350 kg at docking**; the 360 s × 0.97 kg/s burn [D] links the last two.
3. **Landing coordinates**: 41.6385°S 153.9852°W [LROC, WP/SpaceNews] vs 41.625°S 153.978°W [LI24, LRPR25] vs 41.64°S 153.99°W [ESA] → **41.6385°S 153.9852°W** (measured on LRO images, ±30 m). The two differ by ~400 m.
4. **Powered-descent start**: perilune 15 km (CE-5 design, HU21) vs "约18公里" (CE-6, RMRB-0603); 22:09 UTC [CNSA 06:09 BJT] vs 22:06 UTC [WP-CE6] → **22:09 UTC, ~18 km** for CE-6.
5. **Queqiao-2 orbit**: planned 200 × 16,000 km, i 62.4°, 24 h vs flown 254 × 16,941 km, i 119.25°, 26.18 h → **flown values**; "24 h" stays the name used by CNSA. "12 h" is a later phase for CE-7/8.
6. **Lander thrusters**: 16 × 150 N [HUIJI] vs 28 thrusters of 10 N + 150 N [EOP] → **28** (16 × 150 N + 12 × 10 N) [E], secondary sources both.
7. **Drill depth**: 2 m (design; also repeated as achieved by EarthSky/WP-EN) vs **1.1 m achieved** [Hu Hao, XH-0701] → **1.1 m**. "~1 m, stopped by hard rock" (a Sina blog) is unsourced.
8. **Flag day**: "6月3日 ... 展开" vs photo caption "6月4日 ... 展开" → **unfurled 3 Jun (BJT), photo released 4 Jun**.
9. **Sampling time**: "不到20个小时" effective (CNSA) vs a "~14 h" figure in the brief (no source found) → **< 20 h effective, 49 h 15 min on the surface**.
10. **Returner landing accuracy**: "落地精度16公里" as printed [XH-0701] vs CE-5 1.3 km and the 200+ m chute-point accuracy in the same sentence → likely a slip for 1.6 km; **do not show on screen**.
11. **DORN time**: 32 h (CNSA) vs 19 h of data (EGU) vs 48 h planned (CNES) → "**32 h on the surface**" (powered time), 19 h of usable data.
12. **TEI times**: 20 Jun ~15:38 + 21 Jun ~09:23 (GCAT "?") vs "about 20 June, ~15:00" (WP-EN) vs "21 June" (amateur trackers) → **two burns, 20 Jun ~15:38 and 21 Jun ~09:23 UTC**.
13. **Returner size**: GCAT's 2.0 × 4.0 m is a copied placeholder → **Ø 1.25 m** [D].
14. **Ascender impact**: GCAT "8 Jun?" at "180E 40S?" vs WP-ZH "~7 Jun, 39°S 180°E" (social media) → **~7–8 Jun, ~40°S 180°E**, label as approximate.
15. **Orbiter + returner at docking**: ~2,000 kg [81CN] vs 2.3 t [CNS-201208, search excerpt] → **~2.1 t** [M].

Open items (not found): module dimensions from a Chinese design paper (all sizes in §5 except the stack envelope are estimates); lander–ascender separation minute on 30 May; midcourse-correction times; LOI burn length for CE-6; hover duration; flag size; arm length for CE-6 (3.7 m comes from a search excerpt); exact skip-apex altitude and second-entry time for CE-6; Jinchan dimensions beyond GCAT's rough 0.3 m.

---

## 9. Sources (key)
- [GCAT] J. McDowell, GCAT catalogues `deepcat.tsv`, `lprcat.tsv`, `auxcat.tsv` (planet4589.org/space/gcat/tsv/cat/), updated 11 Dec 2026: CE-6 pieces D01158–D01166, Queqiao-2 D01152.
- [HU21] 胡浩 等, 无人月球采样返回工程总体设计——嫦娥五号任务, 中国科学: 技术科学 51(11):1275–1286, 2021, doi:10.1360/SST-2021-0155.
- [PEI21] 裴照宇 等, "嫦娥五号"任务总体方案权衡设计, 深空探测学报 8(3):215–226, 2021.
- [CCL21] 陈春亮, 张正峰, 盛瑞卿, 杨孟飞, 深空探测跳跃式再入返回任务设计, 深空探测学报 8(3):269–275, 2021 (Fig. 6 nominal trajectory).
- [JIN21] 金晟毅 等, 月面采样封装操控系统方案设计与实现, 中国科学: 技术科学 51:912–920, 2021, doi:10.1360/SST-2021-0094.
- [ZHOU24] 周文艳 等, 鹊桥二号轨道与嫦娥六号任务匹配性设计和飞行实践, 中国空间科学技术 44(6):16–22, 2024 (abstract).
- [ZHANG24] 嫦娥六号月球背面软着陆中的障碍规避技术, 空间控制技术与应用 2024(6) (abstract via search.napstic.cn).
- [LI24] Li C. et al., "Nature of the lunar far-side samples returned by the Chang'E-6 mission", National Science Review 11(11) nwae328, 2024 (PMC11495410).
- [LRPR25] "Subsoil structure at the Chang'E-6 landing site revealed by in-situ Lunar Regolith Penetrating Radar", Communications Earth & Environment 2025, doi:10.1038/s43247-025-02631-4.
- [INRRI25] Wang et al., "The first laser retroreflector on the lunar far side onboard China's Chang'e-6 lander", Space: Science & Technology 2025, doi:10.34133/space.0301 (via the EurekAlert release 1138501).
- [EPSC22] NILS instrument abstract, EPSC2022-992; [ESA-NILS] ESA, "First detection of negative ions on the Moon", 5 Jun 2024.
- [EGU25-DORN] EGU25-14816 abstract; [CNES] cnes.fr/projets/dorn (both read via search excerpts).
- [LROC] LROC "First Look: Chang'e 6" (lroc.im-ldi.com/images/1374), NAC M1472410644L, 7 Jun 2024; NASA Goddard re-release.
- [XH-0508] Xinhua/CNSA, LOI 8 May 2024; [STD-0509] 科技日报 2024-05-09 (orbiter 3,000 N; via search excerpt); [CGTN-201128] CE-5 LOI 17 min.
- [XH-0603] Xinhua, 嫦娥六号月背软着陆背后的硬技术, 3 Jun 2024 (news.cn/science/20240603/...).
- [RMRB-0603] 人民日报 2024-06-03 p.11, 嫦娥落月背 蟾宫再寻珍.
- [XH-0604] Xinhua via gov.cn content_6955506, 4 Jun 2024; [CNS-0604] 中新网, 嫦娥六号的"月背49小时".
- [RMRB-0605] 人民日报 2024-06-05 p.12; [RMRB-0605b] 人民日报 2024-06-05 p.2-12, 月面国旗重量仅11.3克.
- [XH-0605] 新华网 mil 2024-06-05 c_1212368859 (21 s docking, 200–300 mm channel).
- [CNS-0606] 中新网 2024-06-06 docking; [CD-0607] 中国日报/新华 2024-06-07 (太空接力).
- [RMRB-0626] 人民日报 2024-06-26 p.8 via 中新网 10240539 (separation, 120 km entry, skip, chutes); [XH-0626] 新华网 2024-06-26 (recovery at Siziwang).
- [RMRB-0628] 人民日报 2024-06-28 (SCIO press conference: three breakthroughs, payload hours); [XH-0628] Xinhua 1,935.3 g.
- [XH-0701] Xinhua/中国网 2024-07-01, Hu Hao interview (1.1 m drill, +30 %, accuracies, payload data volumes).
- [CNS-0626] 中新网 via 光明网 2024-06-26 (8,300 kg, power-system mass cuts).
- [CCTV-0921] 央视网 2024-09-21 (Li Chunlai: ~1,610 g scooped, core < 20 %).
- [SINA-0604] 央视新闻 via 新浪 2024-06-04 (descent and panorama captions, "中").
- [BJN-0412] 新京报 2024-04-12 (Queqiao-2 mission orbit, tests).
- [HQ20] 环球网 2020-12-06 (microwave radar); [HQ20b] 环球网 2020-11-24 (Peng Jing: stack order, 7.2 m); [HQ24] 环球网 2024-06-06 (waiting ~14 days, separation 5,000 km).
- [IFENG20] 凤凰网 2020-12-06 (SAST docking/transfer mechanism: 21 s, ratchets, 661/518 tests); [TP20] 澎湃 2020-12-06 (orbiter, separation planes); [81CN] 中国军网 2020-11-24; [XM20] 新民周刊 2020-12-28; [CNS-201208] 中新网 2020-12-08 and [RMRB-201204] 人民日报 2020-12-04 (via search excerpts).
- [EM20] 东方财富 2020-12-17 (orbiter "1吨多 / 3吨推进剂 / 3.7吨"; page did not load, read via search excerpt).
- [IFENG14] 凤凰网 2014-10-24 (test capsule = 1/8 Shenzhou volume; via search excerpt).
- [HUIJI] 灰机wiki 卫星百科, 嫦娥五号 (403; read via search excerpt; secondary).
- [EOP] eoPortal, "Chang'e-5" mission page.
- [JDSE-0007] 刘志强 等, "嫦娥五号"轨道器供配电系统高比能设计, 深空探测学报 2021 (abstract via search excerpt).
- [WP-CE6] en.wikipedia "Chang'e 6"; [WP-ZH-CE6] zh.wikipedia "嫦娥六号"; [WP-CE5] "Chang'e 5"; [WP-QQ2] "Queqiao-2"; [WP-ICUBE] "ICUBE-Q"; all read 13 Dec 2026.
- [SKY] my computation: Skyfield 1.55 + DE440s, IAU 2009 lunar rotation (Archinal et al., Celest. Mech. Dyn. Astr. 109, 2011).
