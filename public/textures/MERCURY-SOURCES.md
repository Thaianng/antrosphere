# Mercury detail

`8k_mercury.webp` is an 8192 × 4096 derivative of [Solar System Scope / INOVE's 8K Mercury source](https://www.solarsystemscope.com/textures/download/8k_mercury.jpg), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit: **Solar System Scope / INOVE · CC BY 4.0**. It uses the existing source map's processed MESSENGER-derived depiction; small source-map shading is illustrative rather than measured local terrain. No upscaling, new painted landmarks or added atmosphere.

SHA-256 of the bundled 8K WebP: `810bac87cdcd529ce274390cc50e0356ba99e1e052d95e0bef1e0de594c002cb`. The existing `4k_mercury.webp` uses the same source at 4096 × 2048 and remains the fallback. Lite and Balanced retain their existing base-map pipeline. Cinematic respects Save-Data and the GPU's maximum texture size. An 8K error falls back to 4K once; late results are disposed when focus changes. Only one focused high-resolution map is retained.

Actual close-range relief continues to come from the existing [NASA Mercury Trek](https://trek.nasa.gov/mercury/) MESSENGER mosaic and USGS elevation layers. Lower inspection lighting emphasizes crater relief while preserving the simulation date and physical sunlight outside the labelled inspection view. [NASA's Mercury facts](https://science.nasa.gov/mercury/facts/) provide the planetary context.
