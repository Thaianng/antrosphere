# HUBBLE SPACE TELESCOPE (HST) — FACTS (teardown page + ~75 s film)

Research date 01/12/2026. Every number has a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate, or found only in a search-result snippet / secondary source and not read in a primary source (reason given), **[!]** sources conflict (all values listed, with the one to use). **MODEL** = no source gives it; the value is a modelling choice and must not appear on screen as a fact.
Abbreviations: OTA = Optical Telescope Assembly; SSM = Support Systems Module; SI = science instrument; FGS = Fine Guidance Sensor; HGA/LGA = high/low-gain antenna; RWA = reaction wheel assembly; RSU = rate sensor unit (2 gyros each); SA = solar array; SM = servicing mission; RNC = reflective null corrector; EE = encircled energy; V1/V2/V3 = HST body axes.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [SM4] | NASA/Lockheed Martin, *Hubble Space Telescope Servicing Mission 4 Media Reference Guide* (2009, 132 pp., PDF read via text extraction): https://www.nasa.gov/pdf/327688main_09_SM4_Media_Guide_rev1.pdf . Fact table, SSM structure (aperture door, light shield, forward shell, equipment section bays), OTA, SA2 vs SA3 table, gyros/RSUs, mirror flaw "about 2 microns". **Primary source for geometry.** |
| [ALLEN] | *The Hubble Space Telescope Optical Systems Failure Report* (L. Allen, chair), NASA TM-103443, Nov 1990 (PDF read via text extraction): https://ntrs.nasa.gov/api/citations/19910003124/downloads/19910003124.pdf . Design vs as-built OTA prescription (Tables E-1/E-2), 1.3 mm RNC error, 0.4-wave rms, 70 % EE in 0.7″ vs 0.1″. |
| [NASA-D] | NASA Science, "Hubble Design" (read): https://science.nasa.gov/mission/hubble/observatory/design/ |
| [NASA-O] | NASA Science, "Hubble Optics" (read): https://science.nasa.gov/mission/hubble/observatory/design/optics/ |
| [NASA-SM] | NASA Science, "Missions to Hubble" (read): https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/ |
| [NASA-1G] | NASA Science, "Hubble One-Gyro Mode" (read; page dated 27 May 2026): https://science.nasa.gov/mission/hubble/observatory/design/hubble-one-gyro-mode/ ; and "NASA's Hubble Restarts Science in New Pointing Mode" (14 Jun 2024; search-result summary): https://science.nasa.gov/missions/hubble/nasas-hubble-restarts-science-in-new-pointing-mode/ |
| [NASA-RFI] | NASA release via ScienceDaily 4 Nov 2026, "NASA … Hubble … Request for Information" (read): https://sciencedaily.com/releases/2026/11/261104012254.htm |
| [STS31] | NASA "STS-31" mission page (search-result summary: launch 24 Apr 1990 8:33:51 a.m. EDT; 380-statute-mile orbit): https://www.nasa.gov/mission/sts-31/ |
| [TLE] | CelesTrak GP element set for NORAD 20580 "HST", epoch **26334.4957 = 30 Nov 2026 11:54 UTC** (fetched this session): https://celestrak.org/NORAD/elements/gp.php?CATNR=20580&FORMAT=TLE |
| [REG] | The Register, 25 Feb 2026, "Hubble orbit decay" (secondary; quotes J. McDowell; read): https://www.theregister.com/2026/02/25/hubble_orbit_decay/ |
| Search-only | "10 % probability of reentry by Sept 2032, 50 % by Dec 2033 (July 2026 lifetime analysis)" — NASA notice quoted in a search snippet, not read → **[E]**. Deploy release time 19:38 UTC → **[E]**. |

## 0. Geometry frame and build sheet

### 0a. Axes

