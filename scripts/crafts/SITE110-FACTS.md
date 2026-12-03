# Site 110 (Baikonur), the N1 launch complex: numbers for `site110.mjs`

Flags: **[S]** sourced, **[E]** estimated from photos or modelled (label it MÔ HÌNH on screen), **[?]** sources disagree.
The N1 film's own table is `teardown/n1-shared/FACTS.md` §3–4; this file adds what the builder needs.

## Pads
| Item | Value | Flag / source |
|---|---|---|
| Names | **110P** = *pravaya*, right, east (= 110/38); **110L** = *levaya*, left, west (= 110/37) | [S] [RSW 3L](https://russianspaceweb.com/n1_3l.html), [WP Site 110](https://en.wikipedia.org/wiki/Baikonur_Cosmodrome_Site_110) |
| Who flew where | 3L, 5L from **110P**; 6L, 7L from **110L** | [S] [RSW 6L](https://russianspaceweb.com/n1_6l.html), [RSW 7L](https://russianspaceweb.com/n1_7l.html) |
| Spacing | **≈500 m** apart | [S] [RSW Site 110](https://www.russianspaceweb.com/baikonur_energia_110.html), [FAS](https://irp.fas.org/imint/4_n1_1.htm) (a 2,660 m figure is unverified) |
| Ground | flat steppe; the complex covers ≈10 km² | [S] RSW Site 110 |
| Assembly building MIK-112 | **4 km** away, 240 × 190 m, up to 60 m tall | [S] [RSW 5L](https://mail.russianspaceweb.com/n1_5l.html), FAS |

## Pad parts
| Part | In the model | Flag / source |
|---|---|---|
| Launch table ring | **Ø 12 m outside, 9 m inside**, at deck level on 6 legs into the pit | [S] ring, [RSW history](https://russianspaceweb.com/baikonur_energia_history.html); legs [E] |
| Footholds | **24** [S]. In the model each is a radial beam with a column at r = 7.75 m and a brace. They stand at 15k°, between the outer engines (which sit at 15k + 7.5°). The N1's nozzle exits are **5 m** above the deck. | shape and height [E]; the sources give no column heights |
| Flame pit | **3 channels** ("trifoil") at 120°. In the model: pit r = 10.5 m, 22 m deep, channels 16 m wide and 190 m long, rising to grade. | [S] 3 channels and "five storeys"; FAS gives **42 m** at the deepest point; sizes [E] (a 13 × 137 m figure is for LC-39, not this pad) |
| Gratings over the channels | out to r = 34 m; blown away on 3 Jul 1969 | [S] [Space Review](https://thespacereview.com/article/3143/1); layout [E] |
| Service tower | **145 m** (Klimov 147). It turns round the pad on a circular rail, **outer Ø 60 m**, and is turned away before launch. Wheels carry 200 t vertical and 40 t lateral. | [S] RSW history, FAS. In the model: two rails r = 16 and 30 m, footprint 14 × 22 m, 11 platform levels, launch azimuth 240°, service azimuth 0° [E] |
| Lightning masts | **2 per pad, 180 m** (RSW history says 185) | [S] FAS, RSW 5L; positions [E] |
| Erector tracks | **two tracks 18 m apart**. At the pad, 2 pairs of jacks (Ø 1 m, 9 m long, 16 m stroke). | [S] RSW history; 1,520 mm gauge and direction [E] |
| Floodlights | 4 masts, 40 m, at r = 95 m | [E]: no source describes them |
| Service buildings | 4 low blocks at 150–220 m | [E] |
| Colours | tower aluminium-grey, red top; masts red/white bands | [E]: not sourced; check against 1969 photos |

## The wrecked pad (5L, 3 Jul 1969, 23:18:32 MSK, pad 110P)
- The rocket fell back onto the pad at T+≈23 s. The pad was "completely wrecked", and the concrete caved in [S] [WP N1](https://en.wikipedia.org/wiki/N1_(rocket)).
- **One lightning mast collapsed, twisted into a spiral.** It was not replaced until the Energia era [S] RSW 5L, FAS. The model has a 22 m stump and the rest lying on the steppe as a coil.
- The gratings were blown away [S] Space Review. Some of the footholds are torn off or bent [E].
- The service tower was **not levelled, but blown off its circular track** [? Vick via globalsecurity: seen only as a snippet]. The model pushes it 3 m out and tilts it 3° outward.
- Debris reached 10 km; windows broke 6 km away [S]. The model scatters 70 pieces out to about 330 m: shell panels, sphere fragments, NK-15 bells, concrete [E].
- Repairs ran from Aug 1969 into **1972** (RSW 6L); WP says "18 months" [?].

## "The new pad in 1971"
No source describes a *new* pad in 1971. 6L (27 Jun 1971, 02:15 MSK) flew from the **other pad, 110L**, which had mostly escaped damage in 1969. FAS says 110L was itself partly damaged in 1971 and partly rebuilt.
- **For chapter 5, use `buildSite110L()`.** It gives 110L in launch configuration, with the wrecked 110P 500 m to the east.
- Narration should say "bệ phóng bên kia" (the other pad), not "bệ mới" (a new pad).

## Night launches [S]
- 5L lifted off at 23:18 MSK. During the explosion the power went out across the whole site for about 5 min.
- 6L was launched at night to make it easier to evacuate staff.
- 3L flew in daylight at −44 °C.
