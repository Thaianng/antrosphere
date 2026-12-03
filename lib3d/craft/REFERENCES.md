# Craft reference sheets: Sputnik 1, V-2, R-7 8K71PS, Vanguard TV-3, Vostok 3KA, Vostok-K, Sputnik 2, Luna 3, Explorer 1, Sputnik 3, N1-L3

Compiled 2026-11-26 for the procedural Blender models in `lib3d/craft/`.
All dimensions are in **metres** unless noted. Station "Z" means distance along the
vehicle axis; for rockets Z=0 is the **base plane (nozzle exit / tail ring)** unless a
table says "from nose tip".

Confidence flags:
- **[S]** sourced: the number is printed in a cited source.
- **[D]** derived: arithmetic from sourced numbers.
- **[E]** estimate: scaled from a drawing/photo or from engineering judgement. Check against the photos before you lock it in.
- **[!]** sources disagree; the choice is explained.

---

## 1. Sputnik 1 (PS-1, "Prosteishiy Sputnik"), launched 4 Oct 1957

> **Interior and separation details:** see `teardown/r7-shared/FACTS.md` §5. There is a single 2 mm AMg6 pressure shell, plus a 1 mm screen over the front half only. The joint uses 36 M8 studs, and the front half-shell is the smaller one. The fairing question is settled in FACTS.md §0.

### Dimensions

| Item | Value | Flag | Source / note |
|---|---|---|---|
| Sphere outer diameter | **0.580** | [S][!] | RussianSpaceWeb: 580 mm. Wikipedia infobox: 585 mm. NASM: 58 cm. Use 0.580. |
| Hemisphere wall | 0.002 | [S] | RSW, Wikipedia (2 mm, AMG6 Al-Mg alloy) |
| Outer heat shield on front hemisphere | 0.001 thick | [S] | RSW (only the front/top hemisphere is shielded) |
| Hemisphere joint | 36 bolts, rubber/resin O-ring seal | [S] | RSW, Wikipedia. Neither source says "flange", but museum replicas show a thin raised joint ring at the equator. Model it as a 6 to 8 mm wide lip [E] with 36 bolt heads at 10° spacing. |
| Mass | 83.6 kg | [S] | all sources |
| Antennas | 4 whips in 2 pairs | [S] | |
| Antenna lengths | 2 × **2.4**, 2 × **2.9** | [S][!] | Wikipedia and most sources give 2.4 / 2.9 m. RSW's text says "3.9 m" for the second pair, which looks like a typo: the NASM replica's overall length of 2.85 m (sphere plus swept antennas) only fits 2.9 m. |
| Antenna sweep | **35° from the sphere's main (longitudinal) axis**, swept aft | [S] | RSW: a spring mechanism deploys the antennas to 35° after separation. This Day in Aviation repeats it. |
| Included angle inside one V-pair | 70° | [D] | 2 × 35°. Each pair is a V-dipole in a plane through the axis. |
| Pair layout | Pair 1 (2.4 m) at azimuth 0°/180°, pair 2 (2.9 m) at 90°/270° | [E] | The four roots are evenly spaced around the shell (This Day in Aviation: "equally spaced"). |
| Antenna root position | On the **front (upper) hemisphere**, polar angle about 40 to 50° from the front pole | [S] location / [E] angle | RSW: "antenna mounting on the top hemisphere". The angle is estimated from NASM photos (`Sputnik asm.jpg`). |
| Root fitting | Hinged socket block about 0.12 to 0.15 long, 0.025 to 0.03 wide | [E] | Clearly visible in the photos. The rod sits in a hinge clevis on a small saddle bolted to the shell. |
| Antenna rod diameter | about 0.010 at the root, tapering to about 0.006 at the tip | [E] | Not found in any source. The rods look like 2 to 3 telescoping sections, with a thicker base tube for about the first 0.6 m. |
| Overall length, sphere + antennas (NASM replica) | 2.85 | [S] | Smithsonian Flickr caption (`Length: 285 cm, antennae`) |
| Payload fairing on R-7 | Cone; Wikipedia gives 0.80 high | [S][!] | This conflicts with the 8K71PS drawing, where the nose cone above the core is about 3 m. See section 3. |

### Appearance

- **Surface:** both hemispheres were **mirror-polished** aluminium alloy (RSW: polished so the sphere reflects sunlight for optical tracking). Use a metallic BSDF with base colour about #C8CACC, roughness 0.05 to 0.08, and a faint anisotropic lathe-polish pattern. Replicas show slight waviness and fingerprint haze.
- **Antennas:** bright steel or nickel finish, slightly duller than the sphere (roughness about 0.15).
- **Visible fittings:** two small round flush plugs or bosses on the shell side (filling/pressurisation port and a service plug). The internal fill was **dry nitrogen at 1.3 atm**, so a fill valve existed. RSW's figure key lists a "valve" (item 19), but its exact position is unsourced [E]. The **arming key** (survives at NASM) is inserted before launch and pulled at separation. The rear hemisphere has the interface to the R-7 core's separation system. Model it as a small central boss on the rear pole [E].
- **Thermal shield seam:** NASM photos show narrow meridian seam lines on the front hemisphere, so the shield is made of formed gores [E].

### Reference images
| File | Licence |
|---|---|
| https://upload.wikimedia.org/wikipedia/commons/b/be/Sputnik_asm.jpg (NASM replica, antenna roots clearly visible) | Public domain (NASA) |
| https://upload.wikimedia.org/wikipedia/commons/b/b0/Sputnik_1.jpg (USAF Museum replica, full antenna sweep) | Public domain (USAF) |
| https://upload.wikimedia.org/wikipedia/commons/d/d8/Sputnik_1_at_the_National_Air_and_Space_Museum%2C_Dec_2017.jpg (high-res, 5568 px) | CC BY-SA 3.0 |

Sources: https://www.russianspaceweb.com/sputnik_design.html · https://en.wikipedia.org/wiki/Sputnik_1 · https://www.thisdayinaviation.com/tag/sputnik-8k71ps/ (blocked to automated fetch; quoted via search) · NASM Flickr https://flic.kr/photos/11061732@N07/8662190232/

---

## 2. V-2 (Aggregat 4 / A-4)

> **Corrected 28/11/2026** from `teardown/v2-shared/FACTS.md` §0 (Perring 1946, NASM): the nose ogive is ~5.2 m long (1.44 m at the instrument joint, full 1.651 only around s 5.0–5.5); warhead base ≈1.12; tail base ring **1.118** [S]; air rudders **0.42 × 0.28** [S]; nozzle gas-side exit **0.735**, recessed ~0.36 above the base plane, with the jet vanes inside the ring. `v2.py` and `scripts/crafts/v2.mjs` use these; the estimates below are superseded where they differ.

### Overall

| Item | Value | Flag | Source |
|---|---|---|---|
| Overall length | **14.036** | [S] | German A-4 handbook data (ww2data transcription). Wikipedia 14 m, RSW 14.03 m. |
| Body diameter ("caliber") | **1.651** | [S][!] | Handbook and v2rocket.com 1.651. RSW 1.68 (probably over the joint rings). Use 1.651. |
| Span over fin tips | **3.564** | [S] | Handbook "diameter of outer edge of fins". v2rocket.com 3.55. |
| Fin length (root, along body) | **3.935** | [S] | Handbook |
| Launch mass | 12.5 to 12.9 t | [S] | |

### Profile stations (Z measured **from nose tip**)

| Section | From | To | Length | Notes |
|---|---|---|---|---|
| Warhead (Sprengkopf) | 0.000 | 2.010 | 2.010 [S] | Ogive nose with a fuze tip. Base diameter about 1.20 to 1.30 [E]. |
| Control/instrument compartment (Geräteraum) | 2.010 | 3.420 | 1.410 [S] | Continues the ogive and reaches the full 1.651 at its aft ring [E]. Carries 4 access hatches. |
| Middle (tank) section (Mittelteil) | 3.420 | 9.635 | 6.215 [S] | Cylindrical at 1.651, with a slight bulge [E]. |
| Ventilation gap | 9.635 | 9.640 | 0.005 [S] | Thin dark seam line |
| Tail section (Heck) | 9.640 | 14.036 | 4.401 [S] | Boat-tail tapering from 1.651 to about 1.20 to 1.30 at the base ring [E]. The four fins run its full length. |

