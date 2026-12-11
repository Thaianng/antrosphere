// The ISS interiors, module by module (teardown/iss-shared/FACTS.md §5), built in each module's own frame: the module
// axis along local +x from 0 to L, local +y = "overhead" (O), local −y = "deck" (D), local −z = P, local +z = S. The
// station builder turns each group into place (and maps the A/F walls of the modules that run along ±Y onto P/S).
//
// US / ESA / JAXA modules (usInterior): the rack ring round a square aisle [S AIAA10]: rack faces 2.06 m apart
// (a = 1.03 m from the axis, [D] from a 4.2 m inner Ø with 0.86 m deep racks), each ISPR face 1.05 m wide along the
// module [S], with the four corner standoffs between them carrying the SSLA LED lamps (count per module [S SSLA]),
// handrails, cables; the bays carry the racks of the 2025-03-05 chart [S SAMS25] painted by kind (iss-racks.mjs);
// endcone bulkheads with the 1.27 m square CBM hatch [S ELEM]; radial ports as square tunnels through the wall.
// Russian modules (ruInterior): a defined floor (Earth side), cream/olive wall panels, linear ceiling lamps, round
// 0.8 m hatches [S RUS-AG]; colours from photos [E].
// Everything here is merged per material in a bucket (iss-kit.mjs), so a module is a handful of meshes.
import * as T from 'three'
import { rackTex, wallTex } from './iss-racks.mjs'
import { V, TAU, bucket, face, quad, shapeAt, boxAt, rod, rrectPath, circlePath, lathe, rng, hash } from './iss-kit.mjs'

const DOM = typeof document !== 'undefined'
export const AISLE = { a: 1.03, s: 0.78, pitch: 1.07, rackW: 1.0, hatch: 1.27, G: 0.3 }
const { a: A, s: S } = AISLE
const HH = AISLE.hatch / 2

// ------------------------------------------------------------ materials (one set per build, shared by every module)
export function interiorMats() {
  const cache = new Map()
  const std = (name, color, rough, metal = 0, extra = {}) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness: rough, metalness: metal, ...extra })
    m.userData.kind = null // the painted maps carry the detail; no generated relief
    return m
  }
  const wtex = (kind, seed, w, h) => (DOM ? wallTex(kind, seed, w, h) : null)
  const make = (k) => {
    const [base, kind, seed] = k.split(':')
    if (base === 'rack') {
      const t = DOM ? rackTex(kind, Number(seed)) : null
      return std(`Rack front ${kind}`, t ? 0xffffff : 0xd4d6d4, 0.72, 0.05, t ? { map: t.map, emissiveMap: t.emissiveMap, emissive: new T.Color(1, 1, 1), emissiveIntensity: 0.9 } : {})
    }
    switch (k) {
      case 'backing': return std('Rack bay backing (dark)', 0x2e3236, 0.8, 0.2)
      case 'closeout': { const t = wtex('standoff', 3, 2, 2); return std('Closeout panel white', t ? 0xffffff : 0xe8eae8, 0.7, 0.02, { map: t }) }
      case 'standoff': { const t = wtex('standoff', 5, 2, 1); return std('Standoff closeout (blue-grey)', t ? 0xdfe5ea : 0xdfe5ea, 0.65, 0.05, { map: t }) }
      case 'lamp': return std('SSLA LED light (4500 K)', 0xfff1dd, 0.4, 0, { emissive: new T.Color('#fff0da'), emissiveIntensity: 1.35 })
      case 'lampBox': return std('Lamp housing grey', 0x9aa1a7, 0.5, 0.4)
      case 'tunnel': return std('Hatch tunnel liner', 0xd3d7d9, 0.6, 0.15)
      case 'hatch': return std('Hatch frame aluminium', 0xaeb4b9, 0.38, 0.75)
      case 'hatchDoor': return std('Hatch door grey', 0xc5c9cc, 0.5, 0.4)
      case 'rail': return std('Handrail (blue anodised)', 0x3e6aa6, 0.35, 0.6)
      case 'yellow': return std('Foot restraint yellow', 0xd9a520, 0.5, 0.2)
      case 'laptop': return std('Laptop body (black)', 0x1d2023, 0.45, 0.2)
      case 'screen': return std('Laptop screen light', 0x3b6e9c, 0.2, 0, { emissive: new T.Color('#5d9bd6'), emissiveIntensity: 0.9 })
      case 'cable': return std('Cable bundle black', 0x26292c, 0.6, 0.1)
      case 'bag': return std('Cargo bag white Nomex', 0xe9e7df, 0.9, 0)
      case 'bagBlue': return std('Cargo bag blue-grey', 0x8d9bab, 0.9, 0)
      case 'strap': return std('Strap grey', 0x6f747a, 0.8, 0)
      case 'metal': return std('Aluminium fitting', 0xb8bdc1, 0.35, 0.8)
      case 'dark': return std('Dark hardware', 0x33373b, 0.6, 0.3)
      case 'white': return std('White equipment', 0xeeeeea, 0.55, 0.05)
      case 'cq': return std('Crew quarter fabric white', 0xe6e5e0, 0.85, 0)
      case 'belt': return std('Treadmill belt black', 0x1b1c1e, 0.9, 0)
      case 'gold': return std('Visor gold', 0xc9a040, 0.25, 0.9)
      case 'suit': return std('EMU suit white cloth', 0xf0efe9, 0.85, 0)
      case 'ru:wall': { const t = wtex('russian', 2, 2.4, 1.2); return std('Russian wall panel (cream/olive)', t ? 0xffffff : 0xd7d2bf, 0.75, 0.02, { map: t }) }
      case 'ru:ceil': { const t = wtex('russian', 9, 2.4, 1.0); return std('Russian ceiling panel', t ? 0xf2f0e8 : 0xe2ddd0, 0.75, 0.02, { map: t }) }
      case 'ru:floor': { const t = wtex('floor', 4, 2, 1); return std('Russian floor panel grey-blue', t ? 0xffffff : 0x7d8790, 0.85, 0.02, { map: t }) }
      case 'ru:lamp': return std('Russian ceiling light strip', 0xfff3df, 0.4, 0, { emissive: new T.Color('#fff2dc'), emissiveIntensity: 1.25 })
      case 'ru:green': return std('Russian equipment green-grey', 0x8f9a86, 0.6, 0.1)
      case 'soft': return std('BEAM soft wall fabric white', 0xf1efe8, 0.95, 0)
      case 'glass': {
        const m = new T.MeshStandardMaterial({ name: 'Window glass (fused silica)', color: 0x9fb4c4, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 1.6 })
        m.userData.kind = null
        return m
      }
      case 'windowFrame': return std('Window frame dark grey', 0x45494d, 0.45, 0.5)
      default: return std(k, 0xcccccc, 0.7)
    }
  }
  return (k) => {
    if (!cache.has(k)) cache.set(k, make(k))
    return cache.get(k)
  }
}

