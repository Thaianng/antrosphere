# Vostok-K (8K72K) + Vostok 3KA No. 3 (Vostok 1, Gagarin, 12 Apr 1961): stack, Block E, spacecraft, flight, pad

Facts for the Vostok teardown page and its film. Everything below the core top is the R-7 in `teardown/r7-shared/FACTS.md` (core, strap-ons, RD-107/108, Tulpan pad, Korolev cross); this file lists only what changes for 8K72K, plus Block E, the fairing, the spacecraft and the flight. Researched 28/11/2026.

**Flags:** [S] sourced (key below) · [D] derived (arithmetic shown) · [E] estimate · [?] unverified (one weak source or memory) · [UNCERTAIN] sources conflict (the choice is explained).

**Stations:** `z` = metres above the core's nozzle exit plane, as in r7-shared. Times: **Moscow time (MSK) in 1961 = UTC+3** (no summer time until 1981), so 09:07 MSK = 06:07 UTC. Hanoi (UTC+7) = UTC+7: launch at **13:07 Hà Nội**.

**Source key**
| Key | Source |
|---|---|
| KOV | A. Koval, "Ракета-носитель Р-7 «Восток» (8К72К)", osiktakan.ru (2011): spec table and block layout, citing "Мировая пилотируемая космонавтика" (РТСофт 2005) and S.P. Umansky (1986) https://osiktakan.ru/space_ap/R-7_Vostok_sh.html |
| RSW-LV | Zak, RussianSpaceWeb, "Vostok launch vehicle" https://www.russianspaceweb.com/vostok_lv.html |
| RSW-L | Zak, "Gagarin's ride into orbit" https://www.russianspaceweb.com/vostok1_launch.html |
| RSW-O | Zak, "Vostok orbits the Earth" https://www.russianspaceweb.com/vostok1_orbit.html |
| RSW-D | Zak, "Landing of the Vostok spacecraft" https://www.russianspaceweb.com/vostok1_landing.html (cites the OKB-1 post-flight report of 29 May 1961, published 2011, his ref. 463; Lissov in Novosti Kosmonavtiki, ref. 464/467) |
| RSW-P | Zak, "Vostok preflight" https://www.russianspaceweb.com/vostok1_preflight.html |
| BAT | Yu. Baturin (cosmonaut, historian), "Подлинная история полёта Гагарина", Novaya Gazeta 11 Apr 2021, from the declassified documents https://novayagazeta.ru/articles/2021/04/11/podlinnaia-istoriia-poleta-gagarina |
| ROD | Rodina / Rossiyskaya Gazeta, "О гагаринских ЧП разрешили вспомнить только в начале 1990-х" (2021) https://rodina-history.ru/2021/04/10/o-gagarinskih-chp-razreshili-vspomnit-tolko-v-nachale-1990-h.html |
| PK | prokosmos.ru, "Как «семерка» обогнала всех" (2025) https://prokosmos.ru/2025/04/07/kak-semerka-obognala-vsekh-osobennosti-raketi-dlya-gagarinskogo-korablya |
| LPRE | lpre.de, Energomash RD-107/108 page https://www.lpre.de/energomash/RD-107/index.htm |
| AX | Astronautix (fplib mirror): Vostok 8K72K http://www.astronautix.com/v/vostok8k72k.html · RD-0109 https://www.fplib.org/partners/mwade/engines/rd0109.htm · Vostok 3KA https://www.fplib.org/partners/mwade/craft/vosok3ka.htm |
| WP-RD | en.wikipedia "RD-0109" |
| RUW-LV | ru.wikipedia "Восток (ракета-носитель)" |
| WP-V | en.wikipedia "Vostok (spacecraft)" |
| WP-V1 | en.wikipedia "Vostok 1" |
| ESA | ESA, "The flight of Vostok 1" https://www.esa.int/About_Us/ESA_history/50_years_of_humans_in_space/The_flight_of_Vostok_1 |
| SOV | sovkos.ru, "Космические корабли «Восток»" https://sovkos.ru/cosmicheskie-apparaty/kosmicheskie-korabli-vostok.html |
| IEEE | J. Oberg, "Twenty myths about Gagarin's spaceflight", IEEE Spectrum https://spectrum.ieee.org/twenty-myths-about-gagarins-spaceflight |
| COM | Wikimedia Commons file pages (cited per file) |
| REF | `lib3d/craft/REFERENCES.md` §5 (Vostok 3KA), §6 (Vostok-K), and this repo's Blender code |

---

## 0. What changes from the 8K71PS teardown, and errors in the existing Vostok models

### 0a. 8K72K vs 8K71PS (M1-1PS)

