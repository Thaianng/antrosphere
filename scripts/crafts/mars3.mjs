// Mars 2 / Mars 3 (M-71, 4M Nos. 171/172, 1971): the orbiter, the descent vehicle and the automatic Mars station, shared by
// Antrosphere and the teardown pages (browser-safe: three.js only). Metres; +y up the stack, y = 0 at the orbiter's
// nozzle exit, the axis through the lander. Numbers and tags: scripts/crafts/MARS3-FACTS.md ([S] sourced, [D] derived,
// [E] read off a photo/figure, [M] MODEL).
//  - orbiter: the propulsion module is one cylindrical tank (fuel and oxidizer sections) with the KTDU-425A gimballed on
//    its lower face; solar wings, the high-gain dish and radiators on the cylinder; the pressurised instrument module
//    hangs below the tank with a separable lower cover; the lander on the upper face [S Perminov]. Overall 4.1 m tall,
//    2.0 m across the body, 5.9 m across the wings [S WP]; tank Ø 1.30 m, dish Ø 2.5 m, wing size [M];
//  - lander: the 120 deg braking cone, Ø 3.2 m [S Perminov], with its joint frame (transfer solid motor, nitrogen bottles,
//    4 bars with gas micro-thrusters) toward the orbiter and 4 solid spin motors on the rim [S]; the Ø 1.2 m station [S]
//    sits in the cone, the parachute-instrument module (torus + cylinder, extraction motor with 4 side nozzles) on top,
//    tied by metal ribbons [S, sizes M];
//  - station: foam shock absorber (200 mm) below [S], the ejectable upper cover [S], under it 4 petals [S] that open to
//    right it (one with the gamma spectrometer, one with the X-ray spectrometer [S]), 4 elastic antennas [S], two
//    telephotometers 125 mm apart [S], a wind/temperature mast [S], PrOP-M (25 x 22 x 4 cm, 4.5 kg, skis, 15 m tether)
//    placed by the manipulator [S, arm M].
// Pivots (export): engine_gimbal, solar_wing_px/nx, hga, lower_cover, lander_separation, joint_frame, aeroshell, station,
// parachute_module, upper_cover, petal_1..4, antenna_1..4, met_mast, propm_arm, propm_forearm, propm_extend, propm.
// buildMars3(opts) -> the stack; buildMars3Orbiter(opts); buildMars3Lander(opts) (state 'attached' | 'separated' |
// 'landed'); buildMars3Station(opts) = the landed station alone. Each returns {root, groups, pivots, anchors, mat, dims,
// setPetals(k), setAntennas(k), setPropM(k), ...}.
import * as T from 'three'
import { finish, markCutaway, pivot, metresTex, paintPanelTex, kaptonTex, foilTex, blanketTex } from './finish.mjs'

const PI = Math.PI
const Yv = new T.Vector3(0, 1, 0)
const hasDOM = () => typeof document !== 'undefined'
const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647)

const T60 = Math.tan(PI / 6) // cone surface slope dy/dr for a 120 deg cone
export const M3 = {
  eng: { exit: 0, re: 0.3, rt: 0.08, throat: 0.44, gimbal: 0.75 }, // [M]
  im: { y0: 0.62, y1: 1.05, rIn: 0.45, rOut: 1.0 }, // instrument module [M; 2.0 m across S]
  tank: { R: 0.65, y0: 1.05, y1: 1.85, dLow: 0.3, dUp: 0.2 }, // [M]
  sep: 2.1, // lander separation plane [M]
  wing: { x0: 1.05, x1: 2.95, y0: 0.86, y1: 2.7 }, // span 5.9 m [S], area ~3.5 m2 each [D from M-69 7 m2]
  hga: { D: 2.5, f: 1.0, y: 1.82, zv: 0.78 }, // [M]
  cone: { R: 1.6, yA: 2.4534, Rn: 0.3, t: 0.05 }, // Ø 3.2 m, 120 deg [S], nose and thickness [M]
  st: { R: 0.6, foamIn: 0.4, petal: 0.56, core: 0.28 }, // Ø 1.2 m [S], foam 200 mm [S]
  propm: { L: 0.25, W: 0.22, H: 0.04 }, // [S]
}
M3.cone.yRim = M3.cone.yA + M3.cone.R * T60
// station centre in the cone: 15 mm clear of the inner skin
M3.st.c = M3.cone.yA + M3.cone.t + (M3.st.R + 0.015) / Math.cos(PI / 6)

// ------------------------------------------------------------ canvases
function cnv(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }
/** silicon cells (dark blue, strings with silver interconnects), one tile tw x th metres on uv1 */
function cellTex(tw = 0.4, th = 0.4) {
  if (!hasDOM()) return null
  const N = 1024, c = cnv(N, N), g = c.getContext('2d'), R = rng(19)
  g.fillStyle = '#8c9096'; g.fillRect(0, 0, N, N)
  const cw = 0.02 * N / tw, ch = 0.02 * N / th // 20 x 20 mm cells
  for (let y = 0; y < N; y += ch) for (let x = 0; x < N; x += cw) {
    const k = 0.9 + 0.2 * R()
    g.fillStyle = `rgb(${24 * k | 0},${36 * k | 0},${72 * k | 0})`; g.fillRect(x + 1, y + 1, cw - 2, ch - 2)
    g.fillStyle = 'rgba(190,200,215,0.35)'; g.fillRect(x + 2, y + ch * 0.48, cw - 4, 1)
  }
  g.fillStyle = 'rgba(200,205,210,0.8)'
  for (let x = 0; x < N; x += N / 4) g.fillRect(x, 0, 3, N)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return metresTex(t, [tw, th])
}

