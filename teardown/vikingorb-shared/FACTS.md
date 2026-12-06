# VIKING 1 ORBITER (VO-1) — MISSION EVENTS (teardown page + ~70 s film)

Research date 06/12/2026. Hardware is in `scripts/crafts/VIKING-ORBITER-FACTS.md`; the lander's descent is in `teardown/viking1-shared/FACTS.md`. This file has only the orbiter's mission events.
Tags as in the lander file: **[S]** sourced (read this session), **[D]** derived (working shown), **[E]** estimate or seen only in a search snippet / secondary source, **[!]** sources conflict (values listed + which to use). **MODEL** = no source; a modelling choice, never on screen as fact.
Abbreviations: MOI = Mars orbit insertion; MOT = Mars orbit trim; AMC = approach midcourse; SK = station keeping; VL/VO = Viking Lander/Orbiter; **SCET** = time at the spacecraft (UTC); **ERT** = Earth-received time (UTC) = SCET + one-way light time (OWLT). Mars mean radius used by the navigators: **3,394 km** [S NAV]. 1 lb = 0.45359 kg.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [VFT] | JPL, *Viking Orbiter System Primary Mission Performance Report, 20 Aug 1975 – 15 Nov 1976*, VFT-022, NASA CR-153744 (320 pp., PDF text read): https://ntrs.nasa.gov/api/citations/19770020222/downloads/19770020222.pdf . Ch. I (MOI, trims, separation, relay, maneuver tables I-7…I-10); Ch. II propulsion tables II-29 and II-32 (ERT times, burn times, Δv, mass, propellant). **Main source.** |
| [NAV] | W. J. O'Neil et al., *Viking Navigation*, JPL Publication 78-38, 15 Nov 1979 (PDF text read): https://ntrs.nasa.gov/api/citations/19800012912/downloads/19800012912.pdf . Table 1 (VO-1 orbital elements after each maneuver, 1976), Table 9 (1977), MOI Tables 6–7, descent Table 9, §VII Phobos flybys, §VIII post-landing relay. OCR is damaged; column alignment checked by arithmetic (see [D] notes). |
| [CR] | Cooley, *Viking Lander System Primary Mission Performance Report*, NASA CR-145148 (1977), re-read this session for the separation sequence: https://ntrs.nasa.gov/api/citations/19770022101/downloads/19770022101.pdf |
| [SID] | Siddiqi, *Beyond Earth*, NASA SP-2018-4041, entries 150–151 (PDF text read). |
| [SP4212] | Ezell & Ezell, *On Mars*, NASA SP-4212, ch. 10 "Viking 1 at Mars" (read): https://solarviews.com/history/SP-4212/ch10-6.html ; ch. 11 "Images from Orbit": …/ch11-2.html |
| [SP441] | NASA SP-441 *Viking Orbiter Views of Mars*, App. B (read): https://solarviews.com/history/SP-441/app.b.htm |
| [SCI] | NASA Science, "Viking: spacecraft and science" (read): https://science.nasa.gov/mission/viking/spacecraft-and-science/ |
| [ODE] | PDS Geosciences ODE, "Viking Visual Imaging Subsystem Camera A/B" (read): https://ode.rsl.wustl.edu/mars/pagehelp/Content/Missions_Instruments/Viking_Orbiters/VISAB/Intro.htm |
| [JPL80a] | JPL news "Viking Orbiter 1 approaches its mission end" (July 1980, read): https://www.jpl.nasa.gov/news/viking-orbiter-1-approaches-its-mission-end/ |
| [JPL80b] | JPL news "Viking Orbiter 1 mission concluded", 7 Aug 1980 (read): https://www.jpl.nasa.gov/news/viking-orbiter-1-mission-concluded/ |
| [P17384] | JPL press caption P-17384 (35A72), 31 Jul 1976, via MSSS (read): https://asimov.msss.com/mars_images/moc/extended_may2001/face/1976pio.html ; same text on NASA PIA01141 (read; credits "VIS Camera A"). |
| Search-only [E] | 35A72 time 15:25:14 UT and 40.9° N 9.45° W (NASA CDAWeb caption, snippet); MGS MOC Face images 5 Apr 1998 (4.3 m/px) and 8 Apr 2001 (1.56 m/px), HiRISE 5 Apr 2007 (NASA/JPL captions, snippets); 6 colour filters + clear (USGS ISIS page, snippet); Wikipedia orbit-raise figures. |
| Not reached / not found | NSSDC 1975-075A (site timed out twice). **JPL Horizons has no Viking orbiter**: COMMAND='-27' → "No such record"; name searches only find asteroid 466552 Viking. Orbit elements below come from [NAV] instead. No source found for the lander/orbiter spring separation speed. |

