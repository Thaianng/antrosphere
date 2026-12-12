// Mir's Core module (base block, DOS-7) from the inside, for the teardown walk (teardown/mir-shared/FACTS.md §3).
// The room is built with the Russian-interior kit of the ISS builders (iss-interior.mjs: a defined floor, wall panels,
// ceiling light strips, round 0.8 m hatches); the furniture is Mir's own, placed along the axis from FACTS §3.3 ([E]
// positions from the order in NOVA / MHH / GCTC and the GCTC volumes):
//   aft (y 2.6, the hatch into the tunnel to Kvant-1): the sanitary compartment and the two Kayuta cabins (1.2 m³ each,
//   one small porthole each) on the ±Z walls, the treadmill on the floor in front of the aft tunnel; then the galley
//   table with its 50 L water container and food warmer; the cycle ergometer that folds into the floor in the cone;
//   storage drawers and the Earth-observation porthole in the small zone; the central control post "Pluton" at the
//   forward end, facing the node hatch, with the TORU manual-docking station (used on 25 Jun 1997) and a screen pair
//   either side of the hatch.
// Colours [S MHH p.106]: small zone dark-green floor, light-green walls; large zone brown floor, yellow walls; white
// ceilings with fluorescent strips. Floor = the −Y side of Mir, ceiling +Y [E FACTS §3.2].
//
// Frame: built along local +x from the node's axial port face (x = 0, Mir's forward port) to the aft hatch into Kvant-1
// (x = 12.78), x = 13.13 − y; buildMirInterior turns it into scripts/crafts/mir.mjs's frame (+y = Mir −X forward, y = 0
// the Core's aft port face; model +x = Mir +Y, model +z = Mir +Z): local x -> model −y (origin y = 13.13), local +y
// (overhead) -> opts.up (default model +x = Mir +Y), local +z -> x × up.
// Returns {group, anchors [{key, name, kind, pos (model frame), n}], path [[x, y, z] model frame]}.
import * as T from 'three'
import { interiorMats, ruInterior } from './iss-interior.mjs'
import { V, boxAt, rod, face } from './iss-kit.mjs'

const X = V(1, 0, 0)
const Yv = V(0, 1, 0)
const Zv = V(0, 0, 1)
/** the rooms in local x (metres from the node's axial face); inner half-sizes [E: clear section ~2.3 m small, ~3.5 m
 *  large, FACTS §3.1] */
export const ROOMS = {
  node: { x0: 0.45, x1: 2.6, h: 0.82, w: 0.82, c: 0.26 }, // the spherical node (Ø 2.2 outside), y 10.3..13.13
  small: { x0: 2.6, x1: 6.63, h: 0.98, w: 1.05, c: 0.3 }, // small zone (Ø 2.9 outside), y 6.5..10.3
  large: { x0: 6.63, x1: 10.51, h: 1.2, w: 1.6, c: 0.42 }, // cone + large zone (Ø 4.15 outside), y 2.62..6.5
  aft: { x0: 10.51, x1: 12.78, h: 0.62, w: 0.62, c: 0.2 }, // the transfer chamber PrK (Ø 2.0, 2.34 m) to Kvant-1
}
const xOfY = (y) => 13.13 - y

