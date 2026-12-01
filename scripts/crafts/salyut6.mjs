// Salyut 6 (DOS-5-1, 17K No. 125; 1977-82), shared by Antrosphere and the teardown page (browser-safe: three.js only).
// Numbers: teardown/soyuz37-shared/FACTS.md §0c. Metres.
// Frame: +y = Salyut +X, from the aft docking port (y = 0) to the forward port's face (y = 14.4); +z = Salyut +Z, "up",
// the side of the top solar array; -z = "down", where the BST-1M compartment opens to space [S MHH]; x = -Salyut Y.
// Hull, aft -> forward [S BR, MHH; split RO/AO MODEL]: aft docking unit 0 -> 0.7 (Igla, the propellant-transfer
// ports); AO + large RO, Ø 4.15, 0.7 -> 6.7 (the two 300 kgf main engines either side of the aft port, four attitude
// thruster clusters round the rim, the BST-1M cover Ø ≈1.7 m MODEL on -z); the cone 6.7 -> 7.9 to Ø 2.9; the small
// RO, Ø 2.9, 7.9 -> 11.4, carrying the three arrays (±x and +z, 7.0 x 2.6 m each MODEL, root at y ≈ 10, rotating
// about their own long axes; antennas at their tips [S MHH]); the transfer compartment (PkhO) Ø 2.0, 11.4 -> 14.4
// with the side EVA hatch and the forward docking unit. Inside (for the section): the conical BST-1M housing in the
// large RO, the Kristall furnace, the central control post with two seats, the intermediate chamber in the AO.
// Colours [E, photos]: light grey-green blankets with darker ribs; arrays dark blue with grey backs; bare docking units.
import * as T from 'three'
import { finish, blanketTex, markPivot } from './finish.mjs'

export const S6 = {
  dockA: { y0: 0, y1: 0.7, r: 0.675 },
  big: { y0: 0.7, y1: 6.7, r: 2.075, ao: 4.0 },
  cone: { y0: 6.7, y1: 7.9 },
  small: { y0: 7.9, y1: 11.4, r: 1.45 },
  pkho: { y0: 11.4, y1: 13.7, r: 1.0 },
  dockF: { y0: 13.7, y1: 14.4, r: 0.675 },
  wing: { L: 7.0, W: 2.6, y: 10.0 },
  bst: { y: 4.5, r: 0.85 },
  L: 14.4,
}

function canvasTex(w, h, draw, srgb = true, rep = [1, 1]) {
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null
  if (!c) return null
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(...rep)
  t.anisotropy = 8
  return t
}
/** the arrays: dark blue cells in a grid, light busbars */
function cellMap() {
  return canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = '#121d36'; g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16 + y / 12) % 2 ? '#1b2a4d' : '#182647'; g.fillRect(x + 1, y + 1, 14, 10) }
    g.fillStyle = '#8f99a3'
    for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 4)
    g.fillRect(w / 2 - 2, 0, 4, h)
    g.strokeStyle = '#a8b0b8'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6)
  }, true, [1, 1])
}
/** the hull blankets' ribs: darker stitched bands every ~0.4 m round the hull */
function ribMap() {
  return canvasTex(256, 1024, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(70,80,60,.35)'; g.fillRect(0, y, w, 5); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, y + 5, w, 2) }
  }, true, [1, 1])
}

