# Interior views and impact laboratory

The user requested a Sun interior, a scientifically clearer Uranus interior, planetary mass/speed information and a configurable comet impact simulator. Implementation is authorized in chat; preserve the existing Cinematic scene and Atlas state.

## Scope and order
1. Source-labelled NASA/JPL physical data and pure, tested Newtonian encounter calculations.
2. Lazy 3D cutaways of the Sun and ice giants. Distinguish atmospheric views from inferred deep interiors. Ice giants contain hot dense fluids, not ordinary frozen ground.
3. A configurable impact laboratory entered from a planet's information card or Cinematic. Select target, comet/rock/iron projectile, mass, density, approach speed relative to the target at infinity, impact angle measured from the local tangent and approach azimuth.

## Physical contract
Use SI for mass, density and energy; km and seconds for trajectory integration. Planet mean radius, mass and rotation come from JPL; mean orbital speed comes from NASA's metric fact sheet. Derived gravity/escape speed use the same mean radius and G = 6.67430e-11. Catalogue values and user assumptions must be labelled separately.

Trajectory: Newtonian point-mass gravity outside a spherical target. Construct the incoming orbit from the selected contact angle and energy, then integrate backwards to four target radii using velocity Verlet. Reverse and sample it deterministically. Validate energy and angular-momentum conservation, contact angle, contact distance, units, input bounds and reproducible seeking. The contact radius includes the projectile's equivalent spherical radius. Mass is restricted to 1% of target mass for this fixed-target model.

Report equivalent diameter, gravity, escape speed, nominal vacuum contact speed, momentum, kinetic energy, TNT equivalent and physical flight time. Separately estimate atmospheric deceleration/energy deposition and transient crater diameter; do not present the vacuum contact speed as the speed after drag. Projectile and scar enlargement and the different approach/contact/excavation playback scales are visible in the controls.

### Three target families and model domain
- Solid targets (terrestrial planets and solid moons/dwarfs): gravity-dominated transient crater scaling from Collins, Melosh & Marcus (2005), equation 21, for local hypervelocity impacts. This does not calculate final collapse, melt fraction, crater fields or global destruction. Target material density is an explicit assumption (2,700 kg/m³; 1,000 for icy Pluto/Ceres), not a substitution of planetary mean density. Suppress the numerical crater estimate for sub-200 m, under-3 km/s and under-15° cases outside this implementation's useful domain.
- Gas giants (Jupiter/Saturn) and ice giants (Uranus/Neptune): entry into a hydrogen/helium outer atmosphere, energy deposition, a plume and atmospheric darkening. Ice giants do not have exposed solid ice floors. Each planet uses its own NASA reference density/scale height. Mean spherical radii represent the 1-bar level approximately; oblateness is not solved.
- Water is a surface on a solid planet, not a fourth family. Ocean effects are temporary cavities, vapor and waves. No permanent crater is painted on the water. Bathymetry, seabed cratering and tsunami are outside scope.

Only report a ground speed for a crater or ocean impact; a stopped airburst swarm is not a computed fragment landing speed. Atmospheric estimates integrate the exponential-atmosphere drag law with constant mass, Cd=2, empirical density/strength and capped pancake spreading (equations 5/6/9/15/16; maximum width factor 7). Strength extrapolation uses the nearest density bound of the paper's 1,000–8,000 kg/m³ range, and is labelled an assumption. The model ignores ablation and the distribution of fragment strengths/sizes. It estimates small terrestrial airbursts; it does not reconstruct historical events. Applying the terrestrial entry equations to gas/ice giants is an explicitly labelled qualitative extrapolation, not a validated giant-atmosphere solver. The displayed incoming trajectory is still the nominal Newtonian vacuum orbit; drag estimates are not a coupled trajectory integration.

The implementation refuses to predict local aftermath if kinetic energy is at least 1% of the uniform-sphere binding energy, projectile diameter exceeds 10% of target radius, or the transient crater exceeds 20% of target radius. These are conservative limits of this model, not physical thresholds for complete disruption. Such inputs show an explicit outside-model message and freeze the projectile at nominal contact; no fake intact-planet crater or global-destruction result is generated.

## Interiors
Sun: core, radiative zone, convection zone and photosphere; core temperature about 15 million degrees. Uranus/Neptune: rocky core, hot dense volatile-rich fluid and outer hydrogen/helium atmosphere. Inferred boundaries, colors and visual proportions must be labelled illustrative, not measured layer maps. Preserve the existing upper-atmosphere exploration.

Rendering uses capped spherical shells with a quarter removed, a full spherical core, and an oblique initial camera. Procedural density fields, fluid highlights, fine cut edges and a restrained optical limb replace flat layer colors. The Sun core uses HDR emission and bloom. Motion starts paused; the scene skips GPU work while settled, caps postprocessing at 2.2 million pixels and disposes every texture, geometry and render target on exit.