export const MARS3_MAT = () => {
  const std = (name, color, roughness, metalness, kind, extra = {}) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    m.userData.kind = kind
    return m
  }
  const tex = (name, base, roughness, metalness, p, kind = 'paint', extra = {}) => {
    const t = paintPanelTex({ base, ...p })
    return std(name, t ? 0xffffff : new T.Color(base).getHex(), roughness, metalness, kind, { map: t, ...extra })
  }
  const C = 2 * PI * M3.tank.R
  const darkMli = kaptonTex({ base: '#2b2b2e', seed: 5, tileM: 1.0, wrinkles: 0.8, size: 512 })
  const goldMli = kaptonTex({ base: '#c6973c', seed: 9, tileM: 0.8, wrinkles: 0.9 })
  const silver = foilTex({ base: '#b9bdc2', seed: 13, tileM: 0.7 })
  const cover = blanketTex({ base: '#e4e2da', seed: 21, tileM: 0.4, size: 512 })
  const cells = cellTex()
  return {
    tank: tex('Propulsion tank (welded aluminium, blue-grey enamel)', '#9aa6aa', 0.5, 0.3, { panelW: C / 8, panelH: 0.8, seam: 0.3, rivets: false, grime: 0.2, streaks: 0.1, tone: 0.02, stagger: false, seed: 31, tileM: C / 4, size: 512 }),
    adapter: tex('Lander adapter (aluminium, grey paint, riveted)', '#9ea3a4', 0.5, 0.35, { panelW: 0.42, panelH: 0.26, seam: 0.45, rivets: true, rivetPitch: 0.035, grime: 0.2, streaks: 0.1, seed: 33, tileM: 0.84 , size: 512 }),
    imMli: std('Instrument module thermal blanket (dark)', darkMli ? 0xffffff : 0x2b2b2e, 0.6, 0.3, 'foil', { map: darkMli }),
    imCover: tex('Instrument module lower cover (grey paint)', '#7b8082', 0.55, 0.35, { panelW: 0.4, panelH: 0.4, seam: 0.45, rivets: true, rivetPitch: 0.04, grime: 0.3, streaks: 0.1, seed: 35, tileM: 0.8 , size: 512 }),
    radiator: tex('Radiator panel (white enamel over coolant tubes)', '#e7e6df', 0.45, 0.1, { panelW: 0.06, panelH: 0.7, seam: 0.55, rivets: false, grime: 0.15, streaks: 0.05, tone: 0.015, stagger: false, seed: 37, tileM: 0.72 , size: 512 }),
    cells: std('Solar array front (silicon cells)', cells ? 0xffffff : 0x22304c, 0.3, 0.4, 'paint', { map: cells }),
    wingBack: tex('Solar panel back (aluminium honeycomb, grey paint)', '#8e9396', 0.55, 0.4, { panelW: 0.475, panelH: 0.46, seam: 0.4, rivets: true, rivetPitch: 0.05, grime: 0.15, streaks: 0, seed: 39, tileM: 0.95 , size: 512 }),
    dish: tex('High-gain dish (white enamel, panel joints)', '#e9e8e1', 0.5, 0.1, { panelW: 0.33, panelH: 0.33, seam: 0.35, rivets: true, rivetPitch: 0.04, grime: 0.1, streaks: 0, seed: 41, tileM: 0.66 , size: 512 }, 'paint', { side: T.DoubleSide }),
    frame: std('Structure (anodised aluminium)', 0x8d9297, 0.4, 0.8, 'brushed'),
    darkFrame: std('Truss (dark anodised aluminium)', 0x45494d, 0.45, 0.75, 'brushed'),
    steel: std('Fittings (stainless steel)', 0x9ea2a6, 0.3, 0.9, 'brushed'),
    engine: std('Engine hardware (steel)', 0x6c6f73, 0.4, 0.85, 'brushed'),
    nozzle: std('Engine nozzle (heat-tinted steel)', 0x4a4643, 0.45, 0.8, 'brushed', { side: T.DoubleSide }),
    soot: std('Nozzle inside (soot)', 0x24221f, 0.75, 0.4, 'paint', { side: T.BackSide }),
    pipe: std('Propellant line (stainless steel)', 0xb4b7ba, 0.28, 0.9, 'brushed'),
    box: std('Equipment box (black paint)', 0x262729, 0.6, 0.2, 'paint'),
    silver: std('Equipment wrap (aluminised foil)', silver ? 0xffffff : 0xb9bdc2, 0.3, 0.9, 'foil', { map: silver }),
    gold: std('Sensor thermal blanket (gold Kapton)', goldMli ? 0xffffff : 0xc6973c, 0.4, 0.8, 'foil', { map: goldMli }),
    white: std('Antenna (white paint)', 0xe6e4dc, 0.55, 0.0, 'paint'),
    whip: std('Antenna whip (spring steel)', 0xc8cbce, 0.25, 0.95, 'brushed'),
    lens: std('Sensor window (glass)', 0x141a20, 0.06, 0.4, null),
    // lander
    shield: tex('Braking cone heat shield (ablative, dark)', '#4b3e33', 0.85, 0.05, { panelW: 0.35, panelH: 0.35, seam: 0.3, rivets: false, grime: 0.5, streaks: 0, tone: 0.06, stagger: true, seed: 43, tileM: 0.7 , size: 512 }, 'paint', { side: T.DoubleSide }),
    coneIn: tex('Braking cone inner skin (white paint, riveted)', '#dcdad2', 0.55, 0.2, { panelW: 0.42, panelH: 0.4, seam: 0.45, rivets: true, rivetPitch: 0.04, grime: 0.18, streaks: 0.05, seed: 47, tileM: 0.84 , size: 512 }, 'paint', { side: T.DoubleSide }),
    rim: std('Cone rim ring (aluminium)', 0xb3b7ba, 0.35, 0.85, 'brushed'),
    motor: std('Solid motor case (grey paint)', 0x80858a, 0.5, 0.4, 'paint'),
    bottle: std('Nitrogen bottle (grey paint)', 0xb5b8b4, 0.45, 0.3, 'paint'),
    chuteBox: std('Parachute container (white thermal cloth)', cover ? 0xffffff : 0xe4e2da, 0.8, 0.0, 'cloth', { map: cover }),
    coverShell: tex('Station upper cover (aluminium, white paint)', '#d9d8d0', 0.5, 0.25, { panelW: 0.3, panelH: 0.3, seam: 0.45, rivets: true, rivetPitch: 0.035, grime: 0.15, streaks: 0, seed: 51, tileM: 0.6 , size: 512 }),
    absorber: tex('Shock absorber shell (fibreglass skin over foam)', '#c7c2b4', 0.7, 0.05, { panelW: 0.31, panelH: 0.31, seam: 0.3, rivets: false, grime: 0.3, streaks: 0, tone: 0.04, seed: 53, tileM: 0.62 , size: 512 }, 'cloth'),
    foam: std('Foam plastic (shock absorber)', 0xd8c99a, 0.95, 0.0, 'paint', { side: T.DoubleSide }),
    petal: tex('Petal (aluminium, light grey paint)', '#b9bcbd', 0.45, 0.4, { panelW: 0.25, panelH: 0.25, seam: 0.4, rivets: true, rivetPitch: 0.03, grime: 0.15, streaks: 0, seed: 57, tileM: 0.5 , size: 512 }, 'paint', { side: T.DoubleSide }),
    petalIn: std('Petal inner face (gold foil)', goldMli ? 0xffffff : 0xc6973c, 0.4, 0.8, 'foil', { map: goldMli, side: T.DoubleSide }),
    core: tex('Pressurised instrument container (grey paint)', '#8f9496', 0.5, 0.4, { panelW: 0.22, panelH: 0.25, seam: 0.45, rivets: true, rivetPitch: 0.03, grime: 0.2, streaks: 0, seed: 59, tileM: 0.44 , size: 512 }),
    deck: std('Station base plate (aluminium)', 0xa2a6aa, 0.4, 0.8, 'brushed'),
    rover: std('PrOP-M body (light grey paint)', 0xbfc0bc, 0.5, 0.25, 'paint'),
    ski: std('PrOP-M ski (aluminium)', 0xaeb2b5, 0.35, 0.85, 'brushed'),
    tether: std('PrOP-M tether (insulated cable)', 0x2a2a2b, 0.7, 0.0, 'paint'),
    ox: std('N2O4 (oxidizer)', 0x9c4a1e, 0.12, 0.0, null, { transparent: true, opacity: 0.6, side: T.DoubleSide }),
    fuel: std('UDMH (fuel)', 0xe8e2b0, 0.12, 0.0, null, { transparent: true, opacity: 0.55, side: T.DoubleSide }),
    chute: std('Parachute pack (nylon)', 0xe9e3cf, 0.85, 0.0, 'cloth'),
  }
}

