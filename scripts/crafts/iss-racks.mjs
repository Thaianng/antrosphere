// Painted fronts for the inside of the ISS (browser-safe: three.js; canvas maps only with a DOM, null without one).
// One painter per kind of wall the crew sees, drawn in metres so they read at true size on a rack face:
//   ISPR racks (1.05 m wide x 2.0 m tall face [S NASA ISPR]): EXPRESS (8 middeck lockers + 2 drawers), stowage (cargo
//   transfer bags strapped in, the most common sight), system (avionics/ECLSS: grey panels, breakers, grilles),
//   glovebox (MSG: the window and two glove ports), furnace/lab (round access doors, small displays), crew quarters
//   (a white fabric door with a zip, a name card and photos), WHC / exercise faces; Russian walls (cream/olive panels,
//   cabinets, handrails) and the white US standoff covers with their LED light panels.
// Colours and layouts are [E] from NASA/ESA interior photos and the Google Street View ISS tour; each rack is varied by
// its seed so a row of 6 never repeats. Labels are generic part numbers, never invented names of real hardware.
//
// rackTex(kind, seed) -> {map, emissiveMap} (CanvasTextures, 512 x 1024 px for a 1.05 x 2.0 m face) or null
// wallTex(kind, seed, wM, hM) -> map for an arbitrary panel wM x hM metres (standoff, russian, floor)
import * as T from 'three'

const DOM = typeof document !== 'undefined'
const cache = new Map()