- HST body axes are **V1, V2, V3** [SM4] Fig. 5-2 [S]: **+V1 = optical axis toward the sky** (aperture door end); the aperture door's 50° field of view is "centred on the +V1 axis" [S]. Scuff plates are on the **+V2 and −V2** sides of the light shield [S]; the two HGAs are on ±V3 (the RMS grapple fixtures sit "next to the −V3 HGA drive") [S]; solar-array wings on ±V2 [E from photos].
- **three.js mapping (MODEL)**: **+Z = +V1** (door end, telescope looks along +Z), **+X = +V2**, **+Y = +V3**. Origin at the **primary-mirror vertex** (put the aft bulkhead at z ≈ −3.0 m and the open door hinge at z ≈ +10.2 m so the total is 13.2 m [D]).

### 0b. Stack from aft (−V1) to forward (+V1)

| Part | Value | Tag / source |
| --- | --- | --- |
| Overall length | **13.2 m (43.5 ft)** | [S] [NASA-D]; [!] [SM4] fact table prints "43.5 ft (15.9 m)" — typo: 43.5 × 0.3048 = **13.26 m** [D] |
| Max diameter | **4.2 m (14 ft)** at the Equipment Section and aft shroud | [S] [NASA-D], [SM4] |
| Light shield + forward shell diameter | **3.1 m (10 ft)** | [S] [SM4] |
| **Aft shroud + aft bulkhead** | houses the **4 axial SI bays** (WFC3 is the radial bay) and the 3 FGSs; MODEL length ≈ 3.5 m | [S] contents [SM4] Fig. 5-1; MODEL length |
| **Equipment Section** | **ring of storage bays** around the SSM between forward shell and aft shroud; ~**90 %** of the spacecraft electronics; **10 equipment bays + 2 trunnion bays**; bay cross-section trapezoid, outer (door) **1 m**, inner **0.78 m**, **1.2 m wide, 1.5 m deep** | [S] [SM4] |
| Bay contents | Bay 1 data management; 2–4 electrical power (batteries in 2, 3); 5 communications; **6 and 9 reaction wheels**; 7 mechanism control; 8 pointing control/safemode; 10 SI C&DH | [S] [SM4] |
| **Forward shell** | aluminium, **4 m long × 3 m diameter**; holds the OTA main baffle and secondary mirror; **4 magnetic torquers** 90° apart; 2 RMS grapple fixtures; trunnion; HGAs latch flat against it for launch | [S] [SM4] |
| **Light shield** | **4 m long, 3 m internal diameter**, stiffened corrugated **magnesium** barrel with thermal blanket; **10 internal baffle rings** (flat black); carries forward LGA, 2 magnetometers, 2 Sun sensors; **scuff plates** on struts ~**30 in (0.76 m)** out on ±V2 | [S] [SM4] |
| **Aperture door** | **≈ 3 m diameter**, honeycomb aluminium; outside solar-reflective, inside flat black; opens **max 105°**; aperture admits a **50° FOV** about +V1; auto-closes when the Sun is within **±35°** of +V1 and is **closed by 20°**, within **≤ 60 s** | [S] [SM4] |
| Length check | light shield 4 + forward shell 4 = 8 m → equipment section + aft shroud ≈ 13.2 − 8 = **5.2 m** [D] (door thickness ignored) | [D] |
| **Solar arrays today (SA3, rigid, since SM3B 2002)** | **2 wings, each 7.1 × 2.6 m (24.75 × 8.0 ft)**, **640 lb (290 kg) per wing**, **5,270 W at 6 years (predicted)**; less shadowing than SA2 | [S] [SM4] Fig. 5-25 |
| Earlier arrays (SA1/SA2, ESA flexible roll-out) | SA2: **12.1 × 3.3 m** per wing, 339 lb, 4,600 W at 6 yr | [S] [SM4] |
| **HGAs** | **2**, on masts with 2-axis drives (±V3), latched flat for launch; science data via TDRSS; **all commanding through the 2 LGAs** | [S] [SM4] |
| HGA dish diameter | **not found → [E] ≈ 1.3 m** (MODEL) | [E] |
| Batteries | **6 NiH₂** in 2 modules of 3 (all replaced on SM4) | [S] [SM4] |
| Reaction wheels | **4**, each **100 lb (45 kg)** | [S] [NASA-D] |
| Gyros | **6**, packaged in pairs in **3 RSUs** (all 3 RSUs replaced on SM4) | [S] [SM4], [NASA-D] |
| Mass | **≈ 12,246 kg (27,000 lb)** | [S] [NASA-D]; [!] [SM4] fact table **11,110 kg (24,500 lb)** (pre-SM4 figure). **Use ≈ 12 tấn** |