Practical ogive: model warhead + instrument section as one tangent ogive of length 3.42 and base radius 0.8255 (a tangent ogive with L/D ≈ 2.07 matches photos well) [E].

### Fins, vanes, antennas

- **Four fins** at 90°, in a "+" layout in flight (fins I to IV). Root chord 3.935 along the tail [S]. Each tip reaches radius 1.782 [D]. The leading edge is strongly swept and curved. The outer edge is roughly parallel to the axis for the aft about 1.3 to 1.5 [E]. The trailing edge is square to the axis at the base. Section is a thin double wedge, about 0.08 to 0.10 thick at the root [E].
- **Air rudders (Luftruder):** one small movable surface at the aft outer corner of **each** fin, about 0.5 × 0.3 [E]. v2rocket.com lists "4 vanes (at the fins)".
- **Graphite jet vanes (Strahlruder):** **4 carbon/graphite vanes** in the exhaust just behind the nozzle exit, on the same azimuths as the fins [S count]. Each is about 0.30 long × 0.15 high [E]. Most photos show them inside the tail ring.
- **Nozzle exit** about 0.74 diameter, slightly recessed in the tail ring [E; widely quoted, not verified here].
- **Antennas:** guide-beam (Leitstrahl) and Brennschluss radio-cutoff rockets carried **rod antennas on two opposite fins** (fins II and IV), running along the outer edge or trailing area [E/uncertain]. Many test rounds have no visible antennas. Check against the Bundesarchiv launch photos before modelling.

### Paint schemes

| Period | Scheme | Flag |
|---|---|---|
| 1942 to mid-1943, Peenemünde test rounds | **Black/white "roll pattern"**: the body is split into longitudinal **quadrants** of alternating black and white, and the order flips at section joints, which gives a checkerboard (warhead quarters opposite to the body quarters). Used for roll tracking from film. The fins are mostly one colour per quadrant. The first successful flight (V4, 3 Oct 1942) carried the "Frau im Mond" nose art. | [S] v2rocket.com, IPMS Stockholm, NASM display |
| Mid-1943 onward | Operational **camouflage** in 3 types: "batiked" (5 colours), "wavy" (3 colours), "ragged" (3 colours) | [S] v2rocket.com |
| From March 1944 | Ragged scheme, with Signal White (RAL 9003) replacing Cream White (RAL 9001) | [S] |
| Late war (end 1944 to 1945) | **Plain olive green** (RAL 6003 / RLM 71). Some witnesses report plain cream-white. | [S] |
| Operation Backfire (Cuxhaven, Oct 1945) and US White Sands rounds | Various black/white patterns. See the photos. | |

Colour codes listed by v2rocket.com: RAL 9001 Cream White, RAL 9003 Signal White, RAL 7028 Earth Grey (Dunkelgelb), RAL 3009 Oxide Red primer, RAL 6003 Olive Green, RLM 71 Olive Green, RAL 8017 Chocolate Brown. The page text prints "RAL 3039"; this sheet uses RAL 3009 instead. Operational rounds carried stencilled serials near the nose and above the fins.

### Meillerwagen (transporter-erector) and Brennstand (firing table)

| Item | Value | Flag |
|---|---|---|
| Meillerwagen length | 14.70 unladen (16.665 with camo frame, 12.61 without towbar) | [S] Wikipedia "Meillerwagen" |
| Width / height | 2.80 / 3.27 (unladen) | [S] |
| Wheelbase | 9.80. Track: 1.25 front, 2.00 middle and rear. Tyres 270-20 (front duplex). | [S] |
| Mass | 11.3 t unladen | [S] |
| Erector | Lattice cradle with clamps around the rocket, raised hydraulically to vertical. Folding work platforms at the top. | [S] |
| Brennstand | Square/ring frame on 4 screw-jack legs, with a **conical "lemon-squeezer" blast deflector** (Bodenplatte) underneath. Ring about 3.0 across, height about 1.0 [E]. Rotates for azimuth alignment. | [S] shape / [E] size |
| Colour | Dark yellow (Dunkelgelb RAL 7028) or field grey; operationally under camouflage nets | [E] |

### Reference images
| File | Licence |
|---|---|
| https://upload.wikimedia.org/wikipedia/commons/d/de/V-2_Rocket_On_Meillerwagen.jpg (Peenemünde test round on a Meillerwagen: shows the quadrant/check scheme, fins and the transporter) | Public domain |
| https://upload.wikimedia.org/wikipedia/commons/0/0f/V-2_lift-off.jpg (Operation Backfire launch, Oct 1945) | Public domain |
| https://upload.wikimedia.org/wikipedia/commons/a/aa/V-2_rocket_in_the_National_Air_and_Space_Museum%2C_Washington_DC._%281st_August_2015%29.jpg (NASM black/white 1943 scheme, high-res) | CC BY 4.0 |
| https://upload.wikimedia.org/wikipedia/commons/3/3c/Bundesarchiv_Bild_141-1880%2C_Peenem%C3%BCnde%2C_Start_einer_V2.jpg (Peenemünde launch) | CC BY-SA 3.0 DE |
| https://upload.wikimedia.org/wikipedia/commons/6/66/V-2_missile_lower_assembly_-_Smithsonian_Air_and_Space_Museum_-_2012-05-15_%287246253476%29.jpg (tail, fins, rudders, close-up) | CC BY-SA 2.0 |

Sources: https://ww2data.blogspot.com/2019/12/german-explosive-ordnance-rockets-part-6.html · https://v2rocket.com/start/makeup/design.html · https://www.russianspaceweb.com/a4.html · https://en.wikipedia.org/wiki/V-2_rocket · https://en.wikipedia.org/wiki/Meillerwagen · https://www.ipmsstockholm.se/home/vintage-german-rocketry

---

## 3. R-7 8K71PS ("Sputnik" launcher, M1-1PS), 4 Oct 1957

> **Corrected 28/11/2026** from `teardown/r7-shared/FACTS.md` §0–1 (RSW, lpre.de/Energomash, Soviet design histories). For 8K71PS the core (Block A) is **26.0 m** [S] (28.0 is the ICBM core with its radio-control bay), so the nose above it is **≈3.17 m** [D]. That nose is one continuous cone (base Ø ≈2.75, half-angle ≈23–24°): the adapter, with the antennas folded back under 8 latches, plus a **0.80 m jettisoned cap** over the sphere. The 0.80 m and ~3 m figures are therefore both right. Strap-ons are **19.6 m** [S]. The strap-on noses bear on a load belt with 4 ball sockets at the core's **widest** ring (Ø 2.95, z ≈19.5), not on a waist. The core is narrow (Ø ≈2.05) at the bottom and tapers outward up to that belt. LOX is on top in both the core and the strap-ons. Nozzle exits: main **0.720**, vernier **0.310** [S]. Flame pit: 45 × 250 × 100 m [S Roscosmos], against ≈50 m deep and 150 × 100 in a design history [!]. The estimates below are superseded where they differ.

### Dimensions

| Item | Value | Flag | Source |
|---|---|---|---|
| Overall height, 8K71PS | **29.167** | [S][!] | RSW (29,167 mm). Wikipedia "Sputnik (rocket)" says 30 m. Use 29.167. |
| Base span incl. stabilisers | **10.303** | [S] | Wikipedia 10.303. RSW 10.3 "including stabilizer span". |
| Block A (core) length, without payload | 28.0 | [S] | RSW, Astronautix |
| Block A max diameter | **2.95** | [S][!] | RSW and Wikipedia 2.95. Astronautix 2.99. |
| Block A waist diameter (where the strap-ons nest) | about 2.15 | [S][E] | Search snippet quoting RSW: "2.15 to 2.95 m hammerhead-shaped body" |
| Nose section above Block A tank (instrument bay + conical PS fairing) | about 1.2 over 28 m, cone about 3 tall in the drawing | [D][E][!] | 29.167 − 28.0 = 1.17 [D]. Wikipedia says the PS-1 fairing is 0.80 high, but the period drawing shows a clean cone about 3 m from the top ring to the tip, with a thin cylindrical neck ring under it. Model the cone at 3.0 high from 2.95 dia to a small blunt tip, and adjust Block A's upper tank so the total stays 29.17. |
| Strap-ons (Blocks B, V, G, D) length | **19.2** | [S][!] | RSW 19.2, Astronautix 19.0, other sources 19.6 |
| Strap-on max diameter | **2.68** | [S] | at the base cylinder |
| Strap-on shape | Long **cone**: base cylinder about 6 to 7 tall at 2.68, then a gentle cone to about 14.5 above the base, then a steeper nose cone to a point that bears on the core's waist ring | [E] | scaled from `Sputnik rocket.jpg` |
| Strap-on centreline radius from vehicle axis | about 2.45 | [E] | waist radius 1.08 + booster radius 1.34 |
| Stabilisers / air rudders | One **triangular fin per strap-on**, on the outboard side at the base, reaching about 1.37 radially past the booster skin (span 10.3 [S] − about 7.56 without fins). Root chord about 2.0 [E]. Russian sources list **"воздушные рули" (air rudders)** among the 8K71 control effectors, so part of the fin moves. | [S existence] / [E] size |

