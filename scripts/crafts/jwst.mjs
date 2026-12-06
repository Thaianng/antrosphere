// James Webb Space Telescope (as deployed, plus every stowed-to-deployed joint), shared by the teardown page (browser-safe:
// three.js only). Numbers: teardown/jwst-shared/FACTS.md ([S] sourced, [D] derived, [E] estimate, MODEL = a modelling
// choice). Metres.
// Frame (FACTS 0a, MODEL mapping): +y = +V3 (from the bus and the sunshield up to the telescope; the Sun always below,
// on -y), +z = +V1 (the boresight), +x = +V2. Origin at the centre of the sunshield's top layer (layer 5).
//  - primary: 18 hexagonal gold-coated beryllium segments, 1.32 m flat to flat [S], 7 mm gaps (MODEL), on a paraboloid
//    of radius of curvature 15.88 m (f/1.2, [E]); flat-topped hexagons in 5 columns: the centre column 4 segments
//    around the empty centre, the next columns 4 each, the outer two columns 3 each - the folding wings [S] (count from
//    the photos [E]). The aft optics (tertiary + fine steering mirror) in a black baffle in the centre hole [E].
//  - secondary: 0.74 m, gold, convex [S], 7.16 m in front of the primary [E], on a tripod: two lower struts hinged at
//    the bottom corners, one upper strut with a knee (MODEL geometry); stowed folded up over the top of the primary.
//  - ISIM: the black blanketed box behind the primary with its radiators; the backplane support fixture below it, the
//    deployable tower (DTA, 1.2 m stroke [E]) down to the bus.
//  - sunshield: 5 aluminised Kapton layers, 21.197 x 14.162 m [S], kite-hexagon outline (MODEL corners), layers 1 and 2
//    doped-silicon purple on their Sun sides [S], spaced wider toward the edges (MODEL spacing); fore and aft UPS pallets
//    that fold down [S], two telescoping mid-booms [S], spreader bars at the tips, the aft momentum flap [S].
//  - bus under the shield: box (MODEL size), the solar array (5 panels, MODEL size) and the gimballed HGA (0.6 m [E]).
// buildJwst(opts) -> {root, groups, parts, anchors, mat, setDeploy(state), setHeat(k), segments, dims}
import * as T from 'three'
import { finish, foilTex, paintPanelTex } from './finish.mjs'

const PI = Math.PI
const D2R = PI / 180
export const JW = {
  shield: { L: 21.197, W: 14.162, tipHW: 2.3, layers: 5, gap0: 0.09, gapE: 0.24, hole: 0.55 },
  pallet: { zF: 3.0, zA: -1.5, y: -0.45 },
  bus: { hx: 1.5, z0: -1.5, z1: 1.5, y0: -1.7, y1: -0.5 },
  pm: { ftf: 1.32, gap: 0.007, Rc: 15.88, y: 4.2, z: 1.6, t: 0.055 },
  sm: { D: 0.74, d: 7.16 },
  wing: { hx: 1.715, hz: -0.25, stow: 92 },
  smss: { stow: -62 },
  dta: 1.2,
  array: { n: 5, L: 1.2, W: 1.45 },
  hga: { D: 0.6 },
}
JW.shield.boom = JW.shield.W / 2
JW.shield.tip = JW.shield.L / 2

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const hasDOM = () => typeof document !== 'undefined'
function canvasTex(w, h, draw, srgb = true) {
  if (!hasDOM()) return null
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
function cellMap() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5c6270'; g.fillRect(0, 0, w, h)
    const nx = 10, ny = 10, cx = w / nx, cy = h / ny, r = rng(31)
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const v = 18 + r() * 10
      g.fillStyle = `rgb(${v},${v + 6},${v + 34})`
      g.fillRect(x * cx + 2, y * cy + 2, cx - 4, cy - 4)
    }
  })
}

