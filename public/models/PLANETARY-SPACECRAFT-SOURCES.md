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
