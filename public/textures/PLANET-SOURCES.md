# Planet detail maps

The `4k_*.webp`, `8k_mercury.webp` and `8k_mars.webp` planetary albedo/cloud maps are derivatives of [Solar System Scope / INOVE](https://www.solarsystemscope.com/textures/), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit: **Solar System Scope / INOVE · CC BY 4.0**. The existing About and inspection-card credit applies to these derivatives.

| Output | Decoded output dimensions | Original download | Decoded source dimensions | Output bytes |
|---|---|---|---|---:|
| `8k_mercury.webp` | 8192 × 4096 | [8k_mercury.jpg](https://www.solarsystemscope.com/textures/download/8k_mercury.jpg) | 8192 × 4096 | 8,330,722 |
| `4k_mercury.webp` | 4096 × 2048 | same Mercury source | 8192 × 4096 | 1,571,938 |
| `8k_mars.webp` | 8192 × 4096 | [8k_mars.jpg](https://www.solarsystemscope.com/textures/download/8k_mars.jpg) | 8192 × 4096 | 1,946,476 |
| `4k_mars.webp` | 4096 × 2048 | same Mars source | 8192 × 4096 | 535,896 |
| `4k_jupiter.webp`, `2k_jupiter.webp` | 4096 × 2048 | [Hubble OPAL 2025a, F395N/F502N/F631N global map](https://archive.stsci.edu/hlsp/opal) (Simon et al., HLSP; public) | 3600 × 1800 (10 px/deg) | resampled |
| `4k_saturn.webp` | 4096 × 2048 | [8k_saturn.jpg](https://www.solarsystemscope.com/textures/download/8k_saturn.jpg) | **4096 × 2048** | 66,048 |
| `4k_venus_atmosphere.webp` | 4096 × 2048 | [4k_venus_atmosphere.jpg](https://www.solarsystemscope.com/textures/download/4k_venus_atmosphere.jpg) | 4096 × 2048 | 74,010 |

The new 8K outputs preserve source dimensions and use ImageMagick WebP quality 94, with metadata stripped. No resizing, synthetic super-resolution, sharpening, extra landmarks or new storms were added. Existing 4K outputs use quality 92 and downsampling only where the source was larger. The two 8K outputs add 10,277,198 bytes on disk; a visitor requests only the focused body's map. Download filenames are not proof of resolution: Jupiter and Saturn stay 4K.

## Scientific interpretation

INOVE describes these as processed NASA-derived maps, with increased saturation and reconstructed gaps. They are visualization assets, **not calibrated true-color observations, current weather, or measured elevation maps**. More source pixels do not establish that fine source-map texture represents measured geology. Small decorative relief or normals inferred from albedo remain illustrative; measured terrain comes from the separate NASA/USGS elevation pipeline.

Primary context for the recognizable real regions remains [NASA's Caloris Basin record](https://science.nasa.gov/resource/mercurys-caloris-basin/) and [NASA Mars facts](https://science.nasa.gov/mars/facts/). Inspection notes explicitly distinguish the processed global imagery from measured close-range terrain. No new prominent landmarks are painted.

Venus uses its opaque cloud-deck map, with enhanced cloud markings; it does not expose the radar-mapped surface through those clouds. See [ESA's Venus cloud observations](https://www.esa.int/Science_Exploration/Space_Science/Chasing_clouds_on_Venus).

Earth keeps its independent seasonal [NASA Blue Marble](https://visibleearth.nasa.gov/collection/1484/blue-marble) imagery, separate cloud/night layers and terrain tiles. It has no replacement in this focused-detail selector.

The Moon retains `2k_moon.webp` as its base (existing INOVE derivative). Cinematic closeups additionally request `moons/luna-4k.webp`, a native 4096 × 2048 LRO color mosaic from the [NASA CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/), through the same single-resident detail slot. The standard SVS host timed out, but NASA's official assets mirror succeeded. Exact provenance, processing and hashes are recorded in [MOON-SOURCES.md](MOON-SOURCES.md) and `moons/source-manifest.json`. Existing [NASA Moon Trek](https://trek.nasa.gov/moon/) LRO WAC imagery / LOLA elevation tiles remain the measured close-range terrain path.

Uranus and Neptune keep their existing 2K source maps. Neptune's mapped dark spot is historical (Voyager era), not a present-day storm forecast. Their appearance should follow the [2024 Oxford reconstruction](https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0): both are pale greenish blue, with Neptune slightly bluer. Historical contrast-enhanced cobalt Neptune imagery must not be described as a calibrated eye-visible color map. Shader color treatment is separate from these unchanged assets; a visual approximation is not spectral calibration.

## Focused loading contract

`detailTextureProfile()` enables additional maps only in Cinematic, with Save-Data off and `maxTextureSize >= 4096`. The Moon-specific selector supplies its 4K LRO map to the same lifecycle. Mercury/Mars choose 8K at caps of at least 8192, with one 4K error fallback. Caps from 4096 to 8191 choose 4K directly. Jupiter/Saturn/Venus use their real 4K source ceiling. Lite and Balanced request no added focused map.

`createDetailTextureSlot()` accepts the profile's `file` and `fallbacks`. It keeps at most one additional focused map resident, restores the latest base when leaving, disposes stale results, and never begins a fallback after the request loses focus. Each tier is attempted once per focus; exhausting the tiers preserves the base without a per-frame retry loop. Material-slot identity prevents stale base updates from overwriting a replacement material.

An uncompressed RGBA8 8K map is 128 MiB at level zero, approximately 171 MiB with its mip chain; the corresponding 4K figures are 32/43 MiB. This cost is confined to the focused Cinematic map. GPU/runtime validation belongs to the integrating worker.

## Reproduction and integrity

```sh
convert -limit thread 2 mercury.jpg -strip -quality 94 8k_mercury.webp
convert -limit thread 2 mars.jpg -strip -quality 94 8k_mars.webp
```

SHA-256 of the original decoded-input files (original JPEG bytes):

- Mercury: `5c8bd885ae3571c6ba2cd34b3446b9c6d767e314bf0ee8c1d5c147cadd388fc3`
- Mars: `4cc52149924abc6ae507d63032f994e1d42a55cb82c09e002d1a567ff66c23ee`

SHA-256 of the shipped new WebP files:

- `8k_mercury.webp`: `810bac87cdcd529ce274390cc50e0356ba99e1e052d95e0bef1e0de594c002cb`
- `8k_mars.webp`: `a5272d8f8983ce14515e146b0147677b4ddf228aa4966350e7322df4fee71e9d`


## Jupiter (2026-11-02)

Hubble OPAL 2025a colour map (`hlsp_opal_hst_wfc3-uvis_jupiter-2025a_f395n-f502n-f631n_v1_globalmap.tif`). Rows converted from planetographic latitude to the flattened sphere's parametric latitude (a = 71,492 km, b = 66,854 km); columns rolled from System III east longitude 0–360° to the app's −180–180°. Beyond OPAL's coverage minus 4° (to drop the colour fringe) the previous solarsystemscope map fills the poles, matched in mean and spread per channel and feathered over 5°. Great Red Spot measured at u 0.6039, row 0.6238.
