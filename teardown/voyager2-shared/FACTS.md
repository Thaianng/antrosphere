# Voyager 2 fact sheet (checked 2026-11-28)

Flag legend: **[OK]** primary source confirmed · **[CALC]** computed from JPL Horizons · **[?]** uncertain or secondary source only

## 1. Launch
- **20 Aug 1977, 14:29:44 UTC** (not 14:29:00), Cape Canaveral LC-41 **[OK]** https://science.nasa.gov/mission/voyager/voyager-2/
- Launch vehicle **Titan IIIE-Centaur** (TC-7) **[OK]** same page
- Spacecraft mass **721.9 kg** **[OK]** https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1977-076A
- Hydrazine **~100 kg** in one 70 cm titanium tank **[?]** (Wikipedia; NASA pages fetched give no figure)
- RTG power at launch **~470 W** (3 MMRTGs), ~335 W in early 1997 **[OK]** NSSDCA (above)

## 2. Closest approaches (distance from planet CENTRE, spacecraft-event UTC, Horizons geometric) [CALC]
Computed with https://ssd.jpl.nasa.gov/api/horizons.api (target -32, 1-minute steps)
| Body | UTC (SCET) | From centre | NASA "above clouds" figure |
|---|---|---|---|
| Jupiter | 1979-07-09 22:29 | **721,400 km** | ~645,000 km (R_J 71,492 km) |
| Saturn | 1981-08-26 03:24 | **160,700 km** | ~101,000 km |
| Uranus | 1986-01-24 17:59 | **107,150 km** | ~81,500 km |
| Neptune | 1989-08-25 03:56 | **29,240 km** | ~4,800–4,950 km above the north pole |
| Triton | 1989-08-25 09:10 | **39,730 km** | — |
- NASA's "above clouds" figures and times: https://science.nasa.gov/mission/voyager/voyager-2/
- **[?]** That page gives Saturn's closest approach as "01:21 UT". Horizons (and the usual references) give **03:24 UTC SCET**. Use 03:24. The 01:21 looks like an error.

## 3. Heliosphere boundaries
- Termination shock **30 Aug 2007 at ~84 AU** (several crossings late Aug–early Sep 2007) **[OK]** https://science.nasa.gov/mission/voyager/voyager-2/ ; https://physicstoday.aip.org/news/voyager-2-reaches-the-heliosheath
- Heliopause **5 Nov 2018 at ~119 AU** (119.0 AU; some papers give 119.7) **[OK]** https://www.nature.com/articles/s41550-019-0929-2 . NASA announced it on 10 Dec 2018. **[?]** The NASA mission page also lists "25 Nov 2018". Use 5 Nov.

## 4. Instruments (10 at launch). Status Nov 2026: **3 ON = MAG, PWS, CRS**
| Instr. | Status |
|---|---|
| ISS (cameras) | OFF after Neptune. Last images 1989 (Neptune/Triton), switched off ~1989–1990 **[?]** |
| PPS | OFF / failed early. No firm date **[?]** |
| IRIS | OFF 1998 **[?]** |
| UVS | Scan-platform UV observations ended 13 Nov 1998. Some sources say the instrument was fully off in 2016 **[?]** |
| PRA | OFF 22 Feb 2008 **[?]** (Wikipedia timeline) |
| PLS | OFF: command sent **26 Sep 2024**, ~19 h light time **[OK]** https://science.nasa.gov/blogs/voyager/2024/10/01/nasa-turns-off-science-instrument-to-save-voyager-2-power |
| LECP | OFF **24 Mar 2025** (not 2026) **[OK]** https://www.jpl.nasa.gov/news/nasa-turns-off-two-voyager-science-instruments-to-extend-mission/ |
| CRS | **Still ON.** It was scheduled to go off in 2026, but the Aug 2026 "Big Bang" power swap kept it running **[OK]** (3 instruments remain) https://science.nasa.gov/blogs/voyager/2026/08/04/nasa-engineers-help-prolong-voyager-2s-science-mission/ |
| MAG | ON **[OK]** |
| PWS | ON **[OK]** |
- Correction to the brief: on Voyager 2, **LECP went off in 2025 and CRS is still on**. On Voyager 1 it is the other way round: CRS off 25 Feb 2025, LECP off Apr 2026.

