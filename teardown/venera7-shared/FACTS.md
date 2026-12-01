# VENERA 7 (V-70, 3V No. 630) — FACTS (teardown page + ~75 s film)

Research date 01/12/2026. Every number has a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate, or found only in a search-result snippet / secondary source and not read in a primary source (reason given), **[!]** sources conflict (all values listed, with the one to use). **MODEL** = no source gives it; the value is a modelling choice and must not appear on screen as a fact.
Abbreviations: KA = spacecraft (космический аппарат); OA / bus = orbital compartment (орбитальный отсек/аппарат); SA = descent vehicle = the lander (спускаемый аппарат); MSK = Moscow time; in December 1970 MSK = **UTC+3** (the USSR had no summer time until 1981) [E, standard]; UT = UTC.
**First soft landing on another planet and first data from the surface of another planet** — that is the claim of this film; it is solid ([LAV-7] "впервые в мире совершил посадку на поверхность Венеры"; [SID] "the first transmissions from the surface of another planet") [S].

## Sources (short keys)

| Key | Source |
| --- | --- |
| [LAV-7] | NPO Lavochkin (builder), project page "Венера-7" (Russian; read in full via curl): https://www.laspace.ru/ru/activities/projects/venera-7/ . Masses, Ti hull, 180 atm crush design, insulation, **2.8 m² reefed conical chute of steklonitron in 4 layers**, 55 km / 0.7 atm chute, touchdown **08:34:10 (Moscow)**, 53 min total, ~20 min from the surface, 14 → 26 m/s jump, 16 m/s impact, ~30× signal drop, **90 ± 15 atm, 475 ± 20 °C**. **Primary source for this file.** |
| [LAV-4] | NPO Lavochkin, "Венера-4" page (3MV/V-67 bus and the first-generation descent capsule: Ø 103 cm, two compartments, entry logic) (read): https://www.laspace.ru/ru/activities/projects/venera-4/ |
| [LAV-5] | NPO Lavochkin, "Венера-5" page (V-69 capsule changes, chute areas) (read): https://www.laspace.ru/ru/activities/projects/venera-5/ |
| [SID] | A. Siddiqi, *Beyond Earth*, NASA SP-2018-4041, entry 118 "Venera 7" (PDF text read): https://www.nasa.gov/wp-content/uploads/2018/09/beyond-earth-tagged.pdf |
| [ML] | Don P. Mitchell, "Plumbing the Atmosphere of Venus" (Venera 4–8; Venera 7 section read in full): http://mentallandscape.com/V_Lavochkin1.htm . Reefing cord that melts at 200 °C, "glass nitron", −8 °C precool, Doppler story (13 min / 19 min), **17 m/s**, signal at **3 %** for **23 min**, 922 MHz FSK at 1 bit/s, temperature codes 457/474 °C, 5° S 351° E, wind < 2.5 m/s, soil bearing ≤ 80 kg/cm². |
| Not reached | NSSDC Master Catalog 1970-060A (returned "An error has occurred" on 01/12/2026). Avduevsky, Marov et al. 1971 (*J. Atmos. Sci.* 28, 263, "Soft landing of Venera 7 on the Venus surface and preliminary results") — not opened; its numbers are quoted here only through [LAV-7]/[SID]/[ML]. |

## 0. Geometry frame and build sheet

### 0a. Axes (MODEL; no Soviet body-frame drawing was found)

- **Stack frame (cruise)**: three.js **+Y** = from the bus engine nozzle (−Y) up through the cylindrical pressurised bus to the **descent capsule at the top (+Y)**. The capsule sat "в головной части" of the craft, held to the bus by **tension straps** (стяжные ленты) [LAV-4] [S] (Venera 4 design, carried over [E]).
- **Lander frame**: origin at the capsule centre; **+Y = up** in parachute descent = **parachute compartment / antenna end**; −Y = the heavy, thickly-insulated **lower hemisphere** (windward in entry; insulation of the lower hemisphere is fibreglass plastic, upper is glass-wool in glass honeycomb [LAV-7] [S]). The **shock absorber** (амортизационное устройство) is at −Y (bottom) [S existence, MODEL position].
- Bus: solar panels on ±X, HGA dish facing −Y-ish (Earth) in cruise (MODEL).

### 0b. Descent capsule (lander) — build sheet

