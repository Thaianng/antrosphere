# APOLLO 1 (AS-204, CSM-012) — FACTS (teardown page + ~75 s film)

Research date 01/12/2026. Every number carries a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate or not re-read this session (reason given), **[!]** sources conflict (all values listed, with the one to use).
Abbreviations: GMT (the Board uses GMT throughout; **EST = GMT − 5 h**); CM/SM = command/service module; CSM = both; BPC = boost protective cover; ECU = environmental control unit; ECS = environmental control system; LHEB/RHEB = left/right-hand equipment bay; LEB = lower equipment bay; MDC = main display console; psia = pounds per square inch absolute (1 psi = 6.895 kPa); OCP = operational checkout procedure.
Tone: three men died. Show the machine and the timeline plainly; no flames on faces, no reconstructed screams, no invented words on screen.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [RB-FIND] | Report of Apollo 204 Review Board, Findings, Determinations and Recommendations: https://www.nasa.gov/wp-content/uploads/static/history/Apollo204/find.html |
| [RB-INV] | Board report, Investigation and Analysis (pressure, fire stages, origin, rupture): https://www.nasa.gov/wp-content/uploads/static/history/Apollo204/invest.html |
| [RB-TRAG] | Board report, "The Accident" narrative: https://www.nasa.gov/wp-content/uploads/static/history/Apollo204/tragedy.html |
| [RB-CHRO] | Board report, chronology: https://www.nasa.gov/wp-content/uploads/static/history/Apollo204/chro.html |
| [RB-DESC] | Board report full HTML text (couch positions, hatches, venting valve): https://www.nasa.gov/history/Apollo204/desc.html |
| [RB-D1], [RB-D3] | Board report Appendix D, Panel 1 (configuration) and Panel 3 (sequence of events), PDF with text layer: https://www.nasa.gov/wp-content/uploads/static/history/Apollo204/appendices/AppendixD1-4.pdf |
| [RB-D5] | Appendix D, Panel 5 "Origin and Propagation of Fire" (stages, Enclosure 5-7 pressure plot, wire chafe, couch angles): https://www.nasa.gov/wp-content/uploads/static/history/Apollo204/appendices/AppendixD-5.pdf |
| [RB-D8] | Appendix D, Panel 8 "Materials Review" (Tables 2–4, combustible masses), in https://www.nasa.gov/wp-content/uploads/static/history/Apollo204/appendices/AppendixD6-10.pdf |
| [RB-D12] | Appendix D, Panel 12 "Witness Statements" (LC-34 elevators, Level A-8, White Room, swing arm No. 4, hatch removal narrative), in https://www.nasa.gov/wp-content/uploads/static/history/Apollo204/appendices/AppendixD12-17.pdf |
| [AOH012] | NAA, Apollo Operations Handbook CSM Spacecraft 012, SM2A-03-SC012, 12 Nov 1966 (station diagram Fig. 1-1, hatch Fig. 1-4 sheet 2, SPS data): https://ntrs.nasa.gov/api/citations/19820066925/downloads/19820066925.pdf |
| [FAM] | NASA MSC Support Manual SM2A-02 "Apollo Spacecraft Familiarization", 1 Dec 1966 (bay contents Block I/II, CM axes figs 2-3/2-5, SM sectors): https://ibiblio.org/apollo/Documents/43940430-Apollo-Spacecraft-Familiarization-1-Dec-1966.pdf |
| [TPS] | NASA TN D-7564 "Apollo Experience Report: Thermal Protection Subsystem", 1974: https://ntrs.nasa.gov/api/citations/19740007423/downloads/19740007423.pdf |
| [A7PK] | NASA Apollo 7 Press Kit, Oct 1968 (hatch, 60/40, other changes, LC-34 data): https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A07_PressKit.pdf |
| [SP4029] | NASA SP-4029 "Apollo by the Numbers", Apollo 1 summary (crew, births, timeline): https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_01a_Summary.htm ; timeline page https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_01c_Timeline.htm ; weights https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-37_Selected_Mission_Weights.htm |
| [NASA55] | NASA History, "55 Years Ago: The Apollo 1 Fire and Its Aftermath": https://www.nasa.gov/missions/apollo/55-years-ago-the-apollo-1-fire-and-its-aftermath/ |
| [BIO] | NASA History, "Detailed Biographies of the Apollo 1 Crew": https://www.nasa.gov/history/detailed-biographies-of-the-apollo-1-crew/ |
| [SC] | NASA Apollo204 site, "The Spacecraft" (generic Apollo CSM dimensions): https://www.nasa.gov/wp-content/uploads/static/history/Apollo204/spacecraft.html |
| [NSSDC] | NSSDC Apollo 1 page: https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo1info.html |
| [NASM] | Smithsonian NASM, "Learning from Tragedy: Apollo 1 Fire" (2017): https://airandspace.si.edu/stories/editorial/learning-tragedy-apollo-1-fire |
| [WIKI-A1] | Wikipedia "Apollo 1" (secondary; cross-check only): https://en.wikipedia.org/wiki/Apollo_1 |
| [WIKI-CSM] | Wikipedia "Apollo command and service module" (secondary; Block I/II differences, unified hatch size): https://en.wikipedia.org/wiki/Apollo_command_and_service_module |
| [OIKO] | "The Coordinate Axes of Apollo-Saturn" (secondary, via search snippet only): https://oikofuge.com/coordinate-axes-apollo-saturn-1/ |
| [SIB] | Saturn IB height, secondary, via search snippets only (Wikipedia "Saturn IB", thisdayinaviation AS-201) |
| Not reached | Chariots for Apollo (SP-4205) ch. 9 (hq.nasa.gov returned 403); the Board report Summary PDF is a scan with no text layer, so the HTML pages above were used instead. "Thompson report" = this Board report (Board chaired by Floyd L. Thompson, Langley director) [E] (chair name not re-read this session). |

