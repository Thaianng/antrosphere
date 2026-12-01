# Sokol suit, seated (Phạm Tuân, Soyuz 37, 23–31 July 1980): numbers behind sokol.mjs

Tags: **S** = sourced (key), **D** = derived, **E** = estimate or read off photos, **M** = MODEL.

## Sources
- [WP] Wikipedia, "Sokol space suit" (read): Sokol-K first flew on Soyuz 12 (27 Sep 1973) and stayed in use to Soyuz 40 (1981); Sokol-KV2 first flew on Soyuz T-2 (June 1980). Both are 10 kg at 400 hPa. The KV2 replaced the outer laces with zips, enlarged the visor, and moved the pressure relief valve from the left abdomen to the chest centre. Its pressure layer is rubberised polycaprolactam where the K used rubber.
- [S37] teardown/soyuz37-shared/FACTS.md (MHH, KS): Soyuz 37 was a 7K-T crewed by Gorbatko and Phạm Tuân in Sokol suits.
- Photos of Interkosmos crews in Sokol-K suits and of museum Sokols (general look: off-white nylon cover, soft integral hood with a rigid face frame and a hinged visor, laced adjustments, blue connectors).

## Which suit
| item | value | tag |
|---|---|---|
| suit on Soyuz 37 | **Sokol-K** is the likely one: Soyuz 37 (July 1980) falls inside K service (Soyuz 12–40), and the KV2 started on Soyuz T (the new ship). Default `variant: 'K'`. `variant: 'KV2'` builds the KV2 (zips, chest valve, visor ×1.12) | S dates / E inference |

## Figure and couch
| item | value | tag |
|---|---|---|
| frame | the buildSoyuz7KT couch frame (head +z, chest +y, couch board top y = 0.06). Drops in at (±0.36, 2.62, −0.10), rot.x −0.25 | M (matches soyuz7kt.mjs) |
| stature | about 1.65–1.70 m, shoulder width 0.43 m | E |
| posture | Kazbek: knees drawn up, shins on the leg rest, feet up | E photos |
| entry | V closure from both shoulders to the abdomen: laced on the K, zip flap on the KV2 | S (KV2 zips) / E (V shape) |
| hood and visor | soft hood (part of the suit), a rigid face ring, a polycarbonate visor on bosses at the temples; pivot_visor about +x, 0 = down, raised by −1.3 rad | S (hinged visor) / E sizes |
| connectors | ventilation (large) and oxygen (small) on the left abdomen, blue anodised, with corrugated hoses off the couch's left side | E place / E colour |
| pressure relief valve | K: left abdomen; KV2: chest centre (either hand can reach it) | S [WP] |
| lacing and straps | thigh, shin and sleeve laces with adjustment straps (K) | S laces [WP] / E layout |
| pockets | thigh pockets with flaps | E |
| wrists | blue disconnect rings, white gloves | E |
| comms | a black cable from the hood's left side | E |
| flag | Vietnam (red, yellow five-pointed star) on the left upper sleeve | E (the national flag on the sleeve as Interkosmos crews wore it; side not confirmed) |
| liner | moulded Kazbek liner (back, seat, leg troughs, head cup) on the 0.5 × 1.4 m couch board, grey cloth | E/M |
| harness | two shoulder straps and a lap belt to a buckle | E |
| pivots | pivot_visor, pivot_shoulder_L/R and pivot_elbow_L/R (axis x) | M |

## Cloth (12/2026 revision)
- Unpressurised in the couch the Sokol hangs loose: creases round the limbs bunched at knees, elbows and waist, long slack folds, the cloth flat where it lies on the liner [E photos of seated crews]. Fold sizes (≈45 mm pitch, 6–10 mm deep) and the slimmer limb radii (thigh 80→68 mm, shin 62→52, upper arm 58→52, forearm 50→43) are MODEL.
