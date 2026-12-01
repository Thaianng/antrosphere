# VENERA EVOLUTION 1961–1984 (Venera 1 → Vega 2) — FACTS (interactive "evolution" page)

Research date 01/12/2026. Same tagging as `venera7-shared/FACTS.md` and `venera13-shared/FACTS.md`:
**[S]** sourced (read in the source this session), **[S\*]** sourced in a sibling FACTS file (read in full in the session that wrote that file, 01/12/2026; numbers reused, not re-read here), **[D]** derived (my arithmetic, working shown), **[E]** estimate, secondary source, or a fetch-summary of a tertiary page (reason given), **[!]** sources conflict (all values listed, with the one to use). **MODEL** = no source gives it; modelling choice, never on screen as a fact.
Abbreviations: SA = descent vehicle (спускаемый аппарат: capsule, or for 4V/5VK the 2.4 m entry sphere + lander); PA = lander on the surface; bus = orbital/flyby compartment; Blok L / VL / NVL = Molniya 4th (escape) stage generations; Blok D-1 = Proton escape stage; MSK = Moscow time = UTC+3 (no summer time before 1981; Oct–Mar after) [E, standard]; UT = UTC.
Scope: every Soviet launch aimed at Venus 1961–1984 (29), plus one excluded test (Kosmos 21). Twins of Venera 7 and 13 are covered in depth in the sibling files; this file links the generations.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [SID] | A. Siddiqi, *Beyond Earth: A Chronicle of Deep Space Exploration 1958–2016*, NASA SP-2018-4041 (PDF downloaded and text-extracted this session; every Soviet Venus entry read): https://www.nasa.gov/wp-content/uploads/2018/09/beyond-earth-tagged.pdf . **Primary source for the launch table** (dates, UT times, spacecraft numbers, failure causes). |
| [TASS66] | TASS/Pravda, 6 Mar 1966, on Venera 3 (NASA translation TT F-10,099 / NTRS 19660022598): https://ntrs.nasa.gov/api/citations/19660022598/downloads/19660022598.pdf — descent capsule powered by **chemical batteries**; solar panels on the **orbital compartment** (bus) |
| [NSSDC-15] | NASA PDS/NSSDC spacecraft description of Venera 15/16 (fetch, 01/12/2026): "a 5 m long cylinder with a 6 m diameter, 1.4 m tall parabolic dish antenna for the synthetic aperture radar at one end … A 1 meter diameter parabolic dish antenna for the radio altimeter was also located at this end"; "The electrical axis of the synthetic aperture radar deviated from the spacecraft axis by 10 degrees": https://search-pdsppi.igpp.ucla.edu/mission/VENERA_15_AND_16/V16 |
| [ML-OKB1] | Don P. Mitchell, "Inventing the Interplanetary Probe" (1VA, 2MV, 3MV, Zond 1, Venera 2/3; read in full): http://mentallandscape.com/V_OKB1.htm |
| [ML-L1] | Mitchell, "Plumbing the Atmosphere of Venus" (Venera 4–8; read in full): http://mentallandscape.com/V_Lavochkin1.htm |
| [ML-L2] | Mitchell, "First Pictures of the Surface of Venus" (4V bus, Venera 9/10; read in full): http://mentallandscape.com/V_Lavochkin2.htm |
| [ML-11] | Mitchell, "Drilling into the Surface of Venus" (Venera 11–14; read in full): http://mentallandscape.com/V_Venera11.htm |
| [ML-VEGA] | Mitchell, "The Venus-Halley Missions" (Vega landers + aerostats; read in full): http://mentallandscape.com/V_Vega.htm |
| [RSW-7] | A. Zak, RussianSpaceWeb "Venera-7" page (history of Venera 4–6 design pressures and the V-70 redesign; read via fetch summary with quotes): https://www.russianspaceweb.com/venera7.html |
| [V7F] | `c:\space_web\teardown\venera7-shared\FACTS.md` — carries **[LAV-4] [LAV-5] [LAV-7]** (NPO Lavochkin pages, read in full there) and [SID]/[ML] for Venera 7. Tag [S\*]. |
| [V13F] | `c:\space_web\teardown\venera13-shared\FACTS.md` — carries **[LAV-910] [LAV-1112] [LAV-1314]**, [PK], [NTRS-V], [HABR] for the 4V family. Tag [S\*]. |
| [RUW-4], [RUW-5], [RUW-8] | Russian Wikipedia "Венера-4", "Венера-5", "Венера-8" (fetch summaries with quotes; unsourced inline → **[E]**): https://ru.wikipedia.org/wiki/Венера-4 , …/Венера-5 , …/Венера-8 |
| [ENW-4], [ENW-K482], [ENW-15], [ENW-VEGA] | English Wikipedia "Venera 4", "Kosmos 482", "Venera 15", "Vega program" (fetch summaries; **[E]**) |
| Not reached | **NPO Lavochkin project pages** (laspace.ru) — this session's fetchers rejected the site's certificate chain ("self signed certificate in certificate chain"); Wayback copies returned HTTP 429 / blocked. Lavochkin numbers appear here only through [V7F]/[V13F] ([S\*]). **NSSDC Master Catalog** (error page on 01/12/2026, per sibling files). Mitchell's Venera 15/16 page (`V_Venera15.htm` → 404). Avduevsky/Marov primary papers — not opened. |

## 0. Generations at a glance (the spine of the page)

| Gen | Bus / SA code | Flights | Lander concept | Design limit (outside) | What actually happened |
| --- | --- | --- | --- | --- | --- |
| 1 | **1VA** (OKB-1) | 1961 ×2 | no lander; whole craft to impact + pennant globe | — | Blok L failure; Venera 1 lost contact (thermal) |
| 2 | **2MV-1 / 2MV-2** | 1962 ×3 | 0.9 m sphere, 350–370 kg, 3-stage chute, ammonia cooling, floats | ~1.5–5 atm, 57–77 °C (3MV, likely same family) [S ML-OKB1] | all 3 stranded by Blok L |
| 3 | **3MV-1A / 3MV-1 / 3MV-3 / 3MV-4** | 1964 ×3, 1965 ×3 | 0.9 m sphere, 285–337 kg, chemical batteries (solar panels on the bus only [!]), gamma & wave-motion sensors | 1.5–5 atm, 57–77 °C | Zond 1 & Venera 2/3 died en route (leak, overheating); Venera 3 capsule hit Venus dead |
| 4 | **V-67** (1V, Lavochkin) | 1967 ×2 | Ø 1.03 m two-compartment capsule, 383 kg, 2.2 + 55 m² chutes | **10 atm expected / ~18–25 atm hull** [!] | Venera 4: first data from inside Venus's air; silent at ~23–28 km |
| 5 | **V-69** (2V) | 1969 ×2 | same shell, strengthened, 405–410 kg, 1.9 + 12 m² chutes | **25 atm**, 450 g | Venera 5/6 crushed at ~27 atm, ~18–22 km |
| 6 | **V-70** (3V) | 1970 ×2 | Ti spherical hull, egg-shaped, ~490–500 kg, single 2.8 m² reefed chute | **180 atm** | Venera 7: first soft landing, 23 min faint signal |
| 7 | **V-72** (3V) | 1972 ×2 | thinner Ti hull, 495 kg, heat accumulators, ejectable 2nd antenna, photometers | **105 atm, 493 °C** | Venera 8: dayside landing, 50 min 11 s |
| 8 | **4V-1** (Proton era) | 1975 ×2, 1978 ×2 | 2.4 m entry sphere around a 660–750 kg lander: Ti 0.8 m sphere, drag plate, crush ring, cameras | **10 MPa ≈ 99 atm** | Venera 9/10 first images (one cap stuck each); 11/12 all caps + drill failed |
| 9 | **4V-1M** | 1981 ×2 | same, 760 kg, toothed ring, colour cameras, working drill | 10 MPa class | Venera 13/14: colour panoramas, soil XRF; 127 / 57 min |
| 10 | **4V-2** | 1983 ×2 | **no lander** — side-looking radar in its place | — | Venera 15/16 mapped the north from orbit |
| 11 | **5VK** (Vega) | 1984 ×2 | 4V-1M-type lander (750 kg) + **balloon** in the 2.4 m sphere; then Halley | 10 MPa class | both landed (night side); balloons flew 46 h |