export const S6_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const bl = typeof document !== 'undefined' ? blanketTex({ base: '#a9ae96', seed: 61, tileM: 1.2 }) : null
  return {
    hull: std('Insulation blanket (grey-green)', 0xffffff, 0.88, 0.0, { map: bl, color: bl ? 0xffffff : 0xa9ae96, side: T.DoubleSide }),
    hullRib: std('Insulation blanket ribs (grey-green)', 0xa3a890, 0.88, 0.0, { map: ribMap(), side: T.DoubleSide }),
    dark: std('Black hardware', 0x232427, 0.55, 0.3),
    rad: std('Radiator panel (white paint)', 0xe4e6e1, 0.5, 0.05, { side: T.DoubleSide }),
    steel: std('Docking steel', 0xc3c6c9, 0.3, 0.9, { side: T.DoubleSide }),
    frame: std('Aluminium frame', 0xa9adb0, 0.4, 0.8, { side: T.DoubleSide }),
    nozzle: std('Nozzle', 0x4d4a46, 0.45, 0.8, { side: T.DoubleSide }),
    cells: std('Solar array front (cells)', 0xffffff, 0.3, 0.5, { map: cellMap() }),
    back: std('Solar array back (grey)', 0x8a8e92, 0.6, 0.3),
    white: std('White paint (antennas)', 0xeeeee9, 0.5, 0.05, { side: T.DoubleSide }),
    glass: std('Window glass', 0x1d2a33, 0.08, 0.2, { emissive: 0x05090c }),
    cover: std('BST-1M cover (white paint)', 0xdcdcd4, 0.55, 0.05, { side: T.DoubleSide }),
    hatch: std('Hatch cover (grey paint)', 0x8d8f86, 0.6, 0.1),
    cabin: std('Cabin lining (pale green paint)', 0xb9c7b0, 0.8, 0.0, { side: T.DoubleSide }),
    furnace: std('Kristall furnace case (grey paint)', 0x7f8489, 0.5, 0.4),
    seat: std('Control-post seat (blue cloth)', 0x3d4f6b, 0.85, 0.0),
  }
}

/**
 * returns {root, groups:{hull, aft, bst, wings:[L,R,top], pkho, inside}, anchors, mat, setWings(deg), setBst(open)}
 */
