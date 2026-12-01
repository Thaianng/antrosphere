// APAS-75, the androgynous peripheral docking unit of the Apollo-Soyuz Test Project (1975), shared by buildSoyuz7KTM
// (soyuz7ktm.mjs) and buildAstpDM (astp-dm.mjs) so both ends are the identical unit. Browser-safe: three.js only.
// Numbers and tags: scripts/crafts/ASTP-FACTS.md ([S] sourced, [D] derived, [E] read off a photo, [M] MODEL).
// Unit frame: +y = out along the docking axis (toward the partner), y = 0 = the unit origin; the base body runs back to
// y = APAS.yBase (where it sits on the host vessel), the structural-ring interface plane is y = APAS.yIF.
//  - base and tunnel assembly: Ø 0.80 m passage [S], body Ø 1.32 [E];
//  - structural ring (the "docking collar"): interface face with two seals, 8 structural hooks [S], 4 spring push rods
//    [S], 2 guide pins and 2 sockets [S MHH "guides and sockets in the docking collars"; places E];
//  - guide ring with three spade-shaped guides (petals) facing OUTWARD [S MHH], 120 deg apart, tips on Ø 2.03 m [S];
//    3 capture latches at the petal roots and 3 body-mounted catches between them [S press kit fig.; places E];
//  - six attenuators in three V pairs from the base to the guide ring [S count]: US side hydraulic (DM), Soviet side
//    electromechanical ball-screw (Soyuz) [S], opts.side picks the look;
//  - the guide ring extends APAS.stroke for the active role (setExtend), the hooks close (setHooks), the capture latches
//    swing (setCapture). Pivots: pivot_APAS_guide_ring (translate +y), pivot_APAS_hook_k, pivot_APAS_capture_latch_k.
// The attenuators re-aim in setExtend (in a GLB they stay as built: export retracted, re-aim in Unreal if extended).
import * as T from 'three'
import { pivot } from './finish.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const APAS = {
  rPass: 0.40, // Ø 0.80 m passage [S Wikipedia/Syromiatnikov "about 800 mm"]
  rStruct: 0.65, // structural ring outer radius: Ø 1.30, the 1.3 m system-diameter limit [S Wikipedia] taken for the collar [E]
  yIF: 0.30, // interface plane above the origin [M]
  yBase: -0.30, // the base body's foot [M]
  rBase: 0.66, // base body radius [E photos]
  guide: { rIn: 0.665, rOut: 0.745, y0: 0.215, y1: 0.28 }, // retracted: just behind the interface plane [M]
  petal: { tilt: 40, len: 0.42, half: 0.36, t: 0.012 }, // root on the ring's rim, tip radius 0.745 + 0.42 sin 40 = 1.015 -> Ø 2.03 [S/D]
  stroke: 0.30, // guide ring travel, active unit [M]
  nHooks: 8, // structural latches [S press kit]
  petalAz: [90, 210, 330], // petal azimuths, deg from +x toward +z [M]
}
const D2R = Math.PI / 180
const Y = new T.Vector3(0, 1, 0)
const polar = (r, az, y = 0) => new T.Vector3(Math.cos(az * D2R) * r, y, Math.sin(az * D2R) * r)
const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)