// ------------------------------------------------------------ small kit
function kit(G, pivots, anchors) {
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const V = (a) => (a.isVector3 ? a.clone() : new T.Vector3(...a))
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = V(a), B = V(b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Yv, d.normalize()); return m
  }
  const aim = (g, name, geo, mat, p, dir) => { const m = add(g, name, geo, mat); m.position.copy(V(p)); m.quaternion.setFromUnitVectors(Yv, V(dir).normalize()); return m }
  const grp = (k, name, parent) => { const g = new T.Group(); g.name = name; parent.add(g); G[k] = g; return g }
  const anchor = (k, g, p) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.copy(V(p)); g.add(o); anchors[k] = o }
  return { add, tube, aim, grp, anchor, V }
}
const radial = (phi) => new T.Vector3(Math.sin(phi), 0, Math.cos(phi))

// ======================================================================= the orbiter
function orbiter(K, M, parent, pivots) {
  const { add, tube, aim, grp } = K
  const o = grp('orbiter', 'Orbiter (M-71)', parent)
  const TK = M3.tank, E = M3.eng, IM = M3.im
  // tank: cylinder + elliptical domes (the joint between fuel and oxidizer sections is inside) [S one tank, M size]
  const ell = (yE, d, dir, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI / 2; return [TK.R * Math.cos(a), yE + dir * d * Math.sin(a)] })
  const prof = [...ell(TK.y0, TK.dLow, -1).reverse(), ...ell(TK.y1, TK.dUp, 1)]
  add(o, 'Propellant tank (fuel and oxidizer sections)', lathe(prof, 128), M.tank)
  for (const y of [TK.y0, TK.y1]) add(o, 'Tank weld land', new T.TorusGeometry(TK.R, 0.01, 8, 128).rotateX(PI / 2), M.tank, [0, y, 0])
  // propellants (cutaway): oxidizer in the lower section, fuel above, a common bulkhead at 1.45 m [M]
  const yb = 1.45
  const inset = (p, k = 0.006) => p.map(([r, y]) => [Math.max(0, r - k), y])
  const lowP = inset([...ell(TK.y0, TK.dLow, -1).reverse(), [TK.R, yb - 0.02]]); lowP.push([0, yb - 0.02])
  markCutaway(add(o, 'N2O4 (oxidizer), lower section', lathe(lowP, 64), M.ox))
  const upP = [[0, yb + 0.02], [TK.R - 0.006, yb + 0.02], [TK.R - 0.006, 1.75], [0, 1.75]]
  markCutaway(add(o, 'UDMH (fuel), upper section', lathe(upP, 64), M.fuel))

  // KTDU-425A on its gimbal under the lower dome [S engine, M shape]
  const gim = pivot(o, 'engine_gimbal', [0, E.gimbal, 0], [1, 0, 0])
  pivots.engine = gim
  const gy = (y) => y - E.gimbal
  const bell = [[E.re, gy(E.exit)], [E.re * 0.85, gy(0.1)], [E.re * 0.6, gy(0.22)], [E.rt * 1.3, gy(E.throat - 0.05)], [E.rt, gy(E.throat)]]
  add(gim, 'KTDU-425A nozzle', lathe(bell, 64), M.nozzle)
  add(gim, 'KTDU-425A nozzle inside', lathe(bell.map(([r, y]) => [r - 0.004, y]), 64), M.soot)
  add(gim, 'Nozzle exit stiffening ring', new T.TorusGeometry(E.re, 0.01, 8, 64).rotateX(PI / 2), M.engine, [0, gy(E.exit), 0])
  add(gim, 'KTDU-425A combustion chamber', lathe([[E.rt, gy(E.throat)], [0.12, gy(E.throat + 0.07)], [0.13, gy(0.6)], [0.11, gy(0.68)], [0.05, gy(E.gimbal) - 0.005], [0, gy(E.gimbal) - 0.004]], 48), M.engine)
  add(gim, 'Turbopump assembly', new T.CylinderGeometry(0.07, 0.07, 0.18, 24), M.engine, [0.2, gy(0.6), 0])
  tube(gim, 'Turbopump bracket', [0.12, gy(0.6), 0], [0.14, gy(0.6), 0], 0.03, M.steel)
  tube(gim, 'Turbine exhaust', [0.22, gy(0.52), 0], [0.27, gy(0.25), 0.05], 0.028, M.nozzle)
  for (const s of [1, -1]) tube(gim, 'Gimbal actuator', [s * 0.12, gy(0.58), 0.05], [s * 0.3, gy(0.78), 0.05], 0.02, M.steel, 8)
  add(gim, 'Gimbal block', new T.CylinderGeometry(0.07, 0.07, 0.06, 20), M.steel, [0, 0.005, 0])

  // pressurised instrument module round the lower dome, its separable lower cover [S/M]
  const domeY = (r) => TK.y0 - TK.dLow * Math.sqrt(Math.max(0, 1 - (r / TK.R) ** 2))
  const imP = [[IM.rIn, IM.y0 + 0.02], [IM.rOut - 0.05, IM.y0 + 0.02], [IM.rOut, IM.y0 + 0.07], [IM.rOut, IM.y1 - 0.06], [IM.rOut - 0.06, IM.y1], [TK.R + 0.01, IM.y1], [IM.rIn, domeY(IM.rIn) + 0.005], [IM.rIn, IM.y0 + 0.02]]
  add(o, 'Pressurised instrument module (thermal blanket)', lathe(imP, 128), M.imMli)
  for (const y of [IM.y0 + 0.07, IM.y1 - 0.06]) add(o, 'Instrument module frame ring', new T.TorusGeometry(IM.rOut, 0.012, 8, 128).rotateX(PI / 2), M.frame, [0, y, 0])
  const lc = pivot(o, 'lower_cover', [0, IM.y0 + 0.02, 0], [0, -1, 0])
  pivots.lowerCover = lc
  add(lc, 'Instrument module lower cover', lathe([[IM.rIn, 0], [IM.rIn + 0.02, -0.05], [IM.rOut - 0.08, -0.07], [IM.rOut - 0.05, 0], [IM.rIn, 0]], 128), M.imCover)
  // equipment on the module: attitude nitrogen spheres, thruster clusters, sun/star sensors, cone antennas [S/M]
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + k * PI / 2, d = radial(a)
    add(o, 'Attitude control nitrogen sphere', new T.SphereGeometry(0.13, 32, 16), M.bottle, d.clone().multiplyScalar(0.82).setY(IM.y1 + 0.125).toArray())
    const p = d.clone().multiplyScalar(IM.rOut + 0.05).setY(0.85)
    add(o, 'Attitude thruster cluster', new T.BoxGeometry(0.1, 0.12, 0.1), M.engine, p.toArray()).rotation.y = a
    for (const s of [1, -1]) aim(o, 'Attitude thruster nozzle', new T.CylinderGeometry(0.012, 0.025, 0.05, 12), M.nozzle, p.clone().add(radial(a + s * PI / 2).multiplyScalar(0.07)), radial(a + s * PI / 2))
  }
  add(o, 'Sun sensor', new T.BoxGeometry(0.12, 0.08, 0.1), M.gold, radial(PI * 0.15).multiplyScalar(IM.rOut + 0.04).setY(0.75).toArray())
  add(o, 'Star / Mars sensor (astro-navigation)', new T.CylinderGeometry(0.07, 0.07, 0.24, 24).rotateX(PI / 2), M.silver, radial(PI * 0.85).multiplyScalar(IM.rOut + 0.12).setY(0.8).toArray()).rotation.y = PI * 0.85
  for (const a of [PI * 0.6, PI * 1.4]) {
    const p = radial(a).multiplyScalar(0.72).setY(IM.y0 - 0.02)
    aim(o, 'Low-gain cone antenna', new T.ConeGeometry(0.09, 0.22, 24), M.white, p.clone().setY(IM.y0 - 0.13), new T.Vector3(0, -1, 0))
  }
  // stereo antenna (French Stereo-1) and magnetometer boom on -z [S names, M placement]
  tube(o, 'Magnetometer boom', [0, 0.9, -IM.rOut + 0.02], [0, 0.3, -2.4], 0.018, M.frame, 8)
  add(o, 'Magnetometer sensor', new T.CylinderGeometry(0.05, 0.05, 0.14, 16), M.gold, [0, 0.3, -2.45]).rotation.x = PI / 2
  tube(o, 'Stereo-1 antenna mast', [0.35, IM.y1, -0.82], [0.35, IM.y1 + 0.5, -0.82], 0.015, M.frame, 8)
  add(o, 'Stereo-1 spiral antenna', new T.CylinderGeometry(0.11, 0.11, 0.03, 32), M.white, [0.35, IM.y1 + 0.515, -0.82])

  // radiators on the tank cylinder, -z and +-x/-z quadrants (white enamel over tube grid) [S, M]
  for (const [a0, a1] of [[PI * 0.78, PI * 1.22]]) {
    const geo = new T.CylinderGeometry(TK.R + 0.03, TK.R + 0.03, 0.72, 48, 1, true, a0, a1 - a0)
    add(o, 'Thermal control radiator', geo, M.radiator, [0, 1.45, 0])
    for (const y of [1.09, 1.81]) add(o, 'Radiator header pipe', new T.TorusGeometry(TK.R + 0.03, 0.012, 8, 48, a1 - a0).rotateX(PI / 2).rotateY(a0 - PI / 2), M.pipe, [0, y, 0])
    for (const a of [a0 + 0.04, a1 - 0.04]) tube(o, 'Radiator standoff', radial(a).multiplyScalar(TK.R - 0.01).setY(1.45), radial(a).multiplyScalar(TK.R + 0.04).setY(1.45), 0.015, M.frame, 8)
  }

  // solar wings on +-x [S two, M size]
  const W = M3.wing
  pivots.wings = []
  for (const s of [1, -1]) {
    tube(o, 'Solar wing root fitting', [s * (TK.R - 0.02), 1.45, 0], [s * (W.x0 - 0.1), 1.45, 0], 0.045, M.frame, 16)
    const pv = pivot(o, `solar_wing_${s > 0 ? 'px' : 'nx'}`, [s * (W.x0 - 0.1), 1.45, 0], [s, 0, 0])
    pivots.wings.push(pv)
    add(pv, 'Solar wing hinge', new T.CylinderGeometry(0.05, 0.05, 0.12, 16).rotateZ(PI / 2), M.steel, [s * 0.04, 0, 0])
    tube(pv, 'Solar wing spar', [s * 0.08, 0, 0], [s * (W.x1 - W.x0 + 0.1), 0, 0], 0.025, M.frame, 10)
    const w = W.x1 - W.x0, h = W.y1 - W.y0, cx = s * (0.1 + w / 2), cy = (W.y0 + W.y1) / 2 - 1.45
    add(pv, 'Solar panel substrate (honeycomb)', new T.BoxGeometry(w, h, 0.025), M.wingBack, [cx, cy, -0.03])
    add(pv, 'Solar cells (front face)', new T.PlaneGeometry(w - 0.04, h - 0.04), M.cells, [cx, cy, -0.03 + 0.0135])
    for (const fx of [-0.5, 0, 0.5]) add(pv, 'Panel frame bar', new T.BoxGeometry(0.03, h, 0.03), M.frame, [cx + fx * (w - 0.03), cy, -0.06])
    for (const fy of [-0.5, 0.5]) add(pv, 'Panel frame bar', new T.BoxGeometry(w, 0.03, 0.03), M.frame, [cx, cy + fy * (h - 0.03), -0.06])
  }

  // high-gain dish on +z (Ø 2.5 m [M], f 1.0 m), its back ribs, feed on three struts [M]
  const HG = M3.hga, Rd = HG.D / 2, depth = Rd * Rd / (4 * HG.f)
  const hp = pivot(o, 'hga', [0, HG.y, TK.R + 0.02], [1, 0, 0])
  pivots.hga = hp
  tube(hp, 'HGA mount arm', [0, 0, -0.03], [0, 0, HG.zv - TK.R - 0.02 + 0.01], 0.06, M.frame, 16)
  const dz = HG.zv - (TK.R + 0.02) // vertex z in the pivot
  const par = Array.from({ length: 25 }, (_, i) => { const r = Rd * i / 24; return [r, r * r / (4 * HG.f)] })
  add(hp, 'High-gain dish (Ø 2.5 m)', lathe(par, 96).rotateX(PI / 2), M.dish, [0, 0, dz])
  add(hp, 'Dish rim ring', new T.TorusGeometry(Rd, 0.015, 8, 128), M.frame, [0, 0, dz + depth])
  for (let k = 0; k < 12; k++) {
    const a = k * PI / 6, pts = []
    for (let i = 1; i <= 8; i++) { const r = Rd * i / 8; pts.push(new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, dz + r * r / (4 * HG.f) - 0.025)) }
    pts.unshift(new T.Vector3(Math.cos(a) * 0.06, Math.sin(a) * 0.06, dz - 0.02))
    add(hp, 'Dish back rib', new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.014, 6), M.frame)
  }
  add(hp, 'Dish hub', new T.CylinderGeometry(0.12, 0.12, 0.06, 24).rotateX(PI / 2), M.frame, [0, 0, dz - 0.01])
  const fz = dz + HG.f
  for (let k = 0; k < 3; k++) { const a = PI / 2 + k * 2 * PI / 3; tube(hp, 'Feed strut', [Math.cos(a) * Rd * 0.92, Math.sin(a) * Rd * 0.92, dz + depth * 0.85], [Math.cos(a) * 0.05, Math.sin(a) * 0.05, fz - 0.06], 0.012, M.frame, 8) }
  aim(hp, 'Feed horn', new T.CylinderGeometry(0.08, 0.05, 0.16, 24, 1, true), M.steel, [0, 0, fz - 0.02], [0, 0, -1])
  add(hp, 'Feed box', new T.BoxGeometry(0.12, 0.12, 0.08), M.box, [0, 0, fz + 0.1])

  // the lander adapter (orbiter side) up to the separation plane [M]
  add(o, 'Lander adapter cone', lathe([[TK.R + 0.005, TK.y1 - 0.01], [0.44, M3.sep - 0.03], [0.42, M3.sep - 0.03]], 96), M.adapter)
  add(o, 'Separation ring (orbiter half)', new T.TorusGeometry(0.42, 0.03, 10, 64).rotateX(PI / 2), M.frame, [0, M3.sep - 0.02, 0])
  return o
}

