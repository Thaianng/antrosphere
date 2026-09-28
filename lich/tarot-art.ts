// The tarot cards' faces and back as SVG (120 × 200), in the page's colours: fine gold line on night blue. Each major
// arcana has its own emblem after the card's traditional picture (the Magician's lemniscate and four tools, the High
// Priestess's pillars, the Tower struck by lightning…); the minor arcana carry their suit's sign as pips, the Aces with a
// halo, the court cards under the mark of their rank (a star, a helm, a queen's and a king's crown).
import { DECK } from '../src/tarot.ts'

const GOLD = '#e8c27a', INK = '#f3e6c8', SOFT = 'rgba(232,194,122,0.18)', FAINT = 'rgba(232,194,122,0.4)'
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const f = (n: number) => n.toFixed(1)
/** Points round a centre joined as a path: every `step`-th of n (step 2 makes a pentagram from 5), from angle a0 (degrees). */
function polar(cx: number, cy: number, r: number, n: number, a0 = -90, step = 1) {
  return [...Array(n)].map((_, i) => { const a = ((a0 + (360 * i * step) / n) * Math.PI) / 180; return `${i ? 'L' : 'M'}${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}` }).join('')
}
/** A star of n points, outer radius R and inner r. */
const star = (cx: number, cy: number, R: number, r: number, n: number, a0 = -90) => [...Array(2 * n)].map((_, i) => { const a = ((a0 + (180 * i) / n) * Math.PI) / 180, d = i % 2 ? r : R; return `${i ? 'L' : 'M'}${f(cx + d * Math.cos(a))} ${f(cy + d * Math.sin(a))}` }).join('') + 'Z'
/** n rays between radii r1 and r2. */
const rays = (cx: number, cy: number, r1: number, r2: number, n: number, a0 = 0) => [...Array(n)].map((_, i) => { const a = ((a0 + (360 * i) / n) * Math.PI) / 180; return `M${f(cx + r1 * Math.cos(a))} ${f(cy + r1 * Math.sin(a))}L${f(cx + r2 * Math.cos(a))} ${f(cy + r2 * Math.sin(a))}` }).join('')
const P = (d: string, extra = '') => `<path d="${d}"${extra}/>`
const C = (cx: number, cy: number, r: number, extra = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"${extra}/>`
const fill = (c: string) => ` fill="${c}"`
const icon = (s: number, x: number, y: number, k: number) => `<g transform="translate(${f(x - 12 * k)} ${f(y - 12 * k)}) scale(${k})" stroke-width="${(1.5 / k).toFixed(2)}">${SUIT_ICON[s]}</g>`
const cup = (x: number, y: number, k: number) => icon(1, x, y, k)
const SUIT_ICON = [
  '<path d="M12 2.5v19M12 7l3.2-2.6M12 11.5l-3.2-2.6M12 16l3.2-2.6"/><circle cx="12" cy="2.5" r="1.2"/>', // wands
  '<path d="M6 4h12l-1.3 6.2a4.8 4.8 0 0 1-9.4 0zM12 15v4.5M8.2 20.5h7.6"/>', // cups
  '<path d="M12 2l1.7 3.2v10h-3.4v-10zM7.2 15.2h9.6M12 15.2V21"/>', // swords
  `<circle cx="12" cy="12" r="9"/><path d="${polar(12, 12, 6.5, 5, -90, 2)}Z"/>`, // pentacles
]
/** Pip positions for 1–10, x and y in −1…1. */
const PIPS: [number, number][][] = [
  [[0, 0]], [[0, -0.6], [0, 0.6]], [[0, -0.7], [0, 0], [0, 0.7]], [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]],
  [[-0.5, -0.55], [0.5, -0.55], [0, 0], [-0.5, 0.55], [0.5, 0.55]],
  [[-0.5, -0.7], [0.5, -0.7], [-0.5, 0], [0.5, 0], [-0.5, 0.7], [0.5, 0.7]],
  [[-0.5, -0.7], [0.5, -0.7], [0, -0.35], [-0.5, 0], [0.5, 0], [-0.5, 0.7], [0.5, 0.7]],
  [[-0.5, -0.7], [0.5, -0.7], [0, -0.35], [-0.5, 0], [0.5, 0], [0, 0.35], [-0.5, 0.7], [0.5, 0.7]],
  [[-0.5, -0.75], [0.5, -0.75], [-0.5, -0.25], [0.5, -0.25], [0, 0], [-0.5, 0.25], [0.5, 0.25], [-0.5, 0.75], [0.5, 0.75]],
  [[-0.5, -0.75], [0.5, -0.75], [0, -0.5], [-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25], [0, 0.5], [-0.5, 0.75], [0.5, 0.75]],
]
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']
/** Wavy water from x0 to x1 at height y. */
const waves = (x0: number, x1: number, y: number, n = 4) => { const w = (x1 - x0) / n; return `M${x0} ${y}` + [...Array(n)].map((_, i) => `q${f(w / 4)} -3 ${f(w / 2)} 0t${f(w / 2)} 0`).join('') + `M${x0 + 6} ${y + 7}` + [...Array(n - 1)].map(() => `q${f(w / 4)} -3 ${f(w / 2)} 0t${f(w / 2)} 0`).join('') }

