// Vostok 3KA (Vostok 1, Gagarin, 12 Apr 1961), outside and in, shared by Antrosphere and the teardown page
// (browser-safe: three.js only). Metres; +y up the axis, y = 0 at the TDU-1 nozzle exit, 4.40 m to the top of the sphere.
// Numbers: teardown/vostok-shared/FACTS.md section 3 (on top of lib3d/craft/REFERENCES.md section 5 and lib3d/craft/vostok.py,
// whose errors FACTS 0b lists: the Vzor is the window in the technological hatch at the cosmonaut's feet, not a fourth
// port on the lower hemisphere).
//  - descent module (SA): sphere 2.30 m (heat shield 30-180 mm of asbestos-phenolic over a 2.20 m aluminium hull),
//    three 1.0 m hatches in the upper half: entry/ejection over the head (+x, polar 62 deg), technological with the Vzor at
//    the feet (-x), parachute near the top (+z, polar 12 deg); a window in the shell; the ejection seat on its rails with
//    the cosmonaut in the orange SK-1, the panel and the Globus; the NAZ kit under the seat.
//  - instrument module (PA): two cones base to base, 2.25 m long, 2.43 m across: louvred radiator on the aft cone, the
//    TDU-1 in its niche at the tip, the band with 16 cold-gas jets, 14 gas bottles round the forward cone [E count], the
//    four steel straps over the sphere (pyro-locks; the command-radio whips ride on two of them), the cable mast.
// buildVostok() returns named groups and the moving parts; nothing here moves by itself.
import * as T from 'three'
import { finish, blanketTex, paintPanelTex, metresTex, markPivot, markCutaway } from './finish.mjs'

export const VK = {
  H: 4.40, rSA: 1.15, rHull: 1.10, C: 3.25, // sphere centre (4.40 - 1.15)
  rMax: 1.215, paTop: 2.25,
  hatch: { r: 0.5, polar: 62 }, // 1.0 m clear [S]
  nBottle: 14, // [E] replica photo count
  tdu: { rExit: 0.16, yThroat: 0.2, yHead: 0.36 }, // [E] shape; 15.83 kN, 275 kg RFNA/amine [S]
}
const D2R = Math.PI / 180
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)
/** unit vector at polar angle pol (deg from +y) and azimuth az (deg from +x toward +z) */
export const dirOf = (pol, az) => new T.Vector3(Math.sin(pol * D2R) * Math.cos(az * D2R), Math.cos(pol * D2R), Math.sin(pol * D2R) * Math.sin(az * D2R))
export const N_ENTRY = dirOf(62, 0)
export const N_TECH = dirOf(62, 180)
export const N_CHUTE = dirOf(12, 90)

function canvasTex(w, h, draw, srgb = true) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
const seeded = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
/** give every unnamed group a name from what it holds (children first) */
function nameGroups(root) {
  const all = []
  root.traverse(o => { if (!o.isMesh && !o.name) all.push(o) })
  for (const o of all.reverse()) { const m = o.children.find(c => c.name); o.name = m ? `${m.name.replace(/ \(group\)$/, '')} (group)` : 'part' }
}
/**
 * The PA's radiator louvres at a physical scale: blades 35 mm apart running round the cone (along u), each a tilted
 * slat with a bright upper lip and a dark gap; one tile = 0.45 m round x 0.14 m up (4 blades). Returns {map, normal}
 * (metres textures on uv1; the normal map is drawn here, so the material sets userData.kind = null).
 */