function rng(seed) {
  let s = (seed * 9301 + 49297) % 233280 || 1
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}
function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
function tex(c, srgb = true) {
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const PX = 512 / 1.05 // pixels per metre on a rack face

// ------------------------------------------------------------ small drawing helpers
function rrect(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}
function panel(g, x, y, w, h, fill, edge = 'rgba(0,0,0,0.28)', r = 4) {
  g.fillStyle = fill
  rrect(g, x, y, w, h, r)
  g.fill()
  g.strokeStyle = edge
  g.lineWidth = 2
  g.stroke()
  // a soft highlight on the top edge, shade on the bottom: the panels read as raised
  g.fillStyle = 'rgba(255,255,255,0.18)'
  g.fillRect(x + 3, y + 2, w - 6, 3)
  g.fillStyle = 'rgba(0,0,0,0.12)'
  g.fillRect(x + 3, y + h - 4, w - 6, 3)
}
function label(g, x, y, w, h, r) {
  g.fillStyle = '#f6f4ea'
  g.fillRect(x, y, w, h)
  g.fillStyle = 'rgba(20,20,20,0.75)'
  const n = 1 + ((r() * 3) | 0)
  for (let i = 0; i < n; i++) g.fillRect(x + 3, y + 3 + i * (h / (n + 0.5)), (w - 6) * (0.4 + 0.6 * r()), Math.max(1, h / (n * 3)))
}
function velcro(g, x, y, w, h) {
  g.fillStyle = '#efe9d6'
  g.fillRect(x, y, w, h)
  g.fillStyle = 'rgba(0,0,0,0.08)'
  for (let i = 0; i < w; i += 3) g.fillRect(x + i, y, 1, h)
}
function screw(g, x, y) {
  g.fillStyle = '#8d9096'
  g.beginPath()
  g.arc(x, y, 3, 0, 7)
  g.fill()
}
function handle(g, x, y, w) {
  g.fillStyle = '#3b3f46'
  rrect(g, x, y, w, 7, 3)
  g.fill()
  g.fillStyle = 'rgba(255,255,255,0.25)'
  g.fillRect(x + 2, y + 1, w - 4, 2)
}
function led(g, e, x, y, col) {
  g.fillStyle = col
  g.fillRect(x, y, 5, 5)
  e.fillStyle = col
  e.fillRect(x - 1, y - 1, 7, 7)
}
function screen(g, e, x, y, w, h, r, kind = 'data') {
  g.fillStyle = '#101418'
  g.fillRect(x, y, w, h)
  const grd = e.createLinearGradient(x, y, x, y + h)
  grd.addColorStop(0, kind === 'earth' ? '#2a6ea8' : '#183a5a')
  grd.addColorStop(1, kind === 'earth' ? '#c8e0f0' : '#0f2438')
  e.fillStyle = grd
  e.fillRect(x + 2, y + 2, w - 4, h - 4)
  e.fillStyle = 'rgba(200,235,255,0.8)'
  for (let i = 0; i < 6; i++) e.fillRect(x + 6, y + 6 + i * (h - 12) / 6, (w - 12) * (0.3 + 0.6 * r()), 2)
  g.drawImage(e.canvas, x, y, w, h, x, y, w, h)
}

// rows of system panels from y0 down: breakers, connectors with cables, grilles
function systemRows(g, e, W, H, r, y0) {
  let y = y0
  while (y < H - 80) {
    const h = Math.min(H - 20 - y, 120 + r() * 220)
    const kind = r()
    panel(g, 20, y, W - 40, h - 10, kind < 0.3 ? '#d8dcdc' : '#bfc4c6')
    label(g, 34, y + 12, 140, 20, r)
    if (kind < 0.35) {
      for (let i = 0; i < 10; i++) {
        g.fillStyle = '#2f3237'
        g.fillRect(44 + i * 42, y + 50, 22, 34)
        g.fillStyle = r() < 0.85 ? '#eeeeee' : '#ffcc33'
        g.fillRect(49 + i * 42, y + 56, 12, 12)
      }
    } else if (kind < 0.65) {
      for (let i = 0; i < 6; i++) {
        g.fillStyle = '#6c7076'
        g.beginPath()
        g.arc(70 + i * 70, y + h / 2, 18, 0, 7)
        g.fill()
        g.fillStyle = '#2a2d31'
        g.beginPath()
        g.arc(70 + i * 70, y + h / 2, 10, 0, 7)
        g.fill()
        if (r() < 0.5) {
          g.strokeStyle = '#30343a'
          g.lineWidth = 7
          g.beginPath()
          g.moveTo(70 + i * 70, y + h / 2)
          g.bezierCurveTo(70 + i * 70, y + h, 60 + i * 60, y + h + 40, 40 + i * 50, Math.min(H, y + h + 120))
          g.stroke()
        }
      }
    } else {
      g.fillStyle = '#80868b'
      for (let i = 0; i < Math.floor((h - 60) / 12); i++) g.fillRect(50, y + 44 + i * 12, W - 100, 5)
    }
    if (r() < 0.5) led(g, e, W - 60, y + 18, '#3cff6a')
    y += h
  }
}

// ------------------------------------------------------------ rack faces
const PAINT = {
  express: (g, e, W, H, r) => {
    // the rack frame, then 2 columns x 4 rows of middeck lockers (~0.43 x 0.25 m doors [S MLE]) and 2 ISIS drawers
    g.fillStyle = '#d9dbd8'
    g.fillRect(0, 0, W, H)
    const top = 40
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 2; col++) {
        const x = 26 + col * (W / 2 - 14)
        const y = top + row * 150
        const w = W / 2 - 40
        const h = 136
        const empty = r() < 0.15
        panel(g, x, y, w, h, empty ? '#c4c7c6' : '#eceeec')
        handle(g, x + w / 2 - 40, y + h - 26, 80)
        screw(g, x + 10, y + 10)
        screw(g, x + w - 10, y + 10)
        screw(g, x + 10, y + h - 10)
        screw(g, x + w - 10, y + h - 10)
        label(g, x + 16, y + 18, 70 + r() * 60, 20, r)
        if (r() < 0.6) velcro(g, x + w - 70, y + 50, 50, 30)
        if (r() < 0.35) led(g, e, x + w - 26, y + 22, r() < 0.5 ? '#3cff6a' : '#ffb020')
      }
    for (let i = 0; i < 2; i++) {
      const y = top + 600 + i * 120
      panel(g, 26, y, W - 52, 108, '#e2e4e2')
      handle(g, W / 2 - 60, y + 50, 120)
      label(g, 40, y + 14, 120, 18, r)
    }
    panel(g, 26, H - 230, W - 52, 200, '#b9bcbc')
    for (let i = 0; i < 14; i++) g.fillRect(50 + i * 30, H - 200, 14, 140)
    label(g, 40, H - 222, 160, 18, r)
  },
  stowage: (g, e, W, H, r) => {
    // cargo transfer bags (CTB, white Nomex, ~0.5 x 0.25 x 0.4 m single) stacked and strapped, grey straps, labels
    g.fillStyle = '#cfd1cd'
    g.fillRect(0, 0, W, H)
    let y = 14
    while (y < H - 60) {
      const h = 110 + r() * 130
      let x = 14
      while (x < W - 40) {
        const w = Math.min(W - 14 - x, 150 + r() * 200)
        const tone = 228 + r() * 20
        panel(g, x, y, w - 6, h - 6, `rgb(${tone},${tone - 2},${tone - 10})`, 'rgba(0,0,0,0.25)', 10)
        // the zip round the lid, the barcode label, a cloth handle
        g.strokeStyle = 'rgba(60,60,60,0.45)'
        g.setLineDash([4, 3])
        rrect(g, x + 10, y + 10, w - 26, h - 26, 8)
        g.stroke()
        g.setLineDash([])
        label(g, x + 18, y + 18, Math.min(110, w - 40), 34, r)
        g.fillStyle = 'rgba(70,70,70,0.6)'
        g.fillRect(x + w / 2 - 30, y + h / 2, 60, 9)
        x += w
      }
      // a strap across the row
      g.fillStyle = '#7d8086'
      g.fillRect(0, y + h / 2 - 8, W, 16)
      g.fillStyle = '#c9a73a'
      g.fillRect(W / 2 - 14, y + h / 2 - 10, 28, 20)
      y += h
    }
  },
  system: (g, e, W, H, r) => {
    // avionics / ECLSS racks: grey panels, rows of circuit breakers, connectors, a vent grille, warning labels
    g.fillStyle = '#c4c8c9'
    g.fillRect(0, 0, W, H)
    systemRows(g, e, W, H, r, 20)
    // the yellow/black caution label the system racks carry
    g.fillStyle = '#f2c12e'
    g.fillRect(W - 150, H - 60, 120, 30)
    g.fillStyle = '#222'
    g.fillRect(W - 140, H - 52, 100, 4)
  },
  glovebox: (g, e, W, H, r) => {
    // a glovebox rack (MSG-like): a work volume window across the middle with two glove ports, controls below
    PAINT.express(g, e, W, H, r)
    const y = 300
    panel(g, 16, y, W - 32, 420, '#d0d4d4')
    g.fillStyle = 'rgba(150,190,210,0.55)'
    g.fillRect(40, y + 30, W - 80, 250)
    g.strokeStyle = '#596067'
    g.lineWidth = 6
    g.strokeRect(40, y + 30, W - 80, 250)
    for (const x of [W * 0.3, W * 0.7]) {
      g.fillStyle = '#2a2d31'
      g.beginPath()
      g.arc(x, y + 340, 48, 0, 7)
      g.fill()
      g.fillStyle = '#5a5f66'
      g.beginPath()
      g.arc(x, y + 340, 34, 0, 7)
      g.fill()
    }
    screen(g, e, W - 160, y + 300, 120, 80, r)
  },
  lab: (g, e, W, H, r) => {
    // a facility rack (furnace / combustion / fluids-like): a large round access door, a display and status lights,
    // system panels below
    g.fillStyle = '#cdd1d2'
    g.fillRect(0, 0, W, H)
    panel(g, 20, 20, W - 40, 340, '#e3e6e6')
    g.fillStyle = '#9aa0a5'
    g.beginPath()
    g.arc(W / 2, 200, 120, 0, 7)
    g.fill()
    g.fillStyle = '#c9cdd0'
    g.beginPath()
    g.arc(W / 2, 200, 100, 0, 7)
    g.fill()
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      screw(g, W / 2 + Math.cos(a) * 110, 200 + Math.sin(a) * 110)
    }
    handle(g, W / 2 - 50, 300, 100)
    panel(g, 20, 380, W - 40, 300, '#bfc4c6')
    screen(g, e, 50, 410, 160, 110, r)
    for (let i = 0; i < 6; i++) led(g, e, 250 + i * 30, 420, i % 3 ? '#3cff6a' : '#ffb020')
    label(g, 250, 450, 180, 22, r)
    systemRows(g, e, W, H, r, 700)
  },
  crewq: (g, e, W, H, r) => {
    // a crew quarter's door: white fabric over the rack-sized cabin, a zip all round, a name card, family photos,
    // a small fan grille, a reading light glow at the top
    g.fillStyle = '#e9e9e4'
    g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(0,0,0,0.05)'
    for (let i = 0; i < 60; i++) g.fillRect(0, i * 17, W, 1)
    g.strokeStyle = '#7d8086'
    g.lineWidth = 5
    rrect(g, 30, 30, W - 60, H - 60, 24)
    g.stroke()
    label(g, W / 2 - 80, 120, 160, 40, r)
    for (let i = 0; i < 5; i++) {
      const x = 70 + r() * (W - 200)
      const y = 260 + r() * 400
      g.save()
      g.translate(x, y)
      g.rotate((r() - 0.5) * 0.3)
      g.fillStyle = '#fafafa'
      g.fillRect(-4, -4, 98, 74)
      const hue = (r() * 360) | 0
      g.fillStyle = `hsl(${hue},45%,${45 + r() * 20}%)`
      g.fillRect(0, 0, 90, 66)
      g.fillStyle = `hsl(${(hue + 120) % 360},40%,70%)`
      g.fillRect(0, 40, 90, 26)
      g.restore()
    }
    g.fillStyle = '#9ba0a5'
    for (let i = 0; i < 8; i++) g.fillRect(W / 2 - 70, H - 260 + i * 12, 140, 5)
    velcro(g, 60, H - 160, 80, 60)
    velcro(g, W - 140, H - 160, 80, 60)
  },
  white: (g, e, W, H, r) => {
    // a plain closeout panel (white, a few labels and handrail sockets)
    g.fillStyle = '#e6e8e6'
    g.fillRect(0, 0, W, H)
    for (let y = 0; y < H; y += 256) panel(g, 10, y + 8, W - 20, 240, '#eceeec')
    for (let i = 0; i < 3; i++) label(g, 40 + r() * 200, 40 + r() * (H - 100), 90, 20, r)
  },
}