## Commands and verification
- `node scripts/impact-physics.check.ts`
- `node scripts/body-interiors.check.ts`
- `npm run check:cinematic && npm run check:planet-catalogue && npm run check:planet-weather`
- `node node_modules/typescript/bin/tsc --noEmit && npm run build`
- Chromium/Playwright: Sun launcher and layers, Uranus atmosphere/interior distinction, input validation, parameter-dependent trajectories/effects, launch/pause/seek/reset, small-phone layout, lazy loading and disposal, existing Cinematic regression.

Formula checks cover every target at 0.1 and 120 km/s, grazing and normal contact, with energy and angular-momentum conservation. Browser checks include 320 px layouts and GPU cleanup. The approach trajectory is compressed into 16 illustrative playback seconds; the results report the actual physical flight duration from four target radii to contact.

Follow existing two-space TypeScript, named exports and native accessible controls. Add no dependencies or backend services. Keep `videos`, `video-skills`, and `content-plan` out of scope.

## Sources consulted
- https://science.nasa.gov/sun/facts/
- https://science.nasa.gov/uranus/facts/
- https://science.nasa.gov/neptune/neptune-facts/
- https://ssd.jpl.nasa.gov/planets/phys_par.html
- https://ssd.jpl.nasa.gov/sats/phys_par/
- https://ssd.jpl.nasa.gov/astro_par.html
- https://nssdc.gsfc.nasa.gov/planetary/factsheet/
- https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Inside_Rosetta_s_comet
- https://impact.ese.ic.ac.uk/ImpactEffects (angle convention only; this feature does not implement its damage calculator).

## Famous projectile selection
Add ten source-linked reference presets: Bennu, Ryugu, Apophis, Itokawa, Halley, 67P, Chelyabinsk, Tunguska, Meteor Crater/Canyon Diablo and Chicxulub. Group the native select into asteroids, comets and historical impactors. Selecting a reference fills material, mass and bulk density while preserving target, target-relative approach speed, contact angle and azimuth. Editing any reference physical property returns the selector to Custom and clears its source attribution; editing the flight or target keeps the selected reference.

Mission-based masses and densities come from NASA PDS, JAXA and Rosetta. Apophis mass assumes a sphere with NASA's mean 340 m diameter and 3,000 kg/m³ density. Halley assumes a 15 × 8 × 8 km ellipsoid and 600 kg/m³; its third axis and density are simulation assumptions. Tunguska (60 m, 3,000 kg/m³), Meteor Crater (50 m, 7,800 kg/m³) and Chicxulub (12 km, 2,600 kg/m³) are explicitly labelled scenarios within published size ranges. Chelyabinsk uses an estimated pre-entry mass of 12,000 metric tonnes and a bulk density consistent with ~19 m. Historical reconstructions and extinction effects are outside this model; airburst estimates are now reported separately. The references are hypothetical launch objects, not predictions of their real orbits.

Verification: `npm run check:physics` also checks every reference against all eleven targets, SI conversions, equivalent diameters, source metadata, input immutability and preservation of user flight settings. Browser tests cover comet/asteroid/iron selection, source notes, custom edits, target changes, launch and the 320 px layout.

## Contact, site selection and aftermath
Named and custom projectiles use deterministic irregular geometries. Bennu/Ryugu have equatorial ridges, Itokawa and 67P have unequal lobes, Halley is elongated. These are representative procedural silhouettes, not mission-derived shape meshes. Geometry is centered on its volume centroid and normalized to the mass/density equivalent volume. Surface shading preserves vertex lengths and actual normals instead of projecting every vertex back onto a sphere. Comet nuclei are dark dusty solids, without a glowing spherical atmosphere/core.

The same solid is partitioned into 32 compact closed pieces for illustrative breakup. Piece volumes sum to the original volume. Pieces separate and rotate without shrinking; no timer hides a mesh and no shader dissolves it. Penetration and occlusion take the body below the surface/cloud layer; airburst remnants continue descending rather than freezing in a radial spiked ball. This is an enlarged time-stretched illustration of breakup, not a fragment mass/velocity-distribution solver. The old giant-impact movie, palettes and playback remain available; its artificial radius reduction and fragment erasure are removed.

Planet radius and visibility stay fixed in the local model. Camera position does not change with playback or phone viewport/address-bar resize. Explicit reset, site focus and projectile inspection are separate actions. Inspect projectile resets to the incoming, paused shape. Click/tap chooses a body-fixed latitude/longitude, with numeric fields for keyboard use; drags and multi-touch are ignored. A direction-dependent support extent places the irregular projectile at contact. Same-target edits preserve the observer.

Rock effects contain a bowl, raised rim, ejecta and cooling scar. The numerical estimate is for the transient cavity, while final scar geometry remains illustrative. Small cavities are enlarged with the factor stated. Target ejecta use a local ballistic approximation with the planet's gravity, velocity scale sqrt(gD), the crater's display enlargement and the excavation clock. Airbursts produce no ground scar. Atmosphere effects do not emit solid target-rock chunks. Water cavities and waves fade instead of leaving permanent holes.

