# Planetary spacecraft expansion — sources and reconstruction limits

The collection now distinguishes Jupiter, Saturn, Uranus, Neptune and Pluto/Kuiper-belt exploration. Uranus and Neptune list **only Voyager 2** as a visiting spacecraft, following [NASA's Voyager mission overview](https://science.nasa.gov/mission/voyager/mission-overview/). Telescopic observation is not counted as a spacecraft visit. JUICE and Europa Clipper are described by their mission targets, not presented as already having reached those targets.

## Original NASA assets

Original files and SHA-256 hashes are recorded in [SPACECRAFT-ASSETS.json](SPACECRAFT-ASSETS.json). Newly added: Curiosity, Perseverance, Ingenuity, Opportunity, InSight, Viking lander, Mars Global Surveyor, Deep Space 1 and Huygens. Curiosity comes directly from the download linked on [NASA's model page](https://science.nasa.gov/resource/curiosity-rover-3d-model/). Others come from the official NASA 3D Resources repository.

Spirit/Opportunity share the NASA MER architecture model; Viking 1/2 share the Viking lander architecture model. Each shared representation is stated in the corresponding exhibit. Huygens shows the entry capsule, not an exposed post-landing instrument platform.

Perseverance was reduced from **199,521 to 143,608 triangles**, retaining its 44 embedded images. The fixed glTF Transform **4.3.0** pipeline is `weld`, `simplify --ratio 0.6 --error 0.001`, then `draco`. The simplification error parameter is a local mesh-radius tolerance, not a guarantee of millimetre engineering accuracy. Both upstream and derived hashes are recorded; `node scripts/fetch-spacecraft-assets.mjs perseverance --rebuild` repeats the pipeline and checks the final hash. No optimizer is loaded in the website or added to its runtime dependencies.

## Illustrations

`node scripts/planetary-spacecraft-illustrations.mjs` regenerates 24 self-contained illustrations. They show major hardware, deployed appendages and distinguishing silhouettes; their textures, small instruments and exact geometry are not CAD reconstructions. The UI identifies every one as an **illustrative reconstruction, not an engineering model**.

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
| Philae | Three landing legs, solar-cell roof, cameras and drill | [ESA Rosetta](https://www.esa.int/Science_Exploration/Space_Science/Rosetta) |
| Surveyor 3 | Triangular frame, three legs, array, dish, camera and scoop | [NASA mission](https://science.nasa.gov/mission/surveyor-3/) |
| Vikram / Pragyan | Four-legged descent module and separate six-wheeled rover | [ISRO Chandrayaan-3](https://www.isro.gov.in/ISRO_EN/Chandrayaan3_New.html) |
| Chang'e 4 / Yutu-2 | Four-legged lander and solar-powered six-wheeled rover | [NASA lunar mission history](https://science.nasa.gov/moon/missions/) |
| Tianwen-1 / Zhurong | Orbiter, high-gain dish, separate six-wheeled rover with butterfly solar wings | [CNSA mission/instruments](https://www.cnsa.gov.cn/english/n6465652/n6465653/c6811942/content.html) |
| Hope | Twin-array Mars orbiter and communications dish | [UAE Space Agency](https://space.gov.ae/en/projects-and-initiatives/space-exploration/emirates-mars-mission) |
| Mangalyaan | Asymmetric single solar wing, bus, dish and instruments | [ISRO spacecraft](https://www.isro.gov.in/MarsOrbiterMissionSpacecraft.html) |
| Phoenix | Round solar arrays, robotic arm and meteorology mast | [NASA mission](https://science.nasa.gov/mission/phoenix/) |
| Venera 13 | Surface module, landing ring, pressure vessel, braking disc, mast and camera | [NASA Venus history](https://science.nasa.gov/venus/exploration/) |
| Hera | Twin arrays, high-gain antenna and optical navigation cameras | [ESA mission](https://www.esa.int/Space_Safety/Hera) |
| Giotto | Cylindrical spinning bus, body-mounted cells and dust shield | [ESA mission](https://www.esa.int/Science_Exploration/Space_Science/Giotto_overview) |
| Luna 9 | Deployed surface capsule, stabilising petals and radio antennas | [NASA lunar history](https://science.nasa.gov/moon/missions/) |

No historical exhibit receives a fabricated current orbit. Positions in the main atlas still use the existing ephemeris data; seven previously unmodelled interplanetary craft receive their appropriate new illustrations. The inspection scene remains schematic and uses the shared renderer/decoder pool.
