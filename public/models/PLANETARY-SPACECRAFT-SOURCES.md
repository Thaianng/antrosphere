# Planetary spacecraft expansion — sources and reconstruction limits

The collection now distinguishes Jupiter, Saturn, Uranus, Neptune and Pluto/Kuiper-belt exploration. Uranus and Neptune list **only Voyager 2** as a visiting spacecraft, following [NASA's Voyager mission overview](https://science.nasa.gov/mission/voyager/mission-overview/). Telescopic observation is not counted as a spacecraft visit. JUICE and Europa Clipper are described by their mission targets, not presented as already having reached those targets.

## Original NASA assets

Original files and SHA-256 hashes are recorded in [SPACECRAFT-ASSETS.json](SPACECRAFT-ASSETS.json). Newly added: Curiosity, Perseverance, Ingenuity, Opportunity, InSight, Viking lander, Mars Global Surveyor, Deep Space 1 and Huygens. Curiosity comes directly from the download linked on [NASA's model page](https://science.nasa.gov/resource/curiosity-rover-3d-model/). Others come from the official NASA 3D Resources repository.

Spirit/Opportunity share the NASA MER architecture model; Viking 1/2 share the Viking lander architecture model. Each shared representation is stated in the corresponding exhibit. Huygens shows the entry capsule, not an exposed post-landing instrument platform.

Perseverance was reduced from **199,521 to 143,608 triangles**, retaining its 44 embedded images. The fixed glTF Transform **4.3.0** pipeline is `weld`, `simplify --ratio 0.6 --error 0.001`, then `draco`. The simplification error parameter is a local mesh-radius tolerance, not a guarantee of millimetre engineering accuracy. Both upstream and derived hashes are recorded; `node scripts/fetch-spacecraft-assets.mjs perseverance --rebuild` repeats the pipeline and checks the final hash. No optimizer is loaded in the website or added to its runtime dependencies.

## Illustrations

`node scripts/planetary-spacecraft-illustrations.mjs` regenerates the self-contained illustrations below. They show major hardware, deployed appendages and distinguishing silhouettes; their textures, small instruments and exact geometry are not CAD reconstructions. The UI identifies every one as an **illustrative reconstruction, not an engineering model**.

| Craft | Hardware represented | Primary reference |
| --- | --- | --- |
| JUICE | Cross-shaped ten-panel arrays, high-gain antenna, RIME antenna, magnetometer boom | [ESA factsheet](https://www.esa.int/Science_Exploration/Space_Science/Juice/Juice_factsheet) |
| Europa Clipper | Two five-panel solar wings, high-gain antenna, radar and magnetic booms | [NASA mission](https://science.nasa.gov/mission/europa-clipper/) |
| Lucy | Two circular radial solar arrays and cameras | [NASA spacecraft](https://science.nasa.gov/mission/lucy/spacecraft/) |
| Psyche | Two cross-shaped arrays, communications dish, Hall thrusters | [NASA spacecraft](https://science.nasa.gov/mission/psyche/spacecraft/) |
| Mars Express | Twin arrays, dish, two long MARSIS booms and third monopole | [ESA mission](https://www.esa.int/Science_Exploration/Space_Science/Mars_Express) |
| Hayabusa / Hayabusa2 | Different antenna configurations, sampler horn, ion engines | [JAXA Hayabusa](https://global.jaxa.jp/projects/sas/muses_c/), [JAXA Hayabusa2](https://global.jaxa.jp/projects/sas/hayabusa2/) |
| DART | Roll-out solar arrays and DRACO camera, before impact | [NASA mission](https://science.nasa.gov/mission/dart/) |
| Galileo entry probe | Entry heat shield, aft shell and pressure-vessel silhouette | [NASA Galileo](https://science.nasa.gov/mission/galileo/) |
| Galileo orbiter, 1989–1995 cruise | High-gain antenna furled under its sunshade (it never opened), bus sunshade, ten-bay bus, RTG and thruster booms, 11.7 m magnetometer astromast with PWS dipole, despun scan platform, relay antenna and attached probe | JPL cruise drawing SDO/PAO-0040 fig. 80 ([Galileo EPD handbook](https://galileo.ftecs.com/Handbook/Chapter%201/pre-mech-system-overview.html)), [KSC-89PC-0698](https://commons.wikimedia.org/wiki/File:Galileo_spacecraft_in_the_KSC_SAEF-2_facility_(KSC-89PC-0698).jpg), [PDS spacecraft description](https://pds-ppi.igpp.ucla.edu/volume/GOMW_5005/EXTRAS/CATALOG_FILES/GO_SPACECRAFT_DESC_INST.TXT) |
| Philae | Three landing legs, solar-cell roof, cameras and drill | [ESA Rosetta](https://www.esa.int/Science_Exploration/Space_Science/Rosetta) |
| Surveyor 3 | Triangular frame, three legs, array, dish, camera and scoop | [NASA mission](https://science.nasa.gov/mission/surveyor-3/) |
| Vikram / Pragyan | Four-legged descent module and separate six-wheeled rover | [ISRO Chandrayaan-3](https://www.isro.gov.in/ISRO_EN/Chandrayaan3_New.html) |
| Chang'e 4 / Yutu-2 | Four-legged lander and solar-powered six-wheeled rover | [NASA lunar mission history](https://science.nasa.gov/moon/missions/) |
| Tianwen-1 / Zhurong | Orbiter, high-gain dish, separate six-wheeled rover with butterfly solar wings | [CNSA mission/instruments](https://www.cnsa.gov.cn/english/n6465652/n6465653/c6811942/content.html) |
| Hope | Twin-array Mars orbiter and communications dish | [UAE Space Agency](https://space.gov.ae/en/projects-and-initiatives/space-exploration/emirates-mars-mission) |
| Mangalyaan | Asymmetric single solar wing, bus, dish and instruments | [ISRO spacecraft](https://www.isro.gov.in/MarsOrbiterMissionSpacecraft.html) |
| Phoenix | Round solar arrays, robotic arm and meteorology mast | [NASA mission](https://science.nasa.gov/mission/phoenix/) |
| Venera 13 | Surface module, landing ring, pressure vessel, braking disc, mast and camera | [NASA Venus history](https://science.nasa.gov/venus/exploration/) |
| MMX | Phobos configuration: gold return module, two three-panel wings, side dish, capsule; exploration module with four A-frame legs, C-SMP arm, rover | [JAXA MMX mission](https://www.mmx.jaxa.jp/en/mission/) |
| Hera | Twin arrays, high-gain antenna and optical navigation cameras | [ESA mission](https://www.esa.int/Space_Safety/Hera) |
| Giotto | Cylindrical spinning bus, body-mounted cells and dust shield | [ESA mission](https://www.esa.int/Science_Exploration/Space_Science/Giotto_overview) |
| Luna 9 | Deployed surface capsule, stabilising petals and radio antennas | [NASA lunar history](https://science.nasa.gov/moon/missions/) |
| Genesis | Twin solar wings, open sample-return capsule backshell, stacked hexagonal collector arrays and concentrator | [NASA mission](https://science.nasa.gov/mission/genesis/) |
| Mariner 2 | Hexagonal bus, pyramidal truss, radiometer dish, two solar panels | [NASA mission](https://science.nasa.gov/mission/mariner-2/) |
| Pioneer Venus Orbiter | Cell-covered spinning drum, despun dish mast, magnetometer boom | [NASA mission](https://science.nasa.gov/mission/pioneer-venus-1/) |
| Vega | Venera-derived bus, descent sphere, twin wings, Whipple dust shield | [NASA Venus exploration](https://science.nasa.gov/venus/exploration/) |
| Mariner 4 / 9 | Octagonal bus, four cross panels (Mariner 4 with solar pressure vanes), dish, scan platform | [Mariner 4](https://science.nasa.gov/mission/mariner-4/), [Mariner 9](https://science.nasa.gov/mission/mariner-9/) |
| Mars Pathfinder | Opened tetrahedral petals, airbags, imager mast, Sojourner on a petal | [NASA mission](https://science.nasa.gov/mission/mars-pathfinder/) |
| Tianwen-3 lander and ascender (concept) | Planned mission; CNSA has published the architecture only. Drill, aerial drone and ascender come from it; size, four legs, arrays and colours are assumptions. Must be labelled as a concept | [CNSA, Tianwen-3 cooperation selection, 24 Apr 2026](https://www.cnsa.gov.cn/n6758823/n6758844/n10740300/n10740328/c10742471/content.html) |
| Tianwen-3 orbiter and re-entry module (concept) | Planned mission; the rendezvous orbiter and re-entry module come from the published architecture; hardware details are assumptions. Must be labelled as a concept | [CNSA, Tianwen-3 cooperation selection, 24 Apr 2026](https://www.cnsa.gov.cn/n6758823/n6758844/n10740300/n10740328/c10742471/content.html) |
| Mars Exploration Rover (Spirit, Opportunity) | Rocker-bogie suspension, winged solar deck, Pancam mast, four-tool arm, flat high-gain antenna. Replaces the shared NASA low-poly model in the gallery | [NASA MER mission](https://science.nasa.gov/mission/mer-opportunity/) |
| Perseverance entry, descent and landing stack (`edl-*`) | Heat shield, backshell, disc-gap-band parachute and descent stage as separate models for film; used in Antrosphere video projects | [NASA Mars 2020](https://science.nasa.gov/mission/mars-2020-perseverance/) |
| ExoMars TGO | Gold bus, 17.5 m wings, high-gain dish, nadir instrument deck | [ESA ExoMars](https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Exploration/ExoMars) |
| Luna 2 / Luna 3 | Pressurised sphere with whip antennas; domed cylinder with cell band and camera port | [NASA lunar missions](https://science.nasa.gov/moon/missions/) |
| Lunokhod 1 | Tub on eight wire wheels, hinged solar lid, conical and helical antennas | [NASA lunar missions](https://science.nasa.gov/moon/missions/) |
| Lunar Prospector | Cell-covered drum, three instrument booms, helical antenna | [NASA mission](https://science.nasa.gov/mission/lunar-prospector/) |
| GRAIL | Compact bus, canted fixed arrays, Ka-band ranging horn | [NASA mission](https://science.nasa.gov/mission/grail/) |
| Kaguya | Tall bus, single paddle, gimballed dish, radar sounder and magnetometer masts | [JAXA mission](https://global.jaxa.jp/projects/sat/selene/) |
| Chandrayaan-1 | Cuboid bus, single wing, gimballed dish, Moon Impact Probe | [ISRO mission](https://www.isro.gov.in/Chandrayaan_1.html) |
| Chang’e 5 / 6 | Four-legged lander, stacked ascender, drill and sampling arm | [NASA lunar missions](https://science.nasa.gov/moon/missions/) |
| SLIM | Compact lander, five crushable legs, thin-film side cells | [JAXA mission](https://global.jaxa.jp/projects/sas/slim/) |
| Starship HLS (Artemis III) | 9 m stainless body ≈ 50 m tall, white upper hull, body-mounted solar band, landing-thruster ring, windows, nose docking port, six legs, Raptor bells; illustrative silhouette, not a CAD model | [NASA Artemis III plan, 23/10/2026](https://www.nasa.gov/missions/artemis/nasas-artemis-iii-mission-to-test-future-moon-lander-operations/) |
| Orion (Artemis I) | Crew module, heat shield, European Service Module, four X-wing arrays | [NASA Artemis I](https://www.nasa.gov/mission/artemis-i/) |
| Saturn V (Apollo 11, AS-506) | True metres, 110.6 m: five F-1s with fairings and fins, S-IC tanks, intertank and forward skirt; S-IC/S-II interstage with ullage-motor fairings; S-II with five J-2s and conical S-II/S-IVB interstage; S-IVB with its J-2 and two APS modules; Instrument Unit; SLA; service module with radiators and RCS quads; command module under its boost cover; escape tower. Each stage is a separate named group so a film can drop stages in order. Roll pattern, "USA", "UNITED STATES" and flags follow NASA photos 624109main_1969-05-20-2 (rollout) and S69-39959 (liftoff); lettering is block geometry, not the real typeface. NASA 3D Resources also has a "Saturn V" model, but its blue band and single-piece mesh do not match AS-506. Illustrative, not a CAD model | [NASA Apollo 11](https://www.nasa.gov/mission/apollo-11/), [NASA SP-4029 Apollo by the Numbers](https://history.nasa.gov/SP-4029.pdf) |

No historical exhibit receives a fabricated current orbit. Positions in the main atlas still use the existing ephemeris data; seven previously unmodelled interplanetary craft receive their appropriate new illustrations. The inspection scene remains schematic and uses the shared renderer/decoder pool.

## TT-09: `cassini-orbiter.glb` - post-Huygens Cassini

Original procedural reconstruction, exported by `node scripts/planetary-spacecraft-illustrations.mjs cassini-orbiter` through `buildCassiniOrbiter` in `scripts/crafts/cassini.mjs` (the Huygens builders are in `scripts/crafts/titan-probe.mjs`; both are shared with the teardown page `teardown/cassini-shared`) and `exportCraft` in `scripts/spacecraft-geometry.mjs`. Configuration: 2005-2017, after probe release; Huygens absent, support equipment retained, MAG and all three RPWS elements deployed, engine canopy retracted. Launched 15 October 1997; Saturn orbit July 2004-September 2017. The separate legacy `cassini.glb` is retained byte for byte; registering this exhibit does not replace its app references.

Metres, identity root transform. Origin at the geometric centre of the main equipment stack, +y toward HGA, +z toward the remote sensing pallet. Optical boresights point +x; MAG extends -x. Mission-plan axes map as `X -> +z`, `Y -> -x`, `Z -> -y`; this asset's origin differs from the mission's bus-interface origin. Do not use its representative deployment pose as a SPICE attitude solution.

| Feature | Model dimensions / construction |
| --- | --- |
| Main assembly | 4.000 x 6.800 x 4.000 m (x/y/z), including HGA and lower hardware; equipment stack centred on y=0 |
| HGA | 4.000 m diameter, shallow white paraboloid, rear ribs, multiband feed, tripod Cassegrain subreflector and LGA1; HGA also serves RADAR/RSS |
| Bus / propulsion | 12 framed electronics bays with thermal louvers; upper/lower equipment modules; 4.000 m cylindrical propulsion module, two internal stacked tanks, each a 1.2 m cylinder with hemispherical ends, 1.64 m long (1.40 m³; 84,670 in³ = 1.39 m³ per tank, Henry 2002 Table 12; corrected 28/11/2026 from 2.7 m³ spheres), gold/amber and black MLI patches, bindings, ties, harnesses and clamps |
| Engines / power | Two distinct gimballed 445 N engine assemblies with 0.470 m bell exits, feed lines and retracted canopy; three eight-fin GPHS RTGs, 1.140 m long and 0.422 m overall fin diameter; four RCS clusters / 16 nozzles, exhausting only aft (model −y) and sideways along model ±x, i.e. thrust along mission ±Y and −Z (Henry 2002, PDS; corrected 28/11/2026, the earlier clusters also fired up and radially) |
| Instruments | Fixed ISS NAC/WAC, dual VIMS apertures, CIRS telescope, UVIS slits, CAPS, MIMI LEMMS/INCA/CHEMS, INMS inlet, CDA drum/turntable with recessed target and charge-grid representation; star trackers, sun sensors, reaction wheels, LGA2 and RPWS short sensors |
| Deployed booms | MAG canister on the electronics bus at y = 2.25 m (moved 28/11/2026 from the propulsion module, per Henry 2002); 11.000 m triangular MAG lattice with sensors at 5.5 m and 11 m; three 10.000 m RPWS element centre lines, 28.6 mm diameter |
| Full deployed bounds | Approximately 14.040 x 11.153 x 17.542 m; long booms are excluded from the 6.8 m stack measurement |

Stable label groups, identical in raw glTF and `GLTFLoader`: **`Cassini_CDA`** and **`Cassini_INMS`**. Each carries instrument identity and `labelAnchorLocal` metadata. `CDA_sensor_drum` is a child of CDA for its representative articulated pose. Blanket material names contain `foil insulation`, black coatings contain `black coating`, and optics use `baffles`, matching `src/spacecraft-surfaces.ts`; the white painted dish bypasses crinkle maps.

References consulted:

- [NASA/JPL Cassini orbiter and instrument inventory](https://science.nasa.gov/mission/cassini/spacecraft/cassini-orbiter/).
- [JPL Cassini Launch Press Kit, "The Spacecraft" and instrument sections, printed pp. 46-61](https://www.jpl.nasa.gov/news/press_kits/cassini.pdf): stack, insulation, bus, engine cover, thruster counts and instrument families. Its MAG figures vary; the dedicated instrument source below supplies the adopted 11 m length.
- [JPL, Cassini Mission Plan, PD 699-100 / JPL D-5564, Rev N, 10 May 2002, sections 3.8 and 4.2](https://www.scribd.com/document/61337461/Cassine-MissionPlan-RevN): publicly readable mirror of NASA FOIA 10-JPL-F-00451, identified as a mirror rather than a NASA-hosted download. Used for stack, fixed boresights and coordinate mapping. [JPL DESCANSO Article 3](https://descanso.jpl.nasa.gov/DPSummary/Descanso3--Cassini1.pdf), section 3.1 and reference 13, independently documents the HGA system and identifies Mission Plan Rev L.
- [JPL Steadman/Ray 2011 Cassini spacecraft and instrument overview, slide 43](https://science.nasa.gov/wp-content/uploads/2023/09/20110927_CHARM_SteadmanRay.pdf): annotated spacecraft/instrument reference.
- [NASA 3D Resources / VTAD Cassini reference](https://science.nasa.gov/resource/cassini-3d-model/) and [JPL Solar System Simulator post-release orbiter reference](https://space.jpl.nasa.gov/models/): reference silhouettes and hardware arrangement; no upstream mesh or textures are copied into the new export.
- [NASA/JPL Cassini thermal-cloak fabrication/photos](https://www.jpl.nasa.gov/news/solar-systems-best-outfitted-spacecraft-dons-its-thermal-cloak/) and [NASA/JPL GPHS RTG reference image](https://science.nasa.gov/resource/radioisotope-thermoelectric-generator-rtg/): insulation appearance and generator hardware.
- [NASA MAG technical description](https://science.nasa.gov/mission/cassini/spacecraft/cassini-orbiter/magnetometer/mag-technical-write-up/), [University of Iowa RPWS instrument team's antenna description, Wang thesis, pp. 8-9](https://space.physics.uiowa.edu/~dag/theses_docs/Wang_PhDThesis_all.pdf), and [NASA GPHS-RTG technical dimensions](https://ntrs.nasa.gov/api/citations/20160001769/downloads/20160001769.pdf): boom/sensor stations, antenna dimensions and 1.14 x 0.422 m RTG envelope.
- [NASA CDA](https://science.nasa.gov/mission/cassini/spacecraft/cassini-orbiter/cosmic-dust-analyzer/) and [NASA INMS](https://science.nasa.gov/mission/cassini/spacecraft/cassini-orbiter/ion-and-neutral-mass-spectrometer/): instrument identities and roles.

Illustration boundaries: overall scale, HGA/boom/antenna lengths and RTG envelope are constrained; exact dish focal profile, instrument housing dimensions and pallet packing, tank shape, engines' bell profile, deployment angles, canopy folds, fin cross-sections, blanket seams, bolts and harness routes are approximations. Internal tanks are opaque and concealed, not an exploded cutaway. No solar arrays. This is an exterior film model, not engineering CAD. Structural, dimension, normal, material and label checks run from `scripts/cassini-spacecraft.check.mjs` via `scripts/spacecraft-catalogue.check.mjs`.

## TT-09: Titan descent and rotorcraft illustrations

All four models below are original procedural geometry in `scripts/planetary-spacecraft-illustrations.mjs`, exported with the existing `exportCraft` pipeline. Units are metres; no agency CAD mesh, image texture or engineering certification is implied. Huygens' original NASA entry-capsule GLB and its recorded hash are retained.

### `huygens-descent.glb`

Huygens on 14 January 2005, after the front shield and back cover were discarded and the main chute was exchanged for the 3.03 m stabiliser. The 1.3 m descent module has the foredome, dark after-cone, 73 mm experiment platform and 25 mm top platform, 36 lower-rim spin vanes, two S-band antenna radomes, descent-control canister, bridle hardpoints, DISR optical head/windows/lamp, two deployed HASI booms, GCMS inlet, bottom SSP top-hat and penetrometer, radar-altimeter antennae and SEPS interface. A real open disc-gap-band canopy, vent, reinforcing tapes, suspension lines, swivel/riser and three-leg bridle are included. The back cover is absent; the retained dark after-cone is a different component.

Sources: [ESA Huygens spacecraft description](https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens/Huygens_spacecraft), [Jones, The Huygens Probe System Design, ESA SP-1177 (1997), especially sections 4.3–4.6](https://archives.esac.esa.int/psa/ftp/CASSINI-HUYGENS/HUYGENS_HK/HP-SSA-HK-2-3-V1.0/DOCUMENT/PUBLICATIONS/JONES1997.PDF), [ESA spin-vane investigation](https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens/Huygens_landing_spin_mystery_solved), [DISR instrument paper, SP-1177](https://archives.esac.esa.int/psa/ftp/CASSINI-HUYGENS/DISR/HP-SSA-DISR-2-3-EDR-RDR-V1.3/DOCUMENT/DISR_SUPPORTING_DOCUMENTS/ESA_SP_1177/DISR_INSTRUMENT/DISR_INSTRUMENT_1997.PDF), [NASA/JPL Cassini mission](https://science.nasa.gov/mission/cassini/).

Illustrative: inflated canopy shape, 24-gore/tape layout, detailed optical-port arrangement, small fittings, boom pose and surface colours. The light foredome conveys the requested insulation appearance; SP-1177 describes Basotect foam on the **internal** shell walls, so this is not a claim that bare foam formed the flight exterior. HASI is drawn fully deployed as requested; ESA reports uncertainty about its actual deployment. Canopy crown is ~12.36 m above module centre. Nominal fabric diameter is 3.03 m; edge binding adds 12 mm to total span.

### `huygens-main-chute.glb`

Separate 8.3 m disc-gap-band main chute with vent, band gap, tapes, 24 suspension lines, confluence, riser, swivel and three bridle legs. Its origin and lower bridle attachments exactly match `huygens-descent.glb`. To show the main-chute phase, hide the descent model's `Huygens stabiliser parachute - hide for main-chute variant` group and overlay this GLB at the same transform. GLTFLoader sanitises spaces to underscores; match the `Huygens_stabiliser_parachute` prefix. The retained module stays visible. Canopy crown is ~28.09 m above module centre; riser routing and inflated profile are illustrative.

Sources: [Jones, SP-1177, descent control sequence](https://archives.esac.esa.int/psa/ftp/CASSINI-HUYGENS/HUYGENS_HK/HP-SSA-HK-2-3-V1.0/DOCUMENT/PUBLICATIONS/JONES1997.PDF), [NASA Huygens entry/descent trajectory simulation, main and stabiliser diameters](https://ntrs.nasa.gov/api/citations/20070014661/downloads/20070014661.pdf?attachment=true), [ESA Huygens spacecraft](https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens/Huygens_spacecraft).

### `huygens-heatshield.glb`

Separate 2.7 m front heat shield: spherical nose tangent to a 60° half-angle cone, individual AQ60 tile faces with recessed joints, rear structural ring, stiffening ribs and released attachment fittings. It uses the same descent-module-centred origin, positioned beneath the module before release; animate it along −y to show separation. It is not attached to either parachute model. The sphere nose radius (0.36 m), shell thickness (48 mm), tile layout, ribs and fitting locations are illustrative.

Sources: [Jones, SP-1177, outer structure and thermal system](https://archives.esac.esa.int/psa/ftp/CASSINI-HUYGENS/HUYGENS_HK/HP-SSA-HK-2-3-V1.0/DOCUMENT/PUBLICATIONS/JONES1997.PDF), [ESA spacecraft diameter and shell architecture](https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens/Huygens_spacecraft), [NASA Huygens descent sequence](https://ntrs.nasa.gov/api/citations/20070014661/downloads/20070014661.pdf?attachment=true).

### `dragonfly.glb`

Planned NASA/APL Titan rotorcraft, NET July 2028. Four braced arms carry eight coaxial rotors, each with two thin tapered, twisted airfoil blades (16 blades total), individual motors/bearings/grips and 1.35 m nominal diameter. The shell is a smoothly welded, tapered composite loft, with light grey exterior, dark service panels, fasteners and access deck. Hardware includes two sled skids with shock struts and wear strips, two DrACO drill carriages/bits and sample hoses, rear tilted eight-fin MMRTG with cradle/conduit, ~0.52 m high-gain dish with mast/gimbal/feed struts, medium-gain antenna, DragonCam mast/stereo optics, forward navigation cameras, DraGNS belly head and DraGMet stalk.

Sources: [NASA mission, launch status](https://science.nasa.gov/mission/dragonfly/), [NASA spacecraft and instrument specifications](https://science.nasa.gov/mission/dragonfly/spacecraft-and-instruments/), [APL Dragonfly mission](https://dragonfly.jhuapl.edu/), [APL gallery](https://dragonfly.jhuapl.edu/Gallery/), [NASA/APL 2024–2025 surface concept render](https://assets.science.nasa.gov/dynamicimage/assets/science/psd/planetary-science-division/2025/Dragonfly_2024_Factsheet-LandStill_1.jpg), [Lorenz et al., APL Technical Digest 34(3), 2018](https://www.jhuapl.edu/Content/techdigest/pdf/V34-N03/34-03-Lorenz.pdf), [Schmitz et al., NASA Dragonfly Mission—Coaxial Rotor Test & CFD Prediction, 2025](https://ntrs.nasa.gov/api/citations/20250004152/downloads/f81_final-paper-281_Schmitz-22April2025-2.pdf).

Deliberate variant: the requested **two-blade** rotors follow the Phase B* test architecture. The 2025 paper states that Phase C evolved to **three blades and canted rotors**. Thus this is not an exact latest flight-design reproduction. Nominal rotor spacing is 0.3375 m vertically; cant is omitted. NASA specifies 3.85 × 3.85 × 1.75 m for the vehicle, not a 3.85 m bare fuselage. To interpret the requested proportions, this illustration has a 3.34 m shell, ~3.85 m central assembly including the MMRTG, and a 4.40 × 3.91 m swept-rotor envelope. Static blades give a 4.375 × 3.013 m plan envelope; total height including deployed antenna/feed and skids is 2.037 m. These dimensions and instrument poses, fin details, panel layout and shell profile are illustrative; the insulating foam is internal and is not drawn as exterior foil.

### `sputnik-1.glb`, `r7-8k71ps.glb`, `v2.glb`, `vanguard-tv3.glb` (Space Race, added 26/11/2026)

Procedural Blender builds from `lib3d/craft/` (`sputnik1.py`, `r7.py`, `v2.py`, `vanguard.py`), each look-dev'd beside a reference photo or period drawing, exported with `lib3d/export_glb.py` (paint and weathering baked into one 4096 px atlas; metres, +Y up). Dimensions, estimated parts and image licences: `lib3d/craft/REFERENCES.md`.

`v2.glb` re-exported 28/11/2026 after the V-2 teardown research (`teardown/v2-shared/FACTS.md`): ogive 5.2 m, tail base Ø1.118 m, nozzle exit recessed to 0.36 m, jet vanes 0.35×0.20 m, air rudders 0.42×0.28 m. The interior (tanks, turbopump, chamber, warhead, guidance) is the browser builder `scripts/crafts/v2.mjs`.

Sources: [NASA History, Sputnik](https://www.nasa.gov/history/sputnik/), [NASA History, Sputnik appendix (V-2 and early rockets)](https://www.nasa.gov/wp-content/uploads/static/history/sputnik/appendix.html), [NASA History, Vanguard TV-3](https://www.nasa.gov/history/60-years-ago-vanguard-fails-to-reach-orbit/).