## 0. Geometry frame (CM body axes, stations, where things sit)

**Axes**
- **+X** = CM long axis, **toward the apex** (forward heat shield / LES tower). −X = toward the aft heat shield and the SM. [S] [FAM] Fig. 2-3, [AOH012] Fig. 1-1 (stations grow toward the apex).
- **+Z** = toward the **crew's feet** (the LEB side); **−Z** = toward the crew's heads and the **side crew hatch**. [S] [OIKO] ("+Z … towards the astronauts' feet, −Z … the position of the Command Module hatch"); consistent with [RB-D5]: the fire origin is called the "left-front (−Y, +Z) corner", "as viewed through the hatch", i.e. the wall farthest from the hatch at the crew's feet, and the hottest point was "under and to the left of the left couch foot rests (in the −Y, +Z direction from the foot rests)". [S]
- **+Y** = crew's **right** (Chaffee's side, RHEB); **−Y** = crew's **left** (Grissom's side, LHEB). [D] Right-handed check: a crew member lies face-up looking +X with head toward −Z; right = face × head = X × (−Z) = +Y. [RB-D5] "Damage was less severe in the +Y (right hand) direction in this bay". [S]

**Station numbers (inches)** — [AOH012] Fig. 1-1 sheet 2 (read from the scan, zoomed) [S]:

| Station | Value | Meaning |
| --- | --- | --- |
| Xa 1000.000 = Xc 0 = Xs 362.000 | CM–SM separation plane | origin of CM stations |
| Xa 993.00 = Xs 355.00 | top of SM structure (below the 7 in CM–SM fairing) | |
| Xa 1083.476 = Xc 83.476 = XL 0 | LES–CM separation plane | |
| Xa 1133.500 = Xc 133.500 | top of the CM reference envelope (apex region) | |
| Xa 838.000 = Xs 200.000 | SM / SLA interface | |
| Xa 583.300 | SLA panel separation plane | |
| Xa 502.000 | SLA aft interface to S-IVB instrument unit | |
| Xa 1484.238 = XL 400.762 | tip of the LES Q-ball | |
| Note on the drawing | "Ablative material dimensions are not included on C/M" | [S] |

Derived: CM–SM plane → Q-ball = 1484.238 − 1000 = 484.2 in = **12.30 m** [D]; whole spacecraft Xa 502 → 1484.238 = 982.2 in = **24.95 m** [D]; SLA 838 − 502 = 336 in = **8.53 m** [D].