export const JW_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const kind = (m, k, relief) => { m.userData.kind = k; if (relief !== undefined) m.userData.relief = relief; return m }
  const lin = (r, g, b) => new T.Color().setRGB(r, g, b, T.LinearSRGBColorSpace)
  const dom = hasDOM()
  const kap = dom ? foilTex({ base: '#d3d6da', seed: 41, tileM: 3.2, facets: 160, contrast: 0.35 }) : null
  const mli = dom ? foilTex({ base: '#cfd2d6', seed: 13, tileM: 1.2, facets: 700, contrast: 0.8 }) : null
  const blk = dom ? foilTex({ base: '#26282c', seed: 17, tileM: 1.0, facets: 500, contrast: 0.6 }) : null
  const busP = dom ? paintPanelTex({ base: '#2b2d31', panelW: 0.9, panelH: 0.6, seam: 0.5, rivets: false, grime: 0, streaks: 0, tone: 0.05, seed: 9, tileM: 1.8 }) : null
  return {
    // physical gold (100 nm on beryllium [S]): F0 ≈ (1.0, 0.78, 0.34) linear, polished, clean - no relief at all
    gold: kind(std('Mirror gold (polished, 100 nm on beryllium)', lin(1.0, 0.77, 0.34), 0.055, 1.0), null),
    goldSm: kind(std('Secondary mirror gold', lin(1.0, 0.77, 0.34), 0.05, 1.0), null),
    be: kind(std('Beryllium segment edge and ribs', 0x8b8f94, 0.4, 0.85), null),
    composite: kind(std('Backplane composite (black)', 0x1c1d20, 0.62, 0.2), null),
    strut: kind(std('Secondary mirror strut (composite)', 0x2a2c30, 0.5, 0.3), null),
    act: kind(std('Actuator (titanium)', 0x9ea3a8, 0.35, 0.85), null),
    black: std('Flat black (baffle)', 0x0c0d0f, 0.9, 0.0, { side: T.DoubleSide }),
    isim: kind(std('ISIM black blanket', dom ? 0xffffff : 0x26282c, 0.55, 0.35, { map: blk }), 'foil', 0.35),
    radiator: kind(std('Radiator (silvered)', 0xe6e8ea, 0.16, 0.85), null),
    mli: kind(std('Silver MLI', dom ? 0xffffff : 0xcfd2d6, 0.3, 0.75, { map: mli, side: T.DoubleSide }), 'foil', 0.45),
    bus: kind(std('Bus panels (black)', dom ? 0xffffff : 0x2b2d31, 0.5, 0.3, { map: busP }), null),
    tower: kind(std('Tower (white composite)', 0xdcdcd6, 0.45, 0.05), null),
    // the sunshield: aluminised Kapton, silver both sides; layers 1 and 2 doped silicon (purple) on their Sun sides [S]
    kapton: kind(std('Sunshield (aluminised Kapton)', dom ? 0xffffff : 0xd3d6da, 0.34, 0.8, { map: kap, side: T.FrontSide }), 'foil', 0.2),
    kaptonUnder: kind(std('Sunshield underside (aluminium)', dom ? 0xffffff : 0xd3d6da, 0.26, 0.85, { map: kap, side: T.BackSide }), 'foil', 0.2),
    silicon: kind(std('Sunshield Sun side (doped silicon)', lin(0.55, 0.36, 0.58), 0.22, 0.7, { side: T.BackSide }), null),
    pallet: kind(std('UPS pallet structure', 0x55595f, 0.45, 0.6), null),
    boom: kind(std('Mid-boom (composite tube)', 0x3a3d42, 0.4, 0.4), null),
    cells: kind(std('Solar cells', 0xffffff, 0.25, 0.4, { map: dom ? cellMap() : null }), null),
    panelBack: std('Array back (white)', 0xe4e3dd, 0.55, 0.0),
    dish: std('HGA dish (white)', 0xeceae4, 0.4, 0.0, { side: T.DoubleSide }),
    alu: kind(std('Aluminium fittings', 0xc3c7cb, 0.28, 0.9), null),
    flap: kind(std('Momentum flap (aluminised Kapton)', 0xd8dade, 0.25, 0.85, { side: T.DoubleSide }), null),
  }
}

/** the 18 segment centres in the mirror plane (u = x, v = y): flat-topped hexagons, columns c = -2..2 */
export function segmentLayout() {
  const p = JW.pm.ftf + JW.pm.gap
  const s = p / Math.sqrt(3)
  const out = []
  const ring = (u, v) => (Math.hypot(u, v) < p * 1.2 ? 'A' : Math.abs(Math.hypot(u, v) - 2 * p) < 0.05 ? 'B' : 'C')
  for (const c of [-2, -1, 0, 1, 2]) {
    const u = c * 1.5 * s
    const vs = c === 0 ? [-2, -1, 1, 2] : Math.abs(c) === 1 ? [-1.5, -0.5, 0.5, 1.5] : [-1, 0, 1]
    for (const k of vs) out.push({ c, u, v: k * p, ring: ring(u, k * p), wing: Math.abs(c) === 2 ? Math.sign(c) : 0 })
  }
  return out
}

