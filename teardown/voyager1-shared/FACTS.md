# Voyager 1: fact sheet for the teardown model (checked 2026-11-27)

Flags: **OK** = primary source agrees; **~** = approximate or secondary only; **!** = sources disagree or unverified.

Short source keys:
- NSSDCA = https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1977-084A
- DESC = DESCANSO "Voyager Telecommunications" (Ludwig & Taylor) https://voyager.gsfc.nasa.gov/Library/DeepCommo_Chapter3--141029.pdf
- MP = Kohlhase & Penzo, Voyager Mission Description (Space Sci. Rev. 1977) https://pds-ppi.igpp.ucla.edu/data/voyager-mission/document-voyager/mission-paper.pdf
- SC = https://science.nasa.gov/mission/voyager/spacecraft/
- V1 = https://science.nasa.gov/mission/voyager/voyager-1/
- NOW = https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/
- BLOG = https://science.nasa.gov/blogs/voyager/

## 1. RTGs (MHW-RTG)
| Item | Value | Source | Flag |
|---|---|---|---|
| Number | 3, in tandem on one deployable boom, wired in parallel | SC; NSSDCA | OK |
| Output per RTG at launch | ~158 We (Wikipedia gives ~157) | https://science.nasa.gov/resource/voyagers-radioisotope-thermoelectric-generator-rtg-2/ | OK |
| Total at launch | ~470 W at 30 V DC (3 × 158 = 474) | NSSDCA | OK |
| Thermal input | ~7,200 W heat → ~390 We needed at Saturn | MP | OK |
| Fuel per RTG | ~4.5 kg Pu-238 (as PuO2; sources are loose about oxide vs metal mass) | https://en.wikipedia.org/wiki/MHW-RTG | ! |
| Fuel spheres per RTG | 24 pressed PuO2 spheres | https://en.wikipedia.org/wiki/MHW-RTG | ~ |
| Thermocouples | 312 SiGe unicouples per RTG | https://en.wikipedia.org/wiki/MHW-RTG | ~ |
| Size | 40.6 cm diameter (across fins), 50.8 cm long, beryllium case | NSSDCA | OK |
| Mass | 39 kg (NSSDCA) vs 37.7 kg (Wikipedia/DOE) | NSSDCA | ! use 37.7–39 kg |

## 2. Power now
| Item | Value | Source | Flag |
|---|---|---|---|
| Decline | ~4 W per year (both probes) | https://science.nasa.gov/blogs/voyager/2026/04/17/nasa-shuts-off-instrument-on-voyager-1-to-keep-spacecraft-operating/ | OK |
| Last official number | ~225 We (as of 2023) | SC | OK |
| Apr 2026 | NASA: "less than half" of launch power; no wattage given | same as row 1 | OK |
| Estimate late 2026 | ~210–220 W (225 − 4/yr); secondary outlets say ~220–230 W | https://maketecheasier.com/voyager-1-loses-power-each-year/ | ~ no official 2025/26 W figure found |
| 27 Feb 2026 | planned roll caused an unexpected power drop, so there was a risk of undervoltage fault protection tripping | Apr 2026 post above | OK |
| Early Sep 2026 | "Big Bang": 3 heat-related devices swapped for 3 lower-power ones (Voyager 2 went first, ~6 weeks earlier) | https://science.nasa.gov/blogs/voyager/2026/10/29/nasas-voyager-1-conserves-power-resolves-brief-communications-pause/ | OK |
| Outlook | current instruments expected to run to at least the 50th anniversary (summer 2027) | https://www.nasa.gov/?p=1066602 | OK |

## 3. Telecom
| Item | Value | Source | Flag |
|---|---|---|---|
| HGA diameter | 3.66 m (NASA pages round to 3.7 m) | DESC; NSSDCA | OK |
| HGA gain | ~48 dBi X-band, ~36 dBi S-band; LGA ~7 dBi | DESC | OK |
| Frequencies (V1) | X-band down 8415 MHz; S-band down 2295 MHz; S-band up ~2115 MHz | DESC | OK |
| X-TWTA RF power | 12 W low / 18 W high (RF to HGA); S-TWTA 6.5 / 19 W | DESC | OK (do not use "21.3 W") |
| TWTA history | V1 X-TWTA-2 failed Oct 1987 → on X-TWTA-1 | DESC | OK |
| Downlink now | 160 bps real-time cruise (X-band); 40 bps engineering mode | SC; DESC | OK |
| Uplink | 16 bps (S-band) | SC | OK |
| DSN | 34 m (often 2 arrayed), 70 m for playbacks/manoeuvres; one-way light time = 1 day since 18 Nov 2026 | DESC | OK |
| Current status | no science/engineering data since ~14 Nov 2026, carrier still received; no recovery reported as of 27 Nov | https://www.nasa.gov/?p=1066602 | ! check BLOG before release |

