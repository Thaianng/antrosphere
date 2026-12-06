// Starbase Orbital Launch Pad A (OLP-1) as it stood for Flight 5 (13 Oct 2024), in metres, browser-safe.
// Numbers: scripts/crafts/STARSHIP-FACTS.md §4 ([S] sourced, [E] estimate, [M] model: sizes nobody published).
// Frame (the pad frame): origin on the launch mount's axis at ground level, +y up, +x east (the Gulf), +z south;
// the tower stands north of the mount ([M] layout), its arms reaching south over the mount.
//  - OLIT-1: a 146 m tower ([S], with the lightning mast) of 9 stacked lattice sections, four corner legs;
//    one carriage on skates in the legs carries both arms; a drawworks winch at the base pulls the carriage up by a cable
//    over a pulley at the top [S]; the arms swing on vertical pivots, pushed by hydraulic cylinders [S]; each arm ~36 m
//    [E] with a landing rail on top (the booster's pin lands on it) on dampers, padded for Flight 5 [S].
//  - the ship quick-disconnect arm with its hood [S] (height [M]).
//  - the Orbital Launch Mount: six round legs under a 370 t ring table [S], 20 hold-down clamps [S], the booster QD
//    plate [S], the water-cooled perforated steel deflector under it [S]; ring sizes and table height [M].
//  - the concrete pad, sand, the beach and the Gulf to the east, a tank farm to the south [M].
// buildPad() -> {root, carriage, arms, rails, set(state), P, anchors}; set({carY, open, damp}) poses the moving parts.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MATS } from './starship.mjs'

const TAU = Math.PI * 2
const D2R = Math.PI / 180
export const P = {
  table: { top: 20.0, th: 3.0, rIn: 4.75, rOut: 9.4 }, // [M]
  legs: { n: 6, r: 7.6, R: 1.15 }, // six legs [S], size [M]
  clamps: 20, // [S]
  tower: { z: -24, half: 6, lattice: 139, H: 146, sections: 9 }, // 146 m with the mast [S]; 12 m square [M]
  arm: { x: 6.0, z: -18, L: 36, open: 24, w: 2.0, h: 3.2 }, // pivots at the tower's south corners [M]; length [E]
  rail: { z0: 10, z1: 26 }, // along the arm from its pivot (the booster sits 18 m out) [M]
  deflector: { r: 10.5, y: 0.35 }, // [M]
  catchY: 95.0, // rail top at the catch [M]: hangs the engines ~11 m over the table
  stackY: 20.0 - 0.9, // booster engine-exit plane on the mount (skirt bottom on the table) [M]
  qd: { y: 93.5 }, // [M]
}
// the booster's engine-exit plane when hanging by its pins on the rails (pin centre 64.6, radius 0.31 in starship.mjs)
export const hangY = (railY) => railY - (64.6 - 0.31)

const mesh = (geo, mat, f) => {
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  if (f) f(m)
  return m
}
const Yax = new T.Vector3(0, 1, 0)
function rodGeo(a, b, r, seg = 6) {
  const d = new T.Vector3().subVectors(b, a)
  const g = new T.CylinderGeometry(r, r, d.length(), seg, 1)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Yax, d.clone().normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return g
}
const boxGeo = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z)
const merged = (list, mat) => mesh(mergeGeometries(list.map((g) => {
  const q = g.index ? g.toNonIndexed() : g
  for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k)
  return q
})), mat)

