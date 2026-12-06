# JAMES WEBB SPACE TELESCOPE (JWST) — FACTS (teardown page + ~75 s film)

Research date 01/12/2026. Every number has a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate, or found only in a search-result snippet / secondary source and not read in a primary source (reason given), **[!]** sources conflict (all values listed, with the one to use). **MODEL** = no source gives it; the value is a modelling choice and must not appear on screen as a fact.
Abbreviations: OTE = Optical Telescope Element (mirrors + backplane); ISIM = Integrated Science Instrument Module; SCE = Spacecraft Element (bus + sunshield); UPS = Unitized Pallet Structure (fore/aft sunshield pallets); DTA = Deployable Tower Assembly; GAA = Gimbaled Antenna Assembly (HGA); PMSA = Primary Mirror Segment Assembly; SMSS = Secondary Mirror Support Structure; MCC = mid-course correction; WFE = wavefront error; L = launch time; EST = UTC − 5.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [PS] | K. A. Parrish & C. Starr (NASA GSFC), "Launching and Deploying the James Webb Space Telescope", IAC-22-B6.3.1, 2022, NTRS 20220013198 (PDF read in full): https://ntrs.nasa.gov/api/citations/20220013198/downloads/Parrish_Starr_B6-3-1_R2.pdf . Launch 12:20 UTC, Ariane 5 event times, MCC-1a 00:50 UTC 64 min 20 m/s, deployment day by day, 178 release devices, momentum flap, commissioning end 10 Jul 2022. **Primary source for the timeline.** |
| [FACT] | NASA Science, "Webb Fact Sheet" (read): https://science.nasa.gov/mission/webb/fact-sheet/ |
| [MIR] | NASA Science, "Webb's Mirrors" (read): https://science.nasa.gov/mission/webb/webbs-mirrors/ |
| [SUN] | NASA Science, "Webb's Sunshield" (read): https://science.nasa.gov/mission/webb/webbs-sunshield/ |
| [JD-T] | STScI JWST User Documentation (JDox), "JWST Telescope" (read): https://jwst-docs.stsci.edu/jwst-observatory-hardware/jwst-telescope |
| [JD-B] | STScI JDox, "JWST Spacecraft Bus" (read): https://jwst-docs.stsci.edu/jwst-observatory-hardware/jwst-spacecraft-bus |
| [BL-L2] | NASA Webb blog, 24 Jan 2022, "Orbital Insertion Burn a Success, Webb Arrives at L2" (read): https://science.nasa.gov/blogs/webb/2022/01/24/orbital-insertion-burn-a-success-webb-arrives-at-l2/ |
| [BL-MM] | NASA Webb blog, 8 Jun 2022, "Webb: Engineered to Endure Micrometeoroid Impacts" (read): https://science.nasa.gov/blogs/webb/2022/06/08/webb-engineered-to-endure-micrometeoroid-impacts/ |
| Search-only | Tensioning finished 4 Jan 2022 11:59 a.m. EST; starboard wing latched 8 Jan 1:17 p.m. EST; mid-booms extend the shield to 14 m width; Oct 2022 APAC slides "22–24 May", "+9 nm rms"; micrometeoroid avoidance zone from Cycle 2 — NASA/ESA pages seen only as search snippets → **[E]**. Alignment milestone dates (first photons, 18-spot mosaic, fine phasing, alignment complete) are from memory of NASA blog posts, not read this session → **[E]**. |

## 0. Geometry frame and build sheet

### 0a. Axes

