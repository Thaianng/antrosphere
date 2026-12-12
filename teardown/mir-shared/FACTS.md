# MIR SPACE STATION (1986–2001): FACTS FOR THE 3D TEARDOWN + 85 s FILM (ASSEMBLY, LYAPPA, CORE INTERIOR, COLLISION, FIRE, DEORBIT)

Research date 12/12/2026. Tags: **[S]** sourced (key in §9), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, drawings, memory or a secondary source; method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**, see §8).
Builds on `scripts/crafts/MIR-FACTS.md` (dimensions, module shapes, 1995/1998 ports); not repeated here.
Frame (same as `scripts/crafts/mir.mjs`): Mir −X = forward = node axial port (+y in three.js); Mir +X = aft (core aft port, later Kvant-1's aft port); +Y = Kvant-2 ("top" lateral port in [MHH]/[MMC] drawings); −Y = Kristall 1990–95, then Spektr ("lower lateral port" [MMC p.13]); +Z = Priroda; −Z = Kristall + Docking Module (1995–2001). three.js: +y = −X, +x = +Y, −x = −Y, +z = +Z, −z = −Z.
Time: UTC unless marked. Moscow time: MSK = UTC+3 (winter), MSD = UTC+4 (summer). EDT = UTC−4, EST = UTC−5.

---

## 1. Assembly timeline and port occupancy, 1986–2001

### 1.1 Modules: launch, docking, relocation [S unless tagged]
| Module (Russian index) | Launch (UTC), launcher, site | First docking (UTC), port | Lyappa move(s) (UTC) | Mass at Mir | Sources |
|---|---|---|---|---|---|
| Core / base block, DOS-7 (17KS No. 12701) | **1986-02-19 21:28:23** (= 20 Feb 00:28 MSK), Proton-K, Baikonur LC200/39 | — | — | 20,100 kg [GCAT, AX, FOKIN 20.1 t]; 20,400 kg launch [MHH]; 20,900 kg "starting mass" [GCTC] | [GCAT], [MHH p.104] |
| Kvant-1 (37KE) + FSM tug (TsM-e) | **1987-03-31 00:06:16**, Proton-K, LC200/39 | Soft dock **1987-04-09 00:35** at core **aft (+X)**; hard dock **11 Apr** after EVA; FSM undocked **12 Apr 20:18** → Kvant's aft port became Mir's +X port | none (no Lyappa) | 11,050 kg [GCAT]; 11 t module + 9.6 t FSM = 20.6 t stack [MHH] | [GCAT], [WP-U], [MHH p.110–111] |
| Kvant-2 (77KSD No. 171-01) | **1989-11-26 13:01:41**, Proton-K, LC200/39 | 2 Dec approach aborted by Kurs at 20 m (closing too fast); docked **1989-12-06 12:21** at **−X** (12:22 [GCAT]) | **8 Dec 1989**: undock 07:19 → dock **+Y** 08:19 ("about 1 hr" [MHH]) | 19,565 kg launch [MHH]; 19,640 kg [RSW]; 19.5 t [FOKIN] | [GCAT], [WP-U], [MHH p.119] |
| Kristall (77KST No. 172-01) | **1990-05-31 10:33:20**, Proton-K, LC200/39 | 6 Jun attempt aborted (attitude-thruster failure); docked **1990-06-10 10:47** at **−X** | **11 Jun 1990** → **−Y** (time not found). 1995: see §1.2 | 19,640 kg [MHH, RSW]; 19.6 t [FOKIN] | [GCAT], [WP-U], [MHH p.123–124] |
| Spektr (77KSO No. 173-01) | **1995-05-20 03:33:22**, Proton-K, LC81/23 | **1995-06-01 00:56** at **−X** (01:00 [GCAT]) | **2 Jun 1995 ~20:00** → **−Y** (crew + TsUP jointly) | 19,640 kg [MMC]; 18.8 t [FOKIN]; 22,000 kg wet [GCAT] | [GCAT], [MMC p.13–16], [JSR-242/243] |
| Docking Module SO (316GK No. 1) | **1995-11-12 12:30:43**, Shuttle Atlantis STS-74, KSC LC39A | Fixed to Atlantis's ODS by the RMS on flight day 3; Atlantis docked to **Kristall** (at −Z) **1995-11-15 06:27:38** (1:28 a.m. EST); DM left on Kristall on undocking 18 Nov 08:15:44 | — (berthed by Shuttle RMS) | ~4,090 kg [MMC p.30]; 4.3 t [FOKIN] | [GCAT], [MMC p.30–33], [WP-STS] |
| Priroda (77KSI No. 174-01) | **1996-04-23 11:48:50**, Proton-K, LC81/23 | **1996-04-26 12:42** at **−X**, no problems (one of two battery strings lost in flight) | **27 Apr 1996**: undock 08:32 → dock **+Z** 10:06 | 19,700 kg [MMC p.42]; 19,470 kg [GCAT]; 19.3 t [FOKIN] | [GCAT], [WP-U], [MMC p.44] |

Kvant-1 docking drama, April 1987 [S MHH p.110–111 unless tagged]:
- 2 and 5 Apr: FSM main manoeuvres. 5 Apr: Igla homes on the core's aft port; crew (Romanenko, Laveikin, call sign "Tamyr") wait in Soyuz TM-2 ready to flee. At ~200 m Igla loses lock; Kvant/FSM **passes within 10 m** of Mir and drifts **400 km** away.
- 9 Apr, second attempt: soft dock (00:35 UTC [WP-U]). Kvant's probe will not retract fully, so no hard dock; the loose probe "wobbled", banging the docking collars.
- 11 Apr: unplanned EVA, **3 h 40 min**. They find a foreign object in the drogue, "probably a trash bag they had left between Progress 28 and Mir's drogue" (Astronautix: "a fabric strip" [AX]). TsUP extends the probe, they pull the bag out and throw it away, Kvant hard-docks on ground command.
- 12 Apr 20:18: FSM undocks [GCAT, WP-U]. 13 Apr: crew enters Kvant. Pressurised volume grows by 40 m³ to ~130 m³.
- Effect: the core's two 300 kgf main engines were blocked for good; from 1987 all reboosts were done by docked Progress/Soyuz [MHH p.105].

### 1.2 The 1995 shuffle (Kristall ×4, Spektr ×1), step by step
| Date (UTC) | Event | Source |
|---|---|---|
| 17 May | EVA: one Kristall array moved to Kvant-1 with the Strela crane | [MMC], [JSR-241] |
| 22 May | EVA: second Kristall array retracted (13 panels) for clearance | [MMC] |
| 22 May 23:42 | Progress M-27 leaves −X, freeing the axial port | [MMC p.13] |
| **26 May 23:07 → 27 May 00:36** | Kristall **−Y → −X** (89 min; MMC dates it 26 May) | [WP-U], [MMC], [JSR-242] |
| 28 May | 21-min "internal" EVA from the depressurised node: docking **cone (Konus) no. 2 moved −Y → −Z** | [JSR-242], [MMC] |
| **30 May** | Kristall **−X → −Z**; latched only on the **third attempt** (hydraulic-connection fault) | [!] [MMC], [JSR-242] **30 May**; [WP-U] 29 May |
| **1 Jun 00:56** | Spektr docks at −X (Kurs) | [WP-U], [JSR-242] |
| 2 Jun | 23-min node EVA: Konus **−Z → −Y** | [MMC] (2 Jun) |
| **2 Jun ~20:00** | Spektr **−X → −Y** (undock 19:53 per [WP-U], which dates it 3 Jun) | [!] [JSR-243], [MMC], [RUWIKI-ASPr] **2 Jun** |
| **10 Jun** | Kristall **−Z → −X** (moved up from 15 Jun because of a leaky −Z seal; 2 new batteries fitted first) | [MMC p.17], [JSR-243] |
| **29 Jun 13:00:16** | **STS-71 Atlantis docks to Kristall's APAS** at −X: first Shuttle–Mir docking, 10 people aboard, Mir + Atlantis = 220 t (record) | [WP-STS], [MMC p.20] |
| 4 Jul 11:09:42 | STS-71 undocks | [WP-STS] |
| **17 Jul 02:51 → 04:20** | Kristall **−X → −Z**, "a 90-min session" | [MMC p.24], [WP-U], [JSR-249] |
| 15 Nov 06:27:38 | STS-74 docks at Kristall (−Z) carrying the DM; the DM stays, so later Shuttles dock without moving Kristall | [MMC p.30–33] |

### 1.3 MASTER TABLE: who sat at each port, by date (modules + the Shuttle; drive the animation from this)
Ports: **AX** = node axial (−X); **AFT** = the core's aft port (+X) until Apr 1987, then **Kvant-1 aft** (the new +X end); **+Y, −Y, +Z, −Z** = node lateral ports. "Transient" = Soyuz/Progress (Appendix A/B). Times UTC [S WP-U, MMC, JSR, WP-STS; GCAT launches].

| From (UTC) | AX (−X) | AFT (+X) | +Y | −Y | +Z | −Z |
|---|---|---|---|---|---|---|
| 1986-02-19 21:28 launch | empty | empty | — | — | — | — |
| 1986-03-15 13:38 | Soyuz T-15 (first crew) | transient | — | — | — | — |
| 1987-04-09 00:35 | transient | **Kvant-1 + FSM** (soft dock; hard 11 Apr) | — | — | — | — |
| 1987-04-12 20:18 | transient | Kvant-1 (FSM gone); its aft port takes Soyuz/Progress | — | — | — | — |
| 1989-12-06 12:21 | **Kvant-2** | Kvant-1 + transient | — | — | — | — |
| 1989-12-08 08:19 | transient | ″ | **Kvant-2** | — | — | — |
| 1990-06-10 10:47 | **Kristall** | ″ | Kvant-2 | — | — | — |
| 1990-06-11 (time ?) | transient | ″ | Kvant-2 | **Kristall** | — | — |
| 1993-01-26 07:31 → 07-22 | ″ | ″ | ″ | Kristall + Soyuz TM-16 on its APAS (only Soyuz ever on Kristall) | — | — |
| 1995-05-27 00:36 | **Kristall** | ″ | Kvant-2 | empty | — | — |
| 1995-05-30 | empty | ″ | ″ | — | — | **Kristall** |
| 1995-06-01 00:56 | **Spektr** | ″ | ″ | — | — | Kristall |
| 1995-06-02 ~20:00 | empty | ″ | ″ | **Spektr** | — | Kristall |
| 1995-06-10 | **Kristall** | ″ | ″ | Spektr | — | empty |
| 1995-06-29 13:00 → 07-04 11:10 | Kristall + **Atlantis STS-71** | ″ | ″ | ″ | — | — |
| 1995-07-17 04:20 | transient (Progress M-28 from 22 Jul) | ″ | ″ | ″ | — | **Kristall** |
| 1995-11-15 06:27 | transient | ″ | ″ | ″ | — | Kristall + **DM** (+ STS-74 until 18 Nov 08:16) |
| 1996-04-26 12:42 | **Priroda** | ″ | ″ | ″ | — | Kristall + DM |
| 1996-04-27 10:06 | transient | ″ | ″ | ″ | **Priroda** | ″ |
| 1997-06-25 ~09:15 | transient | Kvant-1 (Progress M-34 away for TORU test) | ″ | **Spektr holed, sealed off** | ″ | ″ |
| 2001-01-27 05:33 | empty (uncrewed since 16 Jun 2000) | Kvant-1 + **Progress M1-5** (deorbit tug) | Kvant-2 | Spektr | Priroda | Kristall + DM |
| 2001-03-23 05:44 | entry interface; break-up ~05:52 (§7) | | | | | |

Shuttle dockings, all at the APAS on the DM except STS-71 [S WP-STS]:
| Mission | Docked (UTC) | Undocked (UTC) |
|---|---|---|
| STS-71 | 1995-06-29 13:00:16 (Kristall at −X) | 1995-07-04 11:09:42 |
| STS-74 | 1995-11-15 06:27:38 (brought the DM) | 1995-11-18 08:15:44 |
| STS-76 | 1996-03-24 02:50:10 | 1996-03-29 01:08:03 |
| STS-79 | 1996-09-19 03:13:18 | 1996-09-24 01:31:34 |
| STS-81 | 1997-01-15 03:54:49 | 1997-01-20 02:15:44 |
| STS-84 | 1997-05-17 02:33:20 | 1997-05-22 01:03:56 |
| STS-86 | 1997-09-27 19:58 | 1997-10-03 17:28:15 |
| STS-89 | 1998-01-24 20:14:15 | 1998-01-29 16:56 |
| STS-91 | 1998-06-04 16:58 | 1998-06-08 16:01 |

Docking-cone (Konus) detail: needed for the animation of any Lyappa move. Only the axial port and one lateral port carried a receiving cone (drogue); the others had flat covers, to save mass (the core was overweight in tests) and keep the node roomy as an airlock [S RUWIKI-ASPr]. Before a relocation two suited cosmonauts depressurised the node and moved a cone to the target port from inside ("internal EVA") [S MMC, JSR-242]. Cone moves found: 28 May 1995 −Y→−Z, 2 Jun 1995 −Z→−Y, 8 Dec 1995 "from +Z to −Z, where Priroda would dock" [S MMC p.34]. That last one is self-contradictory (Priroda went to +Z); read it as **a cone moved to +Z** [E].

### 1.4 Masses and pressurised volume
| Module | Mass at Mir (t) | Length (m) | Max Ø (m) | Pressurised volume (m³) | Source |
|---|---|---|---|---|---|
| Core | 20.1–20.4 | 13.13 | 4.15 (4.35 [GCTC]) | 90 sealed, 76 free | [MHH], [GCTC], [FOKIN] |
| Kvant-1 | 11.05 | 5.8 | 4.15 | 40 | [GCAT], [MHH] |
| Kvant-2 | 19.6 | 13.73 [MHH] / 12.2 [RSW] / 12.4 hull [GCTC] | 4.35 | 61.3 [MHH] / 61.9 [RSW] / 59 [GCTC] | |
| Kristall | 19.6 | 11.9 / 12.02 hull [GCTC] | 4.35 | 60.8 / 64 [GCTC] | [MHH], [RSW] |
| Spektr | 19.64 | 14.4 (8.8 pressurised + 5.6 open) | 4.35 | 61.9 / 62 | [MMC], [GCTC] |
| Docking Module | 4.09 | 4.7 (5.1 [FOKIN]) | 2.2 (2.9 [FOKIN]) | not found | [MMC] |
| Priroda | 19.7 | ~12 / 11.55 hull | 4.35 | 66 / 65 | [MMC], [GCTC] |
| **Sum of modules** | **≈114 t** [D] (MHH/MMC masses); 112.7 t [D] ([FOKIN] masses) | | | **≈381 m³ + DM** [D] | |

Station mass and volume by year:
| Date | Configuration | Mass | Tag |
|---|---|---|---|
| Feb 1986 | core | 20.1–20.4 t | [S] |
| Apr 1987 | core + Kvant-1 (+ Soyuz TM ~7 t, Progress ~7 t) | ~31.5 t modules, ~45 t with ships | [D] |
| Dec 1989 | + Kvant-2 | ~51 t modules; 65.8 t "complex" | [D] / [S AX] |
| Jun 1990 | + Kristall | ~71 t modules; 90.0 t with Soyuz TM + Progress M | [D] / [S AX] |
| 15 Nov 1994 | core, Kvant-1, Kvant-2, Kristall + Soyuz TM + Progress M | **93,649 kg**; 33 m long, ~28 m across the modules; habitable 372 m³ | [S MHH p.105] |
| 29 Jun 1995 | + Spektr, with Atlantis docked | Mir + Atlantis **220 t** | [S MMC p.20] |
| Nov 1995 | + DM, with Atlantis | Mir + Atlantis > 500,000 lb (227 t) | [S MMC p.33] |
| 1996–2001 | complete | **129.7 t** (285,940 lb); volume 350 m³ (12,400 cu ft) | [S WP-MIR], [NASA-URI] |
| 23 Mar 2001 | complete + Progress M1-5 | **135 t** | [S KLINKRAD], [ESA-FAQ] |
The 129.7 t vs 135 t gap is about one loaded Progress M1 (~7 t at launch [GCAT]), so treat 129.7 t as the station alone and 135 t as the deorbited stack [D].

---

## 2. The Lyappa arm (ASPr, "automatic re-docking system")
| Item | Value | Tag |
|---|---|---|
| Name | Official: Автоматическая система перестыковки (АСПр). "Lyappa" in Western texts, crew nickname "лапа" (paw) | [S RUWIKI-ASPr], [WP-Lyappa] |
| Carried by | Kvant-2, Kristall, Spektr, Priroda: one each, mounted on the module's left or right side according to its target port | [S MHH p.164], [RUWIKI-ASPr] |
| Fixture on Mir | The arm's head engages one of **two sockets on the outside of the node (transfer compartment), between the lateral ports** | [S RUWIKI-ASPr], [MHH Fig. 3-10] |
| Mechanism | Short, stiff electromechanical arm with **two hinges in different planes**: one lifts the module off the axis toward the side, the other turns it to the right side port. Spektr's version could move in both planes at once | [S RUWIKI-ASPr] |
| Sequence | (1) dock at −X with the module's own probe (Kurs); (2) cosmonauts fit a cone on the target lateral port (§1.3); (3) arm grips the node socket; (4) the probe unlatches/retracts and the module undocks; (5) the arm **swings the module 90°** in the plane of the axis and the target port; (6) the module's probe docks to the lateral port | [S WP-Lyappa], [MHH Fig. 3-10/3-11] |
| Control | Automatic from the module's own systems (Priroda ran it on its own batteries [MMC p.42]); crew or TsUP could take over (Spektr was moved under joint crew + TsUP control) | [S RUWIKI-ASPr], [MMC p.16] |
| **Duration** | "about 1 hr" (Kvant-2) [MHH]; "about 60 minutes" [RUWIKI-ASPr]; "a 90-min session" (Kristall, 17 Jul 1995) [MMC]. From undock→redock times: Kvant-2 **60 min**, Kristall 26/27 May 1995 **89 min**, Kristall 17 Jul 1995 **89 min**, Priroda **94 min** | [S] / [D] from [WP-U] |
| Speed | Low on purpose, with damping; no figure published. A 90° arc of a ~20 t module in ~60 min means a mean angular rate of only **0.025°/s** [D]; the swing itself was probably shorter than the whole undock-to-latch interval [E] | [S RUWIKI-ASPr] / [D] |
| Load case | Moving a ~20 t module relative to a ~20 t base block | [S RUWIKI-ASPr] |
| Design life | 7 relocations per arm. Kristall's arm made 5 moves (1990, 4× in 1995); its nearing end of life was one reason for the DM | [S RUWIKI-ASPr], [MMC p.30] |
| Total relocations | 8: Kvant-2 ×1, Kristall ×5, Spektr ×1, Priroda ×1 | [S RUWIKI-ASPr], [D] count of §1.1–1.2 |
| Animation | 90° swing at constant slow rate, ~60 s film time per move, about a hinge near the node socket. Pivot geometry not published | [M] |

---

## 3. Inside the Core module (base block)

### 3.1 Compartments (aft → forward) and axial positions
Positions are **y = metres from the aft docking face of the core** (same origin as `mir.mjs`).
| Part | Russian | Size | y range | Tag |
|---|---|---|---|---|
| Aft transfer chamber (tunnel to Kvant-1) | ПрК (PrK) | Ø 2.0 m, 2.34 m long, 7.0 m³; 1 window; SSVP drogue port; TV camera outside | ~0.2 → 2.6 | [S GCTC] size / [E] positions |
| Unpressurised aggregate compartment, wrapped round the PrK | АО | ODU propulsion: 2 × 300 kgf + 32 × 12.5–14 kgf thrusters | ~0.3 → 2.6 (outside only) | [S GCTC, RSW] |
| **Work compartment, large-diameter zone** = living zone / wardroom ("кают-компания") | РО, зона большого диаметра | Ø 4.15 m outside | ~2.6 → 5.3 | [S GCTC] / [E] breaks from `mir.mjs` |
| Frustum (cone) | | ~1.2 m long (Salyut 1 pattern) | ~5.3 → 6.5 | [S MHH Salyut 1] / [E] |
| **Work compartment, small-diameter zone** = control zone | РО, зона малого диаметра | Ø 2.9 m | ~6.5 → 10.3 | [S MHH] / [E] |
| Whole work compartment | РО | **7.7 m, 75.0 m³**, 9 windows (one **Ø 50 cm**, "No. 9") | 2.6 → 10.3 | [S GCTC]; 7.6 m living area [MHH] |
| Forward transfer compartment / node, sphere with 5 passive ports | ПхО | 2.78 m long, 6.85 m³, **4 windows**; ports Ø ~0.8 m hatches | ~10.3 → 13.13, sphere centre ~11.7 | [S GCTC] / [E] |
| Whole core | | 13.13 m; 90 m³ sealed, 76 m³ free; **14 windows** (4 + 9 + 1) | 0 → 13.13 | [S GCTC], [D] |
The split between the large zone (~2.7 m), the cone (~1.2 m) and the small zone (~3.8 m) is not published; it repeats Salyut 1 (small 3.8 m, cone 1.2 m, large 4.1 m [MHH]) cut to Mir's 7.7 m. **[E]**: an error of ±0.5 m in where the large zone ends is possible.
Clear interior: wall panels take roughly 0.25–0.3 m per side, so the clear section is about **3.5 m** in the large zone and **2.3 m** in the small zone [E from photos]. Hull: 2 mm chemically milled Al on 4 mm webs; 1.2 mm in the small zone; 2 mm radiator on 20 mm standoffs over the large zone; 25-layer MLI [S MHH p.106].

### 3.2 Up/down convention, colours, light
- Crews treated the interior as a room with a floor and a ceiling; the design enforces it [S DG7RO].
- **Small-diameter zone: dark-green floor, light-green walls. Large-diameter zone: brown floor, yellow walls. Both: white ceilings with fluorescent lights** [S MHH p.106]. NOVA describes the living zone with a "carpeted" floor, dark-green walls and a white ceiling [S NOVA]; DG7RO gives the operations area a dark-green carpet and light-green walls and the living area "soft pastel" colours [S DG7RO]. **Use MHH** (see §8).
- Galina Balashova designed the two-tone interior [S WP-Core].
- Which Mir axis is "floor": not stated anywhere. [MMC] calls −Y the "lower lateral port" and draws Kvant-2 (+Y) on top, so **floor = −Y side, ceiling = +Y** [E]. The two cabin windows are then on the ±Z walls ("starboard and port sides" [GCTC]).

### 3.3 Fittings, aft to forward ([E] positions from NOVA, MHH, GCTC, DG7RO and photos; method: order from the texts, sizes from GCTC volumes)
| y (m) [E] | Item | What the sources say | Tag |
|---|---|---|---|
| 2.6 | Aft hatch (Ø ~0.8 m) into the PrK tunnel toward Kvant-1 | Food lockers round this hatch [NOVA] | [S] / [E] size |
| 2.7–3.6 | **Sanitary compartment (ASU toilet + washbasin), 1.2 m³**, sealed, one side | "a sealed lavatory compartment ... in the wall aft of one of the [cabins]" [MHH]; "the aft end holds the personal hygiene area" [DG7RO]. Spherical hair-washing unit with rubber gaskets for head and hands [MHH] | [S] / [E] side = −Z [M] |
| 2.7–3.7 | **Two crew cabins (kayutas), 1.2 m³ each**, one on each side wall (±Z), "phone-box sized", sleeping bag on the wall, fold-out desk, **one small porthole each** | [S MHH], [NOVA], [GCTC], [WP-MIR]. Cabin box ≈ 0.7 deep × 0.9 wide × 1.9 tall m = 1.2 m³ | [S] / [D] box |
| 2.8–4.2 | **Treadmill** (BD-1 style; crew held down with bungee cords) on the floor, "directly in front of the rear tunnel" | [S NOVA], [WP-MIR]. Model name "BD-2" not confirmed in any source for Mir | [S] / [E] |
| 4.2–5.2 | **Galley table** (the wardroom centre): table with restraints and a heating niche (tins warmed 5–10 min), water heater, food warmer, refrigerator-freezer, **50 L water container** + dispenser | [S GCTC], [NOVA], [WP-MIR] | [S] / [E] |
| ~3–5 | Small trash airlock (for waste containers and small satellites) | [S GCTC], [MHH p.105] | [E] position, wall of the large zone |
| 5.3–6.5 | **Bicycle ergometer (velo-ergometer), retracts into the floor**; "sick bay" medical cabinet; body-mass measuring device; exercise "theatre" (video + music) | [S MHH] "sick bay ... in the frustum ... near the exercise area"; JPL: ergometer in the conical part. Model "VB-3" not confirmed | [S] / [E] |
| 6.5–8.8 | Small zone: storage drawers on the walls; Earth-observation porthole in the floor | [S MHH] | [E] position |
| 8.8–10.3 | **Central control post ("Pluton")**: console facing the forward docking unit, 2 TV screens for TsUP; **4 more screens in pairs either side of the node hatch, one per lateral module**; caution-and-warning panel; **TORU** manual-docking station (used on 25 Jun 1997) | [S MHH p.106], [GCTC], [SP-photo] | [S] / [E] position |
| 10.3 | Forward hatch into the node; node = airlock for EVAs before Kvant-2 and for cone moves | [S MHH], [MMC] | |
- **The "large window at the central post"**: no source puts it there. GCTC only says one of the 9 RO windows is Ø 50 cm. Treat a big window at the post as **[M]** unless a photo shows it.
- Showers: MHH lists the shower in Kvant-2 (below); DG7RO puts a shower in the core's hygiene area. Early Salyut-style showers existed, but **Kvant-2 is the documented Mir shower** [E].
- Two toilets (core + Kvant-2) and two treadmills (core + Kvant-2) [S WP-MIR]; GCTC also lists a treadmill in Kristall (§8).
- Exercise target: 10 km on the bike + 5 km on the treadmill per person per day [S WP-MIR].
- Electronics: Argon-16B computer (1986), Salyut-5B from 1990; "seven machines on Mir" [S MHH, RSW].

### 3.4 The other modules (1–2 lines each)
- **Kvant-1** (aft): two pressurised compartments + an unpressurised instrument bay (~20 m³). The laboratory compartment has its own control post, star sensors, and **6 gyrodynes on the ceiling**. Elektron O₂ electrolyser and CO₂ removal. Small airlock for the Glazar UV telescope; Roentgen X-ray observatory (~1,000 kg of instruments). It became the **aft passage to the Kvant-1 aft port (Soyuz/Progress)**, and the Feb 1997 fire was here [S MHH, GCTC].
- **Kvant-2** (+Y): three compartments. (1) Instrument-cargo: module control post, **hygiene section with shower cabin** (a metal booth with warm air; water hard to dry off) and washbasin, urine-to-water regeneration, Rodnik water tanks (300 L/420 kg). (2) Instrument-science compartment. (3) **EVA airlock with the first outward-opening Soviet hatch, Ø 1.0 m**, 2 Orlan-DMA suits, and the **YMK / Ikar "flying armchair"** (218 kg): Serebrov flew it to 33 m on a tether (1 Feb 1990, EVA 4 h 59 min), Viktorenko to 45 m (5 Feb 1990). Stowed in Kvant-2 until 1996 [S MHH p.121, 164; GCTC; WP-K2].
- **Kristall** (−Z): instrument-cargo compartment with materials furnaces **Krater-V, Optizon-1, Zona-2, Zona-3** (+ Gallar, CSK-1), Ainur electrophoresis, Svet greenhouse, cargo stowage in floor/ceiling panels (GCTC adds a treadmill); transfer-docking compartment with **2 APAS-89** (axial + lateral) and the Glazar-2 airlock [S MHH, RSW, GCTC].
- **Spektr** (−Y): 8.8 m pressurised + 5.6 m open truss; Earth/atmosphere sensors (Astra-2, Faza, Feniks, Grif, Lira, Pion, Taurus, MIRAS), **754.5 kg of US biomedical gear** (2 freezers); 4 arrays, 132 m², ~half the station's power. **Sealed off from 25 Jun 1997** [S MMC p.14, GCTC, WP-Spektr]. Foale's sleeping place and belongings were in Spektr at the collision [E memory].
- **Priroda** (+Z): Earth-remote-sensing module from 12 nations: Travers SAR, IKAR radiometers, MOMS-2P, Istok-1, MSU-SK, Ozon-M, Alisa lidar; 168 batteries for free flight (bagged after docking); no solar array; three lengthwise sections, 2 windows on the left side [S MMC p.42–43, GCTC].

---

## 4. Orbit and life numbers
| Item | Value | Tag |
|---|---|---|
| Inclination | **51.6°** | [S MHH], [GCAT] |
| Altitude | first 235 km mean, raised to **330 km** in days (1986) [S MHH]; usually **~350–400 km** during operations [E memory]; 224 × 230 km on 19 Mar 2001 [S JSR-449]. WP infobox: 354 × 374 km [S WP-MIR] | |
| Period / speed | **91.5 min, 7.70 km/s at 350 km; 92.6 min, 7.67 km/s at 400 km**; ~15.6–15.7 orbits/day [D] (circular orbit, μ = 398,600 km³/s², R = 6,378 km). WP: 91.9 min, 7.7 km/s [S] | |
| Orbits flown | **86,331** | [S NASA-URI], [FOKIN], [RSW-2001] |
| In orbit | **5,511 days** (15 y 32 d) | [S WP-MIR], [FOKIN]; [D] 19 Feb 1986 21:28 → 23 Mar 2001 ~05:59 = 5,510 d 8.5 h |
| Days occupied | **4,592** [WP-MIR] / 4,594 [FOKIN] | [!] → 4,592 |
| Longest continuous occupation | **3,644 days**: Soyuz TM-8 launch **5 Sep 1989 21:38:03** → Soyuz TM-29 landing **28 Aug 1999**; record passed by the ISS on 23 Oct 2010 | [S WP-MIR] 3,644; [D] dates (TM-8 launch [GCAT]; 3,644 d exactly to 28 Aug 1999). Mir had been empty Apr–Sep 1989 |
| Principal expeditions | **28** (EO-1 to EO-28); last crew (Zalyotin, Kaleri, EO-28) left on Soyuz TM-30 **16 Jun 2000** | [S FOKIN], [NASA-URI] |
| Crewed vehicles | **39 crewed missions = 30 Soyuz (1 Soyuz T-15 + 29 Soyuz TM) + 9 Shuttles**; plus uncrewed Soyuz TM-1 (1986) | [S WP-HUM], [WP-U] |
| Progress | **64** (18 Progress, 43 Progress M, 3 Progress M1); 10 carried Raduga return capsules | [S WP-MIR], [WP-U] |
| All launches / dockings | 110 spacecraft launched to Mir, 121 dockings (incl. redockings, relocations) | [S RSW-2001] |
| People | **104** cosmonauts/astronauts from **12 nations** ("13 countries and agencies" [NASA-URI]; 105 [WP-MIR]) | [!] → 104 |
| EVAs | ~80 | [S WP-MIR] |
| Most aboard | **10** (STS-71 docked, 29 Jun–4 Jul 1995); 6 without a Shuttle (from 26 Nov 1988) | [S MMC], [WP-HUM] |
| Polyakov record | Launched **Soyuz TM-18, 8 Jan 1994 10:05:34**, landed **Soyuz TM-20, 22 Mar 1995 04:04:05** → **437 d 17 h 58 min 31 s** (often rounded to 438 d). Passed the 365-day record on 9 Jan 1995 | [S GCAT launch], [WP-POL]/Guinness, [MMC p.4]; [D] interval checked |
| Shuttle–Mir | 11 Shuttle flights: STS-60 (Krikalev aboard, no Mir visit), STS-63 (rendezvous to 11 m, Feb 1995) and the 9 dockings, 7 NASA long-duration astronauts (Thagard, Lucid, Blaha, Linenger, Foale, Wolf, Thomas), ~1,000 US days | [S WP-MIR], [NASA-URI] |
| First Shuttle docking | **STS-71, 29 Jun 1995 13:00:16**, 216 nmi (400 km) over Lake Baikal | [S WP-STS], [MMC p.20] |
| Science | 240+ instruments from 27 countries, 11.5 t; 375 experiment types 1986–2000, 1,690 GB of data, >4,700 kg of results returned | [S FOKIN] |
| Cost | US$4.2 billion (Koptev, 2001) | [S WP-MIR] |

---

## 5. The Progress M-34 collision, 25 June 1997
| Item | Value | Tag |
|---|---|---|
| Crew (EO-23) | Cdr **Vasily Tsibliyev**, FE **Aleksandr Lazutkin**, NASA **Michael Foale** | [S JSR-325], [SP] |
| Vehicle | Progress M-34 (No. 234), launched 6 Apr 1997 16:04:05; docked at Kvant-1 aft 8 Apr 17:30; **undocked 24 Jun 10:22** for a redocking test; launch mass 7,156 kg (~7 t at impact) | [S GCAT], [JSR-325] |
| Test | Second **TORU** test (manual remote control by the commander from the core's TORU station) to see if Progress could fly without the Ukrainian-made **Kurs**. Kurs radar **switched off** to avoid interference with the TV picture. The crew judged range with a hand-held laser rangefinder and a stopwatch. The first test (Progress M-33, **4 Mar 1997**) had also nearly hit | [S DILL], [WP-U], [JSR-325] |
| Approach | Target: Kvant-1 aft port. Approach from ~7 km above Mir [E: NASA document quoted in a search snippet, not opened]. TV picture poor; Progress hidden behind arrays until **~90 s before planned docking**; braking begun 4 min before docking but too late | [S DILL] / [E] |
| **Time of impact** | **≈09:18 UTC** (5:18 a.m. EDT, 13:18 MSD) [S NASA-POSA, JSR-325]; "around 09:10" (V. Agapov) [S JSR-326]; first report to the ground ≥09:17 (comm pass) [S JSR-326] | [!] → **~09:15 ± 5 min** |
| Closing speed | **~3 m/s** at contact | [E] NASA Safety Center case study (quoted in a search result; the PDF did not load) |
| What it hit | A **Spektr solar array** (holed, about half a panel sheared), then a **radiator** (badly buckled), then **Spektr's hull** near its base | [S JSR-325], [CRASH], [SP] |
| Hole | "about the size of a postage stamp" / ~1 inch (2–3 cm²); never found from inside | [S CRASH] (AP), [JSR-331] |
| Pressure | Station normal ~750 mm Hg; Spektr fell to **480 at 09:28** and kept falling; rest of station bottomed at **675**, stabilised at **692** after the hatch closed (nominal 660–850) | [S NASA-POSA] |
| Sealing Spektr | Cables and ducts ran through Spektr's open hatch. Crew pulled connectors; **Lazutkin cut the last live cables with a knife (sparks)**; they put a cover (hermetic plate) on the node-side hatch and the pressure difference held it. **Hatch closed by 09:38** | [S DILL], [JSR-326] |
| Power | Spektr's 4 arrays (~half of Mir's power) lost; cutting the cables also cut off Kristall's array power routed through Spektr. "as much as 50 percent" lost | [S JSR-325], [CRASH], [WP-Spektr] |
| Tumble | ~**1°/s** spin after impact; Mir's gyrodynes dropped out on low power; Foale estimated the spin by his thumb against the stars; the spin was stopped with thruster firings (Soyuz) to point the arrays at the Sun | [S NASA-POSA], [SP] |
| Recovery | Thermal control, ventilation (Kvant-2, Kristall), Vozdukh, urine processor shut down to save power; Progress M-35 delayed to 5 Jul; Progress M-34 deorbited 2 Jul 05:34. **Internal EVA 22 Aug 1997**: Solovyov + Vinogradov (EO-24) depressurised the node (09:59; restarted ~10:45 after a glove leak), opened Spektr 11:14, Vinogradov inside 11:38, cables connected through a **new hatch cover with feed-throughs** by 13:00, hatch sealed 14:30, repress done 15:03 (NASA time 5 h 04 min). A second internal EVA (20 Oct 1997) let two arrays track the Sun again; power back to ~70 % of pre-collision | [S JSR-326/331], [WP-Spektr], [CRASH] |
| Spektr afterwards | Depressurised and isolated until deorbit; an EVA on 6 Apr 1998 braced the damaged array | [S WP-Spektr], [MIT-MISH] |
| Which array was hit | Not stated in any source found; `mir.mjs` uses the +Z array of the pressurised part [M] | [M] |

---

## 6. The Kvant-1 fire, 23 February 1997
| Item | Value | Tag |
|---|---|---|
| Time | **23 Feb 1997 19:35 UTC** (22:35 MSK), during the EO-22/EO-23 handover, "shortly after dinner" | [S JSR-316], [NASA-FIRE] |
| Crew aboard (6) | **Korzun, Kaleri** (EO-22), **Reinhold Ewald** (Germany), **Tsibliyev, Lazutkin** (EO-23), **Jerry Linenger** (NASA). Lazutkin lit the candle | [S JSR-316], [NASA-FIRE] |
| Cause | A **Vika / TGK solid-fuel oxygen generator ("oxygen candle")**, a lithium perchlorate cartridge in **Kvant-1**, burst into flame. The units had run >2,500 times without trouble. Most likely cause after 2 years of study: **latex glove material** contaminating the cartridge | [S NASA-FIRE], [JSR-316] |
| Flame | metre-long ("three-foot") blowtorch flame with sparks and molten metal; it blocked the way to one of the two Soyuz (Soyuz TM-24 at the Kvant-1 end) | [S JSR-325], [NASA-FIRE] |
| Duration | **90 s** (TsUP, first reports [JSR-316]) vs **14 min** (Linenger; JSR-325 "lasted 14 minutes") | [!] → **"up to 14 minutes"** (§8 item 7) |
| Fighting it | Korzun and Kaleri; 3 foam extinguishers; crew in oxygen masks/respirators; heavy smoke ~5 min (JSR) and masks for **2.5 h**; life support cleared the air over hours | [S JSR-316], [NASA-FIRE] |
| Damage | Charred Kvant-1 panels, no structural damage, no lasting harm to the crew | [S NASA-FIRE] |

---

## 7. Deorbit, 23 March 2001
### 7.1 Progress M1-5 (deorbit tug)
- Launched **24 Jan 2001 04:28:42** (Soyuz-U-PVB, Baikonur Site 1); 2,677 kg of propellant (NASA: 5,900 lb); slow 3-day rendezvous to save fuel [S GCAT, RSW-2001, NASA-URI].
- Docked to **Kvant-1 aft port, 27 Jan 2001 05:33 UTC** (08:34 MSK), to an uncrewed Mir [S GCAT, RSW-2001, WP-U].

### 7.2 Sequence on 23 Mar 2001 (UTC = MSK − 3 h; DST started only on 25 Mar)
| Event | UTC | Detail | Source |
|---|---|---|---|
| Orbit before | 19 Mar | 224 × 230 km × 51.6° (natural decay to ~215–220 km) | [S JSR-449], [KLINKRAD] |
| **Burn 1** (DPO thrusters, orbit 15) | **00:31:59** | **1,293.8 s, 9.28 m/s** → **219.2 × 188.2 km** | [S RSW-2001], [KLINKRAD] 9.3 m/s |
| **Burn 2** (DPO, orbit 16) | **02:00:24 → 02:24:28** | **1,444.6 s, 10.40 m/s** → **216 × 158 km** (plan 218.5 × 158.9) | [S RSW-2001], [KLINKRAD] 10.4 m/s |
| Two-orbit coast | | | [S WP-DEORB] |
| **Burn 3** (DPO + main SKD engine, orbit 02 of the next day count) | **05:07:36** at 215.2 km | planned cutoff 05:27:03 (23.5 m/s) but run **to propellant depletion**, ~22–23 min; total **≈28 m/s** [KLINKRAD]; perigee below ~80 km (ESA plan ~82 km) | [S RSW-2001], [KLINKRAD], [JSR-449], [ESA-FAQ] |
| Loss of ground contact | 05:31:13 | engines still firing | [S RSW-2001] |
| **Entry interface (100 km)** | **05:44:04** | near Nadi, Fiji | [S RSW-2001], [WP-DEORB] |
| Seen from Fiji | ~05:50 | "multiple bright reentry bodies" overhead, evening sky | [S JSR-449], [WP-DEORB] |
| **Break-up starts** | **05:52:34 at ~80 km** (NASA: ~50 miles) | solar arrays and modules tear off first [E] | [S RSW-2001], [NASA-URI] |
| Altitude checks | 05:54 68 km; 05:55 63.8 → 60 km; 05:56 39 km | | [S RSW-2001] |
| GCAT "decay" | 05:55 at **26.22°S 175.88°W** | McDowell's reentry point | [S GCAT] |
| **Debris splash** | **~06:00** (06:00:13 [RSW]); "ceased to exist 05:59:24" [WP-DEORB] | | [S] |
| Impact zone | centre **~40°S 160°W**, South Pacific ~3,000 km east of New Zealand; ellipse ~6,000 × 200 km (3,500 km downrange + 2,500 km uprange, ±100 km); Klinkrad assumed 2,500 × 100 km; earlier plan 47°S 140°W | [S KLINKRAD], [JSR-449], [FOKIN], [RSW-2001], [ESA-FAQ] |
| Mass | **135 t** deorbited; **20–35 t** (ESA: 30–40 t, 20–30 %) expected to survive to the sea | [S KLINKRAD], [ESA-FAQ], [RSW-2001] |
| Casualty risk | Uncontrolled at 51.6° would be ~1/7,000; controlled: "virtually zero" | [S KLINKRAD] |

---

## 8. Contradictions and choices
1. **Kristall's move to −Z (1995)**: 29 May [WP-U] vs 30 May [MMC, JSR-242] → **30 May** (two contemporary primary accounts).
2. **Spektr to −Y**: 3 Jun 19:53 [WP-U] vs 2 Jun ~20:00 [MMC, JSR-243, RUWIKI-ASPr] → **2 Jun ~19:53–20:00 UTC**; WP-U's date is a day off.
3. **Kvant-1 launch time**: 00:06:16 [GCAT] vs 00:16 [AX] → **00:06:16** (McDowell is the reference log).
4. **Kvant-1 "docking" date**: 9 Apr (soft dock) [MHH, WP-U, FOKIN] vs 12 Apr 20:18 ("attached" in GCAT = FSM gone) → animate the soft dock on 9 Apr, hard dock on 11 Apr, FSM departure on 12 Apr.
5. **Priroda docking**: 26 Apr [MMC, WP-U, GCAT] vs "27.04.1996" in Fokin's table (= relocation day) → **26 Apr 12:42**.
6. **Collision time**: 09:18 [NASA 5:18 EDT, JSR-325] vs ~09:10 [Agapov, JSR-326; Spacefacts] vs 09:15 [CNN] → use **"about 09:15 UTC"**; for a clock on screen use 09:18 (the NASA figure).
7. **Fire date and duration**: NASA 2022 article says **24 Feb**; JSR gives **23 Feb 19:35 UTC** (22:35 Moscow, still 23 Feb everywhere west of UTC+4:25) → **23 Feb 1997**. Duration 90 s (TsUP) vs 14 min (Linenger, later JSR) → say "**up to 14 minutes**" (the official 90 s was revised down by everyone on board).
8. **Burn 1 duration**: 1,293.8 s [RSW-2001] vs 1,244 s [spaceref status report, seen only in a search result] → **1,294 s** ("nearly 22 minutes" [NASA-URI] agrees).
9. **Perigee figures**: WP-DEORB's "165 × 220 km" and "188/158 km" mix pre-burn plans with results → use RSW's table (188.2, then 158 km).
10. **Final mass**: 129.7 t [WP-MIR, NASA 285,900 lb] vs 135 t [KLINKRAD, ESA-FAQ] vs 130 t [ESA release] → 129.7 t = station; **135 t = what was deorbited** (with Progress M1-5).
11. **Days occupied**: 4,592 [WP-MIR] vs 4,594 [FOKIN] → 4,592 (difference = counting of partial days).
12. **Visitors**: 104 [NASA-URI, RSW] vs 105 [WP-MIR]; 12 nations vs "13 countries and agencies" (ESA counted) → **104 people, 12 countries**.
13. **Colour scheme**: MHH (green small zone, brown/yellow large zone, white ceilings) vs NOVA (dark-green walls in the living zone) vs DG7RO (pastels in the living area) → **MHH** (1995 NASA reference using Russian material; photos of the 1990s core show light/yellowish walls and green panels in the control zone [E]).
14. **Module lengths**: Kvant-2 13.73 m [MHH] vs 12.2 [RSW] vs 12.4 hull [GCTC]; Kvant-1 5.8 vs 5.3; DM 4.7 vs 5.1 → keep `MIR-FACTS.md` values (MHH/MMC), note hull vs overall.
15. **Lyappa duration**: "about 1 h" vs "90-min session" → both right: 60 min for Kvant-2 (1989), ~90 min for the 1995–96 moves [D from WP-U times].
16. **Konus move 8 Dec 1995**: MMC says "+Z to −Z, where Priroda would dock", but Priroda docked at +Z → the cone went **to +Z**; source text likely swapped.
17. **Treadmills**: core + Kvant-2 [WP-MIR] vs a treadmill in Kristall [GCTC] → both may be true at different times; core treadmill is certain.
18. **Wikipedia list errors to ignore**: Progress M-27 listed as 1996 (it is **11 Apr–22 May 1995** [MMC]); Progress M-39 second docking "until 27 Oct 1998 23:03" overlaps Progress M-40 docking 27 Oct 05:34 at the same port, so one of those times is wrong (open).

Open items (not resolved by any source found): exact large/small-zone break inside the core; exact time of the 11 Jun 1990 Kristall relocation; Soyuz ports for 1987–2000 transfers (Appendix B is partial); which Spektr array was hit; closing speed at impact (only the case-study ~3 m/s); hard-dock clock time on 11 Apr 1987.

---

## 9. Sources (key)
- [GCAT] J. McDowell, GCAT launch log + satcat (planet4589.org/space/gcat/data/derived/launchlog.html; tsv/cat/satcat.tsv), updated 11 Dec 2026.
- [JSR-n] J. McDowell, *Jonathan's Space Report* No. n: 241, 242, 243, 249 (1995); 316 (Mar 1997), 325 (25 Jun 1997), 326 (5 Jul 1997), 331 (23 Aug 1997); 449 (23 Mar 2001). planet4589.org/space/jsr/back/news.n.txt
- [MHH] D. Portree, *Mir Hardware Heritage*, NASA RP-1357 (1995), ntrs.nasa.gov/citations/19950016829 (pp. 103–124, 160–166).
- [MMC] NASA JSC, *Mir Mission Chronicle Nov 1994–Aug 1996* (SP-4225 documentation, mirfinal.pdf).
- [WP-U] Wikipedia, "List of uncrewed spaceflights to Mir" (table data from A. Anikeev *Manned Astronautics – Figures & Facts* and McDowell), read 12 Dec 2026.
- [WP-HUM] Wikipedia, "List of human spaceflights to Mir"; [WP-SOY] Soyuz T-15/TM-x infoboxes; [WP-STS] STS-71…91 infoboxes; [WP-MIR] "Mir"; [WP-DEORB] "Deorbit of Mir"; [WP-Spektr] "Spektr"; [WP-K2] "Kvant-2"; [WP-Core] "Mir Core Module"; [WP-POL] "Valeri Polyakov"; [WP-Lyappa] "Lyappa arm".
- [RUWIKI-ASPr] ru.wikipedia, "Автоматическая система перестыковки (станция «Мир»)".
- [GCTC] Gagarin Cosmonaut Training Centre description of Mir modules, English translation at suzymchale.com/articles/tspkmir.html.
- [FOKIN] V.E. Fokin, "35 years since the launch of Mir's first module", *Пилотируемые полёты в космос* 3(40)/2021, GCTC (Table 1: module masses, lengths, dates).
- [RSW] A. Zak, RussianSpaceWeb module pages; [RSW-2001] "Mir space station deorbits in 2001" (mail.russianspaceweb.com/mir_2001.html).
- [AX] M. Wade, Encyclopedia Astronautica, Mir.
- [NOVA] PBS NOVA Online, "Tour of Mir: Core Module" (pbs.org/wgbh/nova/mir/core.html).
- [DG7RO] qsl.net/dg7ro/mirinfo/md_base.htm (amateur summary of the base block).
- [SP] NASA SP-4225 multimedia, "Progress collision"; [SP-photo] SP-4225 nasa1 photo 6 caption (central post).
- [NASA-POSA] NASA Mir program status report, 25 Jun 1997 (web.mit.edu/16.423/www/MirMishapWeb/POSAJun25'97.html); [MIT-MISH] same site, "Mir Mishaps 1997–1998".
- [CRASH] qsl.net/d/dg7ro/afu/mir_news/crash.txt (1997 compilation of AP, NASA, JSR reports).
- [DILL] T. Dillinger et al., "NASA HFACS … Mir-Progress mishap", 13th IAASS Conference 2024, NTRS 20240011198.
- [NASA-FIRE] NASA, "25 Years Ago: Fire Aboard Space Station Mir" (2022).
- [NASA-URI] J. Uri, NASA, "20 Years Ago: Space Station Mir Reenters Earth's Atmosphere" (2021).
- [KLINKRAD] H. Klinkrad, "On-ground risk … re-entries", 3rd European Conference on Space Debris, 2001 (SDC3 paper 57).
- [ESA-FAQ] ESA, "Mir FAQs – About the re-entry" (21 Mar 2001).

---

## Appendix A. Progress at Mir's axial ports (every docking; ready for the animation) [S WP-U; dates UTC]
"core aft +X" = the core's aft port before Kvant-1; "Kvant-1 aft +X" = after Apr 1987; "node axial −X" = forward port. Two fixes applied: Progress M-27 → 1995; Progress M-5/M-9 cells repaired. See §8 item 18 for the M-39/M-40 clash.

| Vehicle | Port | Docked (UTC) | Undocked (UTC) |
|---|---|---|---|
| Progress 25 | core aft +X | 1986-03-21 11:16 | 1986-04-20 19:24 |
| Progress 26 | core aft +X | 1986-04-26 21:26 | 1986-06-22 18:25 |
| Progress 27 | core aft +X | 1987-01-18 07:26 | 1987-02-23 11:29 |
| Progress 28 | core aft +X | 1987-03-05 12:42 | 1987-03-26 05:06 |
| Progress 29 | Kvant-1 aft +X | 1987-04-23 17:04 | 1987-05-11 03:10 |
| Progress 30 | Kvant-1 aft +X | 1987-05-21 05:50 | 1987-07-19 00:19 |
| Progress 31 | Kvant-1 aft +X | 1987-08-05 22:27 | 1987-09-21 23:57 |
| Progress 32 | Kvant-1 aft +X | 1987-09-26 01:08 | 1987-11-10 04:09 |
| Progress 32 (redock) | Kvant-1 aft +X | 1987-11-10 05:47 | 1987-11-17 19:24 |
| Progress 33 | Kvant-1 aft +X | 1987-11-23 01:39 | 1987-12-19 08:15 |
| Progress 34 | Kvant-1 aft +X | 1988-01-23 00:09 | 1988-03-04 03:40 |
| Progress 35 | Kvant-1 aft +X | 1988-03-25 22:21 | 1988-05-05 01:36 |
| Progress 36 | Kvant-1 aft +X | 1988-05-15 02:13 | 1988-06-05 11:11 |
| Progress 37 | Kvant-1 aft +X | 1988-07-20 22:33 | 1988-08-12 08:31 |
| Progress 38 | Kvant-1 aft +X | 1988-09-12 01:22 | 1988-11-23 12:12 |
| Progress 39 | Kvant-1 aft +X | 1988-12-27 05:35 | 1989-02-07 06:45 |
| Progress 40 | Kvant-1 aft +X | 1989-02-12 10:29 | 1989-03-03 01:45 |
| Progress 41 | Kvant-1 aft +X | 1989-03-18 20:50 | 1989-04-21 01:46 |
| Progress M-1 | node axial −X | 1989-08-25 05:19 | 1989-12-01 09:02 |
| Progress M-2 | Kvant-1 aft +X | 1989-12-22 05:41 | 1990-02-09 02:33 |
| Progress M-3 | Kvant-1 aft +X | 1990-03-03 01:04 | 1990-04-27 20:24 |
| Progress 42 | Kvant-1 aft +X | 1990-05-07 22:45 | 1990-05-27 07:08 |
| Progress M-4 | node axial −X | 1990-08-17 05:26 | 1990-09-17 12:42 |
| Progress M-5 | node axial −X | 1990-09-29 12:26 | 1990-11-28 06:15 |
| Progress M-6 | Kvant-1 aft +X | 1991-01-16 16:35 | 1991-03-15 12:46 |
| Progress M-7 | node axial −X | 1991-03-28 12:02 | 1991-05-06 22:59 |
| Progress M-8 | node axial −X | 1991-06-01 09:44 | 1991-08-15 22:16 |
| Progress M-9 | node axial −X | 1991-08-23 00:54 | 1991-09-30 01:53 |
| Progress M-10 | node axial −X | 1991-10-21 03:40 | 1992-01-20 07:13 |
| Progress M-11 | node axial −X | 1992-01-27 09:30 | 1992-03-13 08:43 |
| Progress M-12 | node axial −X | 1992-04-21 23:21 | 1992-06-27 21:34 |
| Progress M-13 | node axial −X | 1992-07-04 16:55 | 1992-07-24 04:14 |
| Progress M-14 | Kvant-1 aft +X | 1992-08-18 00:20 | 1992-10-21 16:46 |
| Progress M-15 | Kvant-1 aft +X | 1992-10-29 19:05 | 1993-02-07 00:44 |
| Progress M-16 | Kvant-1 aft +X | 1993-02-23 20:17 | 1993-03-26 06:50 |
| Progress M-16 (redock) | Kvant-1 aft +X | 1993-03-26 07:06 | 1993-03-27 04:21 |
| Progress M-17 | Kvant-1 aft +X | 1993-04-01 05:16 | 1993-08-11 15:36 |
| Progress M-18 | node axial −X | 1993-05-24 08:34 | 1993-07-03 15:58 |
| Progress M-19 | Kvant-1 aft +X | 1993-08-13 00:00 | 1993-10-12 17:59 |
| Progress M-20 | Kvant-1 aft +X | 1993-10-13 23:24 | 1993-11-21 02:38 |
| Progress M-21 | Kvant-1 aft +X | 1994-01-30 03:56 | 1994-03-23 01:20 |
| Progress M-22 | Kvant-1 aft +X | 1994-03-24 06:39 | 1994-05-23 00:58 |
| Progress M-23 | Kvant-1 aft +X | 1994-05-24 06:18 | 1994-07-02 08:46 |
| Progress M-24 | node axial −X | 1994-09-02 13:30 | 1994-10-04 18:55 |
| Progress M-25 | Kvant-1 aft +X | 1994-11-13 09:04 | 1995-02-16 13:03 |
| Progress M-26 | Kvant-1 aft +X | 1995-02-17 18:21 | 1995-03-15 02:26 |
| Progress M-27 | node axial −X | 1995-04-11 21:00 | 1995-05-22 23:42 |
| Progress M-28 | node axial −X | 1995-07-22 05:39 | 1995-09-04 05:09 |
| Progress M-29 | Kvant-1 aft +X | 1995-10-10 20:32 | 1995-12-19 09:15 |
| Progress M-30 | Kvant-1 aft +X | 1995-12-20 16:10 | 1996-02-22 07:24 |
| Progress M-31 | node axial −X | 1996-05-07 08:54 | 1996-08-01 16:44 |
| Progress M-32 | node axial −X | 1996-08-02 22:03 | 1996-08-18 09:33 |
| Progress M-32 (redock) | Kvant-1 aft +X | 1996-09-03 09:35 | 1996-11-20 19:51 |
| Progress M-33 | Kvant-1 aft +X | 1996-11-22 01:01 | 1997-02-06 12:13 |
| Progress M-34 | Kvant-1 aft +X | 1997-04-08 17:30 | 1997-06-24 10:22 |
| Progress M-35 | Kvant-1 aft +X | 1997-07-07 05:59 | 1997-08-06 11:46 |
| Progress M-35 (redock) | Kvant-1 aft +X | 1997-08-18 12:52 | 1997-10-07 12:03 |
| Progress M-36 | Kvant-1 aft +X | 1997-10-08 17:07 | 1997-12-17 06:01 |
| Progress M-37 | Kvant-1 aft +X | 1997-12-22 10:22 | 1998-01-30 12:53 |
| Progress M-37 (redock) | Kvant-1 aft +X | 1998-02-23 09:42 | 1998-03-15 19:16 |
| Progress M-38 | Kvant-1 aft +X | 1998-03-17 00:31 | 1998-05-15 18:43 |
| Progress M-39 | Kvant-1 aft +X | 1998-05-16 23:50 | 1998-08-12 09:28 |
| Progress M-39 (redock) | Kvant-1 aft +X | 1998-09-01 05:34 | 1998-10-27 23:03 |
| Progress M-40 | Kvant-1 aft +X | 1998-10-27 05:34 | 1999-02-04 09:59 |
| Progress M-41 | Kvant-1 aft +X | 1999-04-04 12:46 | 1999-07-17 11:24 |
| Progress M-42 | Kvant-1 aft +X | 1999-07-18 17:53 | 2000-02-02 03:11 |
| Progress M1-1 | Kvant-1 aft +X | 2000-02-03 08:02 | 2000-04-26 16:32 |
| Progress M1-2 | Kvant-1 aft +X | 2000-04-27 21:28 | 2000-10-15 18:06 |
| Progress M-43 | Kvant-1 aft +X | 2000-10-20 21:16 | 2001-01-27 05:19 |

## Appendix B. Soyuz docking windows (partial) [S WP-SOY infoboxes; port column only where stated]
Ports for most Soyuz are not in the sources read, and Soyuz were often moved between the two axial ports (a ~20–30 min flyaround) to free a port for Progress. Rule of thumb for the animation [E]: a Soyuz occupies whichever axial port (node −X or Kvant-1 aft +X) Appendix A leaves free; when two Soyuz were docked (handovers) both axial ports are Soyuz. Soyuz TM-16 (1993) is the one Soyuz on Kristall's APAS (Kristall then at −Y) [S WP-HUM]. Soyuz TM-17, TM-24 to TM-29: dates not in the infoboxes read (open).

| Soyuz | Port (if stated) | Docked (UTC) | Undocked (UTC) |
|---|---|---|---|
| Soyuz T-15 | Core forward | 15 March 1986, 13:38:42 UTC | 5 May 1986, 12:12:09 UTC |
| Soyuz TM-2 | ? | 7 February 1987, 23:27:40 UTC | 29 July 1987, 20:44:00 UTC |
| Soyuz TM-3 | ? | 24 July 1987, 03:31:23 UTC | 29 December 1987, 05:58:00 UTC |
| Soyuz TM-4 | ? | 23 December 1987, 12:51:00 UTC | 17 June 1988, 06:20:50 UTC |
| Soyuz TM-5 | ? | 9 June 1988, 15:57:10 UTC | 5 September 1988, 23:54:57 UTC |
| Soyuz TM-6 | ? | 31 August 1988, 05:40:44 UTC | 21 December 1988, 02:32:54 UTC |
| Soyuz TM-7 | ? | 28 November 1988, 17:15:00 UTC | 26 April 1989, 23:28:01 UTC |
| Soyuz TM-8 | ? | 7 September 1989, 22:25:26 UTC | 19 February 1990, 01:06:20 UTC |
| Soyuz TM-9 | ? | 13 February 1990, 06:37:47 UTC | 9 August 1990, 04:08:49 UTC |
| Soyuz TM-10 | ? | 3 August 1990, 11:45:44 UTC | 10 December 1990, 02:48:11 UTC |
| Soyuz TM-11 | ? | 4 December 1990, 09:57:09 UTC | 26 May 1991, 06:15:59 UTC |
| Soyuz TM-12 | ? | 20 May 1991, 14:30:43 UTC | 9 October 1991, 20:55:08 UTC |
| Soyuz TM-13 | ? | 4 October 1991, 07:38:42 UTC | 25 March 1992, 05:29:03 UTC |
| Soyuz TM-14 | ? | 19 March 1992, 12:32:50 UTC | 9 August 1992, 21:46:47 UTC |
| Soyuz TM-15 | ? | July 29, 1992, 07:49:05 UTC | February 1, 1993, 00:19:47 UTC |
| Soyuz TM-16 | ? | 26 January 1993, 07:31:17 UTC | 22 July 1993, 3:00:30 UTC |
| Soyuz TM-17 | ? | not found | not found |
| Soyuz TM-18 | Kvant-1 aft | 10 January 1994, 11:50:20 UTC | 9 July 1994, 07:12:59 UTC |
| Soyuz TM-19 | Kvant-1 aft | 3 July 1994, 13:55:01 UTC | 4 November 1994, 08:31:30 UTC |
| Soyuz TM-20 | Core forward | 6 October 1994, 00:28:15 UTC | 22 March 1995, 00:43:08 UTC |
| Soyuz TM-21 | Kvant-1 | 16 March 1995, 7:45:26 UTC | 11 September 1995, 3:30:44 UTC |
| Soyuz TM-22 | Forward | 5 September 1995, 10:29:53 UTC | 29 February 1996, 7:20:06 UTC |
| Soyuz TM-23 | ? | 23 February 1996, 14:20:35 UTC | 2 September 1996, 4:20:00 UTC |
| Soyuz TM-24 | ? | not found | not found |
| Soyuz TM-25 | ? | not found | not found |
| Soyuz TM-26 | ? | not found | not found |
| Soyuz TM-27 | ? | not found | not found |
| Soyuz TM-28 | ? | not found | not found |
| Soyuz TM-29 | ? | not found | not found |
| Soyuz TM-30 | Core forward | April 6, 2000, 06:31:24 UTC | June 15, 2000, 21:24 UTC |

Notes on Appendix B: dates are the first docking and final undocking only; port moves in between are not listed. The "Kvant-1 aft" port given for Soyuz TM-18 (Jan–Jul 1994) clashes with Progress M-21, M-22 and M-23 at Kvant-1 in the same months (Appendix A), so **TM-18 sat at the node axial port (−X)** [E]; its infobox is wrong. All other stated ports agree with Appendix A.