export const APAS_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  return {
    ring: std('APAS structural ring (machined aluminium)', 0xc8ccd0, 0.34, 0.85, { userData: { kind: 'brushed' } }),
    body: std('APAS base and tunnel (anodised aluminium)', 0xa3a9ae, 0.45, 0.7, { side: T.DoubleSide, userData: { kind: 'brushed' } }),
    tunnel: std('APAS tunnel bore (machined aluminium)', 0xbfc3c6, 0.3, 0.85, { side: T.DoubleSide, userData: { kind: 'brushed' } }),
    guide: std('APAS guide ring (aluminium)', 0xbdc1c5, 0.38, 0.8, { userData: { kind: 'brushed' } }),
    petal: std('APAS guide petal (light grey paint)', 0xd9dad6, 0.5, 0.15, { side: T.DoubleSide, userData: { kind: 'paint' } }),
    steel: std('APAS latch and hook steel', 0x8a8f94, 0.35, 0.9, { userData: { kind: 'brushed' } }),
    screw: std('APAS ball-screw attenuator (steel)', 0xaeb2b6, 0.3, 0.9, { userData: { kind: 'brushed' } }),
    chrome: std('APAS attenuator rod (chromed steel)', 0xdfe2e5, 0.12, 1.0, { userData: { kind: 'brushed' } }),
    housing: std('APAS attenuator housing (anodised aluminium)', 0x8e9499, 0.45, 0.7, { userData: { kind: 'brushed' } }),
    boot: std('APAS attenuator boot (black rubber)', 0x1f2022, 0.8, 0.0, { userData: { kind: null } }),
    seal: std('APAS interface seal (rubber)', 0x18191a, 0.75, 0.0, { userData: { kind: null } }),
    dark: std('APAS black anodised fittings', 0x2a2c2f, 0.5, 0.5, { userData: { kind: 'brushed' } }),
    box: std('APAS drive and latch actuator case (grey paint)', 0x9ea3a3, 0.55, 0.3, { userData: { kind: 'paint' } }),
    connector: std('APAS umbilical connector (gold-passivated)', 0xb89a55, 0.35, 0.9, { userData: { kind: 'brushed' } }),
  }
}

/**
 * build one APAS-75 unit. opts: mat (APAS_MAT()), side 'us' | 'soviet' (attenuator look), extend 0..1 (guide ring out),
 * hooks 0..1 (closed), capture 0..1 (latches swung shut), name. Returns {root, guideRing, hooks, captures, setExtend,
 * setHooks, setCapture, dims: APAS}.
 */