- JWST uses observatory axes **V1, V2, V3**: **+V1 = telescope boresight** (out of the primary), **+V3 toward the secondary-mirror side / "up" in deployed drawings**, and the **Sun always on the −V3 side**, below the sunshield (the sunshield's plane contains V1 and V2) [E, JDox convention, not read in full this session].
- **three.js mapping (MODEL)**: **+Y = +V3** (from bus/sunshield up to the telescope), **+Z = +V1** (boresight, slightly tilted relative to the shield in reality), **+X = +V2**. Origin at the **centre of the sunshield's top layer (layer 5)**. Sun at −Y. The **bus hangs below the shield** (−Y, warm side) with the solar array, HGA and momentum flap; the **OTE + ISIM sit above** on the DTA.

### 0b. Optical Telescope Element

| Part | Value | Tag / source |
| --- | --- | --- |
| Primary | **6.5 m** across, **18 hexagonal segments** acting as one mirror | [S] [FACT], [JD-T], [MIR] |
| Segment | **1.32 m flat-to-flat**; mirror **20.1 kg** (beryllium); full PMSA (with actuators) **39.48 kg** | [S] [MIR], [FACT]; [JD-T] "~1.4 m in diameter" (≈ point-to-point) |
| Segment point-to-point | 1.32 × 2/√3 = **1.524 m** [D] |
| Segment area | (√3/2) × 1.32² = **1.509 m²**; × 18 = **27.2 m²** geometric [D] |
| Collecting area | **25.4 m²** unobscured [JD-T]; "**25 m²**" clear aperture [FACT] → gaps + strut/secondary obscuration ≈ 1.8 m² [D] | [S] |
| Layout | 3 rings of 6 around an empty centre hole (= 18); centre opening for the light path to the aft optics [E, photos]. Centre segment missing → hole ≈ one segment [E]. Segments named **A1–A6 (inner), B1–B6, C1–C6 (outer)** — **C3** is the micrometeoroid one [S name] [BL-MM] |
| Wings | the two outer columns of **3 segments each** fold back for launch (port and starboard **wings**) [S] [PS] (wings), count [E photos] |
| Material / coating | **beryllium**, **gold 100 nm (1000 Å)** thick | [S] [MIR], [JD-T] |
| Gold mass check | 25.4 m² × 100e-9 m × 19,300 kg/m³ = **0.049 kg ≈ 49 g** [D] (the popular "48.25 g" is [E]) |
| Primary mass | **705 kg** | [S] [FACT] |
| Actuators | **7 per segment**: 6 for the 6 rigid-body degrees of freedom (hexapod) + **1 radius-of-curvature** actuator | [S] [JD-T] |
| Backplane | "**more than 2,400 kg**" | [S] [FACT] |
| Secondary | **0.74 m**, circular, convex, gold-coated Be, held by the **SMSS — 3 struts (tripod)** in front of the primary | [S] 0.74 m [JD-T], [MIR]; 3 struts [E] (photos; JDox only says "support struts") |
| Secondary distance | **not read → [E] ≈ 7.2 m** from the primary (MODEL) | [E] |
| System | **f/20**, effective focal length **131.4 m** [S] [JD-T], [FACT]; check 6.5 × 20 = 130 m ✓ [D] |
| Aft optics | tertiary + **fine steering mirror** inside the Aft Optics Subsystem behind the primary centre [E] |
| Operating temperature | mirrors "around **−220 °C**" [MIR]; telescope "**under 50 K**" [FACT], [SUN]; stable over **30–80 K** [JD-T] | [S] |
| Wavelength | **0.6 – 28.5 µm** | [S] [FACT] |
| Resolution | **≈ 0.1″** | [S] [FACT] |

### 0c. ISIM (instruments behind the primary)

| Instrument | Range / role | Tag |
| --- | --- | --- |
| **NIRCam** (Near-Infrared Camera; also the wavefront sensor for mirror alignment) | ≈ 0.6–5 µm | [S] name [PS]; range [E] |
| **NIRSpec** (Near-Infrared Spectrograph; **micro-shutters 100 × 200 µm**) | ≈ 0.6–5.3 µm | [S] name [PS], shutter size [FACT]; range [E] |
| **MIRI** (Mid-Infrared Instrument), cooled by a **mechanical cryocooler** | ≈ 5–28.5 µm; **< 7 K** [FACT]; "**6 K**" [PS] [!] → say "khoảng 7 K" | [S] |
| **FGS/NIRISS** (Fine Guidance Sensor + Near-Infrared Imager and Slitless Spectrograph; CSA) | ≈ 0.6–5 µm | [S] name [PS]; range [E] |
| NIR instrument temperature | ≈ **39 K** | [S] [SUN] |
| Cryocooler | compressor in the **bus** (warm side); the cryocooler assembly was **freed by release devices on 30 Dec 2021**; cold head lines run up the tower to MIRI | [S] [PS] (release); layout [E] |
| ISIM radiator (ADIR) | deployable radiator on the back of the OTE — deployed ~6 Jan 2022 | [E] |

### 0d. Sunshield

| Item | Value | Tag / source |
| --- | --- | --- |
| Size | **21.197 m × 14.162 m** (69.5 × 46.5 ft) | [S] [SUN], [FACT] |
| Layers | **5**, **Kapton**; **layer 1 0.05 mm**, layers 2–5 **0.025 mm** | [S] [SUN] |
| Coatings | all layers **aluminium ~100 nm**; **doped silicon ~50 nm** on the Sun-facing sides of **layers 1 and 2** (purple/pink tint) | [S] [SUN] |
| Shape | kite-like hexagon; layers spaced wider toward the edges so heat escapes sideways | [E] |
| Height | "**5 layer, 4.8 m height**" (deployed observatory stack) | [S] [FACT] |
| Structures | **2 UPS pallets** (forward + aft), **2 telescoping mid-booms** (port + starboard) that set the 14 m width, **DTA** between bus and OTE | [S] [PS] |
| Release devices | **178** on the observatory, **107** of them hold the sunshield membranes | [S] [PS] |
| Tensioning | "over **90 individual cables**" wound in | [S] [PS] |
| **Temperatures** | layer 1 max **383 K (≈ 110 °C)**; hot side "≈ **85 °C**"; layer 5 max **221 K**, min **36 K**; cold side "≈ **−233 °C**"; drop across the layers ≈ **299 °C** | [S] [SUN], [FACT] |
| **[!]** Hot-side value | 85 °C (hot side, general) vs 383 K = 110 °C (layer 1 max). **On screen: "khoảng 85 °C" vs "−233 °C"** (NASA's headline pair) |

### 0e. Spacecraft bus (below the shield, warm side)

| Item | Value | Tag / source |
| --- | --- | --- |
| Subsystems | power, attitude control, propulsion, C&DH, solid-state recorder, communications | [S] [JD-B] |
| Solar array | one deployable array, deployed ~30 min after launch; "capacity of up to **3 kW**" [JD-B] [!] (often quoted 2 kW [E]) | [S] |
| Recorder | **≈ 65 GB** (updated from 58.8 GB) | [S] [JD-B] |
| Downlink | ≥ **229 Gbit science + 8 Gbit engineering per 4-h DSN contact**; average **10 h** DSN contact per day | [S] [JD-B] |
| HGA (GAA) | gimballed dish on a boom under the bus, Ka-band science downlink; **[E] 0.6 m dish, 28 Mbit/s** | [S] existence [PS]; size/rate [E] |
| Propellant | "enough for **more than 20 years**" of science | [S] [JD-B]; "over two decades" [PS] |
| **Momentum flap** | the **aft flap on the aft UPS**, released **30 Dec 2021**; balances solar-pressure torque so the wheels pick up less momentum | [S] [PS] |
| Mass (whole) | "**≈ 6,200 kg**, including observatory, consumables and launch adaptor" | [S] [FACT], [PS] |
| Stowed fit | everything folded into the Ariane 5 fairing (**~5 m** diameter) | [S] [PS] |

## 1. Launch and deployment, day by day (UTC)

| Date | Time (UTC) | Event | Source |
| --- | --- | --- | --- |
| 25 Dec 2021 | **12:20** | **Ariane 5 ECA** lift-off, Kourou (07:20 EST) | [S] [PS], [FACT] |
| 25 Dec | 12:23:27 | fairing jettison (L + 3.456 min) | [S] [PS]; time [D] |
| 25 Dec | 12:28:46 / 12:28:56 | main-stage cut-off L + 8.759 / upper-stage ignition L + 8.927 min | [S]/[D] |
| 25 Dec | 12:44:55 | upper-stage shutdown (L + 24.916 min) | [S]/[D] |
| 25 Dec | **12:47:11** | **JWST separation** (L + 27.187 min), very low tip-off rates | [S] [PS]; [D] |
| 25 Dec | ≈ 12:50 | **solar array deploys** (~30 min after launch); safe on orbit ~45 min after launch | [S] [PS] (approximate) |
| 26 Dec | **00:50** | **MCC-1a**: main thruster **64 min**, **+20 m/s** (Ariane aimed low on purpose: Webb can never brake without pointing the optics at the Sun) | [S] [PS] |
| 26–27 Dec | — | **GAA/HGA deployed**; MCC-1b (small) ~a day after MCC-1a | [S] [PS] ("the prior days"); exact day [E] |
| 28 Dec | — | **forward and aft UPS pallets lowered**; 25 of 107 sunshield pins released | [S] [PS] |
| 29 Dec | — | 9 devices released; **DTA extends**, raising OTE/ISIM away from the warm bus (multi-hour) | [S] [PS]; extension ≈ 1.2 m [E] |
| 30 Dec | — | **momentum flap** + **cryocooler** freed; ~63 membrane release devices fired; protective covers roll up | [S] [PS] |
| 31 Dec | **15:01** | command to release the last row of membrane holds; **no cover-roll-up confirmation** → anomaly declared; by afternoon judged a sensor issue (cold springs rolled the cover out of the switches' reach) | [S] [PS] |
| 31 Dec → 1 Jan 2022 | — | **port and starboard mid-booms** extend; the sunshield "wings" spread to full width | [S] [PS]; per-boom dates [E] |
| 3–4 Jan | — | **tensioning of all 5 layers** (after a re-orientation to cool hot tensioning motors); layer 5 done **4 Jan ≈ 16:59 UTC** (11:59 EST) | [S] [PS]; time [E] |
| 5 Jan | — | **secondary mirror** tripod deployed and latched | [S] [PS]; date [E] |
| 6 Jan | — | ISIM radiator (ADIR) deployed | [E] |
| 7 Jan | — | **port primary-mirror wing** deployed | [E] (blog snippet) |
| **8 Jan** | ≈ **18:17** (1:17 p.m. EST) | **starboard wing latched → fully deployed** (~50 major deployments in ~14 days) | [S] [PS] (8 Jan); time [E] |
| 12 Jan → | — | 18 segments + secondary driven out of launch locks (hundreds of actuator moves) | [S] [PS] (in the last half of the first 30 days) |
| **24 Jan 2022** | **≈ 19:00** (2 p.m. EST) | **MCC-2 / L2 insertion**: **297 s**, **1.6 m/s** → halo orbit around Sun–Earth **L2**, **≈ 1.5 million km** from Earth | [S] [BL-L2], [PS], [FACT]; UTC [D] |

Check: L+29 days ≈ 24 Jan ✓ ("MCC2, conducted 29 days after launch" [PS] [S]).

## 2. Commissioning and mirror alignment

| Date | Milestone | Tag |
| --- | --- | --- |
| Feb 2022 | first starlight through NIRCam (target HD 84406), 18 scattered images → "segment image identification" mosaic | [E] |
| Feb–Mar 2022 | segment alignment → image stacking → coarse phasing → **fine phasing** (NIRCam as wavefront sensor; 7 actuators per segment [S]) | [E] dates |
| mid-Mar 2022 | first engineering image after alignment — star with the six-spike pattern, galaxies in the background; "optically perfect" | [S] [PS] |
| late Apr 2022 | telescope alignment declared complete over all instruments' fields | [E] |
| **22–25 May 2022** | **micrometeoroid hit on segment C3**, "larger than was modeled"; 4 smaller measurable hits before; C3 repositioned to cancel part of the distortion; performance still above requirements | [S] [BL-MM] ("between May 23 and 25"); [!] Oct-2022 APAC slides "May 22–24" [E]; WFE +9 nm rms after correction [E] |
| **10 Jul 2022** | commissioning complete (17 science modes; sensitivity better than predicted) | [S] [PS] |
| **12 Jul 2022** | **first full-colour images released** (11 Jul: first deep field shown at the White House [E]) | [S] [PS] |
| from Cycle 2 (mid-2023) | "micrometeoroid avoidance zone": less time pointing into the orbital ram direction | [E] snippet |

## 3. Physics numbers a film can animate

- **Size vs Hubble**: area 25.4 m² vs Hubble's ~4.5 m² [D: π × 1.2² = 4.52, minus obscuration ≈ 4 m² [E]] → **≈ 6×** the collecting area [D].
- **Focal length**: 131.4 m folded into a ~8 m structure (f/20) [S]/[E].
- **Sunshield factor**: 85 °C → −233 °C across five sheets thinner than a hair (25–50 µm) [S] [SUN]; the outermost layer is 0.05 mm [S].
- **Sunlight on the shield**: at 1 AU ≈ 1,361 W/m² [E standard] × 21.2 × 14.2 m ≈ 300 m² [D] → **≈ 400 kW** of sunlight on the hot side [D: 1,361 × 300 = 408,000 W] vs. tens of milliwatts reaching the cold side [E] (show only the 400 kW as [D]).
- **Orbit**: L2 ≈ 1.5 million km [S] ≈ **4× the Moon's distance** [D: 1.5e6 / 384,400 = 3.9]; halo period ≈ 6 months [E].
- **Trajectory logic**: launch aimed slightly short → MCC-1a +20 m/s [S] → MCC-2 +1.6 m/s [S]; Webb can only push "outward" because the hot side must always face the Sun [S] [PS].
- **Gold**: 100 nm thick [S], ≈ 49 g in total [D] — about the mass of a golf ball (45.9 g [E]); use "**cỡ một quả bóng golf**" only with the [D] note.
- **Mirror precision**: segments phased to tens of nanometres [E].
- **Deployment risk**: 178 release devices, 344 single-point failures quoted publicly [E]; [PS] gives 178 / 107 [S].

## 4. Vietnamese one-liners (on-screen captions)

1. **"25/12/2021, 12:20 UTC: tên lửa Ariane 5 phóng Webb từ Guiana thuộc Pháp."** ([PS], [FACT] [S])
2. **"Gương chính 6,5 m gồm 18 mảnh lục giác bằng beryllium, mỗi mảnh rộng 1,32 m."** ([MIR], [FACT] [S])
3. **"Lớp vàng phủ gương chỉ dày 100 nanomet."** ([MIR] [S])
4. **"Tấm chắn nắng 5 lớp, rộng 21 × 14 m — cỡ một sân quần vợt."** ([SUN] [S]; tennis court [S] [PS])
5. **"Phía Mặt Trời khoảng 85 °C; phía bên kia −233 °C."** ([SUN] [S])
6. **"178 cơ cấu nhả khóa phải hoạt động — chỉ một cái kẹt có thể làm hỏng cả sứ mệnh."** ([PS] [S])
7. **"Ngày 8/1/2022, cánh gương cuối cùng khóa vào vị trí: Webb mở xong."** ([PS] [S])
8. **"24/1/2022: đốt động cơ 297 giây, Webb vào quỹ đạo quanh điểm L2, cách Trái Đất 1,5 triệu km."** ([BL-L2], [FACT] [S])
9. **"Mỗi mảnh gương có 7 động cơ nhỏ để chỉnh vị trí và độ cong, cho 18 mảnh hoạt động như một."** ([JD-T] [S])
10. **"Máy MIRI được làm lạnh xuống chưa đến 7 kelvin."** ([FACT] [S])
11. **"Tháng 5/2022, một hạt thiên thạch nhỏ va vào mảnh gương C3 — mạnh hơn dự tính, nhưng Webb vẫn vượt yêu cầu."** ([BL-MM] [S])
12. **"12/7/2022: những bức ảnh đầu tiên được công bố."** ([PS] [S])

## 5. Uncertainties / do not claim

- **Secondary-mirror distance (~7.2 m), strut count (3, from photos), HGA size/data rate, DTA stroke, sunshield layer spacing and exact outline**: [E]/MODEL.
- **Solar array power**: JDox says "up to 3 kW"; 2 kW is often quoted. Don't caption.
- **MIRI temperature**: < 7 K (NASA fact sheet) vs 6 K (Parrish & Starr). Say "chưa đến 7 K".
- **Micrometeoroid date**: 23–25 May (NASA blog, read) vs 22–24 May (APAC slides, snippet). Say "cuối tháng 5/2022".
- **Hot-side temperature**: 85 °C (hot side) vs 383 K (layer 1 max). Use the NASA pair 85 °C / −233 °C.
- **Exact deployment days** for the HGA, port mid-boom, secondary mirror, ADIR and port wing are partly from snippets/memory [E]; the 28/29/30/31 Dec and 8 Jan entries are from [PS] [S].
- **Alignment milestone dates** (Feb–Apr 2022) are [E].
- **Mass** "≈ 6,200 kg" includes the launch adaptor — don't call it "dry mass".
- Webb is **not** at L2 "standing still": it is in a halo orbit around L2.
- No map of Vietnam needed. If an Earth view during launch/departure shows Southeast Asia, it must show and label **Hoàng Sa** and **Trường Sa**.

## 6. What the page computes and what it models (06/12/2026)

- **Distance and speed** during the cruise: JPL Horizons, target −170, geocentric vectors every 3 h from 2021-12-25 13:02 TDB (`traj.js`) **[S]**. Before the first row (L + 42 min): a straight line from the surface (MODEL). Checks: the Moon's distance passed ≈ day 2.6; 1.0 million km ≈ day 13; 1.39 million km at MCC-2 **[S]**.
- **The Earth seen from Webb** [D]: the Sun–Earth–Webb angle from the same vectors and a low-precision Sun (87° at L + 42 min — the Earth half lit — then 154–157° from day 2: a thin crescent of the night side); the point under Webb from the vectors rotated to the equator and GMST (lat −4.2°, lon 73.3° E at 13:02 UTC); the subsolar point (23.4° S, 15.5° W at 13:02 UTC). The Sun's direction relative to the craft: MODEL (below the shield, a little aft). **Vietnam check**: on the visible and sunlit face only from day 21.9 on, when the Earth is 0.58° across (a dot) → no map, no label needed; on the night side before that (no city lights drawn).
- **Mirror geometry**: 18 flat-topped hexagons in 5 columns (4 + 4 + 4 + 3 + 3; the 3s are the wings) [E photos]; gap 7 mm MODEL; radius of curvature 15.88 m (f/1.2) [E]; secondary 7.16 m out [E]; tripod hinge points, the knee, the stowed angles (wings 92°, tripod −62°): MODEL.
- **Sunshield**: outline corners (tips 4.6 m wide) MODEL; layer spacing 0.09 m at the centre widening by 0.24 m to the edges MODEL; the slack before tensioning: MODEL. Temperatures: layer 1 ≈ 85 °C and layer 5 ≈ −233 °C [S]; layers 2–4 (15, −55, −135 °C): MODEL, marked with * on screen. 85 − (−233) = 318 °C [D].
- **Bus, array, HGA, pallets, booms, tower**: sizes and places MODEL; the order and the dates [S] (Parrish & Starr); times of day MODEL except those in §1.
- **Light on the cold side**: in space the cold side is lit by an illustrative soft light and environment (said on screen: "PHÍA LẠNH THỰC TẾ GẦN NHƯ TỐI ĐEN · ĐƯỢC CHIẾU SÁNG ĐỂ DỄ NHÌN"). The gold: linear F0 (1.0, 0.77, 0.34), roughness 0.055, no relief.
- **Alignment**: stage names [S]; months [E]; segment tilts, the 18-spot pattern, the star image and the "light in the core" curve: MINH HỌA. The actuators' ~10 nm steps: [E] (NASA blog, from memory).