Verification covers conserved orbital energy/angular momentum, all target/preset input combinations, geographic transforms and ocean UVs, actual closed-fragment volume/centroid, non-spherical silhouettes, terrestrial airburst vs crater regimes, distinct giant families, energy budgets, model limits and deterministic seeking. Browser tests inspect nucleus shapes, approach/contact/late rock/giant/ocean/airburst frames, constant target/projectile radii, fixed camera, 320 px touch controls, dynamic viewport resize, old movie controls and GPU cleanup. The visual audit samples 15.9/17/20/28/60 seconds on Moon, Jupiter, Uranus and Earth, with unchanged target radius and projected size at fixed camera.

Validation: all 11 browser scenarios passed across the full and targeted runs, including the final movie radius/visibility regression. Production build, physics/shape checks, Cinematic checks and planet catalogue/weather checks passed. A controlled 100× reduction of the crater coefficient failed the numerical regression as expected; the original coefficient was restored and the checks passed again.

Sources:
- https://doi.org/10.1111/j.1945-5100.2005.tb00157.x (Collins, Melosh & Marcus, 2005)
- https://adsabs.harvard.edu/pdf/2005M%26PS...40..817C (author paper)
- https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html and the Venus/Mars/Jupiter/Saturn/Uranus/Neptune fact sheets (reference atmosphere densities/scale heights)
- https://science.nasa.gov/solar-system/asteroids/25143-itokawa/
- https://solarsystem.nasa.gov/asteroids-comets-and-meteors/asteroids/101955-bennu/in-depth.amp
- https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Inside_Rosetta_s_comet
- https://science.nasa.gov/solar-system/comets/1p-halley/
- https://spaceplace.nasa.gov/impact-crater/en/
- https://science.nasa.gov/solar-system/comets/p-shoemaker-levy-9/

## Contact feedback and UI workflow

Observed regression: the amplified projectile hid the small surface glow, the flash decayed before the four-second penetration finished, and the local scar began too slowly to be seen. A radius-only placement also ignored the irregular object's tangential support offset. Reproduction images: `/tmp/impact-ui-before-lab.png`, `/tmp/impact-before-16.8.png`, `/tmp/impact-before-19.png`.

Place the actual supporting vertex of the enlarged mesh on the selected site at first contact. Start thermal feedback at that event, sustain a visible pulse during penetration, and expose it outside the enlarged projectile using an expanding, depth-tested volume. Compile this material before the user runs the experiment. Do not draw the effect through the planet. Fade the pulse into plume/ejecta and a persistent solid scar; suppress ocean specular highlights in the cooled solid crater. Atmospheric/airburst/ocean/outside-model distinctions remain in force. These presentation changes do not change the numerical atmosphere/crater estimates.

`impact-display.ts` owns shared visual dimensions so the amplified projectile, local scar and contact feedback remain readable together. The result panel reports the actual scar enlargement used by the renderer. There is still no claim of a hydrodynamic breakup or damage solution.

UI brief: extend the existing Space Grotesk / IBM Plex Mono, dark navy, cyan data and warm impact-action system. An app workspace supports the experiment rather than a marketing page. Group environment/interior/laboratory/future actions in the body's information card. Keep all existing launchers and lazy loading. The impact workspace has explicit Laboratory / Illustrated scene modes, retaining the original film and palettes. Separate Setup / Estimated results tabs with ordered Target / Object / Approach fieldsets; keep launch fixed below the scrolling fields. Show numerical headline values and aftermath in Results; disclose source references, coordinates and advanced assumptions progressively. Keep Overview / Impact site / Projectile camera actions next to playback, separate from form submission. The mobile dock collapses after launch, leaving the scene visible; desktop uses a right dock. Tabs support arrows/Home/End, field errors remain visible, and every control keeps a native label and focus affordance.

Runtime evidence: `/tmp/impact-organized-atlas.png`, `/tmp/impact-organized-setup-1440.png`, `/tmp/impact-organized-results-1440.png`, `/tmp/impact-organized-setup-320.png`, `/tmp/impact-organized-contact.png`. Primary verification uses the existing Playwright harness; Chrome DevTools MCP is not configured. New regressions check rendered warm-pixel changes at front/limb contact, far-hemisphere occlusion, exact selected-site support placement, a sustained contact pulse, sticky launch, keyboard tabs, validation recovery, preserved input across mode changes and phone/tablet/desktop layouts. A movie regression retains its radius, palettes, orbit and resource cleanup.

This revision passed all 13 browser scenarios across the main and targeted runs, including Cinematic quality/camera preservation, a final short-phone/landscape workflow check, and screenshot pixel assertions for front/limb visibility versus far-side occlusion. Build, numerical physics/geometry, Cinematic, catalogue and weather checks passed. A controlled missing-pulse mutation failed the first-contact regression and was restored before the passing check.