| Part | Value | Tag / source |
| --- | --- | --- |
| Shape | "**more egg-shaped** than previous models" | [S] [ML] |
| Size | **no Venera 7 dimension found.** The first-generation capsule (Venera 4) was "close to a sphere of **103 cm** diameter" [LAV-4] [S]. **MODEL: 1.0 m wide × 1.1 m tall egg** (≈ Venera 4 size; mass +80 % but the hull got thicker, not much bigger) | MODEL ([S] for the V-4 value) |
| Pressure hull | **titanium** (instead of AMg-6 aluminium–magnesium alloy on Venera 4–6), **spherical** inner hull, designed for **180 atm crush pressure** (spec. 150 atm, 540 °C) | [S] [LAV-7], [ML]; "150–180 atm" [SID] |
| Insulation | lower hemisphere: **стеклопластик (fibreglass plastic)**; upper hemisphere: **glass wool filling glass-honeycomb cells** | [S] [LAV-7] |
| Outer heat shield | **not described for V-7**. Venera 4: ablative ("sublimating") outer heat shield + multilayer insulation of glass-textolite honeycomb with asbestos-textolite layers [LAV-4] [S]; MODEL: same family, dark outer coat on the lower hemisphere | [E] |
| Shock absorber | an **impact-damping device** to cut landing g-loads | [S] [LAV-7] |
| Parachute compartment (upper part) | Venera 4 layout: capsule = **instrument compartment + parachute compartment**; parachute compartment also holds the **decimetre transmitter antenna and radar-altimeter antenna**, lid-ejection and chute systems; antennas open when the chute opens | [S] [LAV-4] (V-4 analogue) |
| Antenna | **hemispherical spiral (helical) antenna**, egg-shaped pattern aimed at the **zenith** (Earth was high in the sky at the night-side site) | [S] [ML] |
| Radar altimeter | new, for **25 → 1 km**; results never reported (commutator failure) | [S] [LAV-7], [ML] |
| Battery | **lead–zinc** (replacing NiCd), charged from the bus solar panels **15 days before arrival** | [S] [LAV-7]; [SID] says charging began **12 Dec 1970** [!] (charging vs final top-up; minor) |
| Pre-cooling | capsule cooled to **−8 °C** before separation | [S] [ML] |
| Instruments | **ITD** temperature & pressure; **GS-4** gamma-ray spectrometer; **DOU-1M** max-deceleration meter; (radar altimeter) | [S] [LAV-7], [SID] |
| Radio | **922 MHz**, **1 bit/s**, FSK (two tones ~**45 Hz** apart) | [S] [ML] |

### 0c. Parachute

| Item | Value | Tag / source |
| --- | --- | --- |
| System | **single-stage**, **reefed**, **conical** canopy, area **2.8 m²** (the dense air let them drop the two-stage system) | [S] [LAV-7] |
| Fabric | **стеклонитрон ("glass-nitron")**, **4 layers** of cloth for strength; after the nitron burned out, the canopy became porous by design | [S] [LAV-7], [ML] |
| Reefing | a cord around the risers kept the mouth closed ("like a goblet") for a fast fall; designed to **melt at 200 °C** and let the chute open fully | [S] [ML] |
| Deploy | **≈ 55 km**, outside pressure **≈ 0.7 atm** [LAV-7]; "**60 km**, at 200 m/s" [SID] [!] → **use "khoảng 55–60 km"** | [S] |
| Size check | a 2.8 m² cone → if circular, Ø = 2√(2.8/π) = **1.89 m** [D] (MODEL for the canopy mesh; the true cone geometry is unknown) |
| Venera 4/5 comparison | Venera 4: drogue 2.2 m² + main 55 m² [LAV-4]; Venera 5/6: 1.9 m² + 12 m² [LAV-5] [S] |

### 0d. Bus (orbital compartment) — build sheet

| Part | Value | Tag / source |
| --- | --- | --- |
| Heritage | V-70 = development of Venera 4/5/6 (3MV / V-67 bus) | [S] [LAV-7] |
| Body | **pressurised cylinder** with radio, attitude control ("Chayka-V"), thermal control, batteries; unpressurised **engine compartment** at the tail with a **~200 kgf (≈ 2 kN)** gimballed engine (N₂O₄ / UDMH) | [S] [LAV-4] (V-4 analogue) |
| Solar panels | **two** deployable panels, **2.4 m² total** (Venera 4) | [S] [LAV-4] analogue |
| HGA | parabolic, **≈ 2.3 m**, rigid centre (with the thermal-control radiator built into it) + **umbrella mesh** outer part (Venera 4) | [S] [LAV-4] analogue |
| Science on the bus | **only KS-18-4M** cosmic-particle counter (all else stripped to save mass) | [S] [LAV-7], [SID] |
| Bus length / span | **not found → MODEL**: body ≈ 1.1 m diameter, stack ≈ 3.5 m tall incl. capsule, panel span ≈ 4 m (common secondary figures for the 3MV family [E]) | MODEL |