**Where things sit inside (Block I)** — [FAM] §2-11 lists, Fig. 2-5, [AOH012] Fig. 1-4/1-6 [S]:
- **Couches**: three side by side, left (Command Pilot, Grissom), centre (Senior Pilot, White), right (Pilot, Chaffee), backs toward the aft bulkhead (−X), faces toward +X / the MDC. As found after the fire: left couch at the "170°" position (essentially flat), centre at "96°", right at "264°" (trunnion-lock keyways). [S] [RB-DESC], [RB-D5]
- **Hatch**: in the conical wall above the centre couch, on the −Z side [S] [OIKO]; White, in the centre, had to reach "above and behind his left shoulder" to work the inner-hatch ratchet [S] [NASM via search snippet; E: not read on the page].
- **MDC**: across the cabin above the couches, facing the crew (toward +X/−Z from them). Block I EPS receptacle on the "aft side of main display console" [S] [AOH012] Fig. 1-4 sh. 3. Exact MDC station: not found [E].
- **LHEB** (−Y wall, left of Grissom): **ECU**, ECS water and oxygen control panels, cabin pressure relief valve, surge tank, CO2 sensor, removable shock-attenuation panels. [S] [FAM]. Cabin pressure-relief levers "near the C/M left couch and left side window" [S] [AOH012].
- **Left-hand forward equipment bay**: cabin air fan, cabin heat exchanger, pressure-suit connectors (3), water delivery. [S] [FAM]
- **LEB** (+Z, at the crew's feet): Block I guidance computer, G&N panel, sextant/telescope, PCM telemetry, S-band and C-band, inverters (3), entry batteries (3), gas chromatograph (Block I), workshelf. [S] [FAM]
- **RHEB** (+Y): electrical power equipment, master event sequencers, waste management. [S] [FAM]
- **Aft compartment** (outside the pressure vessel, between it and the aft heat shield): 10 RCS engines, tanks (water, RCS fuel/oxidizer, helium), impact attenuation. [S] [FAM]
- **Forward compartment** (around the tunnel, under the apex cover): parachutes (2 drogue, 3 pilot, 3 main), 2 negative-pitch RCS engines, apex-cover thrusters. [S] [FAM], [AOH012]
- **Fire origin** (§4): lower forward LHEB, floor level, between the ECU and the oxygen panel, −Y/+Z. [S] [RB-FIND], [RB-D5]

## 1. Block I command module

| Item | Value | Source |
| --- | --- | --- |
| Height | **10 ft 7 in = 127 in = 3.23 m** [S] [SC] (generic Apollo CM); 127 × 0.0254 = 3.226 m [D] | [SC] |
| Base diameter | **12 ft 10 in = 154 in = 3.91 m** [S] [SC]; 154 × 0.0254 = 3.912 m [D] | [SC] |
| Station span vs height | **[!]** Xc 0 → 133.5 in = 3.39 m [D] from [AOH012], vs 3.23 m [SC]. The station drawing excludes ablator and its Xc 0 plane is the CM–SM separation plane, not the heat-shield moldline; Xc 133.5 marks the top of the apex reference, not necessarily the outer apex. **Use 3.23 m × 3.91 m for the mesh envelope** | [D]/[E] |
| Mass, CM-012 | **Not found this session.** [E] ≈ 5.0–5.4 t (11,000–12,000 lb), for three reasons: Block I design weight began at 9,500 lb (4.31 t) and later trajectories assumed 11,500 lb (5.22 t) [S] [TPS]; the Block II Apollo 7 CM weighed 12,659 lb (5.74 t) at launch [S] [A7PK] and 12,364 lb after separation [S] [SP4029 weights]. **Do not put a CM-012 mass on screen** | [E] |
| Whole CSM (Apollo 1) | ~45,000 lb (20,000 kg) [WIKI-A1], [WIKI-CSM]; vs Apollo 7 CSM 36,419 lb at orbit insertion [S] [SP4029 weights]. Basis (fuelled? with LES?) unclear → [E] | secondary |
| Structure | Three heat shields (forward/apex cover, crew-compartment, aft) of **brazed stainless-steel honeycomb** covered with ablator, around an inner aluminium pressure vessel ("crew compartment or inner structure", sealed cabin) with insulation between. [S] [AOH012] §1.1.2, [FAM] §2-9 | [S] |
| Ablator | **Avco 5026-39G**: epoxy-novolac resin with quartz fibres and phenolic microballoons, density **31 lb/ft³ (497 kg/m³)** [S]/[D] (31 × 16.02); gunned into a fibreglass-phenolic honeycomb, **≈ 370,000 cells**, honeycomb bonded to the steel shell with HT-424 adhesive. [S] [TPS] | [TPS] |
| Ablator thickness | **2.7 in (6.9 cm)** at the stagnation area of the aft shield; **0.7 in (1.8 cm)** on the leeward side. Gap between TPS shell and cabin filled with 3.5 lb/ft³ fibrous insulation (TG15000). [S] [TPS] | [TPS] |
| Block I finish | No aluminised-film "mirror" layer; grey/white ablator surface. [WIKI-CSM] secondary | [E] |
| Windows | 5: two forward (rendezvous, triangular), two side (square), one in the hatch. Inner panes tempered silica, 2 × 0.25 in with 0.1 in gap; outer panes fused silica 0.7 in, melting point 3,110 °F. [S] [AOH012] §1.1.2.4.5 | [S] |
| Cabin atmosphere (design) | Flight: pure O2 at **5 ± 0.2 psia** [S] [AOH012] ECS data. Pad test: **16.7 psia, 100 % O2** (§4) | [S] |

**Block I vs Block II differences** (CM-012 was a Block I, "designed for an earth orbital mission", no LM [S] [AOH012] §1.1.1):

| Feature | Block I (CM-012) | Block II | Source |
| --- | --- | --- | --- |
| Docking | none; small forward tunnel for post-splash egress, breech-lock forward access hatch cover | probe + tunnel + docking ring under a shorter apex cover | [AOH012] Fig. 1-4 sh. 3 [S]; [FAM] Fig. 2-3 [S]; [WIKI-CSM] |
| Side hatch | **three pieces in line**: inner pressure hatch (plug, opens inward), outer (ablative) hatch, BPC hatch (§2) | one-piece unified hatch, opens outward (§6) | [AOH012], [A7PK] [S] |
| CM–SM umbilical | small, near the crew hatch | larger hinged arm on SM, ~180° from the hatch | [WIKI-CSM] secondary |
| Scimitar antennas | on CM strakes | moved to SM | [WIKI-CSM] |
| Equipment | Block I AGC, gas chromatograph, 5 ECAs, C-band transponder, flight-qualification recorder | Block II CMC, rendezvous radar controls, etc. | [FAM] [S] |
| Survival kits | three (Block I) | two | [FAM] [S] |

## 2. The Block I hatch (three layers)

| Item | Value | Source |
| --- | --- | --- |
| Inner hatch cover | Pressure-vessel plug; **6 latches** driven by a rack-drive bar from sealed drive shafts on both sides; circular window, two handholds. Opened by ratchet; to egress, it was unlatched and **pulled into the cabin** ("placed on the floor of the Command Module"), so internal over-pressure held it shut. [S] [AOH012] Fig. 1-4 sh. 2; [RB-D12]; [NASM] |
| Outer hatch cover (ablative) | In the crew-compartment heat shield; **22 latches** via bellcranks and push-pull rods; square outer window; lanyard handle (internal quick release); external release lever "extends 1-3/4 inches into fwd comp"; latch drive shaft outer end under an ablative plug. [S] [AOH012] Fig. 1-4 sh. 2 |
| BPC hatch | Part of the boost protective cover (cork-ablator fibreglass shield hung from the LES tower); **22 latch-and-retainer** points; push-type plunger inside for internal release; round window. [S] [AOH012] Figs 1-2, 1-4 |
| State on 27 Jan 1967 | Inner and outer hatches installed and latched; BPC hatch in place **but not latched** (RCS-simulator cables under the BPC bulged it). [S] [RB-D1] |
| Tool | One removal tool served all three hatches. [S] [RB-D12] |
| Time to open (nominal) | **≥ 90 s "under ideal conditions"** [S] [NASA55], [NSSDC] |
| With pressure inside | "Opening it was impossible while the cabin pressure was higher than outside"; the inner hatch "could not be opened before the Command Module ruptured". [S] [RB-FIND], [RB-DESC] |
| Venting | Relief valve on a shelf above the LHEB; opening it "would have delayed rupture by less than one second". [S] [RB-INV], [RB-D5] |
| Load on the inner hatch | [E] example only: at 2 psi (13.8 kPa) over an assumed ≈ 0.5 m² plug, ≈ 6.9 kN (≈ 700 kgf). Hatch size not found this session; **do not show** |
| Dimensions | **Not found.** For the model, size it like the Block II unified hatch opening, 29 in × 34 in (0.74 × 0.86 m) [WIKI-CSM] → [E] |

## 3. Service module (Block I) on the pad

| Item | Value | Source |
| --- | --- | --- |
| Length | Xa 838 → 993 = **155 in = 3.94 m** (structure); to the CM–SM plane incl. fairing 162 in = **4.11 m** [D] from [AOH012] Fig. 1-1 |
| Diameter | 12 ft 10 in = 3.91 m [S] [SC] (generic) |
| Structure | Cylinder of **1-inch aluminium honeycomb** panels; 6 radial beams; centre section **44 in (1.12 m)** across [S] [FAM] §2-14 |
| Sectors | **I and IV: 50°; II and V: 70°; III and VI: 60°** (sum 360° [D]) [S] [FAM] |
| Block I layout | Fuel cells (3) at the aft bulkhead in Sector IV, H2/O2 tanks in Sector I; EPS radiators on Sectors I and IV; ECS radiators on aft Sectors II and V [WIKI-CSM]; [FAM] Fig. 2-6 labels "EPS space radiators (sector 1 and 4)", "ECS space radiators (sectors 2 and 5)" [S] |
| CM–SM fairing | **26 in high** [S] [FAM] §2-15 |
| SPS tanks | Oxidizer storage + sump: ID **51 in × 165.4 in** each, total capacity 30,600 lb (usable 27,333 lb); fuel: ID **45 in × 166.8 in**, 15,300 lb (usable 13,677 lb) [S] [AOH012] p. 2.4-31. Whether the SM tanks were loaded on 27 Jan: not stated → show empty [E] |
| SPS engine | AJ10-137 (Aerojet). Engine length **152.82 in (3.88 m)**, expansion ratio **62.5 : 1** at nozzle exit (6 : 1 at ablative-chamber exit), 36 restarts [S] [AOH012] p. 2.4-32. Thrust **20,500 lbf (91.2 kN)** [S] [A7PK] (Block II figure; 20,500 × 4.448 = 91.2 kN [D]). Block I thrust not found → use 20,500 [E] |
| On the pad | SM was mated for the test; Saturn IB **unfuelled** [S] [NSSDC]; SM removed from CM-012 on 23 Feb 1967 [S] [NASA55] |

## 4. The test and the fire (27 January 1967, LC-34, AS-204)

**Test**: "Plugs Out Integrated Test", OCP FO-K-0021-1, spacecraft on the Saturn IB AS-204 at Launch Complex 34; planned launch **21 Feb 1967**. [S] [RB-D5], [SP4029], [NASA55]. The test was not classed as hazardous; no fire, rescue or medical teams were on station. [S] [RB-FIND]

**Atmosphere**: **100 % O2 at 16.7 psia** [S] [RB-FIND] = 16.7 × 6.895 = **115.1 kPa (1.15 bar)** vs 14.7 psia = 101.4 kPa at sea level, i.e. **+2.0 psi (13.8 kPa)** [D]; "about two pounds above atmospheric" [S] [NASA55]. Oxygen concentration in the cabin "above 90 percent" [S] [RB-D5]. Design over-pressure strength ≈ **13 psi** above outside [S] [RB-INV].

**Combustibles** [S] [RB-D8] Table 4 (major combustibles exposed to the cabin): total **72.5 lb (32.9 kg)** [S]/[D]; Velcro pile 3.9 lb + hook 5.9 lb = **9.8 lb (4.4 kg)** [D] (table OCR checked: the 20 listed masses sum to exactly 72.5); Raschel nylon debris net 2.4 lb; Uralane foam (ECU insulation/floor pads) 5.2 lb; nylon cord 9.1 lb; non-flight paper 6.9 lb. About **1,300** non-metallic materials identified; 300 failed NAA's own criterion [S] [RB-D8]. Combustibles also included water-glycol coolant [S] [RB-D5]. Burning only **3–4 oz (85–113 g) of nylon** would raise the cabin to the 29 psia failure range (adiabatic estimate) [S] [RB-D5].

**Crew positions**: Grissom left couch (Command Pilot), White centre (Senior Pilot; his job in a fire was to unlatch and remove the hatch), Chaffee right (Pilot). [S] [RB-D5], [SP4029]

**Timeline (GMT; EST = −5 h)**

| Time GMT | Event | Source |
| --- | --- | --- |
| 12:55 | Plugs-out test begins | [S] [SP4029] |
| 18:00 (13:00 EST) | Crew enters the CM | [S] [SP4029] |
| 18:20 → 19:42 | Hold to sample an odour in the suit loop | [S] [SP4029] |
| 19:45 | Hatch installed, cabin purged with oxygen | [S] [SP4029] |
| ~22:40 / 23:20 | Holds for communication problems; count holding at **T−10 min** from 23:20 | [S] [SP4029], [RB-CHRO] |
| ~23:30 | Grissom: "How are we going to get to the Moon if we can't talk between two or three buildings?" (wording varies) | [S] [NSSDC] ("three buildings") |
| 23:30:14 | Last voice transmission before the fire call ([RB-D3] says last relaxed conversation ended 23:30:02) **[!]** | [RB-CHRO], [RB-D3] |
| 23:30:24 → 23:30:59 | Suit O2 flow rises, saturates the sensor (1.033 lb/h) about 5 s before the call | [S] [RB-INV], [RB-CHRO] |
| ~23:30:40–23:30:58.6 | Tapping/brushing noises on Grissom's live mike; crew movement on IMU | [S] [RB-D3], [RB-CHRO] |
| **23:30:54.8 (18:30:54.8 EST)** | **Voltage transient, AC Bus 2**; 1.7 s C-band dropout, ~30 ms PCM dropout. Findings round to "momentary power failure at 23:30:55" | [S] [RB-CHRO], [RB-FIND] |
| **23:31:04.7 (18:31:04.7 EST)** | **First crew call of fire** ("a fire in the cockpit"); transmission ends 23:31:10 | [S] [RB-D3] |
| 23:31:08.4 | First significant cabin pressure rise in telemetry ([RB-INV]: ~23:31:11) **[!]** use 23:31:08.4 | [RB-D5], [RB-INV] |
| ~23:31:12 | Fire leaves its first confines; wall of flame along the left wall cuts Grissom off from the vent valve | [S] [RB-D5] |
| ~23:31:13 | Crew switches internal batteries onto the main buses | [S] [RB-D3] |
| 23:31:16 | Cabin pressure past transducer range (cabin 17 psia; battery-compartment manifold 21.3 psia) | [S] [RB-INV], [RB-D5] Encl. 5-7 |
| 23:31:16.8 → 23:31:21.8 | Second (last) transmission, "a bad fire", then garbled; believed the Pilot's | [S] [RB-D3] |
| **23:31:19.4** | **Pressure vessel ruptures** at **29 psia, possibly up to 37.7 psia** (200–260 kPa [D]); Stage 1 ends | [S] [RB-D5], [RB-TRAG] |
| 23:31:20 | Thermocouples in the space between pressure shell and heat shield rise; flames pour out of access panels onto Levels A-8 and A-7 | [S] [RB-D5] |
| 23:31:22.4 | All voice and data lost | [S] [RB-TRAG], [RB-D3] |
| ~23:31:25 | Pressure back to ambient (Stage 2, ~5 s); Stage 3 begins: O2 depleted, heavy smoke, high CO | [S] [RB-D5] |
| ~23:32 | Fire department called | [S] [RB-CHRO] |
| ≤ 23:32:35 | Pad leader Babbitt has entered the White Room "at least once" within 1 min 30 s of the call | [S] [RB-D12] |
| 23:32:46.4 | Ground power removed (batteries kept the CM powered) | [S] [RB-D3] |
| **~23:36 (≈ 6:36:30 pm EST)** | **All three hatches open**, about **5 min 27 s** after the first report (23:31:04.7 + 5:27 = 23:36:31.7 [D]) | [S] [RB-TRAG], [RB-D12] |
| shortly before 23:40 | Firemen reach Level A-8 | [S] [RB-CHRO] |
| ~23:43 / ~23:45 | Three physicians arrive; crew confirmed dead | [S] [RB-D3], [RB-CHRO] |
| ~05:30 (28 Jan; 00:30 EST) → ~07:00 | Crew removal after ventilation and photography, ~90 min, finished ~7.5 h after the accident. **[!]** [SP4029] prints "00:30"; that is the EST time | [S] [RB-CHRO], [SP4029] |

Derived spans [D]: transient → call 9.9 s; call → rupture **14.7 s**; call → loss of data **17.7 s**; crew in cabin before the fire 18:00 → 23:31 = **5 h 31 min**.

**Correction to the brief**: 18:30:54.8 EST is the **voltage transient**, not the voice call; the call "fire" came **10 s later at 18:31:04.7 EST**. [S] [RB-CHRO], [RB-D3]

**Fire stages** [S] [RB-D5]: Stage 1 (start, some seconds before 23:31:04.7 → rupture 23:31:19.4; slow, then intense from ~23:31:12; flames bright, nearly smokeless, rising and spreading under the ceiling along Raschel nets and Velcro; burning nylon "firebrands"); Stage 2 (~5 s of greatest burning, forced by gas rushing out of the rupture; flames swept **left to right** across the couches and along the floor and front panel); Stage 3 (oxygen-starved, heavy soot, CO). A localised, very intense fire lingered under the ECU, fed by broken O2 (100 and 900 psia lines) and water-glycol lines, melting the aft bulkhead and burning the aft heat shield.

**Ignition** [S] [RB-FIND]: no single source proven. "Most probable initiator was an electrical arc in the sector between the −Y and +Z spacecraft axes", near the floor in the lower forward LHEB, where ECS instrumentation power wiring leads into the area between the ECU and the oxygen panel. No evidence of sabotage.
[S] [RB-D5]: one candidate was a wire bundle lying over a bare stainless-steel waste-management line **below the aluminium access door of the ECU's CO2/odour-absorber (LiOH) compartment**; the door's lower edge may have chafed the **Teflon** insulation, which had no chafe guard; polyurethane foam and nylon net lay close by.
**[!]/[E]** "Silver-plated copper wire" and the link to leaking **glycol**: [WIKI-A1] (secondary) names a silver-plated copper wire with stripped Teflon near the ECU and a glycol line; the Board findings confirm chronic **coolant leaks at solder joints** and that the coolant is "corrosive and combustible" [S] [RB-FIND], but the silver-plating detail was not read in a primary source this session.

**Rupture location** **[!]**: [RB-INV] says the rupture was "in the −Y, +Z quadrant" and also "essentially opposite the point of origin"; [RB-FIND] places the origin between −Y and +Z; [RB-D5] puts the main failure at the wall/aft-bulkhead junction "in the vicinity of the umbilical", and Block I's umbilical sat near the hatch (−Z) [WIKI-CSM]. These do not agree. **Use**: rupture low on the wall at the aft-bulkhead seam; do not label a quadrant on screen.

**Hatch rescue** [S] [RB-D12]: BPC hatch distorted, had to be forced (Babbitt, Gleaves); ablative hatch lifted off easily (Reece); inner hatch unlatched by Hawkins and Clemmons, pushed up off its dogs and dropped part-way into the cabin; "intense heat and smoke", no flames visible. White Room visibility "virtually zero"; masks could not cope with the smoke. Pad workers ran out along the swing arm for extinguishers. [S] [RB-D12], [RB-DESC]

**Cause of death** [S] [RB-FIND]: asphyxia from toxic gases, thermal burns contributing; unconsciousness rapid, death soon after. Loss of consciousness estimated 15–30 s after the first suit failed [S] [RB-INV]. Grissom had left his couch (found on the floor, feet on the couch); White still in his couch, harness buckle unopened. [S] [RB-TRAG], [RB-D5]

**Who said what** **[!]**: [RB-D3]: first call "believed to be that of the Command Pilot" (Grissom), "a fire in the cockpit"; second "believed to be the Pilot's", "a bad fire". [RB-D12]: witnesses on A-8 believed the report came from the Pilot (Chaffee); one heard "Chaffee say 'Fire'". [NSSDC]: probably Chaffee "Flames!", then White "We've got a fire in the cockpit", then Chaffee "We have a bad fire". **Use**: no names on quoted words; caption "Từ khoang lái: 'Cháy!'" at 23:31:04.7.

## 5. The crew

| Name | Born | Age on 27 Jan 1967 [D] | Role | One line | Source |
| --- | --- | --- | --- | --- | --- |
| Virgil I. "Gus" Grissom | 3 Apr 1926, Mitchell, Indiana | **40** | Command Pilot (left couch), Lt Col USAF | Flew Mercury-Redstone 4 *Liberty Bell 7* (21 Jul 1961) and Gemini 3 (23 Mar 1965); first person to fly in space twice | [S] [SP4029], [BIO] |
| Edward H. White II | 14 Nov 1930, San Antonio, Texas | **36** | Senior Pilot (centre couch), Lt Col USAF | Gemini 4 (3 Jun 1965): first American spacewalk, about 20 min, first to manoeuvre with a hand-held gun | [S] [SP4029], [BIO] |
| Roger B. Chaffee | 15 Feb 1935, Grand Rapids, Michigan | **31** | Pilot (right couch), Lt Cdr USN | First space flight; Navy photo-reconnaissance pilot whose missions documented the Cuban missile build-up (1962); CAPCOM on Gemini 3 and 4. Not a U-2 pilot (a common error) | [S] [SP4029], [BIO]; U-2 note [E] from search snippet |

Ages [D]: 1967 − 1926 = 41 minus 1 (birthday in April) = 40; 1967 − 1930 − 1 = 36; 1967 − 1935 − 1 = 31. Backups: Schirra, Eisele, Cunningham [S] [SP4029].

## 6. After the fire

| Change | Value | Source |
| --- | --- | --- |
| Board | Formed **28 Jan 1967**, **21 panels**, ~**3,000-page** report released **9 Apr 1967**; **1,261** items logged in disassembly (~1,000 from the CM) | [S] [NASA55] |
| Process findings | **113** significant engineering orders not done at delivery; **623** released after delivery; 22 not recorded at the time of the accident | [S] [RB-FIND] |
| Unified hatch | One-piece, outward-opening, aluminium + fibreglass, gas-powered counterbalance; opens **from inside in 7 s, by the pad crew in 10 s** [S] [A7PK]. **[!]** [NASA55] "three seconds"; [WIKI-A1] "under five seconds". **Use 7 s (press kit, primary)**. Size 29 × 34 in, 225 lb, 15 latches [WIKI-CSM] secondary |
| Pad atmosphere | **60 % O2 / 40 % N2 at ~16 psi** on the pad (suit loops still 100 % O2); after launch, bled to **100 % O2 at 5 psi** over ~4 h; chosen after **> 100** boilerplate fire tests (BP 1224) | [S] [A7PK] |
| Materials/wiring | Stainless steel instead of aluminium for high-pressure O2 tubing; armour on water-glycol solder joints; protective covers on wire bundles; aluminium stowage boxes; mechanical fasteners instead of "gripper cloth" (Velcro) patches; flameproof coating on wire connections; metal instead of plastic switches; emergency O2 system; portable extinguisher and fire-isolating panels; Beta-cloth suits | [S] [A7PK]; Beta cloth suit layer [S] [A7PK] crew-equipment section |
| LC-34 | White Room rebuilt for the new hatch, N2-purged electrics, hand-held water hose, large exhaust fan, fire-resistant paint; water spray to cool the LES and along the egress route; 1,200-ft slide-wire from the 220-ft level (30 s to the edge of the complex) | [S] [A7PK] |
| Programme | First crewed Apollo: **Apollo 7**, Schirra/Eisele/Cunningham, LC-34, **11 Oct 1968**, scheduled 11:00 a.m. EDT [S] [A7PK]; actual lift-off 15:02:45 GMT [E] (not re-read). Fire → Apollo 7 = **623 days** [D] (27 Jan 1967 → 27 Jan 1968 = 365; → 11 Oct 1968 = 258; 1968 is a leap year) | [A7PK] |
| AS-204 rocket | The same Saturn IB later launched Apollo 5 (LM-1) [WIKI-A1] secondary | [E] |
| CM-012 today | Lifted off the rocket 17 Feb 1967, disassembly complete 27 Mar 1967, moved to NASA Langley 9 Jul 1967; moved to a warehouse ~90 ft away 17 Feb 2007 | [S] [NASA55] |

## 7. LC-34 pad and structures

| Item | Value | Source |
| --- | --- | --- |
| Site | North end of Cape Kennedy, ~77 acres; first Saturn I launch 27 Oct 1961 | [S] [A7PK] |
| Launch pad | **430 ft (131 m)** diameter, surface 16 ft above sea level | [S] [A7PK] |
| Pedestal | **42 ft square, 27 ft (8.2 m) high**, reinforced concrete; flame opening 25 ft diameter; **8 hold-down arms** | [S] [A7PK] |
| Umbilical tower | **240 ft (73.2 m)** steel truss, **4 swing arms**; spacecraft access arm + White Room at the **220-ft (67.1 m) level**; tower elevator 450 ft/min (held at the top on 27 Jan for the planned egress drill) | [S] [A7PK], [RB-D12] |
| Swing arm | The CM access arm reaching Level A-8 is labelled **"Swing Arm No. 4"** on the Board's Level A-8 plan (Encl. 12-3) | [S] [RB-D12] |
| White Room | Small rectangular room at the end of the access arm; seals to the hatch with a hydraulically operated flexible "adapter boot"; floor raised above the hatchway (ramp-like); a door to the arm and a second door to Level A-8. Stays against the CM until T−30 min | [S] [RB-D12] |
| Service structure | Movable inverted-U steel frame, **310 ft (94.5 m)** tall, base 70 × 130 ft, **3,552 tons**, 4 elevators, 8 enclosed extendable platforms; parks ~600 ft away at launch | [S] [A7PK] |
| Level A-8 / A-7 | Adjustable levels A-8 (around the CM) and A-7 (below); fire spread to both after the rupture | [S] [RB-D12], [RB-D5] |
| Blockhouse | 1,000 ft from the pad, 2-storey concrete igloo | [S] [A7PK] |
| Saturn IB + CSM + LES height | **[!]** [D] 82 ft S-IB + 58 ft S-IVB + 3 ft IU [E] + 81.85 ft spacecraft (Xa 502→1484.2) = **224.9 ft (68.5 m)**; secondary sources 223.4–224 ft (68.1 m) [SIB] (stage interfaces overlap). **Use 68 m.** S-IB 257 in (6.53 m) dia, S-IVB 260 in (6.60 m) dia [S] [AOH012] §1.2 | [D]/[SIB] |
| Check | Hatch height ≈ 27 (pedestal) + 82 + 58 + 3 + 28 (SLA) + 13.5 (SM) ≈ 211.5 ft at the CM base, hatch ~4–6 ft higher [E] → ~216–218 ft, consistent with the 220-ft access-arm level [D] | [D] |

## 8. On-screen captions (Vietnamese), each tied to a tagged number

1. "Khoang lái chứa **100% oxy** ở áp suất **1,15 bar**, cao hơn không khí bên ngoài." — 16.7 psia = 1.15 bar [S]/[D] §4
2. "Cửa trong mở **vào phía trong**. Áp suất trong khoang ép chặt nó lại." — [S] [RB-FIND] §2
3. "Ngay cả lúc bình thường, mở hết các lớp cửa cũng mất **ít nhất 90 giây**." — [S] [NASA55] §2
4. "**18:31:04** (giờ Florida): tiếng gọi đầu tiên: 'Cháy!'" — 23:31:04.7 GMT [S] §4
5. "Chỉ **15 giây** sau, vỏ áp suất bị xé toạc ở khoảng **29 psi (2 bar)**." — 14.7 s [D], 29 psia [S] §4
6. "Chỉ cần đốt **khoảng 100 gam nylon** là đủ đẩy áp suất lên mức làm vỡ khoang." — 3–4 oz [S] [RB-D5] §4
7. "Khoang chứa khoảng **33 kg** vật liệu dễ cháy để hở, trong đó có **4,4 kg Velcro**." — 72.5 lb, 9.8 lb [S]/[D] §4
8. "Đội trên giàn mất **5 phút 27 giây** để mở được cả ba lớp cửa, trong khói gần như không nhìn thấy gì." — [S] [RB-TRAG] §4
9. "Cửa mới mở ra ngoài, chỉ trong **7 giây**." — [S] [A7PK] §6
10. "Từ đó, trên bệ phóng khoang lái dùng **60% oxy, 40% nitơ**. **623 ngày** sau vụ cháy, Apollo 7 bay từ chính bệ LC-34." — [S] [A7PK], [D] §6

Respectful closing card: "Gus Grissom (40) · Ed White (36) · Roger Chaffee (31)". [D] §5
