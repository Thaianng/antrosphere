# CREW DRAGON DEMO-2: ISS ORBIT AND SUN GEOMETRY (computed, not guessed)

Companion to `FACTS.md` (not edited). Computed 2026-12-06 with Skyfield 1.55, sgp4 2.27 and JPL DE440s.
Scripts: `C:/Users/pc/AppData/Local/Temp/claude/3c808db3cc075ce7/c2ba210b-3bfd-4905-adfe-6b42c055e944/scratchpad/geo/` (`tle.py`, `iss.py`, `entry.py`, `ret.py`, `track.py`, `planecheck.py`, `sunchk.py`). The scratchpad can be wiped, so copy them somewhere durable if you need to re-run them.

Tags: **[S]** sourced (URL), **[D]** derived (method stated), **[E]** estimate, **[M]** model (physics model with assumed inputs).

## 0. TLEs used (real historical element sets)

Neither CelesTrak's history nor Space-Track is public. The Wayback Machine returned HTTP 429 (rate-limited) every time. I found two ISS sets from 31 May 2020 quoted verbatim on public pages. The web copies have collapsed spaces, so I restored the standard column layout. Both lines of both sets pass the mod-10 checksum [D].

**Set A, epoch 2020-05-31 06:37:10 UTC (day 152.27581124), used for all rendezvous numbers** [S] https://github.com/1manprojects/one_Sgp4/issues/20 (issue opened 31/05/2020, quoting CelesTrak):
```
1 25544U 98067A   20152.27581124  .00000174  00000-0  11188-4 0  9995
2 25544  51.6441  72.1703 0002261  13.9081 125.7010 15.49399407229398
```
**Set B, epoch 2020-05-31 18:48:46 UTC (day 152.78387051), the cross-check** [S] https://sourceforge.net/p/stellarium/discussion/278769/thread/d9907b38ac/ (post of 01/06/2020):
```
1 25544U 98067A   20152.78387051  .00000343  00000-0  14210-4 0  9991
2 25544  51.6445  69.6558 0002272  14.4249  80.9342 15.49401303229473
```
Set A propagates forward 5.4–7.8 h to the event times and set B propagates back 4.4–6.8 h. **The two agree to within 0.01° in latitude and longitude and 0.1 km in altitude at every time below** [D]. The SGP4 error over a few hours is ~1 km, and no ISS reboost happened between the two epochs.

## 1. ISS state, 31/05/2020 (SGP4, set A) [D]

Altitude is geodetic above WGS84. Heading is the ground-track (Earth-relative) direction, in degrees clockwise from north.

| UTC | Event | Sub-point lat, lon | Alt (km) | Heading | Pass | ISS lit? |
|---|---|---|---|---|---|---|
| 12:01:23 | WCD range 9.40 km | 33.03 S, 29.52 W (S Atlantic) | 427.8 | 45° | ascending | **sunlit** |
| 12:57 | Waypoint 0 (400 m below) | 6.33 N, 162.12 E (W Pacific, near the Marshall Is.) | 420.0 | 144° | descending | **shadow** (night) |
| 13:22 | Waypoint 1 (220 m ahead) | 51.78 S, 111.26 W (S Pacific, near the southern turning point) | 436.7 | 92° | at the S apex (just past it, now heading N) | **sunlit**, but only **50 s after orbital sunrise** |
| 13:26:23 | WCD range 0.20 km | 49.18 S, 85.98 W | 435.2 | 70° | ascending | sunlit |
| 14:10 | Waypoint 2 (20 m hold) | 51.54 N, 66.35 E (N Kazakhstan) | 424.2 | 96° | at the N apex (just past it, now heading S) | **sunlit** |
| **14:16** | **Soft capture** | **43.92 N, 97.79 E** (SW Mongolia, Govi-Altai, roughly 1° N of the China border [E]) | **423.1 (= 262.9 mi)** | 122° | descending | **sunlit** (sets 2.4 min later) |
| 14:27 | Hard capture | 15.02 N, 132.07 E (Philippine Sea) | 419.8 | 143° | descending | **shadow** |

Sanity checks:
- **14:16:** NASA's "262 miles above the northern border of China and Mongolia" [S] [ISSB in FACTS] compares with 263 mi computed, and the sub-point lies just N of the China–Mongolia border. ✔
- **12:01:23 and 13:26:23:** the webcast gave Dragon's altitude as 425.4 km and 435.0 km [S] [WCD]. The ISS was at 427.8 km and 435.2 km. That matches "behind and below" at the start and "at the same height" at 200 m range. ✔