// ======================================================================= the station (origin at the sphere centre)
function station(K, M, parent, pivots, anchors, state) {
  const { add, tube, aim, V } = K
  const S = M3.st, R = S.R
  const st = pivot(parent, 'station', [0, 0, 0], [0, 1, 0])
  pivots.station = st
  // base plate (equator), base ring, lower shock absorber (foam under a fibreglass skin, 200 mm) [S]
  add(st, 'Station base ring', new T.TorusGeometry(R - 0.02, 0.02, 10, 96).rotateX(PI / 2), M.deck)
  add(st, 'Station base plate', new T.CylinderGeometry(R - 0.03, R - 0.03, 0.02, 64), M.deck, [0, -0.0, 0])
  add(st, 'Lower shock absorber (fibreglass skin)', new T.SphereGeometry(R, 64, 24, 0, PI * 2, PI / 2 + 0.02, PI / 2 - 0.02), M.absorber)
  markCutaway(add(st, 'Lower shock absorber foam (200 mm)', lathe([[R - 0.005, -0.012], ...Array.from({ length: 17 }, (_, i) => { const a = PI / 2 + (i / 16) * PI / 2; return [(R - 0.005) * Math.sin(a), (R - 0.005) * Math.cos(a)] }), [0, -S.foamIn], ...Array.from({ length: 17 }, (_, i) => { const a = PI - (i / 16) * PI / 2; return [S.foamIn * Math.sin(a), S.foamIn * Math.cos(a)] }).slice(1), [S.foamIn, -0.012]], 64), M.foam))
  // pressurised instrument container with its top dome [S, M size]
  const cr = S.core
  add(st, 'Pressurised instrument container', new T.CylinderGeometry(cr, cr, 0.25, 48), M.core, [0, 0.135, 0])
  add(st, 'Container top dome', new T.SphereGeometry(cr, 48, 12, 0, PI * 2, 0, 0.55), M.core, [0, 0.26 - cr * Math.cos(0.55), 0])
  add(st, 'Container lid ring', new T.TorusGeometry(cr, 0.01, 8, 64).rotateX(PI / 2), M.steel, [0, 0.26, 0])
  // two telephotometers on top, 125 mm apart [S]
  for (const s of [1, -1]) {
    const x = s * 0.0625
    add(st, 'Telephotometer body', new T.CylinderGeometry(0.03, 0.03, 0.15, 20), M.silver, [x, 0.33, 0.12])
    add(st, 'Telephotometer scanning head', new T.SphereGeometry(0.034, 20, 12), M.steel, [x, 0.42, 0.12])
    add(st, 'Telephotometer window', new T.BoxGeometry(0.012, 0.035, 0.012), M.lens, [x, 0.42, 0.153])
  }
  anchor(K, 'cameras', st, [0, 0.42, 0.12])
  // four elastic antennas (stowed lying over the dome, swung up as the petals open) [S], pivots at their roots
  pivots.antennas = []
  const antStow = [], antUp = []
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2, d = radial(a), t = radial(a + PI / 2)
    const p = d.clone().multiplyScalar(cr - 0.03).setY(0.265)
    const pv = pivot(st, `antenna_${k + 1}`, p.toArray(), t.toArray())
    pivots.antennas.push(pv)
    add(pv, 'Antenna root spring', new T.CylinderGeometry(0.014, 0.018, 0.03, 12), M.steel, [0, 0.01, 0])
    const stow = d.clone().multiplyScalar(-0.55).add(t.clone().multiplyScalar(0.62)).add(new T.Vector3(0, 0.4, 0)).normalize()
    const up = d.clone().multiplyScalar(0.25).add(new T.Vector3(0, 1, 0)).normalize()
    antStow.push(stow); antUp.push(up)
    const L = 0.36
    aim(pv, 'Elastic antenna (deployed length 0.36 m stowed bent)', new T.CylinderGeometry(0.004, 0.005, L, 6), M.whip, stow.clone().multiplyScalar(L / 2 + 0.02), stow)
  }
  // meteorological mast (wind + temperature), swung out by a pyro [S]
  const mm = pivot(st, 'met_mast', [0.2, 0.27, 0.15], [0, 0, 1])
  pivots.metMast = mm
  add(mm, 'Mast hinge', new T.BoxGeometry(0.04, 0.03, 0.04), M.steel, [0, -0.005, 0])
  tube(mm, 'Met mast (stowed)', [0, 0, 0], [0, 0.12, 0], 0.008, M.frame, 8)
  add(mm, 'Wind sensor (hot-wire anemometer)', new T.CylinderGeometry(0.015, 0.015, 0.05, 12), M.steel, [0, 0.13, 0])
  add(mm, 'Temperature sensor', new T.SphereGeometry(0.012, 12, 8), M.gold, [0, 0.165, 0])

  // four petals (spherical quarters, r 0.56) hinged at the base ring (r 0.6), flange on the plate [S four, M shape]
  pivots.petals = []
  const pr = S.petal, hr = R - 0.0, hy = 0.025
  for (let k = 0; k < 4; k++) {
    const a0 = PI / 4 + k * PI / 2 - PI / 4, mid = a0 + PI / 4, d = radial(mid)
    const pv = pivot(st, `petal_${k + 1}`, d.clone().multiplyScalar(hr).setY(hy).toArray(), radial(mid + PI / 2).toArray())
    pivots.petals.push(pv)
    const off = d.clone().multiplyScalar(-hr).setY(-hy)
    // the shell: phiStart for three.js sphere is measured from +x toward -z... use our radial (sin, cos) frame: rotate
    // SphereGeometry phi = a + pi/2 for our radial(a); RingGeometry (after rotateX(-pi/2)) theta = a - pi/2
    const shell = new T.SphereGeometry(pr, 32, 16, a0 + PI / 2 + 0.006, PI / 2 - 0.012, 0, PI / 2 - 0.03)
    add(pv, `Petal ${k + 1} shell`, shell, M.petal, off.toArray())
    const inner = new T.SphereGeometry(pr - 0.012, 32, 16, a0 + PI / 2 + 0.006, PI / 2 - 0.012, 0, PI / 2 - 0.03)
    add(pv, `Petal ${k + 1} inner face`, inner, M.petalIn, off.toArray())
    // flange from the shell's lower edge out to the hinge
    const fl = new T.RingGeometry(pr - 0.015, hr - 0.005, 24, 1, a0 - PI / 2 + 0.006, PI / 2 - 0.012).rotateX(-PI / 2)
    add(pv, `Petal ${k + 1} edge flange`, fl, M.petal, off.clone().add(new T.Vector3(0, pr * Math.cos(PI / 2 - 0.03) + 0.0, 0)).toArray())
    for (const s of [-1, 1]) add(pv, 'Petal hinge knuckle', new T.CylinderGeometry(0.014, 0.014, 0.06, 12).rotateZ(PI / 2), M.steel, radial(mid + PI / 2).multiplyScalar(s * 0.12).toArray()).rotation.y = mid
    // pyro cylinder (opening actuator) from the plate to the petal [S]
    tube(pv, 'Petal opening pyro-cylinder', d.clone().multiplyScalar(-0.06).setY(-0.012), d.clone().multiplyScalar(-0.06).setY(0.12), 0.012, M.steel, 8)
    // instruments on the inner faces, bearing on the shell (normal at 28 deg elevation) [S which petals, M shape]
    const n = d.clone().multiplyScalar(Math.cos(0.49)).setY(Math.sin(0.49))
    if (k === 0) aim(pv, 'Gamma-ray spectrometer (on petal 1)', new T.CylinderGeometry(0.04, 0.04, 0.12, 20), M.gold, n.clone().multiplyScalar(pr - 0.012 - 0.059).add(off), n)
    if (k === 2) aim(pv, 'X-ray spectrometer (on petal 3)', new T.BoxGeometry(0.09, 0.07, 0.07), M.gold, n.clone().multiplyScalar(pr - 0.012 - 0.034).add(off), n)
  }

  // PrOP-M on the container's -z side, its manipulator (shoulder on the plate) [S rover, M arm]
  const P = M3.propm
  const sh = new T.Vector3(0, 0.02, -0.42)
  const arm = pivot(st, 'propm_arm', sh.toArray(), [1, 0, 0])
  pivots.propmArm = arm
  add(arm, 'Manipulator shoulder', new T.BoxGeometry(0.06, 0.04, 0.06), M.engine, [0, 0.0, 0])
  const l1 = 0.3
  tube(arm, 'Manipulator upper arm', [0, 0.01, 0], [0, l1, 0], 0.014, M.frame, 8)
  const fa = pivot(arm, 'propm_forearm', [0, l1, 0], [1, 0, 0])
  pivots.propmForearm = fa
  add(fa, 'Manipulator elbow', new T.SphereGeometry(0.022, 12, 8), M.steel)
  // forearm stowed pointing back down (toward the plate, slightly in)
  const fdir0 = new T.Vector3(0, -1, 0.12).normalize()
  tube(fa, 'Manipulator forearm', [0, 0, 0], fdir0.clone().multiplyScalar(0.26).toArray(), 0.012, M.frame, 8)
  const ex = pivot(fa, 'propm_extend', fdir0.clone().multiplyScalar(0.26).toArray(), fdir0.toArray())
  pivots.propmExtend = ex
  tube(ex, 'Manipulator telescopic tube', fdir0.clone().multiplyScalar(-0.2).toArray(), [0, 0, 0], 0.009, M.steel, 8)
  // gripper toward the rover (+z in stowed pose)
  add(ex, 'Gripper', new T.BoxGeometry(0.04, 0.03, 0.07), M.engine, [0, 0, 0.03])
  // the rover: body, the central bump, two skis, two obstacle bars at the front [S]
  const rv = pivot(st, 'propm', [0, 0.02, -(cr + P.H / 2 + 0.005)], [1, 0, 0])
  pivots.propm = rv
  // rover local frame: x across, y along its length (stowed vertical), z its thickness (outward -z)
  const body = new T.Group(); body.name = 'PrOP-M rover'; rv.add(body)
  add(body, 'PrOP-M body (25 x 22 x 4 cm)', new T.BoxGeometry(P.W - 0.06, P.L, P.H), M.rover, [0, P.L / 2, 0])
  add(body, 'PrOP-M central bump', new T.CylinderGeometry(0.04, 0.045, 0.02, 20).rotateX(PI / 2), M.rover, [0, P.L / 2, -P.H / 2 - 0.009])
  for (const s of [1, -1]) {
    add(body, 'PrOP-M ski', new T.BoxGeometry(0.03, P.L + 0.02, 0.012), M.ski, [s * (P.W / 2 - 0.015), P.L / 2, -P.H / 2 + 0.006])
    add(body, 'Ski strut', new T.BoxGeometry(0.02, 0.03, P.H), M.ski, [s * (P.W / 2 - 0.035), P.L * 0.3, 0])
    add(body, 'Ski strut', new T.BoxGeometry(0.02, 0.03, P.H), M.ski, [s * (P.W / 2 - 0.035), P.L * 0.7, 0])
    tube(body, 'Obstacle sensing bar', [s * 0.06, P.L, -0.0], [s * 0.06, P.L + 0.07, -0.0], 0.004, M.whip, 6)
  }
  add(body, 'Tether reel housing', new T.CylinderGeometry(0.03, 0.03, 0.02, 20), M.steel, [0, 0.04, -P.H / 2 - 0.009]).rotation.x = PI / 2
  anchor(K, 'propm', body, [0, P.L / 2, 0])
  const tetherGrp = new T.Group(); tetherGrp.name = 'PrOP-M tether (15 m)'; st.add(tetherGrp)
  return { st, antStow, antUp, fdir0, body, tetherGrp, sh, rv, ex, fa }
}
// small helper used inside station()
function anchor(K, k, g, p) { K.anchor(k, g, p) }