export function buildMirInterior(opts = {}) {
  const L = opts.L ?? 13.13
  const up = (opts.up ?? V(1, 0, 0)).clone().normalize()
  const IM0 = opts.mat ?? interiorMats()
  const own = {
    red: new T.MeshStandardMaterial({ name: 'Red cross plate', color: 0xc8202a, roughness: 0.6 }),
    lampRed: new T.MeshStandardMaterial({ name: 'Caution and warning lamps', color: 0xff8a5a, roughness: 0.4, emissive: new T.Color('#ff5a2a'), emissiveIntensity: 0.8 }),
  }
  for (const m of Object.values(own)) m.userData.kind = null
  const IM = (k) => own[k] ?? IM0(k)
  const R = ROOMS
  const segs = [R.node, R.small, R.large, R.aft]
  const ax = V(0, -1, 0)
  const side = new T.Vector3().crossVectors(ax, up)
  const nameOf = (d) => {
    const n = opts.portNames ?? {}
    const k = d.x > 0.5 ? '+x' : d.x < -0.5 ? '-x' : d.z > 0.5 ? '+z' : '-z'
    return n[k] ?? 'CỬA BÊN'
  }
  const holes = [
    { x: 1.45, wall: 'O', r: 0.4, d: 1.2, n: nameOf(up) },
    { x: 1.45, wall: 'D', r: 0.4, d: 1.2, n: nameOf(up.clone().negate()) },
    { x: 1.45, wall: 'S', r: 0.4, d: 1.2, n: nameOf(side) },
    { x: 1.45, wall: 'P', r: 0.4, d: 1.2, n: nameOf(side.clone().negate()) },
  ]
  const res = ruInterior({
    name: 'Mir Core', key: 'mir', L: 12.78, r: 1.1, segs, holes,
    ends: [{ hatch: 'closed' }, { hatch: 'open' }],
    extras: (B, ctx) => mirKit(B, ctx),
  }, IM)
  // the two-tone rooms: tint the shared wall / floor panels by zone (vertex colours times the panel texture)
  tintZones(res.group)
  const M = new T.Matrix4().makeBasis(ax, up, side).setPosition(0, L, 0)
  const g = new T.Group()
  g.name = 'Mir Core interior'
  res.group.applyMatrix4(M)
  g.add(res.group)
  const toMir = (p) => p.clone().applyMatrix4(M)
  const nm = new T.Matrix3().setFromMatrix4(M)
  const anchors = res.anchors.map((a) => ({ ...a, pos: toMir(a.pos), n: a.n.clone().applyMatrix3(nm).normalize() }))
  // the walk: from the node aft along the axis at eye height, to the open hatch into Kvant-1
  const eye = (x, h) => toMir(V(x, h, 0))
  const path = [eye(0.9, 0.02), eye(2.4, 0.05), eye(4.2, 0.15), eye(6.2, 0.2), eye(7.6, 0.3), eye(9.0, 0.3), eye(10.2, 0.1), eye(11.4, 0.0), eye(12.5, 0.0)].map((p) => p.toArray())
  return { group: g, anchors, path, up, side }
}

/** wall / floor panels: green in the node and small zone, yellow / brown in the large zone [S MHH p.106] */
function tintZones(group) {
  const COL = {
    wall: [new T.Color('#c7dcb8'), new T.Color('#f2dc98')],
    floor: [new T.Color('#4f7350'), new T.Color('#86603e')],
  }
  group.traverse((o) => {
    if (!o.isMesh) return
    const nm = o.material.name || ''
    const kind = /Russian wall panel/.test(nm) ? 'wall' : /Russian floor/.test(nm) ? 'floor' : null
    if (!kind) return
    const p = o.geometry.attributes.position
    const c = new Float32Array(p.count * 3)
    const tmp = new T.Color()
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const k = Math.min(1, Math.max(0, (x - 6.3) / 0.6))
      tmp.copy(COL[kind][0]).lerp(COL[kind][1], k)
      c[i * 3] = tmp.r
      c[i * 3 + 1] = tmp.g
      c[i * 3 + 2] = tmp.b
    }
    o.geometry.setAttribute('color', new T.BufferAttribute(c, 3))
    o.material.vertexColors = true
    o.material.color.set(0xffffff)
    o.material.needsUpdate = true
  })
}