### 0c. Optical Telescope Assembly (OTA)

| Item | Value | Tag / source |
| --- | --- | --- |
| Design | **Ritchey–Chrétien Cassegrain**, both mirrors hyperboloids | [S] [ALLEN], [SM4] |
| Primary | **2.4 m** (94.5 in) concave hyperboloid; working aperture radius **1,200 mm**; vertex radius of curvature **11,040.0 mm** (design) / 11,041.70 mm (as-built) | [S] [ALLEN] Tables E-1/E-2 |
| Primary conic | design **−1.0022985**; as-built **−1.013236** (actual figure on the mirror due to the null-corrector error) | [S] [ALLEN]; [!] the often-quoted −1.0139 is not in the tables read |
| Primary build | Corning **ULE** glass, **lightweighted honeycomb core** between front/rear face sheets; mass cut from 8,000 lb to **1,800 lb (816 kg)**; coated **Al + MgF₂** (Al ≈ 4 millionths of an inch thick [S] [NASA-O] ≈ 0.1 µm [D]); kept at **70 °F (21 °C)** by heaters; **24 figure-control actuators** on a beryllium reaction plate | [S] [NASA-D], [NASA-O], [SM4] |
| Primary focal ratio | **f/2.35** (converted to f/24 by the secondary) [S] [SM4]; check R/2/D = 11.04/2/2.4 = **f/2.30** [D] | [S]/[D] |
| Secondary | **0.3 m (12.2 in / 12 in)** convex hyperboloid, **Zerodur** [SM4] (NASA-O says both mirrors ULE [!]); R = **1,358.0 mm**, conic **−1.49600**; magnification **10.43×** | [S] [ALLEN], [SM4] |
| Primary–secondary separation | value not legible in the OCR of [ALLEN] → **[E] ≈ 4.9 m** (MODEL) | [E] |
| System | **f/24.00**; effective focal length **57.6 m** [D: 2.4 × 24.0]; [SM4] body text "189 feet (57.6 m)"; [SM4] fact table "56.7 m" [!] (digit swap) → **use 57.6 m**; folded into **6.4 m** of tube | [S]/[D] |
| Range | **1,100 – 11,000 Å** (0.11–1.1 µm; NICMOS/WFC3-IR reach 1.7 µm+ [E]) | [S] [ALLEN] |
| Pointing | **0.007 arcsec for 24 h** | [S] [SM4] |
| Resolution spec | **70 % EE within 0.1″ radius** | [S] [ALLEN] |

### 0d. Instruments on board today (2026)

| Bay | Instrument | Installed | Tag |
| --- | --- | --- | --- |
| Radial | **WFC3** (Wide Field Camera 3; UVIS + IR channels; 890 lb; camera 1 × 1.3 × 0.5 m, radiator 0.8 × 2.2 m) | SM4, May 2009 | [S] [SM4] |
| Axial | **ACS** (Advanced Camera for Surveys) | SM3B 2002, repaired SM4 | [S] [SM4] |
| Axial | **COS** (Cosmic Origins Spectrograph) | SM4 (replaced COSTAR) | [S] [SM4] |
| Axial | **STIS** (Space Telescope Imaging Spectrograph) | SM2 1997, repaired SM4 | [S] [SM4] |
| Axial | **NICMOS** (dormant/not in use since ~2008–2010) | SM2 1997 | [E] |
| Radial ×3 | **FGS 1–3** (guiding + astrometry) | original, swapped on servicing | [S] presence [SM4]; history [E] |