**Orbital day and night for the ISS, 31/05** [D] (1 s scan with `is_sunlit`):

| Event | UTC |
|---|---|
| Sunrise | 11:48:14 |
| Sunset | **12:45:30** |
| Sunrise | **13:21:10** |
| Sunset | **14:18:26** |
| Sunrise | 14:54:07 |

This gives about 57 min of light and 36 min of shadow per orbit.

## 2. Sun in the ISS LVLH frame [D]

Frame definition:
- **x** = velocity direction (the component perpendicular to the radius).
- **y** = zenith (radially up).
- **z = x × y**. This points to the **RIGHT of the direction of travel**: for an observer facing forward with head to zenith, z is the right hand. It is the **negative orbit normal** (−h, where h = r × v), toward the right-hand (southern-ish) side of the ascending track.
- Elevation is measured above the local horizontal (x–z) plane.
- Azimuth is measured from +x toward +z (0° = straight ahead, 90° = right, 180° = behind, 270° = left).
- The Earth's limb as seen from 425 km lies at **−20.5° elevation** (= acos(R/(R+h))). The Sun is above the limb whenever its elevation is above −20.5°.
- The beta angle is **+14.6° to +15.1°**: the Sun is on the **+h (left) side** of the orbit plane. Every Sun vector therefore has z ≈ −0.25.

| UTC | Sun unit vector (x, y, z) | El | Az | Sun at the sub-point (el / az from N) | Ground below | Terminator, roughly |
|---|---|---|---|---|---|---|
| 12:01:23 | (+0.838, +0.480, −0.260) | +28.7° | 343° (ahead, slightly left) | +28.5° / 30° | **day** (morning) | far behind. The ground terminator was crossed at 11:53:45 (48.9 S, 61.1 W), ~7.5 min of track ≈ 3,500 km behind |
| 12:57 | (−0.402, −0.879, −0.257) | −61.5° | 213° | −61.5° / 354° | **deep night** | the ISS entered shadow at 12:45:30. The terminator is 3,000+ km away on both sides (ground goes day→night at 12:40:15, night→day at 13:26:45) |
| 13:22 | (+0.920, −0.296, −0.256) | **−17.2°** | 345° (ahead, slightly left) | −17.3° / 76° | **night** (pre-dawn) | **ahead**. The ISS has just come out of shadow (13:21:10): the Sun is just above the Earth's limb ahead (limb at −20.5°), and the ground below is still dark. The ground terminator is crossed at **13:26:45** (48.7 S, 84.1 W), ~4.75 min ≈ 2,200 km ahead |
| 13:26:23 | (+0.967, −0.015, −0.256) | −0.9° | 345° | −1.0° / 56° | at the terminator (dawn) | directly below |
| 14:10 | (−0.947, +0.198, −0.253) | +11.4° | 195° (behind, slightly left) | +11.5° / 291° | **day** (low evening sun) | **ahead**. The ground terminator is crossed at **14:13:15** (48.6 N, 84.6 E), ~3.25 min ≈ 1,500 km ahead |
| **14:16** | (−0.948, −0.192, −0.253) | **−11.1°** | 195° (behind, slightly left) | **−10.9°** / 316° | **night** (nautical dusk) | **behind**, ~2.75 min ≈ 1,300 km back. The ISS itself is still lit: the Sun sits low behind, just above the limb. **Orbital sunset is at 14:18:26**, 2.4 min after soft capture, so hard capture happens in darkness |
| 14:27 | (−0.568, −0.784, −0.252) | −51.6° | 204° | −51.5° / 344° | **night** | the ISS is in shadow (since 14:18:26) |

Reading for the film:
- Approach to WP0 is in darkness.
- WP1 is at first light: the Sun is low ahead and slightly left (−17° el), the Earth below is still black, and the dawn line is ~2,200 km ahead.
- WP2 is in evening light: the Sun is low behind (+11°) and the ground below is lit with long shadows.
- Soft capture happens in the last golden minutes. The Sun is behind and just below the horizontal, the station is lit from behind and below, and the ground below has just passed into dusk.
- Hard capture is in the dark.

## 3. Return, 02/08/2020: entry ground track [M] unless tagged

No post-deorbit TLE or published ground track for Dragon was found. I modelled the return as follows.