## 1. Arrival and Mars orbit insertion (19 June 1976)

| Item | Value | Tag |
| --- | --- | --- |
| Why arrival slipped | helium pressure-regulator leak in the propulsion module → two extra approach burns to lower tank pressure and slow the craft: **AMC-1 10 Jun, 122.39 s, 50.54 m/s**; **AMC-2 15 Jun, 143.09 s, 60.00 m/s** | [S] [VFT] Tables II-29, II-32 |
| Delay of MOI | **≈ 6 h 40 min** later than the original schedule [VFT]; **6.2 h** [SP4212] | [!] use "khoảng 6–7 giờ" or none |
| Sequence | ≈ 26 h total; roll **+101.8°**, HGA slew, yaw **−96.8°**, roll **+158.0°**, **burn**, then the same turns undone; link lost briefly in the turns, regained **7 min before ignition** | [S] [VFT] p. I-26/27 |
| Burn attitude (planned) | roll 100.36°, yaw −97.57°, roll 156.47° | [S] [NAV] Table 6 |
| **Ignition** | **19 Jun 1976, 22:20:43 SCET** (OWLT **1,048 s** = 17 min 28 s) → **22:38:11 ERT** | [S] [NAV] Table 6; [S] [VFT] Table I-8 (ERT); check 22:20:43 + 17:28 = 22:38:11 [D] ✓ |
| **Burn duration** | **2,256.3 s = 37 min 36.3 s** (predicted 2,271.0 s) | [S] [VFT] Tables I-8, II-29 |
| Burn end | ≈ **22:58:19 SCET** | [D] 22:20:43 + 37:36 |
| Approach-hyperbola periapsis | **22:54:06** on 19 Jun, **2,168 km** altitude, B·T 6,919 km, B·R 7,277 km | [E] [NAV] Table 7 (OCR-scrambled columns) → the burn straddled closest approach |
| **Δv** | **1,097.27 m/s** (pointing error 8.47 mrad ≈ 1.2σ; **0.415 m/s overburn**) | [S] [VFT], [NAV] |
| Speed (round) | "slowed from **14,400 to 10,400 km/h**" | [S] [SP4212] (Δ = 1,111 m/s [D] ✓) |
| Propellant used | **1,396.4 lb N₂O₄ + 934.0 lb MMH = 2,330.4 lb = 1,057 kg** [VFT]; "**1,063 kg**" [SP4212] | [S]/[D]; [!] use **≈ 1,060 kg** |
| Stack mass | **7,348.7 lb = 3,333 kg before → 5,018.3 lb = 2,276 kg after** (lander still on) | [S] [VFT] Table II-29; [D] kg |
| Check of engine | Isp = 1,097.27 / (9.80665 · ln(3,333/2,276)) = **293 s** vs rated **291 s** | [D] ✓ (engine sheet in VIKING-ORBITER-FACTS.md: 1.34 kN / NSSDC 1,323 N) |
| Record claim | "two of the longest engine burns ever accomplished in deep space"; Mariner 9 MOI burned **15 min** (1971); VO-2 MOI **39 min 22.7 s** was longer | [S] [VFT] |
| **Orbit after MOI** | a **29,325.5 km**, e **0.8327**, P **42.352 h** (planned 42.6 h), i **37.87°**, ω 39.76°, **periapsis 1,513 km** (planned 1,500), sub-periapsis lat **23.1° N** → apoapsis **50,351 km** | [S] [NAV] Table 1; apoapsis [D] a(1+e) − 3,394 (≈ "50,300 km" [VFT], [SID]) |
| Approach v∞ | **2.61 km/s** | [D] from hyperbola a = −6,280 km [E NAV] |

## 2. Trims, site certification, the 4 July landing that wasn't