| Item | 8K71PS (r7-shared) | **8K72K (Vostok 1)** | Flag / source |
|---|---|---|---|
| Stages | 2 (4 strap-ons + core) | **3**: + Block E on an open truss, hot staging | [S] KOV, RSW-LV |
| Overall height | 29.167 | **38.36** | [S] KOV (38.360), RSW-LV, RUW-LV. **Check: 28.75 (core incl. truss) + 2.98 (Block E) + 6.63 (fairing) = 38.36 exactly** [D]. RSW also quotes 41 m; AX 30.84 (wrong). |
| Span over air rudders | 10.303 | **10.303** (KOV), 10.3 | [S] |
| Liftoff mass (fuelled) | 272.8 t on pad / 267.1 t at liftoff | **287.00 t** (8K72K with 3KA); 286.44 t for the first 8K72K. Propellant **257.79 t**, dry incl. payload **29.11 t** | [S] KOV. RSW-LV 287 t (also 290.515 t [UNCERTAIN]); AX 281.4 t. Mass check: 4 × 43.25 + 100.8 + 12.545 + 0.65 fairing = **287.0** [D]. |
| Total thrust SL / vac | ≈398 tf | **409.9 / 501.9 tf** (4.02 / 4.92 MN) | [S] KOV. RSW-LV: stages I+II 5,410 kN (vac). |
| Strap-on (Blocks B, V, G, D) | 19.6 m, 42.0 t | **19.825 m**, Ø 2.68, max. transverse 3.82 (with rudder); **43.25 t** each, propellant **39.50 t** | [S] KOV (RSW-LV 19.8; AX 43.3 t, dry 3.71 t). Strap-on dry ≈ 43.25 − 39.50 = **3.75 t** [D]. |
| Strap-on engine | 8D74PS (Isp −5 s, throttled at 100 s) | **8D74 (RD-107) of the R-7A/8K74**: **83.5 / 101.5 tf**, Isp **252 / 308 s**, Pc **59.6 atm**, rated 140 s, dry 1,155 kg | [S] KOV; LPRE: the R-7A engines 8D74/8D75 "позднее использовались в составе ракеты 8К72К". **Not "8D74K"**: the K variants are Molniya 8K78 engines [S LPRE]. |
| Strap-on separation | T+116.4 | **T+118–119** (Vostok 1: **T+119**) | [S] KOV, RSW-L (his ref. 51), WP-V1, ESA |
| Core (Block A) length | 26.0 (no top bay) | **28.75 including the transition truss** ("Длина с переходной фермой") | [S] KOV. The core body below the truss is ≈27.4 [E, §1a]. |
| Core mass | 99.1 t, prop 91.8 | **100.8 t**, propellant **93.4 t**, dry ≈ 7.4 t [D] | [S] KOV (AX 100.4 / 6.8 dry) |
| Core engine | 8D75PS, ran to depletion | **8D75 (RD-108)**: **75.9 / 95.9 tf**, Isp **245 / 309 s**, Pc **52 atm**, rated 340 s | [S] KOV, LPRE |
| Core cutoff | depletion (AKT overspeed) at 295.4 s | **commanded cutoff** by the **RUP radio-control system** (Ryazansky) or, as a backup, by the onboard autonomous system; the **4 verniers keep firing a few seconds** after the main chambers stop (8D75 cyclogram: main valves close at 321 s, vernier valves at 326 s on the rated profile), and Block E lights during this tail | [S] RSW-L ("four vernier nozzles continued firing for a few more seconds"), LPRE (cyclogram) · hot-staging overlap [E] |
| Core top | instrument bay + PS-1 nose cone | instrument bay (sections divided by **plywood partitions**; inertial control, radio system, automatics) closed on top by a **domed deflector with heat-resistant coating**, then the **lattice truss** | [S] KOV ("Верх ПО был закрыт отражателем с жаростойким покрытием"), PK |
| Verniers | RD-107: 2, RD-108: 4, ±45°, one plane | **Same layout** (no change found) | [S] KOV, LPRE |
| Pad | Site 1, PU-5, Tulpan | same pad; **elevator on the service gantry** to a platform at the spacecraft hatch | [S] RSW-L |
| Payload | PS-1 83.6 kg | **Vostok 3KA No. 3, 4,725 kg** | [S] |

### 0b. Errors found in `lib3d/craft/REFERENCES.md` §5/§6 and the Blender code

| # | Where | Says | Correct / better | Source |
|---|---|---|---|---|
| 1 | REF §5, `vostok1_spacecraft_01.jpg` | "Energia museum hardware ... master look reference" | It is a **replica in the Tsiolkovsky State Museum of the History of Cosmonautics (Kaluga)** (Commons description: "Replica of Vostok-1 spacecraft"). Gagarin's **real SA** is at the **RKK Energia museum (Korolyov)**, charred. Keep it as a shape reference, but treat its paint, foil and green straps as a museum finish [?]. | COM https://commons.wikimedia.org/wiki/File:Vostok-1_Spacecraft_01.jpg |
| 2 | REF §6 | Block E 2.84 × 2.56, 7.775 t gross, 1.44 t dry (AX only) | **2.98 long × 2.576 dia**; Vostok-1 version (RD-0109) **7.82 t without payload, dry 1.43 t**, so **6.39 t propellant** [D]; 12.545 t with the 4.725 t spacecraft. (2.84 / 7.95 t / 1.346 t belong to the RD-0105 Luna-type stage.) | KOV table (bracketed = 8K72K/3KA values) |
| 3 | REF §6 fairing | nose ≈2.26 above SA top, "cylinder ≈2.7 + ogive 2.0–2.3"; mass 0.8 t | **Fairing 6,630 mm long, Ø 2,700, 650 kg** [S KOV]; RSW 0.8 t [UNCERTAIN, use 650 kg]. It stands on Block E's top frame (z 31.73 → 38.36). The SA top is still ≈2.26 under the tip [D] (28.75 + 7.35 = 36.10). | KOV, RSW-LV |
| 4 | REF §6 | "Man-rated RD-107/RD-108 variants (8D74K/8D75K)" | **8D74 / 8D75** (the R-7A engines). 8D74K/8D75K are the Molniya 8K78 versions. | LPRE, KOV |
| 5 | REF §6 | RD-0109 Isp 323.5 s "astronautix 326" | KOV: **5.56 tf (54.5 kN) vac, 323.5 s**, dry 121 kg, max burn 430 s. AX 54.52 kN, 324 s, area ratio 79.4. Pc: KOV 45.9 atm (row not split by version), WP-RD 5 MPa, RUW-LV 5.85 MPa [UNCERTAIN]. | KOV, AX, WP-RD |
| 6 | REF §6 stations, `r7.py _vostok_top` | the core kept at the 8K71PS length (nose_z0 ≈26.17), total ≈37.9 | The truss **top** must sit at **z 28.75**, Block E **28.75 → 31.73**, fairing **31.73 → 38.36**. `r7.py` builds adapter 0.55 + cylinder 2.9 + nose 3.7 = **7.15 m** of fairing; it should be **6.63** including any base flare. | KOV [D] |
| 7 | `r7.py` (all variants) | waist 2.15 at z 19.2, strap-ons 19.2 | Superseded by r7-shared §0 (belt Ø 2.95 at z ≈19.5, core Ø 2.05 at the bottom). For 8K72K the strap-ons are **19.825** long. | KOV, r7-shared |
| 8 | `vostok.py` Vzor | separate glass boss at polar 118° (lower hemisphere) on the ejection-hatch side | The **Vzor is the window in the technological hatch lid at the cosmonaut's feet** (upper hemisphere, opposite the ejection hatch). The `HatchTech` porthole **is** the Vzor; delete the lower one. The third window is in the shell at the side [S SOV, RSW-L "Vzor ... mounted on the bottom window near his feet"]. | SOV, RSW-L, RSW-O photo caption |
| 9 | `vostok_orbit.py` shot O2 | "retro-fire ends ... **straps let go (386.9)** but the instrument module hangs on by the cable bundle and the pair tumbles" | **Wrong order.** After the burn the nominal separation command **never came** (the TDU under-performed, see §4d). The modules stayed **fully joined, straps intact**, and tumbled at ≈30°/s for ≈10 min, spun by gas and oxidizer venting through the TDU nozzles. Only at ≈10:35–10:36 MSK did a backup (thermal sensors) fire the **4 straps**, which let go normally, but the **cable-mast jettison failed** (its pyro circuit was wired through the strap cutters, which severed it first), so the PA trailed on the cable bundle until it burned or tore through. | BAT, RSW-D, ROD |
| 10 | `vostok_return.py` docstring and E shots | landing "~08:05 UTC", "~10:55 local", Sun "~38°" up; E-shot Sun computed for 08:05 UTC | 10:55 MSK = **07:55 UTC**. OKB-1 report: **capsule 10:48, Gagarin 10:53 MSK = 07:48 / 07:53 UTC**. 08:05 UTC is an ESA/en.wikipedia error. Sun at 51.27° N 46.00° E, 07:53 UTC, dec +8.6°: **elevation ≈45°, azimuth ≈157° (SSE)** [D, own calculation]. | RSW-D, BAT, own calc |
| 11 | `vostok1_path.py` | insertion 06:17:30 UTC; retro "07:25:xx, ~42 s" | Block E cutoff ≈**06:18:16 UTC** (T+676), spacecraft separation **06:18:07–06:18:28** [UNCERTAIN]. Retrofire **07:25:04 → 07:25:44 UTC (40.1 s), valves shut 07:25:48** per BAT; RSW lists 10:25:47 planned / 10:25:48.2 actual "ignition" [UNCERTAIN, §4d]. | BAT, RSW-O, WP-V1 |
| 12 | REF §5 strap colour | "dark green" (from the replica) | Not documented for the flight article [?]. Flight photos of 3KA in the MIK are black-and-white. Keep dark green-grey and label it [E]. | — |
| 13 | REF §5 hatch count/size | 3 hatches, all 1.0 m clear | Confirmed [S SOV]. The entry hatch cover weighed **≈100 kg** and was closed with **30 bolts** (RSW-L) or **32 nuts** (BAT) [UNCERTAIN, use 30]. | RSW-L, BAT |