/** the painted face of one ISPR-size rack: {map, emissiveMap} or null without a DOM */
export function rackTex(kind, seed = 1) {
  if (!DOM) return null
  const key = `${kind}:${seed}`
  if (cache.has(key)) return cache.get(key)
  const c = canvas(512, 1024)
  const ce = canvas(512, 1024)
  const g = c.getContext('2d')
  const e = ce.getContext('2d')
  e.fillStyle = '#000'
  e.fillRect(0, 0, 512, 1024)
  ;(PAINT[kind] ?? PAINT.white)(g, e, 512, 1024, rng(seed))
  const out = {map: tex(c), emissiveMap: tex(ce)}
  cache.set(key, out)
  return out
}

/**
 * A wall that is not a rack: 'standoff' (white US closeout with blue/grey strips), 'russian' (the cream and pale olive
 * panels of the Russian segment, with cabinet doors and handrails), 'floor' (the deck of a Russian module: grey-blue
 * carpet-like panels), 'cbm' (the hatch ring area). wM x hM metres; repeats in u every wM metres.
 */
export function wallTex(kind, seed = 1, wM = 2, hM = 2) {
  if (!DOM) return null
  const key = `w:${kind}:${seed}:${wM}:${hM}`
  if (cache.has(key)) return cache.get(key)
  const W = Math.min(1024, Math.round(wM * 220))
  const H = Math.min(1024, Math.round(hM * 220))
  const c = canvas(W, H)
  const g = c.getContext('2d')
  const r = rng(seed)
  if (kind === 'russian') {
    g.fillStyle = '#d7d2bf'
    g.fillRect(0, 0, W, H)
    // the pale olive panel bands, the cabinet doors with their recessed handles, labels in Cyrillic-looking blocks
    const n = Math.max(2, Math.round(wM / 0.6))
    for (let i = 0; i < n; i++) {
      const x = (i * W) / n
      const w = W / n
      const tone = r() < 0.45 ? '#bfc2a6' : '#ddd8c6'
      panel(g, x + 4, 10, w - 8, H - 20, tone, 'rgba(60,55,40,0.35)', 6)
      if (r() < 0.5) handle(g, x + w / 2 - 25, H / 2, 50)
      if (r() < 0.7) label(g, x + 12, 24, Math.min(80, w - 24), 16, r)
      if (r() < 0.3) velcro(g, x + 14, H - 80, w - 28, 30)
    }
  } else if (kind === 'floor') {
    g.fillStyle = '#7d8790'
    g.fillRect(0, 0, W, H)
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? 255 : 0},${r() < 0.5 ? 255 : 0},255,0.04)`
      g.fillRect(r() * W, r() * H, 3, 3)
    }
    for (let x = 0; x < W; x += W / Math.max(1, Math.round(wM / 0.5))) {
      g.fillStyle = 'rgba(0,0,0,0.25)'
      g.fillRect(x, 0, 2, H)
    }
  } else {
    // the US standoffs between racks: white closeouts with the long LED light housings and the blue handrails
    g.fillStyle = '#e8eae8'
    g.fillRect(0, 0, W, H)
    for (let y = 0; y < H; y += H / Math.max(1, Math.round(hM / 1.0))) {
      g.fillStyle = 'rgba(0,0,0,0.12)'
      g.fillRect(0, y, W, 2)
    }
    for (let i = 0; i < 6; i++) label(g, r() * (W - 80), r() * (H - 30), 70, 16, r)
  }
  const t = tex(c)
  t.wrapS = T.RepeatWrapping
  t.wrapT = T.RepeatWrapping
  cache.set(key, t)
  return t
}

export const RACK_KINDS = Object.keys(PAINT)