// ------------------------------------------------------------ geometry pieces
const X = V(1, 0, 0)
const WALL = {
  O: { n: V(0, -1, 0), c: (x, d = A) => V(x, d, 0), U: X, W: V(0, 0, 1) },
  D: { n: V(0, 1, 0), c: (x, d = A) => V(x, -d, 0), U: X, W: V(0, 0, -1) },
  P: { n: V(0, 0, 1), c: (x, d = A) => V(x, 0, -d), U: X, W: V(0, 1, 0) },
  S: { n: V(0, 0, -1), c: (x, d = A) => V(x, 0, d), U: X, W: V(0, 1, 0) },
}
export { WALL }
/** the aisle octagon in (z, y): rack faces at ±a, corners chamfered from ±s */
const octUV = (a = A, s = S) => [[s, a], [a, s], [a, -s], [s, -a], [-s, -a], [-a, -s], [-a, s], [-s, a]]

function chamfers(B, x0, x1, a = A, s = S, key = 'standoff') {
  for (const sy of [1, -1])
    for (const sz of [1, -1]) {
      const p = [V(x0, sy * a, sz * s), V(x1, sy * a, sz * s), V(x1, sy * s, sz * a), V(x0, sy * s, sz * a)]
      const L = x1 - x0
      B.add(key, quad(p, V((x0 + x1) / 2, 0, 0), [[0, 0], [L / 2, 0], [L / 2, 1], [0, 1]]))
    }
}
/** an octagon bulkhead at x with a hole (rounded square of side h, or round when round), facing dir (+1/-1) */
function bulkhead(B, x, dir, { a = A, s = S, pts = null, hole = 'square', size = AISLE.hatch, key = 'closeout', cy = 0 } = {}) {
  const sh = new T.Shape()
  ;(pts ?? octUV(a, s)).forEach(([u, v], i) => (i ? sh.lineTo(u, v) : sh.moveTo(u, v)))
  sh.closePath()
  if (hole === 'square') sh.holes.push(rrectPath(new T.Path(), 0, cy, size, size, 0.16))
  else if (hole === 'round') sh.holes.push(circlePath(new T.Path(), 0, cy, size / 2, 40))
  B.add(key, shapeAt(sh, V(x, 0, 0), V(0, 0, 1), V(0, 1, 0), V(dir, 0, 0), 2))
}
/** a square hatch tunnel along x from x0 to x1 (hatch frame at x0), side h */
function tunnelX(B, x0, x1, h = AISLE.hatch, cy = 0) {
  const r = h / 2
  const c = [[r, r], [r, -r], [-r, -r], [-r, r]]
  for (let i = 0; i < 4; i++) {
    const [z0, y0] = c[i]
    const [z1, y1] = c[(i + 1) % 4]
    B.add('tunnel', quad([V(x0, y0 + cy, z0), V(x1, y0 + cy, z0), V(x1, y1 + cy, z1), V(x0, y1 + cy, z1)], V((x0 + x1) / 2, cy, 0)))
  }
}
/** a round hatch tunnel (inside visible) along x from x0 to x1, radius r */
function roundTunnelX(B, x0, x1, r = 0.4, cy = 0) {
  const g = new T.CylinderGeometry(r, r, Math.abs(x1 - x0), 28, 1, true)
  g.rotateZ(-Math.PI / 2)
  g.translate((x0 + x1) / 2, cy, 0)
  // inside faces: flip by scaling the normals and the winding
  B.add('tunnel', insideOut(g))
}
function insideOut(g) {
  const q = g.index ? g.toNonIndexed() : g
  const p = q.attributes.position
  for (let i = 0; i < p.count; i += 3) {
    for (const at of Object.values(q.attributes)) {
      const n = at.itemSize
      for (let k = 0; k < n; k++) {
        const t = at.array[(i + 1) * n + k]
        at.array[(i + 1) * n + k] = at.array[(i + 2) * n + k]
        at.array[(i + 2) * n + k] = t
      }
    }
  }
  const nn = q.attributes.normal
  for (let i = 0; i < nn.array.length; i++) nn.array[i] = -nn.array[i]
  return q
}
export { insideOut }
/** a square frame (4 bars) round an opening on a plane: centre c, axes U, W (in plane), normal n, side h */
function hatchFrame(B, c, U, W, n, h = AISLE.hatch, t = 0.07, key = 'hatch') {
  const d = 0.035
  const cc = c.clone().addScaledVector(n, d / 2)
  for (const sg of [1, -1]) {
    B.add(key, boxAt(cc.clone().addScaledVector(W, sg * (h / 2 + t / 2)), U, W, h + 2 * t, t, d))
    B.add(key, boxAt(cc.clone().addScaledVector(U, sg * (h / 2 + t / 2)), U, W, t, h, d))
  }
}
function roundFrame(B, c, axis, r, t = 0.06) {
  const g = new T.TorusGeometry(r + t / 2, t / 2, 8, 36)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), axis))
  g.translate(c.x, c.y, c.z)
  B.add('hatch', g)
}

// small equipment
function laptop(B, c, n, U, r) {
  // an arm from the face, the laptop open on it: base 0.33 x 0.24, screen tilted [E photos]
  const arm = c.clone().addScaledVector(n, 0.32)
  B.add('metal', rod(c, arm, 0.018, 6))
  const W = new T.Vector3().crossVectors(n, U)
  B.add('laptop', boxAt(arm.clone().addScaledVector(n, 0.012), U, W, 0.33, 0.24, 0.022))
  const sc = arm.clone().addScaledVector(n, 0.13).addScaledVector(W, 0.12)
  const tilt = W.clone().multiplyScalar(0.25).addScaledVector(n, 0.97).normalize()
  const Wt = new T.Vector3().crossVectors(tilt, U).negate()
  B.add('laptop', boxAt(sc, U, tilt, 0.33, 0.24, 0.012))
  B.add('screen', face(sc.clone().addScaledVector(Wt, 0.0065), U, tilt, 0.29, 0.2, Wt.clone().negate()))
  void r
}
function bag(B, c, U, W, n, w, h, d, key = 'bag') {
  B.add(key, boxAt(c.clone().addScaledVector(n, d / 2), U, W, w, h, d))
  B.add('strap', boxAt(c.clone().addScaledVector(n, d + 0.004), U, W, 0.05, h * 0.98, 0.008))
}

