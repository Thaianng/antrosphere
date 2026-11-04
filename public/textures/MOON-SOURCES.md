# Moon textures and reference shapes

Audit date: 2026-10-26. New assets use NASA/JPL/USGS products or explicitly illustrative neutral/haze fields. Existing imagery has been preserved. No imagery was enlarged to suggest extra source detail. These atlases are for visual rendering, not scientific measurements. Brightness variations and pre-existing shadows in a photomosaic are not elevation data; do not derive purported measured relief from them. Any decorative shader microrelief is illustrative and must remain below prominent landmark scale.

## New source imagery

The three 1440 × 720 source TIFFs were decoded and their dimensions verified before conversion. Each output keeps that native size, north up; no crops, resampling, sharpening, invented craters or added detail. Converted with ImageMagick to WebP quality 94. Neutral gap replacement for Umbriel is the sole map-pixel edit. Retained Phobos/Deimos/Umbriel body tints are illustrative display colours, not calibrated reflectance.

| Asset | Product and credit | Native / output dimensions | Coverage and processing |
| --- | --- | --- | --- |
| `moons/phobos.webp` | [NASA Mars–Phobos](https://science.nasa.gov/3d-resources/mars-phobos/), Viking imagery processed by USGS; NASA/JPL/Solar System Simulator | 1440 × 720 / 1440 × 720 | Historical grayscale mosaic; uneven spatial detail and baked illumination. Native cartographic layout retained. |
| `moons/deimos.webp` | [NASA Mars–Deimos](https://science.nasa.gov/3d-resources/mars-deimos/), Viking imagery processed by USGS; NASA/JPL/Solar System Simulator | 1440 × 720 / 1440 × 720 | Historical grayscale mosaic with blurred/low-information regions, seams and variable illumination; full rectangular extent does not imply equally observed global detail. |
| `moons/umbriel.webp` | [NASA Uranus–Umbriel](https://science.nasa.gov/3d-resources/uranus-umbriel/), USGS/Tammy Becker & JPL/Caltech; Voyager imagery | 1440 × 720 / 1440 × 720 | Partial southern hemisphere. Exactly black source no-data pixels replaced with uniform RGB 125,125,125. The source's 58.71% black map-pixel fraction is **not** a fraction of spherical surface area. Unknown areas contain no invented terrain. |
| `moons/luna-4k.webp` | [NASA SVS CGI Moon Kit, 2019 colour product](https://svs.gsfc.nasa.gov/4720/), NASA's Scientific Visualization Studio / Ernie Wright; LRO LROC WAC and LOLA | 4096 × 2048 / 4096 × 2048 | Longitude 0 centred. LROC colour covers 70°N–70°S; the producer fills the poles from lower-resolution LOLA albedo and inpaints small dropouts. Colour/exposure is processed for visual rendering. This is the 2019 product, not the separately published 2025 revision. WebP quality 93. Cinematic focus only; 2K base map retained in lite/balanced. |

`moons/luna-8k.webp` (8192 × 4096, WebP q90, 6,488,608 bytes, SHA-256 `429740c38660fe1be6fe6b387b83be497420e3e9f6b076d6473698cfbbf4e386`) comes from the same NASA SVS CGI Moon Kit product (`lroc_color_poles_8k.tif`), native size, longitude 0 centred, same caveats as the 4K map. Cinematic devices with `maxTextureSize >= 8192` request it and fall back to the 4K map.

Original download URLs:

- [Phobos source TIFF](https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/image/mars---phobos/Mars%20-%20Phobos.tif)
- [Deimos source TIFF](https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/image/mars---deimos/Mars%20-%20Deimos.tif)
- [Umbriel source TIFF](https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/image/uranus---umbriel/Uranus%20-%20Umbriel.tif)
- [LRO 2019 4K colour TIFF, NASA asset mirror actually downloaded](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_poles_4k.tif) ([SVS original](https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_4k.tif))

NASA makes these 3D Resources assets available for reuse; see [NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). Their corresponding [JPL Mars map catalogue](https://maps.jpl.nasa.gov/tmaps/mars.html) and [JPL Uranian map catalogue](https://maps.jpl.nasa.gov/tmaps/uranus.html) identify Caltech/JPL/USGS as creator/owner. [JPL's image use policy](https://www.jpl.nasa.gov/jpl-image-use-policy/) permits reuse with credit, subject to its stated exceptions. These files are not relicensed as Creative Commons. Credit NASA/JPL/USGS, USGS/Tammy Becker & JPL/Caltech for Umbriel, and NASA's Scientific Visualization Studio for the Moon. No endorsement is implied.

JPL's [map catalogue caveat](https://maps.jpl.nasa.gov/tmaps/) notes that mosaics may have missing regions and aesthetic adjustments. A texture image is not a new measurement of the body. High-resolution modern Phobos products also exist in the [USGS catalogue](https://astrogeology.usgs.gov/search/map/phobos_viking_global_mosaic_5m), but its download endpoint returned HTTP 403 during this audit. The smaller original NASA-hosted Viking product above was actually downloaded and verified instead.

The machine-readable `moons/source-manifest.json` records source/download URLs, source and output hashes, dimensions, byte sizes, and transformations.

## Illustrative visible assets

- `moons/titan-haze.webp`: 512 × 256 lossless WebP. A smooth orange zonal field (RGB 206,156,88 at the equator, smoothly 2.5% dimmer at either pole). This is an illustrative haze boundary, **not an observed map or measured atmospheric state**. No lakes, continents or infrared ground features are encoded. NASA's [Cassini visible/infrared comparison](https://science.nasa.gov/resource/cassinis-views-of-titan/) shows an orange visible globe and explains that 938 nm near-infrared views penetrate to the terrain. The inherited `moons/titan.webp` and `sm/titan.webp` are preserved as legacy terrain imagery and are no longer selected for visible Titan rendering. Titan has no extra colour tint; the existing atmosphere model remains active.
- `moons/neutral.webp`: 16 × 8 uniform RGB 128,128,128, a safe non-lunar fallback for a moon without its own map. It is not mapped geology.
- `moons/sm/{phobos,deimos,umbriel,titan-haze}.webp`: 128 × 64 previews, downsampled from the respective display asset; neutral preview remains 16 × 8. The renderer must use the preview-routing helper. No changes to the shared `textures/sm` directory are needed.

## Complete inherited moon-map audit

All 21 catalogue moons were checked. All pre-existing moon atlases decode. The old `REAL_MAPS` label overstated completeness: several atlases intentionally contain uniform no-data regions. The table reports visible evidence at the delivered 2K resolution; flat regions are unknown/low-information fill, not measured uniform geology. Apparent full atlas coverage does not certify globally uniform native resolution. The original repository comment attributes these inherited moon mosaics to Steve Albers / Björn Jónsson; there are no per-file derivation manifests in the repository, so exact revision and licensing provenance remain unverified. The replacements above have explicit source records. The [Albers catalogue](https://stevealbers.net/albers/sos/sos.html) and [Jónsson catalogue](https://bjj.mmedia.is/planetary_maps.html) describe the inherited map families; the latter requests attribution and discourages rehosting copies. This audit does not resolve the original bundle’s per-file redistribution provenance. No legacy asset was silently replaced or relabelled as a newly verified NASA product.

| Catalogue moon | Base texture | Dimensions | Observed atlas limits / disposition |
| --- | --- | --- | --- |
| Earth's Moon | `2k_moon.webp` | 2048 × 1024 | Existing global rendered map retained. Genuine separate LRO 4K focus upgrade supplied; no change to base-tier cost. |
| Phobos | `moons/phobos.webp` | 1440 × 720 | Previously Earth's Moon fallback; replaced with its own USGS/Viking mosaic. |
| Deimos | `moons/deimos.webp` | 1440 × 720 | Previously Earth's Moon fallback; replaced with its own USGS/Viking mosaic. |
| Io | `moons/io.webp` | 2048 × 1024 | Broad colour mosaic; source lighting and variable resolution retained; not live volcanic activity. |
| Europa | `moons/europa.webp` | 2048 × 1024 | Broad colour mosaic; pre-existing interpolated/low-detail areas, no new mapped cracks. |
| Ganymede | `moons/ganymede.webp` | 2048 × 1024 | Broad colour mosaic; variable regional image quality. |
| Callisto | `moons/callisto.webp` | 2048 × 1024 | Broad colour mosaic; variable regional image quality. |
| Mimas | `moons/mimas.webp` | 2048 × 1024 | Broad grayscale mosaic with baked shadows and small dark/low-information patches. |
| Enceladus | `moons/enceladus.webp` | 2048 × 1024 | Broad mosaic; visible south-polar structure comes from imagery, not synthetic displacement. |
| Tethys | `moons/tethys.webp` | 2048 × 1024 | Broad mosaic; baked illumination and seams retained. |
| Dione | `moons/dione.webp` | 2048 × 1024 | Broad grayscale mosaic; bright wisps are source imagery. |
| Rhea | `moons/rhea.webp` | 2048 × 1024 | Broad mosaic with variable illumination/detail. |
| Titan | `moons/titan-haze.webp` | 512 × 256 | Illustrative visible haze; inherited 2048 × 1024 infrared/terrain map is archived unchanged, not the visible surface. |
| Iapetus | `moons/iapetus.webp` | 2048 × 1024 | Broad bright/dark-hemisphere mosaic; no synthetic equatorial ridge geometry. |
| Miranda | `moons/miranda.webp` | 2048 × 1024 | Extensive uniform northern fill; mostly southern imaged terrain. |
| Ariel | `moons/ariel.webp` | 2048 × 1024 | Extensive uniform northern fill, small amount of equatorial/northern extension. |
| Umbriel | `moons/umbriel.webp` | 1440 × 720 | Previously Earth's Moon fallback; replaced by partial Voyager map with neutral no-data fill. |
| Titania | `moons/titania.webp` | 2048 × 1024 | Extensive uniform northern fill; southern Voyager imagery. |
| Oberon | `moons/oberon.webp` | 2048 × 1024 | Extensive uniform northern fill; southern Voyager imagery. |
| Triton | `moons/triton.webp` | 2048 × 1024 | Large uniform northern cap and variable detail elsewhere. |
| Charon | `moons/charon.webp` | 2048 × 1024 | Large uniform southern fill; variable detail in observed regions. |

The moon texture directory also contains non-moon atlases `ceres.webp` (4096 × 2048), `pluto.webp` (4096 × 2048), and `vesta.webp` (2048 × 1024). They decode; Ceres/Vesta include dark edge/no-data areas. They were inspected read-only and left to the planetary worker. These are not three extra moons.

## Reference ellipsoids

`src/moon-visuals.ts` supplies bulk reference ellipsoids from the [NASA NSSDCA Mars Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html). Semiaxes in km: Phobos 13.0 subplanetary × 11.4 along-orbit × 9.1 polar; Deimos 7.8 × 6.0 × 5.1. They are not detailed terrain/shape reconstructions, and no crater is modelled. Main renderer local axes are +X toward the parent, +Y north, +Z along orbit. The helper intersects each original planetocentric sphere direction with the ellipsoid, preserving mapped longitude/latitude, and computes analytic gradient normals. It clones only the two affected meshes and adds no vertices at any quality tier. Scale stays relative to the catalogue's mean-radius values.

## Phobos measured shape

`public/textures/moons/phobos-radius.bin`: planetocentric radius grid, 720 × 360 cells (0.5°), uint16 metres, rows south→north, columns 0→360°E at cell centres. Sampled by ray casting the NAIF DSK `phobos_2014_09_22.bds` (Willner, K., Shi, X., Oberst, J., "Phobos shape and topography models", Planetary and Space Science 102 (2014) 51–59; T. Roatsch & K. Willner, DLR), https://naif.jpl.nasa.gov/pub/naif/generic_kernels/dsk/satellites/. `src/moon-visuals.ts` deforms the map sphere along each map direction, so the NASA Phobos mosaic stays registered (Stickney at ~310°E in both).

## Mars surface (Jezero) — `mars-ground/`

- `gravelly_sand_{diff,nor_gl,rough}_2k.jpg`: Poly Haven "Gravelly Sand", CC0 (https://polyhaven.com/a/gravelly_sand), re-encoded at JPEG q4. Used by `src/moon-surface.ts` with `body: 'mars'`; rocks are the same scanned Poly Haven CC0 set as the Moon, tinted.
- Site, sol length: Perseverance landing site 18.44°N 77.45°E; 1 sol = 1.0275 Earth days (NASA NSSDCA Mars fact sheet). Terrain, crater rim and sky are illustrative.
- SHERLOC calibration target on Perseverance (`src/rover-details.ts`): layout from NASA/JPL-Caltech PIA26520 (on Mars) and NASA PIA24033 (sample key: polycarbonate, Vectran, Ortho-Fabric, Teflon, coated Teflon; 20 mm swatches).

`moons/luna-height.webp` and `moons/luna-mare.webp` are built by `scripts/moon-history-map.py` from the same NASA SVS CGI Moon Kit (`ldem_16_uint.tif`, LOLA heights; `lroc_color_poles_8k.tif`, LROC colour). The height map holds 8 bits from -10 to +11 km around 1737.4 km, for shading and flood order in `src/moon-history.ts`. The mare map is a brightness threshold with a stricter test on the far side, so it is only an approximate outline of the basalt. In `src/moon-history.ts`, the ground under today's maria is unknown and is stood in for by the map's far side; crust, flash, sparks and flow patterns are illustration. Basin order is relative, and the sizes are approximate.