### Engines (looking up at the base)

| Engine | Layout | Flag |
|---|---|---|
| RD-107 (8D74), one per strap-on | **4 main chambers in a 2×2 square** + **2 vernier (steering) chambers** on gimbals in one plane. The verniers sit on the outboard side, left and right of the square, partly outside the booster skin on short fairings. | [S] count / [E] placement |
| RD-108 (8D75), core | **4 main chambers in a 2×2 square** + **4 verniers**, one at each side of the square at 90° spacing, poking between the strap-ons | [S] count / [E] placement |
| Engine height | 2.865 (RD-107/108 original) | [S] Wikipedia RD-107 |
| Engine envelope diameter | 1.85 (RD-107) to 1.95 | [S][!] |
| Main nozzle exit diameter | about 0.70 | [E] not found in sources. 2×2 in a 1.85 envelope. |
| Vernier nozzle exit diameter | about 0.25 to 0.30 | [E] |
| Total chambers firing at lift-off | 20 main + 12 vernier = 32 | [S] |

### Colour (1957)

- RSW states the R-7 was **"primarily white"** (light grey-white), not the olive green of many Western depictions. Wikimedia has both "grey" and "green" 8K71PS drawings, which shows how uncertain this is. Period Soviet photos read as **light grey / off-white** with darker joint rings, so use about #D8D8D2 with slight sheen [S/E].
- Visible detail: circumferential joint rings, longitudinal cable conduits running down the core and the strap-ons (the "raceways"), access hatches near the tail of each strap-on, and frost on the LOX tank zones during fuelling.

### Launch pad: Site 1 ("Gagarin's Start"), Tyuratam

| Item | Value | Flag |
|---|---|---|
| Support scheme | The rocket is **suspended**, not standing. **4 support trusses ("tulip" petals)** hold the load points at the tops of the strap-ons (the "waist"). At lift-off the thrust takes the load and the counterweighted arms swing back. | [S] RSW, ru.wikipedia |
| Other structures | 2 cable masts and 2 **service trusses** that rise on each side after erection and close around the vehicle with access bridges | [S] RSW, ru.wikipedia |
| Launch platform | RSW: "a giant steel square 40 by 40 metres and three-story high", built from 16 railway-bridge trusses, about 600 t, rotating over the pit | [S] |
| Flame pit | Excavation about 45 deep × 250 long × 100 wide, with a concrete flame deflector | [E] widely quoted, not verified here |
| Erection | Rail transporter-erector rolls up horizontally and raises the rocket into the arms | [S] |

### Reference images
| File | Licence |
|---|---|
| https://upload.wikimedia.org/wikipedia/commons/b/b9/Sputnik_rocket.jpg (period drawing of 8K71PS: fairing, waist, strap-on cones, fins) | Public domain |
| https://upload.wikimedia.org/wikipedia/commons/c/c9/Sputnik_8K71PS_grey.svg (side-view line drawing, grey) | Attribution |
| https://upload.wikimedia.org/wikipedia/commons/9/93/R-7_rocket_outline.svg (R-7 outline, use as a scaling base) | CC BY-SA 3.0 |
| https://upload.wikimedia.org/wikipedia/commons/2/25/Sputnik_8K71PS_green.svg (green variant, for comparison only) | Attribution |

Sources: https://www.russianspaceweb.com/r7.html · https://russianspaceweb.com/sputnik_lv.html · https://russianspaceweb.com/baikonur_r7_1.html · https://en.wikipedia.org/wiki/Sputnik_(rocket) · https://en.wikipedia.org/wiki/R-7_Semyorka · https://ru.wikipedia.org/wiki/Р-7 · http://www.astronautix.com/r/r-7.html · https://en.wikipedia.org/wiki/RD-107

---

## 4. Vanguard TV-3 (6 Dec 1957, exploded at about 1.2 m altitude)

### Dimensions

| Item | Value | Flag | Source |
|---|---|---|---|
| Overall height | **21.95** (72 ft) | [S] | NASM TV-2BU record (twin of the flight vehicles, "same markings"). Wikipedia 21.9. |
| Max diameter (1st stage) | **1.143** (45 in) | [S] | NASM, Wikipedia |
| 1st stage length (GE X-405, LOX/kerosene, gimballed) | **12.2** | [S][!] | Wikipedia specs 12.20, infobox 13.4. The photo scale (taper at about 12.1 to 12.6 above the base) supports 12.2. |
| 1st-to-2nd transition | Short conical skirt from 1.143 down to the 2nd-stage diameter, about 0.6 tall | [E] | photo |
| 2nd stage length (Aerojet AJ10-37, UDMH/IRFNA) | **5.36** (5.8 in infobox) | [S][!] | |
| 2nd stage diameter | **0.84** | [S] | 0.80 to 0.84 |
| 3rd stage (Grand Central 33KS2800 solid, spin-stabilised) | 1.5 to 2.0 long, 0.50 dia | [S][!] | Sits **inside** the nose fairing on the 2nd stage, so it is not visible from outside |
| Nose fairing | Slender pointed cone/ogive about 2.0 long on top of the 2nd stage, with a pointed metal tip | [E] | photo |
| Fins | **None**. All stages were steered by gimballed engines. TV-3's fins were deleted. | [S] Wikipedia TV-3, Vanguard |
| Launch stand | Small square steel stand with a work platform about 3 to 4 high, on Pad LC-18A. A red-and-white gantry rolls back. | [E] photo |

### Paint (from the TV-3 pad photo, Dec 1957)

- Overall **gloss white**.
- **1st stage, lower third:** a black **roll-reference pattern**: a black horizontal band wrapping the body, with two black vertical bars hanging down from it to a lower band. Seen from one side it reads as a black rectangle outline (a "U/П" shape). Just above it is a white ring band with a round emblem (NRL/Navy insignia). The bottom of the stage shows natural-metal panel lines and access doors.
- **2nd stage:** white, with **narrow black vertical stripes and rectangles** (roll marks), and a thin grey/metal band at the stage joints.
- **Nose:** white cone with a dark/metal tip.
- NASM describes the TV-2BU twin as "black and white … rectangular pattern near the middle" [S].

### Satellite (TV-3 payload = Vanguard 1A test sphere)

| Item | Value | Flag |
|---|---|---|
| Diameter | **0.163** (6.4 in) | [S][!] NASA SP-4202 caption and Wikipedia 16.3 cm. NRL press release 16.5 cm. NASM 15.2 cm (6 in). Use 0.163. |
| Mass | 1.36 to 1.5 kg | [S][!] |
| Material / finish | Aluminium sphere, polished/bright metal, with 6 **square solar-cell patches** (Bell Labs) in small raised mounts around the sphere | [S] |
| Antennas | **6** spring-loaded aluminium-alloy rods, **0.30 long, 0.008 dia** | [S] Wikipedia Vanguard 1, NASA TR ("project 12 in from surface") |
| Antenna arrangement | Pairs on roughly opposite sides, looking like 3 dipoles at large angles to each other. Not exactly orthogonal in photos. | [E] Copy from `Vanguard 1.jpg` / the Udvar-Hazy backup photo. |
| Remains of the TV-3 sphere | Dented sphere with stub antennas on display at NASM | photo below |