// ------------------------------------------------------------ US / ESA / JAXA module
/**
 * spec: {name, L, e0, e1 (bulkhead positions from the ends, default 0.5), ends: [end0, end1] each
 *   {hatch: 'open'|'closed'|'none'|'airlock'}, bays: [{x0, O, D, P, S}] (wall: {k: rack kind, n: label, seed} | null),
 *   radial: {x0, x1, ports: {O, D, P, S: 'open'|'closed'}} | null, r (shell radius), lamps (count),
 *   tunnelOut: how far a hatch tunnel runs past the module end (G/2)}
 * returns {group, anchors: [{key, name, kind, pos (local), n}], path: [x along the axis]}
 */
export function usInterior(spec, mat) {
  const B = bucket(spec.name)
  const L = spec.L
  const e0 = spec.e0 ?? 0.5
  const e1 = L - (spec.e1 ?? 0.5)
  const out = spec.tunnelOut ?? AISLE.G / 2
  const R = rng(hash(spec.name))
  const anchors = []
  // the backing behind the rack ring (seen through the gaps between racks)
  // (not across a radial port or an overhead hatch: those openings lead into their tunnels)
  for (const [wk, w] of Object.entries(WALL)) {
    const holes = []
    if (spec.radial?.ports?.[wk]) holes.push([spec.radial.x0, spec.radial.x1])
    for (const b of spec.bays ?? []) if (b[wk] === 'hatch') holes.push([b.x0, b.x0 + AISLE.pitch])
    holes.sort((p, q) => p[0] - q[0])
    let xa = e0
    for (const [h0, h1] of [...holes, [e1, e1]]) {
      if (h0 > xa + 0.01) B.add('backing', face(w.c((xa + h0) / 2, A + 0.07), w.U, w.W, h0 - xa, 2 * S, w.n))
      xa = Math.max(xa, h1)
    }
  }
  chamfers(B, e0, e1)
  // which x ranges are taken: bays, the radial section; the rest is closeout
  const used = []
  for (const b of spec.bays ?? []) used.push([b.x0, b.x0 + AISLE.pitch])
  if (spec.radial) used.push([spec.radial.x0, spec.radial.x1])
  used.sort((p, q) => p[0] - q[0])
  const free = []
  let x = e0
  for (const [u0, u1] of used) {
    if (u0 > x + 0.01) free.push([x, u0])
    x = Math.max(x, u1)
  }
  if (e1 > x + 0.01) free.push([x, e1])
  for (const [f0, f1] of free)
    for (const w of Object.values(WALL)) B.add('closeout', face(w.c((f0 + f1) / 2), w.U, w.W, f1 - f0, 2 * S, w.n, [0, 0, (f1 - f0) / 2, (2 * S) / 2]))
  // the racks
  for (const b of spec.bays ?? []) {
    const xm = b.x0 + AISLE.pitch / 2
    for (const [wk, w] of Object.entries(WALL)) {
      const r = b[wk]
      if (r === 'hatch') {
        // a hatch overhead (Kibo bay 6 to the ELM-PS): the opening and its tunnel up through the shell
        const sh = new T.Shape()
        rrectPath(sh, 0, 0, AISLE.pitch, 2 * S, 0.001)
        sh.holes.push(rrectPath(new T.Path(), 0, 0, Math.min(AISLE.hatch, AISLE.pitch - 0.02), AISLE.hatch, 0.12))
        B.add('closeout', shapeAt(sh, w.c(xm), w.U, w.W, w.n, 2))
        radialTunnel(B, xm, wk, spec.r + out, Math.min(AISLE.hatch, AISLE.pitch - 0.02))
        anchors.push({ key: `${spec.key ?? spec.name}:${wk}${b.n ?? ''}:hatch`, name: b.hatchName ?? 'CỬA', kind: 'hatch', pos: w.c(xm), n: w.n.clone() })
        continue
      }
      if (!r) {
        B.add('closeout', face(w.c(xm), w.U, w.W, AISLE.pitch, 2 * S, w.n, [0, 0, AISLE.pitch / 2, S]))
        continue
      }
      if (r.k === 'empty') {
        // an empty position: the bay's recess, filled with bags [S SAMS25 PMM]
        const d = 0.6
        B.add('backing', face(w.c(xm, A + d), w.U, w.W, AISLE.rackW, 2 * S, w.n))
        for (const sg of [-1, 1]) B.add('backing', face(w.c(xm, A + d / 2).addScaledVector(w.W, sg * S), w.U, w.n, AISLE.rackW, d, w.W.clone().multiplyScalar(-sg)))
        for (let i = 0; i < 4; i++) {
          const c = w.c(xm, A + d).addScaledVector(w.W, -S + 0.2 + i * 0.38)
          bag(B, c, w.U, w.W, w.n, 0.9, 0.34, 0.4 + R() * 0.15, R() < 0.3 ? 'bagBlue' : 'bag')
        }
        continue
      }
      const inset = r.k === 'crewq' ? -0.18 : R() * 0.05
      const key = `rack:${r.k}:${r.seed ?? 1 + Math.floor(R() * 3)}`
      const c = w.c(xm, A + inset)
      B.add(key, face(c, w.U, w.W, AISLE.rackW, 2 * S, w.n, [0, 0.11, 1, 0.89]))
      // the rack's sides from its face back to the bay (seen in the gaps)
      if (inset >= 0) for (const sg of [-1, 1]) B.add('backing', face(w.c(xm + (sg * AISLE.rackW) / 2, A + (inset + 0.07) / 2), w.n, w.W, 0.07 - inset + 0.002, 2 * S, X.clone().multiplyScalar(-sg)))
      if (inset < 0) {
        // the crew quarter's bump-out into the aisle [S CQ]: its sides
        for (const sg of [-1, 1]) B.add('cq', face(w.c(xm, A + inset / 2).addScaledVector(w.W, sg * S), w.U, w.n, AISLE.rackW, -inset, w.W.clone().multiplyScalar(-sg)))
        for (const sg of [-1, 1]) B.add('cq', face(w.c(xm + (sg * AISLE.rackW) / 2, A + inset / 2), w.n, w.W, -inset, 2 * S, X.clone().multiplyScalar(sg)))
      }
      if (r.k !== 'crewq' && r.k !== 'stowage' && R() < 0.33) laptop(B, c.clone().addScaledVector(w.W, (R() - 0.5) * 0.6), w.n, w.U, R)
      if (r.k === 'stowage' && R() < 0.5) bag(B, c.clone().addScaledVector(w.W, (R() - 0.5) * 0.8), w.U, w.W, w.n, 0.5, 0.42, 0.3)
      if (r.n) anchors.push({ key: `${spec.key ?? spec.name}:${r.n}`, name: r.n, sub: r.sub, kind: r.k, pos: c.clone().addScaledVector(w.n, 0.05), n: w.n.clone(), wall: wk })
    }
    // a handrail across the seam on the two upper standoffs, foot restraints on the deck seam [E photos]
    for (const sz of [-1, 1]) {
      const p0 = V(b.x0, A - 0.12, sz * (S + 0.1))
      B.add('rail', rod(p0, p0.clone().setX(b.x0 + 0.5), 0.017, 6))
      B.add('rail', rod(p0, p0.clone().add(V(0, 0.03, sz * 0.05)), 0.017, 6))
      B.add('rail', rod(p0.clone().setX(b.x0 + 0.5), p0.clone().setX(b.x0 + 0.5).add(V(0, 0.03, sz * 0.05)), 0.017, 6))
    }
    if (R() < 0.6 && b.D?.k !== 'crewq') B.add('yellow', boxAt(V(b.x0 + 0.55, -A, 0.0), X, V(0, 0, 1), 0.3, 0.42, 0.12))
  }
  // the radial section: closeouts with hatch openings, tunnels out through the shell
  if (spec.radial) {
    const { x0: r0, x1: r1, ports } = spec.radial
    const xc = (r0 + r1) / 2
    for (const [wk, w] of Object.entries(WALL)) {
      const p = ports[wk]
      const sh = new T.Shape()
      rrectPath(sh, 0, 0, r1 - r0, 2 * S, 0.001)
      if (p) sh.holes.push(rrectPath(new T.Path(), 0, 0, AISLE.hatch, AISLE.hatch, 0.16))
      B.add('closeout', shapeAt(sh, w.c(xc), w.U, w.W, w.n, 2))
      if (!p) continue
      hatchFrame(B, w.c(xc), w.U, w.W, w.n)
      radialTunnel(B, xc, wk, spec.radial.depth?.[wk] ?? spec.r + out)
      if (p === 'closed') B.add('hatchDoor', face(w.c(xc, A + 0.35), w.U, w.W, AISLE.hatch, AISLE.hatch, w.n))
    }
  }
  // the end bulkheads: hatch tunnel to the next module, or closed
  const ends = spec.ends ?? [{ hatch: 'open' }, { hatch: 'open' }]
  ;[[e0, 1, -out], [e1, -1, L + out]].forEach(([xe, dir, xo], i) => {
    const e = ends[i] ?? { hatch: 'none' }
    bulkhead(B, xe, dir, { hole: e.hatch === 'none' || e.hatch === 'airlock' ? null : 'square' })
    if (e.hatch === 'open' || e.hatch === 'closed') {
      hatchFrame(B, V(xe, 0, 0), V(0, 0, 1), V(0, 1, 0), V(dir, 0, 0))
      tunnelX(B, xe, xo)
      if (e.hatch === 'closed') B.add('hatchDoor', face(V(xe - dir * 0.3, 0, 0), V(0, 0, 1), V(0, 1, 0), AISLE.hatch, AISLE.hatch, V(dir, 0, 0)))
    }
    if (e.hatch === 'airlock') {
      // Kibo's port end: the cargo airlock's inner door (0.64 x 0.83 m opening [S JAXA-AL]) and the 2 windows above
      const c = V(xe + dir * 0.02, -0.25, 0)
      B.add('hatchDoor', face(c, V(0, 0, 1), V(0, 1, 0), 0.8, 0.95, V(dir, 0, 0)))
      hatchFrame(B, c.clone().setX(xe), V(0, 0, 1), V(0, 1, 0), V(dir, 0, 0), 0.8, 0.05)
      for (const sz of [-0.32, 0.32]) {
        const w = V(xe + dir * 0.03, 0.62, sz)
        const g = new T.CircleGeometry(0.14, 24)
        g.rotateY((dir * Math.PI) / 2)
        g.translate(w.x, w.y, w.z)
        B.add('glass', g)
        roundFrame(B, w, V(dir, 0, 0), 0.14, 0.04)
      }
      anchors.push({ key: `${spec.key ?? spec.name}:airlock`, name: 'CỬA KHOANG ĐIỀU ÁP', kind: 'hatch', pos: c, n: V(dir, 0, 0) })
    }
  })
  // the lamps: SSLA housings on the two overhead standoffs, spread along the module [S SSLA count]
  const n = spec.lamps ?? 8
  const per = Math.ceil(n / 2)
  for (let i = 0; i < per; i++) {
    const xl = e0 + ((i + 0.5) / per) * (e1 - e0)
    for (const sz of [1, -1]) {
      if (i * 2 + (sz > 0 ? 0 : 1) >= n) continue
      const nrm = V(0, -1, -sz).normalize()
      const along = V(0, -1, sz).normalize().negate()
      const c = V(xl, (A + S) / 2, (sz * (A + S)) / 2).addScaledVector(nrm, 0.02)
      B.add('lampBox', boxAt(c, X, along, 0.62, 0.22, 0.04))
      B.add('lamp', face(c.clone().addScaledVector(nrm, 0.021), X, along, 0.56, 0.15, nrm))
    }
  }
  // a cable bundle along each lower standoff (MODEL routing)
  for (const sz of [1, -1]) B.add('cable', rod(V(e0 + 0.1, -(A + S) / 2 + 0.02, (sz * (A + S)) / 2 - sz * 0.02), V(e1 - 0.1, -(A + S) / 2 + 0.02, (sz * (A + S)) / 2 - sz * 0.02), 0.03, 6))
  spec.extras?.(B, { e0, e1, R, anchors, WALL, A, S })
  const group = B.meshes(mat, new T.Group())
  group.name = `${spec.name} interior`
  return { group, anchors }
}
/** a square tunnel from the aisle wall wk at x out to distance d from the axis */
function radialTunnel(B, x, wk, d, w = AISLE.hatch) {
  const wl = WALL[wk]
  const hz = w / 2
  const n = wl.n.clone().negate() // outward
  const W = wl.W
  const c = [[hz, HH], [hz, -HH], [-hz, -HH], [-hz, HH]]
  for (let i = 0; i < 4; i++) {
    const [u0, v0] = c[i]
    const [u1, v1] = c[(i + 1) % 4]
    const at = (u, v, r) => V(x + u, 0, 0).addScaledVector(W, v).addScaledVector(n, r)
    B.add('tunnel', quad([at(u0, v0, A), at(u1, v1, A), at(u1, v1, d), at(u0, v0, d)], V(x, 0, 0).addScaledVector(n, (A + d) / 2)))
  }
}