## 5. Scan platform jam (Saturn 1981)
- About **100 min after Saturn closest approach on 26 Aug 1981**, while Voyager 2 was in Saturn's shadow, the azimuth actuator seized. Some planned observations were lost.
- The cause was found to be overuse of the high slew rate (1°/s), which drove lubricant out of a gear shaft.
- The platform was partly freed by commands and then used only at low rates. Almost no motion was allowed for about 16 months.
- **[OK/secondary]** https://aip.brightspotcdn.com/PTO.v43.i7.40_1.online.pdf ; https://standards.globalspec.com/std/1224620/nasa-llis-0394 (NASA lessons-learned 0394)

## 6. Antenna mispointing 2023
- **21 Jul 2023**: planned commands accidentally turned the high-gain antenna **2° away from Earth**.
- **1 Aug**: the DSN picked up the carrier signal.
- **"Interstellar shout"**: DSS-43 sent a high-power command (one-way trip ~18.5 h). Data resumed ~37 h later.
- **Full contact restored 4 Aug 2023**. Without the fix, the automatic reset was due **15 Oct 2023**.
- **[OK]** https://science.nasa.gov/blogs/the-sun-spot/2023/07/28/mission-update-voyager-2-communications-pause ; https://www.npr.org/2023/08/02/1191341035/nasa-voyager-2-spacecraft-contact

## 7. Now (28 Nov 2026) [CALC] Horizons
- Distance from Sun **144.58 AU** (~21.6 billion km)
- Distance from Earth **145.13 AU** (~21.7 billion km). One-way light time **1,207 min ≈ 20 h 07 min**
- Speed relative to Sun **15.26 km/s** (radial 15.05 km/s), ~3.2 AU per year
- Sky position RA 20h10m, Dec **−59.5°**. That far south only Canberra can see it.
- RTG power: NASA gave **225 W in Apr 2024** and says power drops ~4 W/yr. That puts it at **≈215 W in late 2026 [?]**, and the Aug 2026 power swap changes the margin, not the output. https://www.jpl.nasa.gov/news/nasa-turns-off-two-voyager-science-instruments-to-extend-mission/
- Downlink data rate **160 bit/s** (standard cruise telemetry) **[?]** No NASA page fetched confirmed this, but it is the widely cited value.
- DSN: **DSS-43, Canberra, 70 m** is the only antenna that can send commands to it, because of its southern declination. Other Canberra 34 m dishes can receive (arrayed).
  - DSS-43 upgrade outage: from **mid-March 2020** there was no uplink. A test command went up in late Oct 2020 (announced 2 Nov 2020), and the dish was back in full service around Feb 2021 **[OK]** https://www.jpl.nasa.gov/news/nasa-contacts-voyager-2-using-upgraded-deep-space-network-dish/ ; https://www.jpl.nasa.gov/news/nasas-deep-space-station-in-australia-is-getting-an-upgrade/

## 8. One light-day from Earth [CALC]
- 1 light-day ≈ 173.1 AU (1,440 light-minutes). Voyager 2 first passes it around **late Oct / early Nov 2035** (Horizons: 1,439.2 min on 28 Oct 2035, 1,441.8 min on 12 Nov 2035). It stays beyond it after that; the yearly dips bottom out at ~1,448 min in 2036.
- Voyager 1 is reaching 1 light-day now (Nov 2026).

## 9. News Nov 2026
- No Voyager 2 news in Sep–Nov 2026. The latest Voyager 2 item is the **4 Aug 2026 "Big Bang"**: several devices were switched off at once and replaced with lower-power alternatives while keeping the craft warm. Without it, another instrument would have had to go before the end of 2026. Its 3 instruments now run for at least one more year. https://science.nasa.gov/blogs/voyager/2026/08/04/nasa-engineers-help-prolong-voyager-2s-science-mission/
- Nov 2026 blog posts are about **Voyager 1** (data issue after the 14 Nov carrier detection; light-day milestone). https://science.nasa.gov/blogs/voyager/
