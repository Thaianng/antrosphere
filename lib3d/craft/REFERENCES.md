# Craft reference sheets: Sputnik 1, V-2, R-7 8K71PS, Vanguard TV-3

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

## Open items / what to verify visually before final render
1. Sputnik antenna root polar angle and rod taper: measure off `Sputnik asm.jpg` (the sphere diameter of 0.58 gives the scale).
2. V-2 tail base diameter, fin planform curve and antenna presence: trace from the Meillerwagen photo (side-on, so the 14.04 length gives the scale).
3. R-7 strap-on cone break stations, fairing height, and fin size: trace `Sputnik rocket.jpg` (29.17 overall height gives the scale) and cross-check with `R-7_rocket_outline.svg`.
4. Vanguard paint-band heights: trace from `Vanguard_tv-3_launchpad.jpg` (21.95 overall height gives the scale).
5. RD-107/108 nozzle exits: no primary number found. Size the nozzles from base-view photos of Soyuz boosters (same engine family).
