# VENERA 13 (4V-1M No. 760) — FACTS (teardown page + ~75 s film)

Research date 01/12/2026. Every number has a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate, or found only in a search-result snippet / secondary source and not read in a primary source (reason given), **[!]** sources conflict (all values listed, with the one to use). **MODEL** = no source gives it; the value is a modelling choice and must not appear on screen as a fact.
Abbreviations: KA = spacecraft (космический аппарат); OA = flyby/orbital craft = the **bus** (орбитальный/пролётный аппарат); SA = **descent vehicle** = lander + 2.4 m entry sphere (спускаемый аппарат); PA = **lander** on the surface (посадочный аппарат); GZU = soil sampler (грунтозаборное устройство); MDV/MSK = Moscow decree time = **UTC+3** (no summer time in Oct–Mar); UT = UTC.
**Twin**: Venera 14 (4V-1M No. 761) is identical; several facts below are only published for Venera 14 or for the 4V-1 (Venera 11/12) design and are marked as analogues.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [LAV-1314] | NPO Lavochkin (builder), project page "Венера-13, Венера-14" (Russian; read in full via curl): https://www.laspace.ru/ru/activities/projects/venus13-14/ |
| [LAV-1112] | NPO Lavochkin, "Венера-11, Венера-12" page; holds the **4V-1 descent scheme** that [LAV-1314] says applies to 4V-1M ("Подробное описание схемы полета приведено в разделе 4В1"): https://www.laspace.ru/ru/activities/projects/venus11-12/ |
| [LAV-910] | NPO Lavochkin, "Венера-9, Венера-10" page (4V design: Ti sphere for 10 MPa, toroidal landing device, aerobrake, 2.4 m sphere): https://www.laspace.ru/ru/activities/projects/venus9-10/ |
| [ML-13] | Don P. Mitchell, "Drilling into the Surface of Venus" (Venera 11–14; read in full): http://mentallandscape.com/V_Venera11.htm |
| [ML-9] | Don P. Mitchell, "First Pictures of the Surface of Venus" (4V bus and lander construction, Venera 9; read in full): http://mentallandscape.com/V_Lavochkin2.htm |
| [ML-CAM] | Don P. Mitchell, "Soviet Remote Imaging" (telephotometer optics and Venera 13 camera programmes; read in full): http://mentallandscape.com/V_Cameras.htm |
| [SID] | A. Siddiqi, *Beyond Earth: A Chronicle of Deep Space Exploration 1958–2016*, NASA SP-2018-4041, entry 162 "Venera 13" and 163 "Venera 14" (PDF read): https://www.nasa.gov/wp-content/uploads/2018/09/beyond-earth-tagged.pdf |
| [PK] | ProKosmos, "Укрощение строптивой: как «Венера-9» и «Венера-10»…" (4V bus and lander dimensions; read via fetch summary): https://prokosmos.ru/publication/ukroshchenie-stroptivoi-kak-venera-9-i-venera-10-prodolzhili-shturm-utrenei-zvezdi |
| [NTRS-V] | K. Schroeder, J. Bayandor, J. Samareh, "Impact and crashworthiness characteristics of Venera type landers for future Venus missions", NASA NTRS 20170002533 (PDF read; a reverse-engineering study, **not** flight drawings): https://ntrs.nasa.gov/api/citations/20170002533/downloads/20170002533.pdf |
| [HABR] | Habr summary of the Roscosmos declassified Venera 13/14 documents (2022): https://habr.com/ru/post/653963 |
| [AX] | Astronautix "Venera 4V-1" (secondary): http://www.astronautix.com/v/venera4v-1.html |
| [NKJ] | Nauka i Zhizn archive "Отечественные исследования Венеры" (secondary): https://www.nkj.ru/archive/articles/3284/ |
| [WIKI] | Wikipedia "Venera 13" (secondary; quotes the NSSDC text, instrument list): https://en.wikipedia.org/wiki/Venera_13 |
| [RUWIKI] | Russian Wikipedia "Венера-13" (secondary): https://ru.wikipedia.org/wiki/Венера-13 |
| Not reached | NSSDC Master Catalog 1981-106A / 1981-106D (the catalog returned "An error has occurred" for every ID on 01/12/2026; Wayback blocked). NSSDC wording is used only as quoted by [WIKI]/[AX] → **[E]**. Avduevsky et al. 1983 (Kosmicheskie Issledovaniya) descent papers: not found online. |