## 1. Every launch toward Venus 1961–1984

Times are launch UT [S SID]. "Fix" = what the sources say changed afterwards; "not stated" means none of the sources read ties a specific fix to that failure.

| # | Date (UT) | Name / designation | Bus | Outcome | Failure point | Cause (as determined) | Fix on the next craft |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 4 Feb 1961 01:18:04 | "Tyazhely Sputnik" (Sputnik 7) / **1VA No. 1** | 1VA | stranded in parking orbit, re-entered 26 Feb | **Blok L** never fired | **PT-200 DC transformer** for the Blok L guidance power "not designed for work in vacuum" [S SID] | (Blok L issue; specific fix not stated) |
| 2 | 12 Feb 1961 00:34:38 | **Venera 1** / 1VA No. 2 | 1VA | first probe sent to another planet; contact lost after 17 Feb; passed Venus 19–20 May at ~100,000 km | in cruise (comms) | **thermal shutters failed** → overheating; the **unpressurised Sun sensor** of the constant-solar-orientation system overheated, orientation lost; craft shut its radio for 5 days [S SID, ML-OKB1] | **2MV**: Sun/Earth/star trackers moved **inside the pressurised hull behind a quartz dome**; motorised shutters replaced by **hemispherical radiators** (40 layers of coloured terylene + aluminium powder) [S ML-OKB1] |
| 3 | 25 Aug 1962 02:56:06 | (Sputnik 19 [E Western name]) / **2MV-1 No. 3** | 2MV | stranded, decayed after 3 days | **Blok L** cut off after **45 s of 240 s** | stage set **tumbling** before ignition by asymmetric firing of solid ullage/stabilising motors [S SID] | not stated |
| 4 | 1 Sep 1962 02:12:33 | (Sputnik 20 [E]) / **2MV-1 No. 4** | 2MV | stranded, decayed in 5 days | **Blok L** did not ignite | **fuel valve** to the S1.5400 chamber never opened [S SID] | not stated |
| 5 | 12 Sep 1962 00:59:13 | (Sputnik 21 [E]) / **2MV-2 No. 1** (flyby) | 2MV | stranded, re-entered in 2 days | **Blok L** fired **0.8 s** | third stage (Blok I) shut down violently at T+531 s → tumble → bubbles in tanks [S SID] | not stated |
| — | 11 Nov 1963 06:23:34 | Kosmos 21 / 3MV-1A No. 2 | 3MV | **excluded**: [SID] objective "deep space and return to Earth"; [ML-OKB1] "simulated Mars mission" | Blok L | — | — |
| 6 | 19 Feb 1964 05:47:40 | (no name) / **3MV-1A No. 4A** test toward Venus | 3MV | no orbit | **3rd stage** exploded | LOX leak through valve B4311-O seal froze propellant in the main pipeline on the pad → cracked pipe [S SID] | not stated |
| 7 | 27 Mar 1964 03:24:43 | **Kosmos 27** / 3MV-1 No. 5 | 3MV | stranded, burned up next day | **Blok L** uncontrollable | power-supply circuit of the attitude-control valves failed; "a **design error** rather than … quality control" [S SID] | not stated |
| 8 | 2 Apr 1964 02:42:40 | **Zond 1** / 3MV-1 No. 4 | 3MV | left Earth; bus depressurised; last contact **25 May** [SID] (Mitchell: telemetry to 16 May, 30 May correction failed [!]); passed Venus 19 Jul at ~110,000 km [SID] / 100,000 km [ML-OKB1] | in cruise | glass/quartz cover of a **Sun-star sensor cracked** → leak; radios switched on in the thin gas → **corona discharge** shorted the transmitters; ran on the **lander's** transmitters; 2nd correction 20 m/s short [S SID, ML-OKB1] | not stated (3MV changes listed by [ML-OKB1] — extra redundancy in attitude control and transmitters — were planned before Zond 1) |
| 9 | 12 Nov 1965 04:46 | **Venera 2** / 3MV-4 No. 4 (photo flyby) | 3MV | flew by at ~24,000 km on 27 Feb 1966; never sent its data | in cruise / at encounter | **40 thermal radiator elements** malfunctioned → gas temperature rose, receivers/decoders failed, solar panels overheated [S SID]; "radiator domes painted incorrectly" (one report) [S ML-OKB1] | Lavochkin (from late 1965): **thermal-vacuum chamber** (Jan 1967); thermal control simplified, **HGA dish used as the radiator**, gas piped behind it [S ML-L1] |
| 10 | 16 Nov 1965 04:13 | **Venera 3** / 3MV-3 No. 1 | 3MV | contact lost **16 Feb 1966**; capsule hit Venus **06:56:26 UT 1 Mar 1966** — first object to reach another planet; **no data** | bus died before arrival | same **overheating** as Venera 2 [S SID] | as above; plus a **500 g centrifuge** — its first test of a descent module "almost completely" destroyed the internals → earlier capsules "probably had no chance" [S ML-L1] |
| 11 | 23 Nov 1965 03:14 | **Kosmos 96** / 3MV-4 No. 6 | 3MV | stranded, decayed 9 Dec | **3rd stage** chamber exploded (fuel-pipe crack) → Blok L tumbling | [S SID] | not stated |
| 12 | 12 Jun 1967 02:39:45 | **Venera 4** / V-67 (1V No. 310) | V-67 | **first data from inside another planet's atmosphere**; bus and capsule arrived 18 Oct 1967; capsule silent at ~23–28 km [!] | in the atmosphere | design limits far too low (expected ~10 atm), battery ~100 min; crushed **or** battery exhausted (§4) | **V-69**: hull for **25 atm**, smaller chutes to fall faster, wider barometer ranges [S ML-L1, SID] |
| 13 | 17 Jun 1967 02:36:38 | **Kosmos 167** / V-67 (1V No. 311) | V-67 | stranded, re-entered 25 Jun | **Blok VL** did not fire | turbopump **not cooled before ignition** [S SID] | not stated (Blok VL was itself new on Venera 4 [S SID]) |
| 14 | 5 Jan 1969 06:28:08 | **Venera 5** / V-69 (2V No. 330) | V-69 | data for **52.5 min**; lost at **~18 km, 27 atm** | in the atmosphere | hull limit 25 atm exceeded ("probably cracked") [S SID, ML-L1] | **V-70**: titanium spherical hull for **180 atm**, single reefed 2.8 m² chute [S RSW-7, V7F] |
| 15 | 10 Jan 1969 05:51:52 | **Venera 6** / V-69 (2V No. 331) | V-69 | data for **51 min**; lost at ~18 km [SID] / last altimeter-matched level 22 km [ML-L1] [!], **27 atm** | in the atmosphere | as Venera 5 | as above |
| 16 | 17 Aug 1970 05:38:22 | **Venera 7** / V-70 (3V No. 630) | V-70 | **first soft landing on another planet** 15 Dec 1970; 23 min faint signal | commutator failed (temperature only); chute failed mid-descent; landed 16–17 m/s, tipped | [S* V7F] | **V-72**: hull lightened (180 → 105 atm), **ejectable second antenna** against tip-over, upgraded chute, science added [S ML-L1, SID] |
| 17 | 22 Aug 1970 05:06:08 | **Kosmos 359** / V-70 (3V No. 631) | V-70 | stranded, re-entered 6 Nov 1970 | **Blok NVL** late ignition, cut off after **25 s** | sequencer error + **DC transformer** failure in the power supply [S SID] | not stated |
| 18 | 27 Mar 1972 04:15:06 | **Venera 8** / V-72 (3V No. 670) | V-72 | landed 22 Jul 1972 on the **dayside**; **50 min 11 s** on the surface | — (success) | — | photometers proved light reaches the ground → **4V-1 gets cameras** (+ halogen lamps "in case" it was as dim as Venera 8 saw) [S ML-L2] |
| 19 | 31 Mar 1972 04:02:33 | **Kosmos 482** / V-72 (3V No. 671) | V-72 | stuck in an elliptical Earth orbit | **Blok NVL** cut off after **125 s** | **onboard timer** failure [S SID] | not stated. Its 495 kg capsule re-entered **10 May 2025** (~06:24 UT, Indian Ocean per Roscosmos) [E ENW-K482] |
| 20 | 8 Jun 1975 02:38:00 | **Venera 9** / 4V-1 No. 660 | 4V-1 | **first images from the surface of another planet**; first Venus orbiter; 53 min on surface | one **camera cap** did not come off → 180° only | not stated in detail | caps redesigned for 11/12 [S ML-11] |
| 21 | 14 Jun 1975 03:00:31 | **Venera 10** / 4V-1 No. 661 | 4V-1 | 65 min on surface (design 30) | one camera cap stuck again | — | as above; halogen lamps found unnecessary and dropped [S ML-L2] |
| 22 | 9 Sep 1978 03:25:39 | **Venera 11** / 4V-1 No. 360 | 4V-1 | landed 25 Dec 1978; 95 min | **all caps** stuck; soil not delivered to the XRF; PrOP-V failed; lander fans failed en route | a **seal formed** under the caps so pressure could not equalise — "many tons" held them on; soil-transfer **pressure seals leaked**; oscillation/rotation in free fall may have damaged the soil gear [S ML-11, SID] | **4V-1M**: 78 cap-ejection tests at 450 °C, toothed crowns on the landing ring vs spin, new drill VB02 [S* V13F] |
| 23 | 14 Sep 1978 02:25:13 | **Venera 12** / 4V-1 No. 361 | 4V-1 | landed 21 Dec 1978; 110 min | same failures as Venera 11 | same | same |
| 24 | 30 Oct 1981 06:04:22.5 | **Venera 13** / 4V-1M No. 760 | 4V-1M | colour panoramas, drill + XRF; **127 min** | — | — | (last 4V landers before Vega) |
| 25 | 4 Nov 1981 05:31 | **Venera 14** / 4V-1M No. 761 | 4V-1M | 57 min; colour images; soil sample | a cap landed exactly under **PrOP-V** (measured the cap, not soil); bus engine under-performed (−56.4 m/s) | [S SID] | — |
| 26 | 2 Jun 1983 02:38:39 | **Venera 15** / 4V-2 No. 860 | 4V-2 | radar orbiter, orbit 10 Oct 1983 | — | — | — |
| 27 | 7 Jun 1983 02:32 | **Venera 16** / 4V-2 No. 861 | 4V-2 | radar orbiter, orbit 14 Oct 1983 | — | — | — |
| 28 | 15 Dec 1984 09:16:24 | **Vega 1** / 5VK No. 901 | 5VK | landed 11 Jun 1985; balloon 46.5 h | drill/surface programme **started early** in the air | at ~18 km an electrical/mechanical shock jolted the lander (upward 30 m/s), the touchdown sensor triggered [S ML-VEGA]; "spuriously deployed about 15 minutes before reaching the surface" [S SID] | — (last Soviet Venus mission) |
| 29 | 21 Dec 1984 09:13:52 | **Vega 2** / 5VK No. 902 | 5VK | landed 15 Jun 1985; 57 min; soil analysed; balloon 46.5 h | mass spectrometer returned nothing [S SID] | — | — |

