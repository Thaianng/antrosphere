# Preset-only impact lab

The lab starts with two choices: target and a known projectile, followed by Run experiment. Remove the custom-object choice, numeric entry, material selector and trajectory sliders from the DOM. Keep the existing ten-object catalogue, grouping and reference links; start with 67P. Retain globe picking for the site, orbit, true/enlarged scale, playback, live results and the illustrated movie.

All objects share the existing hypothetical approach (v-infinity 20 km/s, nominal angle 45°, azimuth 0°). Mass, density and morphology come from the selected catalogue entry. These comparison conditions are assumptions, not predictions of those objects' real trajectories. Changing target preserves the object and selected coordinates; selecting another object preserves the site. Put physical properties in read-only results and keep source/site context in an optional disclosure.

Use the existing native selects, details, tabs, buttons and visual tokens. Keep both selectors and Run in view on desktop and phones. While the open Setup panel is selected, collapse telemetry and chapter shortcuts; retain camera and basic transport controls. Results or a collapsed panel restores the full observing interface. The existing console ResizeObserver keeps the setup sheet clear of the controls.

Verification adapts the existing browser suite to the preset-only workflow: no editable parameter fields/custom option, ten known objects, reference values and shared approach, source links, globe-based land/ocean/far-side picking, touch, keyboard tabs, responsive selectors/Run, deterministic contact and retained movie. Pure physics/validation tests remain unchanged; removing manual editing from the product does not remove validation from the model.