## 1. The spherical aberration and the fix

| Item | Value | Source |
| --- | --- | --- |
| Discovered | first-light images (WF/PC, FOC), **June 1990**; telescope put **70 % EE in 0.7″** instead of 0.1″ | [S] [ALLEN]; month [E] |
| Cause | the **reflective null corrector** used to test the mirror at Perkin-Elmer had its **field lens ≈ 1.3 mm** out of position; mirror polished precisely to the wrong shape | [S] [ALLEN] |
| Error size | wavefront **0.4-wave rms at 632.8 nm** (10× the tolerance) [ALLEN]; outer edge "**ground too flat … about 2 microns**" [SM4]; "less than one millionth of a meter" [NASA-O] [!] | [S] |
| My check | sag difference at the edge Δz = Δk · r⁴ / (8R³) = (1.013236 − 1.0022985) × 1.2⁴ / (8 × 11.04³) = 0.0109375 × 2.0736 / 10,765 = **2.1 µm** [D] → supports **≈ 2 µm (the popular "2.2 µm")**; NASA-O's "< 1 µm" likely refers to the error after best refocus | [D] |
| **COSTAR** | Corrective Optics Space Telescope Axial Replacement: "small mirrors on robotic arms" placed corrective optics in front of FOS, GHRS, FOC; installed **SM1 (Dec 1993)**, **removed SM4 (2009)** (all later instruments have built-in correction) | [S] [NASA-O], [SM4] |
| WFPC2 | the other SM1 fix (corrected camera replacing WF/PC) | [E] (not in the pages read) |

## 2. Launch and the five servicing missions

| Event | Date (UTC) | Shuttle | Key work | Source |
| --- | --- | --- | --- | --- |
| **Launch** | **24 Apr 1990, 12:33:51 UTC** [D: 8:33:51 a.m. EDT + 4 h] | **STS-31 Discovery** | — | [S] [STS31] |
| **Deploy** | **25 Apr 1990** (release ≈ 19:38 UTC [E]) into a **380-statute-mile (612 km)** orbit [D: × 1.609]; "approximately 607 km" [ALLEN] | STS-31 | arm lift, arrays + antennas deployed, release | [S] [NASA-SM], [STS31], [ALLEN] |
| **SM1** | **2–13 Dec 1993** | STS-61 Endeavour [E] | COSTAR + WFPC2, new SA, gyros [E items] | [S] dates [NASA-SM] |
| **SM2** | **11–21 Feb 1997** | STS-82 Discovery [E] | **STIS + NICMOS** ("two new instruments") | [S] [NASA-SM], [SM4] |
| **SM3A** | **19–27 Dec 1999** | **STS-103** Discovery | split off after the 4th of 6 gyros failed **13 Nov 1999**; gyros replaced | [S] [NASA-SM] |
| **SM3B** | **1–12 Mar 2002** | **STS-109** Columbia | **SA3 rigid arrays**, **ACS** (replaced FOC), PCU, RWA, NICMOS cryocooler; redeployed 9 Mar 2002 | [S] [NASA-SM], [SM4] |
| **SM4** | **11–24 May 2009** | **STS-125** Atlantis | **WFC3, COS**, 3 RSUs (6 gyros), 6 batteries, SI C&DH, ACS + STIS repairs, NOBL, FGS; **COSTAR removed**; Soft Capture Mechanism fitted | [S] [NASA-SM], [SM4] |

## 3. Status 2024–2026