## 1. Masses

| Item | Value | Source |
| --- | --- | --- |
| Whole spacecraft | **1,180 kg** (50 kg over Venera 5/6; needed the modified **NVL** upper stage with **+140 kg** propellant) | [S] [LAV-7], [SID], [ML] |
| Descent capsule | **[!] 500 kg** [LAV-7]; **490 kg** [SID]; "over 490 kg" [ML]. **Use ≈ 500 kg** on screen (builder) | [S] |
| Capsule mass growth | **≈ +100 kg** vs. Venera 5/6 capsules (410 kg [LAV-5]) | [S] [LAV-7]; [D] 500 − 410 = 90 kg ✓ |
| Bus (by subtraction) | 1,180 − 500 = **680 kg** [D] |

## 2. Launch and cruise

| Item | Value | Source |
| --- | --- | --- |
| Launch | **17 Aug 1970, 05:38:22 UT**, Molniya-M + Blok NVL (8K78M), Baikonur Site 31/6; launched with a **2.5 s delay** | [S] [SID], [LAV-7] |
| Twin | launched **22 Aug 1970** (05:06:08 UT [SID]); NVL stage failure, stranded in Earth orbit as **Kosmos-359** | [S] [SID], [LAV-7] |
| Star-sensor corrections | **27 and 30 Sep** attempts failed (sensor did not lock on Sirius) | [S] [LAV-7] |
| Corrections (Sun-referenced) | **2 Oct** and **17 Nov 1970** | [S] [LAV-7], [SID] |
| Communication sessions | **124** in 4 months | [S] [LAV-7] |
| Flight time | **120 days** | [S] [LAV-7] |

## 3. Arrival and descent, 15 December 1970 (the film's spine)

| Item | Value | Source |
| --- | --- | --- |
| Separation | **04:58:38 UT** (lander separated and entered at **135 km**, **11.5 km/s**) [SID]; Lavochkin: separation happened at entry | [S] |
| Braking | 11.5 km/s → **200 m/s**; **peak load up to 350 g** | [S] [LAV-7], [SID] |
| Chute deploy | **04:59:10 UT** [SID] at ~60 km / 200 m/s [SID]; ~55 km, 0.7 atm [LAV-7] [!] | [S] |
| Fault | **telemetry commutator failed** at entry → only **ambient temperature** was sent for the whole descent and on the surface | [S] [LAV-7], [ML] |
| Descent profile | **13 min**: descent slows sharply (reefing released) [ML]; **19 min**: descent rate suddenly increases and keeps increasing for minutes, with oscillation → chute probably **tearing**, capsule swooping [ML]; Lavochkin: a jump in descent rate **from 14 to 26 m/s** in mid-descent; "probable cause: spontaneous firing of a **pyro pin from static electricity** and **shooting-off of parachute risers (стренги)**" [LAV-7]; a few minutes before landing, free fall — chute collapsed in turbulence [ML] | [S] |
| **[!] Cause of the chute trouble** | tearing/collapse of the canopy [ML], [SID] ("possible that the parachute tore and ultimately collapsed") vs. **riser shoot-off by a static-triggered pyro** [LAV-7]. **On screen: "dù bị hỏng giữa chừng"** — don't pick a mechanism |
| **Touchdown** | **05:34:10 UT** [SID] = **08:34:10 Moscow time** [LAV-7] [D: MSK = UTC+3] ✓ | [S] |
| Impact speed | **[!] 16 m/s** [LAV-7]; **17 m/s** [ML], [SID]. **Use "16–17 m/s (≈ 60 km/h)"** [D: 16.5 × 3.6 = 59] | [S] |
| Descent duration | chute → touchdown 04:59:10 → 05:34:10 = **35 min** [D]; "35-minute descent" [ML] ✓ | [S]/[D] |
| Where | night side, **≈ 2,000 km from the morning terminator** | [S] [LAV-7], [SID] |
| Site | **5° S, 351° E** [ML], [SID]; [SID] names it "Tinatin Planitia" | [S] |

