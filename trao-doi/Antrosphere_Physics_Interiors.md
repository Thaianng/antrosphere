# Interior views and impact laboratory

The user requested a Sun interior, a scientifically clearer Uranus interior, planetary mass/speed information and a configurable comet impact simulator. Implementation is authorized in chat; preserve the existing Cinematic scene and Atlas state.

## Scope and order
1. Source-labelled NASA/JPL physical data and pure, tested Newtonian encounter calculations.
2. Lazy 3D cutaways of the Sun and ice giants. Distinguish atmospheric views from inferred deep interiors. Ice giants contain hot dense fluids, not ordinary frozen ground.
3. A configurable impact laboratory entered from a planet's information card or Cinematic. Select target, comet/rock/iron projectile, mass, density, approach speed relative to the target at infinity, impact angle measured from the local tangent and approach azimuth.

## Physical contract
Use SI for mass, density and energy; km and seconds for trajectory integration. Planet mean radius, mass and rotation come from JPL; mean orbital speed comes from NASA's metric fact sheet. Derived gravity/escape speed use the same mean radius and G = 6.67430e-11. Catalogue values and user assumptions must be labelled separately.

Trajectory: Newtonian point-mass gravity outside a spherical target. Construct the incoming orbit from the selected contact angle and energy, then integrate backwards to four target radii using velocity Verlet. Reverse and sample it deterministically. Validate energy and angular-momentum conservation, contact angle, contact distance, units, input bounds and reproducible seeking. The contact radius includes the projectile's equivalent spherical radius. Mass is restricted to 1% of target mass for this fixed-target model.

Report equivalent diameter, gravity, escape speed, initial/contact speed, momentum, kinetic energy, TNT equivalent and physical flight time. No atmospheric drag, ablation, strength, fragmentation or hydrodynamic damage solver is claimed. Effects are illustrative and localized for small projectiles. Gas/ice giant contact is entry at a reference radius, not a solid-ground crater. Small projectiles may be enlarged for visibility with the enlargement stated.

## Interiors
Sun: core, radiative zone, convection zone and photosphere; core temperature about 15 million degrees. Uranus/Neptune: rocky core, hot dense volatile-rich fluid and outer hydrogen/helium atmosphere. Inferred boundaries, colors and visual proportions must be labelled illustrative, not measured layer maps. Preserve the existing upper-atmosphere exploration.

Rendering uses capped spherical shells with a quarter removed, a full spherical core, and an oblique initial camera. Procedural density fields, fluid highlights, fine cut edges and a restrained optical limb replace flat layer colors. The Sun core uses HDR emission and bloom. Motion starts paused; the scene skips GPU work while settled, caps postprocessing at 2.2 million pixels and disposes every texture, geometry and render target on exit.

## Commands and verification
- `node scripts/impact-physics.check.ts`
- `node scripts/body-interiors.check.ts`
- `npm run check:cinematic && npm run check:planet-catalogue && npm run check:planet-weather`
- `node node_modules/typescript/bin/tsc --noEmit && npm run build`
- Chromium/Playwright: Sun launcher and layers, Uranus atmosphere/interior distinction, input validation, parameter-dependent trajectories/effects, launch/pause/seek/reset, small-phone layout, lazy loading and disposal, existing Cinematic regression.

Verified: the full 7-test Cinematic/interior/laboratory browser suite passed; the 4 new physics/interior browser tests were rerun after visual refinements. Formula checks cover every target at 0.1 and 120 km/s, grazing and normal contact, with energy and angular-momentum conservation. Browser checks include 320 px layouts and GPU cleanup. The approach trajectory is compressed into 16 illustrative playback seconds; the results report the actual physical flight duration from four target radii to contact.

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

Mission-based masses and densities come from NASA PDS, JAXA and Rosetta. Apophis mass assumes a sphere with NASA's mean 340 m diameter and 3,000 kg/m³ density. Halley assumes a 15 × 8 × 8 km ellipsoid and 600 kg/m³; its third axis and density are simulation assumptions. Tunguska (60 m, 3,000 kg/m³), Meteor Crater (50 m, 7,800 kg/m³) and Chicxulub (12 km, 2,600 kg/m³) are explicitly labelled scenarios within published size ranges. Chelyabinsk uses an estimated pre-entry mass of 12,000 metric tonnes and a bulk density consistent with ~19 m. Historical airbursts and extinction effects are outside this model. The references are hypothetical launch objects, not predictions of their real orbits.

Verification: `npm run check:physics` also checks every reference against all eleven targets, SI conversions, equivalent diameters, source metadata, input immutability and preservation of user flight settings. Browser tests cover comet/asteroid/iron selection, source notes, custom edits, target changes, launch and the 320 px layout.

## Contact, site selection and aftermath
The user reported that the laboratory projectile shrinks away and leaves an unchanged planet. Replace that laboratory-only shortcut with a continuous, constant-size incoming marker, visible breakup and penetration, an immediate contact flash and ejecta, and a cooling aftermath that survives seeking to the end. Keep the existing giant-impact film intact.

Click/tap the planet to choose a body-fixed latitude/longitude, with matching numeric fields for keyboard users. Ignore orbit drags and multi-touch gestures. Recompute the incoming orbital plane at the selected site while preserving mass, speed, angle and azimuth. Preserve the camera on edits to the same target. Add a surface-aligned aim marker and focus the selected site.

Distinguish rock (local depression, raised rim, ejecta and cooling scar), water (temporary cavity, expanding waves and vapor) and giant-planet atmosphere (plume and dark atmospheric mark). Use the existing Earth ocean mask to distinguish water from land. All aftermath geometry, sizes and timing remain explicitly illustrative and enlarged for visibility: this is not a calibrated crater-size, airburst, tsunami or hydrodynamics solver. Orbital approach, energy and momentum retain their Newtonian model. Verify contact continuity, late persistent rock scars, distinct water/gas behavior, reversible seeking, site coordinate conversions and drag-safe picking in Chromium.

The laboratory uses a separate denser target sphere for the local bowl and rim; the existing film restores its original geometry. Rock fragments follow a local ballistic return using the target's surface gravity and the approach's physical-to-playback time mapping; their launch velocities and sizes remain illustrative. The default site is sunlit land at 40°N, 100°W, so the cooled crater can be inspected. Close-up orbiting is kept outside the reference sphere. Pointer tests cover mouse selection, drag rejection, touch selection and pinch rejection.

References: NASA Space Place, https://spaceplace.nasa.gov/impact-crater/en/ ; NASA Shoemaker-Levy 9, https://science.nasa.gov/solar-system/comets/p-shoemaker-levy-9/ .