---

## 1. Block E (third stage) and the truss

### 1a. Station table (z from the core nozzle exit plane)

| Part | z bottom → top | Diameter | Flag / note |
|---|---|---|---|
| Core instrument bay (inertial control, radio-control RUP receivers, telemetry, plywood partitions) | ≈26.2 → ≈27.4 | ≈2.66–2.75 | [S] contents KOV · [E] stations (r7-shared core top 26.0 + a restored upper bay) |
| **Deflector dome** with heat-resistant coating on top of the instrument bay | ≈27.3 → 27.5 | ≈2.6, shallow dome | [S] KOV, PK · [E] shape |
| **Transition truss (переходная ферма)**, open lattice of cylindrical tubes, "like a picket fence" | ≈27.4 → **28.75** | bottom ring ≈2.66, top ring 2.576 | [S] KOV, PK ("ажурной фермой, похожей на забор-штакетник") · height **≈1.35** [E]: the VDNKh replica gives truss : Block E ≈ 0.46, i.e. ≈1.37 m for 2.98 m. Tube count: about 16–20 in a V (Warren) pattern [E, photo]. |
| RD-0109 nozzle exit (hangs down into the truss) | ≈27.6 | exit ≈0.70–0.72 | [D] engine length 1.555 from its gimbal plane inside the fuel-torus hole; envelope Ø 0.733 [S WP-RD] |
| 4 steering nozzles, swivelling, fed by turbopump exhaust | ≈27.9 → 28.4 | small, Ø ≈0.1 exits [E] | [S] RUW-LV ("4 рулевых сопла", "питаются выхлопными газами ТНА"), PK ("четыре поворотных сопла"). The Umansky section (KOV) shows 2 of them. |
| **Block E aft ring / engine bay** (двигательный отсек) | 28.75 → ≈29.2 | 2.576 | [S] layout KOV · [E] station |
| **Kerosene tank, toroidal**; **the RD-0109 sits in the central hole of the torus** | ≈29.0 → ≈29.9 | outer Ø ≈2.5 | [S] KOV ("В центральном отверстии торового бака горючего располагался ЖРД блока Е") · [E] stations |
| Screen (экран) between the tanks | ≈29.9 | — | [S] KOV diagram item 4 |
| **Intertank bay**: Block E's own control system (semi-autonomous inertial + radio range control), telemetry, power, automatics | ≈29.9 → ≈30.5 | 2.576 | [S] KOV, PK |
| **LOX tank, toroidal** (two part-torus domes + one joint frame) | ≈30.5 → ≈31.4 | outer Ø ≈2.5 | [S] KOV, search snippet ("бак окислителя ... торовой формы, состоящий из двух днищ ... и одного стыкового шпангоута") · [E] stations |
| **Transition compartment / top frame (переходной отсек)**: carries the spacecraft and the fairing | ≈31.4 → **31.73** | 2.576 → 2.70 flare to the fairing | [S] KOV ("На верхнем шпангоуте переходного отсека ... устанавливался КК «Восток» и головной обтекатель") |

Volume check [D]: 6.39 t propellant at O/F ≈2.4 [E] = 4.5 t LOX (3.9 m³) + 1.9 t kerosene (2.3 m³). A torus of tube radius 0.45 m on a 0.80 m centreline radius holds 2π·0.80·π·0.45² = 3.2 m³; two such tori are slightly short, so the tubes are oval (taller than wide) or larger. Model **two fat oval tori**, LOX above, kerosene below [E].

### 1b. RD-0109 (8D719, RO-7), OKB-154 Kosberg (now KBKhA), Voronezh