**Derived timeline (UT)** [D]:
- **04:58:38** separation / entry at 135 km, 11.5 km/s.
- **04:59:10** (32 s later) chute out at 55–60 km, ~200 m/s.
- **≈ 05:12** reefing cord melts (13 min) → slow-down.
- **≈ 05:18** (19 min) descent rate jumps 14 → 26 m/s, oscillation (tearing).
- **≈ 05:31** free fall (chute collapsed) [E: "a few minutes before landing"].
- **05:34:10** impact at 16–17 m/s.
- **05:34:10 → ≈ 05:57:08** faint surface signal for **22 min 58 s** [D: 05:34:10 + 22:58].
These are spacecraft-event times as given by [SID]/[LAV-7]; light time Venus → Earth was a few minutes [E], and the sources do not say whether 05:34:10 is the event or Earth-received time. **[!]** → on screen give the date and "≈ 05:34 UTC" only.

## 4. The surface signal ("found later on tape")

| Item | Value | Source |
| --- | --- | --- |
| At first | transmissions "appeared to have ended at the moment of landing"; the capsule was believed destroyed | [S] [SID], [ML] |
| Later processing | computer processing of the recorded signal found **22 min 58 s** of data from the surface [SID]; "remained at 3 percent for 23 minutes before ending" [ML]; "about 20 minutes from the surface" and "**53 minutes**" of transmission in total [LAV-7] | [S] |
| **[!] Duration** | 22 min 58 s [SID] / 23 min [ML] / "около 20 минут" [LAV-7]. **Use "23 phút"** |
| **[!] Total transmission** | [LAV-7] 53 min total; [D] 35 min descent + 23 min surface = **58 min**. Unresolved (could be from transmitter-on, or a rounded "about 20 min") → don't show a total |
| Signal level | at impact the signal **dropped to ~3 %** of its strength, came back to full for **about a second**, then stayed at 3 % [ML]; Lavochkin: signal/noise fell "**almost 30 times**" at landing [LAV-7] → 1/30 ≈ **3.3 %** [D] ✓ | [S] |
| Interpretation | capsule **bounced and tipped over** (antenna no longer pointing at Earth) — "came to rest at an estimated 50° angle" [ML]; "wind or tipping over" [LAV-7]; "tipped over on its side" [SID] | [S] (interpretation, not a measurement) |
| Link | 922 MHz, 1 bit/s FSK received by Soviet stations (Yevpatoria [E]) | [S] [ML] |

## 5. Results (temperature and pressure)

| Item | Value | Source |
| --- | --- | --- |
| Measured | **only temperature** (commutator fault): from **25 °C to 475 °C** over descent + surface | [S] [LAV-7] |
| Telemetry ambiguity | reported surface temperature **flipped between adjacent codes for 457 °C and 474 °C** | [S] [ML] |
| Pressure | **not measured directly**; computed from the adiabatic temperature profile + hydrostatic equilibrium + gas law + Doppler-derived altitudes + earlier Venera data | [S] [LAV-7] |
| **Surface result (published)** | **T = 475 ± 20 °C**, **p = 90 ± 15 atm** | [S] [LAV-7], [SID] ("475 ± 20 °C", "90 ± 15 atmospheres") |
| Ranges [D] | T: **455–495 °C** (728–768 K); p: **75–105 atm** = 7.6–10.6 MPa [D: × 0.101325] |
| Pre-flight estimate | from Venera 5/6 extrapolation: **T = 500 °C, p = 100 atm** at mean surface | [S] [LAV-7] |
| Wind | at the surface **< 2.5 m/s** (Doppler) [ML]; design wind 1.5 m/s [LAV-7] | [S] |
| Soil | surviving a 17 m/s impact → bearing strength ≤ **80 kg/cm²** (≈ volcanic tuff) | [S] [ML] |
| Modern comparison | Venera 13 (1982): 462 °C, 88.7 atm at +1.9 km (see venera13-shared/FACTS.md) — consistent [S there] |

## 6. Physics a film can animate

- **Entry**: 11.5 km/s → 200 m/s in tens of seconds; peak **350 g** [S]. Energy per kg = ½ × 11,500² = **66 MJ/kg** [D] → for 500 kg, **33 GJ** shed as heat/shock in under a minute [D].
- **Pressure on the hull at the surface**: 90 atm = 9.1 MPa [D]; design crush **180 atm** → **2× margin** [D]. Force on one hemisphere of a 0.9 m Ti sphere (MODEL Ø): 9.1 × 10⁶ × π × 0.45² = **5.8 MN ≈ 590 tf** [D, MODEL diameter] — use only as "hàng trăm tấn" with the [D]/MODEL note.
- **Chute**: reefed (small, fast) → at 200 °C opens fully (slow) → tears (faster, swinging) → collapses (free fall) → 16–17 m/s impact. Terminal speed check under a 2.8 m² canopy at the surface: v = √(2mg/(ρ·Cd·A)), m = 500 kg, g = 8.87 m/s², ρ ≈ 65 kg/m³ [E], Cd 0.8 [E], A = 2.8 m² → √(8,870 / 145.6) = **≈ 8 m/s** [D]; so 16–17 m/s confirms the chute was not working at the end [D].
- **Free fall check** on the bare capsule (A = π·0.5² = 0.785 m², Cd 1 [E]): v ≈ √(2·500·8.87/(65·1·0.785)) = **≈ 13 m/s** [D] — the same order as the 16–17 m/s measured. (Model, not a fact.)
- **Signal**: −15 dB (3 %) step at impact [D: 10·log₁₀(0.03) = −15.2 dB]; 1 bit/s.

