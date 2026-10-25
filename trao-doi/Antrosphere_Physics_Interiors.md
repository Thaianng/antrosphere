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