| Item | Value | Flag |
|---|---|---|
| Thrust, vacuum | **5.56 tf = 54.5 kN** (RSW-LV 54.9, AX 54.52) | [S] KOV, WP-RD |
| Isp, vacuum | **323.5 s** (3,173 m/s; AX 324–326) | [S] KOV, WP-RD |
| Mass flow | 54,500 / 3,173 = **17.2 kg/s** | [D] |
| Chamber pressure | 4.6 / 5.0 / 5.85 MPa (KOV 45.9 atm, WP-RD 5 MPa, RUW-LV 5.85) | [UNCERTAIN]. An exit Ø ≤0.733 with AX's area ratio 79.4 needs Pc ≈5.8 MPa (throat ≈81 mm, exit ≈0.72 m) [D, c* ≈1,750 m/s]. |
| Cycle / propellants | gas generator, LOX / kerosene, single chamber, one start | [S] WP-RD, PK |
| Dry mass / length / envelope Ø | **121 kg / 1.555 m / 0.733 m** | [S] WP-RD, KOV |
| Rated / max burn | 430 s | [S] |
| Burn on Vostok 1 | 6.39 t / 17.2 kg/s = **≈372 s** [D]; KOV table reaches spacecraft separation at T+680–690 | [D] |
| Δv (ideal) | 3,173 × ln(12.545 / 6.155) = **≈2.26 km/s** | [D] |
| History | First on 22 Dec 1960 (Block E gas-generator failure, crew capsule recovered); replaced the RD-0105 (8D714) used on 8K72 Luna; **Vostok 1 used RD-0109 No. 17**; 140 built | [S] RSW-LV, AX |

