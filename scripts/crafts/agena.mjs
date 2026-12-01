// Agena D Target Vehicle (GATV-5003, the Gemini 8 docking target, March 1966); shared by Antrosphere and the teardown
// pages (browser-safe: three.js only). Metres; +y forward along the axis, y = 0 at the main nozzle exit. Numbers and tags:
// scripts/crafts/AGENA-FACTS.md ([S] sourced, [D] derived, [E] read off a photo, [M] MODEL).
//  - aft rack (0.80-2.18): the open equipment rack round the Bell 8247: two SPS modules (Unit I 16 lbf + Unit II 200 lbf,
//    aft-firing) on opposite sides (+-x), three 2200 in3 nitrogen spheres (two on a gold truss on top), two cold-gas valve
//    clusters on +-z, foil-wrapped boxes [S/E]; the 45:1 bell (exit 0.79 m) sticks out 0.8 m [D/E];
//  - white aft fairing cone (2.18-2.83), the bare aluminium integral tank skin (2.83-5.25) with two wiring fairings; inside,
//    one tank 3.279 m long with hemispherical ends, UDMH forward, IRFNA aft, the common bulkhead bulging aft [S];
//  - forward section + auxiliary rack (5.25-6.73): white paint / polished aluminium / striped thermal panels, the flag [E];
//  - TDA (6.73-7.93): the adapter (status display panel on top, acquisition and approach lights, spiral antennas, the
//    L-band dipole on its 2.1 m boom), seven dampers, the dark docking cone with the V notch and index-bar slot at -z,
//    three latch hooks and three discharge fingers inside [S/M].
// Frame: the notch, the status panel and the boom are on -z ("top" in the photos); SPS modules on +-x.
// buildAgena(opts) -> {root, groups, anchors, mat, pivots, lamps, setLights, setStatus, setBoom, setRigid, dockTransform,
// dockGemini, gemini}. opts: shroud (false), lights (true), boom (0..1, 1), rigid (false), fill (0.25), docked (false: true
// builds buildGemini({flight:'6'}) and docks it rigidized), coneColor, finish.
import * as T from 'three'
import { finish, markPivot, markCutaway, pivot, metresTex, paintPanelTex, foilTex } from './finish.mjs'
import { tilePair, tileTextures, OWN_RELIEF, applyOwnRelief, drawText, drawFlag } from './mercury.mjs'
import { buildGemini, TG } from './titan-gemini.mjs'

export const AG = {
  L: 7.93, r: 0.762,
  rack: [0.8, 2.18], rRack: 0.48, // aft rack (longerons at rRack) [E/M]
  aftCone: [2.18, 2.83], rCone0: 0.5, // white aft fairing [E]
  skin: [2.83, 5.25], // tank skin [E]
  tank: { aft: 2.3, len: 3.279, R: 0.752, Lf: 0.229 }, // [S len, D Lf]
  fwd: [5.25, 6.28], aux: [6.28, 6.73], tda: [6.73, 7.28], // [E, S aux 17.5 in]
  cone: { base: 7.38, mouth: 7.93, rIn0: 0.4, rIn1: 0.737, rOut0: 0.62, rOut1: 0.752, notch: 0.15, notchHalf: 0.2, slot: 0.06, slotHalf: 0.034 },
  rigid: 0.06, // cone travel [M]
  pps: { rt: 0.059, re: 0.397, rRegen: 0.216, throat: 1.03, chamberTop: 1.5, gimbal: 1.62 }, // [D]
  sps: { y: [1.0, 2.0], r: [0.5, 0.7], half: 0.7 }, // [M]
  n2: 0.205, // nitrogen sphere radius [D from 2200 in3]
  boom: 2.1, // [S SI]
  shroud: { base: 7.12, cyl: 0.597, R: 0.826, Rn: 0.1524, half: 16.7, len: 2.972 }, // [S/D/M]
}
const PI = Math.PI
const Yv = new T.Vector3(0, 1, 0)
const hasDOM = () => typeof document !== 'undefined'
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647)
const lathe = (pts, seg = 96, p0 = 0, pl = PI * 2) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg, p0, pl)
const P = (r, phi, y) => new T.Vector3(r * Math.sin(phi), y, r * Math.cos(phi)) // lathe convention: phi 0 = +z, pi/2 = +x
const TOP = PI // -z

// ------------------------------------------------------------ canvases at a physical scale
function cnv(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }
/** a channel-1 data texture (metalness/roughness) from a canvas */
function dataTex(c, tile) { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; return metresTex(t, tile) }
/** a colour texture on uv0 (decal-like parts: dials, labels) */
function uvTex(W, H, draw) {
  if (!hasDOM()) return null
  const c = cnv(W, H); draw(c.getContext('2d'), W, H)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  return t
}
/**
 * A full surface drawn in one tile (tw x th metres): colour + height (tilePair) + metalness + roughness canvases. draw(g, h,
 * m, W, H, k) paints all four; k = pixels per metre along u and v. Returns {map, normal, metal, rough} (nulls without a DOM).
 */
function skinSet(W, H, tw, th, draw) {
  if (!hasDOM()) return { map: null, normal: null, metal: null, rough: null }
  const mc = cnv(W, H), rc = cnv(W, H)
  const m = mc.getContext('2d'), r = rc.getContext('2d')
  const pair = tilePair(W, H, (g, h) => draw(g, h, m, r, W, H, { u: W / tw, v: H / th }))
  const tt = tileTextures(pair, tw, th, 0.0012)
  return { map: tt.map, normal: tt.normal, metal: dataTex(mc, [tw, th]), rough: dataTex(rc, [tw, th]) }
}
const rivetRow = (g, h, x0, x1, y, pitch, rad, col = 'rgba(40,42,46,0.55)') => {
  for (let x = x0; x <= x1; x += pitch) {
    g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x - rad * 0.3, y - rad * 0.3, rad * 0.45, 0, 7); g.fill()
    h.fillStyle = 'rgb(205,205,205)'; h.beginPath(); h.arc(x, y, rad, 0, 7); h.fill()
  }
}
const rivetCol = (g, h, x, y0, y1, pitch, rad) => { for (let y = y0; y <= y1; y += pitch) rivetRow(g, h, x, x, y, 1, rad) }
/** polished aluminium: bright, faint brushing and a mirror-like tone wash */
function polish(g, x, y, w, h, R, k = 1) {
  const gr = g.createLinearGradient(x, y, x + w * 0.4, y + h)
  gr.addColorStop(0, `rgb(${206 * k | 0},${210 * k | 0},${214 * k | 0})`); gr.addColorStop(0.5, `rgb(${168 * k | 0},${172 * k | 0},${178 * k | 0})`); gr.addColorStop(1, `rgb(${196 * k | 0},${200 * k | 0},${205 * k | 0})`)
  g.fillStyle = gr; g.fillRect(x, y, w, h)
  for (let i = 0; i < w * h / 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '60,64,70'},${0.03 + 0.05 * R()})`; g.fillRect(x + R() * w, y + R() * h, 30 + R() * 140, 1) }
}
const paintFill = (g, x, y, w, h, R, base = [234, 233, 227]) => {
  const t = 0.97 + 0.05 * R()
  g.fillStyle = `rgb(${base[0] * t | 0},${base[1] * t | 0},${base[2] * t | 0})`; g.fillRect(x, y, w, h)
  for (let i = 0; i < w * h / 4000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '110,108,100'},${0.02 + 0.03 * R()})`; g.fillRect(x + R() * w, y + R() * h, 2 + R() * 18, 10 + R() * 60) }
}
/** black-and-white thermal stripes (louvre look) across a panel; pitch/bar in metres */
const stripes = (g, m, r, x, y, w, h, kv, pitch = 0.025, bar = 0.012) => {
  for (let yy = y + pitch * kv * 0.5; yy < y + h - bar * kv; yy += pitch * kv) {
    g.fillStyle = '#141518'; g.fillRect(x + 4, yy, w - 8, bar * kv)
    m.fillStyle = '#000'; m.fillRect(x + 4, yy, w - 8, bar * kv)
    r.fillStyle = 'rgb(150,150,150)'; r.fillRect(x + 4, yy, w - 8, bar * kv)
  }
}