| Item | Value | Source |
| --- | --- | --- |
| Gyros | **3 of 6** have failed (flex leads); one remaining gyro is **noisy** | [S] [NASA-1G]; [REG] "a fourth shows signs of degradation" [E] |
| **One-gyro mode** | safe mode **24 May 2024** (gyro fault); science **resumed 14 Jun 2024 in one-gyro mode**, one more gyro held in reserve | [S] [NASA-1G] (+ 14 Jun 2024 release, search summary) |
| Cost of one-gyro mode | efficiency loss **≈ 12 %** (longer slews/locks); overall productivity **≈ 20–25 %** lower than 3-gyro; **cannot track objects closer than Mars** | [S] [NASA-1G] |
| Reaction wheels | 4 [S]; no failures reported in the pages read | [S] [NASA-D] |
| **Orbit now** | TLE epoch **30 Nov 2026**: mean motion **15.32459 rev/day**, e = 0.000218, i = **28.475°** [S] [TLE] → a = (μ/n²)^(1/3) = **6,846.6 km** → altitude **≈ 467 × 470 km** (above the 6,378.1 km equatorial radius), period **93.97 min**, speed **7.63 km/s** [D] |
| Decay | from ~612 km at deploy (1990) and 563 km at SM4 (2009) [S] [SM4] to ~468 km (Nov 2026) [D]; faster lately with high solar activity | [S]/[D]; [REG] |
| **Reentry outlook** | NASA (4 Nov 2026): "likely reenter … **between 2033 and 2034**"; a boost would have to fly **by 2032**; Hubble has **no propulsion**; NASA RFI (29 Oct 2026) for commercial reboost/servicing/controlled disposal, responses due **30 Nov 2026** | [S] [NASA-RFI] |
| Other estimates | NASA notice (July 2026 analysis): **10 % chance by Sep 2032, 50 % by Dec 2033** [E, snippet]; J. McDowell: "**as early as 2028**" without reboost [S via [REG], secondary] → **[!]** use NASA's "2033–2034" |

## 4. Mission/physics numbers for the film