**Tally [D]** (29 Venus launches): **10 lost to the launcher or escape stage** (#1, 3, 4, 5, 6, 7, 11, 13, 17, 19); **4 died in cruise or arrived dead** (#2, 8, 9, 10); **3 atmospheric probes that sent data but were crushed or went silent** (#12, 14, 15); **10 landers that returned surface data** (Venera 7–14, Vega 1–2); **2 radar orbiters** (#26–27). Venera 9 and 10 buses were also the first Venus orbiters [S SID].
Name trap: **Zond 1** was a real Venus lander mission renamed to hide the failure [S SID]; **Venera 1** was named retroactively [S SID].

## 2. Build sheets (descent vehicle first, bus note after)

Axes for every sheet (MODEL, as in the sibling files): capsule origin at its geometric centre (3V/1V) or at the ground plane under the landing ring (4V/5VK); **+Y = up during parachute descent** (antenna/chute end); −Y = heat-shield/landing end.

### 2.1 2MV-1 / 3MV capsule (1962–1965; Venera 3 is the one that arrived)

| Item | Value | Tag / source |
| --- | --- | --- |
| Note | Venera 3 was a **3MV-3** (a re-purposed Mars lander bus) [S SID]; **3MV-4** was Venera 2's flyby craft. The brief's "3MV-4 capsule" should read **3MV-3** | [S SID] |
| Shape / size | **sphere, 90 cm** diameter | [S ML-OKB1, SID] |
| Mass | **[!]** 2MV-1: 350 kg / 370 kg [SID]; 3MV-1: 285 kg [SID] / 290 kg [SID, Zond 1]; Venera 3: **310 kg** [SID] / **337 kg** [ML-OKB1]. Use "≈ 300 kg" | [S] |
| Design environment | "modest pressures of **1.5–5 atm** and temperatures of **57–77 °C**"; designed to **float** and sense wave motion (mercury-level switch) | [S ML-OKB1] |
| Hull / heat shield | "pressurized lander covered by thermal coating" | [S SID]; material MODEL (dark ablative coat) |
| Cooling | **ammonia-based** (Venus) | [S SID, ML-OKB1] |
| Power | **[!]** descent capsule on **chemical batteries** — the only power on descent; the solar panels were on the bus's two wings [S TASS66, SID]. Mitchell alone mentions capsule "solar cells" with no layout [ML-OKB1]; not modelled (no source places them). Earlier rows of this file said "solar cells on the capsule" [S] — withdrawn | [!] |
| Parachute | **three-stage** system designed for Venus | [S ML-OKB1, SID] |
| Electronics | chemical batteries, **two 32-cm (≈ 940 MHz) transmitters**, timer, two crystal oscillators | [S ML-OKB1, TASS66] |
| Model notes | one heat-protective coating over the whole sphere (dark: colour MODEL; no source splits it into a dark lower and a white upper half); hull aluminium alloy MODEL (titanium spheres start with V-70); top hatch boss and the two stub antennas MODEL; pennant globe **70 mm** across; 3-stage chute pack inside under the hatch | MODEL |
| Science (Venera 3 set) | T/p/density sensors (Mikhnevich), gas analysis + conductivity + acidity (Florensky), airglow photometer 0.001–10,000 lux + mercury level (Lebedinsky & Krasnopolsky), gamma counter (Avdyushin) | [S ML-OKB1] |
| Data rate | **not found** | — |
| Sterilised | yes, before launch | [S SID, ML-OKB1] |
| Pennant | **globe-shaped pennant and Soviet seals** inside | [S ML-OKB1] |
| Bus | 3MV: cylinder ~1.1 m, Venera 2 963 kg, Venera 3 960–969 kg [!]; 2MV/Mars 1: 1.1 m × 3.3 m, **4 m span**, **1.7 m dish**, 2.6 m² solar cells; KDU-414 200 kgf engine (1 m long) | [S ML-OKB1, SID] |

### 2.2 V-67 (Venera 4, 1967) — first Lavochkin capsule

| Item | Value | Tag / source |
| --- | --- | --- |
| Shape | "close to a sphere", **two compartments**: instrument compartment (bottom) + parachute compartment with flat lid (top) | [S\* V7F/LAV-4]; "hemispherical capsules with flat lids" [S ML-L1] |
| Size | **Ø 103 cm** [LAV-4]; "1 meter" [ML-L1, SID] | [S\*]/[S] |
| Mass | **[!] 383 kg** [ML-L1, SID]; 377 kg [RUW-4 E]. **Use 383 kg** | [S] |
| Hull | **AMg-6 aluminium–magnesium alloy** (Venera 4–6) | [S\* V7F/LAV-7] |
| Design pressure | **[!]** "designed to withstand around **10 atm**" [RSW-7]; to "work at 425 °C and up to 10 atm", built "with double margin — 20 atm" [RUW-4 E]; "designed to withstand **25 atm**" [ML-L1]; [SID]: V-69 was the change "to survive 25 atm", which implies V-67 was lower. **Use: expected ~10 atm, hull good to ~20 atm** ("thiết kế chịu ~10 atm" on screen, with the [!] note) | [S]/[E] |
| g-load | **300 g** design and flight | [S SID, ML-L1] |
| Heat shield | thick ablative ("sublimating") shield, porous, probably phenolic; multilayer glass-textolite honeycomb with asbestos-textolite | [S ML-L1]; [S\* V7F/LAV-4] |
| Inside | moving **anti-vibration damper**; capsule could **float** | [S ML-L1] |
| Parachutes | lid off at **0.6 atm** → **2.2 m² drogue**, then **55 m² main**; fabric survives ~400 °C | [S ML-L1], [S\* V7F/LAV-4] |
| Antennas | central **helical antenna, 922 MHz**, circularly polarised, pear-shaped pattern to the **zenith**; two **radar-altimeter antennas** that spring out over the sides with the main chute | [S ML-L1] |
| Radio | **1 bit/s**, two transmitters | [S ML-L1] |
| Battery | "100 minutes of battery life" [ML-L1] (type not given for the capsule). **[!]** the NiCd **84 Ah** battery of [RUW-4 E] belonged to the **bus** (orbital compartment), not the capsule — do not label the capsule's battery NiCd | [S]/[!] |
| Science | 2 Pt-wire thermometers (210–730 K, 270–600 K), β-ray densitometer, aneroid barometer **0.13–6.9 atm** [ML-L1] (7.3 atm [SID, RUW-4]) [!], FMCW radar altimeter (770 MHz, one message at 26 ± 1.3 km, ambiguity ~30 km), G-8 + G-10 gas analysers (11 cells) | [S ML-L1, SID] |
| Bus | V-67: 1,106 kg; **~3.5 m** high; 2 panels **2.4 m²**; **2.3 m** HGA (rigid core + umbrella mesh); held the capsule with **heavy straps** + pyros | [S SID, ML-L1], [S\* V7F/LAV-4] |

### 2.3 V-69 (Venera 5/6, 1969)

| Item | Value | Tag / source |
| --- | --- | --- |
| Shell | V-67 shell, strengthened (+**27 kg** structure; bus −14 kg by dropping the magnetometer) | [S SID] |
| Mass | **[!] 410 kg** [SID V5, LAV-5 via V7F]; **405 kg** [SID V6, ML-L1]. Use 405–410 kg | [S] |
| Design limits | **25 atm**; temperature **320 °C** [SID] / **290 °C** [RUW-5 E] [!]; **450 g** (faster 1969 approach) | [S SID, ML-L1] |
| Parachutes | drogue **1.9 m²** + main **12 m²** (was 2.2 + 55) — "to quicken their descent" | [S\* V7F/LAV-5], [S ML-L1] |
| Science | 3 thermometers; **6 barometers** in 3 ranges (0.13–6.6, 0.66–26, 1–39 atm); tuning-fork densitometer 0.5–40 kg/m³; airglow photometer; improved gas analysers; radar altimeter with **3 filters** (~35/25/15 km, ambiguity ~30 km) | [S ML-L1] |
| Radio | 1 bit/s; ~70 temperature + 50 pressure readings at 45 s intervals | [S ML-L1] |
| Shape for the model | same as V-67 (Ø ≈ 1 m sphere-like, flat lid) — MODEL: reuse V-67 mesh, darker heat shield | MODEL |
| Bus | V-69: 1,130 kg [SID] / 1,138 kg [ML-L1] [!]; "virtually identical" to V-67 | [S] |

### 2.4 V-70 (Venera 7, 1970) — see `venera7-shared/FACTS.md`

Summary for the evolution page [S\* V7F unless tagged]: egg-shaped, inner **titanium sphere** (VT-6 alloy, two stamped hemispheres — welding "unworkable" [S RSW-7]); **180 atm** design (spec 150 atm / 540 °C test chamber); mass **500 kg** [LAV-7] / 490 [SID]; lower-hemisphere fibreglass-plastic insulation, upper glass wool in glass honeycomb; **single reefed conical chute, 2.8 m²**, glass-nitron, reefing cord melts at 200 °C; precooled **−8 °C**; hemispherical spiral antenna to zenith; 922 MHz, 1 bit/s; lead–zinc battery; shock absorber; whole craft 1,180 kg. Model dimensions: MODEL 1.0 × 1.1 m egg.

### 2.5 V-72 (Venera 8, 1972)

| Item | Value | Tag / source |
| --- | --- | --- |
| Concept | "the construction of the descent vehicle was almost completely new" (Kryukov, Pravda 5 Aug 1972) | [S SID] |
| Mass | **495 kg** | [S ML-L1, SID] |
| Design limits | **105 atm, 493 °C** (vs V-70's 150 atm / 540 °C test spec) | [S SID]; "100 atm, 300 g" [E ENW-K482] |
| Hull | spherical Ti instrument compartment; wall thinned **25 → 12 mm** and **8.7 → 5.7 mm** (upper part); SA **38.5 kg lighter** than Venera 7 | [E RUW-8] |
| Thermal | **lithium nitrate trihydrate heat accumulators** (melt 30 °C), external sensors jacketed with it; new **honeycomb composite insulation**; cooling conduit from the bus; heat exchanger; circulation fan | [S ML-L1] |
| Parachute | upgraded system [S SID]; drogue + main in a top housing (layout drawing) [S ML-L1]; brake chute opened at **55 km** [E RUW-8]; **area not found** | [S]/[E] |
| Antennas | main **conical spiral** antenna, funnel-shaped pattern (Earth low on the horizon for a dayside site); **ejectable flat-disc secondary antenna** on a cable, spirals on both faces, a **gravity switch** picks the upward face | [S ML-L1] |
| Landing aid | shock-absorbing damper | [S ML-L1] |
| Science | 4 thermometers, 3 aneroid + 1 capacitance barometer, **pulse radar altimeter** (35 readings, 45.5 → 0.9 km), **2 CdS photometers** (IOV-72, 1–10,000 lux), **ammonia analyser** (IAV-72), **GS-4 gamma spectrometer**, DOU-1M accelerometer | [S ML-L1, SID] |
| Sensor layout | small cylinders (photometer, ammonia analyser) emerging from the pressure hull round the rim; second photometer 180° away; the single radar-altimeter antenna next on the rim. Mitchell calls them "red and blue" in a photo of a display model — **flight finish not documented**; the 3D model draws bare metal housings with a glass window on each photometer (MODEL) | [S ML-L1]; colours [!] |
| Touchdown speed | **8.3 m/s** | [E RUW-8] |
| Bus | 1,184 kg whole craft [S SID]; same 3MV-lineage bus | [S] |

### 2.6 4V-1 (Venera 9/10, 1975) — the big change: Proton, 2.4 m entry sphere, lander with drag plate

| Item | Value | Tag / source |
| --- | --- | --- |
| SA (entry sphere) | **2.4 m sphere, 1,560 kg**, two hemispheres; window with thermal-control shutters | [S ML-L2, SID] |
| Lander | **660 kg**, **2.0 m** tall | [S ML-L2, SID]; height [S\* V13F/PK] |
| Pressure hull | **Ti sphere ~80 cm**, bolted sections, **gold-wire gaskets**; designed for **10 MPa** [D: = 98.7 atm] | [S ML-L2], [S\* V13F/LAV-910] |
| Insulation | **12 cm composite honeycomb** + thin outer Ti skin; inner lining (fibreglass/foil, Mitchell's hedge) | [S ML-L2] |
| Heat sink / precool | lithium nitrate trihydrate accumulator + fan; cooled to **−10 °C**; inside reached **60 °C** after an hour on the ground | [S ML-L2] |
| Drag plate | **"2-meter aerodynamic brake"** [ML-L2]; ring plate **2.1 m** [S\* V13F/PK]; use 2.1 m | [S] |
| Top cylinder | holds chutes + some sensors; **helical semi-directional antenna** wound on it (meter band, to the orbiter); cup anemometer on the brake | [S ML-L2] |
| Landing | shock absorbers + **hollow toroidal crush pad** ("thin-walled toroidal shells … deformed", Pravda 1976) | [S ML-L2, SID] |
| Parachutes | at ~65 km: cover off, **pilot/drogue**, a chute pulling off the **upper hemisphere**, a long **drag chute** (250 → 150 → 50 m/s), then at **62 km three main canopies, 180 m² total**; lower hemisphere dropped 4 s later; ~20 min under canopies; chutes released at **50 km**; then **55 min** on the drag plate alone | [S SID, ML-L2] |
| Entry | ~**20°** to the horizon, ~**170 g** [ML-L2]; Venera 10: **168 g**, shock-layer gas >12,000 °C [SID] | [S] |
| Cameras | 2 telephotometers (Selivanov/Gektin) inside the hull, periscopes into **1 cm quartz windows**, each 180° × 40°, **115 × 512 px, 6 bit** + parity [ML-L2] ("128 × 512 × 7 bits" [ML-11]) [!]; pyro-ejected caps; **4 halogen lamps** around the pad | [S] |
| Other science | 2 nephelometers, mass spectrometer, visible/IR photometers, gamma spectrometer, **gamma-ray densitometer** ("paint roller", 36.2 × 4 cm, Cs-137), 5 thermometers, 6 barometers, accelerometer | [S ML-L2, SID] |
| Radio | **2 channels × 256 bit/s** lander → orbiter; orbiter → Earth **3,072 bit/s** | [S ML-L2] |
| Touchdown | **~7 m/s** | [S ML-L2, SID] |
| Bus | 4V core: propellant tank block + KTDU-425A (18.89 kN, throttles to 9.86 kN), toroidal instrument compartment, **2 panels 1.25 × 2.1 m**, **1.6 m HGA**, relay helices on the panel backs; body **2.8 m × 1.1 m**; launch 4,936 / 5,033 kg | [S ML-L2, SID], [S\* V13F] |

### 2.7 4V-1 (Venera 11/12, 1978) — flyby relay, more instruments, all caps fail

| Item | Value | Tag / source |
| --- | --- | --- |
| SA / lander | SA **1,645 kg**, lander **750 kg** [SID V12]; "1600 kilogram landing module" [ML-11] | [S] |
| Changes | flyby bus instead of orbiter (1978 window: 3× arrival energy, poor for orbit) [S ML-11, SID]; **halogen lamps omitted**; many external instruments on the landing ring; outer insulation **KG-25** foam + **PTKV-260** | [S ML-11] |
| Parachutes | **pilot 1.4 m² → upper-hemisphere chute 6 m² → brake chute 24 m²**; released at **46 km** [SID] / 49 km [ML-11] [!]; free fall **52 min 58 s** (V11) / **52 min 11 s** (V12) on the plate "with flaps"; 50 → 8 m/s; descent ~1 h | [S SID, ML-11], [S\* V13F/LAV-1112] |
| Cameras | colour-capable, **252 × 1000 × 10 bit** per camera in 14 min (~3 kbit/s); lander bandwidth **×12** vs Venera 9 | [S ML-11] |
| New science | Groza (lightning, 25 cm loop), Sigma gas chromatograph, mass spectrometer, aerosol XRF, VB01 drill + Arakhis XRF, PrOP-V | [S SID, ML-11] |
| Precool | Venera 12: −12.3 °C nominal, **+5 °C** by entry | [S SID] |

### 2.8 4V-1M (Venera 13/14, 1981) — see `venera13-shared/FACTS.md`

Summary [S\* V13F]: SA 1,643.72 kg; lander 750 [LAV] / 760 kg [ML]; **toothed (sawtooth) crowns** on the landing ring; colour cameras TFZL-077 (clear/R/G/B); drill **VB02** + Arakhis-2 XRF; precool −12.3 °C (V14 −14.5 °C); chute at 62–63.5 km, released ~47 km; touchdown 7.5 m/s; **127 min** (V13) and **57 min** (V14) on the surface; 78 cap tests.

### 2.9 4V-2 (Venera 15/16, 1983) — no lander

| Item | Value | Tag / source |
| --- | --- | --- |
| What replaced the SA | a large **side-looking radar antenna** (Polyus-V SAR) "in place of the descent lander module"; bus **lengthened by 1 m**; **much larger solar batteries** | [S SID] |
| Mass | 5,250 kg (V15), 5,300 kg (V16) | [S SID] |
| Instruments | Polyus-V SAR, Omega-V radiometer, radio occultation, East-German FS-1/4 IR spectrometer, particle detectors | [S SID] |
| Orbit / product | near-polar (87.5°), ~1,000 × 65,000 km, 24 h; mapped **30° N → pole** at **1–2 km** | [S SID] |
| Antenna size | NSSDC: "a **6 m** diameter, **1.4 m** tall parabolic dish antenna for the synthetic aperture radar at one end" + a **1 m** radio-altimeter dish at the same end; SAR electrical axis **10°** off the spacecraft axis [E NSSDC-15]. Wikipedia prints "0.6 m" (typo) [E ENW-15]. Read as a **6 × 1.4 m parabolic-cylinder** reflector [E]; focal length, ribs, back beams, line feed and supports **MODEL** | [E NSSDC-15] |
| For the page | show as a branch ("the lander slot became a radar") — **no descent vehicle** | — |

### 2.10 5VK (Vega 1/2, 1984) — lander + balloon, then Halley

| Item | Value | Tag / source |
| --- | --- | --- |
| SA | **2.4 m** sphere, ~**1,500 kg**, holding lander + aerostat | [S ML-VEGA, SID] |
| Lander | **750 kg**, "a continuation of the highly successful design used since Venera-9" | [S ML-VEGA] |
| Aerodynamic changes | **damping blades underneath** (anti-spin) and a **sleeve just below the aerobrake** to calm turbulence from external instruments | [S ML-VEGA] |
| No cameras | night-side landing → cameras and solar spectrometers removed; ISAV-S spectrometer sits where the cameras were | [S ML-VEGA] |
| ISAV-S pipe | spectrometer and electronics (units S, E) inside the hull where the camera was; the **85 cm** pipe the gas flows through (unit K) is outside, "**extending down to the landing ring**" — the long bar on the 3D model; its run round the axis MODEL | [S ML-VEGA] |
| Entry / descent | **210 g**; supersonic + subsonic chutes, ~10 min in the clouds, main chute released, free fall; ~1 h total | [S ML-VEGA] |
| Science | T/p (0–2, 0–20, 2–110 atm), ISAV-S UV spectrometer (85 cm external tube), ISAV-A, LSA, Malakhit-M, Sigma-3, IFP aerosol XRF, VM-4 hygrometer, BDRP-AM25 soil XRF + drill, GS-15STsV gamma, PrOP-V | [S ML-VEGA, SID] |
| Aerostat stowage | **toroidal compartment on the sphere's cap, around the lander's helical antenna**; helium bottles; **35 m²** chute for filling | [S ML-VEGA] |
| Balloon | **Ø 3.4 m** [ML-VEGA] / 3.54 m [E ENW-VEGA] [!]; Ftorlon (Teflon-type) cloth + film; Kapron tether **13 m**; gondola **1.2 m**, **6.87 kg**; total **21 kg** [ML] / 20.8 kg [SID]; 16 lithium cells, 300 Wh; 4.5 W transmitter, 18 cm band, **1 and 4 bit/s** | [S ML-VEGA, SID] |
| Balloon flight | released at **61 km** [SID]; floated at mean **53 km**, ~**0.5 atm** [ML]; **46–46.5 h**; ~11,600 km (V1) [SID] → ≈ **250 km/h** [D: 11,600 / 46.5] vs "240 km/hour zonal winds" [ML] ✓ | [S]/[D] |
| Bus | 5VK: **four solar panels** [ML-L2], dust shields, steerable camera/spectrometer platform; c. 4,840 kg | [S ML-L2, ML-VEGA, SID] |

## 3. Numbers for charts

### 3.1 Design pressure vs the pressure where it stopped / landed

| Craft | Design (outside) | Reached | Ratio reached / design [D] | Tag |
| --- | --- | --- | --- | --- |
| Venera 3 (3MV) | 1.5–5 atm | ~90 atm (surface; dead on arrival) | ≫ 1 | [S ML-OKB1] |
| Venera 4 | ~10 atm (hull ~20–25) [!] | **18 atm** (est.) [ML-L1] / 22 atm [E ENW-4] / ~15 atm [RSW-7] | 1.8 vs 10 atm | [!] |
| Venera 5 | 25 atm | **27.5 atm** at 18 km [ML-L1] / 27 [SID] | 1.1 | [S] |
| Venera 6 | 25 atm | **27 atm** [SID, ML-L1 text] | 1.08 | [S] |
| Venera 7 | 180 atm | **90 ± 15 atm** (computed) | 0.5 | [S\* V7F] |
| Venera 8 | 105 atm | **90 ± 1.5 atm** | 0.86 | [S SID] |
| Venera 9 | 10 MPa ≈ 98.7 atm [D] | **90 atm**, 455 °C | 0.91 | [S ML-L2] |
| Venera 10 | ≈ 98.7 atm | **91 atm**, 464 °C | 0.92 | [S ML-L2] |
| Venera 11 | ≈ 98.7 atm | **92.6 atm**, 452 °C | 0.94 | [S ML-11] |
| Venera 12 | ≈ 98.7 atm | **93.6 atm**, 468 °C | 0.95 | [S ML-11] |
| Venera 13 | ≈ 98.7 atm | **88.7 atm**, 462 °C | 0.90 | [S\* V13F] |
| Venera 14 | ≈ 98.7 atm | **93.5 atm**, 470 °C | 0.95 | [S SID] |
| Vega 1 | ≈ 98.7 atm (assumed same hull) | **[!] 95 atm, 467 °C** [ML-VEGA] / **93.88 atm, 467 °C** [SID] | 0.95 | [S] |
| Vega 2 | ≈ 98.7 atm | **[!] 91 atm, 461 °C** [ML-VEGA] / **87.11 atm, 462 °C** [SID] | 0.9 | [S] |

Note: 4V "10 MPa" design ≈ 99 atm sits only ~5–10 % above the surface pressures met — the margin came from tests (V13F: cap tests at 450 °C) rather than hull over-design, unlike Venera 7's 2× [D].

### 3.2 Where the signal ended, timing, mass

| Craft | Signal end altitude | Descent time | Surface time | SA (entry) mass | Lander mass | Entry g | Touchdown |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Venera 4 | **[!]** 28 km [SID, RUW-4]; ~26 km [RSW-7]; 23 km [D from ML-L1: 6075 − 6051.8 km radius]; "24.96 km" [E ESA via search snippet only]. **Use "~25 km"** | **93 min** (design battery 100 min) | — | 383 kg | (capsule) | 300 g | dead, ~19° N 36–38° E |
| Venera 5 | **18 km** | **52.5 min** | — | 405–410 kg | — | ≤450 g design | 3° S 18° E |
| Venera 6 | **18 km** [SID] / 22 km [ML-L1 table] [!] | **51 min** | — | 405 kg | — | ≤450 g | 5° S 23° E |
| Venera 7 | surface | **35 min** (chute→ground) | **23 min** (22 min 58 s) | 490–500 kg | — | 350 g | 16–17 m/s |
| Venera 8 | surface | **55 min** [ML-L1, RUW-8]; [D] 52 min from [SID] entry 08:37 → landing 09:29 UT [!] | **50 min 11 s** | 495 kg | — | 335 g | 8.3 m/s [E] |
| Venera 9 | surface | ~**75 min** [D: ~20 min chutes + 55 min free fall] | **53 min** | 1,560 kg | 660 kg | ~170 g | ~7 m/s |
| Venera 10 | surface | ~75 min [D, same profile] | **65 min** | 1,560 kg | 660 kg | 168 g | ~7 m/s |
| Venera 11 | surface | **~1 h** | **95 min** | ~1,645 kg | 750 kg | n/f | ~8 m/s |
| Venera 12 | surface | ~1 h | **110 min** | 1,645 kg | 750 kg | n/f | ~8 m/s |
| Venera 13 | surface | **62 min** | **127 min** | 1,643.72 kg | 750–760 kg | n/f | 7.5 m/s |
| Venera 14 | surface | **~62 min** (63.5 km → ground, 62 min 20 s [S\* V13F]) | **57 min** | ~1,644 kg | 750 kg | n/f | n/f |
| Vega 1 | surface | ~1 h | **[!] 56 min** [SID]; "about 20 minutes" of surface data [ML-VEGA]. **Use 56 min** (transmission), note fewer experiments worked | ~1,500 kg | 750 kg | 210 g | n/f |
| Vega 2 | surface | ~1 h | **57 min** [SID]; 56 min [E ENW-VEGA] | ~1,500 kg | 750 kg | 210 g | n/f |

n/f = not found. **Why surface time ended**: Venera 9/10/11/12 and 13 — the **relay bus flew out of range / reception stopped by command** [S SID, ML-L2, ML-11, V13F], not a measured thermal death. Venera 7 and 8 — direct-to-Earth; ended for unknown reasons (heat assumed) [S\* V7F; SID "before succumbing"].

**Average fall speeds [D]** (good for a "how fast did it sink" chart):
- Venera 4: ~55 → ~25 km in 93 min = 30,000 m / 5,580 s ≈ **5.4 m/s** (55 m² chute).
- Venera 5: 55 → 18 km in 52.5 min = 37,000 / 3,150 ≈ **11.7 m/s** (12 m² chute) — **2× faster**, as intended.
- Venera 7: 55 → 0 km in 35 min = 55,000 / 2,100 ≈ **26 m/s** (2.8 m² reefed chute + failure).
(Start altitudes are approximate: 55 km for Venera 4 is Mitchell's modern-model value [S ML-L1]; 55 km for 5/7 from [RUW-5]/[V7F].)

### 3.3 Arrival / landing times (UT)

Venera 3 impact 06:56:26, 1 Mar 1966 [SID]. Venera 4 SA released 04:34, 18 Oct 1967 [SID]. Venera 5 entry 06:02, 16 May 1969; Venera 6 entry 06:05, 17 May 1969 [SID]. Venera 7 touchdown 05:34:10, 15 Dec 1970 [S\* V7F]. Venera 8 touchdown **09:29** [SID] / 12:32 MSK = **09:32** [E RUW-8] [!], 22 Jul 1972. Venera 9 05:13:07, 22 Oct 1975; Venera 10 05:17:06, 25 Oct 1975 (Earth-received) [SID]. Venera 11 03:24, **25 Dec 1978** (SID prints "15 December", a typo — arrival 25 Dec [ML-11]) [!]. Venera 12 03:30, 21 Dec 1978 [SID]. Venera 13 03:57:21, 1 Mar 1982 [S\* V13F]. Venera 14 07:00:11, **5 Mar 1982** ([SID] prints "3 March" for both separation and landing; arrival 5 Mar [ML-11]; touchdown time [S\* V13F/LAV-1314]) [!]. Vega 1 03:02:54, 11 Jun 1985; Vega 2 03:00:50, 15 Jun 1985 [SID].

### 3.4 Landing sites (for a globe)

Venera 7: 5° S 351° E. Venera 8: 10.7° S 335.25° E. Venera 9: 31.01° N 291.64° E [ML-L2] / 290.64° E [SID] [!]. Venera 10: 15.42° N 291.51° E. Venera 11: 14° S 299° E. Venera 12: 7° S 294° E. Venera 13: 7.5° S 303° E. Venera 14: 13.055° S 310.19° E. Vega 1: **[!]** 8.10° N 175.85° E [ML-VEGA] / 8.1° N 176.7° E [SID]. Vega 2: **[!]** 7.14° S 177.67° E [ML-VEGA] / 7.2° S 179.4° E [SID]. Dead capsules: Venera 4 ~19° N 38° E [ML] / 36° E [SID]; Venera 5 3° S 18° E; Venera 6 5° S 23° E; Venera 3 "−20° to 20° N, 60° to 80° E". All [S].

## 4. The Venera 4 debate (crushed, battery, or altimeter?)

- **What was announced (1967)**: the capsule "continued transmitting until it actually touched the surface" [S SID]; a ministry committee decided to announce a landing [S ML-L1].
- **Why it looked plausible**: the radar altimeter sent its single "**26 km**" message shortly after telemetry began; aerodynamic + Doppler estimates gave **~28 km** of descent — so "26 km above ground → 28 km of fall" seemed to end at the surface; final ~18 atm / 271 °C fitted many pre-flight guesses; the hull was rated well above the final reading [S ML-L1].
- **What was wrong**: the FMCW altimeter has an **integer ambiguity of ~30 km**; telemetry actually began at ~**55 km** ≈ 26 + 30 → the altimeter was right but the ambiguity was mis-resolved [S ML-L1]. [RUW-4] [E]: the 26 km value was later corrected to **61–65 km**.
- **Mariner 5** (one day later) + radar → surface ~**75–100 atm, ~527 °C**; Kitt Peak conference (March 1968) concluded neither craft reached the surface [S SID, ML-L1]. Sagan vs Kuz'min at COSPAR: Kuz'min suggested a high plateau; Sagan argued the batteries ran out [S ML-L1].
- **[!] Why it went silent**: [SID] "transmissions ceased at an altitude of 28 km when the high atmospheric pressure and temperatures damaged the probe"; [RSW-7] "obliterated at ~26 km" by ~15 atm; [RUW-4] crushed at 28 km; **[ML-L1]**: pressure "may have breached the capsule at about 22 km, but more likely it **ran out of battery power**" (100-min design, silent at 93 min), and "popular descriptions of violent implosions are probably melodramatic". **On screen: "im lặng ở độ cao khoảng 25 km — có thể bị bóp méo, hoặc cạn pin"**; do not say "nổ tung/bẹp dúm".
- Also: the brief's "25 km ceiling of its altimeter range" is not what the sources say — the altimeter sent **one** message at a fixed frequency difference meaning 26 km *modulo* ~30 km; the **barometer** (0.13–6.9 or 7.3 atm) was the instrument that ran off-scale early [S ML-L1, SID].

## 5. Lessons — evolution stories (short, for the page)

1. **Heat killed the first probes, not Venus (1961–66).** Venera 1's motorised thermal shutters failed and its unpressurised Sun sensor overheated; the 2MV moved all trackers inside the pressurised hull behind a quartz dome and swapped the shutters for radiator domes [S SID, ML-OKB1]. Venera 2 and 3 still overheated (40 radiator elements) — so Lavochkin built a thermal-vacuum chamber and turned the big dish into the radiator [S SID, ML-L1].
2. **The rocket was the bigger enemy.** 10 of 29 Venus launches never left Earth orbit or never reached it: a transformer not rated for vacuum, a tumbling stage, a valve that never opened, an uncooled turbopump, a bad timer [S SID; D count].
3. **A cracked window lost Zond 1.** A sensor's glass cover cracked, the bus leaked, and the radios switched on in thin gas and arced out. Controllers flew the mission on the lander's own transmitters — and made the first Soviet deep-space course corrections [S SID, ML-OKB1].
4. **Designed for a water world.** The 1962–65 capsules were built for 1.5–5 atm and ≤77 °C, on chemical batteries, with ammonia cooling, a float and a wave-motion switch. Keldysh learned the surface was ~400 °C "too late to rebuild" Venera 3 [S ML-OKB1]. A 500 g centrifuge later wrecked a capsule's insides — the early capsules probably never had a chance [S ML-L1].
5. **Venera 4: the first voice from inside another planet's air.** Expected ~10 atm; hung under a 55 m² chute for 93 min, found ~90–95 % CO₂ instead of nitrogen, and fell silent ~25 km up at ~18–22 atm [!] [S ML-L1, SID, RSW-7].
6. **The altimeter that lied (correctly).** One message, "26 km", was really 26 + 30 km — integer ambiguity. The "landing" claim was withdrawn after Mariner 5 and radar [S ML-L1, SID].
7. **V-69: fall faster, go deeper.** Scientists now knew 75–100 atm at the surface, so Venera 5/6 never aimed to land: chutes cut from 2.2 + 55 m² to 1.9 + 12 m² to reach as deep as possible before the 25 atm hull gave out. They broke at ~27 atm, ~18 km — inside temperature had only risen 13 → 28 °C: crushed, not cooked [S ML-L1, SID, V7F/LAV-5].
8. **V-70: the engineers stopped trusting the scientists.** Babakin and Perminov privately set **180 atm**, a titanium sphere, and a tiny 2.8 m² reefed chute whose cord melted at 200 °C [S ML-L1, RSW-7, V7F]. Venera 7 landed — barely: chute failed, 16–17 m/s, tipped, 23 min at 3 % signal [S\* V7F].
9. **V-72: spend the margin on science.** With 90 atm known, the hull came down to 105 atm (walls 25 → 12 mm [E]), freeing mass for photometers, gamma spectrometer, ammonia analyser — and an ejectable second antenna so a tipped lander could still talk [S SID, ML-L1]. Venera 8 landed in daylight and showed light reaches the ground [S ML-L1].
10. **Light → cameras → Proton.** Venera 8's photometers justified cameras; cameras needed bandwidth, so the 4V put a relay orbiter overhead and a 2.4 m entry sphere around a 660 kg lander — five times heavier than V-72, launched on Proton [S ML-L1, ML-L2].
11. **Parachute through the clouds, then drop.** On 4V the big chutes are cut at ~50 km; the lander falls ~an hour on a 2 m "hat brim" drag plate and lands at ~7–8 m/s on a crushable ring [S ML-L2, SID]. 1978: the 180 m² triple canopy gave way to one 24 m² chute [S SID, V13F].
12. **Lens caps: 1, 1, then all.** Venera 9 and 10 each lost one camera to a stuck cap; the redesigned caps on 11/12 all stuck (a seal formed, "many tons" held them) — and the drill's seals leaked too [S ML-L2, ML-11]. For Venera 13/14 Lavochkin ran 78 hot cap tests and added toothed crowns to stop the spin [S\* V13F]; both cameras on both landers worked [S\* V13F/ML-13].
13. **Surface time grew 23 → 127 min** (Venera 7 → 13) [S]. From Venera 9 on, the limit was the relay bus flying out of range, not the heat [S SID, ML-L2].
14. **The lander slot became a radar.** Venera 15/16 swapped the descent vehicle for a side-looking radar and mapped the north at 1–2 km [S SID].
15. **Last word: a balloon.** Vega's lander lost its camera (night side) but gained a 21 kg balloon that rode 46 h at ~53 km in ~240 km/h winds; Vega 1's drill was tripped early by a mid-air jolt at ~18 km [S ML-VEGA, SID].

## 6. Vietnamese on-screen captions

1. **"1961–1984: Liên Xô phóng 29 lần tới Sao Kim."** ([SID] [S]; count [D])
2. **"10 lần hỏng ngay từ tên lửa — tàu không rời được quỹ đạo Trái Đất."** ([SID] [S]/[D])
3. **"Venera 1 (1961): tàu đầu tiên bay tới một hành tinh khác — nhưng mất liên lạc vì quá nóng."** ([SID], [ML-OKB1] [S])
4. **"Những khoang đổ bộ đầu tiên được thiết kế để nổi trên biển — chỉ chịu 5 atm."** ([ML-OKB1] [S])
5. **"1/3/1966: Venera 3 rơi xuống Sao Kim — vật thể đầu tiên chạm tới một hành tinh khác, nhưng đã 'chết' từ trước."** ([SID] [S])
6. **"Venera 4 (1967): lần đầu đo bên trong khí quyển một hành tinh khác."** ([SID] [S])
7. **"Không khí: hơn 90% là CO₂ — chứ không phải nitơ như dự đoán."** ([ML-L1], [SID] [S])
8. **"Tàu im lặng ở độ cao khoảng 25 km — có thể bị bóp méo, hoặc cạn pin."** ([SID], [ML-L1], [RSW-7]; [!])
9. **"Venera 5 và 6: dù nhỏ lại để rơi nhanh hơn, vỏ chịu 25 atm — vẫn vỡ ở khoảng 27 atm."** ([ML-L1], [SID] [S])
10. **"Các kỹ sư thôi tin dự đoán: Venera 7 được làm bằng titan, chịu 180 atm."** ([ML-L1], [V7F] [S])
11. **"15/12/1970: Venera 7 hạ cánh mềm — 23 phút tín hiệu yếu từ mặt đất."** ([V7F] [S\*])
12. **"Venera 8: hạ cánh ban ngày, đo được ánh sáng xuyên tới mặt đất."** ([ML-L1], [SID] [S])
13. **"1975: tên lửa Proton, quả cầu chịu nhiệt 2,4 m, và tàu đổ bộ nặng 660 kg."** ([ML-L2], [SID] [S])
14. **"Venera 9: những bức ảnh đầu tiên từ bề mặt một hành tinh khác."** ([SID] [S])
15. **"Dưới mây, tàu cắt dù và rơi gần một giờ, chỉ hãm bằng chiếc đĩa rộng 2 m."** ([ML-L2], [SID] [S])
16. **"Venera 11 và 12: mọi nắp ống kính đều kẹt — không có tấm ảnh nào."** ([ML-11] [S])
17. **"78 lần thử ở 450 °C — và Venera 13 gửi về ảnh màu suốt 127 phút."** ([V13F] [S\*])
18. **"Thời gian sống trên mặt đất: từ 23 phút (1970) lên 127 phút (1982)."** ([V7F], [V13F] [S\*])
19. **"Venera 15 và 16 không mang tàu đổ bộ — thay vào đó là radar vẽ bản đồ."** ([SID] [S])
20. **"Vega (1985): khinh khí cầu bay 46 giờ trong mây Sao Kim."** ([ML-VEGA], [SID] [S])

## 7. Conflicts and do-not-claim list

- **Venera 4 design pressure**: ~10 atm [RSW-7, RUW-4 "10 atm, 20 with margin"] vs 25 atm [ML-L1, ENW-4]. Use "dự kiến ~10 atm"; never "thiết kế 25 atm" for Venera 4.
- **Venera 4 end**: 28 km [SID, RUW-4] / ~26 km [RSW-7] / ~23 km [D from ML-L1] / ESA "24.96 km" (search snippet only, [E]); crushed [SID, RSW-7] vs battery [ML-L1]. Say "~25 km" and "im lặng".
- **Venera 4 capsule mass** 383 vs 377 kg; **V-69** 405 vs 410 kg, 290 vs 320 °C; **Venera 3 capsule** 310 vs 337 kg; **V-7** 490 vs 500 kg.
- **Venera 6** end at ~18 km [SID] vs last altimeter-matched 22 km [ML-L1].
- **Venera 8** landing 09:29 [SID] vs 09:32 UT [RUW-8]; descent 52 [D] vs 55 min.
- **Venera 11** chute release 46 [SID] vs 49 km [ML-11]; [SID] landing date typo (15 Dec → 25 Dec).
- **Venera 14** [SID] "3 March" vs arrival 5 Mar 1982.
- **Vega 1 surface time** 56 min [SID] vs "about 20 minutes" [ML-VEGA]; Vega T/p and sites differ between [SID] and [ML-VEGA]; balloon Ø 3.4 vs 3.54 m; [SID] says "two each" balloons — every other source (incl. ML-VEGA) has **one balloon per craft**.
- **4V design pressure** is "10 MPa" [V13F/LAV-910]; do not call it "100 atm" without "≈".
- **Not found**: Venera 8 chute area; any 3MV/2MV data rate; Vega lander chute areas and data rate; Venera 11/12/14 entry g; V-67/V-69 exact external dimensions beyond Ø ~1 m; Polyus-V antenna structure (size from NSSDC [E]; shape details MODEL).
- **"First landing" wording**: Venera 3 = first to reach (impact, no data); Venera 7 = first soft landing + surface data; Venera 9 = first surface images. Keep these three distinct.
- Lavochkin pages were **not reachable this session**; all Lavochkin numbers are [S\*] via the sibling files. Re-verify on laspace.ru before publishing Venera 4 design pressure and Venera 8 chute data.
- If a world map of tracking stations appears, any depiction of Vietnam must show and label **Hoàng Sa** and **Trường Sa**.
