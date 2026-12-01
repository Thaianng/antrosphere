# BepiColombo — FACTS (teardown page + 75 s film)

Research date 01/12/2026. Every number has a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate, or found only in a search-result snippet and not read in full (reason given), **[!]** sources conflict (all values listed, with the one to use).
Abbreviations: MCS = Mercury Composite Spacecraft (the whole stack); MTM = Mercury Transfer Module; MPO = Mercury Planetary Orbiter (ESA); Mio = MMO, Mercury Magnetospheric Orbiter (JAXA); MOSIF = MMO Sunshield and Interface Structure; SEP = solar electric propulsion; MOI = Mercury orbit insertion; OSR = optical solar reflector; CEST = UTC+2; CET = UTC+1; JST = UTC+9.

**Status line for 1 Dec 2026:** MTM separated on 3 Sep 2026 (done). The stack (MPO + MOSIF + Mio) was captured into Mercury orbit on 21 Nov 2026 (done, but the burn stopped early, see §8). Still **planned**: Mio separation 9 Dec 2026 (10 Dec JST), MOSIF jettison 16 Dec 2026, MPO final orbit 10 Mar 2027, science from 6 Apr 2027. The newest ESA update I found is dated 23 Nov 2026. Nothing newer turned up.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [ESA-ARR] | ESA, "Latest updates: BepiColombo's arrival at Mercury" (live page, last entry 23 Nov 2026): https://www.esa.int/Science_Exploration/Space_Science/BepiColombo/Latest_updates_BepiColombo_s_arrival_at_Mercury (mirror: https://www.esa.int/articles/about-us/directorates/science/bepicolombo/latest-updates-bepicolombo-s-arrival-at-mercury) |
| [ESA-MOI] | ESA Operations, "BepiColombo safely in Mercury orbit despite unexpected challenge" (Nov 2026): https://www.esa.int/articles/about-us/directorates/operations/bepicolombo-safely-in-mercury-orbit-despite-unexpected-challenge |
| [ESA-SEP3] | ESA Operations, "BepiColombo begins Mercury arrival with MTM separation success" (Sep 2026): https://www.esa.int/articles/about-us/directorates/operations/bepicolombo-begins-mercury-arrival-with-mtm-separation-success |
| [ESA-SIG] | ESA image caption "MTM separation signal confirmation" (2026): https://www.esa.int/ESA_Multimedia/Images/2026/09/MTM_separation_signal_confirmation |
| [ESA-SELFIE] | ESA image "A last selfie from MTM's monitoring camera 1" (2026): https://www.esa.int/ESA_Multimedia/Images/2026/09/A_last_selfie_from_MTM_s_monitoring_camera_1 |
| [ESA-TL] | ESA image "BepiColombo arrival at Mercury timeline" (caption last updated Aug 2026): https://www.esa.int/ESA_Multimedia/Images/2018/10/BepiColombo_arrival_at_Mercury_timeline |
| [ESA-FS] | ESA BepiColombo factsheet: https://www.esa.int/Science_Exploration/Space_Science/BepiColombo/BepiColombo_factsheet |
| [ESA-MTM] / [ESA-MPO] / [ESA-MMO] | ESA module pages: https://www.esa.int/Science_Exploration/Space_Science/BepiColombo/Mercury_Transfer_Module , …/Mercury_Planetary_Orbiter , …/Mercury_Magnetospheric_Orbiter |
| [SCI-SC] | ESA Science "Spacecraft" page: https://sci.esa.int/web/bepicolombo/-/48872-spacecraft |
| [ESA-EB] | ESA, "Electric blue thrusters propelling BepiColombo to Mercury": https://www.esa.int/Enabling_Support/Space_Engineering_Technology/Electric_blue_thrusters_propelling_BepiColombo_to_Mercury |
| [ESA-GL] | ESA, "Glitch on BepiColombo: work ongoing to restore spacecraft to full thrust" (15 May 2024): https://www.esa.int/Enabling_Support/Operations/Glitch_on_BepiColombo_work_ongoing_to_restore_spacecraft_to_full_thrust |
| [ESA-FB4] | ESA, "Fourth Mercury flyby begins BepiColombo's new trajectory" (2 Sep 2024): https://www.esa.int/Science_Exploration/Space_Science/BepiColombo/Fourth_Mercury_flyby_begins_BepiColombo_s_new_trajectory |
| [ESA-LAU] | ESA, "BepiColombo blasts off to investigate Mercury's mysteries" (20 Oct 2018): https://www.esa.int/Science_Exploration/Space_Science/BepiColombo/BepiColombo_blasts_off_to_investigate_Mercury_s_mysteries |
| [BEN] | J. Benkhoff et al. 2021, "BepiColombo — Mission Overview and Science Goals", Space Sci. Rev. 217:90, doi:10.1007/s11214-021-00861-4 (full PDF read; Table 1 masses, §3 spacecraft, §3.5 mission) |
| [AIR] | Airbus Defence and Space, "BepiColombo" mission sheet, Sep 2018 (PDF read): https://www.airbus.com/sites/default/files/a9337841fb71598c5c657d95396e4c83_BepiColombo-mission_Copyright%20Airbus%202018.pdf |
| [JAXA-FS] | JAXA/ISAS "MMO FACT SHEET" Ver. 2025.12 (Japanese, PDF read): https://mio.isas.jaxa.jp/topics/uploads/2026/MMO_FACT_SHEET_260603.pdf |
| [ISAS-26] | H. Ogawa (Mio project manager), ISAS News Jan 2026, "水星探査機MMO「みお」の水星周回軌道投入１年前を迎えて" (PDF read): https://www.isas.jaxa.jp/missions/documents/files/isas_202601_4.pdf |
| [FK-MPO] / [FK-MTM] / [FK-MMO] | ESA SPICE frames kernels bc_mpo_v41.tf (2026-10-20), bc_mtm_v12.tf (2023-06-28), bc_mmo_v14.tf (2024-02-16): https://spiftp.esac.esa.int/data/SPICE/BEPICOLOMBO/kernels/fk/ (all three downloaded and read) |
| [SPICE-MOD] | ESA SPICE misc/models directory and its aareadme.txt (last modified 20 Nov 2020): https://spiftp.esac.esa.int/data/SPICE/BEPICOLOMBO/misc/models/ |
| [REPO] | public/models/bepicolombo.glb (derived from bepi_mcs.3ds), public/models/MERCURY-SOURCES.md, unreal/py/split_bepicolombo.py |
| [NSSDC] | NASA Mercury fact sheet: https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html |
| [WIKI] | Wikipedia "BepiColombo" (secondary; used for the flyby table and the UTC times): https://en.wikipedia.org/wiki/BepiColombo |
| [WIKI-VA] | Wikipedia "Ariane flight VA245": https://en.wikipedia.org/wiki/Ariane_flight_VA245 |
| [SPC] | Space.com, "European-Japanese BepiColombo mission becomes 2nd ever to arrive in orbit around Mercury" (Nov 2026): https://www.space.com/space-exploration/missions/esa-jaxa-bepicolomobo-mission-mercury-orbit-arrival |
| [REG] | The Register, 24 Nov 2026: https://www.theregister.com/science/2026/11/24/bepicolombo-takes-the-long-way-around-mercury-after-software-glitch/5311825 |
| [T6] | T6 thruster data **from search snippets only**: NASA NTRS 20150008918 (JPL test of a T6 EM: https://ntrs.nasa.gov/citations/20150008918); QinetiQ/Southampton IEPC qualification paper (https://eprints.soton.ac.uk/402467/, 403 on fetch) |
| [SNIP] | Other facts seen only in search-result snippets, named where used (ESA flyby/camera/Pluto pages, techtimes, cosmos.esa.int) |

**Not reached:** Murakami et al. 2020, Space Sci. Rev. 216:113 (Springer paywall; the HAL copy was bot-blocked). Mio numbers come from [BEN] §3.2, [JAXA-FS], [ISAS-26] and [ESA-MMO] instead.

## 0. Coordinate frames (rigging)

### 0a. SPICE body frames [FK-*]

- **MPO_SPACECRAFT** [FK-MPO] [S]: **+Z** is perpendicular to the launch-vehicle interface plane and is "the spacecraft line of sight toward Mercury during science operation" (the **science deck, nadir**). **+X** points toward the HGA (stowed), which sits on the +X side of the MPO "top panel". **+Y** completes the right-handed set. The **radiator panel is the −Y face** (the "−Y S/C side (Radiator Panel) view"). The frame origin is the MTM/MPO interface point on the separation plane.
- **MTM_SPACECRAFT** [FK-MTM] [S]: **+Z parallel to MPO +Z**, **+X parallel to the solar-array hinge axes and to MPO +X**. The **wings sit on ±X** (frames MTM_SA+X and MTM_SA−X), the rotation axis is parallel to X, and **the cells face +Ysc** at the zero angle. The four SEP thrusters sit at the corners of a square centred on the +Z axis, each on its own Thruster Pointing Mechanism (gimbal). Origin: the MTM/MPO interface point.
- **MMO_SPACECRAFT_CRUISE** [FK-MMO] [S]: Mio +Z (the HGA side) is **anti-parallel to MPO +Z**. Mio +X (toward the WPT-S1 wire) is rotated −30° from MPO +X about Z. Origin: the MMO/MPO interface point.
- **Which way the stack points** **[D]**: ESA says the MPO high-resolution camera "is located on the side of the spacecraft fixed to the MTM during cruise" [SNIP: ESA "BepiColombo's first images from space", 2018], so the MPO **+Z nadir deck faces the MTM**. Therefore:
  - **Stack axis = Z.** Order from the launcher: launch adapter → MTM → (MPO +Z deck) MPO (−Z "top" panel) → MOSIF → Mio. Mio +Z (its HGA) points up, away from the MPO, so Mio rides upright.
  - MTM/MPO **+Z points down the stack toward the launch adapter**. **[!]** The FK wording "points toward the payload side" does not fit this. The geometry does, and so do the M-CAMs, which look along −Z: see the next bullet.
  - **M-CAM boresights in the MTM frame** (third column of each TKFRAME matrix, read column-major) **[D]**: MCAM1 (−0.98, +0.11, −0.16) looks along the −X wing; MCAM2 (−0.60, −0.27, −0.75) looks up the stack toward −X; MCAM3 (+0.46, −0.45, −0.77) looks up the stack toward +X. All three point "up" (−Z) at the MPO/MOSIF and the wings, which matches the selfies. They are mounted on the "MTM lower tanker floor" [FK-MTM] [S].
  - **Sun in cruise ≈ +Y (MTM/MPO frames)** **[D]**. The MTM cells face +Ysc, and the MPO radiator (−Y) must never see the Sun [BEN §3.1]. The MPO wing is on the +Y side (FK diagrams). Thrust is along the stack axis, roughly perpendicular to the Sun line. The real attitude is not purely Sun-pointing: it depends on the thrust direction and Sun-angle limits [BEN §3.5].
- **MPO solar wing**: rotates 360° about an axis in the Y/Z plane, **tilted 24° from +Y toward +Z** [FK-MPO] [S].
- **MPO HGA**: two-axis APM, azimuth ±179.5°, elevation −5° to +145° (mechanical stops). Software limits stop it from hitting the MOSIF in cruise/MOI [FK-MPO] [S].
- **MPO MGA**: horn on a **2.007 m boom**, mounted at the corner of the +Y/−Z/−X panels, stowed against +Y. Two axes: boom angle 30°–240° and 360° beam rotation. X-band only [FK-MPO] [S].
- **Mio spin frames**: MMO_SPIN_PLAN +Z is "parallel to IAU_MERCURY +Z" (Mercury's spin axis). The tilt-plan frame uses "a constant spin rate of 90 degrees per second" = **15 rpm** [FK-MMO] [S]; 90°/s × 60 / 360 = 15 rpm [D].
- **Mio booms** [FK-MMO] [S]: the MGF sensor sits at the tip of a **4.86 m** extendable boom, with the inboard sensor 1.56 m from the tip. WPT1/WPT2 lie along ∓X (rotated ∓90° about Z from the frame axes), MEFISTO along ±Y, and the PWI mast is rotated −135° about +Z.

### 0b. The 3D model we have [SPICE-MOD], [REPO]

- **bepi_mcs.3ds** (2021-06-14) and the textures mtm_D/mpo_D/mmo_D/shield_D.png are in misc/models/ [S]. **The aareadme.txt does not describe the .3ds file at all.** It covers only the OBJ/DSK files (bc_*_vNN.obj, **units = km**, origin at the SPK centre, axes as the DSK frame) [S]. Units and axes of the .3ds are therefore undocumented. I measured them on our GLB instead:
- **Our bepicolombo.glb (measured)** **[D]**: the meshes are in centimetres with a ×100 node matrix, so **world units ÷ 10,000 = metres**. SM_MTM spans **29.985 m** in X, which matches the "≈30 m" span [ESA-FS], so the scale is right. glTF **+Y = up the stack** (MTM at y −3.4…−1.0 m, MOSIF +0.6…+2.8 m, Mio +0.2…+2.0 m, inside the shield). **X = the MTM wing axis.** The MPO wing extends to **+Z** (to z ≈ 10.1 m). Mapping **[E]** (right-handedness + MPO wing on +Ysc): glb (X, Y, Z) ≈ (+Xsc, −Zsc, +Ysc), so **the Sun is roughly toward glb +Z**. The mapping could be mirrored by the 3ds→glTF conversion. Check it against the HGA (+Xsc) before rigging.
- GLB parts: SM_MTM, Camera_01–03 (the M-CAMs, ≈7–9 cm boxes), bepi_mpo_2 (MPO + wing), SunShield (MOSIF), SM_MMO (Mio), antena_ple (Mio HGA) [S].

## 1. The stack (MCS)

| Item | Value | Source |
| --- | --- | --- |
| Composite size (launch/cruise) | **3.9 × 3.6 × 6.3 m** (6.3 m = height along the stack) | [ESA-FS], [AIR] [S] |
| Span with MTM wings deployed | **≈30 m** | [ESA-FS] [S]; GLB 29.985 m [D] |
| Order from the launcher | launch adapter → **MTM** (bottom) → **MPO** → **MOSIF** → **Mio** (top) | [BEN] Fig. 2 caption [S] |
| Launch mass | **[!]** 4,043.2 kg [BEN Table 1]; 4,074 kg [AIR]; 4,100 kg [ESA-FS]; ≈4,081 kg BepiColombo alone, 4,241 kg with the adapter [WIKI-VA]. **Use ≈4,100 kg on screen** (ESA); use 4,043 kg for the breakdown below | [S] |
| Propellant at launch | 1,410.9 kg [BEN]; 1,400 kg [ESA-FS]; "825 kg for chemical + 580 kg xenon" [AIR] (= 1,405 kg) | [S] |

**Per module ([BEN] Table 1, kg) [S]** (my sums check out exactly **[D]**):

| Module | Dry | Propellant | Total | Other values |
| --- | --- | --- | --- | --- |
| MTM | 1,090.2 | 737.7 (xenon + bipropellant) | **1,827.9** | [AIR] 1,843; [WIKI] 2,615 incl. 1,400 kg xenon (**wrong**, it confuses the whole-stack propellant) |
| MPO | 1,146.6 | 673.2 | **1,819.8** | [AIR] 1,838; [ESA-FS] 1,230 = "beginning of life" mass, after cruise usage **[E]** |
| Mio | 255.0 (incl. 3.69 kg N₂) + 19.7 interface hardware | — | **274.7** | [ESA-FS]/[JAXA-FS] 255; [AIR] 275 |
| MOSIF | 120.8 | — | **120.8** | [AIR] 125 |
| **Total** | **2,632.3** | **1,410.9** | **4,043.2** | — |

Checks **[D]**: 1,827.9 + 1,819.8 + 274.7 + 120.8 = 4,043.2 ✓. MTM bipropellant = 825 − 673.2 = 151.8 kg [AIR]/[BEN], so **MTM xenon ≈ 737.7 − 151.8 = 585.9 kg**, which agrees with Airbus's "580 kg xenon" ✓.

## 2. MTM (Mercury Transfer Module)

| Item | Value | Source |
| --- | --- | --- |
| Structure | CFRP **conical** primary structure, between the launch adapter and the MPO; **cup-cone** separation systems to the MPO | [BEN §3.3] [S] |
| Body size | not published. GLB body (without wings) ≈ 2.3 × 3.5 m in the two cross-axes | GLB [D]/[E] |
| Mass | 1,827.9 kg wet / 1,090.2 kg dry (incl. 286.8 kg electric propulsion hardware, 312.8 kg power) | [BEN] [S] |
| Xenon | **≈580 kg** (Airbus); 585.9 kg [D] above | [AIR] [S] |
| Xenon tanks | count/shape/position **not found** in any source read. Do not model specific tanks; a generic interior is OK, labelled as illustrative | — |
| Ion engines | **4 × QinetiQ T6**, Kaufman-type gridded ion thrusters, **22 cm** diameter; "four thrusters for redundancy, one or two operating at one time" | [ESA-EB], [ESA-MTM] [S]; QinetiQ [T6] [E] |
| Thrust per engine | **[!]** 75–125 mN depending on Sun distance [BEN §3.5]; "four 125 mN ion thrusters" [BEN §3.3]; 75–145 mN (QinetiQ) and 40–145 mN (IEPC 2011) [T6, snippets]; 143 mN at full power in a JPL test [T6]. **Use "up to 145 mN"; flight use ≈125 mN** | [S]/[E] |
| Max at once | **2 engines**; **[!]** "maximum thrust of 250 mN" [ESA-EB]; [BEN] Table 4 footnote "2 SEPS thrusters at 290 mN" (= 2 × 145). **Use 290 mN max, 250 mN typical** | [S] |
| Isp | **[!]** ≈3,800 s [BEN] (mission figure); 4,120 s at full power, 4,300 s after neutraliser tuning [T6]. **Use ≈4,000 s** ("tens of km/s exhaust") | [S]/[E] |
| Exhaust speed | **50,000 m/s**, "15 times" a chemical thruster | [ESA-MTM], [ESA-EB] [S] |
| Power per engine | "4.5-kW" T6 [T6]; "four 5 kW electric thrusters" [BEN §3.3]; SEPS thrust power **10,624 W** for 2 engines (Table 4) | [S]/[E] |
| Beam voltage | **not found** (no source read gives it) | — |
| Gimbal | each engine on its own Thruster Pointing Mechanism; the gimbals were built by RUAG Space (Austria) | [FK-MTM] [S]; RUAG [SNIP: ESA] [E] |
| Weight analogy | full thrust = "the weight of three 1-euro coins" | [ESA-EB] [S] |
| Thrust/mass | ≈4 × 10⁻⁵ N/kg at the start of cruise | [BEN] [S]; 0.29 N / 4,043 kg = 7.2 × 10⁻⁵ m/s² at max [D] |
| Chemical thrusters | **12 redundant 10 N bipropellant** RCS thrusters (attitude + navigation Δv) | [BEN §3.3] [S] |
| Solar wings | 2 wings, **5 panels each** [SNIP: ESA deployment-test captions]; total area **≈42 m²** ("over 40 m²") [BEN] [S]; each wing **15 m** long [ESA-SEP3], [ESA-EB] [S] (**[!]** one ESA caption says 12 m, use 15 m); span ≈30 m [ESA-FS] [S] |
| Array power | **13 kW** peak, of which 10.3 kW goes to SEPS [BEN] [S]; 14 kW [WIKI] |
| Array temperature control | wings are rotated/tilted away from the Sun; panels kept below ≈200 °C [BEN] [S]; "operating at 190 °C with regular tilting to 75° away from the sun" [AIR] [S] |
| MTM radiator | ≈**9 m²**, plus a high-temperature MLI sunshield | [BEN §3.3] [S] |
| M-CAMs | **3** monitoring cameras, **black-and-white, 1024 × 1024 px**. No shutter, so images show read-out streaks. Mounted on the MTM "lower tanker floor", looking up the stack (§0a) | [ESA-MTM], [ESA-SELFIE]/[SNIP], [FK-MTM] [S]; directions [D] |
| Last selfies | 3 Sep 2026, **04:00–04:40 CEST** (02:00–02:40 UTC), all three cameras; MCAM1 shows the wing (right) and the spacecraft (left) | [ESA-SELFIE] [S] |
| SEP off for the last time | **15 June 2026** | [ESA-SEP3] [S] |

**2024 power anomaly [S unless noted]:**
- **26 Apr 2024**: at the start of a planned manoeuvre, the MTM "failed to deliver enough electrical power to the spacecraft's thrusters" [ESA-GL]. ESA reported it on 15 May 2024.
- By **7 May 2024** thrust was back to **≈90 %** of the previous level [SNIP: ESA, quoted in search results] [E].
- Cause: "unexpected electric currents between MTM's solar array" and the unit that extracts and distributes its power [ESA-FB4]. Less power was available for SEP.
- New trajectory announced **2 Sep 2024**: arrival moved from **5 Dec 2025 to November 2026** (≈11 months later) [ESA-FB4]/[SNIP], [WIKI], [JAXA-FS] p.57. The fourth Mercury flyby (4 Sep 2024, 165 km) was the first flyby of the new route.

## 3. MPO (Mercury Planetary Orbiter)

| Item | Value | Source |
| --- | --- | --- |
| Body size | **[!]** 2.4 × 2.2 × 1.7 m [ESA-MPO], [ESA-FS]; 3.9 × 2.2 × 1.7 m [BEN] (probably includes the radiator, which is 3.7 m wide). **Use 2.4 × 2.2 × 1.7 m for the box, plus the 3.7 m radiator** | [S] |
| Structure | "double-H" primary structure; heat-pipe inner walls carry the instruments; an outer thin cage holds the MLI; **two main propellant tanks in the centre** (+2 small auxiliary tanks) | [BEN §3.1], [SCI-SC] [S] |
| Mass | 1,819.8 kg wet / 1,146.6 kg dry / 673.2 kg propellant; payload 98.2 kg [BEN]; 85 kg payload [ESA-FS] | [S] |
| Radiator | **single −Y face**, **3.7 m wide**, never faces the Sun. It has **highly reflective angled fins** (polished, reflecting outward) against Mercury's IR, not louvres. It is split into segments; heat pipes feed it. A "flip-over" manoeuvre twice per Mercury year keeps it away from the Sun | [BEN §3.1.2], [ESA-MPO], [FK-MPO] [S] |
| Thermal load | Sun ≈14 kW/m² at perihelion + Mercury IR up to **5,400 W/m²** + albedo up to 600 W/m² | [BEN] [S] |
| MLI | outer layer **>360 °C**: a ceramic fabric with titanium layers [BEN]; ">50 layers, Nextel + titanium foils outermost"; "some surfaces will reach 400 °C" [AIR] | [S] |
| Interior | 0–50 °C; some instrument interfaces below −10 °C | [BEN] [S] |
| Solar wing | **single wing, 3 panels**, cells on one side; **70 % cells / 30 % OSR**; kept below **200 °C**; Sun incidence up to **84°**; span **7.5 m**; up to **1,000 W** in science | [BEN §3.1.1], [SCI-SC], [ESA-MPO] [S] |
| Power | ≈1,140 W average in science; 28 V regulated bus + battery for eclipses | [BEN] [S] |
| HGA | **[!]** 1.0 m "steerable one-metre-diameter" [SCI-SC]; **1.1 m** [FK-MPO]; a thermal-test article mentions a 1.5 m HGA [SNIP] (likely a test item). **Model 1.1 m; say "≈1 m" on screen.** X up/down + Ka down, mostly titanium for MORE stability, white high-temperature coating | [S] |
| MGA | X-band horn on a 2.007 m two-axis boom (cruise, MOI, safe mode); 2 × LGA (X) | [FK-MPO], [BEN] [S] |
| Data | >1,550 Gbit downlinked per Earth year | [BEN] [S] |
| AOCS | 4 reaction wheels, 3 star trackers (on the radiator panel), 2 IMUs, Sun sensors | [BEN], [SCI-SC], [FK-MPO] [S] |
| Main propulsion | **4 (×2 redundant) × 22 N** bipropellant (MON-3 + hydrazine) on the **nadir (+Z) face**, used only until the final orbit | [BEN §3.1.5], [SCI-SC] [S] |
| Attitude thrusters | **[!]** 4 redundant **5 N** hydrazine monoprop thrusters on the radiator [BEN]; "two redundant sets of four **10 N**" [SCI-SC]. **Use 5 N (journal)** | [S] |
| MAG boom | **3.2 m**, deployable | [SCI-SC] [S] |

**The 11 MPO instruments** [ESA-MPO], [BEN Table 2] [S]. Locations: "most of the apertures … continuously nadir pointing" (+Z) [BEN]. Placements named in [FK-MPO]/[SCI-SC] are given; others are **[E] nadir deck**.

| Instrument | One line | Where |
| --- | --- | --- |
| BELA | laser altimeter: topography (fired 700,000+ pulses in a 21.5 h test after 3 Sep 2026 [ESA-ARR]) | nadir [E] |
| ISA | Italian Spring Accelerometer: interior + relativity tests | inside, **+X panel** [FK-MPO] |
| MPO-MAG (MERMAG) | magnetometer | **3.2 m boom** |
| MERTIS | thermal-IR spectrometer: minerals and temperature | at the radiator [SCI-SC]; views nadir |
| MGNS | gamma-ray/neutron spectrometer: elements, polar volatiles | [E] |
| MIXS | imaging X-ray spectrometer: surface atoms | nadir [E] |
| MORE | radio science (Ka/X) via the HGA: gravity, core | HGA |
| PHEBUS | UV spectrometer: exosphere | behind the **−Y radiator**, rotating baffle |
| SERENA | neutral/ion particle analysers (ELENA, STROFIO, MIPA, PICAM) | MIPA on the −X panel behind the radiator [FK-MPO] |
| SIMBIO-SYS | HRIC + STC stereo + VIHI imaging spectrometer | nadir (blocked by the MTM in cruise) |
| SIXS | solar X-ray and particle monitor | **−Z panel**, views the Sun [FK-MPO] |

## 4. Mio (MMO)

| Item | Value | Source |
| --- | --- | --- |
| Shape | **octagonal prism** that fits inside a **1.8 m** circle | [BEN §3.2], [JAXA-FS] p.26, [ISAS-26] [S] |
| Height | **[!]** side panel **1.1 m** [BEN], [ESA-MMO]; **2.4 m including the antenna** [JAXA-FS]; 0.9 m [WIKI body text]. **Use 1.1 m body / 2.4 m overall** | [S] |
| Decks | upper/lower decks **40 cm** apart; central thrust tube + 4 bulkheads | [BEN] [S] |
| Mass | **255 kg** incl. N₂ | [BEN], [JAXA-FS], [ESA-FS] [S] |
| Spin | **15 rpm** (4 s period); counter-clockwise seen from the HGA side | [BEN], [JAXA-FS] p.35, [FK-MMO] [S] |
| Spin axis | almost perpendicular to Mercury's orbital plane; Sun at ≈90° to the axis | [BEN], [ESA-MMO], [ISAS-26] [S] |
| Side panels | upper part **70 % solar cells / 30 % OSR**, lower part OSR only; a 5° angled visor; white covers over gaps; Ge-coated Kapton/titanium-foil MLI | [BEN §3.2.2], [JAXA-FS] p.53 [S] |
| Temperatures | cells reach **230 °C**; leaving the shield brings swings of **−180 to +200 °C**; HGA back reaches **400 °C** | [JAXA-FS] p.54 [S] |
| Power | 50 V bus; Li-ion battery 23.5 Ah for the ≤2 h eclipse; ≈90 W | [BEN] [S]; [WIKI] |
| HGA | **80 cm flat helical-array antenna** (not a dish, so it does not focus sunlight), painted white; **despun** by the ADM, elevation −13° to +13° via the APM; X-band, 20 W; ≈16 kbit/s, ≈40 MB/day | [BEN §3.2.3], [JAXA-FS] p.54 [S] |
| MGA | MGA-RX (bi-reflector, deployable, lower deck) + MGA-TX (horn, upper deck) | [BEN], [JAXA-FS] [S] |
| Attitude | 2 Sun sensors + star scanner; **6 × 0.4 N cold-gas N₂** jets (4 tangential, 2 axial); 14.9 L tank, 3.69 kg N₂ | [BEN] [S] |
| Wire antennas | **4 × 15 m** = two pairs (WPT, MEFISTO); tip to tip ≈ 2 × 15 + 1.8 = **31.8 m** | [ISAS-26], [JAXA-FS], [ESA-MMO] [S]; span [D] |
| Masts | **2 × 5 m** (MAST: MGF magnetometer + PWI search coil); FK gives the MGF boom as 4.86 m | [ISAS-26], [ESA-MMO], [FK-MMO] [S] |
| Deployment order | after separation: MGA deploy, spin-up, Sun-angle control, comms on, health check, HGA link. Then spin-up to **20 rpm**; MEFISTO 5 m, WPT 5 m, MEFISTO 10 m, WPT 10 m, MEFISTO 15 m, WPT 15 m; then the MASTs; then a final spin-up and HGA link | [ISAS-26] p.21 [S] |
| Instruments (5, ≈45 kg) | **MPPE** (7 particle sensors: MEA1/2, MIA, MSA, HEP-ele, HEP-ion, ENA), **MGF** (magnetometer), **PWI** (plasma waves, electric field: MEFISTO, WPT, LF-SC, DB-SC, EWO, SORBET, AM2P), **MSASI** (sodium-exosphere imager), **MDM** (dust monitor) | [BEN Table 3], [ESA-MMO], [JAXA-FS] [S]; sub-sensor list [WIKI] |

## 5. MOSIF (sunshield + interface)

| Item | Value | Source |
| --- | --- | --- |
| Role | holds Mio on top of the MPO (mechanical + electrical interface) and shades it in cruise (Mio cannot spin while stacked) | [BEN §3.4], [ESA-MMO], [ISAS-26] [S] |
| Construction | **metal truss covered in MLI**; **conical** with an opening angle of ≈16° so Mio can drift sideways and wobble as it spins out | [BEN] [S] |
| Size | **1.8 × 3 m** | [ESA-MMO] [S] |
| Mass | 120.8 kg [BEN]; 125 kg [AIR] | [S] |
| Mio release | the Marman band was released **after** MTM separation. Mio is then held by one wire + a separation connector. The MPO's on-board procedure cuts the wire, and a **spiral spring** pushes Mio out **spinning** (Spin Ejection Device) | [ISAS-26] p.20–21 [S] |
| MOSIF jettison | stays on the MPO after Mio leaves; ejected **16 Dec 2026 (planned)**. The ejection mechanism is **not described** in any source read | [ESA-TL], [ESA-MOI], [ESA-ARR] [S] |

## 6. Launch

| Item | Value | Source |
| --- | --- | --- |
| Vehicle / flight | Ariane 5 ECA, flight **VA245** (serial 5105), long fairing | [WIKI-VA] [S]; [SNIP: Arianespace kit] |
| Time | **20 Oct 2018, 01:45:28 UTC** (19 Oct, 22:45:28 local) | [ESA-LAU], [WIKI-VA] [S] |
| Pad | **ELA-3**, Guiana Space Centre, Kourou | [WIKI-VA] [S] |
| Separation | **26 min 47 s** after liftoff [WIKI-VA]; "≈27 min" [SNIP: NSF] | [S] |
| Escape | hyperbolic excess speed ≈**3.475 km/s** (C3 ≈ 12.1 km²/s²), declination ≈ −3.8° | [WIKI-VA] [S]; C3 = 3.475² [D] |
| First signal | New Norcia, **02:21 UTC** | [ESA-LAU] [S] |

## 7. Cruise (7 years 1 month; 9 flybys)

| # | Flyby | Closest approach (UTC) | Altitude | Source |
| --- | --- | --- | --- | --- |
| 1 | Earth | 10 Apr 2020, **04:25** (06:24:58 CEST) | ≈12,700 km | [WIKI]; ESA time [SNIP] [S] |
| 2 | Venus 1 | 15 Oct 2020, **03:58:31** | **10,720 km** (16,773.6 km from the centre) | [WIKI]; ESA nav [SNIP] |
| 3 | Venus 2 | 10 Aug 2021, **13:52** | **552 km** (pre-flyby plan "550 km") | [WIKI]; [SNIP] |
| 4 | Mercury 1 | 1 Oct 2021, **23:34** (01:34:41 CEST 2 Oct) | **199 km** | [WIKI] |
| 5 | Mercury 2 | 23 Jun 2022, **09:44** | **200 km** | [WIKI]; **[!]** cosmos.esa.int planning table: 13:32 [SNIP]; use 09:44 |
| 6 | Mercury 3 | 19 Jun 2023, **19:34** | **236 km** | [WIKI]; **[!]** planning table 20 Jun 00:30, 200 km [SNIP]; use 19:34 / 236 km |
| 7 | Mercury 4 | 4 Sep 2024, **21:48** | **165 km** | [ESA-FB4] [S] |
| 8 | Mercury 5 | 1 Dec 2024, **14:23** (15:23 CET) | **37,626 km** (distant) | [WIKI]; ESA image [SNIP] |
| 9 | Mercury 6 | 8 Jan 2025, **05:59** (06:59 CET) | **295 km** | [WIKI]; ESA [SNIP] |

Note: the JAXA fact sheet lists Mercury 1 as 2021/10/2 and Mercury 4 as 2024/9/5 while saying "UTC" (p.23). These look like JST dates [!]; use the UTC dates above.

- **Total distance travelled: 9.9 billion km** over eight years [ESA-SEP3] [S]. Planned as "18 orbits around the Sun" [AIR] [S] (pre-delay plan).
- **SEP arcs**: planned ≈650 days of thrust (≈25 % of cruise), **>3 km/s** Δv; at first one engine, later two [BEN] [S]. The Mercury flybys bring the speed relative to Mercury down to **1.85 km/s**, and "five final thrust arcs" reduce it further for weak capture [BEN Fig. 12] [S] (pre-delay plan).
- **Selfies**: the 3 M-CAMs took the flyby and cruise selfies (Earth, Venus, Mercury); final set on 3 Sep 2026 [ESA-MTM], [ESA-SELFIE] [S]. ESA released a video, "MTM's selfie footage of BepiColombo's eight-year journey" (Sep 2026) [SNIP].
- The MTM's Mercury pass after separation: "roughly 130,000 km in late October" 2026 [SNIP: ESA] [E].

## 8. Arrival 2025–2026 (the key section)

**DONE (happened):**

| Date (UTC) | Event | Source |
| --- | --- | --- |
| 8 Jan 2025 05:59 | 6th and last Mercury flyby, 295 km | §7 |
| **15 Jun 2026** | SEP switched off for the last time | [ESA-SEP3] [S] |
| Jun–29 Oct 2026 | arrival-sequence simulation campaign (final simulation 29 Oct) | [ESA-ARR] [S] |
| 31 Aug 2026 | ESA press briefing | [ESA-ARR] [S] |
| **3 Sep 2026** | **MTM separation** (repo claim ✓). GO given at 10:03 UTC (12:00 CEST) [ESA-ARR]/[ESA-SEP3]; separation **≈12:00 UTC** (14:00 CEST) [ESA-SIG]; **[!]** preliminary Doppler at 12:41 UTC ("13:41 BST", [ESA-ARR]) vs "14:20 CEST" = 12:20 UTC [ESA-SEP3]; **AOS confirmation 13:49 UTC (15:49 CEST)** [ESA-SIG], [ESA-SEP3] vs 13:52 UTC [ESA-ARR] (use 13:49), via Cebreros + Malargüe. Distance from Earth >200 million km. The stack went into safe mode as planned, re-oriented and reported. The MTM is now dead (no computer, no antenna) and orbits the Sun | [S] |
| 15 Sep 2026 | all MPO instruments on together for the first time; BELA 21.5 h / 700,000+ pulses; MERTIS 22 h test; SIMBIO-SYS first image in space | [ESA-ARR] [S] |
| 24 Sep 2026 | first post-separation trajectory correction: MPO axial thrusters **8 min 42 s → 11.4 m/s** | [ESA-ARR] [S] |
| **21 Nov 2026** | **Mercury orbit insertion = weak-stability capture** (first ever at a planet). Re-orientation for the burn from **16:51 UTC**; burn start **18:24 UTC** at **635 km** altitude with the MPO's **four axial thrusters**; planned **37 min**. A software fault in attitude guidance/thruster control **stopped the burn early** and put the spacecraft into safe mode; **≈77 %** of the planned Δv achieved. Contact restored via New Norcia; capture confirmed ~01:00 local (22 Nov). Result: **75-hour orbit instead of 58 h**. The sequence was "adapted… with no additional thruster burns required". MPO–Mio separation and the MPO final orbit are not affected | [ESA-MOI], [ESA-ARR], [REG], [SPC] [S] |
| 23 Nov 2026 | ESA: "safe and on track". Latest dated update found | [ESA-ARR] [S] |

Derived/estimates for the insertion:
- **[D]** Apoherm of the orbits, **assuming periherm ≈ 635 km** (burn altitude; real periherm not published, so this is **[E]**): a = (GM·T²/4π²)^⅓. For 75 h, a ≈ 34,390 km and apoherm ≈ 63,300 km; for the planned 58 h, a ≈ 28,980 km and apoherm ≈ 52,400 km (GM = 22,032 km³/s², R = 2,439.7 km).
- **[E]** The 24 Sep burn gives 11.4 m/s ÷ 522 s = 0.022 m/s², i.e. ≈48 N on a ≈2,215 kg stack (MPO 1,819.8 + Mio 274.7 + MOSIF 120.8, less propellant already used). That is below 4 × 22 N = 88 N, so the thrusters probably did not all fire continuously at full thrust. At the same acceleration a full 37 min burn would be ≈48 m/s, and 77 % of it ≈37 m/s. Weak capture needs only a small Δv. **Do not put these on screen.**
- **[!]** The burn time "37 minutes" in some reports is the plan; ESA has not published the actual duration [ESA-MOI].

**STILL PLANNED (as of 1 Dec 2026):**

| Date | Event | Source |
| --- | --- | --- |
| late Nov – early Dec 2026 | small trajectory-correction burns before separation | [ESA-ARR] [S] |
| **9 Dec 2026** (10 Dec JST) | **Mio separation** (repo "9–10 Dec" ✓). Spring ejection while spinning, into Mio's 590 × 11,640 km polar orbit (the stack first manoeuvres into Mio's orbit) | [ESA-MOI], [ESA-TL], [ISAS-26], [JAXA-FS] [S] |
| late Dec 2026 | Mio: ≈1 week of eclipse season (wire deployment paused) + ≈1 week of solar conjunction (no contact) | [JAXA-FS] p.50–51 [S] |
| **16 Dec 2026** | **MOSIF jettison** from the MPO (repo ✓); the MPO then starts lowering its apoherm with its own thrusters | [ESA-TL], [ESA-MOI] [S] |
| 16 Dec 2026 → **10 Mar 2027** | MPO burns down to 480 × 1,500 km. The burns are split to cut gravity losses ("If we did it with fewer burns, we wouldn't have enough propellant", F. Budnik). A pre-arrival report said MOI starts "a sequence of 16 manoeuvres" | [ESA-TL], [SPC], [ESA-MOI] [S]; 16 burns [SNIP: techtimes] [E] |
| **6 Apr 2027** | science phase begins (both orbiters); nominal 1 Earth year, +1 year possible | [ESA-TL], [SPC] [S]; [AIR], [ISAS-26] |

## 9. Final orbits

| Orbiter | Orbit | Period | Source |
| --- | --- | --- | --- |
| MPO | **480 × 1,500 km**, polar (i = 90°) | "2.3 h" [ESA-MPO]/[AIR]; **2.36 h** [D] (a = 2,439.7 + 990 = 3,429.7 km, T = 2π√(a³/GM) = 8,502 s) | [S]/[D] |
| Mio | **590 × 11,640 km**, polar | "9.3 h" [ESA-MMO]; **9.30 h** [D] (a = 8,554.7 km, T = 33,494 s) | [S]/[D]; **[!]** ISAS gives 11,630 km [ISAS-26] (9.30 h either way); use 11,640 |
| Relative orientation | **coplanar** ("coplanar with Mio's orbit") | — | [SCI-SC] [S] |
| Thermal design of the orbit | at Mercury perihelion the apoherm is over the night side; at aphelion the periherm is over the sub-solar point | — | [ISAS-26] [S] |

## 10. Mercury

| Item | Value | Source |
| --- | --- | --- |
| GM | 22,032 km³/s² | [NSSDC] [S] |
| Radius | 2,439.7 km mean (2,440.5 equatorial) | [NSSDC] [S] |
| Orbit | a = 57.909 million km; perihelion 46.000; aphelion 69.818 million km; e = 0.2056; i = 7.004°; 87.969 d | [NSSDC] [S] |
| Orbital speed | 38.86–58.97 km/s (mean 47.36) | [NSSDC] [S] |
| Day | sidereal rotation 58.6 d; solar day 4,222.6 h ≈ 176 Earth days | [NSSDC] [S] |
| Solar flux | **perihelion ≈14,400 W/m² (10.6 × Earth); aphelion ≈6,250 W/m² (4.6 ×)**; mean 9,083 W/m² (6.67 ×) | [D] 1,361 W/m² × (1 AU/r)², r = 0.3075 / 0.4667 AU; mean [NSSDC] [S]. [BEN]: 14,500 / 6,290 W/m²; [ISAS-26]: 11 / 4.5 "Solar" |
| Mercury IR at the sub-solar point | 13.6 kW/m² (perihelion), 5.9 kW/m² (aphelion) | [ISAS-26] [S] |
| Surface temperatures | day ≈430 °C, night ≈ −170 °C (≈600 °C swing) [JAXA-FS]; night below −180 °C [ISAS-26]; sunward 590–725 K = 317–452 °C [NSSDC] [S]/[D] |

## 11. Why it is hard

- **Gravity well**: falling toward the Sun speeds the craft up, so it must brake continually. ESA: "even more energy is needed than sending a mission to Pluto" [SNIP: ESA factsheet text] [E]. Another ESA article hedges: "according to some estimates" [SNIP].
- **Numbers** **[D]** (circular, coplanar Hohmann, μ☉ = 1.327 × 10¹¹ km³/s²):
  - Earth→Mercury: departure v∞ = **7.5 km/s**, arrival v∞ = **9.6 km/s**. Capturing even into a barely bound orbit at 480 km then costs √(9.61² + 3.88²) − 3.88 ≈ **6.5 km/s**. Total ≈ **14 km/s** after leaving Earth.
  - Pluto: Hohmann departure v∞ ≈ **11.8 km/s**, with no braking needed for a flyby.
  - So Mercury capture costs more Δv than a Pluto flyby departure.
- **Solution**: 9 gravity assists (1 Earth, 2 Venus, 6 Mercury) + SEP (>3 km/s from ≈580 kg xenon) cut the speed relative to Mercury enough for a **weak-stability capture**, which allows "multiple attempts" at the first MOI manoeuvre [BEN §3.5] [S]. The Mercury flybys alone reduce v∞ to 1.85 km/s [BEN] [S]. One Mercury flyby changes the heliocentric speed by ≈2.1 km/s [SNIP: ESA] [E].
- **Heat**: up to ~10 × Earth's sunlight plus Mercury's IR (§10). Only one MPO face can radiate, the wings must tilt away from the Sun, and the MLI runs above 360 °C [BEN] [S].
- **Duration**: launch 20 Oct 2018 → capture 21 Nov 2026 = **8 years 1 month** [D]. Originally 7.2 years [BEN]; the 2024 power fault added ≈11 months.
- **Autonomy**: designed for 21 days of nominal operation without ground contact [AIR] [S]. MTM separation was done with "no opportunity for real-time intervention" [ESA-ARR] [S].

## 12. Vietnamese one-liners (on-screen captions)

1. **"Ba con tàu chồng lên nhau, bay chung 8 năm mới tách ra."** (MTM + MPO + Mio; 20/10/2018 → 3/9/2026; §1, §8 [S])
2. **"Sải cánh pin mặt trời gần 30 mét — dài hơn một chiếc máy bay chở khách cỡ nhỏ."** (≈30 m [ESA-FS] [S]; drop the plane comparison if it isn't checked)
3. **"Lực đẩy ion tối đa chỉ bằng sức nặng của ba đồng xu."** (290 mN; "three 1-euro coins" [ESA-EB] [S])
4. **"Khí xenon bắn ra với vận tốc 50 km/giây."** (50,000 m/s [ESA-MTM] [S])
5. **"Gần Sao Thủy, nắng gắt gấp hơn 10 lần ở Trái Đất."** (14,400 W/m² ≈ 10.6× at perihelion [D]; "10 times" [AIR] [S])
6. **"Lớp áo cách nhiệt bên ngoài nóng hơn 360 °C, bên trong vẫn chỉ 0–50 °C."** ([BEN] [S])
7. **"9 lần lướt qua hành tinh: 1 Trái Đất, 2 Sao Kim, 6 Sao Thủy."** (§7 [S])
8. **"Hành trình 9,9 tỷ km để đến hành tinh gần Mặt Trời nhất."** ([ESA-SEP3] [S])
9. **"Đến Sao Thủy tốn nhiều năng lượng hơn bay tới Sao Diêm Vương."** (ESA statement [E]; Δv check in §11 [D])
10. **"Mio quay 15 vòng mỗi phút và thả 4 dây ăng-ten, mỗi dây dài 15 mét."** ([BEN], [ISAS-26] [S])
11. *(spare)* **"21/11/2026: lần đầu tiên một tàu vũ trụ được một hành tinh 'bắt giữ nhẹ' (weak capture)."** ([ESA-MOI] [S])
12. *(spare)* **"Cú phanh bị ngắt sớm — chỉ đạt 77% — nhưng tàu vẫn vào quỹ đạo an toàn."** ([ESA-MOI] [S])

## 13. Repo conflicts and notes

- **public/models/MERCURY-SOURCES.md**: "MTM separated on 3 September 2026" ✓ [ESA-SEP3]. Two problems:
  - It says the .3ds is "documented by the ESA SPICE model readme". **The readme does not cover the .3ds** (only the OBJ files, in km) [SPICE-MOD]. Our GLB scale was checked independently (§0b).
  - Its closing line, "historical spacecraft are not drawn as operational satellites around Mercury today", **no longer fits BepiColombo**. Since 21 Nov 2026 the MPO + MOSIF + Mio stack is an operating satellite of Mercury (75 h orbit). Only the MTM is "historical".
- **unreal/py/split_bepicolombo.py docstring**:
  - "MTM … left on 3 Sep 2026" ✓.
  - "Mio separation on 9–10 Dec 2026" ✓ (still **planned**; 9 Dec UTC / 10 Dec JST).
  - "MOSIF… sheds on 16 Dec 2026" ✓ (planned).
  - Missing: the post-separation **bepi-mio.glb** should eventually show the **4 × 15 m wires and 2 × 5 m masts** (deployed over late Dec 2026 – early 2027, paused by eclipse/conjunction), which the ESA model lacks. Also the "bepicolombo-mcs" config (MPO + MOSIF + Mio) is the one **in Mercury orbit now** (until 9 Dec).
- Wikipedia's "MTM 2,615 kg incl. 1,400 kg xenon" is wrong (1,400 kg is the whole stack's propellant). Use [BEN] Table 1.