function louvreTex() {
  if (typeof document === 'undefined') return { map: null, normal: null }
  const N = 1024, nb = 4, tile = [0.45, 0.14]
  const r = seeded(77)
  const c = document.createElement('canvas'); c.width = c.height = N
  const nc = document.createElement('canvas'); nc.width = nc.height = N
  const g = c.getContext('2d'), ng = nc.getContext('2d')
  const img = g.createImageData(N, N), d = img.data, nimg = ng.createImageData(N, N), nd = nimg.data
  // blade profile across one pitch (f 0..1 down the canvas = down the cone): the tilted blade face, then the gap
  const h = (f) => (f < 0.78 ? 1 - f / 0.78 : 0)
  const tone = (f) => (f < 0.06 ? 1.18 : f < 0.78 ? 1.02 - 0.28 * (f / 0.78) : 0.22)
  const blade = Array.from({ length: nb }, () => 0.94 + 0.1 * r())
  for (let y = 0; y < N; y++) {
    const p = y / N * nb, i = Math.floor(p), f = p - i
    const dh = h(Math.min(0.999, f + nb / N)) - h(f) // height change per pixel down the canvas
    const ny = Math.max(-0.95, Math.min(0.95, dh * 18)) // canvas down = -v: a face falling downward leans toward +v
    const nz = Math.sqrt(Math.max(0, 1 - ny * ny))
    for (let x = 0; x < N; x++) {
      const u = x / N
      const joint = x < 3 || x > N - 3 ? 0.55 : 1 // a blade-end joint at the tile edge
      const k = tone(f) * blade[i] * joint * (0.97 + 0.03 * Math.sin(u * 6.283 * 9 + i))
      const o = (y * N + x) * 4
      d[o] = Math.min(255, 196 * k); d[o + 1] = Math.min(255, 199 * k); d[o + 2] = Math.min(255, 197 * k); d[o + 3] = 255
      nd[o] = 128; nd[o + 1] = Math.round(128 + 127 * ny); nd[o + 2] = Math.round(255 * nz); nd[o + 3] = 255
    }
  }
  g.putImageData(img, 0, 0); ng.putImageData(nimg, 0, 0)
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace
  const normal = new T.CanvasTexture(nc)
  return { map: metresTex(map, tile), normal: metresTex(normal, tile) }
}

export const VOSTOK_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  // the sphere: silvery-grey skin in panels (period display models and replicas; no colour photo of No. 3 [?])
  // the ablator's outer coat: matte silvery-grey paint over moulded segments (faint joints, no rivets), metres-scale
  const sphereMap = paintPanelTex({ base: '#b9bbb8', panelW: 0.9, panelH: 0.9, seam: 0.22, rivets: false, grime: 0.3, streaks: 0, tone: 0.03, stagger: true, seed: 31, tileM: 1.8, size: 1024 })
  const louvre = louvreTex()
  // the PA forward cone: khaki enamel on riveted sheet
  const khakiMap = paintPanelTex({ base: '#6d6a52', panelW: 0.42, panelH: 0.5, seam: 0.5, rivetPitch: 0.03, grime: 0.3, streaks: 0.3, tone: 0.04, seed: 37, tileM: 1.7, size: 1024 })
  const helmetMap = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#c8241c'; g.font = 'bold 58px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('СССР', w * 0.25, h * 0.55)
  })
  return {
    // matte (ablator paint) with a gentle paint relief: kind 'paint' (the name alone reads as foil); halved after finish()
    sphere: std('Vostok SA skin (silvery grey)', sphereMap ? 0xffffff : 0xb9bbb8, 0.74, 0.22, { map: sphereMap, userData: { kind: 'paint' } }),
    shield: std('Vostok SA heat shield (asbestos-phenolic, cut)', 0x5a4230, 0.85, 0.0, { side: T.BackSide }),
    hull: std('Vostok SA pressure hull (AMg)', 0xa5aaad, 0.45, 0.6),
    cabin: ((t) => std('Vostok SA cabin lining', t ? 0xffffff : 0xc9cdbf, 0.8, 0.0, { side: T.BackSide, map: t }))(typeof document !== 'undefined' ? blanketTex({ base: '#c9cdbf', seed: 43, tileM: 0.25, seam: 0.8, tape: false }) : null),
    louvre: std('Vostok PA radiator louvres', louvre.map ? 0xffffff : 0xc9cbc8, 0.34, 0.8, { map: louvre.map, normalMap: louvre.normal, userData: { kind: null } }),
    khaki: std('Vostok PA forward cone (khaki enamel)', khakiMap ? 0xffffff : 0x6d6a52, 0.6, 0.2, { map: khakiMap }),
    paIn: std('Vostok PA inside', 0x8d9184, 0.7, 0.3, { side: T.BackSide }),
    bottle: std('Vostok gas bottle (green)', 0x3a4a30, 0.4, 0.35),
    steel: std('Vostok steel strap / fitting', 0x8d9092, 0.32, 0.88),
    dark: std('Vostok dark fitting', 0x1d1e1f, 0.5, 0.4),
    glass: std('Vostok window glass', 0x0b1016, 0.06, 0.2),
    nozzle: std('Vostok TDU-1 nozzle', 0x2b2926, 0.45, 0.8),
    nozzleIn: std('Vostok TDU-1 nozzle, inside', 0x3a2c22, 0.6, 0.6, { side: T.DoubleSide }),
    tank: std('Vostok TDU tank', 0x9aa0a3, 0.4, 0.7),
    box: std('Vostok equipment (grey-green)', 0x5e6b5c, 0.6, 0.25),
    panel: std('Vostok instrument panel', 0x3c4744, 0.55, 0.2),
    globe: std('Vostok Globus indicator', 0x6d8fb2, 0.35, 0.1),
    seat: std('Vostok ejection seat', 0x55605a, 0.55, 0.45),
    suit: std('SK-1 suit cover (orange)', 0xe0661f, 0.78, 0.0),
    helmet: std('SK-1 helmet (white, СССР)', 0xffffff, 0.35, 0.05, { map: helmetMap }),
    visor: std('SK-1 visor', 0x10161d, 0.08, 0.5),
    boot: std('SK-1 boots', 0x2b2622, 0.7, 0.0),
    naz: std('NAZ survival kit', 0x6b5a3a, 0.8, 0.0),
  }
}