/** the furniture, local frame (x aft along the axis, +y ceiling, ±z the side walls = Mir ±Z) */
function mirKit(B, { anchors }) {
  const S = ROOMS.small
  const Lg = ROOMS.large
  const h = Lg.h
  const w = Lg.w
  // ---- the sanitary compartment (ASU toilet + washbasin), 1.2 m³, aft on the −Z wall, aft of that side's cabin
  {
    const x0 = xOfY(3.5), x1 = xOfY(2.7)
    const c = V((x0 + x1) / 2, -0.05, -(w - 0.36))
    B.add('ru:green', boxAt(c, X, Yv, x1 - x0 - 0.04, 1.85, 0.72))
    B.add('cq', face(c.clone().setZ(-(w - 0.725)), X, Yv, x1 - x0 - 0.16, 1.6, Zv))
    B.add('metal', rod(V(x0 + 0.12, 0.1, -(w - 0.73)), V(x0 + 0.12, 0.5, -(w - 0.73)), 0.012, 6))
    anchors.push({ key: 'mir:asu', name: 'NHÀ VỆ SINH', kind: 'toilet', pos: c.clone().setZ(-(w - 0.75)), n: Zv.clone() })
  }
  // ---- the two Kayuta cabins: 0.9 wide x 1.9 tall x 0.7 deep (1.2 m³) [D FACTS §3.3], a porthole each, opposite walls
  for (const [sz, y0, y1] of [[-1, 4.4, 3.5], [1, 3.75, 2.8]]) {
    const x0 = xOfY(y0), x1 = xOfY(y1)
    const cx = (x0 + x1) / 2
    const c = V(cx, -0.02, sz * (w - 0.36))
    B.add('ru:wall', boxAt(c, X, Yv, x1 - x0 - 0.04, 1.9, 0.72))
    // the open front: a recess with the sleeping bag on the back wall and the fold-out desk
    B.add('cq', face(c.clone().setZ(sz * (w - 0.725)), X, Yv, x1 - x0 - 0.2, 1.7, V(0, 0, -sz)))
    B.add('ru:green', boxAt(V(cx, -0.05, sz * (w - 0.8)), X, Yv, 0.42, 0.03, 0.18))
    const g = new T.CircleGeometry(0.1, 20)
    g.rotateY(sz > 0 ? Math.PI : 0)
    g.translate(cx + 0.18, 0.5, sz * (w - 0.735))
    B.add('glass', g)
    B.add('windowFrame', new T.RingGeometry(0.1, 0.14, 24).rotateY(sz > 0 ? Math.PI : 0).translate(cx + 0.18, 0.5, sz * (w - 0.733)))
    anchors.push({ key: `mir:kayuta${sz > 0 ? 'S' : 'P'}`, name: 'CABIN NGỦ', sub: '1,2 M³ · 1 CỬA SỔ', kind: 'cabin', pos: c.clone().setZ(sz * (w - 0.75)), n: V(0, 0, -sz) })
  }
  // ---- the treadmill on the floor, directly in front of the aft tunnel [S NOVA], bungee posts at its forward end
  {
    const x0 = xOfY(4.15), x1 = xOfY(2.85)
    const cx = (x0 + x1) / 2
    B.add('belt', face(V(cx, -h + 0.008, 0), X, Zv, x1 - x0, 0.5, Yv))
    for (const sz of [-1, 1]) B.add('ru:green', boxAt(V(cx, -h + 0.04, sz * 0.32), X, Yv, x1 - x0 + 0.1, 0.08, 0.12))
    for (const sz of [-0.28, 0.28]) B.add('metal', rod(V(x0 - 0.05, -h, sz), V(x0 - 0.05, -h + 0.85, sz), 0.02, 6))
    B.add('metal', rod(V(x0 - 0.05, -h + 0.85, -0.28), V(x0 - 0.05, -h + 0.85, 0.28), 0.02, 6))
    anchors.push({ key: 'mir:treadmill', name: 'MÁY CHẠY BỘ', sub: 'DÂY CHUN GIỮ NGƯỜI XUỐNG', kind: 'exercise', pos: V(cx, -h + 0.05, 0), n: Yv.clone() })
  }
  // ---- the galley table (wardroom centre), on a post from the floor; food warmer, 50 L water container [S GCTC, NOVA]
  {
    const cx = xOfY(4.7)
    B.add('ru:green', rod(V(cx, -h, 0), V(cx, -0.42, 0), 0.06, 12))
    B.add('white', boxAt(V(cx, -0.4, 0), X, Zv, 0.95, 0.62, 0.05))
    B.add('dark', boxAt(V(cx + 0.28, -0.32, 0.18), X, Yv, 0.3, 0.12, 0.2)) // the warming niche
    for (const [dx, dz] of [[-0.4, -0.26], [-0.4, 0.26], [0.4, -0.26], [0.4, 0.26]]) B.add('strap', rod(V(cx + dx, -0.37, dz), V(cx + dx, -0.3, dz), 0.012, 5))
    // water container + dispenser and the food warmer on the +Z wall beside the table
    B.add('white', boxAt(V(cx + 0.1, 0.15, w - 0.3), X, Yv, 0.45, 0.55, 0.5))
    B.add('metal', rod(V(cx + 0.1, -0.15, w - 0.55), V(cx + 0.1, -0.15, w - 0.75), 0.015, 6))
    B.add('ru:green', boxAt(V(cx - 0.45, 0.1, -(w - 0.28)), X, Yv, 0.5, 0.6, 0.46))
    anchors.push({ key: 'mir:table', name: 'BÀN ĂN', sub: 'HÂM ĐỒ HỘP 5–10 PHÚT', kind: 'galley', pos: V(cx, -0.35, 0), n: Yv.clone() })
  }
  // ---- the cycle ergometer in the cone, folding into the floor [S MHH, JPL]; the medical cabinet beside it
  {
    const cx = xOfY(5.9)
    const z = 0
    const fy = -h
    B.add('ru:green', boxAt(V(cx, fy + 0.1, z), X, Yv, 0.62, 0.2, 0.34))
    B.add('metal', rod(V(cx - 0.18, fy + 0.2, z), V(cx - 0.24, fy + 0.72, z), 0.025, 8))
    B.add('dark', boxAt(V(cx - 0.24, fy + 0.75, z), X, Zv, 0.26, 0.2, 0.05))
    B.add('metal', rod(V(cx + 0.2, fy + 0.2, z), V(cx + 0.28, fy + 0.82, z), 0.02, 8))
    B.add('dark', rod(V(cx + 0.28, fy + 0.82, z - 0.22), V(cx + 0.28, fy + 0.82, z + 0.22), 0.02, 8))
    for (const s of [-1, 1]) B.add('dark', rod(V(cx, fy + 0.1, s * 0.19), V(cx + s * 0.08, fy + 0.18, s * 0.19), 0.03, 8))
    B.add('white', boxAt(V(cx + 0.1, 0.2, w - 0.32), X, Yv, 0.55, 0.7, 0.5))
    B.add('red', boxAt(V(cx + 0.1, 0.42, w - 0.565), X, Yv, 0.12, 0.12, 0.012))
    anchors.push({ key: 'mir:bike', name: 'XE ĐẠP TẬP', sub: 'GẬP VÀO SÀN', kind: 'exercise', pos: V(cx, fy + 0.5, z), n: Yv.clone() })
  }
  // ---- the small zone: storage drawers on both walls, the Earth-observation porthole in the floor (Ø 50 cm [E])
  {
    for (let x = S.x0 + 1.9; x < S.x1 - 0.3; x += 0.42)
      for (const sz of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const y = -0.55 + j * 0.42
          B.add('ru:green', face(V(x + 0.2, y, sz * (S.w - 0.006)), X, Yv, 0.38, 0.36, V(0, 0, -sz)))
          B.add('metal', boxAt(V(x + 0.2, y + 0.1, sz * (S.w - 0.02)), X, Yv, 0.12, 0.025, 0.03))
        }
    const px = S.x0 + 2.4
    const g = new T.CircleGeometry(0.25, 32)
    g.rotateX(-Math.PI / 2)
    g.translate(px, -S.h + 0.004, 0)
    B.add('glass', g)
    B.add('windowFrame', new T.RingGeometry(0.25, 0.31, 32).rotateX(-Math.PI / 2).translate(px, -S.h + 0.005, 0))
    anchors.push({ key: 'mir:window', name: 'CỬA SỔ NHÌN XUỐNG ĐẤT', sub: 'Ø 50 CM', kind: 'window', pos: V(px, -S.h + 0.02, 0), n: Yv.clone() })
  }
  // ---- the central control post "Pluton": consoles on the forward bulkhead either side of the node hatch, facing aft
  // (the crew faces forward, toward the node), 2 TV screens for TsUP + a pair of screens per lateral module either side
  // of the hatch, the caution-and-warning panel; the TORU station (two hand controllers + its screen) [S MHH, GCTC]
  {
    const x0 = S.x0
    const sw = S.w
    for (const sz of [-1, 1]) {
      // a console wing from the hatch edge to the side wall, leaning back
      const c = V(x0 + 0.28, -0.05, sz * (0.43 + (sw - 0.43) / 2))
      B.add('ru:green', boxAt(c, X, Yv, 0.5, 1.4, sw - 0.45))
      for (const [y, dz] of [[0.32, 0.18], [0.32, -0.18], [-0.02, 0.18], [-0.02, -0.18]]) B.add('screen', face(V(x0 + 0.535, y, c.z + dz * 0.9), Zv, Yv, 0.26, 0.2, X))
      B.add('dark', boxAt(V(x0 + 0.56, -0.4, c.z), Zv, Yv, sw - 0.55, 0.22, 0.08))
    }
    // the caution-and-warning strip over the hatch
    B.add('dark', boxAt(V(x0 + 0.08, 0.62, 0), Zv, Yv, 0.9, 0.16, 0.08))
    B.add('lampRed', face(V(x0 + 0.125, 0.62, 0), Zv, Yv, 0.8, 0.08, X))
    // the main panel below the hatch, with the two TsUP screens
    B.add('ru:green', boxAt(V(x0 + 0.3, -0.72, 0), Zv, Yv, 0.86, 0.5, 0.5))
    for (const dz of [-0.2, 0.2]) B.add('screen', face(V(x0 + 0.555, -0.62, dz), Zv, Yv, 0.3, 0.22, X))
    // TORU: two hand controllers on a shelf in front of the panel, the commander's foot loops
    for (const dz of [-0.3, 0.3]) {
      B.add('dark', boxAt(V(x0 + 0.72, -0.5, dz), X, Yv, 0.14, 0.08, 0.14))
      B.add('dark', rod(V(x0 + 0.72, -0.46, dz), V(x0 + 0.72, -0.3, dz), 0.022, 8))
      B.add('dark', boxAt(V(x0 + 0.72, -0.27, dz), X, Yv, 0.06, 0.06, 0.06))
    }
    B.add('ru:green', boxAt(V(x0 + 0.72, -0.56, 0), X, Yv, 0.2, 0.05, 0.9))
    B.add('yellow', boxAt(V(x0 + 1.3, -S.h + 0.03, 0), X, Yv, 0.3, 0.05, 0.5))
    anchors.push({ key: 'mir:post', name: 'BÀN ĐIỀU KHIỂN TRUNG TÂM', sub: 'NHÌN VỀ CỬA NÚT', kind: 'console', pos: V(x0 + 0.55, 0.15, 0.6), n: X.clone() })
    anchors.push({ key: 'mir:toru', name: 'TORU · LÁI TÀU BẰNG TAY', sub: 'DÙNG NGÀY 25/6/1997', kind: 'console', pos: V(x0 + 0.72, -0.3, -0.3), n: X.clone() })
  }
  // ---- the aft hatch area: food lockers round the hatch [S NOVA]; a ceiling cable run; the node's 4 windows
  {
    const xe = Lg.x1 - 0.004
    for (const [dy, dz] of [[0.75, 0], [-0.75, 0], [0, 1.05], [0, -1.05]]) B.add('white', boxAt(V(xe - 0.18, dy, dz), X, Yv, 0.34, dy ? 0.42 : 1.1, dy ? 1.2 : 0.45))
    anchors.push({ key: 'mir:aft', name: 'CỬA SANG KVANT-1', sub: 'TỦ THỨC ĂN QUANH CỬA', kind: 'hatch', pos: V(xe - 0.3, 0.45, 0), n: V(-1, 0, 0) })
    B.add('cable', rod(V(S.x0 + 0.6, S.h - 0.03, 0.25), V(Lg.x1 - 0.2, Lg.h - 0.03, 0.25), 0.015, 6))
    const N = ROOMS.node
    // 4 windows [S GCTC] on the side walls, either side of the lateral hatches [E]
    for (const [xx, sz] of [[N.x0 + 0.3, 1], [N.x1 - 0.3, 1], [N.x0 + 0.3, -1], [N.x1 - 0.3, -1]]) {
      const g = new T.CircleGeometry(0.1, 20)
      g.rotateY(sz > 0 ? Math.PI : 0)
      g.translate(xx, 0.42, sz * (N.w - 0.004))
      B.add('glass', g)
      B.add('windowFrame', new T.RingGeometry(0.1, 0.135, 24).rotateY(sz > 0 ? Math.PI : 0).translate(xx, 0.42, sz * (N.w - 0.003)))
    }
  }
}