## 0. Geometry frame and build sheet

### 0a. Axes (MODEL convention; no Soviet body-frame document was found)

- **Lander frame**: origin at the **ground contact plane, centre of the landing ring**. **+Y = up** along the lander symmetry axis (landing ring → pressure sphere → drag plate → antenna cylinder). **+X** = toward camera No. 1's window, **−X** = camera No. 2 (the two cameras sit "symmetrically … on either side of the vehicle" [ML-CAM] [S]). **±Z** completes a right-handed set; put the **drill (GZU) and the twin thermal-control pipes on +Z** and the **PrOP-V penetrometer arm on −Z** (MODEL; photos show the drill "below the twin thermal-control pipes" [ML-13] [S], but the angular spacing between drill, cameras and penetrometer is not published).
- **Entry sphere / bus frame**: stack axis = Y. Bus at the bottom (engine nozzle −Y), the 2.4 m sphere on top (+Y) in an adapter [ML-9], [LAV-910] [S]. Upper and lower hemispheres split along the horizontal (XZ) plane (MODEL: [LAV-1112] says the sphere is "two hemispheres"; the plane of the split relative to the lander is not given).
- Lander orientation inside the sphere: drag plate/antenna toward the **upper hemisphere** (which is pulled off by the parachute) and landing ring toward the lower hemisphere (MODEL, consistent with the upper half leaving first with the chute [LAV-1112]).

### 0b. Lander stack (bottom → top), dimensions to build with