### 1c. Hot staging and separation
* Block E ignites **before the core stops thrusting**, while the g-load still holds the propellant at the outlets; its exhaust blows through the open truss onto the core's deflector dome, the gas pressure pushes the blocks apart, and the truss latches release [S PK, KOV].
* Sequence for the model [S order, E offsets]: core main chambers cut (≈T+297–299) → core **verniers** keep firing ≈2–5 s → **RD-0109 ignition** (+ its 4 steering nozzles) inside the truss → latches open, **core falls away** (T+299–300 RSW/WP-V1; KOV table T+305–309 [UNCERTAIN]) → Block E burns ≈370 s.
* Gagarin's account (RSW-L): core cutoff gave **10–15 s of near-weightlessness**, then "the third stage fired with a bang and moments later the spent second stage separated". That pause does not sit well with hot staging [UNCERTAIN]; it may be the vernier-only phase (4 verniers ≈ 16 tf on ≈30 t, i.e. not weightless) remembered loosely. Show the overlap with a short visible gap of glow in the truss, not 10 s of coasting.
* Core cutoff state: **≈155 km, 6,500 m/s at Block E start** (PK) vs **5.5 km/s needed** (RSW-L, his ref. 51) [UNCERTAIN]. Check [D]: perigee speed 7.84 km/s inertial minus Block E Δv 2.26 plus ≈0.3–0.5 km/s gravity loss (T/W only 0.44 at ignition) = **≈5.9–6.1 km/s inertial**, ≈5.7–5.9 km/s Earth-relative (≈0.2 km/s from the Earth's rotation at azimuth ≈37.5°). Use **≈5.8 km/s, ≈150–165 km**.
* Block E cutoff **T+676 s** (WP-V1 06:17 UTC); spacecraft separation **≈10 s later** (Gagarin felt a slight jolt and slow tumbling) [S RSW-L, WP-V1]. Clock: 09:18:07 (Lissov) or 09:18:28 (OKB-1) MSK = T+667 or T+688 [UNCERTAIN]. The **PVU Granit timer starts at separation** [S RSW-O].
* Block E reached orbit too: US radar elements **190.6 × 326.2 km** [S RSW-O, ref. 464].

---

## 2. Payload fairing (головной обтекатель)

| Item | Value | Flag |
|---|---|---|
| Length / diameter / mass | **6,630 mm / 2,700 mm / 650 kg** | [S] KOV. RSW-LV 0.8 t [UNCERTAIN]. |
| Station | on Block E's top frame, **z 31.73 → 38.36** | [D] |
| Split | **2 petals** (longitudinal halves) | [S] RSW-LV, KOV |
| Shape | short base flare from 2.576 to 2.70, **cylinder ≈3.3–3.5 m**, then an **ogive ≈3.1–3.3 m** with a small blunt tip | [E] VDNKh replica proportions (cylinder ≈ ogive). Constraint [D]: the SA centre is at z ≈34.95 and its top at 36.10, so the ogive cannot start much above z ≈35.2 without cutting the sphere. |
| **Ejection / boarding opening** | One **round opening on the side**, in front of the SA entry hatch, through which Gagarin boarded and through which the seat would eject on the pad or in early flight | [S] RSW-LV, SOV, KOV. Size: KOV "**поперечником 1.8 м**"; it must at least pass the seat through the 1.0 m hatch [UNCERTAIN, model ≈1.2–1.5 m with a cover] |
| Other openings | small round access/viewing windows; on the dog flights a hatch with a double window | [S] RSW-LV photo caption · [E] count |
| Jettison | **T+150–156 s**: RSW-L T+154 (ref. 51) or T+150 (ref. 465); KOV T+151–155; ESA/WP-V1 **T+156 (06:10 UTC)** | [UNCERTAIN] use **T+155**. Gagarin: "with a powerful jolt", he saw a petal "slowly tumbling away" against the Earth through the **Vzor** (floor window): "Beautiful!" [S RSW-L]. |
| Colour | white / light grey like the rocket | [E] |

Abort logic for the opening (3KA final) [S KOV]: seat ejection only up to **≈4 km (≈T+30 s)**; above that, engine shutdown, fairing jettison, SA separation, and a normal-mode ejection. **Below ≈4 km in the first seconds there was practically no chance** (Korolev felt "absolutely terrible" about it, RSW). Earlier plans (eject to T+40 s / 8 km, etc.) were dropped.

---

## 3. Vostok 3KA No. 3

### 3a. Main numbers
| Item | Value | Flag |
|---|---|---|
| Total mass | **4,725 kg** (FAI record mass; WP-V 4,730) | [S] RSW-D, KOV |
| Length / max Ø | **4.40** (WP-V 4.55 incl. antenna stubs) / **2.43** | [S] SOV, AX |
| With Block E | 7.35 m (2.98 + 4.40 = 7.38 [D], so the PA aft cone nests ≈0.03–0.1 m into Block E's top frame) | [S] RUW / [D] |
| Stations in the stack | TDU exit ≈31.70, PA widest ring ≈33.3, PA/SA seat ≈33.9, **SA centre ≈34.95, SA top ≈36.10** | [D] from REF §5 profile + 28.75 + 7.35 |
| **Descent module (SA, "шарик")** | **Ø 2.30**, pressure hull Ø 2.20 Al alloy, **2,460 kg**, volume 5.2 m³, free 1.6 m³ | [S] SOV, WP-V |
| SA heat shield | **837 kg** (WP-V; AX preliminary 1.3–1.5 t), thickness **30–180 mm**, thickest on the side that leads in entry (the CG is offset toward the PA side so the sphere self-trims) | [S] WP-V, REF (Sotheby's) |
| Shield material | **Asbestos fabric with phenol-formaldehyde resin** (ablative) | [S] en.wikipedia "Heat shield" · [?] collectSPACE |
| **Instrument module (PA)** | **2.25 long, Ø 2.43, 2,270 kg**, 3 m³, filled with dry nitrogen; two truncated cones base to base, concave face cradling the SA, **TDU-1 in a cylindrical niche** at the aft tip | [S] SOV, WP-V |
| Landing mass of the SA | 2,400 kg | [S] WP-V1 |
| Mass breakdown (3KA) | structure 20 %, heat shield 17.7 %, systems 21.5 %, cables 8.6 %, power 12.5 %, TDU 8.4 %, landing 3.2 %, seat + cosmonaut 7.1 %, gases 1.0 % | [S] AX |

### 3b. SA details
| Item | Value | Flag |
|---|---|---|
| Hatches | **3, each 1.0 m clear**, all in the upper half: (1) **technological** (servicing), at the cosmonaut's feet; (2) **entry/ejection**, opposite it, over the head; (3) **parachute**, between them near the top. Covers 2 and 3 are **blown off by pyros** | [S] SOV |
| Windows | **3**: in the entry-hatch lid, in the technological-hatch lid (**this one carries the Vzor**), and one in the shell | [S] SOV, RSW-L |
| **Vzor** (optical orientator) | floor window at the feet; central field + a **mirror ring with 8 ports** showing the horizon all round; the cosmonaut aligns the horizon ring to judge attitude | [S] RSW-L, REF §5 |
| Straps (бандажи) | **4 steel bands with pyro-locks**, holding the SA down onto the PA; the **command-radio antennas ride on the bands**, so they leave with the PA | [S] SOV, BAT ("четырёх стальных лент") |
| Cable mast (кабель-мачта) | detachable cable mast linking SA and PA (power/commands); jettisoned by pyros together with the straps | [S] SOV, BAT |
| Antennas | whips and loop ("paperclip") antennas on top; planned to **burn off in entry at 10:36** | [S] RSW-P timeline · [E] shapes (REF §5) |
| Seat | ejection seat on **guide rails** in the main hatch, cartridge + solid rocket motors, stabilising chute; carries the **NAZ** survival kit (with a boat and a radio) | [S] RSW-D (rail visible), SOV ("с двумя твердотопливными двигателями") · NAZ mass 30 kg (ROD) / 43 kg (BAT) [UNCERTAIN] |
| Suit | **SK-1**, **orange** outer cover, **white helmet**; "**СССР**" in red painted on the helmet on launch morning during suiting-up | [S] RSW-L, IEEE (myth 21: painted "a day before" [UNCERTAIN], use launch morning per RSW) |
| SA parachutes | drogue then main canopy **574 m²**, landing **≈10 m/s**; main at **4 km** (SOV) or **2.5 km** (WP-V, ESA) [UNCERTAIN] | [S] |
| Pilot parachutes | system **PS-6415-59** No. 6004142: main + reserve; landing ≈**5 m/s** | [S] RSW-O, SOV |
| Pre-flight finish of the SA | Silvery-grey surface with panel seams on replicas and on period display models; no colour photo of 3KA No. 3 before flight found | [?] |
| Post-flight | charred brown-black; the real SA (RKK Energia museum) keeps its original structure, interior lining restored | [S] RKK Energia museum notes (360cities listing) |

### 3c. PA details
| Item | Value | Flag |
|---|---|---|
| Attitude jets | **16 cold-gas N₂ nozzles**, 2 sets of 8 (auto + manual); **5 N** (WP-V) or **14.7 N** (SOV) each [UNCERTAIN] | [S] |
| N₂ store | **20 kg at 150 bar in 12 bottles (5 + 5 + 2 reserve)** (WP-V); AX: 10 kg per set | [S] |
| O₂ / air bottles | separate spheres for life support, outside the PA | [S] SOV · count [?] |
| Visible spheres | ring of **≈12–14 spheres** under the SA, green with two bright crossed bands each (replica) | [E] REF photo count; treat 14 as [E] |
| Thermal control | radiator on the **aft cone**, covered by **louvres with electric drives** | [S] SOV |
| Sensors | Sun sensor (the Sun-seeking system aligned the craft at 09:51 MSK), IR vertical | [S] ESA, SOV |
| **TDU-1** (S5.4, Isaev OKB-2) | **15.83 kN** (1,614 kgf AX), **RFNA (nitric acid) / amine**, **275 kg** propellant, Isp **266 s**, engine mass 397 kg, Δv capacity **155 m/s**; planned retro Δv **136 m/s** | [S] WP-V, AX, RSW-D. AX says "nitrous oxide/amine" (a slip for nitric acid). |
| Power | batteries, 0.2 kW average, 24 kWh; supplies for **10 days** | [S] WP-V |

---

## 4. The flight, 12 April 1961 (Wednesday)

Vehicle **8K72K No. E103-16** ("8K72 No. E10316", RSW-P), **3KA No. 3**, Site 1 pad No. 5. Callsigns: Gagarin **"Кедр"**, ground **"Заря"**. Rolled out on 11 Apr at 05:00 MSK by locomotive [S RSW-P].

### 4a. Pre-launch (MSK; UTC = −3 h)
| MSK | Event | Flag |
|---|---|---|
| 05:30 | Wake-up (Gagarin and Titov) | [S] RSW-L, ESA |
| ≈07:00 | Arrive at the pad by LAZ-695B bus, ≈2 h before launch; report to Rudnev; farewell to Korolev | [S] RSW-L |
| ≈07:10 | Up the stairs to the **elevator**, up to the top platform; into the SA with Ivanovsky and Vostokov | [S] RSW-L · [E] time |
| 07:20–08:45 | Ozon-SM recorder running | [S] RSW-L |
| ≈07:40 | Hatch closed (≈100 kg cover, 30 bolts); **one of 3 lights for the hatch-jettison arming contacts failed**; hatch reopened, contact adjusted, closed again; leak check passed. Not a seal leak, and it did not delay the launch. | [S] RSW-L, BAT · time [E] · ESA "nearly an hour" [UNCERTAIN, overstated] |
| 09:02 | Tral P-1-1 telemetry on | [S] RSW-L |
| ≈08:50 | Gantries lowered and swung back | [?] |
| 09:06:44 | Start command, 32 chambers light (R-7 cyclogram ≈16 s before liftoff) | [D] r7-shared §3a |

Weather at Tyuratam: **cloudless**; spring tulips in the steppe [S RSW-L, RSW-P]. Sun at liftoff (45.92° N 63.34° E, 06:07 UTC): **elevation ≈47°, azimuth ≈142° (SE)** [D]. The rocket flies **NE (azimuth ≈37.5°)** for 64.95° [D].

### 4b. Ascent (T from liftoff 09:06:59.7 MSK = **06:06:59.7 UTC**)
| T (s) | UTC | Event | Flag |
|---|---|---|---|
| 0 | 06:06:59.7 | **Liftoff**, "**Поехали!**" | [S] RSW-L |
| ≈60 | 06:08:00 | 3–4 g; pulse 64 → 150 | [S] RSW-L |
| **119** | 06:08:59 | **Strap-on separation** (Korolev cross) | [S] RSW-L, WP-V1 |
| **150–156** | 06:09:30–36 | **Fairing jettison**, Vzor uncovered | [UNCERTAIN] §2 |
| **156** | 06:09:36 | **Failure of the power unit of the RUP radio-control antennas on the core** → the radio cutoff command cannot get through; the autonomous system takes over | [S] BAT, RSW-D (ref. 463) |
| ≈297–300 | 06:11:57–12:00 | **Core main cutoff by the backup scheme, 0.46 s late** (preliminary command 0.51 s late), **+22.0 m/s over plan**; verniers trim for a few seconds | [S] BAT, ROD ("с запозданием на полсекунды ... 22 м/сек") |
| ≈300 | 06:12:00 | Block E ignition, hot staging, core separation (T+299 RSW, T+300 WP-V1; planned 09:12:12 MSK = T+312) | [UNCERTAIN] |
| **≈676** | 06:18:16 | **Block E cutoff, 2.4 s late**; total over-speed **25.43 m/s** | [S] WP-V1 (T+676), BAT (2.4 s, 25.43 m/s) |
| ≈686 | 06:18:07–28 | Spacecraft separation (+≈10 s); PVU Granit starts | [UNCERTAIN] |

Staging marks (no telemetry published; [E] unless noted):
| Event | Altitude | Speed (Earth-relative) | Basis |
|---|---|---|---|
| Strap-on sep T+119 | **≈50 km** | **≈1.9 km/s** | [E] between the light 8K71PS (63 km, 2.0 km/s, r7-shared SIM) and Soyuz (≈45 km, ≈1.8 km/s). PK quotes 55 km, 2.75 km/s for "the R-7" [UNCERTAIN; too fast for a 287 t vehicle]. |
| Fairing jettison T+155 | ≈80–90 km | ≈2.2 km/s | [E] |
| Core cutoff / Block E start T+≈300 | **≈150–165 km** | **≈5.8 km/s** | [D] §1c; PK 155 km / 6.5 km/s; RSW 5.5 km/s [UNCERTAIN] |
| Insertion T+676 | **≈181 km** (perigee taken near insertion [E]) | **≈7.84 km/s inertial**, ≈7.6 Earth-relative | [D] vis-viva for 181 × 327 |

### 4c. Orbit
| Source | Perigee | Apogee | Incl. | Period | Flag |
|---|---|---|---|---|---|
| **Planned** | 180 | **230** | — | (88.5 min [D]) | [S] RSW-O (ref. 464); RSW "180 × 235" design orbit for a 5–7 day natural decay |
| TASS announcement | 175 | 302 | 65°04′ | 89.1 min | [S] RSW-O |
| **Pravda post-flight / NSSDCA / used here** | **181** | **327** | **64.95°** | **89.34 min** (NSSDCA, repo) | [S] RSW-O, WP-V1. Check: 181 × 327 gives 89.4–89.6 min [D]. |
| OKB-1 preliminary report | 181 | 372 | 64.57° | 89.44 min | [S] RSW-O (ref. 463); 372 looks like a typo for 327 [?] |
| US radar, Block E | 190.6 | 326.2 | — | — | [S] RSW-O |
| FAI record altitude | — | **327.7 km** | — | — | [S] RSW-D |

Consequence: the orbit would have decayed only in **≈20–30 days** against **10 days** of supplies; the TDU had no backup [S RSW-L, BAT, WP-V1]. Gagarin was not told; at 09:54 MSK Khabarovsk said "the orbit is as calculated" [S RSW-O].

Orbit milestones (MSK; UTC −3): 09:21 over Kamchatka · 09:25–09:29 Gagarin asks Zarya-3 (Elizovo) for orbit data in vain · 09:37 enters night over the North Pacific · ≈09:50–09:51 Sun-seeking attitude system on · 10:02 Radio Moscow (Levitan) announces the flight · 10:10 sunrise over the South Atlantic · 10:18 a controller already calls him "Major" [S ESA, RSW-O].

### 4d. Retrofire, the separation fault, entry
| MSK (UTC +3) | Event | Flag |
|---|---|---|
| **10:25:04** | **TDU-1 ignition** off West Africa (near Angola), ≈8,000 km uprange of the landing point | [S] BAT; place ESA, WP-V1. RSW: planned ignition 10:25:47, actual 10:25:48.2 [UNCERTAIN, may be the cutoff time mislabelled]. |
| +2 s | A **check valve fails to close fully**; fuel bleeds into the fuel tank's diaphragm tank and never reaches the chamber | [S] BAT, RSW-D (Lissov) |
| **10:25:44** | Burn ends after **40.1 s**, under 1 s short of the main cutoff command; Δv **132 m/s instead of 136** | [S] BAT, RSW-D, ROD |
| 10:25:48 | Valves shut on the timer. Because the main command never came, **the separation sequence never started**; meanwhile 60-atm gas and oxidizer escaped through the chamber and steering nozzles: **spin ≈30°/s** ("no less"), "Africa, horizon, sky" | [S] BAT, RSW-D (Gagarin's report) |
| ≈10:26–10:35 | Gagarin waits for separation (expected at +10–12 s); taps **"ВН"** (all normal) on the key | [S] RSW-D |
| **10:35–10:36** | **Separation by backup (thermal sensors)** over the **Mediterranean / Egypt**: the **4 straps release normally**, the **cable mast does not** (pyro circuits routed through the strap cutters); the PA hangs on by the cable bundle briefly | [S] BAT, RSW-D · altitude **130 km** (BAT) / ≈110 km (ROD) / 150–160 km (Lissov estimate) [UNCERTAIN] |
| ≈10:36 | Antennas burn off; crimson glow and crackling at the windows; slight burning smell | [S] RSW-P, RSW-D |
| ≈10:38–10:41 | Peak load: design 8–9 g; Gagarin felt **≈10 g, peaks to 12 g for a few seconds**, greying vision 2–3 s | [S] BAT, RSW-D, WP-V |

Planned landing area: near **Pestravka (52.40° N, 49.96° E)**, Kuibyshev region; actual ≈**300 km SW** of it (RSW-D). BAT says a ≈600 km overshoot and ROD a ≈110 km shortfall against a Stalingrad-area target [UNCERTAIN; use RSW's 300 km to Pestravka].

### 4e. Ejection and landing
| MSK | Event | Flag |
|---|---|---|
| **10:42** (RSW) / planned 10:44:12 / 10:49 (BAT) | At **≈7 km** the **entry hatch is blown**, **2 s later the seat fires**; Gagarin under a stabilising chute, then separates from the seat | [UNCERTAIN] time · [S] 7 km all sources, 2 s ESA |
| +≈50 s | Gagarin's **main chute at ≈4 km**; the **reserve also comes out**, opens late after passing through cloud: **two canopies** | [S] BAT, RSW-D |
| descent 6–10 min | Struggles ≈6 min to open the suit's breathing valve (caught under the orange cover; uses the sleeve mirror). The **NAZ kit breaks away** on its line. Strong west wind at 7 km drifts both away from the **flooded Volga** | [S] RSW-D, ROD, BAT |
| **10:48** | **SA lands** (on a slope ≈10 m from a ravine edge toward the Volga); Engels radar had it at 8 km, 33 km range "at 10:48" (BAT) [UNCERTAIN] | [S] RSW-D (OKB-1 report 29 May 1961) |
| **10:53** | **Gagarin lands** on a freshly ploughed field, **≈1.5 km from the SA**; official time **10:55** (TASS; Maj. Gasiev), Pte Pekarsky's watch 10:52 | [S] RSW-D |
| — | Flight **106 min** (OKB-1); officially **108 min** | [S] RSW-D, BAT |

Landing site: near **Smelovka**, Ternovka area, Engels district, Saratov region; the memorial park is at **51°16′14″ N, 45°59′50″ E** (WP-V1). RSW-D's table "51.16 N 45.58 E" is the same point written in degrees-minutes (51°16′, 45°58′) [D]. Ground ≈50 m ASL, ≈7.5 °C, soft soil, patches of snow, ≈26 km SW of Engels [S RSW-D, ESA]. Witnesses: **Anikhayat Takhtarova and granddaughter Rita**, planting potatoes [S RSW-D]. Sun at 07:53 UTC: **≈45° up, azimuth ≈157°** [D].

---

## 5. Pad: Site 1, pad No. 5 ("Gagarin's Start"), 1961 vs 1957

| Item | 1961 (Vostok) | Flag |
|---|---|---|
| Launch system | same **Tulpan (8U0215)**: 4 counterweighted arms hold the rocket under the core's load belt through the strap-on noses (r7-shared §6) | [S] KOV, r7-shared |
| Service gantries | 2 service trusses close around the rocket; **an elevator** carries the cosmonaut from a stair landing up to the top platform level with the fairing opening; Gagarin waves from the top platform before entering | [S] RSW-L ("climbed around a dozen steps ... toward the elevator", "the top of the access gantry"). RSW says the lift ran "along the arm of the transporter erector" [UNCERTAIN; period film shows it on the service gantry] |
| Top platform | small fenced platform at the SA hatch level (z ≈35–36) beside the fairing opening | [E] from launch-day photos (RSW-L gallery) |
| Cable mast | the pad's cable/fuelling mast connects to the core's tail/side as for the R-7 | [E] no Vostok-specific change found |
| Pad modifications 1960 | Site 1 modified in late 1960 for the four-stage 8K78 (Molniya) | [S] RSW Site 1 page |
| Abort net | Some accounts mention a net to catch a seat ejected on the pad | [?] not found in any source here: **do not model** |
| Erector | rail transporter-erector from the MIK at Site 2, locomotive-pushed | [S] RSW-P |

---

## 6. Paint, markings, photo references

* **No "СССР" and no "ВОСТОК" on the 1961 rocket.** The name "Vostok" first appeared on the vehicle at the **1967 Le Bourget air show** mock-up; in 1961 the press called it "a powerful multistage carrier rocket" [S KOV]. VDNKh and the Kaluga/Le Bourget replicas carry red "СССР / ВОСТОК": **not flight-accurate**.
* Body: light grey / off-white like the 8K71 (r7-shared, REF §3) [S/E]; frost on the LOX zones of the core, strap-ons and Block E on the pad [E]. Truss: dark grey tubes [E]. Fairing: white / light grey [E].
* The helmet **does** carry red "СССР" (painted on launch morning) [S RSW-L]. Orange SK-1 cover, white helmet.
* **Film trap:** the well-known "Gagarin liftoff" footage with the rocket's shadow on the flame pit was **shot on 28 Jul 1960** (the failed launch that killed two dogs), not on 12 Apr 1961 [S RSW-L].

**References (view or licence-check before use)**
| What | URL | Licence |
|---|---|---|
| 8K72K side drawing | https://commons.wikimedia.org/wiki/File:Vostok_8K72K.svg | Commons (check) |
| Vostok rocket drawing | https://commons.wikimedia.org/wiki/File:Vostok_rocket_drawing.png | Commons (check) |
| Commons categories | https://commons.wikimedia.org/wiki/Category:Vostok-K · …/Category:Vostok_1 · …/Category:Blok_E · …/Category:R-7_rocket_at_VDNKh · …/Category:Vostok_rockets_on_display | per file |
| 1969 Soviet stamp, Vostok on the pad | https://commons.wikimedia.org/wiki/File:The_Soviet_Union_1969_CPA_3732_stamp_(Vostok_on_Launching_Pad).jpg | PD (stamp) |
| VDNKh replica (scaling; markings not accurate) | `lib3d/craft/ref/vostok_k/` (REF §6) | CC BY 2.0 / CC BY-SA 4.0 |
| Kaluga replica (shape only) | https://commons.wikimedia.org/wiki/File:Vostok-1_Spacecraft_01.jpg | CC BY 4.0 |
| Full CC0 replica | https://commons.wikimedia.org/wiki/File:Vostok_spacecraft_replica2.jpg | CC0 |
| Charred SA after landing | https://commons.wikimedia.org/wiki/File:Vostok_1_after_landing.jpg | CC BY-SA 2.5 |
| Block E with RD-0109 in processing | https://www.russianspaceweb.com/images/rockets/vostok/block_e_nozzle_2.jpg | © RSW, view only |
| Launch-day photo series (bus, stairs, elevator, top platform, hatch closing, ignition, liftoff) | https://www.russianspaceweb.com/vostok1_launch.html | © RKK Energia / RSW, view only |
| Block E cutaway (Umansky): fairing, payload, LOX torus, screen, fuel torus, steering nozzles, engine, truss, deflector, core instrument bay | https://osiktakan.ru/space_ap/R-7_Vostok_sh.html | © author, view only |
| Real SA (charred), RKK Energia museum | https://en.wikipedia.org/wiki/RKK_Energiya_museum | view only |
| Gagarin's report and OKB-1 report (declassified, Siddiqi collection) | https://digitalarchive.wilsoncenter.org/document/260544 (blocked from here) | — |

---

## 7. What a careful viewer would catch

1. **Lettering**: no "СССР/ВОСТОК" on the rocket (1967 replica livery). The red "СССР" belongs on the **helmet**.
2. **He did not land in the capsule**: he ejected at ≈7 km **by design** (not an emergency) and landed separately, ≈1.5 km away. The USSR hid this for the FAI record [S IEEE, RSW-D].
3. **The tumble**: for ≈10 min after retrofire the craft spun **still in one piece** (straps on). Do not show a gap between SA and PA held by a cable during that phase; the cable only matters in the last moments of the backup separation [S BAT].
4. **Orbit too high**: apogee 327 km against 230 planned, from the late core cutoff (RUP failure at T+156 s). Don't say "perfect launch".
5. **Retrofire over Africa** (Angola), separation over the Mediterranean/Egypt, landing in the Saratov region by the Volga; not over the USSR for the burn.
6. **Times**: liftoff **09:07 MSK = 06:07 UTC = 13:07 Hà Nội**; landing **10:53–10:55 MSK = 07:53–07:55 UTC = 14:53–14:55 Hà Nội**. Not 08:05 UTC.
7. **Duration**: official 108 min, real ≈106 min [S RSW-D, BAT]. Say "khoảng 108 phút" only with the note.
8. **"Vostok 1"** was just "Vostok" until Vostok 2 flew (Aug 1961) [S IEEE]. Rank: **senior lieutenant** at launch, promoted to **major** during the flight (a controller already said "Major" at 10:18) [S RSW-O].
9. **Footage**: the classic liftoff film is from 28 Jul 1960 [S RSW-L].
10. **The fairing came off at ≈T+155 s**, so the craft rode exposed only after that; on the pad no bare spacecraft is visible.
11. **Three stages**: Block E is a real third stage with its own engine (RD-0109), **lit inside the open truss** (hot staging). The core reached orbit on Sputnik; on Vostok it falls back.
12. **Suit**: orange SK-1, white helmet; the seat with a NAZ kit; two canopies at the end.
13. **Maps**: if Vietnam appears on a globe or map, show and label **Hoàng Sa** and **Trường Sa** (channel rule). Vostok 1's ground track did not cross Vietnam [D, `vostok1_path.py`].
14. Vietnamese link: **Phạm Tuân** flew from the same Gagarin's Start on **Soyuz 37, 23 Jul 1980** [?, check the pad before saying it on screen].

### Con số lên màn hình (gợi ý)
1. **287 tấn**, **38,36 m**: tên lửa Vostok-K (8K72K), 3 tầng
2. **119 giây**: 4 khối phụ tách ra · **≈155 giây**: rơi chụp mũi, Gagarin thấy Trái Đất qua ô Vzor
3. **0,46 giây** tắt máy trễ → nhanh hơn **22 m/s** → quỹ đạo **181 × 327 km** thay vì 230 km
4. **Tầng 3 Blok E**: 2,98 m, động cơ RD-0109 **5,56 tấn lực**, cháy **≈370 giây**, châm lửa ngay trong giàn ống hở
5. **4.725 kg**: tàu Vostok; khoang cầu **2,3 m**, nặng **2,46 tấn**
6. **89,3 phút** một vòng, nghiêng **64,95°**
7. **40 giây** hãm (thiếu 4 m/s) → quay **30°/giây** suốt **10 phút**
8. **7 km**: bung nắp, phóng ghế · **10 g** khi lao vào khí quyển
9. **10:55 giờ Moskva** (14:55 Hà Nội): đáp xuống cánh đồng gần Smelovka, bên sông Volga