// ======================================================================= the descent vehicle
function lander(K, M, parent, pivots, anchors, opts) {
  const { add, tube, aim, grp } = K
  const C = M3.cone, S = M3.st
  const ld = pivot(parent, 'lander_separation', [0, M3.sep, 0], [0, 1, 0])
  pivots.lander = ld
  const ly = (y) => y - M3.sep
  // joint frame: the transfer solid motor, N2 bottles, control box, 4 bars to the cone with gas micro-thrusters [S]
  const jf = pivot(ld, 'joint_frame', [0, 0, 0], [0, 1, 0])
  pivots.jointFrame = jf
  add(jf, 'Separation ring (lander half)', new T.TorusGeometry(0.42, 0.03, 10, 64).rotateX(PI / 2), M.frame, [0, 0.02, 0])
  add(jf, 'Transfer solid motor (Δv 120 m/s)', lathe([[0, 0.06], [0.12, 0.07], [0.16, 0.12], [0.16, 0.33], [0.12, 0.37], [0, 0.37]], 48), M.motor)
  add(jf, 'Transfer motor nozzle', lathe([[0.1, 0.0], [0.07, 0.03], [0.045, 0.06], [0.06, 0.075]], 32), M.nozzle)
  add(jf, 'Motor thrust plate', new T.CylinderGeometry(0.2, 0.2, 0.03, 32), M.frame, [0, ly(C.yA + 0.0466) - 0.015, 0])
  tube(jf, 'Thrust plate post', [0, 0.36, 0], [0, ly(C.yA + 0.0466) - 0.025, 0], 0.08, M.frame, 16)
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + k * PI / 2, d = radial(a)
    tube(jf, 'Motor spoke', d.clone().multiplyScalar(0.15).setY(0.2), d.clone().multiplyScalar(0.41).setY(0.03), 0.014, M.darkFrame, 8)
    const top = d.clone().multiplyScalar(0.8).setY(ly(C.yA + 0.8 * T60) - 0.005)
    const bot = d.clone().multiplyScalar(0.43).setY(0.04)
    tube(jf, 'Joint frame bar', bot, top, 0.022, M.darkFrame, 10)
    const mid = bot.clone().lerp(top, 0.55)
    add(jf, 'Gas micro-thruster block', new T.BoxGeometry(0.07, 0.06, 0.07), M.engine, mid.toArray()).rotation.y = a
    for (const s of [1, -1]) aim(jf, 'Micro-thruster nozzle', new T.CylinderGeometry(0.008, 0.016, 0.035, 10), M.nozzle, mid.clone().add(radial(a + s * PI / 2).multiplyScalar(0.05)), radial(a + s * PI / 2))
  }
  for (const a of [0, PI]) add(jf, 'Nitrogen bottle (high pressure)', new T.SphereGeometry(0.1, 24, 12), M.bottle, radial(a + PI / 2).multiplyScalar(0.42).setY(0.15).toArray())
  add(jf, 'Control system instrument box', new T.BoxGeometry(0.16, 0.12, 0.12), M.silver, [0, 0.11, 0.39])
  add(jf, 'Control box bracket', new T.BoxGeometry(0.06, 0.04, 0.06), M.frame, [0, 0.04, 0.42])

  // braking cone: ablative front (down), riveted inner skin, rim ring, frames, 4 solid spin motors on the rim [S]
  const ae = pivot(ld, 'aeroshell', [0, ly(C.yA), 0], [0, -1, 0])
  pivots.aeroshell = ae
  const ny = C.Rn / Math.sin(PI / 3) // nose centre above the apex
  const nose = []
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * (PI / 6); nose.push([C.Rn * Math.sin(a), ny - C.Rn * Math.cos(a)]) } // from the bottom to the tangent (30 deg)
  const outer = [...nose, [C.R, C.R * T60]]
  add(ae, 'Braking cone heat shield (Ø 3.2 m, 120°)', lathe(outer, 160), M.shield)
  const inner = outer.map(([r, y]) => [r, y + C.t]).reverse()
  add(ae, 'Braking cone inner skin', lathe(inner, 160), M.coneIn)
  add(ae, 'Cone rim ring', new T.TorusGeometry(C.R, C.t / 2 + 0.006, 12, 160).rotateX(PI / 2), M.rim, [0, C.R * T60 + C.t / 2, 0])
  for (let k = 0; k < 12; k++) {
    const a = k * PI / 6, d = radial(a)
    const p0 = d.clone().multiplyScalar(0.55).setY(0.55 * T60 + C.t + 0.025), p1 = d.clone().multiplyScalar(C.R - 0.05).setY((C.R - 0.05) * T60 + C.t + 0.025)
    const m = tube(ae, 'Cone radial frame', p0, p1, 0.022, M.frame, 6)
    void m
  }
  add(ae, 'Cone inner frame ring', new T.TorusGeometry(0.55, 0.025, 8, 64).rotateX(PI / 2), M.frame, [0, 0.55 * T60 + C.t + 0.025, 0])
  add(ae, 'Cone middle frame ring', new T.TorusGeometry(1.1, 0.02, 8, 96).rotateX(PI / 2), M.frame, [0, 1.1 * T60 + C.t + 0.02, 0])
  // station seat ring on the inner skin, where the 1.2 m sphere bears
  const cy = S.c - C.yA
  const nrm = new T.Vector3(0.5, -Math.cos(PI / 6), 0) // from the sphere centre toward the skin
  const seat = new T.Vector3(0, cy, 0).add(nrm.clone().multiplyScalar(S.R + 0.008))
  add(ae, 'Station seat ring', new T.TorusGeometry(seat.x, 0.009, 8, 96).rotateX(PI / 2), M.steel, [0, seat.y, 0])
  pivots.spinMotors = []
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2, d = radial(a), t = radial(a + PI / 2)
    const p = d.clone().multiplyScalar(C.R + 0.03).setY(C.R * T60 + C.t / 2)
    aim(ae, `Solid spin motor (${k % 2 ? 'yaw' : 'pitch'})`, new T.CylinderGeometry(0.035, 0.035, 0.22, 16), M.motor, p, t)
    aim(ae, 'Spin motor nozzle', new T.CylinderGeometry(0.018, 0.03, 0.04, 12), M.nozzle, p.clone().add(t.clone().multiplyScalar(0.13)), t)
  }
  anchor(K, 'heat_shield_nose', ae, [0, ny - C.Rn, 0])

  // the station in the cone (its own pivot), the parachute-instrument module on top [S]
  const stHolder = new T.Group(); stHolder.name = 'Station holder'; stHolder.position.y = ly(S.c); ld.add(stHolder)
  const s = station(K, M, stHolder, pivots, anchors, opts.state)
  // upper cover: two-layer shell with its own foam, ejected by a gas bag [S]
  const uc = pivot(s.st, 'upper_cover', [0, 0.02, 0], [0, 1, 0])
  pivots.upperCover = uc
  add(uc, 'Upper cover outer shell', new T.SphereGeometry(S.R, 64, 24, 0, PI * 2, 0, PI / 2 - 0.02), M.coverShell, [0, -0.02, 0])
  markCutaway(add(uc, 'Upper cover foam layer', new T.SphereGeometry(S.R - 0.025, 48, 20, 0, PI * 2, 0, PI / 2 - 0.035), M.foam, [0, -0.02, 0]))
  add(uc, 'Upper cover joint band', new T.TorusGeometry(S.R - 0.002, 0.012, 8, 96).rotateX(PI / 2), M.steel, [0, -0.0, 0])
  // parachute-instrument module [S]: atmosphere-science cylinder below, the chute torus, a domed lid, extraction motor
  const pm = pivot(s.st, 'parachute_module', [0, 0.53, 0], [0, 1, 0])
  pivots.parachute = pm
  add(pm, 'Atmospheric instrument container', new T.CylinderGeometry(0.22, 0.22, 0.17, 48), M.silver, [0, 0.07, 0])
  add(pm, 'Parachute container (torus)', new T.TorusGeometry(0.31, 0.085, 24, 96).rotateX(PI / 2), M.chuteBox, [0, 0.2, 0])
  add(pm, 'Parachute container lid (shaped-charge cut line)', lathe([[0.395, 0.2], [0.37, 0.26], [0.25, 0.3], [0, 0.32]], 64), M.chuteBox)
  add(pm, 'Cut line (shaped-charge cord)', new T.TorusGeometry(0.385, 0.007, 6, 96).rotateX(PI / 2), M.steel, [0, 0.225, 0])
  markCutaway(add(pm, 'Main parachute pack (140 m²)', new T.TorusGeometry(0.31, 0.07, 16, 64).rotateX(PI / 2), M.chute, [0, 0.2, 0]))
  markCutaway(add(pm, 'Soft-landing solid motor', new T.CylinderGeometry(0.1, 0.1, 0.14, 24), M.motor, [0, 0.09, 0]))
  add(pm, 'Pilot-chute extraction motor', new T.CylinderGeometry(0.06, 0.06, 0.1, 24), M.motor, [0, 0.36, 0])
  for (let k = 0; k < 4; k++) { const d = radial(k * PI / 2); aim(pm, 'Extraction motor side nozzle', new T.CylinderGeometry(0.01, 0.02, 0.035, 10), M.nozzle, d.clone().multiplyScalar(0.07).setY(0.37), d) }
  markCutaway(add(pm, 'Pilot chute (13 m²)', new T.CylinderGeometry(0.1, 0.1, 0.05, 24), M.chute, [0, 0.29, 0]))
  // the metal ribbons tying the module to the station [S]
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + k * PI / 2, d = radial(a)
    const top = d.clone().multiplyScalar(0.36).setY(0.16)
    const bot = d.clone().multiplyScalar(0.5).setY(-0.53 + Math.sqrt(S.R ** 2 - 0.5 ** 2) + 0.002)
    tube(pm, 'Tie ribbon (steel)', top, bot, 0.008, M.steel, 6)
  }
  return { ld, jf, ae, s, uc, pm, stHolder }
}

