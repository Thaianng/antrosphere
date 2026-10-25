# Cinematic planets and giant impact

## Objective and approved scope
The user approved building cinematic planet graphics and an interactive giant-impact scene after reviewing the visual reference in chat. Match its sculpted planetary surfaces, varied mineral colors, incandescent fractures, impact lighting and layered debris. Preserve the existing Atlas identity and free camera exploration.

## Capabilities and order
1. `graphics-quality`: Lite / Balanced / Cinematic profiles, persisted preferences, sharper environment rendering and improved exterior shaders. Existing Lite preferences remain compatible.
2. `giant-impact`: lazily loaded, independently disposable scene using the Atlas renderer; deterministic 60-second illustrative impact, orbit camera, surface palettes, scrub/pause/replay, keyboard and phone controls.

## Implementation
TypeScript and installed Three.js; no new dependencies. Small modules in `src/`: quality policy, pure impact timeline, shaders, scene, dialog and launcher. Existing `index.html`, `main.ts`, planet environment modules and styles supply integration points. Tests follow the repository's `scripts/*.check.ts` convention.

Code style: named exports, explicit boundary types, two-space indentation, single quotes and no semicolons. Example: `const state = sampleImpact(seconds)`.

## Verification commands
- `node scripts/graphics-quality.check.ts`
- `node scripts/cinematic-impact.check.ts`
- `node node_modules/typescript/bin/tsc --noEmit`
- `npm run check:home && npm run check:planet-catalogue && npm run check:planet-weather`
- `npm run build`
- Real Chromium verification via Playwright: desktop/phone screenshots, all phases, reverse seeking, orbit, palette switching, keyboard, repeat open/close, lazy loading, shader errors and resource cleanup.

## Acceptance criteria
- Cinematic exterior surfaces gain detail without altering astronomical positions or replacing measured catalogue values.
- Impact scene shows two detailed bodies, hot fractures, displaced crust, impact glow, three-dimensional fragments, dust and an expanding ejecta field; geometry and effects follow the seekable timeline.
- All three palettes are visible in the actual scene, with play/pause/replay and a labelled timeline. Motion starts paused for reduced-motion users; hidden tabs do no simulation work.
- Closing restores Atlas rendering and keyboard focus; GPU resources and listeners are released. The heavy scene does not load on a normal Atlas visit.
- UI works at 320px and desktop widths, supports touch orbit/pinch and keyboard controls, and follows the existing dark/mono/cyan system with warm impact accents.
- Mark the impact as an artistic illustration, not a calibrated hydrodynamic reconstruction or a live event.

## Boundaries
Always preserve existing user work, test changed behavior and inspect rendered output. Keep rendering costs bounded by quality profile. Do not touch video/content-plan files, introduce dependencies, deploy or alter account/data APIs. Future calibrated fluid physics and video export are outside this feature. Hardware FPS remains to be measured on real devices.

## Using the feature
Choose Cinematic in the quality selector on the landing page or in Settings; a reload preserves the current Atlas destination. Open **Cinematic impact** from the landing destinations or **Cinematic** from the Atlas toolbar. A direct `/#impact` link also opens the scene. It starts paused at an illustrative ejection frame so the surface and debris are visible immediately. Choose Molten / Ocean / Ice, drag or use arrow keys in the focused scene to orbit, scroll/pinch to zoom, and use the timeline, chapters, play or replay. Escape returns to Atlas. Heavy shaders load only on request and a settled paused scene does not repeatedly render.

The scene reuses local lunar and Earth surface maps as artistic material references; its worlds do not claim to depict a particular measured collision. GPU debris is instanced, and pixel counts are capped by quality profile. Existing catalogue positions, weather data and other simulations retain their own state.

For environments with an existing Chromium installation, the browser test config accepts `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/absolute/path/to/chrome npm run test:cinematic`.