/** The 22 emblems, drawn in the space between the numeral (top) and the name (bottom): x 14–106, y 34–164. */
const MAJOR_ART: string[] = [
  // 0 The Fool: a sun, a traveller's bundle on a staff, footsteps running off the cliff's edge
  C(84, 56, 8) + P(rays(84, 56, 11, 16, 12)) + P('M16 150H70L78 164') + P('M34 142L54 92') + C(56, 88, 6, fill(SOFT)) + [30, 42, 54, 66].map((x, i) => C(x, 146 - i * 0.5, 1.6, fill(INK))).join('') + C(82, 132, 2.2, fill(INK)),
  // I The Magician: the lemniscate above the wand, the four suits on the table
  P('M60 58c-6-7-18-7-18 0s12 7 18 0 18-7 18 0-12 7-18 0z') + P('M60 70V122') + C(60, 70, 2.4, fill(INK)) + P('M22 128H98M28 128V146M92 128V146') + [icon(0, 32, 114, 0.55), cup(50, 114, 0.55), icon(2, 70, 114, 0.55), icon(3, 88, 114, 0.55)].join(''),
  // II The High Priestess: pillars B and J, the moon between them, the scroll
  `<rect x="22" y="56" width="14" height="96" rx="2" fill="${SOFT}"/><rect x="84" y="56" width="14" height="96" rx="2"/>` + P('M18 56h22M80 56h22M18 152h22M80 152h22')
  + `<text x="29" y="110" text-anchor="middle" fill="${INK}" stroke="none" font-size="10" font-family="Space Grotesk, sans-serif">B</text><text x="91" y="110" text-anchor="middle" fill="${INK}" stroke="none" font-size="10" font-family="Space Grotesk, sans-serif">J</text>`
  + P('M66 64a12 12 0 1 0 0 20a9 9 0 1 1 0-20z', fill(SOFT)) + P('M48 112h24v26H48zM48 112c-4 0-4 6 0 6M72 138c4 0 4-6 0-6M53 120h14M53 126h14M53 132h10'),
  // III The Empress: the sign of Venus with a crown of stars, wheat either side
  C(60, 86, 16, fill(SOFT)) + P('M60 102V138M48 122H72') + [...Array(6)].map((_, i) => P(star(34 + i * 10.4, 56, 3.2, 1.3, 6))).join('')
  + P('M24 150c2-20 2-36 0-54M96 150c-2-20-2-36 0-54') + [0, 1, 2, 3].map((i) => P(`M24 ${104 + i * 11}l-5-4M24 ${104 + i * 11}l5-4M96 ${104 + i * 11}l-5-4M96 ${104 + i * 11}l5-4`)).join(''),
  // IV The Emperor: a crowned throne-block, the ram's horns, the ankh sceptre
  P('M36 96H84V148H36Z', fill(SOFT)) + P('M36 96L42 78 52 90 60 72 68 90 78 78 84 96') + P('M40 110c-12-8-12 16 0 8M80 110c12-8 12 16 0 8') + P('M100 150V96') + C(100, 88, 6) + P('M92 104h16'),
  // V The Hierophant: the triple cross above the two crossed keys
  P('M60 50V110M50 62H70M46 74H74M42 86H78') + P('M40 118L80 154M80 118L40 154') + C(37, 115, 5) + C(83, 115, 5) + P('M80 154l-6 2M76 150l-6 2M40 154l6 2M44 150l6 2'),
  // VI The Lovers: two souls overlapping under a radiant sun
  C(60, 60, 9, fill(SOFT)) + P(rays(60, 60, 12, 18, 12, 15)) + C(48, 118, 20) + C(72, 118, 20) + P('M60 102a20 20 0 0 1 0 32a20 20 0 0 1 0-32z', fill(SOFT)),
  // VII The Chariot: the car under a starry canopy, its two wheels, two sphinxes (light and dark)
  P('M30 78Q60 58 90 78') + [40, 52, 64, 76].map((x, i) => C(x + 2, 72 - (i % 2) * 4, 1.6, fill(INK))).join('') + P('M34 80V124M86 80V124') + P('M28 106H92V128H28Z', fill(SOFT))
  + C(40, 136, 10) + C(80, 136, 10) + P(rays(40, 136, 2, 10, 6) + rays(80, 136, 2, 10, 6)) + C(24, 152, 5, fill(INK)) + C(96, 152, 5),
  // VIII Strength: the lemniscate over a lion, gentled
  P('M60 52c-5-6-15-6-15 0s10 6 15 0 15-6 15 0-10 6-15 0z') + P(rays(60, 110, 20, 30, 20, 9)) + C(60, 110, 18, fill(SOFT)) + P('M46 94l-4-8 10 4M74 94l4-8-10 4')
  + C(53, 106, 1.8, fill(INK)) + C(67, 106, 1.8, fill(INK)) + P('M56 116l4 4 4-4M60 120v4M54 126q6 4 12 0'),
  // IX The Hermit: the lantern with its star, the staff, the peak he stands on
  P('M16 162L46 124 60 138 72 128 104 162') + P('M78 58V150') + P('M50 70h20l4 10v22l-4 6H50l-4-6V80z', fill(SOFT)) + P('M60 62v8M56 62h8') + P(star(60, 92, 9, 3.6, 6), fill(INK)),
  // X Wheel of Fortune: the wheel of eight spokes and its hub, turning
  C(60, 100, 38) + C(60, 100, 28, fill(SOFT)) + C(60, 100, 7, fill(INK)) + P(rays(60, 100, 7, 38, 8, 22.5)) + [0, 90, 180, 270].map((a) => { const r = (a * Math.PI) / 180; return C(60 + 33 * Math.cos(r), 100 + 33 * Math.sin(r), 2, fill(INK)) }).join(''),
  // XI Justice: the upright sword and the balanced scales
  P('M60 50V146M52 124H68M57 146h6') + P('M60 50l-3 6h6z', fill(INK)) + P('M26 80H94') + P('M34 80L24 104M34 80L44 104M86 80L76 104M86 80L96 104') + P('M22 104q12 10 24 0z', fill(SOFT)) + P('M74 104q12 10 24 0z', fill(SOFT)),
  // XII The Hanged Man: the living tau cross, the man upside down, his head haloed
  P('M22 52H98M30 52V60M90 52V60') + P('M60 52V62') + P('M60 62L60 112M60 76L74 86 60 96') + P('M60 96L48 104 60 112M60 96L72 104 60 112') + C(60, 124, 8, fill(SOFT)) + C(60, 124, 14, ` stroke-dasharray="2 3"`),
  // XIII Death: the black banner with its white rose, the sun rising between two towers
  P('M22 150H98') + P('M44 150a16 16 0 0 1 32 0', fill(SOFT)) + P(rays(60, 150, 20, 26, 5, 198)) + P('M26 150V120h8v30M86 150V120h8v30') + P('M40 52V110') + P('M40 54H88V92H40', fill(SOFT))
  + [0, 1, 2, 3, 4].map((i) => { const a = ((-90 + i * 72) * Math.PI) / 180; return C(64 + 7 * Math.cos(a), 73 + 7 * Math.sin(a), 5) }).join('') + C(64, 73, 3, fill(INK)),
  // XIV Temperance: water poured from cup to cup, the path to the crown at the horizon
  cup(40, 112, 1.2) + cup(80, 84, 1.2) + P('M74 82Q56 88 46 104', ` stroke-dasharray="1.5 3"`) + P('M20 150q20-6 40 0t40 0') + P('M84 148q-6-20 4-40') + P(star(92, 104, 6, 2.4, 8), fill(INK)),
  // XV The Devil: the inverted pentagram above the block, the two figures chained to it
  C(60, 72, 22) + P(polar(60, 72, 19, 5, 90, 2) + 'Z') + P('M42 110H78V128H42Z', fill(SOFT)) + P('M48 128L36 150M72 128L84 150', ` stroke-dasharray="3 2"`) + C(34, 146, 5) + C(86, 146, 5) + P('M30 158q4-6 8 0M82 158q4-6 8 0'),
  // XVI The Tower: struck by lightning, its crown thrown off, falling sparks
  P('M46 84H74V158H46Z', fill(SOFT)) + P('M44 84v-6h5v4h5v-4h5v4h5v-4h5v4h5v-4h2v6') + P('M56 110h8v14h-8zM56 136h8v12h-8z') + P('M80 62l12-6 4 10-12 6z', fill(INK)) + P('M20 44L38 66 30 70 48 92', ` stroke-width="2"`)
  + [[28, 110], [90, 104], [34, 130], [96, 128], [84, 148]].map(([x, y]) => C(x, y, 1.6, fill(INK))).join(''),
  // XVII The Star: the great star of eight points, seven more, water poured in the pool
  P(star(60, 74, 24, 8, 8), fill(SOFT)) + P(star(60, 74, 10, 4, 8), fill(INK)) + [[26, 52], [94, 52], [22, 90], [98, 90], [36, 116], [84, 116], [60, 122]].map(([x, y]) => P(star(x, y, 5, 2, 8), fill(INK))).join('') + P(waves(18, 102, 146)),
  // XVIII The Moon: the moon's face over two towers, the road between them, the crayfish rising from the pool
  C(60, 70, 18, fill(SOFT)) + P('M68 55a18 18 0 1 0 0 30a14 14 0 0 1 0-30z', fill(INK)) + P(rays(60, 70, 22, 28, 16, 11)) + P('M20 132V100h12v32M88 132V100h12v32') + P('M60 150c-10-8 10-14 0-22s10-12 0-18') + P(waves(18, 102, 152, 3)),
  // XIX The Sun: the sun with straight and waving rays over a row of sunflowers
  C(60, 84, 20, fill(SOFT)) + C(60, 84, 12, fill(INK)) + P(rays(60, 84, 24, 36, 8)) + [...Array(8)].map((_, i) => { const a = ((22.5 + i * 45) * Math.PI) / 180, x = 60 + 24 * Math.cos(a), y = 84 + 24 * Math.sin(a), x2 = 60 + 34 * Math.cos(a), y2 = 84 + 34 * Math.sin(a); return P(`M${f(x)} ${f(y)}Q${f((x + x2) / 2 + 3 * Math.sin(a))} ${f((y + y2) / 2 - 3 * Math.cos(a))} ${f(x2)} ${f(y2)}`) }).join('')
  + [26, 44, 62, 80, 98].map((x) => C(x, 146, 4) + P(rays(x, 146, 5, 8, 8))).join(''),
  // XX Judgement: the trumpet with its banner and cross, the call, three rising from below
  P('M26 56L78 88M24 52l-4 8 10 1z') + P('M78 88l10 8-2-14z', fill(SOFT)) + P('M52 72h16v14H52z', fill(SOFT)) + P('M60 72v14M52 79h16') + P(rays(88, 92, 8, 14, 5, -30))
  + [36, 60, 84].map((x) => C(x, 128, 6) + P(`M${x - 8} 150v-10h16v10`)).join('') + P('M18 150H102'),
  // XXI The World: the laurel wreath tied top and bottom, the dancer within
  `<ellipse cx="60" cy="100" rx="28" ry="46" fill="${SOFT}"/>` + [...Array(18)].map((_, i) => { const a = (i / 18) * 2 * Math.PI, x = 60 + 28 * Math.sin(a), y = 100 - 46 * Math.cos(a), t = Math.atan2(46 * Math.sin(a), 28 * Math.cos(a)); return P(`M${f(x - 4 * Math.cos(t))} ${f(y - 4 * Math.sin(t))}L${f(x + 4 * Math.cos(t))} ${f(y + 4 * Math.sin(t))}`) }).join('')
  + P('M52 50l16 8M52 58l16-8M52 142l16 8M52 150l16-8') + C(60, 84, 5, fill(INK)) + P('M60 89c-6 12 6 18 0 30M60 98l-10 6M60 96l10-8M60 119l-6 12M60 119l8 10'),
]