// ------------------------------------------------------------ Russian module
/**
 * spec: {name, L, segs: [{x0, x1, h (half height to floor/ceiling), w (half width), c (chamfer)}], ends: [{hatch}, ...]
 *   (hatch 'open' | 'closed' | 'none'), holes: [{x, wall: 'O'|'D', r}] round hatches in the ceiling/floor, r (shell
 *   radius at the holes), lamps (per metre), extras(B, ctx)}
 */
export function ruInterior(spec, mat) {
  const B = bucket(spec.name)
  const R = rng(hash(spec.name))
  const anchors = []
  const out = spec.tunnelOut ?? 0.1
  for (const sg of spec.segs) {
    const { x0, x1, h, w, c } = sg
    const L = x1 - x0
    const xm = (x0 + x1) / 2
    // floor (deck) with holes where a hatch goes through
    const panel = (wk, key) => {
      const wl = WALL[wk]
      const half = wk === 'O' || wk === 'D' ? w - c : h - c
      const dist = wk === 'O' || wk === 'D' ? h : w
      const holes = (spec.holes ?? []).filter((q) => q.wall === wk && q.x > x0 && q.x < x1)
      if (!holes.length) {
        B.add(key, face(wl.c(xm, dist), wl.U, wl.W, L, 2 * half, wl.n, [0, 0, L / 2.4, (2 * half) / 1.2]))
        return
      }
      const shp = new T.Shape()
      rrectPath(shp, 0, 0, L, 2 * half, 0.001)
      for (const q of holes) shp.holes.push(circlePath(new T.Path(), q.x - xm, 0, q.r ?? 0.42, 32))
      B.add(key, shapeAt(shp, wl.c(xm, dist), wl.U, wl.W, wl.n, 1.2))
      for (const q of holes) {
        const n = wl.n.clone().negate()
        const g = new T.CylinderGeometry(q.r ?? 0.42, q.r ?? 0.42, (q.d ?? spec.r) - dist, 28, 1, true)
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), n))
        const cc = V(q.x, 0, 0).addScaledVector(n, (dist + (q.d ?? spec.r)) / 2)
        g.translate(cc.x, cc.y, cc.z)
        B.add('tunnel', insideOut(g))
        roundFrame(B, V(q.x, 0, 0).addScaledVector(n, dist - 0.01), n, q.r ?? 0.42)
        if (q.closed) {
          const d = new T.CircleGeometry(q.r ?? 0.42, 28)
          d.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), wl.n))
          const p = V(q.x, 0, 0).addScaledVector(n, dist + 0.25)
          d.translate(p.x, p.y, p.z)
          B.add('hatchDoor', d)
        }
        anchors.push({ key: `${spec.key ?? spec.name}:${q.n ?? wk}`, name: q.n ?? 'CỬA', kind: 'hatch', pos: V(q.x, 0, 0).addScaledVector(n, dist), n: wl.n.clone() })
      }
    }
    panel('D', 'ru:floor')
    panel('O', 'ru:ceil')
    panel('P', 'ru:wall')
    panel('S', 'ru:wall')
    // chamfers: the upper two carry the light strips, the lower two are cabinet doors
    for (const sy of [1, -1])
      for (const sz of [1, -1]) {
        const p = [V(x0, sy * h, sz * (w - c)), V(x1, sy * h, sz * (w - c)), V(x1, sy * (h - c), sz * w), V(x0, sy * (h - c), sz * w)]
        B.add(sy > 0 ? 'ru:ceil' : 'ru:wall', quad(p, V(xm, 0, 0), [[0, 0], [L / 2.4, 0], [L / 2.4, 1], [0, 1]]))
        if (sy > 0) {
          const nrm = V(0, -1, -sz).normalize()
          const al = V(0, c, -sz * c).normalize()
          const cc = V(xm, h - c / 2, sz * (w - c / 2)).addScaledVector(nrm, 0.006)
          B.add('ru:lamp', face(cc, X, al, L * 0.86, Math.min(0.12, c * 0.4), nrm))
        }
      }
    // handrails along both walls at mid height (MODEL spacing)
    for (const sz of [-1, 1]) {
      const p0 = V(x0 + 0.2, 0.15, sz * (w - 0.08))
      const p1 = V(x1 - 0.2, 0.15, sz * (w - 0.08))
      if (L > 0.6) {
        B.add('rail', rod(p0, p1, 0.016, 6))
        for (const p of [p0, p1]) B.add('rail', rod(p, p.clone().setZ(sz * w), 0.016, 6))
      }
    }
  }
  // steps between segments of different size: an octagonal ring
  for (let i = 0; i + 1 < spec.segs.length; i++) {
    const a = spec.segs[i]
    const b = spec.segs[i + 1]
    if (Math.abs(a.h - b.h) < 0.01 && Math.abs(a.w - b.w) < 0.01) continue
    const [big, small, dir] = a.h > b.h ? [a, b, -1] : [b, a, 1]
    const sh = new T.Shape()
    const oct = (q) => [[q.w - q.c, q.h], [q.w, q.h - q.c], [q.w, -q.h + q.c], [q.w - q.c, -q.h], [-q.w + q.c, -q.h], [-q.w, -q.h + q.c], [-q.w, q.h - q.c], [-q.w + q.c, q.h]]
    oct(big).forEach(([u, v], k) => (k ? sh.lineTo(u, v) : sh.moveTo(u, v)))
    const hole = new T.Path()
    oct(small).reverse().forEach(([u, v], k) => (k ? hole.lineTo(u, v) : hole.moveTo(u, v)))
    sh.holes.push(hole)
    B.add('ru:wall', shapeAt(sh, V(a.x1, 0, 0), V(0, 0, 1), V(0, 1, 0), V(dir, 0, 0), 1.2))
  }
  // the ends
  const f = spec.segs[0]
  const l = spec.segs[spec.segs.length - 1]
  ;[[f, f.x0, 1, -out], [l, l.x1, -1, spec.L + out]].forEach(([q, xe, dir, xo], i) => {
    const e = (spec.ends ?? [])[i] ?? { hatch: 'open' }
    const pts = [[q.w - q.c, q.h], [q.w, q.h - q.c], [q.w, -q.h + q.c], [q.w - q.c, -q.h], [-q.w + q.c, -q.h], [-q.w, -q.h + q.c], [-q.w, q.h - q.c], [-q.w + q.c, q.h]]
    bulkhead(B, xe, dir, { pts, hole: e.hatch === 'none' ? null : 'round', size: 0.8, key: 'ru:wall' })
    if (e.hatch === 'none') return
    roundFrame(B, V(xe + dir * 0.01, 0, 0), V(1, 0, 0), 0.4)
    roundTunnelX(B, xe, xo, 0.4)
    if (e.hatch === 'closed') {
      const d = new T.CircleGeometry(0.4, 28)
      d.rotateY((dir * Math.PI) / 2)
      d.translate(xe - dir * 0.2, 0, 0)
      B.add('hatchDoor', d)
    }
  })
  spec.extras?.(B, { R, anchors, WALL })
  const group = B.meshes(mat, new T.Group())
  group.name = `${spec.name} interior`
  return { group, anchors }
}