export function buildPad(opts = {}) {
  const VM = opts.mat ?? MATS()
  const std = (color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
  const M = {
    concrete: std('#b9b6ae', 0.92),
    sand: std('#d2c3a0', 0.97),
    wetSand: std('#a99877', 0.9),
    sea: std('#5d7f93', 0.22, 0.05),
    tower: std('#6f7378', 0.55, 0.6), // grey steel lattice
    towerDark: std('#4a4e53', 0.6, 0.5),
    arm: std('#7d8186', 0.5, 0.6),
    rail: std('#2f3235', 0.6, 0.4),
    pad: std('#d6a21c', 0.7, 0.1), // padding on the rails [S] (colour [M])
    hyd: std('#c8ccd0', 0.25, 0.9),
    cable: std('#202224', 0.5, 0.6),
    olm: std('#8c9094', 0.6, 0.5),
    olmDark: std('#55595d', 0.7, 0.4),
    perf: VM.perf,
    tank: std('#e4e5e2', 0.45, 0.4),
    white: std('#ecebe6', 0.6, 0.1),
    hood: std('#bfc3c7', 0.4, 0.6),
  }
  const root = new T.Group()
  root.name = 'Starbase Pad A'
  const anchors = {}
  const at = (name, x, y, z, parent = root) => {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    parent.add(o)
    anchors[name] = o
    return o
  }

  // ---- ground: the concrete pad, sand, the beach line and the Gulf to the east
  const ground = new T.Group()
  root.add(ground)
  ground.add(mesh(new T.CircleGeometry(4200, 96).rotateX(-Math.PI / 2), M.sand, (m) => (m.position.y = -0.05)))
  ground.add(mesh(new T.PlaneGeometry(90, 110).rotateX(-Math.PI / 2), M.concrete, (m) => m.position.set(0, 0.02, -8)))
  ground.add(mesh(new T.PlaneGeometry(26, 4000).rotateX(-Math.PI / 2), M.wetSand, (m) => m.position.set(372, 0.0, 0)))
  ground.add(mesh(new T.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), M.sea, (m) => m.position.set(385 + 4500, 0.08, 0)))
  // dunes: low mounds along the beach
  for (let i = 0; i < 26; i++) {
    const z = -1300 + i * 105
    ground.add(mesh(new T.SphereGeometry(1, 16, 8), M.sand, (m) => {
      m.position.set(330 + (i % 3) * 9, -1.2, z)
      m.scale.set(16, 4.2 + (i % 4), 44)
    }))
  }
  ground.add(mesh(new T.PlaneGeometry(14, 900).rotateX(-Math.PI / 2), M.concrete, (m) => m.position.set(-70, 0.03, 300))) // the road

  // ---- flame deflector: perforated water-cooled steel over the pad, water pushed up through it [S]
  {
    const d = P.deflector
    if (M.perf.map) M.perf.map.repeat.set(10, 10)
    root.add(mesh(new T.CylinderGeometry(d.r, d.r + 0.6, d.y * 2, 96).translate(0, d.y, 0), M.perf))
    at('deflector', d.r * 0.6, d.y + 0.2, d.r * 0.5)
  }
  // ---- the Orbital Launch Mount: six legs, the ring table, 20 clamps, the booster QD
  const clamps = []
  {
    const { top, th, rIn, rOut } = P.table
    const legs = []
    for (let i = 0; i < P.legs.n; i++) {
      const a = ((i + 0.5) / P.legs.n) * TAU
      legs.push(new T.CylinderGeometry(P.legs.R, P.legs.R * 1.15, top - th, 28).translate(Math.cos(a) * P.legs.r, (top - th) / 2, Math.sin(a) * P.legs.r))
    }
    root.add(merged(legs, M.olm))
    const ring = new T.Shape()
    ring.absarc(0, 0, rOut, 0, TAU, false)
    const hole = new T.Path()
    hole.absarc(0, 0, rIn, 0, TAU, true)
    ring.holes.push(hole)
    const tg = new T.ExtrudeGeometry(ring, { depth: th, bevelEnabled: false, curveSegments: 96 })
    tg.rotateX(-Math.PI / 2)
    tg.translate(0, top - th, 0)
    root.add(mesh(tg, M.olm))
    // the water ring under the table that sprays down onto the engines' area [S]
    root.add(mesh(new T.TorusGeometry(rIn + 0.4, 0.22, 10, 96).rotateX(Math.PI / 2).translate(0, top - th - 0.3, 0), M.olmDark))
    // 20 clamps on the inner edge, each a block with a jaw over the skirt's lip
    for (let i = 0; i < P.clamps; i++) {
      const a = ((i + 0.5) / P.clamps) * TAU
      const g = new T.Group()
      g.position.set(Math.cos(a) * (rIn + 0.55), top, Math.sin(a) * (rIn + 0.55))
      g.rotation.y = -a
      g.add(mesh(new T.BoxGeometry(1.0, 1.2, 0.8).translate(0.25, 0.6, 0), M.olmDark))
      const jaw = new T.Group()
      jaw.position.set(-0.2, 1.2, 0)
      jaw.add(mesh(new T.BoxGeometry(0.75, 0.32, 0.6).translate(-0.3, 0, 0), M.olm))
      g.add(jaw)
      g.userData.jaw = jaw
      root.add(g)
      clamps.push(g)
    }
    // booster QD: a plate on an arm on the north side of the table, mating to the aft skirt [S]
    const bqd = new T.Group()
    bqd.position.set(0, top, -(rIn + 1.6))
    bqd.add(mesh(new T.BoxGeometry(3.0, 2.2, 2.2).translate(0, 1.1, -0.6), M.olmDark))
    bqd.add(mesh(new T.BoxGeometry(2.2, 1.6, 0.5).translate(0, 1.4, 0.75), M.olm))
    root.add(bqd)
    anchors.bqd = bqd
    at('table', rOut * 0.8, top - 1.5, rOut * 0.55)
    at('leg', Math.cos(TAU / 12) * P.legs.r, 8, Math.sin(TAU / 12) * P.legs.r)
    at('clamp', Math.cos(TAU * 0.3) * (rIn + 0.6), top + 0.9, Math.sin(TAU * 0.3) * (rIn + 0.6))
  }

  // ---- the tower: four legs, 9 lattice sections, cross-bracing on every face, the mast
  {
    const { z, half: s, lattice, H, sections } = P.tower
    const rods = []
    const heavy = []
    const C = [[s, s], [-s, s], [-s, -s], [s, -s]]
    for (const [cx, cz] of C) heavy.push(boxGeo(1.3, lattice, 1.3, cx, lattice / 2, z + cz))
    const secH = lattice / sections
    const bay = secH / 3
    for (let i = 0; i <= sections * 3; i++) {
      const y = i * bay
      for (let k = 0; k < 4; k++) {
        const [ax, az] = C[k]
        const [bx, bz] = C[(k + 1) % 4]
        const A = new T.Vector3(ax, y, z + az)
        const B = new T.Vector3(bx, y, z + bz)
        rods.push(rodGeo(A, B, i % 3 === 0 ? 0.34 : 0.18))
        if (i < sections * 3) {
          const A2 = new T.Vector3(ax, y + bay, z + az)
          const B2 = new T.Vector3(bx, y + bay, z + bz)
          rods.push(rodGeo(i % 2 ? A : B, i % 2 ? B2 : A2, 0.14))
        }
      }
      if (i % 3 === 0) heavy.push(boxGeo(2 * s + 1.4, 0.8, 1.0, 0, y, z + s), boxGeo(2 * s + 1.4, 0.8, 1.0, 0, y, z - s))
    }
    root.add(merged(heavy, M.towerDark))
    root.add(merged(rods, M.tower))
    // the top: a platform, the pulley, the lightning mast
    root.add(mesh(new T.BoxGeometry(2 * s + 3, 1.4, 2 * s + 3).translate(0, lattice + 0.7, z), M.towerDark))
    const pulley = mesh(new T.TorusGeometry(1.6, 0.35, 12, 32).rotateY(Math.PI / 2).translate(0, lattice + 3.0, z + 3.5), M.hyd)
    root.add(pulley)
    root.add(mesh(new T.BoxGeometry(1.2, 3.2, 1.0).translate(0, lattice + 2.0, z + 3.5), M.towerDark))
    root.add(mesh(new T.CylinderGeometry(0.12, 0.35, H - lattice - 1.4, 8).translate(0, (H + lattice + 1.4) / 2, z), M.hyd))
    at('pulley', 0, lattice + 3, z + 3.5)
    at('towerTop', s, lattice - 4, z + s)
    at('tower', s + 0.6, 60, z + s)
    // the drawworks: a building at the base on the north side with its spool [S]
    root.add(mesh(new T.BoxGeometry(16, 10, 12).translate(0, 5, z - 22), M.white))
    root.add(mesh(new T.CylinderGeometry(2.4, 2.4, 10, 32).rotateZ(Math.PI / 2).translate(0, 7.4, z - 15.4), M.cable))
    at('drawworks', 7, 9, z - 15)
  }
  // ---- the carriage and the two arms (pose with set())
  const carriage = new T.Group()
  root.add(carriage)
  const arms = []
  const rails = []
  const hyd = []
  {
    const { z, half: s } = P.tower
    const k = []
    // a collar round the tower: four faces of box truss, skates on each leg
    for (const [w, d, x, zz] of [[2 * s + 3, 1.2, 0, z + s + 1.0], [2 * s + 3, 1.2, 0, z - s - 1.0], [1.2, 2 * s + 3, s + 1.0, z], [1.2, 2 * s + 3, -s - 1.0, z]]) {
      k.push(boxGeo(w, 1.0, d, x, -3.0, zz), boxGeo(w, 1.0, d, x, 0.3, zz))
    }
    for (const [cx, cz] of [[s, s], [-s, s], [-s, -s], [s, -s]]) k.push(boxGeo(1.9, 4.6, 1.9, cx, -1.4, z + cz))
    // the pivot posts at the south corners
    for (const sx of [1, -1]) k.push(new T.CylinderGeometry(0.75, 0.75, 4.8, 20).translate(sx * P.arm.x, -1.3, P.arm.z))
    carriage.add(merged(k, M.arm))
    for (const sx of [1, -1]) {
      const pv = new T.Group()
      pv.position.set(sx * P.arm.x, 0, P.arm.z)
      carriage.add(pv)
      const a = new T.Group() // the arm along local +z; its inner face at local x = -sx * w/2
      pv.add(a)
      const { L, w, h } = P.arm
      const parts = []
      // a triangular truss: two top chords, one bottom chord, verticals and diagonals every 3 m, tapering to the tip
      const top0 = -0.3
      const bot0 = -h
      const xi = -sx * w * 0.5
      const xo = sx * w * 0.5
      for (const [x0, y0, x1, y1, rr] of [[xi, top0, xi, top0, 0.34], [xo, top0, xo, top0, 0.3], [0, bot0, 0, bot0 + 1.6, 0.34]]) {
        parts.push(rodGeo(new T.Vector3(x0, y0, 0), new T.Vector3(x1, y1, L), rr, 8))
      }
      for (let zz = 0; zz <= L; zz += 3) {
        const yb = bot0 + (1.6 * zz) / L
        const A = new T.Vector3(xi, top0, zz)
        const B = new T.Vector3(xo, top0, zz)
        const C = new T.Vector3(0, yb, zz)
        parts.push(rodGeo(A, B, 0.14), rodGeo(A, C, 0.14), rodGeo(B, C, 0.14))
        if (zz + 3 <= L) {
          const yb2 = bot0 + (1.6 * (zz + 3)) / L
          parts.push(rodGeo(A, new T.Vector3(0, yb2, zz + 3), 0.1), rodGeo(new T.Vector3(xo, top0, zz + 3), C, 0.1))
        }
      }
      // deck plate along the top, the reinforcement welds of Flight 5 are not modelled
      parts.push(boxGeo(w + 0.2, 0.18, L, 0, top0 + 0.1, L / 2))
      a.add(merged(parts, M.arm))
      // the landing rail on the inner edge with its dampers and padding [S]
      const rail = new T.Group()
      const { z0, z1 } = P.rail
      const rx = -sx * (w * 0.5 - 0.35)
      rail.add(mesh(new T.BoxGeometry(0.7, 0.28, z1 - z0).translate(rx, 0.14, (z0 + z1) / 2), M.rail))
      rail.add(mesh(new T.BoxGeometry(0.66, 0.12, z1 - z0 - 0.4).translate(rx, 0.34, (z0 + z1) / 2), M.pad))
      a.add(rail)
      for (let zz = z0 + 1; zz < z1; zz += 2.5) {
        const dmp = new T.Group()
        dmp.position.set(rx, -0.05, zz)
        dmp.add(mesh(new T.CylinderGeometry(0.2, 0.2, 0.5, 16).translate(0, -0.25, 0), M.hyd))
        dmp.add(mesh(new T.CylinderGeometry(0.27, 0.27, 0.7, 16).translate(0, -0.85, 0), M.rail))
        a.add(dmp)
      }
      rails.push(rail)
      // the hydraulic cylinder: from the carriage to the arm 5 m out (posed in set())
      const cyl = new T.Group()
      cyl.add(mesh(new T.CylinderGeometry(0.32, 0.32, 1, 16).translate(0, 0.5, 0), M.olmDark))
      const rod = mesh(new T.CylinderGeometry(0.17, 0.17, 1, 12).translate(0, 0.5, 0), M.hyd)
      cyl.add(rod)
      carriage.add(cyl)
      hyd.push({ cyl, rod, sx, base: new T.Vector3(sx * (P.arm.x + 3.2), -1.7, P.arm.z - 1.6), arm: a, pv, on: new T.Vector3(sx * 0.9, -1.7, 5.5) })
      a.userData.sx = sx
      arms.push(pv)
      const an = new T.Object3D()
      an.position.set(rx, 0.4, 18)
      a.add(an)
      anchors[sx > 0 ? 'rail' : 'railL'] = an
      const am = new T.Object3D()
      am.position.set(xo, -1.4, 28)
      a.add(am)
      anchors[sx > 0 ? 'arm' : 'armL'] = am
      const ah = new T.Object3D()
      ah.position.set(sx * 0.9, -1.7, 4.0)
      a.add(ah)
      if (sx > 0) anchors.hyd = ah
    }
    at('carriage', -P.tower.half - 1.2, -1.6, P.tower.z + 3, carriage)
  }
  // the cable: the drawworks spool → the top pulley → the carriage (posed in set())
  const cable = new T.Group()
  root.add(cable)
  const cab1 = mesh(new T.CylinderGeometry(0.12, 0.12, 1, 6).translate(0, 0.5, 0), M.cable)
  const cab2 = mesh(new T.CylinderGeometry(0.12, 0.12, 1, 6).translate(0, 0.5, 0), M.cable)
  cable.add(cab1, cab2)
  // ---- ship QD arm with its hood [S]; retracted against the tower for the flight [M]
  {
    const g = new T.Group()
    g.position.set(P.tower.half, P.qd.y, P.tower.z + P.tower.half)
    const parts = []
    const L = 11.5
    for (const [x, y] of [[-1, 0], [1, 0], [-1, 2.4], [1, 2.4]]) parts.push(rodGeo(new T.Vector3(x, y, 0), new T.Vector3(x, y, L), 0.16))
    for (let zz = 0; zz <= L; zz += 2.3) parts.push(rodGeo(new T.Vector3(-1, 0, zz), new T.Vector3(1, 2.4, zz), 0.1), rodGeo(new T.Vector3(1, 0, zz), new T.Vector3(-1, 2.4, zz), 0.1))
    g.add(merged(parts, M.tower))
    g.add(mesh(new T.BoxGeometry(3.2, 3.6, 2.4).translate(0, 1.2, L + 1.0), M.hood))
    g.rotation.y = -Math.PI / 2 + 0.2 // folded along the tower's east face
    root.add(g)
    anchors.qd = new T.Object3D()
    anchors.qd.position.set(0, 1.2, L + 1)
    g.add(anchors.qd)
    root.userData.qd = g
  }
  // ---- tank farm to the south [M]
  {
    const parts = []
    for (let i = 0; i < 6; i++) parts.push(new T.CylinderGeometry(4, 4, 26, 32).translate(-60 + i * 11, 13, 150))
    for (let i = 0; i < 5; i++) parts.push(new T.CylinderGeometry(2.6, 2.6, 24, 24).rotateZ(Math.PI / 2).translate(-55 + (i % 2) * 30, 3, 120 + i * 7))
    root.add(merged(parts, M.tank))
  }
  root.add(mesh(new T.BoxGeometry(2, 1.2, 140).translate(-20, 2.5, 80), M.olmDark)) // the pipe rack to the pad

  const tmp = new T.Vector3()
  const tmp2 = new T.Vector3()
  /** carY: rail-top height; open: 0..1 (1 = the arms swung out 24°); damp: metres the rails are pushed down */
  function set({ carY = 110, open = 1, damp = 0, clampOpen = 0 } = {}) {
    carriage.position.y = carY
    arms.forEach((pv) => {
      const sx = pv.children[0].userData.sx
      pv.rotation.y = sx * open * P.arm.open * D2R
    })
    rails.forEach((r) => (r.position.y = -damp))
    root.updateMatrixWorld(true)
    for (const h of hyd) {
      // the cylinder from its base on the carriage to its eye on the arm
      tmp.copy(h.base)
      carriage.localToWorld(tmp)
      tmp2.copy(h.on)
      h.arm.localToWorld(tmp2)
      carriage.worldToLocal(tmp)
      carriage.worldToLocal(tmp2)
      const d = tmp2.clone().sub(tmp)
      const L = d.length()
      h.cyl.position.copy(tmp)
      h.cyl.quaternion.setFromUnitVectors(Yax, d.normalize())
      h.cyl.children[0].scale.y = L * 0.55
      h.rod.scale.y = L
    }
    // the cable
    const top = new T.Vector3(0, P.tower.lattice + 1.4, P.tower.z + 3.5)
    const spool = new T.Vector3(0, 9.8, P.tower.z - 15.4)
    const car = new T.Vector3(0, carY + 0.8, P.tower.z + 3.5)
    const put = (m, a, b) => {
      const d = b.clone().sub(a)
      m.position.copy(a)
      m.quaternion.setFromUnitVectors(Yax, d.clone().normalize())
      m.scale.set(1, d.length(), 1)
    }
    put(cab1, spool, top.clone().add(new T.Vector3(0, 0, -1.6)))
    put(cab2, car, top.clone().add(new T.Vector3(0, -1.6, 0)))
    for (const c of clamps) c.userData.jaw.rotation.z = -clampOpen * 1.2
  }
  set()
  return { root, carriage, arms, rails, clamps, set, P, anchors, ground }
}
