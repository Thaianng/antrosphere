# teardown/ — interactive 3D teardowns (skill `teardown`)

One page per machine you can take apart, plus a film recorded from the same code. Built with the kit in
`~/.claude/skills/teardown` (three.js, frame capture, procedural score).

| Folder | What |
|---|---|
| `voyager-shared/` | Both Voyagers (same hardware): `mission.js` (everything as a function of days since launch: Horizons track, Earth distance, light time, RTG power, link budget, instruments, boom deployment, scan platform), `craft.js` (the craft built from code in metres), `stage.js`, `console.js` (Vietnamese UI), `film.js` (script + `render(t)`), `live.js` (the page you drive), `gen_timeline.mjs` |
| `voyager1-shared/`, `voyager2-shared/` | one mission each: `profile.js` (launch, milestones, rates, instrument dates, scan aims, film clock, header text; sets `globalThis.VOYAGER`), `traj.json` + `make_traj.py`, `score.py`, `gen.mjs`, `FACTS.md` (sourced numbers) |
| `voyagerN-live/`, `voyagerN-film/` | entry points: import the profile **first**, then the shared code; `voyagerN-film/timeline.json` is generated |
| `voyager1-test/` | geometry check: eight angles, section, explode, launch pose |
| `voyager-ref/ref.py` | Blender stills of NASA's `public/models/voyager-detail.glb` to build against |

## Setup (once)

`node_modules/three` here must be a junction to the skill's copy, or the bundle carries two three.js builds:

    cmd /c mklink /J teardown\node_modules\three %USERPROFILE%\.claude\skills\teardown\node_modules\three

If `npx playwright install chromium` is stuck, set `CHROMIUM` to an installed headless shell
(`%LOCALAPPDATA%\ms-playwright\chromium_headless_shell-*\chrome-headless-shell-win64\chrome-headless-shell.exe`).

## Commands (from the repo root)

    set K=%USERPROFILE%/.claude/skills/teardown
    node $K/sims/build.mjs ./teardown/voyager1-live ./teardown/voyager1-film ./teardown/voyager2-live ./teardown/voyager2-film   # -> teardown-out/dist/*.html
    python teardown/voyagerN-shared/make_traj.py                                   # traj.json from data/probes
    # timeline.json from film.js (N = 1 or 2; same pattern for the capture/score lines below):
    NODE_PATH=$K/node_modules node $K/node_modules/esbuild/bin/esbuild teardown/voyagerN-shared/gen.mjs --bundle --platform=node --format=esm --alias:teardown-kit=$K/sims/kit --external:three* --loader:.woff2=empty --outfile=teardown-out/_gen.mjs && node teardown-out/_gen.mjs teardown/voyagerN-film/timeline.json
    node $K/sims/capture.mjs voyager1-film --size 1600x900 --dpr 1.2 --stills beats --timeline teardown/voyager1-film/timeline.json --cols 4 --out teardown-out/v1-beats.png
    node $K/sims/capture.mjs voyager1-film --size 1600x900 --dpr 1.2 --out teardown-out/voyager1-silent.mp4
    python $K/run_sfx.py teardown/voyager1-shared/score.py
    ffmpeg -y -i teardown-out/voyager1-silent.mp4 -i teardown-out/voyager1-score.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart teardown-out/voyager1.mp4

## Gotchas

- Vietnamese glyphs: the build inlines only Latin fonts; `fonts.js` adds the Vietnamese subsets (unicode-range) and
  waits for them before the first frame.
- The boom deployment order/timing in the first hours is illustrative (no published hour-by-hour timeline); the UI
  says "THỨ TỰ MINH HOẠ". RTG boom length and tank diameter are from drawings, not a primary source (FACTS.md).
- Voyager 2: closest approaches are distances from the planet centre computed from the Horizons encounter tracks;
  the dish is silent 21/07–04/08/2023 (rate 0 bps); the 1 light-day tick is a forecast (~late 2035). Some
  instrument switch-off dates (ISS, IRIS, PPS) rest on secondary sources (FACTS.md).
- Power is a model (Pu-238 decay × thermocouple ageing fitted to ~225 W in 2023, ~4 W/yr); NASA has published no
  2025–26 wattage.