### Reference images
| File | Licence |
|---|---|
| https://upload.wikimedia.org/wikipedia/commons/8/86/Vanguard_tv-3_launchpad.jpg (TV-3 on LC-18A, colour, shows the full paint scheme) | Public domain |
| https://upload.wikimedia.org/wikipedia/commons/6/62/Vanguard_rocket_explodes.jpg (TV-3 explosion, 2400×3000) | Public domain |
| https://upload.wikimedia.org/wikipedia/commons/6/6e/Vanguard_rocket_on_launch_pad.jpg (Vanguard static test, Jan 1958, 2143×3000) | Public domain |
| https://upload.wikimedia.org/wikipedia/commons/c/c1/Vanguard_1_satellite_%28flight_backup%29_-_Udvar-Hazy_Center.JPG (satellite: antennas and solar cells) | Public domain |
| https://upload.wikimedia.org/wikipedia/commons/e/e0/Vanguard_TV3.jpg (recovered TV-3 sphere at NASM) | Public domain |

Sources: https://en.wikipedia.org/wiki/Vanguard_(rocket) · https://en.wikipedia.org/wiki/Vanguard_TV-3 · https://en.wikipedia.org/wiki/Vanguard_1 · https://airandspace.si.edu/collection-objects/rocket-liquid-fuel-launch-vehicle-vanguard-backup-tv-2bu-test-vehicle/nasm_A19580114000 · https://www.nasa.gov/wp-content/uploads/static/history/sputnik/appendix.html · https://www.navy.mil/Press-Office/Press-Releases/display-pressreleases/Article/2247504/nrl-celebrates-60-years-in-space-with-vanguard/

---

## 5. Vostok 3KA (Vostok 1, Gagarin), 12 Apr 1961

> Added 2026-11-28 for CDKG-02. Two modules: the spherical **descent module (SA, "Sharik")** and the biconic **instrument module (PA)**, held together by 4 steel straps. Local photos are in `ref/vostok/`. `vostok1_spacecraft_01.jpg` shows the Energia museum hardware: straps, cable duct, gas bottles and louvres all clearly visible. Use it as the master look reference.

### Dimensions

| Item | Value | Flag | Source / note |
|---|---|---|---|
| Overall length, without antennas | **4.40** | [S][!] | ru.wikipedia, sovkos.ru (4.4 m). en.wikipedia infobox gives 4.55; that probably includes the TDU nozzle or antenna stubs. Use 4.40. |
| Max diameter (PA joint ring) | **2.43** | [S] | all sources |
| Total mass (Vostok 1, 3KA No. 3) | **4,725** kg | [S][!] | Wikipedia 4,730. astronautix lists 3KA s/n 1 at 4,700 and s/n 2 at 4,695. Use about 4.73 t. |
| With the third stage (Block E) attached | 6.17 t, **7.35** long | [S] | ru.wikipedia |
| **SA** outer diameter | **2.30** | [S] | all sources |
| SA pressure hull (Al alloy) | 2.20 | [S] | sovkos.ru: the hermetic sphere is 2.2 m and the heat shield brings it to 2.3 m |
| SA mass | 2,460 kg | [S] | |
| SA volume / free volume | 5.2 / 1.6 m³ | [S] | sovkos.ru, Sotheby's (1.6 m³) |
| Heat shield thickness | **0.03 to 0.18**, varying around the sphere | [S] | Sotheby's lot 1 (3KA-2). It is thickest on the side that leads during re-entry, which is the PA side, because the CG is offset. |
| Heat shield mass | 837 kg | [S][!] | en.wikipedia. The 1.3 to 1.5 t figure in astronautix and ru.wikipedia is the preliminary-design estimate. |
| **PA** length | **2.25** | [S] | sovkos.ru, en.wikipedia |
| PA max diameter | **2.43** (where the two cones meet) | [S] | |
| PA mass | 2,270 kg | [S] | |
| PA shape | **Two truncated cones joined base to base**. The forward cone is concave on the SA side and cradles the sphere. The aft cone has a **cylindrical niche for the TDU-1**. | [S] | sovkos.ru |
| PA join station | The widest ring sits about **0.55 to 0.65** below the PA forward face, so the forward cone is short and steep and the aft cone is long | [E] | Scaled from `vostok1_spacecraft_01.jpg` |

### Profile stations (Z from the TDU nozzle exit, Z=0; spacecraft axis vertical)

| Station | Z | Note | Flag |
|---|---|---|---|
| TDU-1 nozzle exit | 0.00 | small bell inside a short conical skirt | [E] |
| PA aft face (cone tip ring) | about 0.25 | diameter about 0.8 | [E] |
| PA widest ring (2.43) | about 1.60 | | [E] |
| PA forward face / SA seat | about 2.20 | SA sits about 0.1 into the concave seat | [D/E] |
| SA centre | about 3.25 | | [D] |
| SA top pole | 4.40 | | [S total] |

### SA hatches, windows, Vzor

| Item | Value | Flag | Source |
|---|---|---|---|
| Hatch count | **3**: technological (ground-servicing), entry/ejection, parachute | [S] | Sotheby's, sovkos.ru, RGANTD drawing notes |
| Hatch size | **all three 1.0 m clear opening** ("диаметр в свету 1 м") | [S][!] | sovkos.ru, RGANTD (drawings). The planetarium exhibit with unequal hatches is reportedly not a real SA. The model-kit figure of 3 ft 3.7 in (1.01 m) agrees. Outer lid diameter about 1.1 to 1.15 including the heat-shield lip [E]. |
| Hatch positions | All three are in the **upper hemisphere** (away from the PA). The technological hatch is on the **cosmonaut's feet side**. The **entry/ejection hatch is directly opposite it**, above the cosmonaut's head and inclined so the seat ejects up and out. The **parachute hatch** is near the top pole, between the two. | [S] layout / [E] angles | astroexperiment.ru via search, sovkos.ru. Each hatch centre is at a polar angle of about 40 to 55° from the top pole [E]. |
| Removable lids | The entry and parachute lids are **jettisoned** by pyros (before ejection and before chute deployment) | [S] | sovkos.ru |
| Windows | **3 portholes**: one in the entry-hatch lid (above the head), one in the technological-hatch lid (at the feet, carrying the Vzor), one in the shell itself at the side | [S][!] | Sotheby's, sovkos.ru. astronautix and ru.wikipedia say "two" because they count only the head and feet windows. Window clear diameter about 0.20 to 0.25, with a thick bolted frame ring [E]. |
| Vzor (optical orientator) | On the **floor port (technological-hatch lid)**. It has a central view field plus a **mirrored annulus with 8 sight ports in a ring**. Outside it reads as a round glazed boss about 0.30 to 0.35 across, slightly proud of the shield. | [S] design / [E] size | astronautix, ru.wikipedia, Patriot museum notes |

### Straps, cable, antennas

- **4 steel straps** (бандажи) hold the SA down onto the PA, each closed by a pyro lock. They separate at retrofire+about 10 s [S: astronautix "four metal bands", ru.wikipedia "металлических лент и пиротехнических замков"]. They run along meridians over the sphere from the PA ring and meet at a fitting near the top. Width is about 0.06 to 0.08 and they stand about 0.02 proud of the shield [E]. In `vostok1_spacecraft_01.jpg` the strap is **dark green**.
- The **command-radio antennas are mounted on the straps** [S sovkos.ru], so they leave with the PA.
- **Umbilical / cable bundle (кабель-мачта):** a single cable mast runs from the PA up the side of the SA to a connector plate near the upper hemisphere. It is cut during separation; RSW notes the Vostok 1 cable failed to separate cleanly. In the Energia photo it is a ladder-like duct about 0.15 wide with copper-coloured wrapped cables beside it, running from the PA ring to a round boss about 1.0 m above the equator [E].
- **Antennas:** 2 long **whips** rise from the top pole fitting (about 1.5 to 2.0 m [E]). Around the top there are several **hooked "paperclip" loop antennas** about 0.4 to 0.6 tall [E; the model-kit article lists 4 loops plus 2 whips on top]. More **rod antennas** (about 1.2 to 1.8 [E]) project radially from the PA forward ring.

### PA (instrument module) details

