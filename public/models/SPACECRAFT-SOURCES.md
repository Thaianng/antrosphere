# Spacecraft model sources

The new NASA models, their upstream URLs, SHA-256 hashes, embedded image counts and triangle counts are recorded in [SPACECRAFT-ASSETS.json](SPACECRAFT-ASSETS.json). Originals are from the official [NASA 3D Resources repository](https://github.com/nasa/NASA-3D-Resources). They are downloaded unchanged; external Draco decoders are served from the existing local `public/draco/` directory.

Voyager (B) and LRO (B) replace the atlas's older untextured versions. The B models use baked surface atlases and fewer triangles, retaining fine surface information at a lower geometry cost. MAVEN uses NASA's B version (44,915 triangles); the 1.75-million-triangle A version was rejected for browser use.

Historical craft in the inspection gallery have no fabricated current trajectory. Mission dates are historical labels, not an operational-status feed. The gallery uses inspection lighting; the atlas uses a much weaker shared reflection environment with the Sun as the main light. Authored albedo, metallic, roughness and normal maps are preserved. Legacy colour-only materials named gold/silver/foil/solar-face receive material-specific reflection and roughness; the known Apollo lunar-module metal surfaces receive the same treatment.

## Illustrative reconstructions

`node scripts/spacecraft-illustrations.mjs` rebuilds the four attributed illustrations. Their major proportions and hardware follow agency descriptions and diagrams; these are **not engineering/CAD models**. That distinction appears next to each model in both languages.

- `venusexpress.glb`: [ESA spacecraft description](https://www.esa.int/Science_Exploration/Space_Science/Venus_Express/The_spacecraft), including smaller arrays with reflective strips, high-gain antenna and instruments.
- `akatsuki.glb`: [JAXA spacecraft and instruments](https://akatsuki.isas.jaxa.jp/en/mission/spacecraft/), including the 1.04 × 1.45 × 1.40 m bus, **flat** high-gain antenna, two arrays and five optical instruments. JAXA [ended operations on 18 September 2025](https://www.jaxa.jp/press/2025/09/20250918-2_j.html); the gallery does not call it active.

Mercury models retain their separate [NASA/ESA source record](MERCURY-SOURCES.md).

- `solarorbiter.glb`: [ESA factsheet](https://www.esa.int/Science_Exploration/Space_Science/Solar_Orbiter/Solar_Orbiter_factsheet) and [heat-shield description](https://www.esa.int/Enabling_Support/Space_Engineering_Technology/Shielding_Solar_Orbiter_from_the_Sun). Includes shield feed-throughs, two arrays, instrument boom, radio/plasma antennas and communications dish.
- `iris.glb`: [NASA spacecraft description](https://iris.gsfc.nasa.gov/spacecraft_inst.html) and [NASA mission summary](https://science.nasa.gov/mission/iris/). Includes a 20 cm UV telescope, spectrograph and deployed arrays.

Run `node scripts/fetch-spacecraft-assets.mjs` to verify or restore the recorded NASA assets. Downloads must match the stored SHA-256; an upstream change is rejected for manual source review.

The later planetary expansion, additional NASA assets, geometry optimization and 24 new illustrations are documented in [PLANETARY-SPACECRAFT-SOURCES.md](PLANETARY-SPACECRAFT-SOURCES.md).

Space telescopes, all mapped ground observatories and the SPHERE instrument are documented in [OBSERVATORY-SOURCES.md](OBSERVATORY-SOURCES.md).
## Surface and lighting revision

The illustrative spacecraft rebuilt by `spacecraft-geometry.mjs` have restrained edge bevels, padded blanket edges and folded front/back bindings. Thin sheet parts remain thin; original NASA asset files and their checksums are retained.

Colour-only, UV-mapped insulation receives deterministic 256-pixel crinkle normals and roughness maps in the viewer. Existing authored colour/normal/roughness textures are preserved. Ground architecture is excluded. Pixel data are cached on the CPU; each loaded model owns its GPU textures and releases them through the existing disposal path. These maps illustrate material response, not measured spacecraft surface scans.

The inspection scene adds one 1024-pixel PCF self-shadow map. It updates on model selection, rather than on camera orbit. The borrowed renderer's shadow settings are restored on close, and the shadow target is disposed. Fill lighting is reduced to preserve the depth of overlapping hardware.

Depth materials belong to each loaded model, preventing the renderer's shared depth uniforms from retaining a previous model's disposed colour map. Skinned-mesh bone textures and the scene/camera transmission target used by Perseverance's glass are also released. The browser regression checks all 124 exhibits, closes the viewer, then opens/closes Perseverance twice and checks that GPU resource counts do not grow. Only the shared reflection map and Three's DFG lookup texture remain cached after the first inspection.

Gaia's former box-shaped placeholder is replaced by a cylindrical thermal tent with separate viewing openings, an internal optical bench, a deployed twelve-petal sunshield and underside array illustrations. Geometry follows [ESA's spacecraft overview](https://www.esa.int/Science_Exploration/Space_Science/Gaia/Spacecraft_overview) and [ESA's spacecraft illustration](https://www.esa.int/ESA_Multimedia/Images/2018/01/Artist_s_impression_of_the_Gaia_spacecraft). It remains an illustrative reconstruction, not flight CAD.
