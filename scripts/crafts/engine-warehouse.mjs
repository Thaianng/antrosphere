// The Kuznetsov engine store [M: a modelled Soviet industrial hall, not a survey of the real building]: a two-bay
// precast-concrete hall (spans 18 m, column step 6 m, 14 steps = 84 m, 10.8 m to the truss bottom: the standard
// Soviet one-storey industrial grid), steel trusses, ribbed roof slabs, a glazed lantern down each bay, ribbon
// windows, a sliding gate, a parked overhead crane, pendant dome lamps (most off), and rows of NK-33s under khaki
// tarpaulins on low steel racks: 2 bays x 2 rows x 2 runs x 2 racks x 6 = 96 engines (opts.count trims it).
// Story [S: RSW, Aerojet]: after the N1 was cancelled (1974) Kuznetsov's bureau was told to destroy the NK-33s and hid
// them instead: 94 flight-ready engines + 50-60 experimental [S: Siddiqi SP-4408], the film's "gần một trăm"; Aerojet bought 36 in the 1990s.
// Frame: metres, +y up, origin on the floor at the hall's centre, x across the bays, z along the hall; the gate is in
// the end wall at -z in bay 1 (x < 0).
// Exports: buildEngineWarehouse(opts) -> {root, anchors, lamps, engines, dims}.
//   opts.count (96), opts.lampsOn (indices of lit lamps, default [3, 10, 17]), opts.gateOpen (m, 0.9),
//   opts.outside ('night' | 'day': the colour of the glass), opts.lights (true: add SpotLights at the lit lamps),
//   opts.engineInside (false: drapes only; true puts a real engine under the first drape of each run).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { finish, metresTex } from './finish.mjs'
import { buildNK33Covered } from './nk33.mjs'

export const WH = {
  span: 18, step: 6, steps: 14, bays: 2, hCol: 10.8, truss: 2.4,
  col: { w: 0.4, dOut: 0.6, dMid: 0.8 },
  crane: { console: 8.0, rail: 8.75 }, // crane beam on the column consoles; rail top [M]
  lantern: { w: 6, h: 2.4 },
  wall: { t: 0.3, sill: 4.8, head: 8.4 },
  gate: { w: 4.8, h: 5.4 },
  rack: { h: 0.45, d: 2.8, pitch: 2.8, n: 6 },
  rowX: 4.3, // rack centre from the bay centre
}
const L = WH.step * WH.steps
const HW = (WH.span * WH.bays) / 2
const V = (x, y, z) => new T.Vector3(x, y, z)
const Yax = V(0, 1, 0)