| Item | Value | Flag | Source |
|---|---|---|---|
| Gas bottles | A ring of **spherical bottles** around the forward cone, just under the SA. The en.wikipedia breakdown is **12 nitrogen bottles** (5 + 5 + 2 reserve, 20 kg N₂ at 150 bar), plus O₂ bottles for life support. | [S][!] | en.wikipedia, sovkos.ru. The model-kit article counts **14 spheres**. Use 14 in two staggered rows [E] and check against the photo. |
| Bottle diameter | about 0.35 to 0.40 | [E] | Scaled from `vostok1_spacecraft_01.jpg` (bottle ≈ 0.16 × the 2.43 ring). Dark green with **two crossed bright metal straps** each. |
| Attitude jets | **16 cold-gas nozzles**, in 2 independent sets of 8 (auto and manual) | [S][!] | en.wikipedia gives 5 N each; sovkos.ru gives 14.7 N each. They sit in pairs around the PA, at the aft cone rim and the forward ring [E]. |
| Thermal-control radiator + louvres | The radiating surface on the **aft cone** is covered by **louvre shutters with electric drives** | [S] existence | sovkos.ru. In the Energia hardware they are about 10 to 12 bright trapezoidal shutter panels around the cone [E], with mirror-like aluminium blades. |
| Solar/IR/star sensors | Sun sensor and IR vertical on the PA forward ring | [S] | sovkos.ru, ru.wikipedia |
| TDU-1 retro engine | 15.83 kN (≈1,600 kgf), RFNA/amine, 275 kg propellant, Isp 266 s, Δv 155 m/s, about 42 s burn on Vostok 1 | [S] | en.wikipedia, astronautix |
| TDU nozzle exit | about 0.25 to 0.30, recessed in the niche at the aft tip | [E] | |
| Colours | PA skin **grey-green / olive** (light khaki in some replicas). Louvres are bright aluminium. Bottles dark green. Cable wraps copper or light brown. | [E] | photos |

### SA appearance

- **Pre-flight:** the heat shield wears a **silvery-grey (aluminium-painted or foil-covered) outer skin** with visible panel or tile seams and rows of small flush bolt heads around the hatches [E, Energia hardware and launch-prep photos]. Polished-chrome museum models (e.g. `vostok_with_block_e_model.jpg`) are **not** accurate.
- **Post-flight (landing scene):** charred dark brown to black, with streaky ablation, scorched hatch rims and the top partly torn by wind [S RSW photo caption]. See `vostok1_after_landing.jpg`.

### Launch shroud (8K72K payload fairing)

| Item | Value | Flag | Source |
|---|---|---|---|
| Max diameter | **2.70** | [S] | RSW vostok_lv |
| Mass | 0.8 t | [S] | RSW |
| Split | **2 petals** (longitudinal halves), dropped soon after first-stage (strap-on) separation, at about T+150 s | [S] | RSW |
| Ejection opening | **One big circular opening** opposite the SA entry/ejection hatch, so the cosmonaut could eject on the pad or early in ascent. Diameter about 1.0 to 1.2 to pass the seat. | [S] / [E] size | RSW. sovkos.ru calls it "люк для аварийного катапультирования". |
| Other openings | Small round **access/observation windows** for ground work. For dog flights a hatch with a dual window let technicians watch the animals. | [S] existence / [E] count | RSW photo caption |
| Coverage | The **whole SA and the PA forward part** sit inside the shroud. The PA aft cone sits inside the larger cylindrical **adapter on top of Block E**, so on the pad no bare spacecraft is visible. | [S] adapter / [E] split line | RSW ("a larger cylindrical adapter fits the stage to hold the manned spacecraft and its protective shroud"). |
| Shape | Cylinder about 2.7 across from the adapter ring up past the sphere, then an **ogive/cone nose** about 2.0 to 2.3 tall with a small blunt tip | [D/E] | The nose tip is about 2.26 above the SA top: 38.36 − (28.75 + 7.35) [D]. Shape traced from `vostok_rocket_vdnkh_vertical.jpg`. |
| Colour | White / light grey like the rocket | [E] | |

### Reference images (local copies in `ref/vostok/`)
| File | Licence |
|---|---|
| `vostok1_spacecraft_01.jpg`: https://commons.wikimedia.org/wiki/File:Vostok-1_Spacecraft_01.jpg (Energia museum hardware: straps, cable duct, bottles, louvres, TDU) | CC BY 4.0 (Stolbovsky) |
| `vostok_replica_cc0.jpg`: https://commons.wikimedia.org/wiki/File:Vostok_spacecraft_replica2.jpg (full replica, 3840 px) | CC0 (R. J. Mathar) |
| `vostok_with_block_e_model.jpg`: https://commons.wikimedia.org/wiki/File:Vostok_spacecraft_with_third_stage_of_launch_vehicle,_scale_model..jpg (scale model on Block E; chrome sphere not accurate) | CC BY-SA 4.0 |
| `vostok1_after_landing.jpg`: https://commons.wikimedia.org/wiki/File:Vostok_1_after_landing.jpg (charred SA, hatches) | CC BY-SA 2.5 |

Sources: https://en.wikipedia.org/wiki/Vostok_(spacecraft) · https://ru.wikipedia.org/wiki/Восток_(космический_корабль) · https://sovkos.ru/cosmicheskie-apparaty/kosmicheskie-korabli-vostok.html · http://www.astronautix.com/v/vostok.html · https://www.sothebys.com/en/auctions/ecatalogue/2011/vostok-earth39s-first-spaceship-n08781/lot.1.html · https://www.russianspaceweb.com/spacecraft_manned_first.html · https://www.russianspaceweb.com/vostok_lv.html · https://ipmssd.org/wp/2017/12/18/modeling-new-wares-vostok/ (model-kit build, used only for counts) · RGANTD hatch note via https://rgantd.ru/news/news/k-dnyu-kosmonavtiki/ (not fetchable from here; quoted from search)

---

## 6. R-7 Vostok-K (8K72K): upper part

> Below the core top, reuse section 3 (8K71PS) with the changes listed here. Local photos are in `ref/vostok_k/`. The VDNKh replica shows the white livery, the open lattice truss, Block E and the fairing.

### Dimensions

| Item | Value | Flag | Source |
|---|---|---|---|
| Overall height incl. fairing | **38.36** | [S][!] | RSW and ru.wikipedia (38.36). Another RSW-quoted source says 41 m. astronautix/en.wikipedia "30.84" is wrong for 8K72K. Use 38.36. |
| Core Block A length | **28.75** | [S] | RSW, ru.wikipedia ("центральный длиной 28,75 м"). This likely includes the top truss ring [!]. |
| Core max diameter | 2.95 | [S] | |
| Strap-ons | 19.8 long, 2.68 dia | [S][!] | RSW. Section 3 says 19.6; the difference is in the nose cap. |
| Span over air rudders | 10.3 | [S] | |
| **Block E** length | **2.84** | [S][!] | astronautix stage table. Only one source. |
| Block E diameter | **2.56** | [S] | astronautix |
| Block E masses | 7.775 t gross, 1.44 t dry (RSW 1.34 t dry) | [S][!] | |
| Craft + Block E stack length | 7.35 | [S] | ru.wikipedia. 2.84 + 4.40 = 7.24, so the PA aft cone overlaps the Block E adapter by about 0.1 [D]. |
| **Interstage truss** | An **open lattice of steel tubes** between the core top ring and the Block E aft ring. It is open because of **hot staging**: the RD-0109 ignites before core cutoff and its exhaust vents out through the lattice. Height about 1.2 to 1.5 [E]. | [S] concept / [E] size | VDNKh replica photo, RSW block_e_nozzle photo |
| Truss geometry | About 12 to 16 tubes in a Warren (V) pattern between two rings. The bottom ring is about 2.6 to 2.7 (the core tapers above its belt); the top ring matches Block E at 2.56. | [E] | Count from `vostok_rocket_vdnkh_vertical.jpg` |

### Stations (Z=0 = base plane, same as section 3)

| Station | Z | Flag |
|---|---|---|
| Core top ring / truss bottom | about 27.4 | [E] |
| Truss top / Block E aft ring | **28.75** | [S/!] taken as the "core length" |
| Block E top / adapter ring | 31.59 | [D] 28.75 + 2.84 |
| SA top (inside the fairing) | about 36.1 | [D] 28.75 + 7.35 |
| Fairing tip | **38.36** | [S] |