/** A card's face, 120 × 200. */
export function face(id: number, VI: boolean) {
  const c = DECK[id], name = c.name[VI ? 1 : 0]
  let art = '', top = ''
  if (c.major) { top = ROMAN[c.num]; art = MAJOR_ART[c.num] }
  else if (c.num === 1) { top = 'A'; art = C(60, 98, 30, fill('rgba(255,184,107,0.07)')) + P(rays(60, 98, 34, 44, 16), ` stroke="${FAINT}"`) + icon(c.suit, 60, 98, 1.9) }
  else if (c.num <= 10) { top = String(c.num); const k = c.num <= 3 ? 1.25 : c.num <= 6 ? 1.05 : 0.9; art = PIPS[c.num - 1].map(([x, y]) => icon(c.suit, 60 + x * 30, 98 + y * 48, k)).join('') }
  else {
    const court = c.num - 11 // page, knight, queen, king
    top = VI ? ['TĐ', 'HS', 'HH', 'V'][court] : ['P', 'Kn', 'Q', 'K'][court]
    art = [
      P(star(60, 62, 10, 3.5, 4), fill(INK)) + P(rays(60, 62, 13, 17, 8, 22.5), ` stroke="${FAINT}"`), // page: a bright new star
      P('M44 76c0-14 8-22 16-22s16 8 16 22v4H44z', fill(SOFT)) + P('M44 70h32M50 76h20M60 54v-6l8-4'), // knight: the helm and its plume
      P('M42 76l4-16 8 9 6-12 6 12 8-9 4 16z', fill(SOFT)) + [46, 60, 74].map((x, i) => C(x, i === 1 ? 55 : 58, 2.2, fill(INK))).join('') + P('M42 76h36'), // queen: crown of three rounded jewels
      P('M40 78l2-18 8 8 5-12 5 10 5-10 5 12 8-8 2 18z', fill(SOFT)) + P('M40 78h40M60 46v-8M56 42h8') + C(60, 50, 3), // king: the crown with the orb and cross
    ][court] + icon(c.suit, 60, 116, 1.7)
  }
  const long = name.length > 15
  // a faint sky of its own behind every card (the same each time the card comes up), corner marks, and the emblem in a
  // glow, each line of it with pathLength 1 so the page can draw it in as the card turns (lich/style.css)
  let seed = id * 7919 + 17
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const sky = [...Array(16)].map((_, i) => `<circle cx="${f(12 + r() * 96)}" cy="${f(34 + r() * 124)}" r="${f(0.35 + r() * 0.6)}" fill="${INK}" opacity="${(0.12 + r() * 0.3).toFixed(2)}"${i % 4 ? '' : ' class="tw"'}/>`).join('')
  const gem = (x: number, y: number, d: number) => `M${x} ${y - d}l${d} ${d}l${-d} ${d}l${-d} ${-d}z`
  const marks = [[13, 13], [107, 13], [13, 187], [107, 187]].map(([x, y]) => gem(x, y, 2.6)).join('') + gem(60, 32, 1.8) + 'M42 32h13M65 32h13' + gem(60, 168, 1.8) + 'M30 168h25M65 168h25'
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><defs><radialGradient id="tc-bg" cx="50%" cy="48%" r="62%"><stop offset="0" stop-color="#15234a"/><stop offset="1" stop-color="#070d1d"/></radialGradient>`
    + `<filter id="tc-glow" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
    + `<rect x="1" y="1" width="118" height="198" rx="9" fill="url(#tc-bg)" stroke="${GOLD}" stroke-width="1.4"/>`
    + `<rect x="6" y="6" width="108" height="188" rx="6" fill="none" stroke="rgba(232,194,122,0.35)" stroke-width="0.7"/>${sky}`
    + `<path d="${marks}" fill="${FAINT}" stroke="none"/>`
    + `<text x="60" y="24" text-anchor="middle" fill="${GOLD}" font-size="12" font-family="IBM Plex Mono, monospace" letter-spacing="1">${esc(top)}</text>`
    + `<g class="art" filter="url(#tc-glow)" fill="none" stroke="${GOLD}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${art.replace(/<(path|circle|ellipse|rect)\b/g, '<$1 pathLength="1"')}</g>`
    + `<text x="60" y="182" text-anchor="middle" fill="${INK}" font-size="${long ? 8.4 : 9.5}" font-family="Space Grotesk, sans-serif"${name.length > 18 ? ' textLength="104" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(name)}</text></svg>`
}
/** The back, the same for every card: a star of eight points in a ring (turning slowly), on a sky of fixed stars. */
export const BACK = (() => {
  let seed = 4242
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const stars = [...Array(26)].map((_, i) => `<circle cx="${f(12 + r() * 96)}" cy="${f(12 + r() * 176)}" r="${f(0.4 + r() * 0.9)}" fill="${INK}" opacity="${(0.3 + r() * 0.6).toFixed(2)}"${i % 3 ? '' : ' class="tw"'}/>`).join('')
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><rect x="1" y="1" width="118" height="198" rx="9" fill="#101a36" stroke="${GOLD}" stroke-width="1.4"/><rect x="6" y="6" width="108" height="188" rx="6" fill="none" stroke="rgba(232,194,122,0.35)" stroke-width="0.7"/>${stars}<g class="spin"><circle cx="60" cy="100" r="34" fill="none" stroke="rgba(232,194,122,0.45)" stroke-width="0.8"/><path d="${star(60, 100, 26, 9, 8, 0)}" fill="rgba(232,194,122,0.22)" stroke="${GOLD}" stroke-width="0.9" stroke-linejoin="round"/></g></svg>`
})()