| Date (1976) | Event | Value | Tag |
| --- | --- | --- | --- |
| **21 Jun 17:43:55 ERT** | **MOT-1** | **130.6 s, 80.05 m/s**; apoapsis **50,300 → 32,800 km**, periapsis kept at **1,514 km**; period **24.661 h** = Mars-synchronous (sol = 24 h 39 min 35 s) | [S] [VFT], [NAV]; [!] [SID] says "the following day" → use 21 Jun; MOT-2…4 cancelled (MOT-1 so accurate) |
| 22 Jun, 6:09 p.m. PDT | first picture of landing site A-1 (Chryse) on the monitor; "objects as small as **130 m**" | [S] [SP4212]; VIS coverage began approaching periapsis 3 [S VFT] |
| 25–26 Jun | site too rough/uncertain; staff votes; P. Martin decides **26 Jun**: "Safety is the only consideration." | [S] [SP4212] |
| **27 Jun, 00:01 PDT** | NASA: landing **delayed beyond 4 July** (Bicentennial) | [S] [SP4212] |
| 7 Jul | move ≈ **575 km west**; landing "as early as July 20" | [S] [SP4212] |
| **8 Jul 00:58 ERT** | **MOT-5** (walk west to new site) | **41.1 s, 25.71 m/s**; P → 24.776 h (drift) | [S] [VFT]; [!] [NAV] lists 7/9 (SCET/date line) |
| 12 Jul | final site chosen unanimously, **22.5° N, 47.5° W** | [S] [SP4212] |
| **14 Jul 07:30 ERT** | **MOT-6** (re-synchronise) | **4.4 s, 2.74 m/s**; P **24.651 h**, i 37.70°, ω 45.82°, hp **1,508.5 km**, sub-periapsis lat **26.0° N** = **the separation orbit** | [S] [VFT], [NAV] |
| Plan context | original on-board load assumed landing at A-1 on **4 Jul**; baseline of 10 Jul assumed site "A1WNW" on **20 Jul** | [S] [NAV] §VIII |

## 3. Lander separation and the relay (20 July 1976)