**Model inputs and method:**
1. **Pre-burn orbit:** 279 × 407 km, the orbit the trunk was catalogued in [S] FACTS §6.
2. **Deorbit burn:** retrograde Δv of 70 m/s at apogee. This gives a perigee of **42.7 km**, matching JSR's "~42 km" [S] FACTS §6. That supports an apogee burn [D].
3. **Entry flight-path angle:** −1.31° at 121.9 km (400,000 ft), speed 7.90 km/s [D] (conic).
4. **Entry physics:** planar entry integration with a US76 density table, ballistic coefficient 690 kg/m² (9,616 kg, Ø 3.7 m, Cd 1.3), and the atmosphere co-rotating along-track at ωR·cos i. **Effective vertical L/D 0.15 is the baseline** (peak ≈ 3.9 g); 0.10–0.20 is the bracket.
5. **Timing anchor:** drogues at 18:43:00 over the splash point. This follows FACTS §7: mains ~4 min before splash, drogues ~1 min before that.
6. **Orbit plane:** i = 51.6°, **ascending pass**, passing through 29.795 N 87.530 W. The approach from the Pacific across "Central America" requires a NE-bound, ascending pass; a descending pass would come from over the USA.

**Independent check of the plane** [D] (`planecheck.py`): I propagated the ISS TLE (set A or B) to 02/08 18:43 with SGP4. Its orbit plane crosses 29.795 N on the ascending branch at **88.11 W**, against the splash point at 87.53 W. That is a 0.6° offset, about 40 km cross-track, well within Dragon's lift cross-range. RAAN (GCRS) is 117.4° from the ISS TLE against 117.8° from the fit. The track therefore lies in the real ISS plane. SGP4 timing along the orbit over 64 days (with reboosts) is not reliable, so only the plane was used.

**Sub-points** (L/D 0.15; the 0.10–0.20 bracket is in brackets):

| UTC | Phase | Sub-point | Alt (km) | Heading | Sun at the sub-point (el / az) |
|---|---|---|---|---|---|
| 17:56:00 | burn start | **32.8 S, 108.0 E** (Indian Ocean, ~750 km W of Perth) [32–34 S, 107–109 E] | ~404 | 135° | −69° (night) |
| 18:01:41 | burn midpoint | **45.5 S, 129.6 E** (Southern Ocean, S of Australia) [45–46 S, 128–131 E] | ~403 | 119° | −48° (night) |
| 18:07:22 | burn end | **51.6 S, 160.1 E** (S of New Zealand) [51.5–51.7 S, 158–162 E] | ~376 | 94° | −26° (night) |
| ~18:09:15 | orbital sunrise for Dragon (51.5 S, 171 E) | — | ~361 | — | — |
| ~18:22 | 212 km = "132 miles above the Pacific" [S] (CCB, FACTS §6) | 26 S, 132 W (S Pacific, near Pitcairn) [24–28 S, 130–134 W] | 212 | ~42° | +30° |
| **18:29:45** | **EI at 121.9 km / 400 kft** (model time) | **2.3 S, 112.9 W** (E Pacific) [18:28:34–18:30:49; 0–5 S, 111–115 W] | 121.9 | 35.6° | **+64° / 40° (day)** |
| **18:36:00** | **position at the official "EI" time** | **18.2 N, 97.6 W** (over Oaxaca/Puebla, southern Mexico) [16.9–19.4 N, 96.6–98.8 W] | **67.5** [63–74] | 38° | **+89° / 165°: the Sun is almost exactly overhead.** The subsolar point at 18:36 is 17.6 N, 97.4 W [D] |
| ~18:35:15 | crosses the Mexican Pacific coast (Guerrero/Oaxaca) | ~15.8 N, 99.5 W | ~72 | 38° | ~+88° |
| ~18:36:30 | exits over the Gulf of Mexico near Veracruz | ~19.7 N, 96.4 W | ~65 | 38° | ~+87° |
| 18:40 | — | 28.2 N, 88.6 W (Gulf, ~170 km SSW of the splash point) | ~40 | 40° | +76° / 222° |
| 18:43 | drogues | 29.795 N, 87.530 W (anchor) | 5.5 | — | +73.7° / 223.5° |

Results:
- **Approach heading at splash:** the capsule flies along **~40° (NE)**, so it **comes from the SW (bearing ~220°)** [D]. Range is 38–40° over the last 2,000 km of the hypersonic track. The heading at 121.9 km EI is 35.6°. The final minute under the parachutes is wind-driven and is not modelled.
- **Downrange to the drogue point:**
  - from 121.9 km EI: **~4,700 km** [4,400–5,000] [M]
  - from the 18:36 position: **~1,760 km** [1,590–1,950] [M], within the 1,500–2,500 km typical range.