// ------------------------------------------------------------ module-specific furniture (called from extras)
/** Zvezda's working compartment [S RUS-AG §5.12]: table, two Kayuta cabins, ASU toilet, BD-2 in the floor, windows */
export function zvezdaKit(B, { anchors }, seg, small) {
  const { x0, x1, h, w } = seg
  // the folding galley table, forward-centre, on a post from the floor [S exists; E place]
  const tx = x0 + 0.9
  B.add('ru:green', rod(V(tx, -h, 0), V(tx, -0.35, 0), 0.05, 10))
  B.add('white', boxAt(V(tx, -0.33, 0), X, V(0, 0, 1), 0.9, 0.6, 0.04))
  B.add('dark', boxAt(V(tx + 0.35, -0.2, 0.2), X, V(0, 1, 0), 0.25, 0.18, 0.15))
  anchors.push({ key: 'zvezda:table', name: 'BÀN ĂN GẤP', kind: 'galley', pos: V(tx, -0.3, 0), n: V(0, 1, 0) })
  // the two Kayuta cabins, port and starboard: 0.73 x 0.85 x 1.89 m [S RuSpace]; sides [E]
  for (const sz of [-1, 1]) {
    const cx = x0 + 1.9
    const c = V(cx, 0, sz * (w - 0.36))
    B.add('ru:wall', boxAt(c, X, V(0, 1, 0), 0.85, 1.89, 0.72))
    B.add('cq', face(c.clone().setZ(sz * (w - 0.725)), X, V(0, 1, 0), 0.7, 1.7, V(0, 0, -sz)))
    // its window (22.5 cm) on the hull side: a dark circle on the inner face of the cabin's back
    const g = new T.CircleGeometry(0.11, 20)
    g.rotateY(sz > 0 ? Math.PI : 0)
    g.translate(cx + 0.2, 0.55, sz * (w - 0.735))
    B.add('glass', g)
    anchors.push({ key: `zvezda:kayuta${sz > 0 ? 'S' : 'P'}`, name: 'CABIN NGỦ KAYUTA', kind: 'cabin', pos: c.clone().setZ(sz * (w - 0.73)), n: V(0, 0, -sz) })
  }
  // the ASU toilet compartment, aft, starboard [S exists; E wall]
  {
    const c = V(x1 - 0.45, 0, w - 0.4)
    B.add('ru:green', boxAt(c, X, V(0, 1, 0), 0.8, 1.7, 0.75))
    B.add('cq', face(c.clone().setZ(w - 0.78), X, V(0, 1, 0), 0.7, 1.5, V(0, 0, -1)))
    anchors.push({ key: 'zvezda:asu', name: 'NHÀ VỆ SINH ASU', kind: 'toilet', pos: c.clone().setZ(w - 0.8), n: V(0, 0, -1) })
  }
  // BD-2 treadmill in a floor pit, belt flush with the floor [S TD9702A]
  {
    const c = V(x0 + 1.9, -h + 0.006, 0)
    B.add('belt', face(c, X, V(0, 0, 1), 1.4, 0.55, V(0, 1, 0)))
    B.add('ru:green', boxAt(V(x0 + 1.9, -h + 0.03, 0.42), X, V(0, 1, 0), 1.5, 0.06, 0.12))
    B.add('ru:green', boxAt(V(x0 + 1.9, -h + 0.03, -0.42), X, V(0, 1, 0), 1.5, 0.06, 0.12))
    // the bungee harness posts at the front of the belt
    for (const sz of [-0.3, 0.3]) B.add('metal', rod(V(x0 + 1.25, -h, sz), V(x0 + 1.25, -h + 0.8, sz), 0.02, 6))
    anchors.push({ key: 'zvezda:bd2', name: 'MÁY CHẠY BỘ BD-2', kind: 'exercise', pos: c, n: V(0, 1, 0) })
  }
  // Elektron-VM in the aft habitable compartment [S]: a green-grey box on the port side aft
  {
    const c = V(x1 - 0.5, -h + 0.45, -(w - 0.35))
    B.add('ru:green', boxAt(c, X, V(0, 1, 0), 0.9, 0.9, 0.7))
    anchors.push({ key: 'zvezda:elektron', name: 'MÁY TẠO OXY ELEKTRON-VM', kind: 'eclss', pos: c.clone().setZ(-(w - 0.7)), n: V(0, 0, 1) })
  }
  // floor windows (6 x 22.5 cm + window 9, 406 mm) [S]
  for (let i = 0; i < 6; i++) {
    const g = new T.CircleGeometry(0.112, 20)
    g.rotateX(-Math.PI / 2)
    g.translate(x0 + 0.4 + (i % 3) * 0.35, -h + 0.004, i < 3 ? 0.62 : -0.62)
    B.add('glass', g)
  }
  void small
}
/** the small section's central post: control panel with screens, TORU hand controllers and a seat [S exists; E layout] */
export function zvezdaPost(B, { anchors }, seg) {
  const { x0, h, w } = seg
  const c = V(x0 + 0.45, 0.1, 0)
  // the panel faces aft (toward the crew coming from the working compartment): a console across the module
  B.add('ru:green', boxAt(V(x0 + 0.25, -0.1, 0), V(0, 0, 1), V(0, 1, 0), 1.3, 1.1, 0.35))
  for (const [z, y] of [[-0.35, 0.18], [0.0, 0.18], [0.35, 0.18]]) B.add('screen', face(V(x0 + 0.43, y, z), V(0, 0, 1), V(0, 1, 0), 0.3, 0.22, V(1, 0, 0)))
  B.add('dark', boxAt(V(x0 + 0.48, -0.32, -0.3), X, V(0, 1, 0), 0.12, 0.18, 0.12))
  B.add('dark', boxAt(V(x0 + 0.48, -0.32, 0.3), X, V(0, 1, 0), 0.12, 0.18, 0.12))
  B.add('metal', rod(V(x0 + 1.1, -h, 0), V(x0 + 1.1, -0.45, 0), 0.03, 8))
  B.add('ru:green', boxAt(V(x0 + 1.1, -0.42, 0), X, V(0, 0, 1), 0.45, 0.42, 0.06).rotateX(0))
  anchors.push({ key: 'zvezda:post', name: 'BÀN ĐIỀU KHIỂN TRUNG TÂM · TORU', kind: 'console', pos: c, n: V(1, 0, 0) })
  void w
}
/** stowage bags packed along a Russian module's walls (Zarya, Rassvet) */
export function ruStowage(B, { R }, seg, k = 0.7) {
  const { x0, x1, h, w } = seg
  for (let x = x0 + 0.15; x < x1 - 0.5; x += 0.55)
    for (const sz of [-1, 1]) {
      if (R() > k) continue
      for (let j = 0; j < 2; j++) {
        const y = -0.45 + j * 0.62
        const c = V(x + 0.25, y, sz * w)
        bag(B, c, X, V(0, 1, 0), V(0, 0, -sz), 0.48, 0.55, 0.25 + R() * 0.15, R() < 0.25 ? 'bagBlue' : 'bag')
      }
    }
  void h
}