// ======================================================================= builders
function makeRoot(name) {
  const root = new T.Group(); root.name = name
  root.userData = { units: 'metres', origin: 'orbiter nozzle exit on the axis', up: '+y' }
  return root
}
function controls(pv, s, stDims) {
  const setPetals = (k) => {
    k = Math.max(0, Math.min(1, k))
    pv.petals.forEach((p) => p.quaternion.setFromAxisAngle(new T.Vector3(...p.userData.axis), k * (190 * PI / 180)))
  }
  const setAntennas = (k) => pv.antennas.forEach((p, i) => p.quaternion.slerpQuaternions(new T.Quaternion(), new T.Quaternion().setFromUnitVectors(s.antStow[i], s.antUp[i]), Math.max(0, Math.min(1, k))))
  return { setPetals, setAntennas }
}
/** landed pose: the station upright on the ground, petals open, antennas up, mast out, PrOP-M 1.2 m out on -z */
function landedPose(L, pv) {
  const S = M3.st, P = M3.propm
  L.ae.visible = false; L.jf.visible = false; L.uc.visible = false; L.pm.visible = false
  // the station's centre 0.6 m over the ground (the root's y = 0)
  L.stHolder.position.set(0, S.R, 0)
  pv.metMast.quaternion.setFromAxisAngle(new T.Vector3(0, 0, 1), 1.9)
  // rover on the ground beyond the petal tips: its frame laid flat (length along -z, skis down)
  const g = -S.R // ground in station frame
  const rz = -1.2 // rover inner end
  pv.propm.position.set(0, g + 0.026, rz)
  pv.propm.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), -PI / 2) // local +y (length) -> -z, local -z (skis) -> -y
  // manipulator: upper arm 60 deg out, forearm aimed at the rover's inner end, telescope to reach the gripper there
  const sh = new T.Vector3(0, 0.02, -0.42)
  const up1 = new T.Vector3(0, Math.sin(PI / 3), -Math.cos(PI / 3))
  pv.propmArm.quaternion.setFromUnitVectors(Yv, up1)
  const elbow = sh.clone().add(up1.clone().multiplyScalar(0.3))
  const grip = new T.Vector3(0, g + 0.026 + P.H / 2 + 0.015, rz - 0.03)
  const want = grip.clone().sub(elbow)
  // forearm direction in the arm frame
  const inv = pv.propmArm.quaternion.clone().invert()
  const wl = want.clone().applyQuaternion(inv).normalize()
  const fdir0 = new T.Vector3(0, -1, 0.12).normalize()
  pv.propmForearm.quaternion.setFromUnitVectors(fdir0, wl)
  pv.propmExtend.position.copy(fdir0.clone().multiplyScalar(0.26 + Math.max(0, want.length() - 0.26 - 0.03)))
  // tether: from the rover's reel along the ground, over the petals, to the plate
  const pts = [new T.Vector3(0, g + 0.02, rz + 0.01), new T.Vector3(0.05, g + 0.03, -1.12), new T.Vector3(0.12, -0.38, -0.98), new T.Vector3(0.13, -0.2, -0.8), new T.Vector3(0.12, -0.02, -0.62), new T.Vector3(0.1, 0.012, -0.5)]
  const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.004, 6), MAT_TETHER.m)
  t.name = 'PrOP-M tether'
  return t
}
const MAT_TETHER = { m: null }