## 4. Bus and propulsion
| Item | Value | Source | Flag |
|---|---|---|---|
| Bus | 10-sided (decagon), 10 electronics bays | SC; NSSDCA | OK |
| Size | 1.78 m across flats, 47 cm tall | NSSDCA | OK |
| Thrusters | 16 hydrazine thrusters: 2 attitude branches + 1 TCM branch (4 TCM thrusters on the back) | MP; https://www.jpl.nasa.gov/news/voyager-1-fires-up-thrusters-after-37-years/ | OK |
| Thruster model and thrust | Aerojet MR-103, ~0.89 N (0.2 lbf) | thrust value not confirmed in a NASA source | ! |
| Hydrazine at launch | ~100 kg in one spherical titanium tank (815 − 721.9 kg ≈ 93 kg) | https://en.wikipedia.org/wiki/Voyager_2 | ! |
| Tank diameter | not found in a primary source (~0.71 m often quoted) | — | ! |
| Hydrazine left | no official kg figure; 2015 lifetime estimate put hydrazine limit at ~2040 | DESC Table 3-1 | ! |
| TCM restart | fired 28 Nov 2017 (10 ms pulses), first use since 8 Nov 1980 (37 yr) | JPL link above | OK |
| Thruster events | Sep 2024: swapped branches because of clogged lines; 14 May 2025 post: primary roll thrusters, thought dead since 2004, revived; Oct 18–20, 2026: 2-day loss of contact, one thruster group off and backups on (fault protection) | BLOG | OK |

## 5. Booms and antennas
| Item | Value | Source | Flag |
|---|---|---|---|
| Magnetometer boom | 13 m (512 in) Astromast, 9 in (23 cm) diameter, S-glass/epoxy longerons; sensors at 7 m and 13 m | https://ntrs.nasa.gov/api/citations/19790013187/downloads/19790013187.pdf | OK |
| Science boom | ~2.5 m (carries the scan platform; LECP, CRS and PLS mounted inboard) | NSSDCA; MP | ~ (2.3 m appears elsewhere) |
| RTG boom length | not found in a primary source (~2–3 m estimated from drawings) | — | ! |
| PRA/PWS antennas | 2 × 10 m whip antennas (shared by PRA and PWS), set in a V | NSSDCA | OK |

## 6. Golden Record
| Item | Value | Source | Flag |
|---|---|---|---|
| Disc | 30 cm (12 in), gold-plated copper, played at 16⅔ rpm | https://science.nasa.gov/mission/voyager/golden-record-cover | OK (NSSDCA's "1000 rpm" is an error) |
| Cover | aluminium, electroplated with ultra-pure U-238 (~0.00026 µCi, half-life 4.51 Gyr) | same | OK |
| Content | 115 images, greetings in 55 languages, 35 sounds, 27 pieces of music (~90 min of music) | NSSDCA; https://science.nasa.gov/mission/voyager/voyager-golden-record-overview | ~ the 90 min is secondary |
| Mounting | outside the bus, on one bay face, cover facing out | SC | ~ |

## 7. Mass
| Item | Value | Source | Flag |
|---|---|---|---|
| Mass after the solid motor is jettisoned (incl. hydrazine) | ~825 kg (design); Voyager 1 is listed at 815 kg | MP; https://en.wikipedia.org/wiki/Voyager_1 | ! (825.5 kg is the Voyager 2 figure) |
| Dry / "mass" on NASA pages | 721.9 kg | V1; NSSDCA | OK |
| Science payload | ~105 kg, 90 W electronics + 10 W heaters | MP | OK |

## 8. Instrument status (Voyager 1)
| Instrument | Status, date | Source | Flag |
|---|---|---|---|
| PPS | off (degraded) 29 Jan 1980 | NOW | OK |
| PLS | degraded from 1980; officially off 1 Feb 2007 | NOW | OK |
| ISS cameras | off 14 Feb 1990 (after the Family Portrait) | NOW | OK |
| IRIS | off 3 Jun 1998 | NOW | OK |
| PRA | off 15 Jan 2008 | NOW | OK |
| UVS | off 19 Apr 2016 | NOW | OK |
| CRS | off 25 Feb 2025 | NOW | OK |
| LECP | off 17 Apr 2026 (0.5 W stepper motor left on, so it could be restarted) | NOW; Apr 2026 post | OK |
| Still on (Nov 2026) | MAG, PWS (2 instruments) | NOW | OK |
| FDS fault | garbled data from 14 Nov 2023 (one failed memory chip, ~3% of FDS memory); engineering data back 20 Apr 2024; all 4 science instruments back by 13 Jun 2024 | https://www.jpl.nasa.gov/news/nasas-voyager-1-resumes-sending-engineering-updates-to-earth/ | OK |
| Other | PLS heater off 2007; Oct 2024 fault protection switched off X-band and went to S-band (my recollection, not re-fetched) | — | ~ |