### RD-0109 (Block E engine)

| Item | Value | Flag |
|---|---|---|
| Thrust (vac) | 54.5 kN (RSW 54.9) | [S] |
| Isp (vac) | 323.5 s (astronautix 326) | [S] |
| Burn time | 365 s (Vostok-K); 430 s rating | [S] |
| Engine length / envelope diameter | **1.555 / 0.733** | [S] en.wikipedia |
| Main nozzle exit | about 0.70 | [E] from the 0.733 envelope |
| Steering | **4 small steering nozzles** fed by turbopump exhaust gas, around the main bell | [S] ru.wikipedia "имеет 4 рулевых сопла" |
| Placement | Bell hangs from the Block E aft dome **down into the truss**, so the nozzle exit sits inside the lattice about 1.0 below the Block E ring | [E] |

### Colours

- Overall **white / light grey** like the 8K71 (see section 3). The VDNKh replica is gloss white with "СССР / ВОСТОК" lettering, but the 1961 flight vehicle had no large lettering [E].
- The truss is grey metal tubes. The Block E and fairing are white/light grey. Joint rings are darker grey.

### How it differs from the 8K71PS (Sputnik)

1. **Third stage added:** Block E with the RD-0109, on an open hot-staging truss (8K72 Luna used RD-0105; 8K72K swapped to RD-0109) [S RSW].
2. **Longer core:** 28.75 vs 26.0 (PS) [S], with a new top bay for the truss and telemetry.
3. **Man-rated** RD-107/RD-108 variants (8D74K/8D75K), with improved strap-ons and core [S en.wikipedia "modifications … to man-rate them"; designations from general literature, so check them].
4. **New 2.7 m fairing** with a cylindrical adapter and an ejection opening, in place of the PS cone [S].
5. Height **38.36 vs 29.17** [S].

### Reference images (local copies in `ref/vostok_k/`)
| File | Licence |
|---|---|
| `vostok_rocket_vdnkh_vertical.jpg`: https://commons.wikimedia.org/wiki/File:Moscow,_view_of_Vostok_rocket_from_Cosmos_pavilion_(10656434986).jpg (truss, Block E, fairing from above) | CC BY 2.0 (Gennady Grachev) |
| `vostok_8k72k_vdnkh.jpg`: https://commons.wikimedia.org/wiki/File:Mil_Mi-8T_helicopter_and_Vostok_8K72K_at_VDNKh.jpg (full side view for scaling) | CC BY-SA 4.0 (Dmitry Ivanov) |
| Online only: https://www.russianspaceweb.com/images/rockets/vostok/block_e_nozzle_2.jpg (Block E and RD-0109 in processing) | © RSW, view only |

Sources: https://www.russianspaceweb.com/vostok_lv.html · http://www.astronautix.com/v/vostok8k72k.html · https://ru.wikipedia.org/wiki/Восток_(ракета-носитель) · https://en.wikipedia.org/wiki/Vostok-K · https://en.wikipedia.org/wiki/RD-0109

---

## 7. Sputnik 2 (PS-2), 3 Nov 1957

### Dimensions

| Item | Value | Flag | Source |
|---|---|---|---|
| Overall height (satellite under its shroud) | **about 4.0** | [S] | en.wikipedia, Drew Ex Machina ("roughly conical … height of 4 meters") |
| Base diameter | **about 2.0** | [S][!] | One secondary source says 2 × 1 m. Use 2.0 at the base ring. |
| Mass | **508.3** kg (orbital mass with Block A: 7.79 t) | [S] | RSW, en.wikipedia |
| Layout, top to bottom | (1) **solar UV/X-ray spectrophotometer container** (squat cylinder) with the **shroud ejection spring rod** above it; (2) **PS-1-type sphere** (radio transmitters, Tral-D telemetry); (3) **pressurised dog cabin**; (4) **polished conical skirt** and **tubular truss ring** bolted to Block A | [S] order / [E] details | Drew Ex Machina diagram key (shroud, shroud-ejection system, solar instruments, instrument frame, transmitter container, cabin, fan, air scrubber, food trough, cabin window, antenna, Blok A) |
| Sphere | **0.58** dia, polished, with equatorial joint ring | [S] | "identical to PS-1" (en.wikipedia). See section 1. |
| Sphere antennas | Swept whips like PS-1, mounted on the sphere | [E] | |
| Frame | **4 tubular longerons** from the base ring up past the sphere to the instrument container, with ring frames | [E] | `sputnik2_model.jpg`, `sputnik2_replica.jpg` |
| Dog cabin | Aluminium cylinder with domed ends, **0.80 long × 0.64 dia** | [S] | RSW (derived from the rocket-dog container) |
| Cabin porthole | One small round window in the **forward bulkhead (end dome)**, about 0.15 to 0.20 glass in a bolted ring about 0.25 [E] | [S] existence | RSW |
| Cabin orientation | Both 1:1 replicas show the cabin **lying across the axis** (porthole facing sideways) | [!][E] | RSW's "forward bulkhead" wording could mean axial. Follow the replicas. |
| Conical skirt | Bright **polished** aluminium cone, about 0.8 to 1.0 tall, from about 1.6 at the top to the 2.0 base | [S] polish / [E] size | RSW: "transfer cone was thoroughly polished, extra thermal blankets were added". |
| Truss ring below skirt | About 0.5 to 0.6 tall, around 20 tubes in a V-lattice between two rings | [E] | `sputnik2_replica.jpg` |
| Radiation instrument (Vernov, Geiger counters) | **Mounted on Block A**, not inside PS-2, with its own battery and telemetry frequency | [S] | en.wikipedia. Model it as a small box about 0.3 × 0.2 × 0.15 on the core's top bay [E]. |
| Shroud | New larger cone; **jettisoned after orbit insertion** | [S] | Drew Ex Machina |
| Separation from Block A | **Stayed attached to the core** | [S][!] | RSW and Wikipedia: designed to stay attached. Drew Ex Machina: was meant to separate but failed. For the film, show it attached. |

### Appearance
- Sphere and skirt are mirror-polished aluminium. The cabin is bright aluminium with rows of rivets and bolted flanges. Frame tubes are light grey. The instrument container is aluminium with round sensor windows. The shroud is light grey/white, like the R-7.
- In orbit there is no shroud. All of PS-2 stands in a conical cluster on the bare Block A top. Thermal blankets may hang loose [S: "some thermal insulation may have been torn off"].

### Reference images (local copies in `ref/sputnik2/`)
| File | Licence |
|---|---|
| `sputnik2_replica.jpg`: https://commons.wikimedia.org/wiki/File:Replica_of_Sputnik-2.jpg (cutaway shroud, all units, skirt and truss) | CC BY 4.0 (Stolbovsky) |
| `sputnik2_model.jpg`: https://commons.wikimedia.org/wiki/File:Sputnik-2_model.jpg (1:1 model, VDNKh Kosmos: frame, ejection spring rod, cabin with dog) | CC BY-SA 4.0 (Stanislav Kozlovskiy) |
| `sputnik2_polytechnical.jpg`: https://commons.wikimedia.org/wiki/File:Moscow_Polytechnical_Museum,_Sputnik_2_(4927173535).jpg | CC BY-SA 2.0 |

Sources: https://www.russianspaceweb.com/sputnik2.html · https://en.wikipedia.org/wiki/Sputnik_2 · https://www.drewexmachina.com/2017/11/03/sputnik-2-the-first-animal-in-orbit/

---

## 8. Luna 3 (E-2A "Automatic Interplanetary Station"), launched 4 Oct 1959

### Dimensions