export const AGENA_MAT = (opts = {}) => {
  const std = (name, color, roughness, metalness = 0, extra = {}, kind) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    if (kind !== undefined) m.userData.kind = kind
    return m
  }
  const withMaps = (name, set, fallback, roughness, metalness, kind, extra = {}) => {
    const m = std(name, set.map ? 0xffffff : fallback, roughness, metalness, { map: set.map, metalnessMap: set.metal, roughnessMap: set.rough, ...extra }, kind)
    if (set.normal) OWN_RELIEF.set(m, set.normal)
    return m
  }
  const C = 2 * PI * AG.r
  // ---- tank: bare aluminium, eight milled skin bays round, a weld seam per bay, circumferential welds every 1.2 m
  const tank = skinSet(1024, 2048, C / 8, 1.2, (g, h, m, r, W, H, k) => {
    const R = rng(31)
    g.fillStyle = '#aeb3b8'; g.fillRect(0, 0, W, H)
    m.fillStyle = 'rgb(225,225,225)'; m.fillRect(0, 0, W, H)
    r.fillStyle = 'rgb(105,105,105)'; r.fillRect(0, 0, W, H)
    // long bands of slightly different sheen (the chem-milled pockets read as bright/dark strips in the photos)
    for (const [x0, x1, c] of [[0.08, 0.42, 'rgba(255,255,255,0.10)'], [0.55, 0.92, 'rgba(40,44,50,0.10)']]) { g.fillStyle = c; g.fillRect(x0 * W, 0, (x1 - x0) * W, H) }
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '60,64,70'},${0.02 + 0.04 * R()})`; g.fillRect(R() * W, R() * H, 1 + R(), 40 + R() * 400) }
    for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * H, rr = 20 + R() * 120; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(120,112,98,${0.04 + 0.05 * R()})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr) }
    // longitudinal weld (bead + heat tint), the land between pockets (raised), a circumferential weld
    const xw = W * 0.5
    g.fillStyle = 'rgba(85,88,92,0.6)'; g.fillRect(xw - 4, 0, 8, H); g.fillStyle = 'rgba(235,238,240,0.45)'; g.fillRect(xw + 4, 0, 2, H)
    h.fillStyle = 'rgb(175,175,175)'; h.fillRect(xw - 4, 0, 8, H)
    for (const x of [0.06 * W, 0.94 * W]) { g.fillStyle = 'rgba(80,84,90,0.22)'; g.fillRect(x - 1, 0, 2, H); h.fillStyle = 'rgb(150,150,150)'; h.fillRect(x - 20, 0, 40, H) }
    g.fillStyle = 'rgba(80,82,86,0.55)'; g.fillRect(0, 0, W, 6); g.fillStyle = 'rgba(230,232,235,0.35)'; g.fillRect(0, 6, W, 2)
    h.fillStyle = 'rgb(175,175,175)'; h.fillRect(0, 0, W, 6)
  })
  // ---- forward section + auxiliary rack, one wrap (5.25-6.73): panels of white paint, polished aluminium, thermal stripes,
  //      a gold and a black patch, the flag near the top; rivet rows on every seam; access doors on the aux rack
  const fwdH = AG.aux[1] - AG.fwd[0]
  const fwd = skinSet(3072, Math.round(3072 * fwdH / C), C, fwdH, (g, h, m, r, W, H, k) => {
    const R = rng(77)
    const yOf = (y) => H - (y - AG.fwd[0]) * k.v // canvas row of a station
    const cols = 16, cw = W / cols
    const rows = [[AG.fwd[0], 5.62], [5.62, AG.fwd[1]], [AG.fwd[1], AG.aux[1]]]
    // type per cell: 0 white, 1 polished, 2 white+stripes, 3 polished+stripes; the top (-z, u = 0.5) side as in [P8]
    const plan = [
      [0, 2, 0, 0, 1, 0, 2, 0, 0, 3, 0, 0, 1, 0, 2, 0],
      [0, 0, 1, 2, 0, 0, 2, 0, 1, 0, 0, 2, 0, 0, 3, 0],
      [1, 1, 0, 1, 1, 2, 1, 1, 0, 1, 1, 2, 1, 1, 0, 1],
    ]
    rows.forEach(([y0, y1], j) => {
      const top = yOf(y1), hh = yOf(y0) - top
      for (let i = 0; i < cols; i++) {
        const x = i * cw, t = plan[j][i]
        if (t === 1 || t === 3) { polish(g, x, top, cw, hh, R); m.fillStyle = '#fff'; m.fillRect(x, top, cw, hh); r.fillStyle = 'rgb(96,96,96)'; r.fillRect(x, top, cw, hh) }
        else { paintFill(g, x, top, cw, hh, R); m.fillStyle = '#000'; m.fillRect(x, top, cw, hh); r.fillStyle = 'rgb(140,140,140)'; r.fillRect(x, top, cw, hh) }
        if (t >= 2) stripes(g, m, r, x + cw * 0.12, top + hh * 0.1, cw * 0.76, hh * 0.8, k.v)
        // seams: vertical every column, horizontal per row; rivets both sides
        g.fillStyle = 'rgba(30,30,32,0.55)'; g.fillRect(x - 1.5, top, 3, hh); h.fillStyle = 'rgb(60,60,60)'; h.fillRect(x - 1.5, top, 3, hh)
        rivetCol(g, h, x + 0.012 * k.u, top + 6, top + hh - 6, 0.04 * k.v, 0.0035 * k.u)
        rivetCol(g, h, x - 0.012 * k.u, top + 6, top + hh - 6, 0.04 * k.v, 0.0035 * k.u)
      }
      g.fillStyle = 'rgba(30,30,32,0.6)'; g.fillRect(0, top - 2, W, 4); h.fillStyle = 'rgb(55,55,55)'; h.fillRect(0, top - 2, W, 4)
      rivetRow(g, h, 4, W, top + 0.014 * k.v, 0.035 * k.u, 0.0035 * k.u)
      rivetRow(g, h, 4, W, top + hh - 0.014 * k.v, 0.035 * k.u, 0.0035 * k.u)
    })
    // aux rack access doors (rounded rectangles with screw rows) on four sides
    for (const u of [0.12, 0.37, 0.62, 0.87]) {
      const x = u * W, top = yOf(AG.aux[1] - 0.08), dw = 0.42 * k.u, dh = (0.445 - 0.16) * k.v
      g.strokeStyle = 'rgba(25,25,28,0.7)'; g.lineWidth = 3; g.strokeRect(x - dw / 2, top, dw, dh)
      h.strokeStyle = 'rgb(70,70,70)'; h.lineWidth = 3; h.strokeRect(x - dw / 2, top, dw, dh)
      for (let s = 0; s < 1; s += 0.08) for (const [sx, sy] of [[x - dw / 2 + s * dw, top + 8], [x - dw / 2 + s * dw, top + dh - 8]]) rivetRow(g, h, sx, sx, sy, 1, 0.004 * k.u, 'rgba(20,20,22,0.7)')
    }
    // the flag (paint) on the top (-z) side of the forward section; a gold square and a black square nearby [P8, P10]
    const fx = 0.5 * W, fy = yOf(6.12), fw = 0.42 * k.u, fh = 0.22 * k.v
    m.fillStyle = '#000'; m.fillRect(fx - fw / 2 - 6, fy - 6, fw + 12, fh + 12); r.fillStyle = 'rgb(130,130,130)'; r.fillRect(fx - fw / 2 - 6, fy - 6, fw + 12, fh + 12)
    drawFlag(g, fx - fw / 2, fy, fw, fh)
    const sq = (u, y, s, col, metal, rough) => { const x = u * W, yy = yOf(y), w = s * k.u, hh = s * k.v; g.fillStyle = col; g.fillRect(x - w / 2, yy, w, hh); m.fillStyle = metal; m.fillRect(x - w / 2, yy, w, hh); r.fillStyle = rough; r.fillRect(x - w / 2, yy, w, hh) }
    sq(0.42, 5.9, 0.24, '#b8913c', '#fff', 'rgb(70,70,70)')
    sq(0.585, 5.6, 0.2, '#16171a', '#000', 'rgb(110,110,110)')
    sq(0.66, 5.95, 0.12, '#16171a', '#000', 'rgb(110,110,110)')
    // grime: a faint wash
    for (let i = 0; i < 60; i++) { const x = R() * W, y = R() * H, rr = 30 + R() * 120; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(110,104,92,${0.02 + 0.03 * R()})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr) }
  })
  // ---- TDA adapter: polished aluminium, rivet rings, a white panel at +z, vertical seams every 0.6 m
  const tdaH = AG.tda[1] - AG.tda[0]
  const tdaS = skinSet(3072, Math.round(3072 * tdaH / C), C, tdaH, (g, h, m, r, W, H, k) => {
    const R = rng(91)
    polish(g, 0, 0, W, H, R, 1.02); m.fillStyle = '#fff'; m.fillRect(0, 0, W, H); r.fillStyle = 'rgb(96,96,96)'; r.fillRect(0, 0, W, H)
    const n = 8
    for (let i = 0; i < n; i++) {
      const x = i * W / n
      g.fillStyle = 'rgba(30,30,32,0.5)'; g.fillRect(x - 1.5, 0, 3, H); h.fillStyle = 'rgb(60,60,60)'; h.fillRect(x - 1.5, 0, 3, H)
      rivetCol(g, h, x + 0.012 * k.u, 10, H - 10, 0.035 * k.v, 0.0035 * k.u)
    }
    for (const y of [0.02, 0.05, H / k.v - 0.05, H / k.v - 0.02]) rivetRow(g, h, 3, W, y * k.v, 0.03 * k.u, 0.0035 * k.u)
    // a white panel (+z, u = 0.05..0.12) and a small white door on the -x side
    for (const [u0, u1, y0, y1] of [[0.03, 0.11, 0.1, 0.45], [0.71, 0.75, 0.15, 0.4]]) {
      const x = u0 * W, w = (u1 - u0) * W, top = H - y1 * k.v, hh = (y1 - y0) * k.v
      paintFill(g, x, top, w, hh, R); m.fillStyle = '#000'; m.fillRect(x, top, w, hh); r.fillStyle = 'rgb(140,140,140)'; r.fillRect(x, top, w, hh)
      g.strokeStyle = 'rgba(30,30,32,0.6)'; g.lineWidth = 3; g.strokeRect(x, top, w, hh)
      rivetRow(g, h, x + 8, x + w - 8, top + 8, 0.03 * k.u, 0.0035 * k.u); rivetRow(g, h, x + 8, x + w - 8, top + hh - 8, 0.03 * k.u, 0.0035 * k.u)
    }
  })
  // ---- SPS module skin: polished aluminium with two rows of black slots (radiator pattern) per 0.25 m [P10]
  const spsS = skinSet(512, 512, 0.25, 0.25, (g, h, m, r, W, H, k) => {
    const R = rng(13)
    polish(g, 0, 0, W, H, R, 1.04); m.fillStyle = '#fff'; m.fillRect(0, 0, W, H); r.fillStyle = 'rgb(75,75,75)'; r.fillRect(0, 0, W, H)
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
      const x = (i + 0.5) / 6 * W - 0.006 * k.u, y = row * H / 2 + 0.02 * k.v, w = 0.012 * k.u, hh = 0.085 * k.v
      g.fillStyle = '#101113'; g.fillRect(x, y, w, hh); m.fillStyle = '#000'; m.fillRect(x, y, w, hh); r.fillStyle = 'rgb(160,160,160)'; r.fillRect(x, y, w, hh)
      h.fillStyle = 'rgb(70,70,70)'; h.fillRect(x, y, w, hh)
    }
    g.fillStyle = 'rgba(30,30,32,0.5)'; g.fillRect(0, 0, W, 3); rivetRow(g, h, 6, W, 10, 0.03 * k.u, 0.003 * k.u)
  })
  // ---- nozzle extension: radiation-cooled titanium, dark grey-green oxide with a grid of stiffening ribs [P10]
  const nozS = skinSet(512, 512, 0.16, 0.16, (g, h, m, r, W, H, k) => {
    const R = rng(5)
    g.fillStyle = '#3a4440'; g.fillRect(0, 0, W, H); m.fillStyle = 'rgb(170,170,170)'; m.fillRect(0, 0, W, H); r.fillStyle = 'rgb(120,120,120)'; r.fillRect(0, 0, W, H)
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '120,140,130' : '20,24,22'},${0.05 + 0.08 * R()})`; g.fillRect(R() * W, R() * H, 4 + R() * 30, 2 + R() * 8) }
    const rib = 0.006 * k.u
    for (const x of [0, W / 2]) { g.fillStyle = '#6d7570'; g.fillRect(x - rib / 2, 0, rib, H); h.fillStyle = 'rgb(220,220,220)'; h.fillRect(x - rib / 2, 0, rib, H); r.fillStyle = 'rgb(90,90,90)'; r.fillRect(x - rib / 2, 0, rib, H) }
    for (const y of [0, H / 2]) { g.fillStyle = '#6d7570'; g.fillRect(0, y - rib / 2, W, rib); h.fillStyle = 'rgb(220,220,220)'; h.fillRect(0, y - rib / 2, W, rib) }
  })
  // ---- regeneratively cooled chamber: brazed tubes (≈12 mm) along the axis
  const tubeS = skinSet(512, 256, 0.24, 0.12, (g, h, m, r, W, H, k) => {
    g.fillStyle = '#5b5550'; g.fillRect(0, 0, W, H); m.fillStyle = 'rgb(210,210,210)'; m.fillRect(0, 0, W, H); r.fillStyle = 'rgb(95,95,95)'; r.fillRect(0, 0, W, H)
    const n = 20, tw = W / n
    for (let i = 0; i < n; i++) {
      const x = i * tw, gh = h.createLinearGradient(x, 0, x + tw, 0)
      gh.addColorStop(0, 'rgb(60,60,60)'); gh.addColorStop(0.5, 'rgb(230,230,230)'); gh.addColorStop(1, 'rgb(60,60,60)')
      h.fillStyle = gh; h.fillRect(x, 0, tw, H)
      const gc = g.createLinearGradient(x, 0, x + tw, 0)
      gc.addColorStop(0, 'rgba(0,0,0,0.35)'); gc.addColorStop(0.45, 'rgba(255,240,220,0.18)'); gc.addColorStop(1, 'rgba(0,0,0,0.35)')
      g.fillStyle = gc; g.fillRect(x, 0, tw, H)
    }
  })
  // ---- spiral antenna face: a two-arm Archimedean spiral on a white dielectric disc (one tile = the 0.13 m face)
  const spiral = skinSet(512, 512, 0.13, 0.13, (g, h, m, r, W, H) => {
    g.fillStyle = '#e4e1d6'; g.fillRect(0, 0, W, H); m.fillStyle = '#000'; m.fillRect(0, 0, W, H); r.fillStyle = 'rgb(150,150,150)'; r.fillRect(0, 0, W, H)
    for (const a0 of [0, PI]) {
      g.strokeStyle = '#b68a3c'; g.lineWidth = 7; m.strokeStyle = '#fff'; m.lineWidth = 7
      g.beginPath(); m.beginPath()
      for (let t = 0; t < 7 * PI; t += 0.05) { const rr = 6 + t * 10.5, x = W / 2 + rr * Math.cos(t + a0), y = H / 2 + rr * Math.sin(t + a0); if (t === 0) { g.moveTo(x, y); m.moveTo(x, y) } else { g.lineTo(x, y); m.lineTo(x, y) } }
      g.stroke(); m.stroke()
    }
  })
  const wrapFoil = foilTex({ base: '#b9bec4', seed: 23, tileM: 0.7 })
  const goldFoil = foilTex({ base: '#c99b3d', seed: 9, tileM: 0.6 })
  const aftPaint = paintPanelTex({ base: '#e7e5de', panelW: 0.62, panelH: 0.65, rivetPitch: 0.04, grime: 0.25, streaks: 0.2, seed: 41, tileM: 1.3 })
  const coneBase = opts.coneColor ?? '#232427'
  const conePaint = paintPanelTex({ base: coneBase, panelW: 0.4, panelH: 0.55, rivetPitch: 0.035, grime: 0.2, streaks: 0.1, seed: 43, tileM: 0.8, seam: 0.8 })
  const coneIn = paintPanelTex({ base: coneBase, panelW: 0.3, panelH: 0.55, rivets: false, grime: 0.35, streaks: 0, seed: 47, tileM: 0.6, seam: 0.5 })
  const shroudPaint = paintPanelTex({ base: '#ecebe5', panelW: 1.3, panelH: 1.5, rivetPitch: 0.05, grime: 0.15, streaks: 0.1, seed: 53, tileM: 2.6 })
  const fairingT = (() => {
    if (!hasDOM()) return null
    const c = cnv(512, 512), g = c.getContext('2d')
    g.fillStyle = '#e8e6df'; g.fillRect(0, 0, 512, 512)
    g.fillStyle = '#121315'; g.fillRect(156, 156, 200, 200) // one 0.08 m black square per 0.2 m [P8]
    return metresTex(new T.CanvasTexture(c), [0.2, 0.2])
  })()
  if (fairingT) fairingT.colorSpace = T.SRGBColorSpace
  const lampMat = (name, col) => std(name, col, 0.25, 0, { emissive: col, emissiveIntensity: 0 }, null)
  return {
    tank: withMaps('Tank skin (bare aluminium)', tank, 0xaeb3b8, 1, 1, 'brushed'),
    fwd: withMaps('Forward section skin (white paint, polished aluminium, thermal stripes)', fwd, 0xd8d8d4, 1, 1, 'paint'),
    tda: withMaps('TDA adapter skin (polished aluminium)', tdaS, 0xc4c8cc, 1, 1, 'brushed'),
    sps: withMaps('SPS module skin (polished aluminium, black slots)', spsS, 0xc4c8cc, 1, 1, 'brushed'),
    nozzleExt: withMaps('Nozzle extension (radiation-cooled titanium)', nozS, 0x3a4440, 1, 1, 'brushed', { side: T.FrontSide }),
    chamber: withMaps('Thrust chamber (regeneratively cooled tubes)', tubeS, 0x5b5550, 1, 1, 'brushed'),
    spiral: withMaps('L-band spiral antenna face (dielectric disc)', spiral, 0xe4e1d6, 1, 1, 'paint'),
    aftCone: std('Aft fairing cone (white paint)', aftPaint ? 0xffffff : 0xe7e5de, 0.55, 0.05, { map: aftPaint }, 'paint'),
    cone: std('Docking cone outer skin (black paint)', conePaint ? 0xffffff : coneBase, 0.6, 0.15, { map: conePaint }, 'paint'),
    coneIn: std('Docking cone inner skin (dry-film lubricant)', coneIn ? 0xffffff : coneBase, 0.75, 0.1, { map: coneIn, side: T.DoubleSide }, 'paint'),
    lip: std('Docking cone leading-edge ring (polished aluminium)', 0xd2d5d8, 0.18, 1.0, {}, 'brushed'),
    fairing: std('Tank wiring fairing (white paint, black thermal squares)', fairingT ? 0xffffff : 0xe8e6df, 0.5, 0.05, { map: fairingT }, 'paint'),
    ring: std('Joint ring (magnesium, grey paint)', 0x8e9296, 0.45, 0.6, {}, 'brushed'),
    al: std('Structure (bare aluminium)', 0xaab0b5, 0.35, 0.85, {}, 'brushed'),
    truss: std('Aft rack truss (gold anodised aluminium)', 0xb8963f, 0.32, 0.85, {}, 'brushed'),
    sphere: std('Nitrogen sphere (polished titanium)', 0xc7c9cc, 0.12, 1.0, {}, 'brushed'),
    foil: std('Equipment thermal wrap (aluminised foil)', wrapFoil ? 0xffffff : 0xb9bec4, 0.3, 0.9, { map: wrapFoil }, 'foil'),
    goldFoil: std('Equipment thermal wrap (gold foil)', goldFoil ? 0xffffff : 0xc99b3d, 0.3, 0.9, { map: goldFoil }, 'foil'),
    box: std('Equipment box (black paint)', 0x232426, 0.6, 0.2, {}, 'paint'),
    steel: std('Fittings (stainless steel)', 0x9ea2a6, 0.3, 0.9, {}, 'brushed'),
    engine: std('Engine hardware (stainless steel)', 0x7d8084, 0.38, 0.85, {}, 'brushed'),
    soot: std('Nozzle inside (soot on titanium)', 0x2a2826, 0.7, 0.5, { side: T.DoubleSide }, 'paint'),
    damper: std('Hydraulic damper (anodised aluminium)', 0x8b8f95, 0.35, 0.8, {}, 'brushed'),
    red: std('Latch and lever parts (red anodised)', 0xa3271f, 0.45, 0.4, {}, 'paint'),
    becu: std('Discharge finger (beryllium copper)', 0xc08a52, 0.3, 1.0, {}, 'brushed'),
    white: std('Antenna radome (white paint)', 0xeeede6, 0.5, 0.0, {}, 'paint'),
    whip: std('Antenna whip (stainless steel)', 0xc5c8cb, 0.25, 0.95, {}, 'brushed'),
    panel: std('Status display panel (black paint)', 0x17181a, 0.55, 0.2, {}, 'paint'),
    glass: std('Display glass', 0x0d1418, 0.06, 0.3, { transparent: true, opacity: 0.35 }, null),
    lens: std('Light lens (clear)', 0xdfe6ea, 0.08, 0.1, { emissive: 0xffffff, emissiveIntensity: 0 }, null),
    inside: std('Tank inner wall (aluminium)', 0x9ea3a6, 0.5, 0.6, { side: T.DoubleSide }, 'brushed'),
    dome: std('Tank bulkhead (aluminium)', 0xb5babd, 0.4, 0.7, { side: T.DoubleSide }, 'brushed'),
    fuel: std('UDMH (fuel)', 0xe8e2b0, 0.12, 0.0, { transparent: true, opacity: 0.55, side: T.DoubleSide }, null),
    ox: std('IRFNA (oxidizer)', 0xa8401c, 0.12, 0.0, { transparent: true, opacity: 0.6, side: T.DoubleSide }, null),
    shroud: std('Aerodynamic shroud (phenolic fibreglass, white paint)', shroudPaint ? 0xffffff : 0xecebe5, 0.5, 0.0, { map: shroudPaint, side: T.DoubleSide }, 'paint'),
    indexBar: std('Index bar (anodised aluminium)', 0x8f9399, 0.35, 0.8, {}, 'brushed'),
    lamps: {
      green: lampMat('Status lamp (green)', 0x37e06a), red: lampMat('Status lamp (red)', 0xff3324), amber: lampMat('Status lamp (amber)', 0xffa020),
      acq: lampMat('Acquisition light (xenon flash)', 0xf4f6ff), approach: lampMat('Approach light (white)', 0xfff1d6),
      runRed: lampMat('Running light (red)', 0xff2a1a), runGreen: lampMat('Running light (green)', 0x2aff60), runAmber: lampMat('Running light (amber)', 0xffa52a),
    },
  }
}