// ------------------------------------------------------------ the Cupola (its own shell: the windows are real holes)
/**
 * The Cupola in its own frame: +y from the Node 3 CBM face (y = 0) toward Earth, Ø 2.955 m, 1.5 m high, 6 trapezoid
 * side windows + 1 round top window Ø 80 cm [S ESA-CUP]; window sizes ~0.6 x 0.9 m [E]. Shutters open (outside).
 * Inside: the robotic workstation (2 hand controllers, 3 monitors, a laptop) [S exists; E layout].
 * Returns {group (shell + inside), anchors}.
 */
export function buildCupola(mat, extMat) {
  const g = new T.Group()
  g.name = 'Cupola'
  const B = bucket('Cupola')
  const E = bucket('Cupola exterior')
  const anchors = []
  const R0 = 1.4775
  const hF = 0.45 // the base flange ring
  const y1 = 1.2 // the top plate
  const rb = 1.38 // hexagon circumradius at the flange top
  const rt = 0.66 // at the top plate
  const hex = (r, y, k) => V(r * Math.cos((k * TAU) / 6 + Math.PI / 6), y, r * Math.sin((k * TAU) / 6 + Math.PI / 6))
  // the flange: a short drum (outside light grey, inside white)
  E.add('cupolaShell', new T.CylinderGeometry(R0, R0, hF, 48, 1, true).translate(0, hF / 2, 0))
  E.add('cupolaShell', new T.RingGeometry(rb * 0.96, R0, 48).rotateX(Math.PI / 2).translate(0, hF, 0))
  E.add('cupolaShell', new T.RingGeometry(1.0, R0, 48).rotateX(-Math.PI / 2).translate(0, 0.002, 0))
  B.add('closeout', insideOut(new T.CylinderGeometry(R0 - 0.06, R0 - 0.06, hF, 48, 1, true).translate(0, hF / 2, 0)))
  // the six side frames, each a trapezoid with a window hole
  for (let k = 0; k < 6; k++) {
    const p0 = hex(rb, hF, k)
    const p1 = hex(rb, hF, k + 1)
    const p2 = hex(rt, hF + y1 - hF + 0.25, k + 1)
    const p3 = hex(rt, hF + y1 - hF + 0.25, k)
    const c = p0.clone().add(p1).add(p2).add(p3).multiplyScalar(0.25)
    const U = p1.clone().sub(p0).normalize()
    const up = p3.clone().add(p2).multiplyScalar(0.5).sub(p0.clone().add(p1).multiplyScalar(0.5))
    const hgt = up.length()
    const Wv = up.normalize()
    const out = new T.Vector3().crossVectors(U, Wv)
    if (out.dot(c) < 0) out.negate()
    const wb = p0.distanceTo(p1)
    const wt = p3.distanceTo(p2)
    const sh = new T.Shape()
    sh.moveTo(-wb / 2, -hgt / 2)
    sh.lineTo(wb / 2, -hgt / 2)
    sh.lineTo(wt / 2, hgt / 2)
    sh.lineTo(-wt / 2, hgt / 2)
    sh.closePath()
    const hole = new T.Path()
    const m = 0.12
    hole.moveTo(-wb / 2 + m + 0.08, -hgt / 2 + m)
    hole.lineTo(wb / 2 - m - 0.08, -hgt / 2 + m)
    hole.lineTo(wt / 2 - m, hgt / 2 - m)
    hole.lineTo(-wt / 2 + m, hgt / 2 - m)
    hole.closePath()
    sh.holes.push(hole)
    E.add('cupolaShell', shapeAt(sh, c, U, Wv, out, 1))
    B.add('windowFrame', shapeAt(sh, c.clone().addScaledVector(out, -0.04), U, Wv, out.clone().negate(), 1))
    const pane = new T.Shape()
    hole.getPoints().forEach((q, i) => (i ? pane.lineTo(q.x, q.y) : pane.moveTo(q.x, q.y)))
    B.add('glass', shapeAt(pane, c.clone().addScaledVector(out, -0.02), U, Wv, out, 1))
    // the window reveal: the forged frame's depth round each pane (seen from outside and in)
    {
      const P = (x, y, d) => c.clone().addScaledVector(U, x).addScaledVector(Wv, y).addScaledVector(out, d)
      const cr = [[-wb / 2 + m + 0.08, -hgt / 2 + m], [wb / 2 - m - 0.08, -hgt / 2 + m], [wt / 2 - m, hgt / 2 - m], [-wt / 2 + m, hgt / 2 - m]]
      for (let e = 0; e < 4; e++) {
        const [x0, y0] = cr[e]
        const [x1, y1_] = cr[(e + 1) % 4]
        E.add('cupolaShell', quad([P(x0, y0, 0), P(x1, y1_, 0), P(x1, y1_, -0.04), P(x0, y0, -0.04)], P(0, 0, -0.02)))
      }
    }
    // the shutter, open: a silver panel hinged at the bottom edge, folded down against the flange [E photos]
    const sc = p0.clone().add(p1).multiplyScalar(0.5).addScaledVector(out, 0.06).add(V(0, -0.22, 0))
    E.add('shutter', boxAt(sc, U, V(0, 1, 0), wb * 0.72, 0.42, 0.03))
    anchors.push({ key: `cupola:w${k + 1}`, name: `CỬA SỔ ${k + 1}`, kind: 'window', pos: c, n: out.clone().negate() })
  }
  // the top plate: hexagon with the 80 cm round window
  {
    const sh = new T.Shape()
    for (let k = 0; k < 6; k++) {
      const p = hex(rt, 0, k)
      if (k) sh.lineTo(p.x, -p.z)
      else sh.moveTo(p.x, -p.z)
    }
    sh.closePath()
    sh.holes.push(circlePath(new T.Path(), 0, 0, 0.4, 40))
    const yT = y1 + 0.25
    E.add('cupolaShell', shapeAt(sh, V(0, yT, 0), V(1, 0, 0), V(0, 0, -1), V(0, 1, 0), 1))
    B.add('windowFrame', shapeAt(sh, V(0, yT - 0.04, 0), V(1, 0, 0), V(0, 0, -1), V(0, -1, 0), 1))
    const pane = new T.CircleGeometry(0.4, 40).rotateX(Math.PI / 2).translate(0, yT - 0.02, 0)
    B.add('glass', pane)
    E.add('shutter', boxAt(V(0.78, yT + 0.05, 0), V(0, 0, 1), V(1, 0, 0), 0.7, 0.36, 0.03))
    anchors.push({ key: 'cupola:top', name: 'CỬA SỔ TRÒN 80 CM', kind: 'window', pos: V(0, yT, 0), n: V(0, -1, 0) })
  }
  // the robotic workstation: 3 monitors on a bar across one side, 2 hand controllers, a laptop [S RWS exists]
  {
    const bar = [V(-0.9, 0.35, -0.55), V(0.9, 0.35, -0.55)]
    B.add('metal', rod(bar[0], bar[1], 0.025, 8))
    for (const sg of [-1, 1]) B.add('metal', rod(bar[sg > 0 ? 1 : 0], bar[sg > 0 ? 1 : 0].clone().setY(0.02), 0.025, 8))
    for (let i = 0; i < 3; i++) {
      const c = V(-0.55 + i * 0.55, 0.5, -0.5)
      const n = V(0, 0.35, 1).normalize()
      const up = V(0, 1, -0.35).normalize()
      B.add('laptop', boxAt(c, V(1, 0, 0), up, 0.48, 0.32, 0.05))
      B.add('screen', face(c.clone().addScaledVector(n, 0.026), V(1, 0, 0), up, 0.43, 0.27, n))
    }
    for (const sx of [-0.55, 0.55]) {
      const base = V(sx, 0.2, 0.55)
      B.add('dark', boxAt(base, V(1, 0, 0), V(0, 1, 0), 0.22, 0.1, 0.22))
      B.add('dark', rod(base, base.clone().add(V(0, 0.18, 0)), 0.03, 8))
      B.add('dark', boxAt(base.clone().add(V(0, 0.22, 0)), V(1, 0, 0), V(0, 1, 0), 0.07, 0.1, 0.11))
      B.add('metal', rod(base.clone().add(V(0, -0.05, 0)), V(sx, 0.02, 0.55), 0.02, 6))
    }
    anchors.push({ key: 'cupola:rws', name: 'BÀN ĐIỀU KHIỂN CANADARM2 (RWS)', kind: 'console', pos: V(0, 0.5, -0.45), n: V(0, 0, 1) })
  }
  E.meshes(extMat, g)
  B.meshes(mat, g)
  return { group: g, anchors, R0, H: y1 + 0.25 }
}