- **Orbit**: 7.63 km/s, one lap every **94 min** → **≈ 15.3 orbits/day** [D/S]; crosses the day/night line twice per lap; ground track between **28.5° N and 28.5° S** [S i].
- **Light grasp**: 2.4 m mirror vs a ~7 mm dark-adapted pupil → (2,400 / 7)² ≈ **117,000×** the light of the eye [D; pupil size [E]; ignores the secondary's central obstruction].
- **Diffraction limit** at 500 nm: 1.22 λ/D = 1.22 × 500e-9 / 2.4 = 2.54e-7 rad = **0.052″** [D].
- **Folded focal length**: 57.6 m of light path inside a 6.4 m tube [S]/[D].
- **Mirror error**: 2 µm at the edge ≈ **1/50 of a hair** (NASA's comparison) [S] [NASA-O], [SM4].
- **Door logic**: Sun within 35° → door starts closing; shut before 20° — a good "eyelid" animation [S].
- **Pointing**: 0.007″ for 24 h ≈ a laser held on a 1-cent coin (19 mm) at **≈ 560 km** [D: 0.019 / (0.007/206,265) = 560 km] — mark as [D].

## 5. Vietnamese one-liners (on-screen captions)

1. **"24/4/1990: tàu con thoi Discovery đưa Hubble lên quỹ đạo; hôm sau nó được thả ra."** ([STS31], [NASA-SM] [S])
2. **"Dài 13,2 m, đường kính 4,2 m, nặng khoảng 12 tấn — cỡ một chiếc xe buýt."** ([NASA-D] [S]; bus comparison [E])
3. **"Gương chính 2,4 m, gương phụ 0,3 m: kiểu Ritchey–Chrétien, tiêu cự 57,6 m gấp gọn trong 6,4 m."** ([ALLEN], [SM4] [S]/[D])
4. **"Gương được mài lệch ở mép chỉ khoảng 2 micromet — 1/50 sợi tóc — và mọi ảnh đầu tiên đều nhòe."** ([SM4], [NASA-O] [S], [D] check)
5. **"Nguyên nhân: một thấu kính trong dụng cụ kiểm tra đặt lệch 1,3 mm."** ([ALLEN] [S])
6. **"12/1993: phi hành gia lắp 'kính cận' COSTAR và camera mới. Hubble nhìn rõ."** ([NASA-SM], [NASA-O] [S])
7. **"Năm lần sửa chữa trên quỹ đạo, từ 1993 đến 2009."** ([NASA-SM] [S])
8. **"Cửa khẩu độ tự đóng khi Mặt Trời tiến vào trong 35° quanh hướng nhìn."** ([SM4] [S])
9. **"Hai cánh pin mặt trời cứng, mỗi cánh 7,1 × 2,6 m."** ([SM4] [S])
10. **"Từ 2024, Hubble chỉ dùng một con quay hồi chuyển để ngắm sao."** ([NASA-1G] [S])
11. **"Cuối 2026 nó bay ở khoảng 470 km, mỗi vòng Trái Đất mất 94 phút — và đang tụt dần."** ([TLE] [D])
12. **"NASA dự báo: nếu không được nâng quỹ đạo, Hubble sẽ rơi vào khí quyển khoảng 2033–2034."** ([NASA-RFI] [S])

## 6. Uncertainties / do not claim

- **HGA dish diameter, primary–secondary spacing (≈ 4.9 m), aft-shroud length, SA wing positions**: [E]/MODEL.
- **Mass** 12,246 kg (NASA today) vs 11,110 kg (2009 guide). Say "khoảng 11–12 tấn" or "≈ 12 tấn".
- **Focal length** 57.6 m (= 2.4 × 24) vs 56.7 m (typo in the guide's fact table).
- **Length** 13.2 m (the guide's "15.9 m" is a conversion typo).
- **Secondary mirror material**: Zerodur (SM4 guide) vs ULE (NASA web page says both mirrors are ULE) [!] — don't caption the secondary's material.
- **Mirror error**: "≈ 2 µm" / "2.2 µm" (edge sag, my 2.1 µm check) vs NASA's "< 1 µm" phrasing. Use "khoảng 2 micromet".
- **Reentry date**: NASA "2033–2034" is the only primary statement read; McDowell's "as early as 2028" is a secondary-source outlier; the 10 %/50 % numbers were only seen in a snippet. Always say "dự báo".
- **Gyro count working**: NASA says 3 of 6 failed; one-gyro mode keeps a spare; a "fourth degrading" is secondary-sourced.
- **Altitude** is from a TLE (30 Nov 2026) and drops a few km per month at present; recompute if the film airs later.
- Do not claim Hubble "will crash" or "is dying"; NASA is actively soliciting reboost/servicing options (Oct–Nov 2026).
- **Vietnam**: the 28.5° orbit passes over Vietnam (8.5°–23.4° N [E]). If the film shows Hubble's ground track over Southeast Asia, the map must show and label **Hoàng Sa** and **Trường Sa**.

## 7. Added 06/12/2026 (page build)

| Item | Value | Source |
| --- | --- | --- |
| **Slew rate** | top speed "about that of a clock's minute hand": **90° in ~15 min** (≈0.1°/s); a SpaceDaily piece citing NASA's operations guide gives **~14 min** [!]; slow on purpose (loads on the long tube, settling accuracy); by speeding up / slowing the 4 reaction wheels, no propellant | [S] NASA Science "Pointing Control" (https://science.nasa.gov/mission/hubble/observatory/design/pointing-control), search summary; [E] SpaceDaily |
| Slew profile on the page | accelerate 0.0006°/s² to 0.1°/s, coast, brake: **MODEL** | MODEL |
| Door close time on the page | 105° in 45 s (within the ≤ 60 s spec [S]) | MODEL |
| Light path on the page | aperture plane (y 10.2) → primary 10.1 m → secondary 4.85 m → focus 6.4 m ≈ 21.4 m ≈ **71 ns** at c [D] | [D] |
| Rays: the secondary catches the primary's beam at r ≈ 0.113 × r_primary (≤ 0.135 m < 0.15 m) [D: similar triangles toward the primary focus at R/2 = 5.52 m] | | [D] |
| Spherical aberration on the page | the edge rays' focus shift is drawn **exaggerated** (label PHÓNG ĐẠI) | MODEL |