## 7. Vietnamese one-liners (on-screen captions)

1. **"15/12/1970: Venera 7 trở thành tàu đầu tiên hạ cánh mềm xuống một hành tinh khác."** ([LAV-7], [SID] [S])
2. **"Khoang đổ bộ nặng khoảng 500 kg, vỏ titan chịu được 180 lần áp suất khí quyển Trái Đất."** ([LAV-7] [S])
3. **"Lao vào khí quyển Sao Kim ở 11,5 km/giây; lực hãm lên tới 350 g."** ([SID], [LAV-7] [S])
4. **"Chiếc dù chỉ 2,8 m², dệt bằng sợi thủy tinh chịu nhiệt, buộc túm lại để rơi nhanh qua tầng khí nóng."** ([LAV-7], [ML] [S])
5. **"Ở 200 °C, dây buộc chảy ra và dù bung hết cỡ."** ([ML] [S])
6. **"Giữa chừng, dù hỏng: tốc độ rơi nhảy từ 14 lên 26 m/giây."** ([LAV-7] [S])
7. **"05:34 UTC: va xuống mặt đất ở khoảng 16–17 m/giây — tín hiệu gần như tắt."** ([SID], [LAV-7], [ML] [S])
8. **"Nhiều tuần sau, xử lý lại băng ghi, các nhà khoa học tìm thấy một tín hiệu yếu kéo dài 23 phút."** ([SID], [ML] [S]; "nhiều tuần" is [E] → safer: **"Khi xử lý lại băng ghi…"**)
9. **"Tín hiệu chỉ còn 3% — có lẽ con tàu đã nảy lên rồi nằm nghiêng."** ([ML] [S])
10. **"Nó chỉ đo được nhiệt độ: khoảng 475 °C, đủ nóng để chảy chì."** ([LAV-7] [S]; lead melts at 327 °C [E, standard])
11. **"Từ đó tính ra áp suất bề mặt: khoảng 90 lần Trái Đất."** ([LAV-7], [SID] [S])
12. *(spare)* **"Lần đầu tiên, con người nhận dữ liệu từ bề mặt một hành tinh khác."** ([SID] [S])

## 8. Uncertainties / do not claim

- **No Venera 7 dimensions** were found (capsule diameter, bus length, panel span). Use Venera 4 values as labelled analogues (Ø 103 cm capsule, 2.4 m² panels, 2.3 m HGA) or MODEL.
- **Capsule mass** 500 kg (Lavochkin) vs 490 kg (Siddiqi, Mitchell).
- **Chute deploy altitude** 55 km (Lavochkin) vs 60 km (Siddiqi).
- **Impact speed** 16 m/s (Lavochkin) vs 17 m/s (Mitchell, Siddiqi).
- **Surface signal** 22 min 58 s / 23 min / "~20 min"; Lavochkin's 53-min total does not add up with a 35-min descent + 23 min.
- **Why the chute failed**: tearing/collapse (Mitchell, Siddiqi) vs static-fired pyro shooting off risers (Lavochkin). Show "dù hỏng", not a cause.
- **Tipped over at ~50°** is an inference from signal strength, not a measurement.
- **475 °C / 90 atm are not direct measurements of both**: T was measured (with a coding ambiguity 457/474 °C), p was **calculated**. Always say "tính ra" for pressure. Give ranges when space allows: **475 ± 20 °C, 90 ± 15 atm**.
- Whether 05:34:10 UT is spacecraft-event or Earth-received time is not stated.
- "First soft landing on another planet": **yes** (Venera 7, 1970). Do not say "first landing" without "mềm"/"có dữ liệu" — Venera 3 (1966) impacted Venus without data, and Mars 2 (Nov 1971) crashed on Mars; Mars 3 (2 Dec 1971) was the first soft landing on Mars, a year later [E, general knowledge].
- No map of Vietnam is needed; if a world map of the Soviet tracking network or of Earth appears, any depiction of Vietnam must show and label **Hoàng Sa** and **Trường Sa**.