| Item | Value | Flag | Source |
|---|---|---|---|
| Length (body) | **1.30** | [S] | en.wikipedia |
| Cylinder diameter | **0.95** | [S] | en.wikipedia ("most of the cylindric section was roughly 95 cm") |
| Max diameter at flange | **1.20** | [S] | en.wikipedia ("wide flange near the top") |
| Shape | Cylinder with **hemispherical ends** (0.475 radius). Cylinder portion is about 0.35 long [D] (1.30 − 2 × 0.475). | [S]/[D] | |
| Mass | **278.5** kg | [S] | |
| Internal pressure | about 0.22 atm | [S] | |
| Camera port | A **covered opening in the upper hemisphere** for the twin-lens camera (200 mm and 500 mm lenses). The lid opens for photography. In the 1959 official photo it is a large round port ring (about 0.35 to 0.40 [E]) near the top pole. | [S] / [E] size | |
| Solar cells | Mounted outside the cylinder. The 1959 photo shows a **polygonal belt of flat framed solar-cell panels** (about 12 facets [E]) around the upper body at the flange. | [S] existence / [E] layout | |
| Antennas | **4 rod antennas from the top, 2 from the bottom** | [S] | Lengths: top rods about 0.8 to 1.6, bottom about 0.8 [E] |
| Thermal control | **Shutters (louvres) along the cylinder**, opening above 25 °C | [S] | |
| Attitude control | Cold-gas jets plus Sun and Moon sensors (photocell on the upper end) | [S] | |
| Finish | Polished aluminium body; solar panels dark blue-grey cells in light frames | [E] | |

**Warning:** `luna3_memorial_museum_cc0.jpg` (Memorial Museum of Cosmonautics model) has deployed panel wings and two dark blade antennas that do not match the 1959 official photo. Use the 1959 photo (in `luna3_brewbooks.jpg`, top left) and the stamp as the primary look reference.

### Reference images (local copies in `ref/luna3/`)
| File | Licence |
|---|---|
| `luna3_brewbooks.jpg`: https://commons.wikimedia.org/wiki/File:Luna_3_-_Flickr_-_brewbooks.jpg (museum panel with the 1959 official spacecraft photo) | CC BY-SA 2.0 |
| `luna3_stamp_1959_cpa2367.jpg`: https://commons.wikimedia.org/wiki/File:1959_CPA_2367.jpg (USSR stamp) | Public domain |
| `luna3_memorial_museum_cc0.jpg`: https://commons.wikimedia.org/wiki/File:Luna-3_(Memorial_Museum_of_Astronautics).JPG (see the warning above) | CC0 |

Sources: https://en.wikipedia.org/wiki/Luna_3 · https://en.wikipedia.org/wiki/Luna_(rocket) (8K72 Luna, Block E with RD-0105, 49 kN). NSSDCA catalogue pages returned errors on 28/11, so they were not used.

---

## 9. Explorer 1 (31 Jan 1958) and Sputnik 3 (Object D, 15 May 1958): size comparison

### Explorer 1 (satellite + spent 4th-stage motor, as flown)

| Item | Value | Flag | Source |
|---|---|---|---|
| Overall length | **2.03** (80 in) | [S][!] | MSFC chart `explorer1_characteristics.jpg`, Wikipedia. NASM flight spare: 81 in (2.057). |
| Diameter | **0.152** (6 in) | [S] | |
| Mass in orbit | 13.97 kg (30.8 lb); instruments 8.3 kg | [S] | |
| Instrument section (nose cone + shell) | **about 0.91** (36 in) | [S] | Boehm (NASA): first-generation satellites "6-in. diameters … approximately 36 in. long". Blunt **nose cone** on top. |
| Fibreglass gap ring | Between the instrument shell and the motor case. It is the **dipole antenna gap** and a thermal insulator, about 0.04 to 0.05 wide, dark | [S] / [E] width | Boehm |
| 4th-stage motor case | Scaled-down Sergeant, about **1.12** long [D] including the nozzle; flared nozzle exit about 0.10 [E] | [D] | 2.03 − 0.91 |
| Antennas | 2 fibreglass **slot antennas** in the body (108.03 MHz) + **4 flexible whips** as a turnstile (108.00 MHz), held out by the 750 rpm spin | [S] | Whip length about 0.55 to 0.6 [E]. Roots at the instrument section near the gap ring [E]. |
| Paint | Instrument section: sandblasted stainless with **longitudinal white stripes** (alternating). Motor case: plain grey metal. | [S][!] | Wikipedia: "sandblasted stainless steel with white stripes". NASA History: "alternate strips of white and dark green". Test articles also had white/green and blue/copper. The MSFC chart shows alternating light/dark **longitudinal** stripes on the instrument section, plus dark rings at the cone joint and gap. |

### Sputnik 3 (Object D)

| Item | Value | Flag | Source |
|---|---|---|---|
| Length | **3.57** | [S][!] | Wikipedia. RSW: body 3.16 without fairing; 3.57 is the length "folded with fairing". Use **3.16 for the bare body**. |
| Base diameter | **1.73 to 1.74** | [S][!] | Wikipedia 1.73, RSW 1.74. RSW also quotes "2.8 m" from one source, which is rejected. |
| Shape | Truncated **cone**, nearly flat broad aft bulkhead, rounded small nose | [S] cone / [E] nose | |
| Mass | **1,327** kg (RSW 1,250) | [S][!] | |
| Shell | Aluminium alloy, polished, with riveted panels and a heavy bolted flange ring at the base | [S] / [E] | |
| Thermal control | **Belt of 16 louvre blinds** on 4 electric drives over a serpentine radiator | [S] | RSW |
| Solar panels | **9** experimental panels: 4 on top (nose region), 4 on the sides, 1 on the aft bulkhead. Each is a framed grid of small glass-covered cells. | [S] | RSW |
| Antennas | Photos show **2 U-shaped loop antennas** near the nose, **4 U-shaped loops** around the base flange, plus a **whip** and a short boom with a mesh-ball sensor at the nose | [E] | `sputnik3_kaluga_1.jpg`. RSW mentions 12 m and 15 m booms planned for antenna reflectors, which are not seen on replicas. |

### Side-by-side (for the comparison shot)

| | Explorer 1 | Sputnik 3 | Ratio |
|---|---|---|---|
| Length | 2.03 | 3.57 (3.16 body) | ≈1.6 to 1.8× |
| Max diameter | 0.152 | 1.73 | ≈11× |
| Mass | 13.97 kg | 1,327 kg | ≈95× |

### Reference images (local copies in `ref/explorer1/` and `ref/sputnik3/`)
| File | Licence |
|---|---|
| `explorer1/explorer1_characteristics.jpg`: https://commons.wikimedia.org/wiki/File:Explorer_I_Characteristics.jpg (MSFC chart: stripe layout, 80 in × 6 in) | Public domain (NASA) |
| `explorer1/explorer1_in_gantry.jpg`: https://commons.wikimedia.org/wiki/File:Explorer_1_in_Gantry.jpg | Public domain (NASA) |
| `explorer1/explorer1_mated_jupiter_c.jpg`: https://commons.wikimedia.org/wiki/File:Explorer_1_Mated_to_Jupiter-C.jpg | Public domain (NASA) |
| `sputnik3/sputnik3_kaluga_1.jpg`: https://commons.wikimedia.org/wiki/File:Sputnik-3_in_Kaluga_1.jpg (aft bulkhead, loop antennas, solar panels) | CC BY 4.0 (Stolbovsky) |
| `sputnik3/sputnik3_model.jpg`: https://commons.wikimedia.org/wiki/File:Sputnik-3_(model).jpg (side view) | CC BY-SA 3.0 (shakko) |

Sources: https://en.wikipedia.org/wiki/Explorer_1 · https://www.nasa.gov/history/sputnik/expinfo.html · https://www.nasa.gov/wp-content/uploads/2018/01/explorer_i_boehm_document.pdf · NASM A19620034000 (81 × 6 in, via search) · https://www.russianspaceweb.com/sputnik3.html · https://en.wikipedia.org/wiki/Sputnik_3

---

## 10. N1-L3 (11A52), 1969 flight configuration (3L, 21 Feb 1969; 5L, 3 Jul 1969)

Model: `n1.py` (added 2026-12-04 for CDKG-04). z = 0 at the bottom lip of the Block A skirt = outer NK-15 nozzle exits.

### Dimensions