export function buildAPAS75(opts = {}) {
  const M = opts.mat ?? APAS_MAT()
  const side = opts.side ?? 'us'
  const root = new T.Group(); root.name = opts.name ?? `APAS-75 docking unit (${side === 'us' ? 'US, hydraulic attenuators' : 'Soviet, ball-screw attenuators'})`
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const aim = (m, A, B) => { m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, B.clone().sub(A).normalize()); return m }
  const tube = (g, name, A, B, r, mat, sides = 12) => aim(add(g, name, new T.CylinderGeometry(r, r, A.distanceTo(B), sides), mat), A, B)
  const G = APAS.guide, PT = APAS.petal

  // ------------------------------------------------------------ base and tunnel assembly
  add(root, 'APAS base body', lathe([[APAS.rBase - 0.01, APAS.yBase], [APAS.rBase, APAS.yBase + 0.02], [APAS.rBase, 0.10], [APAS.rStruct - 0.01, 0.17], [APAS.rStruct - 0.02, 0.2]]), M.body)
  add(root, 'APAS tunnel bore', new T.CylinderGeometry(APAS.rPass, APAS.rPass, APAS.yIF - APAS.yBase, 96, 1, true), M.tunnel, [0, (APAS.yIF + APAS.yBase) / 2, 0])
  add(root, 'APAS base flange', new T.TorusGeometry(APAS.rBase + 0.005, 0.018, 8, 96).rotateX(Math.PI / 2), M.ring, [0, APAS.yBase + 0.02, 0])
  {
    // bolt circle on the base flange
    const bz = []
    for (let k = 0; k < 48; k++) { const p = polar(APAS.rBase + 0.015, (k + 0.5) * 7.5, APAS.yBase + 0.04); bz.push(new T.CylinderGeometry(0.008, 0.008, 0.012, 6).translate(p.x, p.y, p.z)) }
    add(root, 'APAS base flange bolts', mergeGeometries(bz), M.steel)
  }
  // three drive boxes (ring drive, hook drive, the attenuator control) on the base body between the attenuator pairs [E photos]
  for (const [az, name, w] of [[90, 'APAS hook drive (structural latches)', 0.24], [210, 'APAS guide ring drive', 0.2], [330, 'APAS attenuator control unit', 0.2]]) {
    const p = polar(APAS.rBase + 0.05, az, -0.08)
    const b = add(root, name, new T.BoxGeometry(w, 0.16, 0.1), M.box, p.toArray())
    b.rotation.y = -az * D2R + Math.PI / 2
    // its cable run down the body
    tube(root, `${name} cable`, polar(APAS.rBase + 0.012, az + 8, -0.16), polar(APAS.rBase + 0.012, az + 8, APAS.yBase + 0.03), 0.012, M.dark, 8)
  }
  // ------------------------------------------------------------ the structural ring (interface face at yIF)
  const yS0 = 0.2
  add(root, 'APAS structural ring', lathe([[APAS.rPass, yS0], [APAS.rStruct - 0.01, yS0], [APAS.rStruct, yS0 + 0.01], [APAS.rStruct, APAS.yIF - 0.01], [APAS.rStruct - 0.01, APAS.yIF], [APAS.rPass, APAS.yIF]]), M.ring)
  for (const [r, n] of [[0.43, 'inner'], [0.47, 'outer']]) add(root, `APAS interface seal (${n})`, new T.TorusGeometry(r, 0.007, 8, 128).rotateX(Math.PI / 2), M.seal, [0, APAS.yIF + 0.001, 0])
  {
    // the face's screw pattern (flush screws, a ring near the bore and one near the rim)
    const bz = []
    for (const [r, n] of [[0.415, 64], [0.625, 72]]) for (let k = 0; k < n; k++) { const p = polar(r, (k + 0.5) * 360 / n, APAS.yIF); bz.push(new T.CylinderGeometry(0.006, 0.006, 0.004, 6).translate(p.x, p.y + 0.001, p.z)) }
    add(root, 'APAS ring face screws', mergeGeometries(bz), M.steel)
  }
  // guide pins and sockets (2 + 2) [S MHH; E places]
  for (const az of [0, 180]) {
    const p = polar(0.56, az, APAS.yIF)
    add(root, 'APAS alignment pin', new T.ConeGeometry(0.022, 0.05, 16), M.steel, [p.x, p.y + 0.025, p.z])
    add(root, 'APAS alignment pin base', new T.CylinderGeometry(0.03, 0.03, 0.006, 16), M.steel, [p.x, p.y + 0.003, p.z])
  }
  for (const az of [90, 270]) {
    const p = polar(0.56, az, APAS.yIF)
    add(root, 'APAS alignment socket', new T.TorusGeometry(0.026, 0.008, 8, 20).rotateX(Math.PI / 2), M.steel, [p.x, p.y + 0.002, p.z])
  }
  // four spring push rods (separation) [S]
  for (let k = 0; k < 4; k++) {
    const p = polar(0.555, 45 + 90 * k, APAS.yIF)
    add(root, 'APAS spring push rod', new T.CylinderGeometry(0.018, 0.018, 0.016, 16), M.chrome, [p.x, p.y + 0.008, p.z])
    add(root, 'APAS push rod bushing', new T.TorusGeometry(0.024, 0.005, 6, 20).rotateX(Math.PI / 2), M.dark, [p.x, p.y + 0.002, p.z])
  }
  // two umbilical connectors [E photos]
  for (const az of [135, 315]) {
    const p = polar(0.58, az, APAS.yIF)
    const c = add(root, 'APAS umbilical connector', new T.BoxGeometry(0.07, 0.014, 0.04), M.connector, [p.x, p.y + 0.007, p.z]); c.rotation.y = -az * D2R
  }
  // structural hooks: 8 round the ring [S]; each hook body in a slot on the face, the claw on a pivot (tangent axis)
  const hooks = []
  for (let k = 0; k < APAS.nHooks; k++) {
    const az = 22.5 + 45 * k
    const rad = polar(1, az), tan = new T.Vector3(-rad.z, 0, rad.x)
    const base = polar(0.52, az, APAS.yIF)
    const hs = add(root, 'APAS hook housing', new T.BoxGeometry(0.11, 0.014, 0.05), M.dark, [base.x, base.y + 0.007, base.z]); hs.rotation.y = -az * D2R + Math.PI / 2
    const at = polar(0.535, az, APAS.yIF + 0.014)
    const hp = pivot(root, `APAS_hook_${k + 1}`, at, tan)
    const h = new T.Group(); h.name = 'APAS structural hook'; hp.add(h)
    h.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tan, Y, rad))
    add(h, 'APAS hook shank', new T.BoxGeometry(0.03, 0.012, 0.07), M.steel, [0, 0.006, -0.03])
    add(h, 'APAS hook claw', new T.TorusGeometry(0.018, 0.006, 6, 12, Math.PI).rotateY(Math.PI / 2), M.steel, [0, 0.012, -0.065])
    add(h, 'APAS hook pin', new T.CylinderGeometry(0.008, 0.008, 0.045, 10).rotateZ(Math.PI / 2), M.steel, [0, 0.004, 0])
    hooks.push({ hp, tan })
  }

  // ------------------------------------------------------------ the guide ring with its three petals (moves as one)
  const gr = pivot(root, 'APAS_guide_ring', [0, 0, 0], Y)
  add(gr, 'APAS guide ring', lathe([[G.rIn, G.y0], [G.rOut, G.y0], [G.rOut, G.y1], [G.rIn + 0.02, G.y1], [G.rIn, G.y1 - 0.02]]), M.guide)
  {
    const bz = []
    for (let k = 0; k < 60; k++) { const p = polar(G.rOut - 0.02, (k + 0.5) * 6, G.y1); bz.push(new T.CylinderGeometry(0.006, 0.006, 0.006, 6).translate(p.x, p.y + 0.002, p.z)) }
    add(gr, 'APAS guide ring screws', mergeGeometries(bz), M.steel)
  }
  // the spade: in petal space u along the root chord, v up the guide
  const spade = new T.Shape()
  {
    const h = PT.half
    spade.moveTo(-h, 0); spade.lineTo(h, 0); spade.lineTo(h * 0.86, 0.2); spade.quadraticCurveTo(h * 0.55, 0.37, 0.05, PT.len); spade.lineTo(-0.05, PT.len); spade.quadraticCurveTo(-h * 0.55, 0.37, -h * 0.86, 0.2); spade.lineTo(-h, 0)
  }
  const petalGeo = new T.ExtrudeGeometry(spade, { depth: PT.t, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 12 }).translate(0, 0, -PT.t / 2)
  const captures = []
  APAS.petalAz.forEach((az, k) => {
    const rad = polar(1, az), tan = new T.Vector3(-rad.z, 0, rad.x)
    const dir = rad.clone().multiplyScalar(Math.sin(PT.tilt * D2R)).addScaledVector(Y, Math.cos(PT.tilt * D2R)).normalize()
    const nrm = new T.Vector3().crossVectors(tan, dir).normalize() // points inward-and-up (the guide face)
    const pg = new T.Group(); pg.name = `APAS guide petal ${k + 1}`; gr.add(pg)
    pg.position.copy(polar(G.rOut - 0.012, az, G.y1 - 0.01))
    pg.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tan, dir, nrm))
    add(pg, 'APAS guide petal', petalGeo, M.petal)
    // stiffeners on the back (outer) face and an edge rim along the sides
    for (const u of [-0.17, 0, 0.17]) add(pg, 'APAS petal stiffener', new T.BoxGeometry(0.022, PT.len * (u === 0 ? 0.9 : 0.55), 0.026), M.guide, [u, PT.len * (u === 0 ? 0.45 : 0.275), -PT.t / 2 - 0.013])
    add(pg, 'APAS petal root bracket', new T.BoxGeometry(PT.half * 1.8, 0.05, 0.05), M.guide, [0, 0.025, -PT.t / 2 - 0.02])
    // capture latch at the root, guide face side: a housing and its swinging latch (pivot on the petal's u axis)
    add(pg, 'APAS capture latch housing', new T.BoxGeometry(0.12, 0.07, 0.04), M.box, [0, 0.06, PT.t / 2 + 0.02])
    const at = new T.Vector3(0, 0.095, PT.t / 2 + 0.03)
    const lp = pivot(pg, `APAS_capture_latch_${k + 1}`, at.toArray(), tan)
    add(lp, 'APAS capture latch', new T.BoxGeometry(0.05, 0.075, 0.016), M.steel, [0, 0.03, 0.004])
    add(lp, 'APAS capture latch pin', new T.CylinderGeometry(0.008, 0.008, 0.07, 10).rotateZ(Math.PI / 2), M.steel, [0, 0, 0])
    captures.push(lp)
  })
  // body-mounted catches between the petals, on the guide ring's inner rim [S press kit; E place]
  for (const az of APAS.petalAz.map((a) => a + 60)) {
    const p = polar(G.rIn + 0.035, az, G.y1)
    const c = add(gr, 'APAS body-mounted catch', new T.BoxGeometry(0.08, 0.03, 0.05), M.steel, [p.x, p.y + 0.015, p.z]); c.rotation.y = -az * D2R + Math.PI / 2
  }

  // ------------------------------------------------------------ six attenuators in three V pairs
  // lower clevises on lugs on the base body, upper ones under the guide ring [S count; E/M geometry]
  const att = []
  // one threaded screw geometry shared by the six (a cylinder with a helical ridge baked into its radius)
  let screw = null
  const screwGeo = () => {
    if (screw) return screw
    const L = 0.56, geo = new T.CylinderGeometry(0.019, 0.019, L, 16, 224, true), P = geo.attributes.position
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x)
      const ph = (y / 0.012) * Math.PI * 2 + a, k = 1 + 0.18 * Math.max(0, Math.cos(ph)) ** 3
      P.setXYZ(i, x * k, y, z * k)
    }
    geo.computeVertexNormals()
    return (screw = geo)
  }
  const yLo = APAS.yBase + 0.07, rLo = APAS.rBase + 0.08, rUp = 0.715
  APAS.petalAz.map((a) => a + 60).forEach((c) => {
    for (const s of [-1, 1]) {
      const A = polar(rLo, c + s * 12, yLo), Bu = polar(rUp, c + s * 40, G.y0)
      // lug on the base body (lower) and on the guide ring (upper, moves with it)
      tube(root, 'APAS attenuator lower lug', polar(APAS.rBase - 0.01, c + s * 12, yLo), A, 0.022, M.housing, 10)
      add(root, 'APAS attenuator lower clevis', new T.SphereGeometry(0.03, 14, 10), M.steel, A.toArray())
      add(gr, 'APAS attenuator upper clevis', new T.SphereGeometry(0.026, 14, 10), M.steel, Bu.toArray())
      add(gr, 'APAS attenuator upper lug', new T.CylinderGeometry(0.02, 0.02, 0.03, 10), M.housing, [Bu.x, G.y0 + 0.008, Bu.z])
      const hous = add(root, side === 'us' ? 'APAS hydraulic attenuator cylinder' : 'APAS ball-screw attenuator housing', new T.CylinderGeometry(0.034, 0.034, 0.3, 18), M.housing)
      let rod
      if (side === 'us') {
        rod = add(root, 'APAS hydraulic attenuator rod', new T.CylinderGeometry(0.016, 0.016, 0.56, 12), M.chrome)
      } else {
        // a threaded screw: a cylinder with a helical ridge baked into its radius
        rod = add(root, 'APAS ball-screw rod', screwGeo(), M.screw)
      }
      // a boot / nut where the rod enters the housing
      const nut = add(root, side === 'us' ? 'APAS attenuator rod seal' : 'APAS ball-screw nut', new T.CylinderGeometry(0.03, 0.036, 0.03, 16), side === 'us' ? M.boot : M.dark)
      att.push({ A, Bu, hous, rod, nut })
    }
  })
  let ext = 0
  const placeAtt = () => {
    const dy = new T.Vector3(0, ext * APAS.stroke, 0)
    for (const a of att) {
      const B = a.Bu.clone().add(dy), d = B.clone().sub(a.A).normalize()
      const q = new T.Quaternion().setFromUnitVectors(Y, d)
      a.hous.quaternion.copy(q); a.hous.position.copy(a.A).addScaledVector(d, 0.15 + 0.02)
      a.nut.quaternion.copy(q); a.nut.position.copy(a.A).addScaledVector(d, 0.32 + 0.02)
      // the rod hangs from the upper clevis back toward the housing
      a.rod.quaternion.copy(q); a.rod.position.copy(B).addScaledVector(d, -0.28 - 0.02)
    }
  }
  const setExtend = (f) => { ext = Math.max(0, Math.min(1, f)); gr.position.y = ext * APAS.stroke; placeAtt() }
  const setHooks = (f) => { for (const h of hooks) h.hp.quaternion.setFromAxisAngle(h.tan, -f * 0.9) }
  const setCapture = (f) => { for (const lp of captures) lp.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), f * 0.8) }
  setExtend(opts.extend ?? 0)
  if (opts.hooks) setHooks(opts.hooks)
  if (opts.capture) setCapture(opts.capture)
  return { root, guideRing: gr, hooks: hooks.map((h) => h.hp), captures, setExtend, setHooks, setCapture, dims: APAS }
}