export function buildJwst(opts = {}) {
  const M = opts.mat ?? JW_MAT()
  const root = new T.Group(); root.name = 'James Webb Space Telescope'
  const G = {}
  for (const k of ['ote', 'pm', 'sm', 'isim', 'shield', 'bus', 'array', 'hga']) { G[k] = new T.Group(); G[k].name = k }
  root.add(G.ote, G.shield, G.bus)
  G.ote.add(G.pm, G.sm, G.isim)
  G.bus.add(G.array, G.hga)
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  /** a unit tube placed between two points every frame */
  const liveTube = (g, name, r, mat, sides = 10) => {
    const m = add(g, name, new T.CylinderGeometry(r, r, 1, sides), mat)
    m.userData.place = (a, b) => {
      const d = b.clone().sub(a)
      m.position.copy(a).addScaledVector(d, 0.5)
      m.quaternion.setFromUnitVectors(Y, d.clone().normalize())
      m.scale.set(1, Math.max(1e-3, d.length()), 1)
    }
    return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const P = {}
  const { pm, sm, shield: SH, bus: BU } = JW

  // ============================================================ the primary (in the mirror's frame: vertex at origin)
  const mirror = new T.Group(); mirror.name = 'Primary mirror'; mirror.position.set(0, pm.y, pm.z); G.pm.add(mirror)
  const sag = (u, v) => (u * u + v * v) / (2 * pm.Rc)
  const segs = segmentLayout()
  const wings = {}
  for (const s of [-1, 1]) {
    const w = new T.Group(); w.name = `Mirror wing ${s > 0 ? '+V2' : '-V2'}`; w.position.set(s * JW.wing.hx, 0, JW.wing.hz); mirror.add(w); wings[s] = w
  }
  const R6 = 6, RINGS = 6
  const hexFace = (cu, cv, ox, oz) => {
    // a curved hexagon on the paraboloid: rings of the 6 sectors; flat-topped (corners at +-u)
    const half = (pm.ftf / 2) / Math.cos(PI / 6) // centre to corner
    const pos = [], idx = []
    pos.push(cu - ox, cv, sag(cu, cv) - oz)
    for (let r = 1; r <= RINGS; r++) {
      const f = r / RINGS
      for (let k = 0; k < 6; k++) for (let j = 0; j < r; j++) {
        const a0 = (k / 6) * 2 * PI, a1 = ((k + 1) / 6) * 2 * PI
        const t = j / r
        const u = cu + f * half * ((1 - t) * Math.cos(a0) + t * Math.cos(a1))
        const v = cv + f * half * ((1 - t) * Math.sin(a0) + t * Math.sin(a1))
        pos.push(u - ox, v, sag(u, v) - oz)
      }
    }
    const ringStart = (r) => (r === 0 ? 0 : 1 + 3 * r * (r - 1))
    for (let r = 1; r <= RINGS; r++) {
      const n0 = r === 1 ? 1 : 6 * (r - 1), n1 = 6 * r
      const s0 = ringStart(r - 1), s1 = ringStart(r)
      for (let k = 0; k < 6; k++) for (let j = 0; j < r; j++) {
        const i1 = s1 + k * r + j, i2 = s1 + ((k * r + j + 1) % n1)
        const i0 = r === 1 ? 0 : s0 + ((k * (r - 1) + j) % n0)
        idx.push(i0, i1, i2)
        if (j < r - 1 && r > 1) { const i3 = s0 + ((k * (r - 1) + j + 1) % n0); idx.push(i0, i2, i3) }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  P.segments = []
  const r = rng(5)
  for (const s of segs) {
    const parent = s.wing ? wings[s.wing] : mirror
    const ox = s.wing ? s.wing * JW.wing.hx : 0
    const oz = s.wing ? JW.wing.hz : 0
    const grp = new T.Group(); grp.name = `Segment ${s.ring}`; parent.add(grp)
    const face = add(grp, 'Mirror segment (gold)', hexFace(s.u, s.v, ox, oz), M.gold)
    face.userData.noShadow = true
    // the beryllium body: a hex prism behind the face, its sides and back, ribbed (MODEL)
    const half = (pm.ftf / 2) / Math.cos(PI / 6) - 0.004
    const zc = sag(s.u, s.v) - oz
    const body = add(grp, 'Beryllium segment body', new T.CylinderGeometry(half, half, pm.t, 6, 1, false), M.be, [s.u - ox, s.v, zc - pm.t / 2 - 0.006])
    body.rotation.x = PI / 2
    // the normal of the paraboloid at the centre: tilt the body to match
    const n = new T.Vector3(-s.u / pm.Rc, -s.v / pm.Rc, 1).normalize()
    body.quaternion.setFromUnitVectors(Y, n)
    body.rotateY(PI / 6 + PI / 2)
    // the 7 actuators: 3 bipod pairs (the hexapod) and the radius-of-curvature actuator at the centre [S count]
    const back = new T.Vector3(s.u - ox, s.v, zc).addScaledVector(n, -pm.t - 0.006)
    const deep = back.clone().addScaledVector(n, -0.22)
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * 2 * PI + PI / 2
      const top = back.clone().add(new T.Vector3(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0))
      for (const d of [-0.16, 0.16]) {
        const foot = deep.clone().add(new T.Vector3(Math.cos(a + d * 2.2) * 0.42, Math.sin(a + d * 2.2) * 0.42, 0))
        tube(grp, 'Actuator (hexapod)', top.toArray(), foot.toArray(), 0.018, M.act, 8)
      }
    }
    tube(grp, 'Actuator (radius of curvature)', back.toArray(), deep.toArray(), 0.026, M.act, 8)
    add(grp, 'Segment back plate', new T.CylinderGeometry(0.62, 0.62, 0.04, 6), M.composite, deep.toArray()).quaternion.setFromUnitVectors(Y, n)
    P.segments.push({ ...s, grp, face, centre: new T.Vector3(s.u, s.v, sag(s.u, s.v)), n })
    void r
  }
  // the backplane: the black composite frame behind the centre three columns and behind each wing (MODEL outline)
  {
    const zb = -0.42
    add(mirror, 'Backplane (centre section)', new T.BoxGeometry(3.3, 6.0, 0.22), M.composite, [0, 0, zb])
    for (const s of [-1, 1]) {
      add(wings[s], 'Backplane (wing)', new T.BoxGeometry(1.2, 3.6, 0.2), M.composite, [s * 0.6, 0, zb - JW.wing.hz])
      add(wings[s], 'Wing hinge', new T.CylinderGeometry(0.06, 0.06, 3.8, 12), M.alu, [0, 0, 0])
    }
    // the aft optics: a black baffle sticking out of the centre hole (the tertiary and fine steering mirror inside [E])
    add(mirror, 'Aft optics baffle', new T.CylinderGeometry(0.34, 0.5, 0.9, 4, 1, false), M.black, [0, 0, 0.2]).rotation.set(PI / 2, PI / 4, 0)
    add(mirror, 'Aft optics opening', new T.CircleGeometry(0.24, 4), M.black, [0, 0, 0.66]).rotation.z = PI / 4
    anchor('aos', mirror, 0, 0, 0.66)
  }
  anchor('pm', mirror, 1.15, 0.66, 0.2)
  anchor('pmCentre', mirror, 0, 0, 0)
  anchor('wingP', wings[1], 0.57, 0, 0.35)
  anchor('wingS', wings[-1], -0.57, 0, 0.35)

  // ============================================================ the secondary and its tripod
  const hingeY = -2.9, hingeZ = 0.05
  const smss = new T.Group(); smss.name = 'Secondary mirror support (tripod)'; smss.position.set(0, pm.y + hingeY, pm.z + hingeZ); G.sm.add(smss)
  const smAt = new T.Vector3(0, -hingeY, sm.d - hingeZ) // the secondary vertex in the tripod's frame
  const smGrp = new T.Group(); smGrp.name = 'Secondary mirror'; smGrp.position.copy(smAt); smss.add(smGrp)
  {
    const R = sm.D / 2
    const prof = []
    for (let i = 0; i <= 12; i++) { const x = (R * i) / 12; prof.push(new T.Vector2(x, -(x * x) / (2 * 1.78))) }
    // convex toward the primary (-z)
    const face = add(smGrp, 'Secondary mirror (gold)', new T.LatheGeometry(prof, 64), M.goldSm)
    face.rotation.x = -PI / 2
    add(smGrp, 'Secondary mirror body', new T.CylinderGeometry(R + 0.02, R + 0.02, 0.12, 48), M.be, [0, 0, 0.07]).rotation.x = PI / 2
    add(smGrp, 'Secondary actuators', new T.CylinderGeometry(0.3, 0.42, 0.28, 6), M.composite, [0, 0, 0.27]).rotation.x = PI / 2
    anchor('sm', smGrp, 0, 0, -0.05)
  }
  // the lower struts hinge at the bottom corners; the upper strut has a knee (placed every frame)
  P.smssLower = []
  for (const s of [-1, 1]) {
    tube(smss, 'Secondary strut (lower)', [s * 1.9, 0, 0], [s * 0.36, smAt.y - 0.3, smAt.z + 0.22], 0.045, M.strut)
    add(smss, 'Strut hinge', new T.BoxGeometry(0.16, 0.16, 0.16), M.alu, [s * 1.9, 0, 0])
  }
  const upA = liveTube(G.sm, 'Secondary strut (upper)', 0.045, M.strut)
  const upB = liveTube(G.sm, 'Secondary strut (upper, outer)', 0.045, M.strut)
  const knee = add(G.sm, 'Strut knee', new T.SphereGeometry(0.07, 12, 8), M.alu)
  const upBase = new T.Vector3(0, pm.y + 3.35, pm.z - 0.15)
  add(G.sm, 'Upper strut hinge', new T.BoxGeometry(0.18, 0.14, 0.18), M.alu, upBase.toArray())
  // half the upper strut's length: its two halves straight when the tripod is deployed (+1 cm: never quite locked out)
  const UP_HALF = upBase.distanceTo(new T.Vector3(0, smAt.y + 0.32, smAt.z + 0.22).add(smss.position)) / 2 + 0.01

  // ============================================================ ISIM, its radiators, the support fixture, the tower
  {
    const g = G.isim
    add(g, 'ISIM enclosure', new T.BoxGeometry(2.2, 1.9, 2.0), M.isim, [0, 2.75, 0.2])
    add(g, 'ISIM radiator (deployable, ADIR)', new T.BoxGeometry(1.9, 0.04, 1.4), M.radiator, [0, 3.72, -0.1])
    for (const s of [-1, 1]) add(g, 'ISIM radiator', new T.BoxGeometry(0.04, 1.4, 1.6), M.radiator, [s * 1.13, 2.75, 0.1])
    add(g, 'Backplane support fixture', new T.BoxGeometry(1.4, 0.9, 1.4), M.composite, [0, 1.8, 0.1])
    for (const s of [-1, 1]) for (const t of [-1, 1]) tube(g, 'Support strut', [s * 0.6, 1.4, t * 0.6], [s * 1.6, 3.6, 1.2], 0.04, M.composite)
    anchor('isim', g, 1.1, 2.9, 0.9)
    anchor('nircam', g, 0.6, 2.4, 1.21)
  }
  const towerIn = add(G.ote, 'Deployable tower (inner)', new T.CylinderGeometry(0.28, 0.28, 1.4, 24), M.tower, [0, 0.65, 0.1])
  const towerOut = add(G.bus, 'Deployable tower (outer)', new T.CylinderGeometry(0.34, 0.34, 0.95, 24), M.tower, [0, -0.05, 0.1])
  anchor('dta', G.bus, 0.34, 0.2, 0.1)
  void towerIn; void towerOut

  // ============================================================ the bus, the solar array, the HGA
  {
    const g = G.bus
    const hx = BU.hx, cy = (BU.y0 + BU.y1) / 2, h = BU.y1 - BU.y0, L = BU.z1 - BU.z0
    add(g, 'Spacecraft bus', new T.BoxGeometry(2 * hx, h, L), M.bus, [0, cy, 0])
    for (const s of [-1, 1]) add(g, 'Bus radiator', new T.BoxGeometry(0.03, h * 0.8, L * 0.7), M.radiator, [s * (hx + 0.02), cy, 0])
    add(g, 'Bus top blanket', new T.BoxGeometry(2 * hx - 0.1, 0.05, L - 0.1), M.mli, [0, BU.y1 + 0.02, 0])
    for (const s of [-1, 1]) add(g, 'Thruster cluster', new T.CylinderGeometry(0.05, 0.08, 0.14, 12), M.alu, [s * (hx - 0.2), BU.y0 - 0.07, BU.z1 - 0.2])
    anchor('bus', g, hx, cy, 0.8)
  }
  // the solar array: 5 panels folding like an accordion from the bus's aft bottom edge (MODEL size and place)
  P.panels = []
  {
    const { n, L, W } = JW.array
    let parent = G.array
    const base = new T.Group(); base.position.set(0, BU.y0 - 0.02, BU.z0 - 0.04); parent.add(base)
    parent = base
    for (let i = 0; i < n; i++) {
      const hinge = new T.Group(); hinge.name = `Array hinge ${i + 1}`
      if (i > 0) hinge.position.set(0, 0, -L)
      parent.add(hinge)
      const front = add(hinge, 'Solar cells', new T.PlaneGeometry(W, L - 0.04), M.cells, [0, -0.012, -L / 2]); front.rotation.x = PI / 2
      const back = add(hinge, 'Array back (white)', new T.PlaneGeometry(W, L - 0.04), M.panelBack, [0, 0.012, -L / 2]); back.rotation.x = -PI / 2
      add(hinge, 'Array frame', new T.BoxGeometry(W + 0.04, 0.03, 0.04), M.alu, [0, 0, -0.02])
      for (const s of [-1, 1]) add(hinge, 'Array frame', new T.BoxGeometry(0.03, 0.03, L), M.alu, [s * (W / 2 + 0.01), 0, -L / 2])
      P.panels.push(hinge)
      parent = hinge
    }
    anchor('array', P.panels[2], 0, -0.1, -L / 2)
  }
  // the HGA: a boom off the bus's forward bottom corner, a gimbal and the 0.6 m dish facing down (toward the Earth)
  {
    const g = G.hga
    const hinge = new T.Group(); hinge.name = 'HGA boom hinge'; hinge.position.set(-0.9, BU.y0, BU.z1 - 0.35); g.add(hinge)
    tube(hinge, 'HGA boom', [0, 0, 0], [0, -1.0, 0], 0.035, M.alu)
    const gim = new T.Group(); gim.position.set(0, -1.0, 0); hinge.add(gim)
    add(gim, 'HGA gimbal', new T.BoxGeometry(0.14, 0.14, 0.14), M.alu)
    const R = JW.hga.D / 2
    const prof = []
    for (let i = 0; i <= 12; i++) { const x = (R * i) / 12; prof.push(new T.Vector2(x, -0.1 + (0.1 * x * x) / (R * R))) }
    const dish = add(gim, 'HGA dish (white)', new T.LatheGeometry(prof, 48), M.dish, [0, -0.02, 0])
    dish.rotation.x = PI
    add(gim, 'HGA feed', new T.CylinderGeometry(0.03, 0.04, 0.2, 12), M.alu, [0, -0.15, 0])
    P.hga = hinge
    anchor('hga', gim, 0, -0.1, 0)
  }

  // ============================================================ the sunshield
  // the outline (MODEL corners): the fore and aft tips 4.6 m wide, the mid-boom corners at z = 0
  const tipZ = SH.tip, tipX = SH.tipHW, boomX = SH.boom
  const OUT = [[tipX, tipZ], [boomX, 0], [tipX, -tipZ], [-tipX, -tipZ], [-boomX, 0], [-tipX, tipZ]]
  const NE = 10, NR = 16
  const bnd = []
  for (let k = 0; k < 6; k++) {
    const [ax, az] = OUT[k], [bx, bz] = OUT[(k + 1) % 6]
    for (let j = 0; j < NE; j++) { const t = j / NE; bnd.push([ax + (bx - ax) * t, az + (bz - az) * t]) }
  }
  const NB = bnd.length
  const f0 = 0.06
  const fOf = (i) => f0 + (1 - f0) * (i / (NR - 1))
  const layerGeo = () => {
    const pos = new Float32Array(NB * NR * 3), uv = new Float32Array(NB * NR * 2), idx = []
    for (let i = 0; i < NR; i++) for (let j = 0; j < NB; j++) {
      const f = fOf(i), q = i * NB + j
      pos[q * 3] = bnd[j][0] * f; pos[q * 3 + 2] = bnd[j][1] * f
      uv[q * 2] = (bnd[j][0] * f) / 3; uv[q * 2 + 1] = (bnd[j][1] * f) / 3
    }
    for (let i = 0; i + 1 < NR; i++) for (let j = 0; j < NB; j++) {
      const a = i * NB + j, b = i * NB + ((j + 1) % NB), c = (i + 1) * NB + j, d = (i + 1) * NB + ((j + 1) % NB)
      idx.push(a, c, b, b, c, d)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  P.layers = []
  const membranes = new T.Group(); membranes.name = 'Sunshield membranes'; G.shield.add(membranes)
  for (let i = 0; i < SH.layers; i++) {
    const geo = layerGeo()
    const top = add(membranes, `Sunshield layer ${i + 1}`, geo, M.kapton)
    const under = add(membranes, `Sunshield layer ${i + 1} (Sun side)`, geo, i < 2 ? M.silicon : M.kaptonUnder)
    top.userData.noRound = under.userData.noRound = true
    P.layers.push({ geo, top, under, i })
  }
  /** the layer heights when tensioned: layer 5 at 0, the rest below, spaced wider toward the edges (MODEL) */
  const yT = (i, f) => -(SH.layers - 1 - i) * (SH.gap0 + SH.gapE * Math.pow(f, 1.4))
  JW.layerY = yT
  // the pallets, spreader bars, booms, the momentum flap, the membrane packs
  const pallets = {}
  for (const [key, z0, dir] of [['fore', JW.pallet.zF, 1], ['aft', JW.pallet.zA, -1]]) {
    const hinge = new T.Group(); hinge.name = `UPS pallet ${key}`; hinge.position.set(0, JW.pallet.y, z0); G.shield.add(hinge)
    const len = tipZ - Math.abs(z0)
    const g = new T.Group(); hinge.add(g)
    for (const s of [-1, 1]) tube(g, 'Pallet rail', [s * 1.2, 0, 0], [s * tipX * 0.9, 0, dir * len], 0.05, M.pallet)
    for (let k = 1; k <= 4; k++) { const t = k / 4, w = 1.2 + (tipX * 0.9 - 1.2) * t; tube(g, 'Pallet cross member', [-w, 0, dir * len * t], [w, 0, dir * len * t], 0.035, M.pallet) }
    for (let k = 0; k < 4; k++) { const t0 = k / 4, t1 = (k + 1) / 4; tube(g, 'Pallet diagonal', [-(1.2 + (tipX * 0.9 - 1.2) * t0), 0, dir * len * t0], [1.2 + (tipX * 0.9 - 1.2) * t1, 0, dir * len * t1], 0.025, M.pallet) }
    // the spreader bar at the tip: a post carrying the 5 layers' ends
    const bar = new T.Group(); bar.position.set(0, 0, dir * len); g.add(bar)
    tube(bar, 'Spreader bar', [-tipX, 0, 0], [tipX, 0, 0], 0.045, M.pallet)
    for (const s of [-1, 0, 1]) tube(bar, 'Spreader post', [s * tipX, yT(0, 1) - JW.pallet.y, 0], [s * tipX, -JW.pallet.y + 0.02, 0], 0.03, M.pallet)
    // the packed membranes (until the covers roll up)
    const pack = add(g, 'Membrane pack (covered)', new T.BoxGeometry(2.6, 0.32, len * 0.86), M.mli, [0, 0.2, dir * len * 0.5])
    pallets[key] = { hinge, g, bar, pack, len, dir }
    anchor(key === 'fore' ? 'palletF' : 'palletA', g, 1.4, 0.1, dir * len * 0.55)
  }
  {
    const flap = new T.Group(); flap.name = 'Momentum flap hinge'; flap.position.set(0, 0.02, 0); pallets.aft.bar.add(flap)
    add(flap, 'Momentum flap', new T.PlaneGeometry(4.2, 1.5), M.flap, [0, 0, -0.75]).rotation.x = PI / 2
    tube(flap, 'Flap frame', [-2.1, 0, 0], [-2.1, 0, -1.5], 0.025, M.pallet)
    tube(flap, 'Flap frame', [2.1, 0, 0], [2.1, 0, -1.5], 0.025, M.pallet)
    P.flap = flap
    anchor('flap', flap, 1.2, 0, -0.9)
  }
  P.booms = {}
  for (const s of [-1, 1]) {
    const g = new T.Group(); g.name = `Mid-boom ${s > 0 ? '+V2' : '-V2'}`; G.shield.add(g)
    const root0 = new T.Vector3(s * (BU.hx + 0.05), JW.pallet.y, 0)
    const segsB = [0.16, 0.13, 0.1].map((rr, k) => add(g, `Mid-boom stage ${k + 1}`, new T.CylinderGeometry(rr * 0.5, rr * 0.5, 1, 14), M.boom))
    const post = new T.Group(); g.add(post)
    tube(post, 'Boom spreader post', [0, yT(0, 1) - JW.pallet.y, 0], [0, -JW.pallet.y + 0.02, 0], 0.03, M.pallet)
    add(post, 'Boom tip fitting', new T.BoxGeometry(0.18, 0.18, 0.18), M.alu)
    P.booms[s] = { g, root0, segsB, post }
    anchor(s > 0 ? 'boom' : 'boomB', post, 0, 0, 0)
  }
  anchor('shield', G.shield, 4.2, 0.1, 4.2)
  anchor('layer1', G.shield, 0, 0, 0)
  anchor('layer5', G.shield, 0, 0, 0)

  // ------------------------------------------------------------ controls
  const ST = {}
  const tmpA = new T.Vector3(), tmpB = new T.Vector3()
  /** heat tint: 0 off .. 1 the layers coloured by temperature (an illustration, set by the page) */
  let heatK = 0
  const heatCols = [new T.Color('#ff5a1f'), new T.Color('#ff9a2e'), new T.Color('#d9b65a'), new T.Color('#7fa7d6'), new T.Color('#3d6fe0')]
  const heatMats = P.layers.map((L) => {
    const mt = L.top.material.clone(); const mu = L.under.material.clone()
    L.top.material = mt; L.under.material = mu
    return [mt, mu]
  })
  const setHeat = (k) => {
    heatK = k
    heatMats.forEach(([mt, mu], i) => {
      for (const m of [mt, mu]) { m.emissive.copy(heatCols[i]); m.emissiveIntensity = 0.9 * k }
    })
  }
  /**
   * state (each 0 stowed .. 1 deployed): array, hga, palletF, palletA, dta, cover, flap, boomP (+x), boomS (-x),
   * tension [5], smss, wingP (+x), wingS (-x)
   */
  const setDeploy = (st = {}) => {
    const k = (n, d = 1) => Math.min(1, Math.max(0, st[n] ?? d))
    Object.assign(ST, st)
    // array: panel 1 swings from hanging down the aft face to horizontal, the rest unfold like an accordion
    const a = k('array')
    P.panels.forEach((h, i) => { h.rotation.x = i === 0 ? (PI / 2) * (1 - a) : (i % 2 ? 1 : -1) * PI * (1 - a) * 0.985 })
    P.hga.rotation.x = (-PI / 2) * (1 - k('hga'))
    // pallets: stowed standing up (fore in front of the mirror, aft behind the ISIM)
    pallets.fore.hinge.rotation.x = (-PI / 2) * (1 - k('palletF'))
    pallets.aft.hinge.rotation.x = (PI / 2) * (1 - k('palletA'))
    const cover = k('cover')
    for (const p of Object.values(pallets)) p.pack.visible = cover < 0.5
    P.flap.rotation.x = -PI * (1 - k('flap')) + 0.35 * k('flap')
    G.ote.position.y = -JW.dta * (1 - k('dta'))
    // booms
    const bk = { 1: k('boomP'), [-1]: k('boomS') }
    for (const s of [-1, 1]) {
      const B = P.booms[s]
      const tip = new T.Vector3(s * (BU.hx + 0.05 + (boomX - BU.hx - 0.05) * bk[s]), JW.pallet.y, 0)
      const L = tip.x - B.root0.x
      B.segsB.forEach((m, j) => {
        const a0 = B.root0.x + (L * j) / 3 - s * 0.05, a1 = B.root0.x + (L * (j + 1)) / 3 + s * 0.05
        const lenS = Math.max(0.15, Math.abs(a1 - a0))
        m.position.set((a0 + a1) / 2, JW.pallet.y, 0); m.rotation.set(0, 0, PI / 2); m.scale.set(1, lenS, 1)
      })
      B.post.position.copy(tip)
      B.post.visible = cover > 0.5
    }
    // membranes
    const ten = st.tension ?? [1, 1, 1, 1, 1]
    const show = cover > 0.5 && k('palletF') > 0.99 && k('palletA') > 0.99
    for (const L of P.layers) {
      L.top.visible = L.under.visible = show
      if (!show) continue
      const t = Math.min(1, Math.max(0, ten[L.i] ?? 1))
      const pos = L.geo.attributes.position
      for (let i = 0; i < NR; i++) {
        const f = fOf(i)
        for (let j = 0; j < NB; j++) {
          const q = i * NB + j
          const bx = bnd[j][0] * f, bz = bnd[j][1] * f
          const s = bx >= 0 ? 1 : -1
          // the boom on this side pulls the sheet out sideways from its pack along the pallets
          const w = 0.22 + 0.78 * bk[s]
          const x = bx * w
          // untensioned: bunched near layer 1, hanging slack with folds (MODEL); tensioned: the layer's place
          const slack = (1 - t)
          const ang = Math.atan2(bz, bx)
          const yu = yT(0, f) - 0.04 * L.i - 0.35 * Math.sin(PI * f) * (0.4 + 0.6 * bk[s]) - 0.08 * Math.sin(ang * 11 + f * 9 + L.i) * f
          const yt = yT(L.i, f) + 0.006 * Math.sin(ang * 23 + f * 31 + L.i * 2) * f
          pos.setXYZ(q, x * (1 - 0.03 * slack * Math.sin(f * 17 + L.i)), yu * slack + yt * (1 - slack), bz)
        }
      }
      pos.needsUpdate = true
      L.geo.computeVertexNormals()
      L.geo.computeBoundingSphere()
    }
    // the secondary tripod and the wings
    const sk = k('smss')
    smss.rotation.x = JW.smss.stow * D2R * (1 - sk)
    smss.updateMatrix()
    // the upper strut: from its hinge on top of the primary to the secondary, folding at the knee
    tmpA.set(0.0, smAt.y + 0.32, smAt.z + 0.22).applyMatrix4(smss.matrix)
    const base = upBase
    const Lh = UP_HALF
    const mid = base.clone().add(tmpA).multiplyScalar(0.5)
    const d = tmpA.clone().sub(base)
    const out = Math.sqrt(Math.max(0, Lh * Lh - (d.length() / 2) ** 2))
    const perp = new T.Vector3(0, -d.z, d.y).normalize()
    if (perp.z < 0) perp.negate()
    tmpB.copy(mid).addScaledVector(perp, out)
    upA.userData.place(base, tmpB)
    upB.userData.place(tmpB, tmpA)
    knee.position.copy(tmpB)
    for (const s of [-1, 1]) wings[s].rotation.y = s * JW.wing.stow * D2R * (1 - k(s > 0 ? 'wingP' : 'wingS'))
  }
  setDeploy({})
  finish(root, opts.finish)
  return { root, groups: G, parts: P, anchors, mat: M, setDeploy, setHeat, segments: P.segments, mirror, smss, smGrp, dims: JW, get heat() { return heatK } }
}