- **Tension to note:**
  - A physical EI at 121.9 km gives EI ≈ 18:29–18:31 (13 ± 1.5 min before the drogues), not 18:36.
  - The official "EI 18:36" (JSR) sits at ~63–74 km in this model, near the start of strong heating. JSR's "EI" is probably a different convention, or simply approximate.
  - Choose one convention for the film. If you use "18:36", the capsule is over southern Mexico at about 67 km, the plasma is near its peak, and the Sun is overhead.
- **Blackout in the model:** about 6.7 min with h < 85 km and v > 3 km/s, against NASA's "~6 min" [S] (FACTS §6). ✔ Peak heating is ~18:39:35 and peak deceleration (3.9 g) ~18:40:20 [M].
- **"Central America" (NASA):** a 51.6° ascending track through Pensacola cannot cross Guatemala. At 15 N it lies near 99–100 W, so the land crossed is **southern Mexico** (Isthmus of Tehuantepec region). NASA's wording is loose [D].
- **Daylight:** the deorbit burn was **entirely in orbital night**. Sunrise came ~2 min after the burn ended, S of New Zealand. **The whole entry from 121.9 km onward was in full daylight**, with the Sun 64° → 89° (overhead at 18:36) → 74° above the local horizon. At the end the Sun stands **behind the capsule**: Sun azimuth ~223° against a flight heading ~40°. The plasma trail therefore points almost straight toward the Sun's azimuth, and the leading heat shield faces away from the Sun.

## 4. Sun at the pads [D] (Skyfield + DE440s, apparent, refraction at 25 °C / 1013 hPa)

| Place / time | Computed | FACTS | Verdict |
|---|---|---|---|
| LC-39A 28.6084 N 80.6043 W, 30/05/2020 19:22:45 UTC | **el 61.57°, az 263.45°** | 61.6°, 263.5° | ✔ |
| Splash 29.795 N 87.530 W, 02/08/2020 18:48:00 | **el 72.96°, az 226.66°** | 72.9°, 226.7° | ✔ |
| ″ 18:48:06 / 18:47:48 | 72.95° / 226.72°; 72.99° / 226.54° | — | splash-second uncertainty is < 0.1° |

## 5. Key numbers

| Item | Value | Tag |
|---|---|---|
| TLE (epoch 31/05 06:37 UTC) | set A above | [S] GitHub one_Sgp4 #20 |
| Soft capture 14:16 | 43.92 N 97.79 E, 423.1 km (263 mi), heading 122°, descending, **ISS sunlit**, ground below in dusk (Sun −10.9°) | [D] |
| Sun in LVLH at 14:16 | (−0.948, −0.192, −0.253): el −11.1°, az 195° (behind, slightly left) | [D] |
| Hard capture 14:27 | 15.02 N 132.07 E, 419.8 km, in **shadow** (orbital sunset 14:18:26) | [D] |
| WP0 12:57 | 6.33 N 162.12 E, 420 km, desc., **shadow**; Sun el −61.5° | [D] |
| WP1 13:22 | 51.78 S 111.26 W, 437 km, at the S apex, **lit 50 s after sunrise**; Sun el −17.2°, az 345° | [D] |
| WP2 14:10 | 51.54 N 66.35 E, 424 km, at the N apex, lit; Sun el +11.4°, az 195° | [D] |
| 12:01 | 33.03 S 29.52 W, 428 km, asc., lit; Sun el +28.7°, az 343° | [D] |
| Beta angle | +15° (Sun on the left/+h side); z = right of travel = −h | [D] |
| Deorbit burn sub-points | 32.8 S 108.0 E → 45.5 S 129.6 E → 51.6 S 160.1 E, all night | [M] |
| EI (121.9 km) | ~18:29:45 at 2.3 S 112.9 W, Sun +64°, daylight | [M] |
| 18:36 position | 18.2 N 97.6 W, ~67 km, Sun +89° (overhead) | [M] |
| Approach to splash | heading ~40°, i.e. from the SW (~220°) | [D]/[M] |
| Sun LC-39A liftoff | 61.6° / 263.5° | [D] ✔ |
| Sun at splash 18:48 | 73.0° / 226.7° | [D] ✔ |
