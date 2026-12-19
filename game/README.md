# Rời Trái Đất

Browser game for the channel: ask, scout, make fuel, assemble, fly. Knowledge is the currency. This trial has two missions: touch space (100 km) and reach orbit.

- Play: double-click `game/choi-game.bat`, or `npm run dev:game` and open http://localhost:5311.
- `npm run check:game` checks the physics. `npm run test:game` plays the whole game in headless Chrome with real clicks, in landscape and portrait, and writes screenshots to `game/out/play/`.
- `npm run build:game` writes `dist-game/`. It is not deployed anywhere.

## Filming

A flight is a build plus a list of commands, so the same file always gives the same flight. The result card saves it as JSON. `film.html` draws any single frame of it, with no interface:

```
node game/tools/shoot.mjs "idle:ker@2,at:ker@60"
node game/tools/shoot.mjs "fly:ker" --from 0 --to 60 --fps 30 --w 1080 --h 1920
```

Shots: `idle`, `at` (flight seconds), `fly` (paced for the screen), `test:<fuel>[:boom]`, `balloon`, `cannon`. In the game, H hides the buttons for screen recording.

## What is real

- Earth at true size and gravity, turning; US Standard Atmosphere 1976; thrust that changes with air pressure; drag; staging; an aerodynamic break-up limit. Integrated with RK4 at 0.05 s.
- Engines are real-world class values, not copies of named engines.
- Hand flying has a flight director (yellow mark) using the same guidance as the autopilot.

Simplified or imaginary: flight stays in one plane, straight east; the launch site does not exist; the cannon mountain is 200 km high with no air; the test stand turns chamber pressure into one quality number; the map stretches heights 6 times.

## Models and textures

Everything in `public/models` and the `sky` and `g_*` textures is built by the scripts in `tools/assets` from sources kept in `game/out/src` (not in git):

```
node game/tools/assets/bake/bake.mjs a7 redfin nk33 mvac ssme j2 agena   # engines and fins out of scripts/crafts
blender -b -P game/tools/assets/kit.py                                   # -> kit.glb: engines, fins
blender -b -P game/tools/assets/veg.py                                   # -> veg.glb: shrubs, grass, trees, stones
python game/tools/assets/paint.py && blender -b -P lib3d/gpu.py -P game/tools/assets/site.py   # -> site.glb: tower, table, arm, tanks, test stand
python game/tools/assets/sky.py                                          # photographed sky, ground and concrete textures
```

Tanks, joints, stringers and paint are generated in `src/rocket.ts` from the design, so any rocket the player draws gets them.

## Sources

- Sentinel-2 cloudless – https://s2maps.eu by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016), CC BY 4.0. Credit it in any video that shows the launch site.
- Elevation: Terrain Tiles on AWS (Terrarium).
- Space Grotesk, SIL Open Font License (`public/fonts`).
- Earth, night lights, clouds and stars are the textures already used by the main site.
- Sky: kloofendal_38d_partly_cloudy; plants, stones, barriers, barrels, generator, concrete, sand, gravel and metal sheets: scans from Poly Haven, CC0. The sky is a photograph from South Africa, turned so that its sun matches the game.
- Engines (A-7, NK-33, Merlin vacuum, SSME nozzle, J-2, Agena) and Redstone fins: the channel's own models in `scripts/crafts`. The rockets are imaginary and only borrow these parts.