| Item | Value | Flag | Source |
|---|---|---|---|
| Overall height with L3 + SAS | **105.3** | [S][!] | en/ru Wikipedia 105.3; RSW "105 m"; ru scheme drawing 105.00 |
| Max diameter (skirt lip) | **16.875** | [S] | RSW `n1_a` 16.875; Wikipedia 17.0; Astronautix 16.9. N1F cylindrical base would be 15.8 [S Astronautix] |
| Block A length (incl. its A/B truss) | **30.1** | [S] | RSW 30.090; ru.wiki 30.1 |
| Block A diameter, top / base | 10.3 / 16.9 | [S] | ru.wiki, ru scheme "10,3/16,9" |
| Block B length (incl. B/V truss) | **20.5** | [S] | RSW 20.461; ru.wiki 20.5 |
| Block B diameter, top / base | 7.3 / 10.3 | [S] | ru.wiki; RSW max 10.3 |
| Block V length | 11.1–11.5 | [S][!] | ru.wiki 11.1, RSW 11.51. Model: 11.1 (z 50.6–61.7) so the stack sums to 105.3 |
| Block V diameter, top / base | 5.5 / 7.6 | [S][!] | ru.wiki. The top cannot be narrower than the 5.9 shroud sitting on it; model 5.9 top, 7.5 base |
| L3 section (G, D, LOK, LK + shroud + SAS) | 43.2 long, fairing Ø 5.9 | [S][!] | ru.wiki "43,2 m", common fairing 5.9; ru scheme says Ø 6.10; ortho scan of the scheme gives 5.90 exactly at 58.95 px/m |
| A/B truss | z 24.0–30.1, 24 bays × 2 tiers | [E] | scaled from 1M1 pad photo and scheme (band ≈ 0.6 × local diameter tall) |
| B/V truss | z 46.2–50.6, 16 bays × 2 tiers | [E] | same |
| Domes seen through trusses | A LOX top dome rises ≈3.9 m; B top dome ≈2.5 m | [E] | scheme drawing; B LOX 8.4 m / fuel 6.66 m, V LOX 6.06 / fuel 4.88 m spheres [S RSW `n1_b`, `n1_v`] |
| Shroud profile | cylinder to z 81.1, cone to Ø 3.4 at 91.3, nose to 94.0; white from z 65 | [E] | ortho scan of ru scheme; paint break from 3L rollout + 1M1 photos |
| SAS tower | z 94.0–105.3, body Ø 1.04, waist Ø 0.75, 4 canted nozzles, red band | [E] | ru scheme |

### Block A base and engines

| Item | Value | Flag | Source |
|---|---|---|---|
| Engines | 30 NK-15 (11D51): outer ring 24, inner ring 6 | [S] | RSW `n1_a`, Wikipedia |
| Outer ring radius | **6.67** | [E] | measured on RSW base photo `n1_block_a_112` with the nozzle exit (1.49) as the scale; the same photo gives a 15.8 m bulkhead = N1F base, so the scale checks |
| Inner ring radius | **2.33** | [E] | same photo (ratio 0.35 of the outer ring) |
| Air-gap frame between the rings | r 4.85–5.95, 24 box ribs | [E] | same photo |
| NK-15 | height **2.70**, diameter **1.50**, 1,247 kg, 154 tf SL | [S][!] | Wikipedia, Astronautix. NK-33 (same power pack): 3.705 × 1.4905 [S RSW `nk33`]; model NK-15 exit 1.49 |
| NK-15V (Block B, 8) | exit 1.6–1.8, 3.6 tall | [E] | count [S RSW]; "extended nozzle" [S], size not found |
| Block V engines (4) | NK-21 per ru.wiki ("NK-31 (NK-21)"); RSW and en.wiki infobox say NK-19/11D53 | [S][!] | size [E] exit 1.0, 2.05 tall |
| F-1 (comparison) | 5.79 tall, 3.76 exit | [S] | brief/NASA; `build_engine('f1')` reuses `saturn_v.py` profiles widened to 3.76 |
| Roll control (3L/5L) | 12 small nozzles in 6 pairs on the aft section | [S] count / [E] place | RSW `n1_a` |
| Grid fins | 4, hinged at the skirt top, folded down on the pad (3L–6L); welded on 7L | [S] count / [E] size 3.0 × 4.2 × 0.5 | substack "N-1 Block A" (graphicsnickstevens), photos |
| Air-duct fairings on lower A | 16 at azimuth 11.25 + 22.5k, z 7.6–18.2, pointed tops | [E] | angles measured on the 1M1 photo (−54, −39, −14, 11, 38, 60°) match 22.5° spacing |

### Paint

- **3L (Feb 1969) and the 1M1 mockup:** khaki grey-green body, white L3 shroud (colour photos on RSW). `scheme='3l'`.
- **5L (Jul 1969):** light grey in the black-and-white pad close-ups; white shroud. `scheme='5l'` (default) = light grey, mid-grey trusses and joint rings. The "darker grey tank areas" in the brief were not seen in any photo found; colour photos of 5L in daylight are needed to settle this [!].
- **7L (1972):** near-white overall (Roskosmos film). `scheme='7l'`.

### Reference images (local copies in `ref/n1/`, not committed)
| File | Licence |
|---|---|
| `n1_1m1_pad_1967.jpg`: https://commons.wikimedia.org/wiki/File:N1_1M1_mockup_on_the_launch_pad_at_the_Baikonur_Cosmodrome_in_late_1967.jpg | see Commons page |
| `n1_stage_scheme_ru.jpg`: https://commons.wikimedia.org/wiki/File:Носитель_1.jpg (render with stage dimensions) | see Commons page |
| `n1_vs_saturn5.jpg`: https://commons.wikimedia.org/wiki/File:N1+Saturn5.jpg | see Commons page |
| `kh8_n1.jpg`: https://commons.wikimedia.org/wiki/File:KH-8_N1.jpg (19 Sep 1968) | Public domain (NRO) |
| `rsw_*.jpg`: thumbnails from russianspaceweb.com `n1_3l`, `n1_5l`, `n1_7l`, `n1_a`, `nk33` (base photo `n1_block_a_112`, NK-33 photo) | © RSW / Roskosmos, reference only |

Sources: https://www.russianspaceweb.com/n1.html · https://russianspaceweb.com/n1_a.html · https://russianspaceweb.com/n1_b.html · https://russianspaceweb.com/n1_v.html · https://www.russianspaceweb.com/nk33.html · https://en.wikipedia.org/wiki/N1_(rocket) · https://ru.wikipedia.org/wiki/Н-1 · https://en.wikipedia.org/wiki/NK-15 · http://www.astronautix.com/n/nk-15.html · http://www.astronautix.com/n/n1.html · https://graphicsnickstevens.substack.com/p/n-1-block-a

---

## Open items / what to verify visually before final render
1. Sputnik antenna root polar angle and rod taper: measure off `Sputnik asm.jpg` (the sphere diameter of 0.58 gives the scale).
2. V-2 tail base diameter, fin planform curve and antenna presence: trace from the Meillerwagen photo (side-on, so the 14.04 length gives the scale).
3. R-7 strap-on cone break stations, fairing height, and fin size: trace `Sputnik rocket.jpg` (29.17 overall height gives the scale) and cross-check with `R-7_rocket_outline.svg`.
4. Vanguard paint-band heights: trace from `Vanguard_tv-3_launchpad.jpg` (21.95 overall height gives the scale).
5. RD-107/108 nozzle exits: no primary number found. Size the nozzles from base-view photos of Soyuz boosters (same engine family).
6. Vostok PA cone break station, bottle count and louvre count: measure off `ref/vostok/vostok1_spacecraft_01.jpg` (the 2.43 PA ring gives the scale). The sources disagree on 12 N2 bottles vs 14 spheres.
7. Vostok hatch polar angles and the cable-duct path: compare `vostok_replica_cc0.jpg` with the Energia hardware photo. All three hatches have a 1.0 m clear opening [S].
8. 8K72K truss height and tube count, plus the fairing ogive/cylinder break: trace `ref/vostok_k/vostok_8k72k_vdnkh.jpg` (38.36 overall gives the scale). Only one source gives the Block E 2.84 × 2.56 figures.
9. Sputnik 2 cabin orientation (transverse in the replicas vs "forward bulkhead" window in RSW) and skirt/truss heights: trace `ref/sputnik2/sputnik2_replica.jpg` (4.0 × 2.0 gives the scale).
10. Luna 3 solar belt facet count and antenna lengths: use the 1959 official photo in `ref/luna3/luna3_brewbooks.jpg`, not the museum model.
11. N1: 5L paint in daylight colour photos, grid-fin size and azimuths, air-duct count (16 from one photo), NK-15V/NK-21 sizes, Block V top diameter (5.5 vs the 5.9 shroud).