| Item | Value | Tag |
| --- | --- | --- |
| Orbiter attitude | at **S − 2 h 43 min** the orbiter switched from **Sun/Canopus** lock to **gyro (IRU) roll-inertial** hold; held through separation | [S] [CR] |
| **Separation** | commanded **202/08:32:15 SCET** [NAV]; **08:51:52 ERT** [VFT] (light time 19 min 01 s → 08:32:51 SCET [D]; 36 s off) | [S]; [!] use **08:32 UTC** (solves the lander file's 08:32 vs 08:51 conflict: 08:51 is ERT) |
| Mechanism | capsule leaves the **bioshield base** (stays on VO with the adapter truss); "pyrotechnically initiated and **springs imparted a small relative velocity**" | [S] [CR]; speed **not found → MODEL 0.3 m/s** |
| Orbiter response | small roll-gyro blip; pitch/yaw wobble from **propellant slosh**, normal within 20 min → "smooth separation" | [S] [VFT] |
| Where | separation state: r = **21,744 km** from Mars centre (**≈ 18,350 km up**), **1.36 km/s**, falling inbound; capsule and orbiter on the same orbit until the deorbit burn at S+421 s | [D] from [NAV] Table 9 state vector (vis-viva check vs a = 20,443 km ✓) |
| Lead angle | lander arranged to be **20° ahead (downrange) of the orbiter** at entry, so the orbiter can hear it through descent and **11 min after landing** | [S] [NAV] |
| Mass shed | capsule **2,327.5 lb = 1,056 kg** (4,831.0 → 2,503.5 lb) | [D] [VFT] Table II-29 (≈ [CR] 2,330 lb ✓) |
| Relay radio | **381 MHz UHF**; VO recorded lander data at **4 kbit/s** (separation→descent) and **16 kbit/s** (terminal descent + landed); played back to Earth at **4 kbit/s** | [S] [VFT], [SCI] |
| Lander UHF power | 1 W / 10 W modes were really **1.7 W / 10.20 W** (VL-1) | [S] [NAV] |
| Recorders | DTR-B on at **TD − 3 min**, DTR-A 1 min later; both off **≈ 21 min after TD**; each tape **1,280 Mbit** | [S] [VFT], [SCI] |
| Orbiter at touchdown (11:53:06 SCET) | ≈ **1,760 km** up, **3.81 km/s**, true anomaly −27.5° → passes periapsis **≈ 10 min after touchdown** (overhead pass) | [D] Kepler from [NAV] sep state; [CR] Fig. II-1 label "h = 5140 km" ≈ my r = 5,152 km [E] |
| Touchdown confirmed | 16 kbit/s signal at **−105.1 dBm**; **12:12:07 ERT** | [S] [VFT] |
| Initial relay window | predicted **14.4 min** nominal (12.2 adverse) [NAV]; "initial relay link 15 min" [CR] | [S]; say "**khoảng 15 phút**" |
| **First image to Earth** | VO-1 DTR-B playback started **12:38:02 ERT, 26 min after touchdown** (two pictures, before the descent data) | [S] [VFT] |
| Aft bioshield + adapter jettison | 4 spring-loaded pyro shear-bolt releases; **21 Jul 02:00 ERT** (Table II-29, "next day") vs **22 Jul 02:19:05** (text) | [S] [VFT]; [!] use **21 Jul** |
| Mass after | ≈ **2,311 lb = 1,048 kg** (fuelled orbiter alone) | [S]/[D] [VFT] |
| Relay record | VO-1 flew **81 relay links** in the primary mission (**67 with VL-1, 14 with VL-2**); first time on 26 Sep 1976 it relayed for Lander 2 | [S] [VFT] |
| VO-2 contrast | at its own separation (3 Sep) gyro IRU-1 failed 26 s later; 1 h 05 min of lost data, relay still worked | [S] [VFT] |

## 4. Cameras and instruments (orbit-side numbers only)

| Item | Value | Tag |
| --- | --- | --- |
| VIS | **2 vidicon cameras** (A, B), **475 mm** f/3.5 telescope, **37 mm** vidicon read as **1,056 lines × 1,182 pixels**, **25 µrad** per pixel; FOV **1.54° × 1.69°** | [S] [SCI], [SP441] |
| Footprint | **40 × 44 km** from 1,500 km; pixel **37.5 m** at 1,500 km, **7.5 m** at 300 km | [S] [SP441]; [D] 25 µrad × h |
| Cadence | 8.96 s per frame (expose + read to tape); cameras alternate → **a frame every 4.48 s**; ≈ **10 million bits** per frame | [S] [SP441] |
| Filters | 6 selectable colour filters (+ clear) | [S] count [SP441]; [E] "+ clear" |
| Best resolution | global **150–300 m**, chosen areas **≈ 8 m**; lowest periapsis **300 km** | [S] [ODE] |
| IRTM | 4 small telescopes × **7 IR detectors**; one observation every **1.12 s** | [S] [SCI] |
| MAWD | IR grating spectrometer at **1.4 µm** (water vapour), IFOV **2 × 17 mrad**, **15**-step mirror | [S] [SCI] |
| Pictures | **52,663** images from **both** orbiters; ≈ **97 %** of Mars at ≈ 300 m | [S] [SID]; [!] "more than 57,000" (Wikipedia) → use "hơn 50.000 ảnh (cả hai tàu)" |

**Face on Mars (Cydonia):** frame **35A72**, **25 Jul 1976** [S P17384], 15:25:14 UT [E], range **1,873 km** [S] → ≈ **47 m/pixel** [D 25 µrad × 1,873 km]; feature **1.5 km across**, Sun **≈ 20°** above horizon [S]; JPL's own 1976 caption already called it "a huge rock formation… shadows giving the illusion of eyes, nose and mouth" and blamed the speckles on bit errors [S]. A pareidolia: Mars Global Surveyor MOC re-imaged it **5 Apr 1998 (4.3 m/px)** and **8 Apr 2001 (1.56 m/px)**, HiRISE (MRO) on **5 Apr 2007** — an eroded mesa [E]. Taken while hunting for the **Viking 2** landing site [S].
Other VO-1 classics: Olympus Mons **31 Jul 1976 from 8,000 km**; Valles Marineris mosaic of >100 frames **23–26 Aug 1976** [S SP4212].

## 5. Orbit geometry for the animation

| Orbit (after) | a (km) | e | P (h) | i (°) | ω (°) | hp (km) | ha (km) [D] | lat of periapsis | Tag |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MOI 19/06/76 | 29,325.5 | 0.8327 | 42.352 | 37.87 | 39.76 | 1,513 | 50,351 | 23.1° N | [S] NAV T1 |
| MOT-1 21/06 | 20,448.9 | 0.7600 | 24.661 | 37.88 | 39.94 | 1,513 | 32,596 | 23.2° N | [S] |
| **MOT-6 14/07 (landing orbit)** | **20,443.4** | **0.7602** | **24.651** | **37.70** | **45.82** | **1,508** | **32,590** | **26.0° N** | [S] |
| MOT-7 11/09 (walk) | 18,879.4 | 0.7412 | 21.877 | 38.13 | 56.03 | 1,491 | — | 30.8° N | [S] |
| MOT-12 12/02/77 (Phobos) | 19,498.4 | 0.7498 | 22.962 | 39.30 | 81.64 | 1,485 | 30,724 | 38.8° N | [S] NAV T9 |
| MOT-13 11/03/77 (low) | 18,903.4 | 0.8047 | 21.919 | 39.23 | 90.00 | **299** | 30,721 | ≈ 39° N | [S] |

Checks: sin(lat_p) = sin i · sin ω → 37.87°/39.76° gives **23.1°** ✓, 37.70°/45.82° gives **26.0°** ✓ [D] (confirms the OCR column alignment). Elements are "referenced to Mars true equator of date" [S]; Ω values are inertial, not body-fixed → don't use them for the globe.
Speeds on the landing orbit: **3.92 km/s at periapsis, 0.53 km/s at apoapsis** [D vis-viva, GM 42,828 km³/s²].
**Build recipe (MODEL from [S] numbers):** prograde ellipse, i = 37.7° to Mars's equator, periapsis 1,508 km at 26° N, apoapsis 32,590 km, so the craft swoops low over the northern hemisphere and spends most of each orbit far out above the southern sky. Ascending node ≈ **39° of longitude west of the periapsis point** [D: atan(cos i · tan ω) = 39.1°; + ≈ 4.5° of Mars rotation in the 18 min from node to periapsis]. Put the periapsis ground point at **≈ 48° W** at **≈ 12:03 UTC 20 Jul** (local afternoon at Chryse; designed Sun elevation **≈ 30°** at landing [S NAV]). Synchronous: P = 24.651 h vs sol 24.6597 h → periapsis returns over Chryse every sol [S]. After MOT-7 (21.88 h) periapsis drifts **≈ 41° of longitude per orbit** ("orbit walk") [D (24.66 − 21.88)/24.66 × 360°].

## 6. Phobos, extended mission, the end

| Item | Value | Tag |
| --- | --- | --- |
| Primary mission end | **15 Nov 1976** (solar conjunction) | [S] [VFT] title |
| Phobos campaign | trim **12 Feb 1977** set P = **22 h 57 m 30 s = 3 × Phobos's period** → a meeting every 3rd Phobos orbit; **12** passes closer than 200 km; closest **88 km on 20 Feb 1977** (periapsis no. 243), relative speed **2.20 km/s** | [S] [NAV] §VII; 3 × 7.654 h = 22.96 h [D] ✓ |
| Phobos mass from the flybys | GM ≈ **(6.6 ± 0.8) × 10⁻⁴ km³/s²** (Tolson: 7.3 ± 0.7) → ≈ **1 × 10¹⁶ kg** | [S] [NAV]; kg [D] (GM/G) |
| Periapsis to 300 km | **11 Mar 1977** (MOT-13, 299 km) | [S] [NAV] Table 9 |
| Before the end | July 1980 orbit **370 × 34,000 km**; three burns **15–18 Jul 1980** to **350 × 56,000 km** so it would not hit Mars "before the year **2019**" (planetary quarantine) | [S] [JPL80a]; [!] Wikipedia: 357 × 33,943 → 320 × 56,000 km → use the JPL figures, rounded |
| **Shutdown** | **7 Aug 1980**: commanded off because the **attitude-control nitrogen** would run out before the next orbit | [S] [JPL80b], [SID]; [!] "17 Aug" ([ODE], Wikipedia) → use 7 Aug (JPL release that day) |
| Orbits flown | **1,489th** orbit [SID]; 1,485 (Wikipedia); "over 1,400" [ODE] | [!] use "gần 1.500 vòng"; check 1,510 days / ≈ 24.3 h ≈ 1,490 [D] |
| Life | 4 years in orbit vs a 90-day plan ("four-year mission") | [S] [JPL80b] |
| Today | 2009 analysis (Jefferson et al., AIAA): probably still in orbit, impact not ruled out | [E] Wikipedia citing AIAA paper, not read |

## 7. Surprising TRUE facts (Vietnamese captions)

1. **"Để vào quỹ đạo, động cơ cháy liên tục 37 phút 36 giây — đốt gần 1,06 tấn nhiên liệu."** [S]/[D]
2. **"Phanh 1.097 m/s — từ 14.400 xuống 10.400 km/h."** [S]
3. **"Rò rỉ heli trên đường tới: phải hãm thêm 2 lần, đến muộn gần 7 giờ."** [S] ([!] 6.2–6.7 h)
4. **"Quỹ đạo dài đúng một ngày Sao Hỏa: 24 giờ 39 phút — mỗi ngày bay qua Chryse đúng một lần."** [S]
5. **"Ảnh từ quỹ đạo khiến NASA hoãn cuộc đổ bộ ngày 4/7/1976 — kỷ niệm 200 năm nước Mỹ."** [S]
6. **"Bức ảnh đầu tiên từ mặt đất Sao Hỏa về Trái Đất qua tàu quỹ đạo: 26 phút sau khi chạm đất."** [S]
7. **"Khi tàu đổ bộ tách ra, tàu quỹ đạo ở cao ~18.000 km; lúc chạm đất nó vừa lướt tới ~1.760 km."** [D]
8. **"'Khuôn mặt trên Sao Hỏa' chỉ là một ngọn núi đá rộng 1,5 km và bóng nắng — ngay chú thích NASA năm 1976 đã nói vậy."** [S]
9. **"Bay sát Mặt Trăng Phobos 88 km, nhanh 2,2 km/s — và 'cân' được nó."** [S]
10. **"Hết khí nitơ giữ hướng: tắt máy ngày 7/8/1980 sau gần 1.500 vòng; bị đẩy lên quỹ đạo cao để không rơi xuống Sao Hỏa trước 2019."** [S]/[!]

## 8. For the film (beats, UTC = time at Mars; ERT ≈ +17.5 min in June, +19 min in July)

| # | On-screen time | Beat | Values / MODEL |
| --- | --- | --- | --- |
| 1 | 19/06/1976 22:20 | approach, Mars swelling; turns to burn attitude | turn angles [S]; camera, lighting MODEL |
| 2 | 22:20:43 → 22:58:19 | **MOI burn 37 min 36 s**, counter Δv 0 → 1,097 m/s, propellant 0 → ~1,060 kg | Δv/time [S]; linear ramp of counters MODEL (thrust ≈ constant, mass falls → a rises; ok to show linear) |
| 3 | 19/06 → 21/06 | 42.4 h ellipse 1,513 × 50,300 km, then MOT-1 (2 min 11 s, 80 m/s) shrinks to 1,513 × 32,800 km, 24.66 h | [S]; ellipse orientation per §5 MODEL |
| 4 | 22/06 → 27/06 | VIS frames tile the Chryse plain; caption "hoãn ngày 4/7" | frame size 40 × 44 km [S]; which frames MODEL |
| 5 | 08/07 + 14/07 | MOT-5/6 walk 575 km west, re-sync | [S] |
| 6 | 20/07 08:32 | separation: pyro + springs, slosh wobble, capsule drifts off | 18,350 km altitude [D]; drift speed 0.3 m/s MODEL |
| 7 | 08:39 → 11:53 | orbiter trails the capsule; UHF 381 MHz link line; lander 20° ahead at entry; orbiter dives to ~1,760 km over Chryse at touchdown | [S]/[D]; link-line graphic = designed illustration |
| 8 | 11:53:06 → 12:12 / 12:38 ERT | "chạm đất" → signal reaches Earth 19 min later → first image playback 12:38 ERT | [S] |
| 9 | 25/07/1976 | 35A72 "Face on Mars" frame, then MOC 2001 view (labelled) | [S]/[E]; archive images, label sources |
| 10 | 20/02/1977 → 07/08/1980 | Phobos pass 88 km; periapsis 300 km; final orbit raise; "tắt máy 7/8/1980" | [S]; Phobos geometry MODEL |

**MODEL list (never caption as fact):** separation spring speed; camera framing of VIS footprints; body-fixed orientation of the ellipse (only inclination, ω, hp, ha and latitude of periapsis are sourced); counter ramps during the burn; Phobos approach direction; exact final-orbit numbers (sources differ).