export function buildSalyut6(opts = {}) {
  const M = opts.mat ?? S6_MAT()
  const Y = new T.Vector3(0, 1, 0)
  const D2R = Math.PI / 180
  const root = new T.Group(); root.name = 'Salyut 6'
  const grp = (k, name) => { const g = new T.Group(); g.name = name; root.add(g); return g }
  const G = { hull: grp('hull', 'Work compartment (RO)'), aft: grp('aft', 'Aft assembly compartment (AO) + aft port'), pkho: grp('pkho', 'Transfer compartment (PkhO) + forward port'), bst: grp('bst', 'BST-1M telescope'), inside: grp('inside', 'Inside') }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 128) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
  // lathe angle convention: x = r sin(phi), z = r cos(phi); `polar` here is (x, z) at azimuth az from +x toward +z
  const polar = (r, az) => [Math.cos(az * D2R) * r, Math.sin(az * D2R) * r]
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const Bg = S6.big, Sm = S6.small, Pk = S6.pkho
  /** the hull's outer radius at y */
  const hullR = (y) => y < Bg.y0 ? 0 : y <= Bg.y1 ? Bg.r : y <= S6.cone.y1 ? Bg.r + (Sm.r - Bg.r) * (y - Bg.y1) / (S6.cone.y1 - Bg.y1) : y <= Sm.y1 ? Sm.r : y <= Pk.y1 ? Pk.r : 0
  const onHull = (g, name, geo, mat, y, az, lift = 0) => {
    const [x, z] = polar(hullR(y) + lift, az)
    const m = add(g, name, geo, mat, [x, y, z])
    m.quaternion.setFromUnitVectors(Y, new T.Vector3(Math.cos(az * D2R), 0, Math.sin(az * D2R)))
    return m
  }

  // ===================================================================== hull shells
  {
    add(G.aft, 'AO (aft assembly compartment), ribbed', new T.CylinderGeometry(Bg.r, Bg.r, Bg.ao - Bg.y0, 160, 1, true), M.hullRib, [0, (Bg.y0 + Bg.ao) / 2, 0])
    add(G.hull, 'RO large section', new T.CylinderGeometry(Bg.r, Bg.r, Bg.y1 - Bg.ao, 160, 1, true), M.hull, [0, (Bg.ao + Bg.y1) / 2, 0])
    add(G.hull, 'RO conical transition', new T.CylinderGeometry(Sm.r, Bg.r, S6.cone.y1 - S6.cone.y0, 160, 1, true), M.hull, [0, (S6.cone.y0 + S6.cone.y1) / 2, 0])
    add(G.hull, 'RO small section', new T.CylinderGeometry(Sm.r, Sm.r, Sm.y1 - Sm.y0, 128, 1, true), M.hull, [0, (Sm.y0 + Sm.y1) / 2, 0])
    add(G.hull, 'RO, inside', lathe([[Bg.r - 0.03, Bg.ao], [Bg.r - 0.03, Bg.y1], [Sm.r - 0.03, S6.cone.y1], [Sm.r - 0.03, Sm.y1]], 96), M.cabin)
    add(G.aft, 'AO, inside', new T.CylinderGeometry(Bg.r - 0.03, Bg.r - 0.03, Bg.ao - Bg.y0, 96, 1, true), M.cabin, [0, (Bg.y0 + Bg.ao) / 2, 0])
    for (const y of [Bg.y0 + 0.02, Bg.ao, Bg.y1, S6.cone.y1, Sm.y1 - 0.02]) add(y < Bg.ao + 0.01 ? G.aft : G.hull, 'Hull frame ring', new T.TorusGeometry(hullR(y) + 0.004, 0.022, 8, 160).rotateX(Math.PI / 2), M.frame, [0, y, 0])
    // the radiator strips along the large section (white, between the ribs) [E photos]
    for (let k = 0; k < 8; k++) {
      const az = 22.5 + 45 * k
      if (Math.abs(az - 270) < 30) continue // the BST cover side (-z)
      // a curved strip hugging the hull (lathe angle theta = 90 deg - az), 0.55 m wide
      const w = 0.55 / Bg.r
      add(G.hull, 'Radiator panel', new T.CylinderGeometry(Bg.r + 0.008, Bg.r + 0.008, Bg.y1 - Bg.ao - 0.4, 12, 1, true, (90 - az) * D2R - w / 2, w), M.rad, [0, (Bg.ao + Bg.y1) / 2, 0])
    }
    // the aft bulkhead of the AO (flat), round the aft docking unit
    add(G.aft, 'AO aft bulkhead', new T.RingGeometry(S6.dockA.r - 0.02, Bg.r + 0.002, 128).rotateX(Math.PI / 2), M.frame, [0, Bg.y0, 0])
    // the step from the small section down to the PkhO: an annular bulkhead
    add(G.pkho, 'RO / PkhO bulkhead', new T.RingGeometry(Pk.r - 0.01, Sm.r + 0.002, 96).rotateX(-Math.PI / 2), M.frame, [0, Sm.y1, 0])
  }
  // ===================================================================== aft: docking unit, ODU engines, thrusters
  {
    const g = G.aft, D = S6.dockA
    add(g, 'Aft docking unit (drogue, Igla, propellant ports)', lathe([[D.r, D.y1], [D.r, D.y0 + 0.12], [D.r - 0.05, D.y0]], 96), M.steel)
    add(g, 'Aft drogue (receiving cone)', lathe([[D.r - 0.05, D.y0 + 0.005], [0.12, D.y0 + 0.5]], 64), M.steel)
    for (let k = 0; k < 2; k++) { const [x, z] = polar(D.r - 0.13, 90 + 180 * k); add(g, 'Propellant transfer port', new T.CylinderGeometry(0.05, 0.05, 0.05, 16), M.dark, [x, D.y0 + 0.07, z]) }
    // two main engines (S5.79-family, 300 kgf) on ±x, 1.2 m off the axis [S MHH; MODEL offset]
    for (const s of [-1, 1]) {
      add(g, 'ODU main engine (300 kgf)', lathe([[0.2, Bg.y0 - 0.55], [0.15, Bg.y0 - 0.32], [0.07, Bg.y0 - 0.1], [0.09, Bg.y0]], 32), M.nozzle, [s * 1.2, 0, 0])
      add(g, 'ODU engine mount', new T.CylinderGeometry(0.14, 0.17, 0.08, 24), M.dark, [s * 1.2, Bg.y0 - 0.04, 0])
    }
    // four attitude-thruster clusters round the rim (32 x 14 kgf in all [S MHH])
    for (let k = 0; k < 4; k++) {
      const az = 45 + 90 * k
      const c = onHull(g, 'Attitude thruster cluster', new T.BoxGeometry(0.34, 0.22, 0.4), M.dark, 0.95, az, 0.1)
      for (const [dy, dz] of [[-0.06, -0.1], [-0.06, 0.1], [0.06, -0.1], [0.06, 0.1]]) {
        const n = add(c, 'Attitude thruster (14 kgf)', new T.CylinderGeometry(0.025, 0.04, 0.08, 10), M.nozzle, [dz, 0.14, dy])
        n.userData.k = k
      }
    }
    anchor('aftPort', g, 0.6, 0.35, 0.3)
    anchor('odu', g, 1.2, -0.3, 0.2)
  }
  // ===================================================================== PkhO and the forward port
  {
    const g = G.pkho, D = S6.dockF
    add(g, 'PkhO (transfer compartment)', lathe([[Pk.r, Sm.y1], [Pk.r, 12.9], [0.72, Pk.y1]], 96), M.hull)
    add(g, 'PkhO, inside', lathe([[Pk.r - 0.03, Sm.y1], [Pk.r - 0.03, 12.9], [0.69, Pk.y1]], 64), M.cabin)
    add(g, 'Forward docking unit', lathe([[0.72, Pk.y1], [D.r, Pk.y1 + 0.08], [D.r, D.y1 - 0.1], [D.r - 0.05, D.y1]], 96), M.steel)
    add(g, 'Forward drogue (receiving cone)', lathe([[D.r - 0.05, D.y1 - 0.005], [0.12, D.y1 - 0.5]], 64), M.steel)
    // the side EVA hatch (+x) and seven portholes [S BR, RC]
    onHull(g, 'EVA hatch (Ø 1.0 m)', new T.CylinderGeometry(0.5, 0.5, 0.05, 48), M.hatch, 12.2, 0, 0.0)
    onHull(g, 'EVA hatch rim', new T.TorusGeometry(0.5, 0.03, 8, 48).rotateX(Math.PI / 2), M.frame, 12.2, 0, 0.02)
    for (let k = 0; k < 7; k++) {
      const az = 45 + k * 45, y = k % 2 ? 11.85 : 12.55
      onHull(g, 'PkhO porthole', new T.CylinderGeometry(0.08, 0.08, 0.03, 24), M.glass, y, az, 0.0)
    }
    // Igla antennas on the PkhO (MODEL): two masts with small dishes
    for (const az of [135, 225]) {
      const [x0, z0] = polar(Pk.r - 0.01, az), [x1, z1] = polar(Pk.r + 0.55, az)
      tube(g, 'Igla antenna mast', [x0, 12.6, z0], [x1, 12.85, z1], 0.025, M.frame, 8)
      const d = add(g, 'Igla dish', new T.SphereGeometry(0.2, 24, 8, 0, Math.PI * 2, 0, 0.75), M.white)
      const n = new T.Vector3(x1 - x0, 0.25, z1 - z0).normalize()
      d.quaternion.setFromUnitVectors(Y, n.clone().negate()); d.position.set(x1, 12.85, z1).addScaledVector(n, 0.195)
    }
    anchor('pkho', g, 0.75, 12.2, 0.5)
    anchor('fwdPort', g, 0.6, 14.1, 0.3)
    anchor('eva', g, Pk.r + 0.1, 12.2, 0.0)
  }
  // ===================================================================== windows on the RO (≈20 [E])
  for (let k = 0; k < 14; k++) {
    const y = k < 6 ? 8.3 + (k % 3) * 1.0 : k < 10 ? 5.2 + (k % 2) * 0.9 : 2.0 + (k % 2) * 1.2
    const az = (k * 77 + 30) % 360
    if (Math.abs(az - 270) < 40 && y > 3.5 && y < 5.6) continue
    onHull(k < 10 ? G.hull : G.aft, 'RO porthole', new T.CylinderGeometry(0.09, 0.09, 0.03, 24), M.glass, y, az, 0.0)
  }
  // ===================================================================== BST-1M: the cover on -z (opens on a hinge)
  const bstLid = new T.Group(); bstLid.name = 'BST-1M cover (hinged)'
  {
    const g = G.bst, b = S6.bst
    add(g, 'BST-1M cover ring', new T.TorusGeometry(b.r + 0.04, 0.04, 8, 64), M.frame, [0, b.y, -Bg.r - 0.03])
    bstLid.position.set(0, b.y + b.r + 0.05, -Bg.r - 0.06); g.add(bstLid)
    add(bstLid, 'BST-1M cover (Ø ≈1.7 m)', new T.CylinderGeometry(b.r + 0.06, b.r + 0.06, 0.06, 64).rotateX(Math.PI / 2), M.cover, [0, -b.r - 0.05, 0])
    add(bstLid, 'Cover hinge', new T.CylinderGeometry(0.04, 0.04, 0.5, 12).rotateZ(Math.PI / 2), M.dark, [0, 0, 0.01])
    add(g, 'Cover hinge bracket', new T.BoxGeometry(0.5, 0.06, 0.08), M.dark, [0, b.y + b.r + 0.05, -Bg.r - 0.025])
    // inside: the conical housing of the telescope, the 1.5 m mirror at its base [S MHH, RU-S6]
    add(G.inside, 'Science compartment (conical housing of the BST-1M)', lathe([[b.r - 0.01, -Bg.r + 0.02], [1.0, -0.2], [0.55, 1.4]].map(([r, z]) => [r, z]), 64), M.frame).rotateX(Math.PI / 2).position.set(0, b.y, 0)
    add(G.inside, 'BST-1M primary mirror (1.5 m)', new T.CylinderGeometry(0.75, 0.75, 0.08, 64).rotateX(Math.PI / 2), M.steel, [0, b.y, 0.67])
    anchor('bst', g, 0.5, b.y + 0.3, -Bg.r - 0.15)
  }
  // ===================================================================== solar arrays: ±x and +z, roots at y = 10
  const wings = []
  {
    const W = S6.wing
    for (const [az, name] of [[0, 'Solar array +x'], [180, 'Solar array -x'], [90, 'Solar array top (+z)']]) {
      const dir = new T.Vector3(Math.cos(az * D2R), 0, Math.sin(az * D2R))
      const base = dir.clone().multiplyScalar(Sm.r)
      // the rotary joint (motor, Sun sensor) on the hull, a boom to the array
      onHull(G.hull, 'Array drive (rotary joint)', new T.CylinderGeometry(0.18, 0.2, 0.25, 24), M.dark, W.y, az, 0.12)
      const pivot = new T.Group(); pivot.name = name; pivot.position.set(base.x + dir.x * 0.25, W.y, base.z + dir.z * 0.25); G.hull.add(pivot)
      pivot.quaternion.setFromUnitVectors(Y, dir)
      const spin = new T.Group(); pivot.add(spin)
      add(spin, 'Array boom', new T.CylinderGeometry(0.05, 0.05, 0.5, 12), M.frame, [0, 0.25, 0])
      add(spin, 'Array cells (front)', new T.PlaneGeometry(W.W, W.L), M.cells, [0, 0.5 + W.L / 2, 0.012])
      add(spin, 'Array back panel', new T.BoxGeometry(W.W, W.L, 0.02), M.back, [0, 0.5 + W.L / 2, 0])
      add(spin, 'Array frame spar', new T.BoxGeometry(0.08, W.L, 0.06), M.frame, [0, 0.5 + W.L / 2, -0.04])
      add(spin, 'Array root yoke', new T.BoxGeometry(W.W, 0.08, 0.08), M.frame, [0, 0.5, 0])
      // the antennas at the tips [S MHH]
      add(spin, 'Tip antenna mast', new T.CylinderGeometry(0.02, 0.02, 0.5, 8), M.white, [W.W / 2 - 0.1, 0.5 + W.L + 0.25, 0])
      add(spin, 'Tip antenna dish', new T.CylinderGeometry(0.16, 0.05, 0.08, 20), M.white, [W.W / 2 - 0.1, 0.5 + W.L + 0.52, 0])
      wings.push(markPivot(spin, `array_${name}`))
      anchor(az === 90 ? 'wingTop' : az === 0 ? 'wingX' : 'wingNX', G.hull, ...base.clone().addScaledVector(dir, 3.5).add(new T.Vector3(0, W.y + 0.6, 0)).toArray())
    }
  }
  // ===================================================================== inside: intermediate chamber, Kristall, control post
  {
    const g = G.inside
    add(g, 'Intermediate chamber (PK)', new T.CylinderGeometry(0.65, 0.65, 1.5, 48, 1, true), M.frame, [0, Bg.y0 + 0.75, 0])
    add(g, 'PK forward bulkhead', new T.CircleGeometry(0.65, 48).rotateX(-Math.PI / 2), M.frame, [0, Bg.y0 + 1.5, 0])
    for (let k = 0; k < 4; k++) { const [x, z] = polar(0.65, 45 + 90 * k), [x1, z1] = polar(Bg.r - 0.03, 45 + 90 * k); tube(g, 'PK support strut', [x, Bg.y0 + 1.2, z], [x1, Bg.y0 + 1.2, z1], 0.04, M.frame, 8) }
    // floor: a deck across the big section, 1.2 m below the axis (-z); its edges reach the wall
    const fw = 2 * Math.sqrt((Bg.r - 0.03) ** 2 - 1.2 ** 2)
    add(g, 'Work compartment floor', new T.BoxGeometry(fw, Bg.y1 - Bg.ao - 0.2, 0.05), M.cabin, [0, (Bg.ao + Bg.y1) / 2, -1.2])
    add(g, 'Kristall furnace (materials processing)', new T.BoxGeometry(0.55, 0.5, 0.45), M.furnace, [0.8, Bg.ao + 0.6, -1.2 + 0.025 + 0.225])
    add(g, 'Kristall furnace door', new T.CylinderGeometry(0.12, 0.12, 0.03, 24).rotateZ(Math.PI / 2), M.dark, [0.8 - 0.29, Bg.ao + 0.6, -1.2 + 0.25])
    // the central control post at the small section's forward end, two seats
    add(g, 'Central control post (panels)', new T.BoxGeometry(1.6, 0.9, 0.15), M.dark, [0, Sm.y1 - 0.6, -Sm.r + 0.03 + 0.075 + 0.6]).rotation.x = -0.3
    add(g, 'Control post floor', new T.BoxGeometry(2 * Math.sqrt((Sm.r - 0.03) ** 2 - 0.9 ** 2), 2.6, 0.04), M.cabin, [0, Sm.y1 - 1.5, -0.9]).rotation.x = 0
    for (const s of [-1, 1]) add(g, 'Control-post seat', new T.BoxGeometry(0.45, 0.45, 0.5), M.seat, [s * 0.45, Sm.y1 - 1.4, -0.9 + 0.02 + 0.25])
    anchor('kristall', g, 0.8, Bg.ao + 0.9, -0.8)
    anchor('post', g, 0.3, Sm.y1 - 0.6, -0.5)
  }

  const setWings = (deg) => { for (const w of wings) w.rotation.y = deg * D2R }
  markPivot(bstLid, 'BST-1M_cover')
  const setBst = (open) => { bstLid.rotation.x = open * 1.9 }
  finish(root, opts.finish)
  return { root, groups: G, wings, anchors, mat: M, setWings, setBst, hullR }
}
