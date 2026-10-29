# Mercury: surface and spacecraft

Extend the existing Atlas rather than changing the retained cinematic movie, landing page or unrelated planetary work. The Mercury card now opens an interactive 3D mission gallery; MESSENGER and BepiColombo cards also link to their model views. The gallery uses the existing renderer, preserves the atlas date/camera and restores keyboard focus on exit.

The three missions are Mariner 10, MESSENGER and BepiColombo. Model attribution, reconstruction limits and rebuild instructions are recorded in `public/models/MERCURY-SOURCES.md`. Mariner 10 is explicitly an illustrative NASA/JPL-diagram reconstruction. BepiColombo is explicitly the historical cruise stack, including MTM; it is not presented as today's configuration or orbit. MESSENGER retains the existing NASA mesh. No invented operational satellites or Mariner 10 trajectory are added.

Model geometry is bounded below 150,000 triangles per spacecraft. Assets load only when chosen, stale model results are disposed, and static scenes skip redundant renders. The viewer borrows the canonical Atlas GLTF/Draco loader instead of creating a decoder pool per opening. A regression reproduced eight live workers after two slow-load closures in the first implementation; the shared loader keeps the same test within four additional workers. Mobile portrait, tablet and short landscape layouts preserve the visible controls and separate navigation from the report.

Mercury surface inspection uses genuine 8192 × 4096 imagery in Cinematic on GPUs supporting that size; an 8K failure falls back to the existing 4K map once. Save-Data, weaker GPU limits and Lite/Balanced retain the existing bounded map policy. The focused-map lifecycle handles stale downloads, material ownership and late base-map updates without retaining two high-resolution maps. The lower labelled inspection lighting emphasizes craters without moving the simulation date or changing the physical Sun outside inspection. Attribution and image provenance are in `public/textures/MERCURY-SOURCES.md`.

BepiColombo metadata follows ESA's 2026 arrival updates: MTM separation on 3 September, planned Mercury capture on 21 November, and science from April 2027. Source links remain available from the mission report.

Verification:

- Production builds and TypeScript checks pass in both the clean feature checkout and integrated workspace.
- `node scripts/mercury-missions.check.ts`, `node scripts/mercury-texture.check.ts`, `node scripts/planet-detail-texture.check.ts` and `node scripts/planet-visuals.check.ts` pass. Changing the 8192-pixel boundary to exclude an 8192-capable GPU is caught by the texture test.
- Five Mercury browser scenarios pass: all three rendered spacecraft with stable allocations/date/camera; Lite plus failed-model retry and responsive layouts; genuine 8K decoding; a single 4K fallback; closing during deferred model loads with a bounded shared decoder pool.
- Existing all-eight-planet inspection, quality-change/offline/phone, and Lite navigation regressions pass. Whole-repository unrelated checks are not claimed.
- Actual screenshots were inspected for each spacecraft, the Mercury close-up, portrait phone and short landscape layouts. Software WebGL verification used Chromium/SwiftShader; this is not a hardware FPS benchmark.

Run the Mercury browser cases with `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/home/ntan/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome npm run test:cinematic -- --grep Mercury`.