export function buildMars3Lander(opts = {}) {
  const M = opts.mat ?? MARS3_MAT()
  MAT_TETHER.m = M.tether
  const state = opts.state ?? 'attached'
  const root = makeRoot(state === 'landed' ? 'Mars 3 automatic station (landed)' : 'Mars 3 descent vehicle')
  const G = {}, pivots = {}, anchors = {}
  const K = kit(G, pivots, anchors)
  const holder = new T.Group(); holder.name = 'lander frame'; root.add(holder)
  const L = lander(K, M, holder, pivots, anchors, opts)
  const c = controls(pivots, L.s)
  if (state === 'separated') { L.jf.visible = false; L.ae.position.y -= opts.drop ?? 1.6 }
  if (state === 'landed') {
    const t = landedPose(L, pivots)
    L.s.st.add(t)
    c.setPetals(1); c.setAntennas(1)
  }
  // the standalone lander stands on y = 0 at its separation plane (landed: on the ground)
  holder.position.y = -M3.sep
  finish(root, opts.finish)
  return { root, groups: { lander: L.ld, aeroshell: L.ae, station: L.s.st, jointFrame: L.jf }, pivots, anchors, mat: M, dims: M3, ...c }
}
export const buildMars3Station = (opts = {}) => buildMars3Lander({ ...opts, state: 'landed' })

export function buildMars3Orbiter(opts = {}) {
  const M = opts.mat ?? MARS3_MAT()
  const root = makeRoot('Mars 3 orbiter')
  const G = {}, pivots = {}, anchors = {}
  const K = kit(G, pivots, anchors)
  orbiter(K, M, root, pivots)
  finish(root, opts.finish)
  return { root, groups: G, pivots, anchors, mat: M, dims: M3 }
}

export function buildMars3(opts = {}) {
  const M = opts.mat ?? MARS3_MAT()
  MAT_TETHER.m = M.tether
  const root = makeRoot('Mars 3 (M-71 No. 172)')
  root.userData.heightMetres = 4.1
  const G = {}, pivots = {}, anchors = {}
  const K = kit(G, pivots, anchors)
  orbiter(K, M, root, pivots)
  const L = lander(K, M, root, pivots, anchors, opts)
  const c = controls(pivots, L.s)
  if (opts.state === 'separated') { L.ld.position.y += opts.drift ?? 3 }
  finish(root, opts.finish)
  return { root, groups: { ...G, lander: L.ld, aeroshell: L.ae, station: L.s.st }, pivots, anchors, mat: M, dims: M3, ...c }
}