/** a surface of revolution between per-angle heights yA(phi)..yB(phi) at radius rOf(y); out = normals outward */
function shell(rOf, yA, yB, { segs = 320, rows = 10, out = true } = {}) {
  const pos = [], uv = [], idx = []
  for (let i = 0; i <= segs; i++) {
    const phi = (i / segs) * PI * 2, a = yA(phi), b = yB(phi)
    for (let j = 0; j <= rows; j++) {
      const y = a + (b - a) * (j / rows), r = rOf(y)
      pos.push(r * Math.sin(phi), y, r * Math.cos(phi)); uv.push(i / segs, j / rows)
    }
  }
  const n = rows + 1
  for (let i = 0; i < segs; i++) for (let j = 0; j < rows; j++) {
    const a = i * n + j, b = (i + 1) * n + j, c = i * n + j + 1, d = (i + 1) * n + j + 1
    if (out) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
/** a ring strip at height yOf(phi) from radius r0 to r1 (the cone's leading edge, notch included) */
function lipStrip(yOf, r0, r1, segs = 320) {
  const pos = [], uv = [], idx = []
  for (let i = 0; i <= segs; i++) {
    const phi = (i / segs) * PI * 2, y = yOf(phi)
    pos.push(r0(y) * Math.sin(phi), y, r0(y) * Math.cos(phi), r1(y) * Math.sin(phi), y, r1(y) * Math.cos(phi)); uv.push(i / segs, 0, i / segs, 1)
  }
  for (let i = 0; i < segs; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function buildAgena(opts = {}) {
  const M = opts.mat ?? AGENA_MAT(opts)
  const L = M.lamps
  const R = AG.r
  const root = new T.Group(); root.name = 'Agena D Target Vehicle (GATV-5003)'
  root.userData = { units: 'metres', origin: 'main nozzle exit on the axis', up: '+y (forward)', lengthMetres: AG.L }
  const G = {}
  const grp = (k, name, parent = root) => { const g = new T.Group(); g.name = name; parent.add(g); G[k] = g; return g }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = a.isVector3 ? a : new T.Vector3(...a), B = b.isVector3 ? b : new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Yv, d.normalize()); return m
  }
  /** a mesh placed at p, its local +y along dir */
  const aim = (g, name, geo, mat, p, dir) => { const m = add(g, name, geo, mat); m.position.copy(p); m.quaternion.setFromUnitVectors(Yv, dir.clone().normalize()); return m }
  const anchors = {}
  const anchor = (k, g, p) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.copy(p); g.add(o); anchors[k] = o }
  const pivots = {}
  const radial = (phi) => new T.Vector3(Math.sin(phi), 0, Math.cos(phi))

  // ======================================================================= tank section (2.83-5.25) and the tank inside
  const tk = grp('tank', 'Propellant tank section')
  const [s0, s1] = AG.skin
  add(tk, 'Tank skin (integral, bare aluminium)', lathe([[R, s0], [R, s1]], 160), M.tank)
  add(tk, 'Mating ring (magnesium)', new T.TorusGeometry(R, 0.018, 8, 128).rotateX(PI / 2), M.ring, [0, s0, 0])
  add(tk, 'Tank / forward section joint ring', new T.TorusGeometry(R, 0.012, 8, 128).rotateX(PI / 2), M.ring, [0, s1, 0])
  // the two outside fairings (wiring and plumbing) [S], top and bottom
  for (const phi of [TOP, 0]) {
    const f = add(tk, 'Tank wiring fairing', new T.BoxGeometry(0.16, s1 - s0 - 0.06, 0.05), M.fairing)
    f.position.copy(radial(phi).multiplyScalar(R + 0.025)).setY((s0 + s1) / 2); f.rotation.y = phi
  }
  // inside: the integral tank, hemispherical ends, the common bulkhead (the fuel cell's aft hemisphere, bulging aft) [S]
  const TK = AG.tank, Rt = TK.R
  const yA0 = TK.aft + Rt, yB1 = TK.aft + TK.len - Rt, yc = yB1 - TK.Lf, yTop = TK.aft + TK.len
  const hemi = (yC, dir, r = Rt, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI / 2; return [r * Math.sin(a), yC + dir * r * Math.cos(a)] })
  const cut = (m) => markCutaway(m)
  cut(add(tk, 'Tank inner wall', lathe([[Rt, yA0], [Rt, yB1]], 96), M.inside))
  cut(add(tk, 'Tank aft dome (oxidizer)', lathe(hemi(yA0, -1), 64), M.dome))
  cut(add(tk, 'Tank forward dome (fuel)', lathe(hemi(yB1, 1).reverse(), 64), M.dome))
  cut(add(tk, 'Common bulkhead', lathe(hemi(yc, -1), 64), M.dome))
  // dome skirts: the domes hang off the skin through Y rings at the barrel ends
  cut(add(tk, 'Aft Y-ring', new T.TorusGeometry(Rt + 0.005, 0.012, 6, 96).rotateX(PI / 2), M.ring, [0, yA0, 0]))
  cut(add(tk, 'Forward Y-ring', new T.TorusGeometry(Rt + 0.005, 0.012, 6, 96).rotateX(PI / 2), M.ring, [0, yB1, 0]))
  // propellant settled aft, filled to opts.fill of each cell [M]
  const fill = Math.min(1, Math.max(0.02, opts.fill ?? 0.25))
  const rh = (y) => Math.sqrt(Math.max(0, Rt * Rt - (y - yc) ** 2)) // common bulkhead radius at y (y in yc-Rt..yc)
  const areaOx = (y) => y < yA0 ? PI * (Rt * Rt - (yA0 - y) ** 2) : y < yc - Rt ? PI * Rt * Rt : y < yc ? PI * (Rt * Rt - rh(y) ** 2) : 0
  const areaFu = (y) => y < yc - Rt ? 0 : y < yc ? PI * rh(y) ** 2 : y < yB1 ? PI * Rt * Rt : y < yTop ? PI * (Rt * Rt - (y - yB1) ** 2) : 0
  const levelOf = (area, y0, y1) => {
    const dy = 0.001; let tot = 0
    for (let y = y0; y < y1; y += dy) tot += area(y) * dy
    let acc = 0
    for (let y = y0; y < y1; y += dy) { acc += area(y) * dy; if (acc >= fill * tot) return { y, vol: tot } }
    return { y: y1, vol: tot }
  }
  const lOx = levelOf(areaOx, TK.aft, yc), lFu = levelOf(areaFu, yc - Rt, yTop)
  {
    const r = Rt - 0.004
    const pts = hemi(yA0, -1, r).filter(([, y]) => y <= lOx.y)
    if (lOx.y > yA0) pts.push([r, Math.min(lOx.y, yA0 + 0.0001)])
    pts.push([r, lOx.y])
    if (lOx.y > yc - Rt) { for (let y = lOx.y; y >= yc - Rt; y -= 0.02) pts.push([rh(y) + 0.004, y]); pts.push([0, yc - Rt - 0.004]) } else pts.push([0, lOx.y])
    cut(add(tk, 'IRFNA (oxidizer), settled aft', lathe(pts, 64), M.ox))
    const fp = hemi(yc, -1, Rt - 0.004).reverse().filter(([, y]) => y <= lFu.y)
    fp.unshift([0, yc - Rt + 0.004])
    if (lFu.y > yc) { fp.push([r, Math.min(lFu.y, yB1)]); if (lFu.y > yB1) fp.push([Math.sqrt(Math.max(0, r * r - (lFu.y - yB1) ** 2)), lFu.y]) } else fp.push([rh(lFu.y) - 0.004, lFu.y])
    fp.push([0, lFu.y])
    cut(add(tk, 'UDMH (fuel), settled on the common bulkhead', lathe(fp, 64), M.fuel))
  }
  // lines: oxidizer outlet from the aft dome to the pump, the fuel line runs down the +z fairing [S/M]
  tube(tk, 'Oxidizer feed line', [0, TK.aft + 0.002, 0], [0.2, AG.pps.chamberTop + 0.06, 0], 0.04, M.steel, 12)
  anchor('ox', tk, new T.Vector3(0, (TK.aft + yc - Rt) / 2, Rt))
  anchor('fuel', tk, new T.Vector3(0, (yc + yB1) / 2, Rt))
  anchor('tank', tk, new T.Vector3(0, 4.0, -R))

  // ======================================================================= aft fairing cone (2.18-2.83) and engine mount truss
  const af = grp('aftCone', 'Aft section (engine mounting cone)')
  const [c0, c1] = AG.aftCone
  add(af, 'Aft fairing cone (white)', lathe([[AG.rCone0, c0], [R, c1]], 128), M.aftCone)
  add(af, 'Aft fairing lower ring', new T.TorusGeometry(AG.rCone0, 0.014, 8, 96).rotateX(PI / 2), M.ring, [0, c0, 0])
  // two round access ports (dark) on +x (seen in [P10])
  for (const y of [2.38, 2.6]) {
    const rr = AG.rCone0 + (R - AG.rCone0) * (y - c0) / (c1 - c0)
    aim(af, 'Aft section access port', new T.CylinderGeometry(0.045, 0.05, 0.02, 20), M.box, new T.Vector3(rr + 0.004, y, 0.12), new T.Vector3(1, -(R - AG.rCone0) / (c1 - c0), 0))
  }
  const mountR = 0.26
  for (let k = 0; k < 8; k++) {
    const phi = (k / 8) * PI * 2 + PI / 8
    tube(af, 'Engine mounting cone strut', P(R - 0.03, phi, c1 - 0.012), P(mountR, phi, AG.pps.gimbal), 0.016, M.al, 8)
  }
  add(af, 'Engine mounting ring', new T.TorusGeometry(mountR, 0.02, 8, 64).rotateX(PI / 2), M.al, [0, AG.pps.gimbal, 0])
  anchor('aftCone', af, P(R * 0.85, PI / 2, 2.5))

  // ======================================================================= aft rack (0.80-2.18)
  const rk = grp('aftRack', 'Aft rack')
  const [r0, r1] = AG.rack, rr = AG.rRack
  for (const y of [r0, (r0 + r1) / 2, r1 - 0.016]) add(rk, 'Aft rack ring', new T.TorusGeometry(rr, 0.016, 8, 96).rotateX(PI / 2), M.truss, [0, y, 0])
  for (let k = 0; k < 8; k++) { const phi = (k / 8) * PI * 2; tube(rk, 'Aft rack longeron', P(rr, phi, r0), P(rr, phi, r1), 0.014, M.truss, 8) }
  // the rack's lower bay: foil-wrapped equipment (hydraulic power package, junction boxes, telemetry conditioner) [S/E]
  const box = (name, phi, y, w, h, d, mat) => { const b = add(rk, name, new T.BoxGeometry(w, h, d), mat); b.position.copy(radial(phi).multiplyScalar(rr - d / 2 + 0.012)).setY(y); b.rotation.y = phi; return b }
  box('Hydraulic power package (foil wrap)', PI / 4, 1.25, 0.36, 0.42, 0.22, M.foil)
  box('Aft telemetry signal conditioner (foil wrap)', -PI / 4, 1.3, 0.34, 0.36, 0.2, M.foil)
  box('Aft power distribution junction box', 3 * PI / 4, 1.2, 0.3, 0.3, 0.18, M.box)
  box('Safe/arm junction box', -3 * PI / 4, 1.25, 0.28, 0.26, 0.16, M.goldFoil)
  box('Aft instrumentation junction box', PI / 4, 1.8, 0.28, 0.28, 0.16, M.box)
  box('Nitrogen regulator', -PI / 4, 1.85, 0.2, 0.22, 0.16, M.steel)
  // thermal liner round the lower rack (foil band) [S fig. 3.4-5]
  add(rk, 'Thermal liner (aluminised foil)', lathe([[rr + 0.004, r0 + 0.02], [rr + 0.004, r0 + 0.16]], 96), M.foil)
  // nitrogen spheres: two on a gold truss on top (-z) [P10], one below (+z) [M]; 2200 in3 each [S]
  const n2 = []
  const deckZ = -(rr + 0.02)
  add(rk, 'Nitrogen sphere deck (gold truss)', new T.BoxGeometry(0.5, 1.2, 0.03), M.truss, [0, 1.5, deckZ - 0.005])
  for (const sx of [-1, 1]) tube(rk, 'Deck rail', [sx * 0.25, 0.92, deckZ - 0.02], [sx * 0.25, 2.08, deckZ - 0.02], 0.012, M.truss, 8)
  for (const [y, side] of [[1.2, -1], [1.8, -1], [1.5, 1]]) {
    const zc = side < 0 ? deckZ - 0.02 - AG.n2 : rr + 0.02 + AG.n2
    const s = add(rk, 'Attitude control nitrogen sphere', new T.SphereGeometry(AG.n2, 40, 24), M.sphere, [0, y, zc]); n2.push(s)
    // a saddle under each sphere and two straps over it
    const zs = side < 0 ? deckZ - 0.03 : rr + 0.01
    add(rk, 'Sphere saddle', new T.CylinderGeometry(0.11, 0.13, 0.05, 24).rotateX(PI / 2), M.truss, [0, y, zs - side * 0.0])
    for (const dx of [-0.07, 0.07]) add(rk, 'Sphere strap', new T.TorusGeometry(Math.sqrt(AG.n2 ** 2 - 0.07 ** 2) + 0.004, 0.006, 6, 48), M.steel, [dx, y, zc]).rotation.y = PI / 2
    if (side > 0) for (const sx of [-1, 1]) tube(rk, 'Sphere support strut', [sx * 0.12, y, rr - 0.01], [sx * 0.09, y, zc - AG.n2 * 0.6], 0.012, M.truss, 8)
  }
  // truss diagonals on the deck sides (the gold frame in [P10])
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
    const ya = 0.95 + k * 0.28
    tube(rk, 'Deck truss diagonal', [sx * 0.25, ya, deckZ - 0.02], [sx * 0.25, ya + 0.28, deckZ - 0.02 - (k % 2 ? 0 : 0.16)], 0.008, M.truss, 6)
    tube(rk, 'Deck truss post', [sx * 0.25, ya + 0.28, deckZ - 0.02], [sx * 0.25, ya + 0.28, deckZ - 0.18], 0.008, M.truss, 6)
  }
  for (const sx of [-1, 1]) tube(rk, 'Deck top rail', [sx * 0.25, 0.95, deckZ - 0.18], [sx * 0.25, 2.07, deckZ - 0.18], 0.009, M.truss, 6)
  // cold-gas thrust valve clusters on +-z at the aft end, three nozzles each at right angles [S]
  for (const side of [-1, 1]) {
    const y = 0.86, c = new T.Vector3(0, y, side * (rr + 0.03))
    add(rk, 'Thrust valve cluster', new T.BoxGeometry(0.12, 0.1, 0.1), M.steel, c.toArray())
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, side]]) {
      const dir = new T.Vector3(...d), p = c.clone().addScaledVector(dir, 0.05)
      aim(rk, 'Cold-gas attitude nozzle', new T.CylinderGeometry(0.018, 0.008, 0.05, 12, 1, true), M.engine, p.addScaledVector(dir, 0.02), dir)
    }
  }
  // UHF command (quarter-wave) and VHF telemetry-orbit whips on the aft section [S]
  for (const [n, phi, len] of [['UHF command antenna (quarter-wave monopole)', PI / 2 + 0.9, 0.17], ['VHF telemetry antenna (orbit)', -PI / 2 + 0.9, 0.31]]) {
    const a = P(rr + 0.012, phi, AG.rack[0]), dir = radial(phi).multiplyScalar(0.8).add(new T.Vector3(0, -0.6, 0)).normalize()
    aim(rk, 'Antenna base insulator', new T.CylinderGeometry(0.018, 0.022, 0.03, 12), M.white, a.clone().addScaledVector(dir, 0.012), dir)
    tube(rk, n, a.clone().addScaledVector(dir, 0.02), a.clone().addScaledVector(dir, 0.02 + len), 0.004, M.whip, 6)
  }
  anchor('n2', rk, new T.Vector3(0, 1.5, deckZ - 0.02 - 2 * AG.n2))
  anchor('rack', rk, P(rr + 0.1, PI / 4, 1.25))

  // ======================================================================= SPS modules (+-x) [S two modules / M shape]
  const spsG = grp('sps', 'Secondary propulsion system')
  const spsMods = []
  for (const side of [1, -1]) {
    const g = new T.Group(); g.name = `SPS module ${side > 0 ? '+x' : '-x'}`; spsG.add(g); spsMods.push(g)
    const phi0 = side > 0 ? PI / 2 : -PI / 2, [ya, yb] = AG.sps.y, [ri, ro] = AG.sps.r, h = AG.sps.half
    const sh = new T.Shape()
    sh.absarc(0, 0, ro, -h, h, false); sh.absarc(0, 0, ri, h, -h, true)
    const geo = new T.ExtrudeGeometry(sh, { depth: yb - ya, bevelEnabled: false, curveSegments: 32 })
    geo.rotateX(-PI / 2) // extrude +z -> +y ; shape x,y -> x,-z
    const body = add(g, 'SPS module housing', geo, M.sps, [0, ya, 0])
    body.rotation.y = side > 0 ? 0 : PI
    // mounting lugs to the rack longerons
    for (const y of [ya + 0.1, yb - 0.1]) for (const s of [-1, 1]) {
      const phi = phi0 + s * 0.55
      tube(g, 'SPS module mounting lug', P(rr - 0.005, phi, y), P(ri + 0.03, phi, y), 0.02, M.truss, 8)
    }
    // inside: fuel and MON tanks and the nitrogen sphere, cutaway [S fig. 3.4-11]
    for (const [dz, name] of [[-0.3, 'SPS fuel tank (UDMH)'], [0.3, 'SPS oxidizer tank (MON)']]) {
      const p = P((ri + ro) / 2, phi0 + Math.sign(dz) * 0.42, (ya + yb) / 2)
      cut(add(g, name, new T.CapsuleGeometry(0.09, 0.56, 6, 16), M.steel, p.toArray()))
    }
    cut(add(g, 'SPS nitrogen pressurant sphere', new T.SphereGeometry(0.095, 20, 14), M.sphere, P((ri + ro) / 2, phi0, (ya + yb) / 2).toArray()))
    // aft face: Unit II (200 lbf) and Unit I (16 lbf), fixed, aft-firing [S]
    const p2 = P((ri + ro) / 2, phi0 - side * 0.25, ya), p1 = P((ri + ro) / 2, phi0 + side * 0.3, ya)
    add(g, 'SPS Unit II (200 lbf) thrust chamber', new T.CylinderGeometry(0.045, 0.045, 0.08, 20), M.engine, [p2.x, ya - 0.04, p2.z])
    add(g, 'SPS Unit II (200 lbf) nozzle', lathe([[0.03, ya - 0.08], [0.05, ya - 0.14], [0.085, ya - 0.3]], 32), M.nozzleExt, [p2.x, 0, p2.z])
    add(g, 'SPS Unit II nozzle inside', lathe([[0.083, ya - 0.299], [0.048, ya - 0.14], [0.028, ya - 0.082]], 24), M.soot, [p2.x, 0, p2.z])
    add(g, 'SPS Unit I (16 lbf) thrust chamber', new T.CylinderGeometry(0.022, 0.022, 0.05, 16), M.engine, [p1.x, ya - 0.025, p1.z])
    add(g, 'SPS Unit I (16 lbf) nozzle', lathe([[0.014, ya - 0.05], [0.022, ya - 0.08], [0.034, ya - 0.13]], 24), M.nozzleExt, [p1.x, 0, p1.z])
    add(g, 'SPS module aft bulkhead', new T.CylinderGeometry(0.09, 0.09, 0.012, 24), M.steel, [(p1.x + p2.x) / 2, ya - 0.006, (p1.z + p2.z) / 2])
    if (side > 0) anchor('sps', g, P(ro + 0.05, phi0, (ya + yb) / 2))
  }

  // ======================================================================= Bell 8247 main engine (gimbals at the mount ring)
  const pp = AG.pps
  const eng = pivot(root, 'pps_gimbal', [0, pp.gimbal, 0], [1, 0, 0])
  eng.userData.axis2 = [0, 0, 1]
  G.engine = eng
  const yE = (y) => y - pp.gimbal // engine-local y
  {
    // the bell: quadratic Bezier from the throat (30 deg) to the exit (9 deg) [D]
    const bez = (t) => { const a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; return [a * pp.rt + b * 0.3 + c * pp.re, a * pp.throat + b * 0.62 + c * 0] }
    let tJ = 0
    for (let t = 0; t <= 1; t += 0.001) if (bez(t)[0] >= pp.rRegen) { tJ = t; break }
    const regen = [], ext = []
    for (let i = 0; i <= 12; i++) regen.push(bez(tJ * i / 12))
    for (let i = 0; i <= 24; i++) ext.push(bez(tJ + (1 - tJ) * i / 24))
    const conv = [[pp.rt, pp.throat], [0.09, pp.throat + 0.1], [0.13, pp.throat + 0.2], [0.13, pp.chamberTop - 0.05], [0.12, pp.chamberTop]]
    const yJ = bez(tJ)[1]
    add(eng, 'Thrust chamber (regeneratively cooled, to 13.3:1)', lathe([...regen.reverse(), ...conv.slice(1)].map(([r, y]) => [r, yE(y)]), 64), M.chamber)
    add(eng, 'Nozzle extension (radiation-cooled titanium, 13.3:1 to 45:1)', lathe(ext.slice().reverse().map(([r, y]) => [r, yE(y)]), 96), M.nozzleExt)
    add(eng, 'Nozzle extension inside', lathe(ext.map(([r, y]) => [r - 0.004, yE(y)]), 64), M.soot)
    add(eng, 'Nozzle exit stiffening ring', new T.TorusGeometry(pp.re, 0.008, 8, 96).rotateX(PI / 2), M.nozzleExt, [0, yE(0.004), 0])
    add(eng, 'Regen / extension joint flange', new T.TorusGeometry(pp.rRegen + 0.004, 0.01, 8, 64).rotateX(PI / 2), M.engine, [0, yE(yJ), 0])
    add(eng, 'Injector dome', lathe([[0.125, yE(pp.chamberTop)], [0.1, yE(pp.chamberTop + 0.06)], [0, yE(pp.chamberTop + 0.08)]], 48), M.engine)
    // gimbal ring (on the mounting ring), turbopump, gas generator, turbine exhaust, actuators [S/M]
    add(eng, 'Gimbal ring', new T.TorusGeometry(mountR - 0.04, 0.02, 8, 48).rotateX(PI / 2), M.engine, [0, 0, 0])
    for (let k = 0; k < 4; k++) { const phi = k * PI / 2 + PI / 4; tube(eng, 'Gimbal ring spoke', P(0.11, phi, yE(pp.chamberTop + 0.04)), P(mountR - 0.055, phi, 0), 0.014, M.engine, 8) }
    add(eng, 'Turbopump', new T.CylinderGeometry(0.1, 0.1, 0.3, 24), M.engine, [0.2, yE(pp.chamberTop - 0.1), 0.0])
    add(eng, 'Turbine', new T.CylinderGeometry(0.075, 0.075, 0.08, 20), M.steel, [0.2, yE(pp.chamberTop - 0.29), 0.0])
    tube(eng, 'Pump discharge (oxidizer) to cooling jacket', [0.2, yE(pp.chamberTop - 0.2), 0.0], [0.11, yE(pp.throat + 0.15), 0.06], 0.025, M.steel, 10)
    tube(eng, 'Pump discharge (fuel) to injector', [0.15, yE(pp.chamberTop + 0.02), 0.05], [0.08, yE(pp.chamberTop + 0.06), 0.03], 0.022, M.steel, 10)
    add(eng, 'Gas generator', new T.CylinderGeometry(0.04, 0.04, 0.16, 16), M.engine, [0.2, yE(pp.chamberTop - 0.1), -0.135])
    tube(eng, 'Turbine exhaust duct', [0.2, yE(pp.chamberTop - 0.32), 0.0], [0.36, yE(0.85), -0.1], 0.035, M.engine, 12)
    add(eng, 'Turbine exhaust nozzle', lathe([[0.035, 0], [0.05, -0.08]], 16), M.nozzleExt, [0.36, yE(0.85), -0.1])
    add(eng, 'Start tanks', new T.CapsuleGeometry(0.04, 0.12, 4, 12), M.steel, [-0.155, yE(pp.chamberTop - 0.05), 0.07])
    // pitch and yaw actuators: rack ring to the chamber
    for (const [phi, n] of [[PI, 'Pitch actuator'], [-PI / 2, 'Yaw actuator']]) tube(eng, n, P(0.13, phi, yE(pp.chamberTop - 0.15)), P(mountR - 0.04, phi, 0), 0.018, M.steel, 10)
    anchor('engine', eng, P(0.45, PI / 4, yE(0.4)))
    anchor('nozzle', eng, new T.Vector3(0, yE(-0.1), 0))
  }

  // ======================================================================= forward section + auxiliary rack (5.25-6.73)
  const fw = grp('forward', 'Forward section and auxiliary rack')
  add(fw, 'Forward section and auxiliary rack skin', lathe([[R, AG.fwd[0]], [R, AG.aux[1]]], 160), M.fwd)
  add(fw, 'Forward section / auxiliary rack joint ring', new T.TorusGeometry(R, 0.01, 8, 128).rotateX(PI / 2), M.ring, [0, AG.aux[0], 0])
  markCutaway(add(fw, 'Forward section inner frame', lathe([[R - 0.02, AG.fwd[0]], [R - 0.02, AG.aux[1]]], 64), M.inside))
  add(fw, 'Auxiliary rack forward bulkhead', new T.CircleGeometry(R - 0.004, 96).rotateX(-PI / 2), M.box, [0, AG.aux[1] - 0.002, 0])
  // inside (cutaway): batteries, guidance module, IRP, transponders, helium sphere [S fig. 3.4-3/3.4-4]
  {
    const items = [['Primary battery (silver-zinc)', 0, 5.5, 0.34, 0.25, 0.24], ['Primary battery (silver-zinc)', PI / 3, 5.5, 0.34, 0.25, 0.24], ['Primary battery (silver-zinc)', -PI / 3, 5.5, 0.34, 0.25, 0.24],
      ['Guidance module (inertial reference package)', PI, 5.75, 0.5, 0.35, 0.3], ['Command programmer', 2 * PI / 3, 6.45, 0.3, 0.25, 0.22], ['Tape recorder', -2 * PI / 3, 6.45, 0.3, 0.25, 0.22],
      ['S-band and C-band transponder', PI / 2, 5.9, 0.28, 0.22, 0.2], ['Telemetry transmitters', -PI / 2, 5.9, 0.28, 0.22, 0.2], ['Acquisition light battery', 0, 6.45, 0.26, 0.2, 0.18]]
    for (const [n, phi, y, w, h, d] of items) {
      const b = add(fw, n, new T.BoxGeometry(w, h, d), n.includes('battery') ? M.box : M.goldFoil)
      b.position.copy(radial(phi).multiplyScalar(R - 0.02 - d / 2)).setY(y); b.rotation.y = phi; markCutaway(b)
    }
    markCutaway(add(fw, 'Helium pressurization sphere', new T.SphereGeometry(0.22, 28, 18), M.sphere, [0, 5.82, 0]))
    for (let k = 0; k < 3; k++) { const phi = k * 2 * PI / 3 + PI / 2; markCutaway(tube(fw, 'Helium sphere strut', P(0.2, phi, 5.82), P(R - 0.02, phi, 5.86), 0.012, M.al, 8)) }
  }
  // outside: S-band and C-band antennas, the telemetry ascent slot, two horizon sensor heads, amber running lights [S/E]
  const flush = (g, name, phi, y, rad, h, mat) => aim(g, name, new T.CylinderGeometry(rad, rad, h, 24), mat, P(R + h / 2 - 0.002, phi, y), radial(phi))
  flush(fw, 'S-band antenna', 0.08, 5.45, 0.05, 0.02, M.white)
  flush(fw, 'C-band antenna', 0.08, 5.33, 0.045, 0.02, M.white)
  {
    const s = add(fw, 'Telemetry ascent antenna (slot)', new T.BoxGeometry(0.05, 0.55, 0.012), M.box)
    s.position.copy(radial(0.2).multiplyScalar(R + 0.004)).setY(5.75); s.rotation.y = 0.2
  }
  for (const phi of [PI / 2 + 0.25, -PI / 2 - 0.25]) {
    flush(fw, 'Horizon sensor head', phi, 5.42, 0.07, 0.05, M.box)
    aim(fw, 'Horizon sensor lens', new T.SphereGeometry(0.045, 20, 10, 0, PI * 2, 0, PI / 2), M.glass, P(R + 0.046, phi, 5.42), radial(phi))
  }
  const lights = []
  const runLight = (g, name, phi, y, mat) => {
    flush(g, 'Running light housing', phi, y, 0.03, 0.025, M.steel)
    const d = aim(g, name, new T.SphereGeometry(0.024, 16, 8, 0, PI * 2, 0, PI / 2), mat, P(R + 0.022, phi, y), radial(phi)); lights.push(d); return d
  }
  runLight(fw, 'Running light (amber)', PI + 0.4, 5.6, L.runAmber)
  runLight(tk, 'Running light (amber)', 0.3, 3.0, L.runAmber)
  anchor('forward', fw, P(R + 0.05, PI, 5.8))
  anchor('aux', fw, P(R + 0.05, PI / 2, 6.5))

  // ======================================================================= the TDA (6.73-7.93), separates at 6.73
  const tda = grp('tda', 'Target docking adapter (TDA)')
  markPivot(tda, 'tda_separation', [0, AG.tda[0], 0], [0, 1, 0])
  const [d0, d1] = AG.tda
  add(tda, 'TDA adapter skin', lathe([[R, d0], [R, d1]], 160), M.tda)
  add(tda, 'TDA base ring', new T.TorusGeometry(R, 0.014, 8, 128).rotateX(PI / 2), M.ring, [0, d0 + 0.01, 0])
  add(tda, 'TDA forward ring', lathe([[R, d1], [R - 0.012, d1 + 0.02], [0.5, d1 + 0.02], [0.5, d1 - 0.04]], 128), M.al)
  markCutaway(add(tda, 'TDA adapter inside', lathe([[R - 0.015, d0], [R - 0.015, d1]], 64), M.inside))
  // inside the adapter: mooring drive power unit (top), three gearboxes 120 deg apart, the H-drive gearbox, the L-band
  // transponder; drive arms up to the cone [S]
  add(tda, 'Mooring drive power unit', new T.BoxGeometry(0.22, 0.18, 0.16), M.box, [0, 7.0, -(R - 0.1)])
  add(tda, 'H-drive gearbox', new T.BoxGeometry(0.16, 0.1, 0.12), M.steel, [0, 6.86, -(R - 0.08)])
  const latchPhis = [TOP, TOP + 2 * PI / 3, TOP - 2 * PI / 3]
  for (const phi of latchPhis) {
    const gb = add(tda, 'Rigidizing gearbox', new T.BoxGeometry(0.12, 0.1, 0.1), M.steel)
    gb.position.copy(radial(phi + 0.3).multiplyScalar(R - 0.065)).setY(7.15); gb.rotation.y = phi + 0.3
    if (phi !== TOP) {
      const pts = []
      for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(P(R - 0.03, TOP + (phi + 0.3 - TOP) * t, 6.86 + 0.26 * t)) }
      add(tda, 'Flexible drive shaft', new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.01, 6, false), M.box)
    } else tube(tda, 'Flexible drive shaft', P(R - 0.03, TOP, 6.9), P(R - 0.03, phi + 0.3, 7.12), 0.01, M.box, 6)
  }
  add(tda, 'L-band radar transponder', new T.BoxGeometry(0.3, 0.16, 0.2), M.goldFoil, P(R - 0.115, PI / 2, 6.95).toArray()).rotation.y = PI / 2
  add(tda, 'Umbilical plug actuator', new T.BoxGeometry(0.12, 0.12, 0.1), M.steel, P(R - 0.065, TOP + 0.35, 7.22).toArray()).rotation.y = TOP + 0.35
  // L-band spiral antennas (2) [S]
  for (const [phi, y] of [[0.55, 7.0], [TOP + 1.0, 6.95]]) {
    flush(tda, 'L-band spiral antenna cavity', phi, y, 0.075, 0.02, M.steel)
    aim(tda, 'L-band spiral antenna', new T.CylinderGeometry(0.065, 0.065, 0.006, 32), M.spiral, P(R + 0.02, phi, y), radial(phi))
  }
  // running lights red (left) and green (right), 35 deg either side of -z [S]
  runLight(tda, 'Running light (red)', TOP - 0.61, 6.95, L.runRed)
  runLight(tda, 'Running light (green)', TOP + 0.61, 6.95, L.runGreen)
  // approach lights (2) on the +z side of the forward ring, aimed into the cone [S/E]
  for (const s of [-1, 1]) {
    const phi = s * 0.45, base = P(R - 0.06, phi, d1 + 0.02)
    add(tda, 'Approach light bracket', new T.BoxGeometry(0.06, 0.04, 0.06), M.steel, base.clone().setY(d1 + 0.04).toArray())
    const dir = radial(phi).multiplyScalar(-0.45).add(new T.Vector3(0, 1, 0)).normalize()
    const body = aim(tda, 'Approach light housing', new T.CylinderGeometry(0.035, 0.035, 0.07, 20), M.steel, base.clone().setY(d1 + 0.095), dir)
    lights.push(aim(tda, 'Approach light', new T.CircleGeometry(0.03, 20).rotateX(-PI / 2), L.approach, body.position.clone().addScaledVector(dir, 0.0355), dir))
  }
  // acquisition lights (2), one each side of the status panel, on arms the cone holds down during ascent [S]
  const acq = []
  for (const s of [-1, 1]) {
    const phi = TOP + s * 0.62
    const at = P(R - 0.02, phi, d1 + 0.02)
    const pv = pivot(tda, `acquisition_light_${s < 0 ? 'left' : 'right'}`, at.toArray(), radial(phi + PI / 2).toArray())
    add(pv, 'Acquisition light hinge', new T.CylinderGeometry(0.02, 0.02, 0.06, 12).rotateZ(PI / 2), M.steel).rotation.y = phi
    const arm = new T.Vector3(0, 0.1, 0).add(radial(phi).multiplyScalar(0.02))
    tube(pv, 'Acquisition light arm', new T.Vector3(0, 0, 0), arm, 0.012, M.steel, 8)
    add(pv, 'Acquisition light housing', new T.CylinderGeometry(0.05, 0.045, 0.08, 24), M.box, arm.clone().add(new T.Vector3(0, 0.04, 0)).toArray())
    const lamp = add(pv, 'Acquisition light (xenon flash)', new T.SphereGeometry(0.042, 24, 12, 0, PI * 2, 0, PI / 2), L.acq, arm.clone().add(new T.Vector3(0, 0.08, 0)).toArray())
    lights.push(lamp); acq.push(pv)
  }
  // L-band dipole on its motor-driven extendible boom (2.1 m) [S], root near the top, offset to +x [E]
  const boomPhi = TOP - 0.28, boomY = 7.18
  const boomBase = P(R, boomPhi, boomY)
  flush(tda, 'Dipole antenna extension motor', boomPhi, boomY, 0.06, 0.06, M.box)
  const bp = pivot(tda, 'dipole_boom', P(R + 0.06, boomPhi, boomY).toArray(), radial(boomPhi).toArray())
  bp.quaternion.setFromUnitVectors(Yv, radial(boomPhi))
  const boomRod = add(bp, 'Dipole boom (extendible tube)', new T.CylinderGeometry(0.012, 0.012, 1, 12).translate(0, 0.5, 0), M.whip)
  const boomTip = new T.Group(); boomTip.name = 'Dipole antenna tip'; bp.add(boomTip)
  add(boomTip, 'L-band dipole antenna canister', new T.CylinderGeometry(0.045, 0.045, 0.2, 20), M.white, [0, 0.1, 0])
  add(boomTip, 'Dipole canister cap', new T.CylinderGeometry(0.047, 0.047, 0.02, 20), M.steel, [0, 0.0, 0])
  // the coiled feed cable round the boom (the zig-zag in [P8])
  const coil = (len) => {
    const pts = []
    const n = Math.max(8, Math.round(len / 0.012))
    for (let i = 0; i <= n; i++) { const t = i / n, a = t * len / 0.09 * PI * 2; pts.push(new T.Vector3(0.026 * Math.cos(a), t * len, 0.026 * Math.sin(a))) }
    return new T.TubeGeometry(new T.CatmullRomCurve3(pts), n * 2, 0.0035, 6, false)
  }
  const coilL = AG.boom - 0.02
  const boomCoil = add(bp, 'Dipole feed cable (coiled)', coil(coilL), M.whip, [0, 0.01, 0])
  const coilClips = []
  for (let y = 0.1; y < AG.boom - 0.05; y += 0.3) coilClips.push(add(bp, 'Coil clip', new T.CylinderGeometry(0.03, 0.03, 0.01, 12), M.whip, [0, y, 0]))
  void boomBase
  // retracted, the dipole canister sits inside the adapter under the motor (it clears the ascent shroud) [M]
  const setBoom = (k) => {
    const len = -0.29 + Math.max(0, Math.min(1, k)) * (AG.boom + 0.29)
    boomRod.scale.y = Math.max(0.001, len); boomRod.visible = len > 0.02
    boomTip.position.y = len
    boomCoil.scale.y = Math.max(0.001, (len - 0.02) / coilL); boomCoil.visible = len > 0.1
    for (const c of coilClips) c.visible = c.position.y < len - 0.05
  }
  setBoom(opts.boom ?? (opts.shroud ? 0 : 1))
  anchor('boom', bp, new T.Vector3(0, 1.0, 0))

  // ---- seven dampers (3 sets, 120 deg): top set 1 lateral + 2 longitudinal (87 deg apart), the others 1 + 1 [S]
  const cn = AG.cone
  const conePv = pivot(tda, 'docking_cone', [0, cn.base, 0], [0, 1, 0])
  pivots.cone = conePv
  const yc0 = (y) => y - cn.base // cone-local
  const dampers = []
  const damper = (phiA, yA, rA, phiB, rB, kind) => {
    const A = P(rA, phiA, yA), Bw = P(rB, phiB, cn.base + 0.035) // B on the cone supporting ring
    const d = Bw.clone().sub(A), len = d.length(), u = d.clone().normalize()
    const cyl = tube(tda, `Hydraulic damper (${kind}) cylinder`, A, A.clone().addScaledVector(u, len * 0.62), 0.022, M.damper, 12)
    add(tda, 'Damper clevis', new T.SphereGeometry(0.026, 12, 8), M.steel, A.toArray())
    // the rod rides with the cone
    const Bl = Bw.clone().setY(yc0(Bw.y)), Al = A.clone().addScaledVector(u, len * 0.5).setY(yc0(A.y + u.y * len * 0.5))
    const rod = tube(conePv, `Hydraulic damper (${kind}) rod`, Al, Bl, 0.011, M.steel, 10)
    add(conePv, 'Damper clevis', new T.SphereGeometry(0.02, 12, 8), M.steel, Bl.toArray())
    dampers.push(cyl, rod)
  }
  for (const [k, phi] of latchPhis.entries()) {
    const lat = phi + 0.42
    if (k === 0) { damper(phi - 0.33, 7.08, R - 0.03, phi - 0.12, 0.56, 'longitudinal'); damper(phi + 0.33, 7.08, R - 0.03, phi + 0.12, 0.56, 'longitudinal') }
    else damper(phi, 7.08, R - 0.03, phi, 0.56, 'longitudinal')
    damper(lat + 0.45, 7.2, R - 0.03, lat, 0.56, 'lateral')
  }

  // ---- the docking cone (in its pivot, cone-local y): outer and inner skins with the V notch and slot at -z [S/M]
  const coneG = new T.Group(); coneG.name = 'Docking cone'; conePv.add(coneG)
  const yLip = (phi) => {
    let d = Math.abs(((phi - TOP) % (2 * PI) + 3 * PI) % (2 * PI) - PI)
    if (d < cn.slotHalf) return yc0(cn.mouth) - cn.notch - cn.slot
    if (d < cn.notchHalf) return yc0(cn.mouth) - cn.notch * (1 - (d - cn.slotHalf) / (cn.notchHalf - cn.slotHalf))
    return yc0(cn.mouth)
  }
  const H = cn.mouth - cn.base
  const rOutF = (y) => cn.rOut0 + (cn.rOut1 - cn.rOut0) * y / H, rInF = (y) => cn.rIn0 + (cn.rIn1 - cn.rIn0) * y / H
  const band = 0.035
  add(coneG, 'Docking cone outer skin', shell(rOutF, () => 0, (p) => yLip(p) - band, { rows: 8 }), M.cone)
  add(coneG, 'Docking cone outer lip band', shell(rOutF, (p) => yLip(p) - band, yLip, { rows: 2 }), M.lip)
  add(coneG, 'Docking cone inner skin (mooring surface)', shell(rInF, () => 0, yLip, { rows: 10, out: false }), M.coneIn)
  add(coneG, 'Docking cone leading-edge ring', lipStrip(yLip, rInF, rOutF), M.lip)
  add(coneG, 'Docking cone supporting ring', lathe([[cn.rIn0, 0], [cn.rOut0, 0], [cn.rOut0 - 0.02, 0.05], [0.54, 0.05]], 128), M.al)
  add(coneG, 'Cone mooring surface (rear ring)', lathe([[cn.rIn0, 0], [cn.rIn0 - 0.004, -0.05], [cn.rIn0 + 0.03, -0.05]], 96), M.al)
  add(coneG, 'Docking cone intermediate ring', new T.TorusGeometry(rOutF(0.28), 0.008, 6, 128).rotateX(PI / 2), M.al, [0, 0.28, 0])
  // the three latch hooks inside the cone at the back (red), each on its own hinge, and the hardline umbilical [S]
  const latches = []
  latchPhis.forEach((phi, k) => {
    const y = 0.07, rr2 = rInF(y)
    const pv = pivot(conePv, `latch_hook_${k + 1}`, P(rr2, phi, y).toArray(), radial(phi + PI / 2).toArray())
    const hk = add(pv, 'Latch hook', new T.BoxGeometry(0.05, 0.1, 0.04), M.red)
    hk.position.copy(radial(phi).multiplyScalar(-0.015)).setY(0.035); hk.rotation.y = phi
    add(pv, 'Latch hook pivot pin', new T.CylinderGeometry(0.008, 0.008, 0.07, 10).rotateZ(PI / 2), M.steel).rotation.y = phi
    latches.push(pv)
  })
  // three 24 in discharge fingers (beryllium copper), equally spaced, reaching in toward the axis and forward [S]
  const fingers = []
  latchPhis.forEach((phi, k) => {
    const f = phi + PI / 3, y = 0.2, at = P(rInF(y), f, y)
    const pv = pivot(conePv, `discharge_finger_${k + 1}`, at.toArray(), radial(f + PI / 2).toArray())
    add(pv, 'Discharge finger base', new T.SphereGeometry(0.016, 12, 8), M.steel)
    const tipL = radial(f).multiplyScalar(-0.45).add(new T.Vector3(0, 0.41, 0)) // 0.61 m long [S]
    tube(pv, 'Electrostatic discharge finger (beryllium copper)', new T.Vector3(0, 0, 0), tipL, 0.005, M.becu, 8)
    add(pv, 'Discharge finger tip', new T.SphereGeometry(0.009, 10, 6), M.becu, tipL.toArray())
    fingers.push({ pv, f })
  })
  // single-pin rendezvous umbilical lever on the cone, in the notch's slot side [S]
  add(coneG, 'Rendezvous umbilical lever', new T.BoxGeometry(0.03, 0.1, 0.03), M.red, P(rInF(0.3) - 0.005, TOP + 0.3, 0.3).toArray()).rotation.y = TOP + 0.3
  anchor('cone', conePv, P(cn.rIn1, PI / 2, yc0(cn.mouth) - 0.05))
  anchor('notch', conePv, P(cn.rOut1, TOP, yc0(cn.mouth) - cn.notch))

  // ---- the status display panel: three parts on top of the adapter's forward end, tilted 35 deg outward [S/M]
  const lamps = {}
  {
    const sp = new T.Group(); sp.name = 'GATV status display panel'; tda.add(sp)
    const t = 35 * PI / 180
    const X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, Math.cos(t), -Math.sin(t)), Yl = Z.clone().cross(X)
    sp.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Yl, Z))
    sp.position.set(0, 7.345, -0.735)
    G.statusPanel = sp
    const plate = (name, w, h, x, y = 0) => add(sp, name, new T.BoxGeometry(w, h, 0.016), M.panel, [x, y, -0.008])
    // faces: lettering drawn as in fig. 3.4-10 (white on black)
    const face = (name, w, h, x, y, draw) => {
      const tex = uvTex(Math.round(w * 1400), Math.round(h * 1400), draw)
      const m = new T.MeshStandardMaterial({ name, map: tex, color: tex ? 0xffffff : 0x17181a, roughness: 0.6, metalness: 0.1 }); m.userData.kind = null
      return add(sp, name, new T.PlaneGeometry(w, h), m, [x, y, 0.0015])
    }
    plate('Status panel left section', 0.25, 0.12, -0.235, -0.01)
    plate('Status panel centre section', 0.085, 0.17, 0)
    plate('Status panel right section', 0.25, 0.12, 0.235, -0.01)
    const label = (g, txt, x, y, px, color = '#f1f1ec') => drawText(g, txt, x, y, px, { family: 'Arial Narrow, Arial', color })
    face('Status panel left face (lettering)', 0.24, 0.11, -0.235, -0.01, (g, W, Hh) => {
      g.fillStyle = '#17181a'; g.fillRect(0, 0, W, Hh)
      label(g, 'MAIN ENG', W * 0.4, Hh * 0.9, Hh * 0.08)
    })
    face('Status panel right face (lettering)', 0.24, 0.11, 0.235, -0.01, (g, W, Hh) => {
      g.fillStyle = '#17181a'; g.fillRect(0, 0, W, Hh)
      label(g, 'SEC ENG', W * 0.66, Hh * 0.9, Hh * 0.08)
    })
    // lamps: lenses carrying their legend (dark letters on coloured glass)
    const lamp = (key, txt, col, x, y, w, h, vertical = false) => {
      const mat = L[col].clone(); mat.name = `Status lamp ${txt} (${col})`; mat.userData.kind = null; mat.userData.col = L[col].color.getHex()
      const tex = uvTex(Math.round(w * 2000), Math.round(h * 2000), (g, W, Hh) => {
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, Hh)
        g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(1, 1, W - 2, Hh - 2)
        if (vertical) txt.split('').forEach((c, i, a) => label(g, c, W / 2, Hh * (i + 0.5) / a.length, Hh / a.length * 0.85, '#151515'))
        else label(g, txt, W / 2, Hh / 2, Hh * 0.75, '#151515')
        g.fillStyle = '#1b1b1b'
      })
      if (tex) { mat.map = tex; mat.emissiveMap = tex }
      const m = add(sp, mat.name, new T.PlaneGeometry(w, h), mat, [x, y, 0.003])
      lamps[key] = m
      return m
    }
    lamp('dock', 'DOCK', 'green', -0.32, 0.015, 0.06, 0.025)
    lamp('rigid', 'RIGID', 'green', -0.32, -0.02, 0.06, 0.025)
    lamp('pwr', 'PWR', 'green', -0.275, -0.002, 0.02, 0.06, true)
    lamp('mainRed', 'MAIN', 'red', 0, 0.064, 0.06, 0.024)
    lamp('mainGreen', 'MAIN', 'green', 0, 0.034, 0.06, 0.024)
    lamp('armed', 'ARMED', 'amber', 0, 0.004, 0.06, 0.024)
    lamp('secHi', 'SEC HI', 'green', 0, -0.026, 0.06, 0.024)
    lamp('secLo', 'SEC LO', 'green', 0, -0.056, 0.06, 0.024)
    lamp('att', 'ATT', 'green', 0.255, -0.002, 0.02, 0.06, true)
    // clocks (main and secondary burn time remaining) and the ATT GAS synchro dial
    const dial = (name, x, y, rad, draw) => {
      add(sp, `${name} bezel`, new T.TorusGeometry(rad, 0.005, 8, 40), M.steel, [x, y, 0.004])
      const tex = uvTex(512, 512, draw)
      const m = new T.MeshStandardMaterial({ name: `${name} face`, map: tex, color: tex ? 0xffffff : 0xf0f0ea, roughness: 0.5, metalness: 0 }); m.userData.kind = null
      add(sp, `${name} face`, new T.CircleGeometry(rad, 40), m, [x, y, 0.0025])
      add(sp, `${name} glass`, new T.CircleGeometry(rad, 40), M.glass, [x, y, 0.006])
      add(sp, `${name} lamp housing`, new T.CylinderGeometry(0.009, 0.009, 0.012, 12).rotateX(PI / 2), M.steel, [x + rad * 0.95, y + rad * 0.7, 0.006])
    }
    const clock = (lbl) => (g, W, Hh) => {
      g.fillStyle = '#f2f1ea'; g.beginPath(); g.arc(W / 2, Hh / 2, W / 2, 0, 7); g.fill()
      g.fillStyle = '#111'
      for (let i = 0; i < 6; i++) { const a = -PI / 2 + i * PI / 3; label(g, String(i), W / 2 + Math.cos(a) * W * 0.36, Hh / 2 + Math.sin(a) * Hh * 0.36, W * 0.09, '#111') }
      drawText(g, lbl, W / 2, Hh * 0.33, W * 0.07, { color: '#111' })
      for (const [a, l, w] of [[-PI / 2 + 1.1, 0.36, 10], [-PI / 2 + 2.4, 0.26, 14]]) { g.strokeStyle = '#111'; g.lineWidth = w; g.beginPath(); g.moveTo(W / 2, Hh / 2); g.lineTo(W / 2 + Math.cos(a) * W * l, Hh / 2 + Math.sin(a) * Hh * l); g.stroke() }
    }
    dial('Main engine burn-time clock', -0.165, -0.01, 0.042, clock('TIME'))
    dial('Secondary engine burn-time clock', 0.165, -0.01, 0.042, clock('TIME'))
    dial('ATT GAS synchro dial', 0.32, -0.01, 0.036, (g, W, Hh) => {
      g.fillStyle = '#f2f1ea'; g.beginPath(); g.arc(W / 2, Hh / 2, W / 2, 0, 7); g.fill()
      g.strokeStyle = '#111'; g.lineWidth = 6
      for (let i = 0; i <= 20; i++) { const a = PI * 0.75 + i / 20 * PI * 1.5; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * W * 0.44, Hh / 2 + Math.sin(a) * Hh * 0.44); g.lineTo(W / 2 + Math.cos(a) * W * (i % 5 ? 0.4 : 0.36), Hh / 2 + Math.sin(a) * Hh * (i % 5 ? 0.4 : 0.36)); g.stroke() }
      for (const [v, i] of [['0', 0], ['25', 5], ['50', 10], ['75', 15], ['100', 20]]) { const a = PI * 0.75 + i / 20 * PI * 1.5; drawText(g, v, W / 2 + Math.cos(a) * W * 0.27, Hh / 2 + Math.sin(a) * Hh * 0.27, W * 0.07, { color: '#111' }) }
      drawText(g, 'ATT GAS', W / 2, Hh * 0.62, W * 0.07, { color: '#111' }); drawText(g, 'PERCENT', W / 2, Hh * 0.72, W * 0.05, { color: '#111' })
      g.lineWidth = 10; g.beginPath(); g.moveTo(W / 2, Hh / 2); g.lineTo(W / 2 + Math.cos(PI * 1.7) * W * 0.38, Hh / 2 + Math.sin(PI * 1.7) * Hh * 0.38); g.stroke()
    })
    // the sun shade over the top edge, the mounting brackets down to the forward ring
    const shade = add(sp, 'Status panel sun shade', new T.BoxGeometry(0.76, 0.008, 0.06), M.panel, [0, 0.092, 0.022])
    shade.rotation.x = 0.2
    for (const x of [-0.235, 0, 0.235]) {
      const top = new T.Vector3(x, -0.04, -0.016).applyQuaternion(sp.quaternion).add(sp.position)
      tube(tda, 'Status panel bracket', top, new T.Vector3(x, AG.tda[1] + 0.018, -(R - 0.04 - Math.abs(x) * 0.0)), 0.009, M.steel, 8)
    }
    anchor('statusPanel', tda, new T.Vector3(0, 0, 0.25).applyQuaternion(sp.quaternion).add(sp.position))
  }
  anchor('tda', tda, P(R + 0.05, PI / 2, 7.0))

  // ======================================================================= the ascent shroud (optional) [S]
  if (opts.shroud) {
    const S = AG.shroud, th = S.half * PI / 180
    const sh = grp('shroud', 'Aerodynamic shroud')
    const yb = S.base, yCyl = yb + S.cyl
    const tanP = S.Rn * Math.cos(th), yNoseC = yb + S.len - S.Rn
    const yTan = yNoseC + S.Rn * Math.sin(th)
    const prof = [[S.R, yb], [S.R, yCyl], [tanP, yTan]]
    for (let i = 1; i <= 10; i++) { const a = th + (PI / 2 - th) * i / 10; prof.push([S.Rn * Math.cos(a), yNoseC + S.Rn * Math.sin(a)]) }
    add(tda, 'Shroud mounting ring', lathe([[R, yb - 0.03], [S.R, yb - 0.01], [S.R, yb], [R, yb]], 128), M.al)
    for (const [k, p0] of [[0, 0], [1, PI]]) {
      const half = pivot(sh, `shroud_half_${k ? 'b' : 'a'}`, P(S.R, p0 + PI / 2, yb).toArray(), [0, 0, k ? 1 : -1])
      const m = add(half, `Shroud half ${k ? 'B' : 'A'}`, lathe(prof, 64, p0, PI), M.shroud)
      m.position.copy(P(S.R, p0 + PI / 2, yb)).multiplyScalar(-1)
      add(half, 'Shroud parting-plane rail', new T.BoxGeometry(0.02, S.cyl, 0.03), M.al, P(S.R - 0.01, p0, yb + S.cyl / 2).sub(P(S.R, p0 + PI / 2, yb)).toArray())
    }
  }

  // ======================================================================= lights, status, rigidizing, docking
  const litK = { acq: 2.2, approach: 2.5, runRed: 1.6, runGreen: 1.6, runAmber: 1.6 }
  let lightsOn = opts.lights ?? true
  const status = { dock: true, rigid: false, pwr: true, mainRed: false, mainGreen: true, armed: false, secHi: true, secLo: true, att: true }
  const apply = () => {
    for (const [k, v] of Object.entries(litK)) L[k].emissiveIntensity = lightsOn ? v : 0
    for (const [k, m] of Object.entries(lamps)) { const on = lightsOn && status[k]; m.material.emissiveIntensity = on ? 1.8 : 0; m.material.color.set(m.material.userData.col).multiplyScalar(on ? 1 : 0.35) }
  }
  const setLights = (on) => { lightsOn = !!on; apply() }
  const setStatus = (s) => { Object.assign(status, s); apply() }
  let rigidK = 0
  const setRigid = (k) => {
    rigidK = Math.max(0, Math.min(1, k))
    conePv.position.y = cn.base - AG.rigid * rigidK
    for (const a of acq) a.rotation.set(0, 0, 0)
    setStatus({ dock: rigidK < 0.5, rigid: rigidK > 0.99 })
  }
  // where a buildGemini() root goes (in this root's frame) when docked: nose into the cone, hatches toward the notch (-z)
  const NOSE = TG.rm.tip - TG.ad[0] // Gemini frame: tip height above the adapter base
  const dockTransform = (rigid = rigidK) => {
    const position = new T.Vector3(0, 7.3 + NOSE - AG.rigid * rigid, 0)
    const quaternion = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), PI)
    return { position, quaternion }
  }
  /** park a Gemini (buildGemini() result) docked: hides its nose fairing, adds the extended index bar; returns it */
  const dockGemini = (gem, rigid = 1) => {
    setRigid(rigid)
    const { position, quaternion } = dockTransform(rigid)
    gem.root.position.copy(position); gem.root.quaternion.copy(quaternion)
    if (gem.fairing) gem.fairing.visible = false
    const nose = gem.groups.nose
    if (nose && !nose.getObjectByName('Index bar (extended)')) {
      const yR = TG.rm.rcs - TG.ad[0]
      // pyrotechnically extended bar on the R&R section, in line with the hatches (+z in the Gemini frame) [S/M]
      add(nose, 'Index bar (extended)', new T.BoxGeometry(0.05, 0.03, 0.32), M.indexBar, [0, yR + 0.04, TG.rm.rCone + 0.155])
      add(nose, 'Index bar socket', new T.BoxGeometry(0.08, 0.05, 0.05), M.indexBar, [0, yR + 0.04, TG.rm.rCone])
    }
    if (gem.root.parent !== root) root.add(gem.root)
    return gem
  }
  let gemini = null
  if (opts.docked) {
    gemini = buildGemini({ flight: '6' })
    gemini.root.name = 'Gemini spacecraft No. 8'
    // the discharge fingers lie back against the cone wall once the R&R section is in
    dockGemini(gemini, opts.rigid === false ? 0 : 1)
    for (const { pv, f } of fingers) pv.quaternion.setFromAxisAngle(radial(f + PI / 2), 1.3)
  } else setRigid(opts.rigid ? 1 : 0)
  apply()

  finish(root, opts.finish)
  applyOwnRelief(root)
  return { root, groups: G, anchors, mat: M, pivots: { ...pivots, engine: eng, boom: bp, latches, fingers: fingers.map((f) => f.pv), acquisition: acq, sps: spsMods }, lamps, lights, n2, dampers, setLights, setStatus, setBoom, setRigid, dockTransform, dockGemini, gemini, dims: AG }
}
export const buildAgenaDocked = (opts = {}) => buildAgena({ ...opts, docked: true })
export const buildAgenaAscent = (opts = {}) => buildAgena({ ...opts, shroud: true, lights: false })