function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }
function canvas(w, h) { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
function texOf(c, tileM) { if (!c) return null; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return metresTex(t, tileM) }

/** concrete floor, one 6 m bay: sawn joints, oil stains, scuffs, a faded yellow aisle line is drawn separately */
function floorTex(seed = 3) {
  const c = canvas(1024, 1024); if (!c) return null
  const g = c.getContext('2d'), r = rnd(seed)
  g.fillStyle = '#7d7a74'; g.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,38,36' : '170,166,158'},${0.04 + 0.08 * r()})`; g.fillRect(r() * 1024, r() * 1024, 1 + 2 * r(), 1 + 2 * r()) }
  for (let i = 0; i < 9; i++) { const x = r() * 1024, y = r() * 1024, rr = 30 + r() * 140; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(30,28,24,${0.25 + 0.25 * r()})`); gr.addColorStop(1, 'rgba(30,28,24,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024) }
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(200,196,186,${0.06 + 0.08 * r()})`; g.lineWidth = 1 + 3 * r(); g.beginPath(); const x = r() * 1024, y = r() * 1024; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 300, y + (r() - 0.5) * 60); g.stroke() }
  g.strokeStyle = 'rgba(28,27,25,.75)'; g.lineWidth = 3
  for (const p of [1.5, 512]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 1024); g.moveTo(0, p); g.lineTo(1024, p); g.stroke() }
  return texOf(c, WH.step)
}
/** whitewashed concrete wall panel gone grey: horizontal joints every 1.2 m, rust runs under the window band */
function wallTex(seed = 7) {
  const c = canvas(512, 512); if (!c) return null
  const g = c.getContext('2d'), r = rnd(seed)
  g.fillStyle = '#8e8b83'; g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,58,54' : '190,186,176'},${0.05 + 0.08 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2) }
  for (let i = 0; i < 18; i++) { const x = r() * 512, w = 3 + r() * 10, h = 60 + r() * 300; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(70,52,36,.35)'); gr.addColorStop(1, 'rgba(70,52,36,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, h) }
  g.fillStyle = 'rgba(40,38,35,.6)'
  for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 512, 3)
  g.fillRect(0, 0, 3, 512)
  return texOf(c, [6, 4.8])
}
/** dirty factory glazing: grime, a few broken or painted-over panes (darker) */
function glassTex(night, seed = 11) {
  const c = canvas(256, 256); if (!c) return null
  const g = c.getContext('2d'), r = rnd(seed)
  g.fillStyle = night ? '#1c2533' : '#9fa8a6'; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${night ? '8,10,14' : '60,62,56'},${0.1 + 0.2 * r()})`; g.fillRect(r() * 256, r() * 256, 2 + 4 * r(), 2) }
  for (let i = 0; i < 6; i++) { g.fillStyle = night ? 'rgba(6,8,10,.8)' : 'rgba(70,72,64,.85)'; g.fillRect(Math.floor(r() * 4) * 64, Math.floor(r() * 4) * 64, 64, 64) }
  return texOf(c, 2.4)
}
/** a stencilled plate for a rack end: "НК-33  РЯД n" in white on dark green */
function plateTex(text) {
  const c = canvas(256, 96); if (!c) return null
  const g = c.getContext('2d')
  g.fillStyle = '#2f3a2e'; g.fillRect(0, 0, 256, 96)
  g.fillStyle = '#d9d4c2'; g.font = 'bold 44px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(text, 128, 50)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t
}

export function buildEngineWarehouse(opts = {}) {
  const night = (opts.outside ?? 'night') === 'night'
  const lampsOn = new Set(opts.lampsOn ?? [3, 10, 17])
  const std = (name, color, rough, metal, kind, extra = {}) => { const m = new T.MeshStandardMaterial({ name, color, roughness: rough, metalness: metal, ...extra }); if (kind !== undefined) m.userData.kind = kind; return m }
  const ft = floorTex(), wt = wallTex(), gt = glassTex(night)
  const M = {
    floor: std('Concrete floor slab', ft ? 0xffffff : 0x7d7a74, 0.92, 0, null, { map: ft }),
    line: std('Floor line paint (faded yellow)', 0xa8923e, 0.85, 0, 'paint', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    col: std('Precast concrete column (painted)', 0x9a978f, 0.9, 0, 'paint'),
    colBand: std('Column band paint (dark)', 0x3a3d38, 0.8, 0, 'paint'),
    wall: std('Concrete wall panel', wt ? 0xffffff : 0x8e8b83, 0.93, 0, 'paint', { map: wt }),
    slab: std('Ribbed roof slab (concrete)', 0x6f6d68, 0.95, 0, null),
    truss: std('Steel roof truss (grey paint)', 0x5d615f, 0.7, 0.35, 'paint'),
    frame: std('Steel window frame', 0x3e4240, 0.6, 0.5, 'paint'),
    glass: std('Window glass (dirty)', gt ? 0xffffff : (night ? 0x1c2533 : 0x9fa8a6), 0.35, 0, null, { map: gt, emissive: night ? 0x2a3a55 : 0x8e9a9c, emissiveIntensity: night ? 0.25 : 0.6, emissiveMap: gt }),
    crane: std('Overhead crane girder (yellow paint)', 0x9c8132, 0.7, 0.2, 'paint'),
    craneDark: std('Crane steel (dark)', 0x3b3d3c, 0.6, 0.6, 'brushed'),
    rail: std('Crane rail steel', 0x4d4f50, 0.45, 0.8, 'brushed'),
    rack: std('Rack steel (green-grey paint)', 0x4c5649, 0.75, 0.3, 'paint'),
    deck: std('Rack deck chequer plate steel', 0x55585a, 0.6, 0.6, 'brushed'),
    gate: std('Gate steel sheet (painted)', 0x515a52, 0.75, 0.35, 'paint'),
    lamp: std('Lamp shade enamel (dark green)', 0x2f3b33, 0.5, 0.2, 'paint', { side: T.DoubleSide }),
    lampIn: std('Lamp shade inner enamel (white)', 0xd8d6cf, 0.5, 0, 'paint'),
    bulbOn: new T.MeshStandardMaterial({ name: 'Lamp bulb lit (emissive)', color: 0xfff1d0, emissive: 0xffd9a0, emissiveIntensity: 3.0, roughness: 0.4 }),
    bulbOff: std('Lamp bulb off (glass)', 0x8a8780, 0.3, 0, null),
    cable: std('Cable steel', 0x2a2b2c, 0.6, 0.6, 'brushed'),
    wood: std('Wooden crate (planks)', 0x6e5a3e, 0.9, 0, 'paint'),
  }
  const root = new T.Group(); root.name = 'Engine store (Soviet industrial hall)'
  root.userData = { units: 'metres', up: '+y', origin: 'floor, hall centre', model: 'MÔ HÌNH: modelled hall, standard Soviet grid; not the real building', facts: 'scripts/crafts/WAREHOUSE-FACTS.md' }
  const hall = new T.Group(); hall.name = 'Hall'; root.add(hall)
  const anchors = {}
  const anchor = (k, x, y, z) => { const o = new T.Object3D(); o.name = 'anchor ' + k; o.position.set(x, y, z); root.add(o); anchors[k] = o; return o }
  const add = (g, name, geo, mat, at) => { const m = new T.Mesh(geo, mat); m.name = name; if (at) m.position.set(...at); m.castShadow = m.receiveShadow = true; g.add(m); return m }
  const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z)
  const rod = (a, b, r, sides = 6) => { const d = b.clone().sub(a); const g = new T.CylinderGeometry(r, r, d.length(), sides, 1, false); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Yax, d.clone().normalize())); g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); return g }
  /** a square tube from a to b (truss members), side s */
  const bar = (a, b, s) => { const d = b.clone().sub(a); const g = new T.BoxGeometry(s, d.length(), s); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Yax, d.clone().normalize())); g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); return g }
  const merge = (gs) => mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g }))
  const H = WH.hCol, top = H + WH.truss
  const zs = Array.from({ length: WH.steps + 1 }, (_, i) => -L / 2 + i * WH.step)
  const xs = Array.from({ length: WH.bays + 1 }, (_, i) => -HW + i * WH.span)
  const bayC = Array.from({ length: WH.bays }, (_, i) => -HW + WH.span * (i + 0.5))

  // ---- floor (0.2 m slab, top at y = 0) and its faded aisle lines
  add(hall, 'Concrete floor slab', new T.BoxGeometry(2 * HW + 1.2, 0.2, L + 1.2), M.floor, [0, -0.1, 0])
  {
    const gs = []
    for (const cx of bayC) for (const s of [-1, 1]) gs.push(box(0.1, 0.006, L - 4, cx + s * (WH.rowX - WH.rack.d / 2 - 0.5), 0.003, 0))
    add(hall, 'Floor line paint (faded yellow)', merge(gs), M.line)
  }
  // ---- columns: precast, rectangular, with crane consoles on the bay side; a dark band at the foot
  {
    const gs = [], band = []
    for (const x of xs) for (const z of zs) {
      const mid = x > -HW + 1 && x < HW - 1
      const d = mid ? WH.col.dMid : WH.col.dOut
      gs.push(box(d, H, WH.col.w, x, H / 2, z))
      band.push(box(d + 0.02, 1.2, WH.col.w + 0.02, x, 0.6, z))
      for (const s of [-1, 1]) {
        if ((x <= -HW + 1 && s < 0) || (x >= HW - 1 && s > 0)) continue
        gs.push(box(0.5, 0.6, WH.col.w, x + s * (d / 2 + 0.25), WH.crane.console - 0.3, z)) // console
      }
    }
    add(hall, 'Precast concrete column (painted)', merge(gs), M.col)
    add(hall, 'Column band paint (dark)', merge(band), M.colBand)
  }
  // ---- crane beams on the consoles (one line each side of every bay) and the rails on them
  const craneX = []
  {
    const gs = [], rails = []
    for (let b = 0; b < WH.bays; b++) for (const s of [-1, 1]) {
      const xEdge = xs[b + (s > 0 ? 1 : 0)]
      const mid = xEdge > -HW + 1 && xEdge < HW - 1
      const xb = xEdge - s * ((mid ? WH.col.dMid : WH.col.dOut) / 2 + 0.25)
      craneX.push(xb)
      gs.push(box(0.5, 0.7, L, xb, WH.crane.console + 0.35, 0))
      rails.push(box(0.12, 0.05, L, xb, WH.crane.console + 0.725, 0))
    }
    add(hall, 'Crane beam (precast concrete)', merge(gs), M.col)
    add(hall, 'Crane rail steel', merge(rails), M.rail)
  }
  // ---- steel trusses on every column line: chords, verticals, diagonals (square tubes)
  {
    const gs = []
    for (let b = 0; b < WH.bays; b++) for (const z of zs) {
      const x0 = xs[b], x1 = xs[b + 1], n = 6, dx = (x1 - x0) / n, s = 0.18
      gs.push(bar(V(x0, H + s / 2, z), V(x1, H + s / 2, z), s), bar(V(x0, top - s / 2, z), V(x1, top - s / 2, z), s))
      for (let i = 0; i <= n; i++) gs.push(bar(V(x0 + i * dx, H + s, z), V(x0 + i * dx, top - s, z), 0.12))
      for (let i = 0; i < n; i++) { const up = i < n / 2; gs.push(bar(V(x0 + i * dx, up ? H + s : top - s, z), V(x0 + (i + 1) * dx, up ? top - s : H + s, z), 0.12)) }
    }
    add(hall, 'Steel roof truss (grey paint)', merge(gs), M.truss)
  }
  // ---- roof slabs (3 x 6 m) on the truss tops, an open strip under each lantern; the lanterns (glazed sides, a roof)
  {
    const gs = [], lf = [], lg = [], lr = []
    const lw = WH.lantern.w, lh = WH.lantern.h, st = 0.3
    for (let b = 0; b < WH.bays; b++) {
      const x0 = xs[b], cx = bayC[b]
      for (const [a, c] of [[x0, cx - lw / 2], [cx + lw / 2, x0 + WH.span]]) gs.push(box(c - a, st, L, (a + c) / 2, top + st / 2, 0))
      // lantern: posts on the slab edges at every truss, frames and glass on both long sides, a flat roof
      for (const s of [-1, 1]) {
        const x = cx + s * (lw / 2 - 0.1)
        for (const z of zs) lf.push(box(0.16, lh, 0.16, x, top + st + lh / 2, z))
        lf.push(box(0.16, 0.16, L, x, top + st + 0.08, 0), box(0.16, 0.16, L, x, top + st + lh - 0.08, 0), box(0.12, 0.08, L, x, top + st + lh / 2, 0))
        for (let i = 0; i < WH.steps * 4; i++) lf.push(box(0.08, lh - 0.32, 0.08, x, top + st + lh / 2, -L / 2 + (i + 0.5) * (WH.step / 4)))
        lg.push(new T.PlaneGeometry(L, lh - 0.32).rotateY(Math.PI / 2).translate(x, top + st + lh / 2, 0))
      }
      // slab edges under the lantern posts (so the posts stand on something) and the lantern roof
      for (const s of [-1, 1]) gs.push(box(0.4, st, L, cx + s * (lw / 2 - 0.1), top + st / 2, 0))
      lr.push(box(lw + 0.6, 0.25, L + 0.4, cx, top + st + lh + 0.125, 0))
    }
    add(hall, 'Ribbed roof slab (concrete)', merge(gs), M.slab)
    add(hall, 'Lantern frame steel', merge(lf), M.frame)
    add(hall, 'Lantern glass (dirty)', merge(lg), M.glass)
    add(hall, 'Lantern roof slab', merge(lr), M.slab)
  }
  // ---- walls: panels below the sill and above the head, the window band between (frames + glass), the gate
  {
    const T0 = WH.wall.t, sill = WH.wall.sill, head = WH.wall.head
    const panels = [], frames = [], glass = []
    const gx = bayC[0], gw = WH.gate.w, gh = WH.gate.h
    // long walls (x = +-(HW + col/2 + t/2)) run the whole length
    for (const s of [-1, 1]) {
      const x = s * (HW + WH.col.dOut / 2 + T0 / 2)
      panels.push(box(T0, sill, L + 1.2, x, sill / 2, 0), box(T0, top + 0.3 - head, L + 1.2, x, (head + top + 0.3) / 2, 0))
      for (const z of zs) frames.push(box(T0 * 0.6, head - sill, 0.12, x, (sill + head) / 2, z))
      for (let i = 0; i < WH.steps; i++) {
        const z0 = zs[i]
        for (let k = 1; k < 4; k++) frames.push(box(0.06, head - sill, 0.06, x, (sill + head) / 2, z0 + k * 1.5))
        for (let k = 1; k < 3; k++) frames.push(box(0.06, 0.06, WH.step, x, sill + k * (head - sill) / 3, z0 + WH.step / 2))
        glass.push(new T.PlaneGeometry(WH.step, head - sill).rotateY(Math.PI / 2).translate(x, (sill + head) / 2, z0 + WH.step / 2))
      }
      frames.push(box(T0 * 0.8, 0.1, L, x, sill + 0.05, 0), box(T0 * 0.8, 0.1, L, x, head - 0.05, 0))
    }
    // end walls (z = +-(L/2 + col/2 + t/2)), solid to the truss top, a gate in bay 1 at -z
    for (const s of [-1, 1]) {
      const z = s * (L / 2 + WH.col.w / 2 + T0 / 2), w = 2 * HW + WH.col.dOut + 2 * T0
      if (s > 0) { panels.push(box(w, top + 0.3, T0, 0, (top + 0.3) / 2, z)); continue }
      const a = -w / 2, g0 = gx - gw / 2, g1 = gx + gw / 2
      panels.push(box(g0 - a, top + 0.3, T0, (a + g0) / 2, (top + 0.3) / 2, z), box(w / 2 - g1, top + 0.3, T0, (g1 + w / 2) / 2, (top + 0.3) / 2, z), box(gw, top + 0.3 - gh, T0, gx, (gh + top + 0.3) / 2, z))
    }
    add(hall, 'Concrete wall panel', merge(panels), M.wall)
    add(hall, 'Steel window frame', merge(frames), M.frame)
    add(hall, 'Window glass (dirty)', merge(glass), M.glass)
    // the gate: two sliding leaves on a top track outside the wall, one slid open by gateOpen
    const zo = -(L / 2 + WH.col.w / 2 + T0) - 0.12, open = opts.gateOpen ?? 0.9
    const gt = new T.Group(); gt.name = 'Sliding gate'; hall.add(gt)
    add(gt, 'Gate track steel', box(gw * 2 + 1.2, 0.18, 0.2, gx, gh + 0.25, zo - 0.02), M.craneDark)
    add(gt, 'Gate track bracket steel', merge([-1, 0, 1].map((k) => box(0.12, 0.4, 0.2, gx + k * gw, gh + 0.36, zo + 0.08))), M.craneDark) // ties the track to the wall
    for (const [k, dx] of [[-1, 0], [1, open]]) {
      const lx = gx + k * gw / 4 + dx
      const leaf = []
      leaf.push(box(gw / 2, gh - 0.05, 0.06, lx, (gh - 0.05) / 2 + 0.02, zo))
      for (const y of [0.4, gh / 2, gh - 0.4]) leaf.push(box(gw / 2, 0.12, 0.08, lx, y, zo - 0.07))
      add(gt, 'Gate steel sheet (painted)', merge(leaf), M.gate)
      add(gt, 'Gate hanger steel', box(0.5, 0.3, 0.1, lx, gh + 0.05, zo), M.craneDark)
    }
    anchor('gate', gx, 2.5, -L / 2)
  }
  // ---- the overhead crane, parked over bay 2 near the far end: bridge girders, end trucks on the rails, trolley, hook
  {
    const cg = new T.Group(); cg.name = 'Overhead crane (10 t)'; hall.add(cg)
    const xa = craneX[2], xb = craneX[3], zc = L / 2 - 9, yr = WH.crane.console + 0.75
    add(cg, 'Crane end truck steel', merge([xa, xb].map((x) => box(0.6, 0.6, 4.2, x, yr + 0.3, zc))), M.craneDark)
    add(cg, 'Overhead crane girder (yellow paint)', merge([-0.9, 0.9].map((dz) => box(xb - xa, 1.1, 0.45, (xa + xb) / 2, yr + 0.6 + 0.55, zc + dz))), M.crane)
    const xt = (xa + xb) / 2 - 3.2
    add(cg, 'Crane trolley steel', box(2.2, 0.9, 2.6, xt, yr + 1.7 + 0.45, zc), M.craneDark)
    const hookY = 3.4
    add(cg, 'Hoist cable steel', merge([-0.12, 0.12].map((d) => rod(V(xt + d, yr + 1.7, zc), V(xt + d, hookY + 0.55, zc), 0.016))), M.cable)
    add(cg, 'Hook block steel', box(0.4, 0.55, 0.3, xt, hookY + 0.3, zc), M.crane)
    add(cg, 'Hook steel', new T.TorusGeometry(0.16, 0.045, 8, 20, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(xt, hookY - 0.11, zc), M.craneDark)
    anchor('crane', xt, hookY, zc)
  }
  // ---- pendant dome lamps over the centre aisle of each bay, hung from the truss bottom chords
  const lamps = []
  {
    const shade = new T.LatheGeometry([[0.06, 0], [0.12, -0.04], [0.26, -0.18], [0.36, -0.34], [0.38, -0.36]].map(([r, y]) => new T.Vector2(r, y)), 28)
    let idx = 0
    const geo = { rod: [], shade: [], inner: [], on: [], off: [] }
    for (const cx of bayC) for (let i = 1; i < zs.length - 1; i++) {
      const z = zs[i], drop = 2.2, y0 = H, yl = H - drop
      geo.rod.push(rod(V(cx, y0, z), V(cx, yl, z), 0.012))
      geo.shade.push(shade.clone().translate(cx, yl, z))
      geo.inner.push(new T.CylinderGeometry(0.07, 0.07, 0.08, 12).translate(cx, yl - 0.04, z))
      const on = lampsOn.has(idx)
      geo[on ? 'on' : 'off'].push(new T.SphereGeometry(0.08, 14, 10).translate(cx, yl - 0.15, z))
      lamps.push({ i: idx, on, at: V(cx, yl - 0.5, z) }) // the light sits below the shade's rim, outside the bulb
      idx++
    }
    add(hall, 'Lamp rod steel', merge(geo.rod), M.cable)
    add(hall, 'Lamp shade enamel (dark green)', merge(geo.shade), M.lamp)
    add(hall, 'Lamp holder steel', merge(geo.inner), M.craneDark)
    if (geo.on.length) add(hall, 'Lamp bulb lit (emissive)', merge(geo.on), M.bulbOn).castShadow = false
    if (geo.off.length) add(hall, 'Lamp bulb off (glass)', merge(geo.off), M.bulbOff)
  }
  // ---- racks: low steel platforms (I-beam legs, two runners, chequer deck), a stencilled plate at each run end
  const racks = []
  {
    const R = WH.rack, len = R.n * R.pitch, legs = [], deck = []
    const runZ = [-(L / 4 + 0.6), L / 4 + 0.6] // centres of the two runs (each two racks with a 0.6 m gap)
    let row = 0
    for (const cx of bayC) for (const s of [-1, 1]) {
      row++
      const x = cx + s * WH.rowX
      for (const zr of runZ) for (const k of [-1, 1]) {
        const zc = zr + k * (len / 2 + 0.3)
        for (let i = 0; i <= R.n; i++) for (const e of [-1, 1]) legs.push(box(0.16, R.h - 0.05, 0.16, x + e * (R.d / 2 - 0.15), (R.h - 0.05) / 2, zc - len / 2 + i * R.pitch * (i === R.n ? 1 : 1) + (i === 0 ? 0.08 : i === R.n ? -0.08 : 0)))
        for (const e of [-1, 1]) legs.push(box(0.16, 0.22, len, x + e * (R.d / 2 - 0.15), R.h - 0.05 - 0.11, zc))
        for (let i = 0; i <= R.n; i++) legs.push(box(R.d - 0.3, 0.12, 0.1, x, R.h - 0.05 - 0.06, zc - len / 2 + 0.05 + i * (len - 0.1) / R.n))
        deck.push(box(R.d, 0.05, len, x, R.h - 0.025, zc))
        racks.push({ x, z: zc, row })
      }
      // stencilled plate on the -z end of the row
      const pt = plateTex(`НК-33 · РЯД ${row}`)
      const plate = new T.MeshStandardMaterial({ name: 'Rack plate (stencil)', color: pt ? 0xffffff : 0x2f3a2e, map: pt, roughness: 0.8 })
      plate.userData.kind = null
      const z0 = runZ[0] - len - 0.3 // the face of the run's end cross member
      add(hall, `Rack plate row ${row}`, new T.BoxGeometry(0.9, 0.3, 0.012).translate(x, R.h - 0.11 - 0.09, z0 - 0.006), plate) // screwed to the cross member
    }
    add(hall, 'Rack steel (green-grey paint)', merge(legs), M.rack)
    add(hall, 'Rack deck chequer plate steel', merge(deck), M.deck)
  }
  // ---- a few crates by the long wall of bay 1 and a step ladder
  {
    const r = rnd(5), gs = []
    const xw = -HW + 1.8
    let z = -L / 2 + 8
    for (let i = 0; i < 7; i++) {
      const w = 1.2 + r() * 0.8, h = 0.8 + r() * 0.5, d = 1.0 + r() * 0.4
      gs.push(box(d, h, w, xw, h / 2, z + w / 2))
      if (r() < 0.5) { const h2 = 0.6 + r() * 0.3; gs.push(box(d * 0.8, h2, w * 0.7, xw, h + h2 / 2, z + w / 2)) }
      z += w + 0.4 + (i === 3 ? 30 : 0)
    }
    add(hall, 'Wooden crate (planks)', merge(gs), M.wood)
  }
  finish(hall, opts.finish)
  // ---- the engines: four drape variants (different folds), cloned onto the racks with a small turn each
  const variants = [2, 5, 8, 11].map((seed) => buildNK33Covered({ seed, engine: false }).root)
  const withEngine = opts.engineInside ? buildNK33Covered({ seed: 13 }).root : null
  const eng = new T.Group(); eng.name = 'NK-33 engines under tarpaulin'; root.add(eng)
  const count = Math.min(opts.count ?? 96, racks.length * WH.rack.n)
  const r = rnd(9), engines = []
  let n = 0
  for (let k = 0; k < WH.rack.n && n < count; k++) for (const rk of racks) {
    if (n >= count) break
    const first = k === 0 && withEngine && rk === racks.find((q) => q.x === rk.x && Math.abs(q.z - rk.z) < 1e-6)
    const src = first ? withEngine : variants[(n * 7 + k) % variants.length]
    const e = src.clone(true)
    e.name = `NK-33 #${n + 1} (tarpaulin)`
    const zc = rk.z - (WH.rack.n * WH.rack.pitch) / 2 + (k + 0.5) * WH.rack.pitch
    e.position.set(rk.x + (r() - 0.5) * 0.12, WH.rack.h, zc + (r() - 0.5) * 0.1)
    e.rotation.y = r() * Math.PI * 2
    eng.add(e); engines.push(e); n++
  }
  // engines are added rack by rack in order (fill k = 0 across all racks first, so a small count still spreads out)
  anchor('aisle', bayC[0], 1.7, -L / 4)
  anchor('rowEnd', bayC[0] - WH.rowX, 1.6, -L / 2 + 3)
  anchor('lantern', bayC[1], top + 1, 0)
  if (opts.lights) for (const l of lamps) if (l.on) {
    const s = new T.SpotLight(0xffd9a0, 6000, 40, 1.05, 0.6, 2); s.name = `Lamp ${l.i}`
    s.position.copy(l.at); s.target.position.copy(l.at).setY(0); s.castShadow = true; s.shadow.mapSize.set(1024, 1024)
    root.add(s, s.target)
  }
  return { root, anchors, lamps, engines, mat: M, dims: { ...WH, length: L, width: 2 * HW, top, count: n } }
}