| Part | Value | Tag / source |
| --- | --- | --- |
| Overall lander height | **2.0 m** (Venera 9 design; Venera 11–14 "almost the same" [ML-13]) | [S] [PK], [AX]; applies to V13 [E] |
| Landing ring ("toroidal landing device", crush pad) | thin-walled metal **torus that crushes on impact**, outer skin **perforated with holes** (pressure equalisation; gas squeezed out adds damping) | [S] [LAV-910], [ML-9], [NTRS-V] |
| Landing ring outer diameter | **not published. MODEL ≈1.8 m** (NTRS reverse-engineered "impact ring radius 0.9 m" for its Venera-9-matched preliminary model) | [E] [NTRS-V] |
| Ring "teeth" | **sawtooth metal crowns ("зубчатые короны") around the landing ring**, new on Venera 13/14, to stop spinning/oscillation in the free fall | [S] [ML-13], [HABR] |
| Legs / struts ring → sphere | **18 short struts** (NTRS count from photos; internal design unknown) | [E] [NTRS-V] |
| Sphere bottom above ground | ≈**0.55–0.65 m** (NTRS "payload height 0.65 m"; cross-check: cameras 0.90 m above the base sit just below the sphere equator) | [E] [NTRS-V], [AX]; [D] |
| Pressure hull | **titanium sphere, 80 cm diameter**, built in sections, bolted, **gold-wire gaskets**; designed for **10 MPa** external pressure | [S] [ML-9], [LAV-910] |
| Outer insulation | **12 cm** composite honeycomb layer + **thin outer titanium skin** (Venera 9); Venera 11–14 outer insulation = **KG-25** high-temperature polyurethane foam + **PTKV-260** heat shield material | [S] [ML-9], [ML-13] |
| Inner insulation | lining inside the hull, "possibly layers of fiberglass and metal foil" | [S] [ML-9] (Mitchell's own hedge) |
| Outer diameter of the insulated sphere | 0.80 + 2 × 0.12 = **≈1.04 m** ("payload module roughly one meter in diameter" [NTRS-V]) | [D]/[S] |
| Heat sink | **lithium nitrate trihydrate** thermal accumulator (melts at **30 °C**), plus a circulating fan | [S] [ML-9] (Venera 9; same design family [E]) |
| Pre-cooling | SA cooled to **−12.3 °C** at separation from the bus (Venera 14: −14.5 °C after an 11-h chill) | [S] [LAV-1314] |
| Thermal pipes | **two pipes** from the lander to the bus thermal-control loop (gas into a heat exchanger inside the hull); cut at separation | [S] [ML-13] |
| Drag plate (aerobrake, "тормозной щиток") | **ring-shaped plate 2.1 m in diameter** fixed to the top of the sphere "like the brim of a hat"; Venera 9's was titanium [AX] | [S] [PK]; titanium [E] [AX] |
| Drag plate check | terminal speed v = √(2mg/(ρ·Cd·A)), m = 760 kg, g = 8.87 m/s², ρ ≈ 65 kg/m³ (surface CO₂ at ~90 bar, 735 K, **[E]** value), A = π·1.05² = 3.46 m², Cd 0.8–1.0 → **7.8–8.7 m/s** vs flown 7.5 m/s ✓ | [D] |
| Cd of the lander | **≥0.8** (wind-tunnel tests at Re ≈ 6 × 10⁶ by Karyagin et al.) | [S] [NTRS-V] |
| **[!]** NTRS "drag plate radius 2.15 m" | that table is a parametric design study; it contradicts the 2.1 m **diameter** of the flown plate. **Use 2.1 m diameter** | [S] [NTRS-V] vs [PK] |
| Cylinder above the plate | **0.80 m diameter × 0.40 m high**; holds the parachutes and some atmospheric sensors | [S] [PK], [ML-9] |
| Antenna | **meter-band semi-directional helical antenna** wound on the outside of that cylinder, i.e. the top of the lander | [S] [PK], [ML-9] |
| Cameras | 2 × TFZL-077; housings **inside** the sphere, a periscope reaches into a **cylindrical quartz pressure window 10 mm thick**; windows on opposite sides; lens **0.9 m above the base**; each looks down-and-out: from the landing ring to the horizon | [S] [ML-CAM], [ML-13]; height [E] [AX] |
| Camera caps | a protective cover "fits in the cylindrical frame around the pressure window"; removed by **pyro charges** after landing | [S] [ML-CAM], [ML-9] |
| Spectrometer receivers | fibre-optic light pipes from receivers **mounted on the aerobrake** (above and below) to the spectrometer housing | [S] [ML-13] |
| Colour chart | unfolding chart on the landing ring: **grey, red, green, blue** polysiloxane enamel | [S] [ML-CAM], [ML-13] |
| Groza-2 loop antenna | **25 cm loop**, red disk on one of the landing shock absorbers (Venera 11/12 photo) | [S] [ML-13] |
| Nephelometer lenses | on the side **opposite the twin pipes, just below the aerobrake** (Venera 11) | [S] [ML-13] |

**Colours / materials for look-dev** (all **[E]**, from Mitchell's archive photos, not from a spec): landing ring and plate bright bare/silvery metal; insulated sphere skin light grey metal; dark rectangular thermal shutters on the 2.4 m entry sphere [ML-13] [S for "dark rectangular shutters"]; astro-sensors on the bus painted **light blue** [ML-9] [S]. Colour panels: grey/red/green/blue enamel [S].

### 0c. Entry sphere + bus (4V-1M), build sheet

| Part | Value | Tag / source |
| --- | --- | --- |
| Entry sphere | **2.4 m** diameter, two hemispheres, holds the lander; "window with thermal control shutters" (radiative heater shutter, closed 4 Jan 1982 as the Sun grew hotter) | [S] [LAV-910], [ML-9], [LAV-1314] |
| Heat-shield material | **not found**. Astronautix says "2.4 m aluminum" for the shell [E]. MODEL: dark ablative outer finish on the windward (lower) hemisphere |
| Bus core | **block of propellant tanks**; engine on the lower dome; **toroidal pressurised instrument compartment** around it; adapter on top for the SA | [S] [LAV-910], [ML-9] |
| Bus size (Venera 9 family) | **2.8 m long, 1.10 m diameter** (main body) | [S] [PK] |
| Whole stack height | 2.8 + 2.4 = 5.2 m plus adapter ≈ **5.7 m**; [WIKI] (Venera 14 infobox) "2.7 × 2.3 × 5.7 m" | [D]/[E] |
| Solar panels | **two wings**; each **1.25 × 2.1 m** (Venera 9 data) | [S] [ML-9], [PK] |
| Relay antennas to the lander | **meter-band helical antennas on the back of the solar panels** | [S] [ML-9] |
| HGA | parabolic, **1.6 m** (Venera 9); decimeter/centimeter bands to Earth | [S] [PK], [ML-9] |
| Engine | **KTDU-425A** (Isaev), UDMH + N₂O₄, max **18.89 kN**, throttles to **9.86 kN** [ML-9]; Lavochkin calls the low-thrust mode "1000 kg" (≈9.8 kN) | [S] |
| Propellant (Venera 13) | **629.68 kg** = 221.75 fuel + 407.93 oxidiser | [S] [LAV-1314] |
| Attitude gas | spherical N₂ tanks at **350 atm**, micro-thrusters on the outer edges of the solar panels | [S] [ML-9] |
| Sensors | Sun sensors, two downward Canopus sensors, Earth sensor parallel to the dish | [S] [ML-9] |

## 1. Masses

| Item | Value | Source |
| --- | --- | --- |
| Launch mass (whole KA) | **4,397.85 kg** | [S] [LAV-1314], [SID] |
| Descent vehicle (sphere + lander) | **1,643.72 kg** | [S] [LAV-1314]; [SID] calls this "landers (each 1,643.72 kg)", which mislabels the SA as the lander |
| Lander on the surface | **[!]** 750 kg [LAV-1314], [RUWIKI]; **760 kg** [ML-13], [AX], [NKJ], [WIKI]. **Use "≈760 kg" on screen** (most quoted), 750 kg in technical notes | [S] |
| Lander vs Venera 9 | "100 kg heavier than Venera 9's" (660 kg), more battery and experiments | [S] [ML-13] |
| Bus (by subtraction) | 4,397.85 − 1,643.72 = **2,754.1 kg** wet; [NKJ] gives "4363 kg" for the station (basis unclear) | [D]; [!] |
| Entry hardware (sphere + chutes) | 1,643.72 − 750 = **≈894 kg** | [D] |
| Proton head block at liftoff | 23,530 kg; in parking orbit after the first Blok D burn 19,822.44 kg | [S] [LAV-1314] |

## 2. Launch and cruise

| Item | Value | Source |
| --- | --- | --- |
| Launch | **30 Oct 1981, 09:04:22.5 MDV = 06:04:22.5 UTC**, Proton-K + Blok D (8K82K / 11S824M), Baikonur Site 200/40 | [S] [LAV-1314], [SID] (06:04 UT) |
| Parking orbit | 175 × 161 km; second Blok D burn **3,995.2 m/s**; separation from Blok D **10:26:53.0 MDV** | [S] [LAV-1314] |
| TCM-1 | **10 Nov 1981**: 2 s on low thrust, **2.47 m/s**, 8.9 kg propellant | [S] [LAV-1314] |
| Faults in cruise | 6 channels of Konus and the RPP-01 photomultiplier failed after TCM-1; one EA-079 tape recorder failed | [S] [LAV-1314], [SID] |
| TCM-2 | **21 Feb 1982**, **5.13 m/s** | [S] [LAV-1314] |
| Lander chilling | 15 Feb fan off (−3…−4 °C); trial chills 22 Feb (−5.2 °C) and 24 Feb (−7.6 °C); nominal chill 26 Feb → **−12.3 °C** at separation | [S] [LAV-1314] |
| SA separation | **27 Feb 1982** (2 days before arrival) | [S] [LAV-1314], [SID] |
| Bus deflection burn | right after separation: **224.35 m/s**, **60.2 s**, **218 kg** propellant (onto the flyby path) | [S] [LAV-1314] |
| Flight time | **122 days** | [S] [LAV-1314], [HABR] |

## 3. Descent (1 March 1982)

**The 4V-1 scheme** (applies to Venera 13 [LAV-1314] → [LAV-1112]) [S]:
1. **Entry at 11.2 km/s.** Conventional entry altitude **125 km** (used for Venera 12's timing). Venera 11/12 entry angles −18° / −19°; aerodynamic braking lasted **35 s** (Venera 11/12). Venera 13's own angle and peak g: **not found** [E: use −18°…−19°].
2. At **62–67 km**, when the axial g-load falls to **nx = −2**, the **pilot chute (1.4 m²)** fires, then the **upper-hemisphere withdrawal chute (6 m²)**.
3. After **10–14 s** on that chute, pyros split the two hemispheres. The upper hemisphere leaves with its chute and pulls out the **brake chute (24 m²)**; telemetry and instruments switch on.
4. **3–5 s** later the **lower hemisphere** drops away and the lander's transmitter switches on.
5. The brake chute (acting as the main chute) lowers the lander through the clouds for **9–10 min**.
6. At the cloud base, **46–48 km**, the brake chute is released. The lander falls on its **drag plate** alone to the surface. Design landing speed **7.3–8.5 m/s**, total descent **58–70 min**.
7. The old 180 m² three-canopy main chute of Venera 9/10 was dropped, so descent was **15 min shorter** than Venera 9/10.

**Venera 13 actual** [S unless tagged]:

| Item | Value | Source |
| --- | --- | --- |
| Parachute opening altitude | **[!]** 62 km [HABR]; 63 km [AX]; scheme 62–67 km [LAV-1112]. **Use 62 km** | [S]/[E] |
| Chute release | **47 km** ([HABR], [AX], [RUWIKI]); "≈50 km" [WIKI]/NSSDC wording [E] | [S] |
| Descent duration | touchdown **62 min after atmospheric entry**; descent signal received for **61 min** | [S] [LAV-1314] |
| **Touchdown** | **03:57:21 UT, 1 Mar 1982** = **06:57:21 MSK** [D] | [S] [SID] |
| Landing speed | **7.5 m/s**; one bounce, then rest (accelerometer: hard rock with a crumbly surface) | [S] [SID], [HABR], [ML-13] |
| Relay during descent | received by the bus and relayed live via the **70 m P-2500 antenna at Yevpatoria** | [S] [LAV-1314], [ML-13] |

**Derived timeline (UT)** [D], anchored on touchdown 03:57:21 and "62 min after entry":
- **≈02:55** entry at 125 km, 11.2 km/s.
- **≈02:56** chutes open at ~62 km (entry + ~35–40 s braking, Venera 11/12 analogue [E]); hemispheres separate ~10–14 s later; transmitter on.
- **≈03:05** brake chute released at 47 km (9–10 min on the chute [LAV-1112]).
- **03:05 → 03:57** free fall on the drag plate, **≈52 min** (Venera 11: 52 min 58 s; Venera 12: 52 min 11 s [LAV-1112] [S]).
- Venera 14 check [S] [LAV-1314]: signal acquired 05:58:11, transmitters on at **63.5 km**, chute off at ~47 km, touchdown 07:00:11 → **62 min 20 s** from transmitter-on to touchdown. Same pattern.

Uncertainty: the exact Venera 13 times between entry and touchdown are **not published** in anything read. On screen, show only "~1 giờ" and the touchdown time.

## 4. On the surface

| Item | Value | Source |
| --- | --- | --- |
| Site | **[!]** 7°30′ S, **303°11′ E** [LAV-1314]; 7.55° S, 303.69° E [SID], [HABR]; 7.5° S, 303° E (NSSDC via [WIKI]). East of **Phoebe Regio**; ~950–1,000 km NE of Venera 14 (13°15′ S, 310°09′ E). **Use 7.5° S, 303° E** | [S] |
| Elevation | **+1.9 km** above the mean level (radius 6,050 km) | [S] [LAV-1314] |
| Temperature / pressure | **[!]** **462 °C, 88.7 atm** [LAV-1314], [SID]; 457 °C, "84 Earth atmospheres (9.0 MPa)" NSSDC text via [WIKI]/[AX] (84 atm ≠ 9.0 MPa: 9.0 MPa = 88.8 atm [D], so "84" is a typo); [RUWIKI] gives mean Venus values. **Use 462 °C and 89 atm (= 9.0 MPa = 90 bar)** [D: 88.7 × 1.01325 = 89.9 bar] | [S]/[D] |
| Light | **3 klux** (Venera 14: 10 klux) | [S] [LAV-1314] |
| Wind | **0.3–0.6 m/s** (acoustic + dust motion in images) [LAV-1314]; "about 0.5 m/s" [AX] | [S] |
| Terrain | rolling hills, layered slabs of rock and dark fine soil; plains with wrinkle ridges | [S] [ML-13] |
| Sequence after touchdown | GZU (drill) starts **32 s** after contact; cameras start with a **4 min** delay: first 4 min carry other instruments + GZU telemetry, then the panorama, "until radio contact ends" | [S] [LAV-1314] |
| Surface life | **127 min** (planned **32 min**) | [S] [SID], [LAV-1314], [HABR] |
| **[!]** Why it ended | "Reception was stopped **by command from Earth**" [LAV-1314]; i.e. the bus flew out of the relay geometry, not a measured lander death. Mitchell: "survived about two hours". **On screen: "gửi dữ liệu suốt 127 phút"**, not "sống 127 phút rồi chết" | [S] |
| Panoramas | both cameras sent their panoramas **twice, through each filter set**, and a third cycle had begun [LAV-1314]; "eight successive panoramas" [SID]; "14 colour and 8 b/w" [RUWIKI] [E]. Do not put a count on screen | [!] |
| Derived end of data | 03:57:21 + 127 min ≈ **06:04 UT** | [D] |
| Interior temperature | Venera 9: rose from −10 °C to **60 °C** after an hour on the surface; Venera 11 instrument container passed **70 °C** at end of reception (analogues) | [S] [ML-9], [LAV-1112] |

### 4a. Cameras (TFZL-077 telephotometers)

| Item | Value | Source |
| --- | --- | --- |
| Type | optical-mechanical scanning photometer, not a TV tube: nodding mirror + **photomultiplier FEU-114**; compensating lens for the 10 mm quartz window; **28 mm** objective; depth of field **0.8 m to infinity** | [S] [ML-CAM] |
| Image | **252 pixels per vertical line** (41 of them retrace/calibration), **9 bits/pixel** logarithmic + parity bit; one line every **0.82 s**; field **≈37° × 180°** per camera | [S] [ML-CAM], [ML-13] |
| Filters | **clear, red, green, blue** | [S] [ML-13], [ML-CAM] |
| Programmes | Camera 1 "short": 180° clear, then 60° back-and-forth R/G/B, then 120° clear back to start. Camera 2 "long": full 180° in clear, red, green, blue | [S] [ML-CAM] |
| Link | lander → bus bandwidth **12 ×** Venera 9 (Venera 9: 256 bit/s per channel) → ≈3 kbit/s [D]; Venera 11 camera "252 × 1000 × 10 bits in 14 minutes (3000 bits/sec)" | [S] [ML-13], [ML-CAM] |
| Colour | orange cast = Rayleigh scattering + blue-absorbing deep atmosphere; images "never properly colour balanced" | [S] [ML-CAM] |

### 4b. Lens caps (the famous shot)

- Venera 9/10: one cap per lander failed to come off. Venera 11/12: **all caps failed** (a seal formed, so tonnes of pressure held them on) [S] [ML-13], [LAV-1112].
- For Venera 13/14 Lavochkin planned 39 kinds of cap-ejection tests and actually ran **78**. Before each, the descent vehicle was heated to **450 °C** and dropped to simulate landing, then the cap was fired. Margin achieved **20.5** vs ~7.5 designed [S] [LAV-1314].
- **Venera 13: both cameras worked** ("Both cameras on both landers worked perfectly") [S] [ML-13]. The microphone recorded "the explosive ejection of the camera covers" [S] [ML-13].
- **Ejected caps lie in view on the ground** in the Venera 13 panorama: a light, curved object near the landing ring that a 2012 paper called a moving "disk"; engineers identified it as the ejected lens cap(s) [E] [WIKI] (secondary; Live Science/PCMag cited there).
- **Do not confuse**: the cap that **landed exactly where the PrOP-V penetrometer probed** (so PrOP-V measured the cap, not the soil) is **Venera 14**, not Venera 13 [S] [SID].

### 4c. Drill and XRF (GZU VB02 + Arakhis-2)

| Item | Value | Source |
| --- | --- | --- |
| Builder / names | GZU **VB02** soil sampler (I.V. Barmin); XRF for soil **Arakhis-2** (Yu.A. Surkov); aerosol XRF **BDRA-1V / "Bora-1"** [!] name differs between sources | [S] [ML-13], [SID], [WIKI] |
| Position | on the **landing ring, below the twin thermal-control pipes** | [S] [ML-13] |
| Drill | telescoping head lowers to the surface and bores **2 min**; can cut **3 cm** into solid igneous rock; new alloys and motor; parts fit only after expanding at **500 °C**; MoS₂ + metal-flake lubricants | [S] [ML-13] |
| Transfer | pyros break seals; the Venus atmosphere rushes through tubes and carries the soil in stages to a sample container; the container is driven by pyro through an **airlock** into the XRF chamber; a vacuum reservoir drops the chamber to **≈0.06 atm** ([WIKI]/NSSDC: 0.05 atm, 30 °C) | [S] [ML-13]; [E] |
| Sample | Venera 14: **≈1 cm³** from **30 mm** deep, chamber at **30 °C** (same design) | [S] [SID] |
| Analysis | radio-isotope X-ray excitation, **128-channel** analyser; Venera 11/12's VB01 had failed (atmosphere broke into the vacuum cavity) | [S] [ML-13], [LAV-1112] |
| Venera 13 result | potassium-rich alkaline basalt (leucite basalt); table below | [S] [ML-13], [LAV-1314], [SID] |

Venera 13 soil (Surkov; wt %) [S] [ML-13]: SiO₂ 45.1 ± 3.0; TiO₂ 1.59 ± 0.45; Al₂O₃ 15.8 ± 3.0; FeO 9.3 ± 2.2; MnO 0.2 ± 0.1; MgO 11.4 ± 6.2; CaO 7.1 ± 0.96; **K₂O 4.0 ± 0.63** (Venera 14: 0.2); S 0.65 ± 0.4; Cl < 0.3.

### 4d. Penetrometer PrOP-V

- Builder/lead **A.L. Kemurdzhan** [S] [ML-13]. A lever arm on **spring energy accumulators** swings out, pushes a **stamp** into the ground and turns it; depth and turning angle give strength; it also measures the soil's **electrical conductivity** [S] [LAV-1314].
- Venera 13: the arm "can be seen extended" in the panorama [S] [ML-13]. Both PrOP-V and the landing-impact accelerometer (Bizon-M) said the soil behaves like **compacted fine-grained sand**, weaker and less dense than igneous rock [S] [LAV-1314].
- Arm length, stamp shape and swing angle: **not found → MODEL** (≈0.5–0.7 m arm with a small vane/cross stamp, from the Varfolomeyev model photo caption in [SID]).

### 4e. Full instrument list (lander) [S] [ML-13] (table with supervisors), cross-checked with [WIKI]
Bizon-M accelerometer (Avduevsky); ITD thermometers/barometers; IOAV-2 spectrometer/directional photometer (Moroz); UV photometer; MKh-6411 mass spectrometer (Istomin); PrOP-V (Kemurdzhan); Kontrast redox indicator (Florensky); 2 × TFZL-077 colour cameras (Selivanov); Sigma-2 gas chromatograph (Mukhin); Groza-2 radio/microphone/seismometer (Ksanfomaliti); MNV-78-2 nephelometer (Marov); VM-3R hygrometer (Surkov, LiCl sensor [LAV-1314]); aerosol XRF; Arakhis-2 soil XRF; GZU drill (Barmin); Doppler stabilised oscillator (Kerzhanovich).

## 5. The bus after landing

| Item | Value | Source |
| --- | --- | --- |
| Flyby distance | **≈36,000 km** [SID], [WIKI]; 4V-1 design "35,000 km minimum" [LAV-1112] | [S] |
| Relay | lander → bus on meter band; bus → Earth on decimeter + centimeter bands, received at Yevpatoria 70 m; data also taped on EA-079 recorders and replayed for several days | [S] [LAV-1314], [ML-9] |
| Bus attitude at flyby | constant Sun–Canopus 3-axis attitude; no turns were needed for the meter-band antennas | [S] [LAV-1314] |
| Halley rehearsal burns | **10 Jun 1982: 192 m/s, 47.8 s**; **14 Oct 1982: 69.08 m/s, 17.3 s** (practice for the Vega comet path); no propellant left for a third | [S] [LAV-1314] |
| Last signal | **25 Apr 1983** | [S] [LAV-1314], [SID] |
| Heliocentric orbit | 0.70 × 0.99 AU, i = 2.3°, 285 d | [E] [WIKI] |

## 6. Why Venus is hard (numbers for captions)

- Surface **462 °C / 89 atm** at the site (§4). Aluminium and glass soften, titanium and magnesium can burn, organics dissolve in supercritical CO₂ [S] [ML-9].
- Design life **32 min**; actual **127 min** of data (≈4× [D]) [S].
- Pressure on the hull: 9.0 MPa on a 0.80 m sphere → force on one hemisphere's projected disc = 9.0 × 10⁶ × π × 0.40² ≈ **4.5 MN ≈ 460 tonnes-force** [D]. Use as "như 460 tấn đè lên" only with the [D] note.
- Venera 11/12 failures (caps, drill) drove the redesign: 18 experimental vehicles built for 4V-1M testing [S] [LAV-1314].

## 7. Vietnamese one-liners (on-screen captions)

1. **"Quả cầu chịu nhiệt 2,4 m bọc con tàu đổ bộ, lao vào khí quyển Sao Kim với 11,2 km/giây."** (§0c, §3 [S])
2. **"Ở độ cao 62 km, dù bung; vỏ cầu tách làm đôi."** ([HABR], [LAV-1112] [S])
3. **"Ở 47 km, tàu cắt dù và rơi tự do gần một giờ, chỉ hãm bằng chiếc đĩa rộng 2,1 m."** ([PK], [LAV-1112] [S])
4. **"Không khí dày đến mức tàu chạm đất chỉ với 7,5 m/giây."** ([SID] [S])
5. **"1/3/1982, 06:57 giờ Moskva (03:57 UTC): chạm đất ở 7,5° Nam, 303° Đông."** ([SID], [LAV-1314] [S]/[D])
6. **"Bên ngoài: 462 °C và áp suất gấp 89 lần Trái Đất."** ([LAV-1314] [S])
7. **"Lõi tàu là một quả cầu titan 80 cm, bọc 12 cm cách nhiệt, làm lạnh trước tới −12 °C."** ([ML-9], [LAV-1314] [S])
8. **"Hai nắp ống kính bật ra — lần này cả hai đều bung."** ([ML-13], [LAV-1314] [S])
9. **"Mũi khoan cắm vào đá, hút mẫu qua khoang khóa khí để phân tích bằng tia X."** ([ML-13] [S])
10. **"Thiết kế để sống 32 phút. Nó gửi dữ liệu suốt 127 phút."** ([SID], [LAV-1314] [S])
11. *(spare)* **"Những bức ảnh màu đầu tiên từ bề mặt Sao Kim."** ([SID], [LAV-1314] [S])
12. *(spare)* **"Con tàu mẹ bay ngang ở 36.000 km, chuyển tiếp toàn bộ tín hiệu về Trái Đất."** ([SID] [S])

## 8. Key uncertainties (summary)

- **No flight drawing with dimensions** was found for Venera 13 itself. Lander height (2.0 m), drag plate (2.1 m), sphere (0.80 m Ti + 12 cm insulation), top cylinder (0.8 × 0.4 m) are **Venera 9 values**, which Mitchell says carried over ("almost the same"). Landing ring diameter, strut count/geometry, drill/penetrometer arm sizes are **MODEL**.
- **Lander mass** 750 vs 760 kg; **surface T/p** 462 °C/88.7 atm (Lavochkin, Siddiqi) vs 457 °C/"84 atm (9.0 MPa)" (NSSDC wording).
- **Descent sub-timeline** (entry, chute times) is derived from the 4V-1 scheme and Venera 11/12/14 analogues; only touchdown (03:57:21 UT) and "62 min after entry" are Venera 13 facts.
- **127 min** ended by ground command / relay geometry, not a confirmed thermal death.
- Heat-shield material and colour, exact azimuths of cameras/drill/PrOP-V/pipes around the lander: **MODEL**.
- NSSDC Master Catalog was down (error page) on 01/12/2026; its text is used only second-hand.