/** an EMU spacesuit (white, gold visor) standing on its don/doff mount, facing n: about 1.9 m [E] */
export function emu(B, base, up, n) {
  const side = new T.Vector3().crossVectors(up, n)
  const at = (h, s = 0, f = 0) => base.clone().addScaledVector(up, h).addScaledVector(side, s).addScaledVector(n, f)
  B.add('suit', boxAt(at(1.25), side, up, 0.55, 0.62, 0.38)) // hard upper torso
  B.add('white', boxAt(at(1.27, 0, -0.27), side, up, 0.5, 0.58, 0.18)) // the backpack (PLSS)
  const helmet = new T.SphereGeometry(0.17, 20, 14)
  const hc = at(1.72, 0, 0.02)
  helmet.translate(hc.x, hc.y, hc.z)
  B.add('white', helmet)
  const visor = new T.SphereGeometry(0.175, 20, 10, 0, Math.PI, 0, Math.PI * 0.62)
  visor.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, -1), n))
  visor.translate(hc.x, hc.y, hc.z)
  B.add('gold', visor)
  for (const s of [-1, 1]) {
    B.add('suit', rod(at(1.45, s * 0.3), at(1.0, s * 0.38, 0.06), 0.075, 10))
    B.add('suit', rod(at(1.0, s * 0.38, 0.06), at(0.72, s * 0.36, 0.18), 0.065, 10))
    B.add('white', boxAt(at(0.68, s * 0.36, 0.2), side, up, 0.11, 0.13, 0.08))
    B.add('suit', rod(at(0.9, s * 0.13), at(0.45, s * 0.15), 0.095, 10))
    B.add('suit', rod(at(0.45, s * 0.15), at(0.08, s * 0.15), 0.085, 10))
    B.add('white', boxAt(at(0.04, s * 0.15, 0.06), side, up, 0.13, 0.08, 0.28))
  }
  B.add('suit', boxAt(at(0.92), side, up, 0.42, 0.26, 0.3))
  B.add('metal', rod(at(1.25, 0, -0.36), at(1.25, 0, -0.55), 0.04, 8))
}