## 9. Dates and distances
| Event | Value | Source | Flag |
|---|---|---|---|
| Launch | 5 Sep 1977, 12:56:01 UT, Titan IIIE/Centaur, LC-41 | V1; MP | OK |
| Jupiter closest approach | 5 Mar 1979, 12:05 UT; 348,890 km from centre (≈280,000 km above cloud tops) | V1 (gives 280,000 km); Wikipedia (centre) | ! say which reference you use |
| Saturn closest approach | 12 Nov 1980, 23:46 UT; 184,300 km from centre (≈124,000–126,000 km above cloud tops) | V1 (126,000 km); Wikipedia | ! same |
| Titan flyby | 12 Nov 1980; 6,490 km (closest approach, ~4,000 km above surface quoted in some sources) | https://en.wikipedia.org/wiki/Voyager_1 | ~ |
| Pale Blue Dot | 14 Feb 1990; ~6 billion km, ~40 AU | V1 | OK |
| Termination shock | 16 Dec 2004 (NASA; Wikipedia 15 Dec), ~94 AU | V1 | ~ |
| Heliopause | 25 Aug 2012, ~121 AU | V1 | OK |
| 1 light-day | 18 Nov 2026, 10:16:07 UTC (02:16:07 PST); 25.902 billion km | NOW; https://www.nasa.gov/?p=1066602 | OK (PopSci's "15 Nov" is wrong) |

## 10. Scan platform
| Item | Value | Source | Flag |
|---|---|---|---|
| Type | 2-axis (azimuth ±180° range, elevation ~±120°), at the end of the science boom | MP; 1977 press kit https://ntrs.nasa.gov/api/citations/19770026289/downloads/19770026289.pdf | OK |
| Instruments | ISS narrow- and wide-angle cameras, IRIS (0.5 m Cassegrain), UVS, PPS | MP | OK |
| Stall | the azimuth actuator jam after Saturn (Aug 1981) was **Voyager 2**, not Voyager 1 | https://en.wikipedia.org/wiki/Voyager_2 | OK |

## 11. Computers
| Item | Value | Source | Flag |
|---|---|---|---|
| CCS | 2 × 4096 words × 18 bit (plated wire); ~2810 fixed + ~1286 for sequences | MP | OK |
| AACS | 2 × 4096 words × 18 bit | secondary (Hackaday) | ~ |
| FDS | 2 × 8192 words × 16 bit (CMOS) | secondary (IEEE Spectrum) | ~ |
| Total | 69.63 kB per spacecraft (commonly quoted) | https://www.scientificamerican.com/blog/life-unbounded/voyager-deconstructed/ | ~ no primary source |

## 12. Speed
| Item | Value | Source | Flag |
|---|---|---|---|
| Heliocentric | ~17.0 km/s (61,155 km/h ≈ 38,000 mph per NASA, Nov 2026) ≈ 3.5–3.6 AU/yr (NSSDCA 3.50; 17 km/s works out to 3.58) | https://www.nasa.gov/?p=1066602; NSSDCA | OK |

## 13. Deployment after launch
| Step | Value | Source | Flag |
|---|---|---|---|
| Propulsion module | solid motor (TE-M-364-4) fired after Centaur separation on launch day, giving the final Earth-departure velocity, then jettisoned | MP | ~ timing not in sources (≈1 h after launch) |
| Magnetometer Astromast | deployed early, while still close to Earth (sensors recorded Earth's field turning during deployment); spring-driven with a rate limiter | NTRS mag-boom paper (above) | ~ day 0 |
| Science boom, RTG boom, 10 m PRA/PWS whips, scan platform unlatch | launch day / first days; no hour-by-hour timeline found | — | ! |
| First TCM | ~6 days after launch | MP | OK (plan) |

## 14. Data rates over the mission
| Phase | Rate | Source | Flag |
|---|---|---|---|
| Jupiter 1979 | 115.2 kbps max (64 m DSN) | DESC | OK |
| Saturn 1980 | 44.8 kbps max (DESC gives it for Voyager 2 in 1981; 1977 kit planned 29.9 kbps) | DESC; press kit | ! |
| Planetary cruise | 10–2560 bps real-time options | DESC | OK |
| Interstellar mission playbacks | 7.2 kbps at the start (70 m stations, then 70+34 m arrays); playbacks dropped to 1.4 kbps when the margin ran out (~late 1990s); arrays needed for 1.4 kbps from 2007 | DESC | ~ exact switch date not given |
| Cruise | 160 bps real-time (34 m, 2 × 34 m arrays since ~2013); 600 bps UVS and 1200 bps timing test when 70 m used | DESC | OK |
| Floor | 40 bps engineering (S-band capable) | DESC | OK |
