# Space telescopes, ground observatories and instrument models

This expansion adds 16 space-observatory entries and 27 ground/instrument entries. The full collection has 124 entries and 120 distinct model files. It retains NASA's original Hubble, Webb, Chandra, Fermi, TESS, Spitzer and other existing models.

## Identity and dates

- **SPHEREx** is NASA's infrared all-sky spectroscopic spacecraft. NASA reports a 20 cm primary mirror and 102 spectral channels. Launch was 12 March 2025 UTC, corresponding to 11 March in California. Sources: [NASA mission](https://science.nasa.gov/mission/spherex/), [JPL mission overview](https://www.jpl.nasa.gov/press-kits/spherex/mission-overview/).
- **SPHERE** is the high-contrast imaging/polarimetry/spectroscopy instrument on VLT Unit Telescope 3. It is not a separate space telescope. Its model is explicitly a **conceptual optical bench**, representing adaptive optics, coronagraphy, IRDIS, IFS and ZIMPOL, not the exact engineering layout. [ESO instrument description](https://www.eso.org/public/teles-instr/paranal-observatory/vlt/vlt-instr/sphere/).
- **Nancy Grace Roman** is not labelled as a future launch: [NASA's launch record](https://science.nasa.gov/mission/roman-space-telescope/roman-launch/) reports launch on **30 August 2026**. This was checked on 29 October 2026.
- **ELT** is still labelled under construction, with test observations planned for 2029, following [ESO's timeline](https://elt.eso.org/about/timeline/). Its model is a planned-architecture cutaway, not a claim that the observatory is operating.
- **Arecibo** is a historical reconstruction before the December 2020 platform collapse, not a present operational installation.

## Original NASA models

Roman (B) and WMAP are unchanged NASA 3D Resources models. Their upstream URL, SHA-256, embedded image count and triangle count are in [SPACECRAFT-ASSETS.json](SPACECRAFT-ASSETS.json). `node scripts/fetch-spacecraft-assets.mjs roman wmap` verifies/restores them.

The viewer reduces colour contrast and specular glare on Roman's dense legacy solar-cell materials to limit subpixel shimmer. Its geometry and the archived GLB remain unchanged. Ground exhibits include the pedestal in camera framing, so wide antenna arrays fit beside the information panel.

## Space hardware illustrations

`node scripts/space-observatory-illustrations.mjs` rebuilds 14 code-native illustrations. Major shapes and instruments follow the agency references linked in `src/space-observatories.ts`; surface materials and small hardware are illustrative, not photogrammetry or CAD. Every such model carries an illustration label in the UI.

| Observatory | Distinguishing represented hardware |
| --- | --- |
| SPHEREx | Three nested conical photon shields, V-groove radiators, central telescope and spacecraft bus |
| XMM-Newton | Long optical tube, three X-ray mirror modules and deployed arrays |
| NuSTAR | Long open deployable mast, twin hard-X-ray optics and detector/service end |
| IXPE | Deployable mast and three X-ray telescopes |
| AstroSat | UVIT twin telescope and representative LAXPC, soft-X-ray and CZT hardware |
| Insight-HXMT | High-energy collimator array and complementary detector housings |
| Gaia | Large deployed circular sunshield and dual viewing apertures |
| Euclid | Telescope aperture, payload/service modules and solar/sunshield backplane |
| Planck | Microwave optics, service module and thermal radiators |
| Herschel | Large reflector, cryostat and tall sunshield |
| WISE / NEOWISE | Cryogenic infrared telescope, bus and solar panel |
| IRAS | Cryogenic telescope and twin arrays; [NASA/IPAC mission archive](https://irsa.ipac.caltech.edu/Missions/iras.html) |
| XRISM | Paired Resolve/Xtend optical paths and deployed arrays |
| Einstein Probe | Twelve lobster-eye WXT modules and two follow-up telescopes; [ESA factsheet](https://www.esa.int/Science_Exploration/Space_Science/Einstein_Probe_factsheet) |

Seven previously missing models are also attached to the original atlas entries: XMM-Newton, NuSTAR, IXPE, AstroSat, Insight-HXMT, Gaia and Euclid. New historical/space entries do **not** receive fabricated orbital positions or NORAD identifiers.

## Ground architecture and detector cutaways

`node scripts/ground-observatory-illustrations.mjs` rebuilds all 26 mapped sites plus the SPHERE instrument bench. Each exhibit links to the relevant operator/institution through `src/ground-observatories.ts`.

- Keck/Mauna Kea, VLT, ELT, Rubin, GTC, Palomar, Mount Wilson, Roque de los Muchachos, La Silla and Las Campanas: representative cutaway optical installations. Multi-telescope sites show selected buildings, not a complete or surveyed campus. Mirror facts are real; enclosure dimensions, orientation and site spacing are schematic.
- ALMA, VLA and MeerKAT: representative antenna subsets, not every dish or a live array configuration. Green Bank, Parkes, Jodrell Bank, Effelsberg and South Pole Telescope: representative steerable radio structures. FAST/Arecibo: fixed-bowl reflectors with suspended receivers.
- LIGO Hanford/Livingston, Virgo and KAGRA: schematic interferometer layouts. The arms are not drawn to scale relative to buildings. There are no visible outdoor laser beams. KAGRA is identified as an underground cryogenic detector.
- IceCube and Super-Kamiokande: internal conceptual cutaways with representative sensors. They are not optical telescopes located on the ground surface. IceCube's complete sensor deployment and Super-Kamiokande's complete photomultiplier census are not reproduced.
- SPHERE: an instrument bench diagram, not a second VLT or a conical SPHEREx spacecraft.

The model stage uses a ground pedestal and no planet globe for ground installations. It is an inspection environment, not a simulated present view from the site.

Repeated static components are merged by material before GLB export. This keeps ground models below 100 glTF meshes; each new model remains below 150,000 triangles. No procedural model generator runs in the website. The viewer keeps the existing single renderer, shared GLTF/Draco loader, pixel budget, lazy loading and disposal behavior.
