# Starlink v1.5 and V2 Mini: numbers behind scripts/crafts/starlink.mjs

Tags: **S** = sourced (key), **D** = derived from sourced numbers, **E** = estimate, **M** = MODEL (layout chosen to read right; not documented).

## Sources
- [MAL23] Mallama et al. 2023, "Assessment of brightness mitigation practices for Starlink satellites", arXiv 2309.14152 (https://arxiv.org/abs/2309.14152), §2 and §5.5. Gives the panel sizes used for brightness models.
- [SX23] SpaceX, "Second Generation Starlink Satellites" (Feb 2023), https://starlink.com/public-files/Gen2StarlinkSatellites.pdf. V2 Mini naming, dielectric mirror film plus low-reflectivity black paint, solar arrays off-pointed near the terminator, and a stack photo.
- [EOP] eoPortal, Starlink, https://directory.eoportal.org/satellite-missions/starlink. v0.9 227 kg, v1.0 260 kg, flat panel, single solar array, krypton Hall thrusters, a star tracker navigation system, Ku/Ka phased arrays, laser links from v1.5, stacked without a dispenser, 60 per launch.
- [SFN23] Spaceflight Now, 26 Feb 2023, https://spaceflightnow.com/2023/02/26/spacex-unveils-first-batch-of-larger-upgraded-starlink-satellites/. V2 Mini ≈800 kg, two 52.5 m² arrays, a span of ≈30 m, 116 m² total area. Quoted through search snippets (the page itself returns 403).
- [ISP23] ISPreview, Feb 2023, https://www.ispreview.co.uk/index.php/2023/02/spacex-set-to-launch-first-v2-mini-starlink-broadband-satellites.html. The SpaceX argon Hall thruster: 170 mN, Isp 2500 s, 4.2 kW, 2.1 kg, "2.4x thrust, 1.5x Isp" over Gen1. Quoted through a search snippet.
- [SLT] starlink.com/technology, https://www.starlink.com/technology. Current text: "3 space lasers … up to 200 Gbps"; "5 Ku-band phased array antennas and 3 dual-band (Ka/E) antennas". Quoted through search snippets.
- [TC19] TechCrunch, 24 May 2019, https://techcrunch.com/2019/05/24/spacex-reveals-more-starlink-info-after-launch-of-first-60-satellites/. Gen1 has 4 phased-array antennas, krypton Hall thrusters, and a star tracker with Dragon heritage.

## v1.5 (2021–23)
| item | value | tag |
|---|---|---|
| bus = antenna panel footprint | 2.8 × 1.3 m | S [MAL23] |
| solar array (one) | 2.8 × 8.1 m | S [MAL23] |
| total area | 26.32 m² | S [MAL23] |
| mass | v1.0 260 kg; v1.5 ≈300 kg | S [EOP] / E |
| bus thickness | 0.16 m | E. 60 per launch as 2 columns × 30 layers in ≈8 m of fairing gives a pitch of ≈0.27 m, which is the bus plus the stowed array |
| array folds | 7 panels of 1.157 m × 2.8 m, accordion folded flat onto the bus top, hinge on the bus's long +Z edge | D. The array width equals the bus length, and a fold length near the bus width (1.3) packs it flat. The fold count is M |
| panel thickness | 15 mm | E |
| Ku phased arrays | 4 on the nadir face | S [TC19]. The 0.62 m squares in a row are M |
| Ka gateway antennas | 2 gimballed dishes, Ø0.32 | M (not confirmed in a source) |
| laser terminals | 3 | S [SLT]. Their placement on the bus ends is M |
| thruster | Hall effect, krypton | S [EOP, TC19] |
| Gen1 thrust / Isp | ≈71 mN / ≈1670 s | D from [ISP23] (170/2.4, 2500/1.5) |
| star trackers | ≥1 (2 modelled) | S [EOP] / M count |

## V2 Mini (2023–)
| item | value | tag |
|---|---|---|
| bus = antenna panel | 4.1 × 2.7 m | S [MAL23] |
| solar arrays | 2 × (4.1 × 12.8 m) = 2 × 52.5 m² | S [MAL23, SFN23] |
| total area | 116.0 m² | S [MAL23, SFN23] |
| span | ≈30 m (the model gives 28.4 m: 2.7 + 2 × (12.8 + 0.05)) | S [SFN23] / D |
| mass | ≈800 kg (730–800 by variant) | S [SFN23] |
| bus thickness | 0.22 m | E. 22 per launch in one column gives a pitch of ≈0.42 m with the stowed arrays |
| array folds | 10 panels of 1.28 m, each array stowed over its own half of the bus top, hinges on both long edges | D/M |
| panel thickness | 18 mm | E |
| Ku phased arrays | 5 | S [SLT] (current text, taken to describe V2 Mini). Sizes 0.75 m are M |
| Ka/E-band antennas | 3 dual-band, gimballed dishes Ø0.40 | S [SLT] count / M size |
| laser terminals | 3, up to 200 Gbps | S [SLT] |
| thruster | argon Hall: 170 mN, 2500 s, 4.2 kW, 2.1 kg | S [ISP23, SX23 "argon"] |
| finishes | dielectric mirror film + SpaceX black paint | S [SX23] |

## Frame used by the builder
+Y = zenith (the stowed arrays sit on the +Y face). −Y = nadir (the antenna face). X = the bus long axis, with the thruster on −X. Arrays are hinged on the top long edge(s) at z = ±W/2. `pivot_array_*` origins lie exactly on the hinge axis, which is parallel to X.