/** opts.mat (from VOSTOK_MAT()); returns {root, sa, pa, hatchEntry, hatchChute, seat, straps, mast, anchors, mats} */
export function buildVostok(opts = {}) {
  const M = opts.mat ?? VOSTOK_MAT()
  const root = new T.Group(); root.name = 'Vostok 3KA No. 3'
  root.userData = { units: 'metres', origin: 'TDU-1 nozzle exit on the axis', up: '+y', heightMetres: VK.H, illustration: 'FACTS 3 numbers; shapes of the PA cones, bottle count, louvres, strap path, antennas and the cabin layout are [E]' }
  const pa = new T.Group(); pa.name = 'Instrument module (PA)'; root.add(pa)
  const sa = new T.Group(); sa.name = 'Descent module (SA)'; sa.position.set(0, VK.C, 0); root.add(sa)
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = a.isVector3 ? a : new T.Vector3(...a), B = b.isVector3 ? b : new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
  const anchors = {}
  const anchor = (k, g, v) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.copy(v); g.add(o); anchors[k] = o }
  /** orient a mesh's +y along n */
  const along = (m, n) => { m.quaternion.setFromUnitVectors(Y, n); return m }

  // ======================================================================= instrument module (PA)
  const prof = [[0.22, 0.28], [0.30, 0.30]]
  for (const u of range(0, 1, 12)) prof.push([0.30 + (VK.rMax - 0.30) * u, 0.30 + 1.05 * u])
  const fwd = [[VK.rMax, 1.35], [VK.rMax, 1.42], [VK.rMax + 0.01, 1.45], [VK.rMax + 0.01, 1.62], [VK.rMax, 1.65], [1.17, 1.75], [1.05, 1.95], [0.92, 2.12], [0.80, 2.23], [0.6, 2.25]]
  add(pa, 'PA aft cone: radiator under electric louvres', lathe(prof, 128), M.louvre)
  add(pa, 'PA forward cone (khaki)', lathe(fwd, 128), M.khaki)
  markCutaway(add(pa, 'PA inside wall', lathe([...prof, ...fwd.slice(1)].map(([r, y]) => [r - 0.015, y]), 96), M.paIn))
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    tube(pa, 'Louvre frame rib', [0.31 * c, 0.31, 0.31 * s], [(VK.rMax + 0.005) * c, 1.355, (VK.rMax + 0.005) * s], 0.012, M.steel, 6)
  }
  add(pa, 'Equipment band', lathe([[VK.rMax + 0.012, 1.48], [VK.rMax + 0.022, 1.49], [VK.rMax + 0.022, 1.58], [VK.rMax + 0.012, 1.59]], 128), M.steel)
  // 16 cold-gas jets in 8 pairs on the band (two sets of 8: auto + manual) [S count, E layout]
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    for (const dy of [-0.035, 0.035]) tube(pa, 'Cold-gas attitude jet (N2)', [(VK.rMax + 0.02) * c, 1.535 + dy, (VK.rMax + 0.02) * s], [(VK.rMax + 0.08) * c, 1.535 + dy, (VK.rMax + 0.08) * s], 0.022, M.dark, 10)
  }
  // the gas bottles round the forward cone: 12 N2 (5 + 5 + 2) and the O2/air spheres [S], 14 drawn [E]
  for (let k = 0; k < VK.nBottle; k++) {
    const a = k / VK.nBottle * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    add(pa, 'Gas bottle (N2 for the jets / O2 for the cabin)', new T.SphereGeometry(0.2, 24, 14), M.bottle, [0.98 * c, 2.06, 0.98 * s])
    add(pa, 'Bottle band', new T.TorusGeometry(0.205, 0.012, 6, 32).rotateX(Math.PI / 2), M.steel, [0.98 * c, 2.06, 0.98 * s])
  }
  add(pa, 'Seat ring under the sphere', lathe([[0.62, 2.2], [0.72, 2.25], [0.72, 2.31], [0.56, 2.37]], 96), M.steel)
  // TDU-1 in its niche at the tip
  {
    const t = VK.tdu
    const pts = [[t.rExit, 0], [t.rExit * 0.7, t.yThroat * 0.45], [0.05, t.yThroat], [0.07, t.yThroat + 0.04], [0.1, t.yHead - 0.04], [0.06, t.yHead]]
    add(pa, 'TDU-1 nozzle', lathe(pts.map(([r, y]) => [r + 0.01, y]), 48), M.nozzle)
    add(pa, 'TDU-1 nozzle, inside', lathe(pts, 48), M.nozzleIn).userData.chamberInner = true
    add(pa, 'TDU-1 chamber and valves', new T.CylinderGeometry(0.11, 0.12, 0.26, 24), M.tank, [0, t.yHead + 0.12, 0])
    // propellant: nitric acid and amine, 275 kg in all [S]; two tanks [E]
    add(pa, 'TDU-1 nitric acid tank', new T.SphereGeometry(0.3, 28, 18), M.tank, [0.32, 0.98, 0])
    add(pa, 'TDU-1 amine tank', new T.SphereGeometry(0.24, 28, 18), M.tank, [-0.36, 0.92, 0.12])
    for (const [x, z] of [[0.32, 0], [-0.36, 0.12]]) tube(pa, 'TDU-1 feed line', [x * 0.5, 0.65, z * 0.5], [x, 0.8, z], 0.025, M.steel, 8)
    // the louvre drives and the equipment on a ring frame [E layout]
    add(pa, 'Equipment frame', new T.CylinderGeometry(VK.rMax - 0.017, VK.rMax - 0.017, 0.03, 48), M.box, [0, 1.38, 0])
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.4
      add(pa, k % 2 ? 'Silver-zinc battery' : 'Radio / telemetry unit', new T.BoxGeometry(0.34, 0.32, 0.26), M.box, [Math.cos(a) * 0.68, 1.395 + 0.16, Math.sin(a) * 0.68]).rotation.y = -a
    }
    add(pa, 'Sun sensor / IR vertical', new T.CylinderGeometry(0.05, 0.05, 0.08, 16), M.glass, [0.95, 1.86, -0.45])
  }
  anchor('tdu', pa, new T.Vector3(0.05, 0.1, 0.15))
  anchor('tduTank', pa, new T.Vector3(0.32, 1.0, 0.25))
  anchor('louvre', pa, new T.Vector3(0.75, 0.85, 0.42))
  anchor('bottles', pa, new T.Vector3(0.98 * Math.cos(1.3), 2.06, 0.98 * Math.sin(1.3)))
  anchor('jets', pa, new T.Vector3((VK.rMax + 0.06) * Math.cos(1.18), 1.535, (VK.rMax + 0.06) * Math.sin(1.18)))

  // ---- the four straps: steel bands from the PA's seat ring up over the sphere's shoulder; each a group hinged at its
  // foot, so the release can swing it away [S 4 bands, pyro-locks; E path]
  const straps = []
  {
    const rr = VK.rSA + 0.012
    for (let k = 0; k < 4; k++) {
      const az = 45 + 90 * k
      const foot = dirOf(150, az).multiplyScalar(rr).add(new T.Vector3(0, VK.C, 0))
      const hinge = new T.Group(); hinge.name = 'Strap (pyro-locked)'; hinge.position.copy(foot); pa.add(hinge)
      markPivot(hinge, `strap_${k + 1}_hinge`, null, [-Math.sin(az * D2R), 0, Math.cos(az * D2R)])
      const tan = new T.Vector3(-Math.sin(az * D2R), 0, Math.cos(az * D2R))
      const pos = []; const idx = []
      const w = 0.05, t = 0.012
      const N = 32
      for (let i = 0; i <= N; i++) {
        const pol = 150 - 115 * i / N
        const n = dirOf(pol, az)
        const c = n.clone().multiplyScalar(rr).add(new T.Vector3(0, VK.C, 0)).sub(foot)
        for (const [s, d] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const p = c.clone().addScaledVector(tan, s * w).addScaledVector(n, d * t); pos.push(p.x, p.y, p.z) }
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) {
        const a = i * 4 + j, b = i * 4 + (j + 1) % 4, c = a + 4, d = b + 4
        idx.push(a, b, d, a, d, c)
      }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals()
      add(hinge, 'Steel strap', geo, M.steel)
      add(hinge, 'Strap pyro-lock', new T.BoxGeometry(0.1, 0.08, 0.14), M.dark, [0, 0.02, 0])
      // command-radio whips ride on two of the straps (they leave with the PA) [S]; folded short under the fairing [E]
      if (k === 0 || k === 2) {
        const base = dirOf(40, az).multiplyScalar(rr + 0.02).add(new T.Vector3(0, VK.C, 0)).sub(foot)
        const tip = base.clone().add(dirOf(6, az).multiplyScalar(0.9))
        tube(hinge, 'Command-radio whip antenna', base, tip, 0.008, M.steel, 6)
      }
      straps.push({ hinge, az, tan })
    }
  }
  anchor('strap', straps[1].hinge, dirOf(95, 135).multiplyScalar(VK.rSA + 0.03).add(new T.Vector3(0, VK.C, 0)).sub(straps[1].hinge.position))
  // ---- the cable mast: the SA-PA umbilical up the side of the sphere (it failed to jettison on Vostok 1) [S]
  const mast = new T.Group(); mast.name = 'Cable mast (kabel-machta)'; pa.add(mast)
  const mastPts = []
  {
    const az = 270
    for (const pol of range(165, 95, 8)) mastPts.push(dirOf(pol, az).multiplyScalar(VK.rSA + 0.06).add(new T.Vector3(0, VK.C, 0)))
    for (let i = 0; i < mastPts.length - 1; i++) tube(mast, 'Cable mast', mastPts[i], mastPts[i + 1], 0.045, M.khaki, 12)
    tube(mast, 'Cable mast foot', mastPts[0], mastPts[0].clone().add(new T.Vector3(0, -0.35, -0.08)), 0.05, M.khaki, 12)
    const top = mastPts[mastPts.length - 1]
    tube(mast, 'Mast-top antenna', top, top.clone().add(new T.Vector3(0, 0.55, 0.1)), 0.007, M.steel, 6)
  }
  markPivot(mast, 'cable_mast_foot', mastPts[0].toArray())
  anchor('mast', mast, mastPts[4])
  anchor('mastTop', mast, mastPts[mastPts.length - 1])

  // ======================================================================= descent module (SA), centred on its own origin
  {
    const sph = add(sa, 'SA outer skin over the heat shield (2.30 m)', new T.SphereGeometry(VK.rSA, 128, 64), M.sphere)
    sph.rotation.y = 0.3
    markCutaway(add(sa, 'Heat shield, cut face', new T.SphereGeometry(VK.rSA - 0.004, 96, 48), M.shield))
    add(sa, 'Pressure hull (2.20 m)', new T.SphereGeometry(VK.rHull, 96, 48), M.hull).userData.hull = true
    add(sa, 'Cabin lining', new T.SphereGeometry(VK.rHull - 0.01, 96, 48), M.cabin)
  }
  /** a hatch rim on the sphere around n, rim radius r */
  const rim = (g, name, n, r) => {
    const h = Math.sqrt(VK.rSA ** 2 - r * r)
    const m = add(g, name, new T.TorusGeometry(r, 0.022, 8, 64).rotateX(Math.PI / 2), M.dark)
    along(m, n); m.position.copy(n).multiplyScalar(h + 0.008)
    return m
  }
  /** a hatch lid: a spherical cap patch over n, angular radius from r */
  const lid = (name, n, r, port) => {
    const g = new T.Group(); g.name = name; sa.add(g)
    const ang = Math.asin(r / VK.rSA)
    const cap = add(g, name, new T.SphereGeometry(VK.rSA + 0.01, 48, 10, 0, Math.PI * 2, 0, ang), M.sphere)
    along(cap, n)
    markCutaway(add(g, name + ', inside', new T.SphereGeometry(VK.rSA - 0.05, 48, 10, 0, Math.PI * 2, 0, ang), M.shield)).quaternion.copy(cap.quaternion)
    if (port) {
      const p = add(g, name + ' window', new T.CylinderGeometry(port, port + 0.02, 0.03, 32), M.glass)
      along(p, n); p.position.copy(n).multiplyScalar(VK.rSA + 0.012)
      const pr = add(g, name + ' window frame', new T.TorusGeometry(port + 0.02, 0.012, 6, 32).rotateX(Math.PI / 2), M.steel)
      along(pr, n); pr.position.copy(n).multiplyScalar(VK.rSA + 0.02)
    }
    // blown off (entry, parachute) or unbolted (technological): the node's origin at the hatch's centre on the sphere
    markPivot(g, 'hatch_' + name.replace(/ \(.*$/, '').replace(/ with the Vzor$/, '').replace(/ hatch$/, ''), n.clone().multiplyScalar(VK.rSA).toArray(), n.toArray())
    return g
  }
  rim(sa, 'Entry / ejection hatch rim (1.0 m)', N_ENTRY, VK.hatch.r)
  const hatchEntry = lid('Entry / ejection hatch (blown off at 7 km)', N_ENTRY, VK.hatch.r, 0.1)
  rim(sa, 'Technological hatch rim', N_TECH, VK.hatch.r)
  lid('Technological hatch with the Vzor', N_TECH, VK.hatch.r, 0.13)
  // the Vzor: a mirror ring with 8 ports round the central window, at the cosmonaut's feet [S]
  {
    const vz = new T.Group(); vz.name = 'Vzor optical orientator'; sa.add(vz)
    const ring = add(vz, 'Vzor mirror ring', new T.TorusGeometry(0.21, 0.035, 10, 48).rotateX(Math.PI / 2), M.steel)
    along(ring, N_TECH); ring.position.copy(N_TECH).multiplyScalar(VK.rSA + 0.03)
    const q = new T.Quaternion().setFromUnitVectors(Y, N_TECH)
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2
      const p = new T.Vector3(Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21).applyQuaternion(q).add(N_TECH.clone().multiplyScalar(VK.rSA + 0.05))
      const w = add(vz, 'Vzor port', new T.CylinderGeometry(0.03, 0.03, 0.02, 12), M.glass)
      along(w, N_TECH); w.position.copy(p)
    }
  }
  rim(sa, 'Parachute hatch rim', N_CHUTE, 0.42)
  const hatchChute = lid('Parachute hatch (blown off for the canopy)', N_CHUTE, 0.42, 0)
  // the window in the shell [S], on the side [E]
  {
    const n = dirOf(84, 100)
    const w = add(sa, 'Side window', new T.CylinderGeometry(0.11, 0.13, 0.04, 32), M.glass)
    along(w, n); w.position.copy(n).multiplyScalar(VK.rSA + 0.005)
    const r = add(sa, 'Side window frame', new T.TorusGeometry(0.13, 0.016, 6, 32).rotateX(Math.PI / 2), M.steel)
    along(r, n); r.position.copy(n).multiplyScalar(VK.rSA + 0.012)
  }
  // ---- inside: the seat on its rails (it leaves through the entry hatch), the cosmonaut, the panel, the Globus
  // seat frame: +y = the body axis toward the entry hatch, +z = the way the chest faces (up and toward -x)
  const seatFrame = new T.Group(); seatFrame.name = 'Seat frame'; sa.add(seatFrame)
  {
    const yb = N_ENTRY.clone()
    const zb = new T.Vector3(-N_ENTRY.y, N_ENTRY.x, 0) // perpendicular in the x-y plane, up and to -x
    const xb = new T.Vector3().crossVectors(yb, zb)
    seatFrame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(xb, yb, zb))
    seatFrame.position.copy(zb).multiplyScalar(-0.22)
  }
  // rails from deep in the cabin out to the hatch
  for (const x of [-0.24, 0.24]) tube(seatFrame, 'Ejection seat guide rail', [x, -0.75, -0.12], [x, 1.02, -0.12], 0.018, M.steel, 8)
  const seat = new T.Group(); seat.name = 'Ejection seat with the cosmonaut'; seatFrame.add(seat)
  markPivot(seat, 'ejection_seat', null, [0, 1, 0]) // slides out along the rails (seat frame +y)
  {
    const box = (name, s, at, mat) => add(seat, name, new T.BoxGeometry(...s), mat, at)
    box('Seat back', [0.5, 0.95, 0.06], [0, 0.12, -0.08], M.seat)
    box('Seat pan', [0.5, 0.06, 0.42], [0, -0.36, 0.13], M.seat)
    box('Headrest', [0.34, 0.24, 0.06], [0, 0.66, -0.06], M.seat)
    box('NAZ survival kit (boat, radio, food)', [0.44, 0.16, 0.36], [0, -0.48, 0.1], M.naz)
    box('Seat rocket motors (2, solid)', [0.42, 0.28, 0.1], [0, 0.05, -0.17], M.dark)
    // the cosmonaut in the SK-1: torso along the back, thighs forward, shins down (knees up), arms at the sides
    const cap = (name, r, len, a, b, mat) => {
      const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
      const m = add(seat, name, new T.CapsuleGeometry(r, Math.max(0.01, d.length() - 2 * r), 6, 14), mat)
      m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
    }
    cap('SK-1 torso', 0.17, 0.62, [0, -0.25, 0.08], [0, 0.32, 0.08], M.suit)
    cap('SK-1 pelvis', 0.15, 0.3, [-0.1, -0.3, 0.1], [0.1, -0.3, 0.1], M.suit)
    for (const s of [-1, 1]) {
      cap('SK-1 thigh', 0.085, 0.45, [0.1 * s, -0.3, 0.14], [0.11 * s, -0.22, 0.56], M.suit)
      cap('SK-1 shin', 0.07, 0.45, [0.11 * s, -0.22, 0.58], [0.11 * s, -0.62, 0.62], M.suit)
      add(seat, 'Boot', new T.BoxGeometry(0.11, 0.1, 0.24), M.boot, [0.11 * s, -0.68, 0.68])
      cap('SK-1 upper arm', 0.06, 0.3, [0.23 * s, 0.26, 0.1], [0.25 * s, 0.0, 0.2], M.suit)
      cap('SK-1 forearm', 0.05, 0.28, [0.25 * s, 0.0, 0.2], [0.18 * s, -0.12, 0.42], M.suit)
    }
    const helm = add(seat, 'SK-1 helmet (СССР painted on the morning of the launch)', new T.SphereGeometry(0.16, 32, 20), M.helmet, [0, 0.58, 0.08])
    helm.rotation.set(0, Math.PI * 0.5, 0)
    const visor = add(seat, 'SK-1 visor', new T.SphereGeometry(0.163, 32, 16, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.3, Math.PI * 0.35), M.visor, [0, 0.58, 0.08])
    visor.rotation.set(0, Math.PI * 0.5, 0)
  }
  anchor('gagarin', seat, new T.Vector3(0, 0.25, 0.25))
  anchor('seat', seat, new T.Vector3(0.25, -0.4, 0.2))
  // the panel in front of the face, with the Globus; equipment round the walls [E layout]
  {
    const n = dirOf(30, 170)
    const p = add(sa, 'Instrument panel', new T.BoxGeometry(0.62, 0.05, 0.34), M.panel)
    along(p, n.clone().negate()); p.position.copy(n).multiplyScalar(VK.rHull - 0.2)
    const gl = add(sa, 'Globus navigation globe', new T.SphereGeometry(0.06, 20, 12), M.globe)
    gl.position.copy(n).multiplyScalar(VK.rHull - 0.27)
    anchor('panel', sa, n.clone().multiplyScalar(VK.rHull - 0.25))
    for (const [pol, az, s] of [[110, 60, [0.3, 0.3, 0.25]], [115, 300, [0.34, 0.26, 0.3]], [125, 160, [0.4, 0.22, 0.3]], [70, 250, [0.28, 0.3, 0.22]]]) {
      const d = dirOf(pol, az)
      const b = add(sa, 'Cabin equipment (radio, life support, food)', new T.BoxGeometry(...s), M.box)
      // pushed out until its outer corners meet the lining
      const rc = Math.sqrt((VK.rHull - 0.012) ** 2 - (s[0] / 2) ** 2 - (s[2] / 2) ** 2) - s[1] / 2
      along(b, d.clone().negate()); b.position.copy(d).multiplyScalar(rc)
    }
  }
  anchor('sa', sa, dirOf(70, 30).multiplyScalar(VK.rSA + 0.02))
  anchor('vzor', sa, N_TECH.clone().multiplyScalar(VK.rSA + 0.06))
  anchor('hatch', sa, N_ENTRY.clone().multiplyScalar(VK.rSA + 0.02))
  anchor('shield', sa, dirOf(150, 30).multiplyScalar(VK.rSA))

  // the SA leaves the PA off its seat ring (the straps released); the origin stays at the sphere centre (it holds the
  // hatch pivots, and the exporter re-origins a parent before its children, so nested re-origined pivots would drift)
  markPivot(sa, 'sa_pa_separation', null, [0, 1, 0])
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  nameGroups(root)
  finish(root, opts.finish)
  // the ablator coat is matte and nearly smooth: halve the paint relief finish() gave it (once per material)
  if (M.sphere.normalMap && !M.sphere.userData.reliefSet) { M.sphere.normalScale.multiplyScalar(0.5); M.sphere.userData.reliefSet = true }
  return { root, sa, pa, hatchEntry, hatchChute, seat, seatFrame, straps, mast, mastPts, anchors, mats: M }
}
