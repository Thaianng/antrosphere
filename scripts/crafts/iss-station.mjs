// The International Space Station on 2 December 2025, "full house" (all 8 ports occupied, Expedition 73), outside AND
// inside, in true metres, browser-safe (three.js; canvas maps only with a DOM). Numbers: teardown/iss-shared/FACTS.md
// ([S] sourced, [D] derived, [E] estimate, [M] model choice).
//
// Frame: +x = forward (velocity, ISS +X: toward Harmony / PMA-2), +y = zenith (ISS −Z), +z = starboard (ISS +Y). The
// origin is on Unity's axis at its mid-length. The station flies +XVV +ZLV [S PIMS-TEA], so −y points at the Earth.
//
// What is here (FACTS §3–§5):
//  - every pressurised module of §3.1 at its §3.2 size, joined by CBM rings (0.3 m [M]) or Russian docking units, each
//    with its interior: the rack ring of the 2025-03-05 chart (Destiny, Harmony, Unity, Tranquility, Columbus, Kibo,
//    ELM-PS, Leonardo, Quest) [S SAMS25], crew quarters, T2, WHC, ARED, the Cupola with its 7 windows and robotic
//    workstation, the Russian segment's floors, cabins, table, BD-2 treadmill, toilet, central post (iss-interior.mjs);
//  - the integrated truss P6..S6 with the SARJs, 8 wings (35.05 x 11.58 m [S]) on 4 IEAs, the 6 iROSAs of the date
//    (18.3 x 6.0 m, canted 10° [S]), 4 PV radiators, the 2 HRS radiator wings (3 ORUs of 23.3 x 3.4 m each [S]);
//  - Canadarm2 (17.6 m [S]) on the Mobile Base System, Dextre on Node 3, JEMRMS, ERA folded on Nauka, 2 Strela;
//  - the 8 visiting vehicles of §1.3 (iss-visitors.mjs; Dragons from dragon.mjs).
// Simplifications [M]: the PMAs' 0.71 m end offset is drawn straight (its direction is not in the sources); truss
// segment boundaries and wing positions per FACTS §4.1 [E]; the HRS and PV radiator angles are a fixed pose;
// Canadarm2's pose on the date is not known (a parked "Γ" pose); interior colours from photos [E].
//
// buildISSStation(opts) -> {root, groups, anchors, inside (interior label list), setArrays(alpha, betas), setRadiators(k),
//   mats, LAY, PATH}
import * as T from 'three'
import { paintPanelTex, blanketTex, finish } from './finish.mjs'
import { V, TAU, D2R, lathe, mesh, rod, boxAt, face, bucket, bake, rng } from './iss-kit.mjs'
import { AISLE, interiorMats, usInterior, ruInterior, zvezdaKit, zvezdaPost, ruStowage, buildCupola, emu, insideOut, WALL } from './iss-interior.mjs'
import { soyuzMS, htvx, cygnusXL } from './iss-visitors.mjs'
import { buildDragon } from './dragon.mjs'

const DOM = typeof document !== 'undefined'
const G = AISLE.G

// ------------------------------------------------------------ layout (FACTS §3.1/§3.2; positions [D] from the sizes)
export const LAY = (() => {
  const L = {}
  L.unity = { x0: -2.75, L: 5.5, r: 2.2, xr: 0.6 } // radial ports at local 3.35 [M]
  L.destiny = { x0: 2.75 + G, L: 8.5, r: 2.15 }
  L.harmony = { x0: L.destiny.x0 + 8.5 + G, L: 6.706, r: 2.24 }
  L.harmony.xr = L.harmony.x0 + 4.3
  L.pma2 = { x0: L.harmony.x0 + 6.706 + G, L: 1.86 }
  L.ida2 = { x0: L.pma2.x0 + 1.86, L: 1.07 }
  L.dragonFwd = L.ida2.x0 + 1.07
  L.pma3 = { y0: L.harmony.r + G, L: 1.86 }
  L.ida3 = { y0: L.pma3.y0 + 1.86, L: 1.07 }
  L.dragonUp = L.ida3.y0 + 1.07
  L.htvx = { y0: -(L.harmony.r + G) }
  L.columbus = { z0: L.harmony.r + G, L: 6.9, r: 2.24 }
  L.kibo = { z0: -(L.harmony.r + G), L: 11.2, r: 2.2 }
  L.kibo.bay = (k) => 1.4 + (k - 1) * AISLE.pitch // local x0 of bay k
  L.elm = { z: L.kibo.z0 - (L.kibo.bay(6) + AISLE.pitch / 2), y0: L.kibo.r + G, L: 4.2, r: 2.2 }
  L.ef = { z0: L.kibo.z0 - 11.2 - G, Lz: 5.6, wx: 5.0 }
  L.pma1 = { x0: L.unity.x0 - G, L: 1.86 }
  L.zarya = { x0: L.pma1.x0 - 1.86, L: 12.99 }
  L.zarya.xn = L.zarya.x0 - 1.81 // the forward sphere's nadir port
  L.rassvet = { y0: -1.75, L: 6.0, r: 1.175 }
  L.soyuz28 = L.rassvet.y0 - 6.0
  L.zvezda = { x0: L.zarya.x0 - 12.99, L: 13.1 }
  L.zvezda.xb = L.zvezda.x0 - 1.25 // the PkhO ball's centre
  L.poisk = { y0: 1.37, L: 4.05, r: 1.275 }
  L.progress31 = L.poisk.y0 + 4.05
  L.nauka = { y0: -1.37, L: 13.12, r: 2.125 }
  L.prichal = { yc: L.nauka.y0 - 13.12 - 0.08 - 1.65, r: 1.65 }
  L.soyuz27 = L.prichal.yc - 1.65 - 0.08
  L.progress32 = L.zvezda.x0 - 13.1 - 0.05
  L.quest = { z0: L.unity.r + G, L: 5.5 }
  L.node3 = { z0: -(L.unity.r + G), L: 6.706, r: 2.24 }
  L.node3.zr = L.node3.z0 - 4.3
  L.cupola = { y0: -(L.node3.r + G) }
  L.leonardo = { x0: L.unity.xr + L.node3.r + G, L: 6.67, r: 2.25 }
  L.beam = { x0: L.unity.xr - L.node3.r - G, L: 4.0, r: 1.6 }
  L.bishop = { z0: L.node3.z0 - 6.706 - G, L: 1.8, r: 1.0 }
  L.cygnus = { y0: -(L.unity.r + G) }
  L.truss = { x: 7.3, y: 6.2, w: 4.6 } // centre above Destiny [E]
  L.sarj = 26
  L.ieas = [32.5, 48.4] // wing-pair centres [D/E]
  return L
})()

// ------------------------------------------------------------ exterior materials
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
function extTextures() {
  if (!DOM) return {}
  const r = rng(17)
  return {
    // legacy wing blanket: copper-gold cells (8 x 8 cm [E]) in a dark grid, the panel hinges every 1 m [E photos]
    solar: canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#3a2814'
      g.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 16)
        for (let x = 0; x < w; x += 16) {
          const k = 0.82 + 0.3 * r()
          g.fillStyle = `rgb(${(196 * k) | 0},${(128 * k) | 0},${(58 * k) | 0})`
          g.fillRect(x + 1.5, y + 1.5, 13, 13)
        }
      g.fillStyle = 'rgba(30,20,10,.9)'
      for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 5)
    }),
    // iROSA: dark blue-black cells on a lighter frame [E]
    irosa: canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#8f949a'
      g.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 20)
        for (let x = 0; x < w; x += 20) {
          const k = 0.85 + 0.25 * r()
          g.fillStyle = `rgb(${(26 * k) | 0},${(38 * k) | 0},${(72 * k) | 0})`
          g.fillRect(x + 2, y + 2, 16, 16)
        }
    }),
    // radiator panels: white Z-93 with the panel seams and the flow tubes [E]
    radiator: canvasTex(128, 512, (g, w, h) => {
      g.fillStyle = '#f2f2ef'
      g.fillRect(0, 0, w, h)
      g.fillStyle = 'rgba(0,0,0,.08)'
      for (let x = 8; x < w; x += 16) g.fillRect(x, 0, 2, h)
      g.fillStyle = 'rgba(0,0,0,.25)'
      g.fillRect(0, 0, w, 3)
    }),
    fan: canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#1d2a48'
      g.fillRect(0, 0, w, h)
      g.strokeStyle = 'rgba(160,170,190,.35)'
      for (let i = 0; i < w; i += 10) {
        g.beginPath()
        g.moveTo(i, 0)
        g.lineTo(i, h)
        g.stroke()
      }
    }),
  }
}
export function extMats() {
  const X = extTextures()
  const std = (name, color, rough, metal = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness: rough, metalness: metal, ...extra })
  const us = DOM ? paintPanelTex({ base: '#d2d5d5', panelW: 0.9, panelH: 0.9, seam: 0.45, rivets: true, rivetPitch: 0.08, grime: 0.1, streaks: 0.04, tone: 0.075, seed: 21, tileM: 2.7 }) : null
  const node = DOM ? paintPanelTex({ base: '#e4e5e2', panelW: 1.1, panelH: 1.1, seam: 0.38, rivets: true, rivetPitch: 0.1, grime: 0.08, streaks: 0.03, tone: 0.05, seed: 23, tileM: 3.3 }) : null
  const jem = DOM ? paintPanelTex({ base: '#dadbd8', panelW: 1.0, panelH: 1.2, seam: 0.4, rivets: true, grime: 0.08, streaks: 0.03, tone: 0.06, seed: 29, tileM: 3.0 }) : null
  const rus = DOM ? blanketTex({ base: '#e6e1cf', seed: 9, tileM: 1.6 }) : null
  const mli = DOM ? blanketTex({ base: '#eeede8', seed: 5, tileM: 1.4 }) : null
  const sg = DOM ? blanketTex({ base: '#c9ccbd', seed: 13, tileM: 1.2 }) : null
  const M = {
    us: std('US module MMOD shield panels', us ? 0xffffff : 0xd2d5d5, 0.55, 0.35, { map: us, envMapIntensity: 0.6 }),
    node: std('Node MMOD shield panels white', node ? 0xffffff : 0xe4e5e2, 0.55, 0.2, { map: node, envMapIntensity: 0.6 }),
    jem: std('Kibo module shield panels', jem ? 0xffffff : 0xdadbd8, 0.55, 0.25, { map: jem, envMapIntensity: 0.6 }),
    rus: std('Russian module beta cloth blanket', rus ? 0xffffff : 0xe6e1cf, 0.85, 0.0, { map: rus }),
    white: std('White MLI blanket (beta cloth)', mli ? 0xffffff : 0xeeede8, 0.85, 0.0, { map: mli }),
    soyuzGreen: std('Soyuz blanket green-grey (beta cloth)', sg ? 0xffffff : 0xc9ccbd, 0.85, 0, { map: sg }),
    grey: std('Grey painted module', 0xa9adb0, 0.55, 0.3),
    metal: std('Aluminium fitting', 0xb7bcc0, 0.38, 0.8),
    truss: std('Truss aluminium grey', 0x9ea3a7, 0.5, 0.7),
    oru: std('ORU box white paint', 0xe7e8e5, 0.6, 0.05),
    dark: std('Dark hardware', 0x2d3034, 0.6, 0.35),
    rail: std('EVA handrail yellow paint', 0xd8a62a, 0.45, 0.2),
    solar: std('Solar array front cells', X.solar ? 0xffffff : 0xb07a3c, 0.32, 0.45, { map: X.solar, side: T.DoubleSide }),
    solarBack: std('Solar blanket back Kapton', 0xd8d1bf, 0.8, 0.0),
    irosa: std('iROSA solar array front cells', X.irosa ? 0xffffff : 0x1d2846, 0.28, 0.5, { map: X.irosa }),
    fan: std('Cygnus UltraFlex solar array front cells', X.fan ? 0xffffff : 0x1d2a48, 0.3, 0.45, { map: X.fan }),
    radiator: std('Radiator panel white Z-93 paint', 0xffffff, 0.6, 0.02, { map: X.radiator ?? null, side: T.DoubleSide }),
    kapton: std('Gold Kapton foil', 0xc69a3e, 0.35, 0.85),
    cygnus: std('Cygnus PCM shield panels silver', 0xcfd3d6, 0.45, 0.6),
    glass: std('Window glass dark', 0x0e1520, 0.06, 0.3, { envMapIntensity: 1.4 }),
    cupolaShell: std('Cupola forged aluminium shell', 0xcfd2d3, 0.42, 0.7),
    shutter: std('Cupola shutter (silver paint)', 0xdadcdd, 0.35, 0.75),
    cbm: std('CBM ring aluminium', 0xb9bdc1, 0.4, 0.75),
  }
  for (const m of Object.values(M)) if (m.map) m.map.colorSpace = T.SRGBColorSpace
  // the module shells are seen from inside when the section cuts them open
  for (const k of ['us', 'node', 'jem', 'rus', 'white']) M[k].side = T.DoubleSide
  return M
}

// ------------------------------------------------------------ shells
/** a module shell along local +x from 0 to L (lathe profile with endcones), uv u round, v along */
function shell(r, L, cap = 0.6, end = 0.55) {
  const pts = [[0, 0], [r * end, 0], [r - 0.14, cap * 0.5], [r, cap], [r, L - cap], [r - 0.14, L - cap * 0.5], [r * end, L], [0, L]]
  const g = lathe(pts, 56)
  g.rotateZ(-Math.PI / 2)
  return g
}
const latheX = (pts, seg = 48) => lathe(pts, seg).rotateZ(-Math.PI / 2)
/** a CBM ring pair on the module face (local x = at), facing dir: two short rings of Ø 2.0 m [E] */
function cbm(B, at, dir, key = 'cbm') {
  const len = G / 2 + 0.03
  const g = latheX([[0.95, 0], [1.03, 0], [1.03, len], [0.95, len]], 40)
  if (dir < 0) g.scale(-1, 1, 1)
  g.translate(at, 0, 0)
  B.add(key, g)
  // the 16 bolts' housings round the ring (dark) [E]
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU
    B.add('dark', boxAt(V(at + (dir * len) / 2, Math.cos(a) * 1.06, Math.sin(a) * 1.06), V(1, 0, 0), V(0, Math.cos(a), Math.sin(a)), len * 0.8, 0.05, 0.08))
  }
}
/** handrails along a cylindrical module: rows at the given azimuths, a rail every ~1.2 m [E] */
function handrails(B, r, x0, x1, azs = [20, 70, 110, 160, 200, 250, 290, 340]) {
  for (const a of azs) {
    const ca = Math.cos(a * D2R)
    const sa = Math.sin(a * D2R)
    for (let x = x0; x < x1 - 0.6; x += 1.25) {
      const p0 = V(x, ca * r, sa * r)
      const p1 = V(x + 0.6, ca * r, sa * r)
      const o = V(0, ca * 0.07, sa * 0.07)
      B.add('rail', rod(p0.clone().add(o), p1.clone().add(o), 0.018, 5))
      B.add('rail', rod(p0, p0.clone().add(o), 0.016, 5))
      B.add('rail', rod(p1, p1.clone().add(o), 0.016, 5))
    }
  }
}
/** a module group: local x along ax, local y along up */
function placed(name, origin, ax, up) {
  const g = new T.Group()
  g.name = name
  const z = new T.Vector3().crossVectors(ax, up)
  g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(ax, up, z))
  g.position.copy(origin)
  return g
}
const AX = { px: V(1, 0, 0), nx: V(-1, 0, 0), py: V(0, 1, 0), ny: V(0, -1, 0), pz: V(0, 0, 1), nz: V(0, 0, -1) }

// ------------------------------------------------------------ the rack charts (FACTS §5, 2025-03-05 [S SAMS25])
const R = (k, n, sub) => ({ k, n, sub })
const DESTINY = [
  // bay 1 = forward (Harmony end): O, P, D, S
  [R('express', 'ER-2', 'EXPRESS · ARIS CHỐNG RUNG'), R('system', 'OGS', 'TẠO OXY + SABATIER'), R('system', 'AV-2'), R('lab', 'MELFI-3', 'TỦ ĐÔNG −80 °C')],
  [R('express', 'ER-1'), R('express', 'ER-7', 'PHÒNG THÍ NGHIỆM NGUYÊN TỬ LẠNH'), R('system', 'AV-3'), R('glovebox', 'MSG', 'HỘP GĂNG TAY KHOA HỌC')],
  [R('lab', 'MSRR-1', 'LÒ NUNG VẬT LIỆU'), R('system', 'DDCU-1'), R('lab', 'WORF', 'CỬA SỔ 51 CM NHÌN XUỐNG ĐẤT'), R('lab', 'CIR', 'BUỒNG ĐỐT CHÁY')],
  [R('express', 'ER-6'), R('express', 'ER-11B', 'MÁY LỌC CO₂ 4 TẦNG'), R('system', 'WSS'), R('lab', 'FIR', 'THÍ NGHIỆM CHẤT LỎNG')],
  [R('stowage', 'RSR', 'TỦ Y TẾ CHeCS'), R('system', 'RWS', 'BÀN ĐIỀU KHIỂN TAY MÁY'), R('system', 'AV-1'), R('system', 'RWS-2')],
  [R('system', 'DDCU-2'), R('system', 'TCS', 'TẢN NHIỆT BÊN TRONG'), R('system', 'ARS', 'LỌC CO₂ (CDRA)'), R('system', 'TCS-2')],
]
const HARMONY = [
  [R('crewq', 'CQ-4', 'BUỒNG NGỦ'), R('crewq', 'CQ-3', 'BUỒNG NGỦ'), R('crewq', 'CQ-1', 'BUỒNG NGỦ'), R('crewq', 'CQ-2', 'BUỒNG NGỦ')], // bay 5
  [R('system', 'DDCU JEM-1'), R('system', 'DDCU ESA-2'), R('system', 'DDCU ESA-1'), R('system', 'DDCU JEM-2')], // bay 4
]
// Columbus / Kibo / Node 3 walls are O, A, D, F; in the module frame A and F land on P or S (see placed())
const COLUMBUS = [
  { O: R('lab', 'FSL'), A: R('express', 'ER-3'), D: R('system', 'SYS-1'), F: R('express', 'EDR', 'NGĂN KÉO CHÂU ÂU') },
  { O: R('express', 'ER-10B'), A: R('express', 'EDR-2'), D: R('system', 'SYS-2'), F: R('express', 'ER-9B') },
  { O: R('stowage', 'ZSR'), A: R('lab', 'EPM', 'PLASMA PK-4'), D: R('system', 'SYS-3'), F: R('lab', 'BIOLAB', 'PHÒNG THÍ NGHIỆM SINH HỌC') },
  { O: R('crewq', 'CASA', 'CHỖ NGỦ CỦA COLUMBUS'), A: R('express', 'HRF-2', 'NGHIÊN CỨU CƠ THỂ NGƯỜI'), D: R('stowage', 'NASA STW'), F: R('express', 'HRF-1') },
]
const KIBO = [
  { O: R('system', 'DMS-2'), A: R('lab', 'MELFI-2', 'TỦ ĐÔNG −80 °C'), D: R('system', 'ECLSS/TCS-1'), F: R('express', 'ER-5') },
  { O: R('stowage', 'JRSR-2'), A: R('glovebox', 'SAIBO', 'NUÔI TẾ BÀO'), D: R('system', 'EPS-1'), F: R('express', 'MSPR-2') },
  { O: R('stowage', 'JRSR-1'), A: R('lab', 'RYUTAI', 'CHẤT LỎNG, TINH THỂ PROTEIN'), D: R('stowage', 'JBSR'), F: R('lab', 'KOBAIRO', 'LÒ NUNG GRADIENT') },
  { O: R('system', 'ICS/PROX', 'LIÊN LẠC VỚI NHẬT'), A: R('lab', 'MSPR'), D: R('lab', 'MELFI-1'), F: R('system', 'WORKSTATION') },
  { O: R('system', 'DMS-1'), A: R('express', 'ER-8'), D: R('system', 'EPS-2'), F: R('glovebox', 'LSG', 'HỘP GĂNG TAY SINH HỌC') },
  { O: 'hatch', A: R('system', 'JEMRMS', 'BÀN ĐIỀU KHIỂN TAY MÁY KIBO'), D: R('system', 'ECLSS/TCS-2'), F: R('express', 'ER-4') },
]
const NODE3 = [
  { O: R('system', 'AV-2'), A: R('system', 'LSR', 'ACLS: OXY, NƯỚC TỪ CO₂'), D: R('system', 'WRS-1', 'TÁI CHẾ NƯỚC'), F: R('system', 'T2', 'MÁY CHẠY BỘ T2') }, // bay 5
  { O: R('system', 'AV-1'), A: R('system', 'ARS-2', 'LỌC CO₂'), D: R('system', 'WRS-2', 'TÁI CHẾ NƯỚC TIỂU'), F: R('system', 'WHC', 'NHÀ VỆ SINH') }, // bay 4
]
// Leonardo: 7 empty positions [S SAMS25]
const E_ = R('empty')
const Z_ = R('stowage', 'ZSR')
const LEONARDO = [
  { O: E_, P: E_, D: Z_, S: E_ },
  { O: Z_, P: Z_, D: Z_, S: Z_ },
  { O: E_, P: E_, D: E_, S: E_ },
  { O: Z_, P: Z_, D: Z_, S: Z_ },
]
/** map an O/A/D/F bay onto O/P/D/S for a module whose local +z is world aft (sIsAft) or fwd */
const mapAF = (b, sIsAft) => ({ O: b.O, D: b.D, S: sIsAft ? b.A : b.F, P: sIsAft ? b.F : b.A })

// ------------------------------------------------------------ the builder
export function buildISSStation(opts = {}) {
  const M = opts.mat ?? extMats()
  const IM = interiorMats()
  const ext = (k) => M[k] ?? IM(k)
  const root = new T.Group()
  root.name = 'International Space Station (2 Dec 2025)'
  const groups = {}
  const grp = (k) => {
    if (!groups[k]) {
      groups[k] = new T.Group()
      groups[k].name = `ISS ${k}`
      root.add(groups[k])
    }
    return groups[k]
  }
  const anchors = {}
  const inside = []
  const at = (k, parent, p) => {
    const o = new T.Object3D()
    o.position.copy(p)
    parent.add(o)
    anchors[k] = o
    return o
  }
  const withInterior = (g, res, part, mod) => {
    res.group.userData.interior = true
    g.add(res.group)
    for (const a of res.anchors) {
      const o = new T.Object3D()
      o.position.copy(a.pos)
      g.add(o)
      anchors[`in:${a.key}`] = o
      inside.push({ key: `in:${a.key}`, name: a.name, sub: a.sub, kind: a.kind, part, mod })
    }
  }
  const hull = (g, B) => {
    const h = B.meshes(ext, new T.Group())
    h.userData.hull = true
    h.name = `${g.name} hull`
    g.add(h)
    return h
  }

  // ================================================= US segment
  // ---- Unity (Node 1)
  {
    const S = LAY.unity
    const g = placed('Unity (Node 1)', V(S.x0, 0, 0), AX.px, AX.py)
    grp('unity').add(g)
    const B = bucket('Unity')
    B.add('node', shell(S.r, S.L))
    cbm(B, 0, -1)
    cbm(B, S.L, 1)
    // the 4 radial CBMs on the cylinder at local 3.35 [M]
    for (const [d, n] of [[V(0, 1, 0), 'O'], [V(0, -1, 0), 'D'], [V(0, 0, 1), 'S'], [V(0, 0, -1), 'P']]) {
      const g2 = new T.CylinderGeometry(1.03, 1.03, G + 0.25, 40, 1, true)
      g2.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d))
      const c = V(3.35, 0, 0).addScaledVector(d, S.r + (G + 0.25) / 2 - 0.25)
      g2.translate(c.x, c.y, c.z)
      B.add('cbm', g2)
      void n
    }
    handrails(B, S.r, 0.7, 2.2)
    hull(g, B)
    const bay = { x0: 0.7, O: R('stowage', 'ZSR'), P: R('lab', 'GALLEY', 'BẾP: NƯỚC NÓNG, HÂM THỨC ĂN'), D: R('stowage', 'RSR'), S: R('stowage', 'ZSR-2') }
    const res = usInterior({ name: 'Unity', key: 'unity', L: S.L, r: S.r, bays: [bay], radial: { x0: 2.15, x1: 4.55, ports: { O: 'closed', D: 'open', P: 'open', S: 'open' } }, lamps: 8,
      extras: (Bi) => {
        // the crew table [E photos]: a ~1 m table on two legs from the deck by the galley
        const c = V(1.25, -0.55, 0.05)
        Bi.add('white', boxAt(c, V(1, 0, 0), V(0, 0, 1), 0.95, 0.62, 0.04))
        for (const s of [-1, 1]) Bi.add('metal', rod(V(1.25 + s * 0.35, -1.03, 0.05), V(1.25 + s * 0.35, -0.57, 0.05), 0.025, 8))
        Bi.add('bag', boxAt(c.clone().add(V(0.2, 0.06, 0.12)), V(1, 0, 0), V(0, 1, 0), 0.16, 0.08, 0.12))
        Bi.add('laptop', boxAt(c.clone().add(V(-0.22, 0.03, -0.1)), V(1, 0, 0), V(0, 0, 1), 0.3, 0.22, 0.02))
      } }, IM)
    res.anchors.push({ key: 'unity:table', name: 'BÀN ĂN CHUNG', kind: 'galley', pos: V(1.25, -0.5, 0.05), n: V(0, 1, 0) })
    withInterior(g, res, 'unity', 'Unity')
    at('unity', g, V(1.5, S.r, 0))
  }
  // ---- Destiny
  {
    const S = LAY.destiny
    const g = placed('Destiny', V(S.x0, 0, 0), AX.px, AX.py)
    grp('destiny').add(g)
    const B = bucket('Destiny')
    B.add('us', shell(S.r, S.L))
    cbm(B, 0, -1)
    cbm(B, S.L, 1)
    handrails(B, S.r, 0.8, S.L - 0.8)
    hull(g, B)
    const bays = DESTINY.map((w, i) => ({ x0: 7.46 - (i + 1) * AISLE.pitch, O: w[0], P: w[1], D: w[2], S: w[3] }))
    const xw = bays[2].x0 + AISLE.pitch / 2
    {
      const Bw = bucket('Destiny window')
      const ring = latheX([[0.26, 0], [0.34, 0], [0.34, 0.06], [0.26, 0.06]], 32).rotateZ(-Math.PI / 2)
      ring.translate(xw, -S.r + 0.02, 0)
      Bw.add('metal', ring)
      Bw.add('glass', new T.CircleGeometry(0.255, 32).rotateX(Math.PI / 2).translate(xw, -S.r - 0.001, 0))
      hull(g, Bw)
    }
    const res = usInterior({ name: 'Destiny', key: 'destiny', L: S.L, r: S.r, bays, lamps: 12,
      extras: (Bi) => {
        // FERGO ergometer by LAB1P3 [S in Destiny; E spot]: frame, seat-less pedals, the 49 x 45 cm unit
        const c = V(bays[2].x0 + 0.5, -0.4, -1.03 + 0.25)
        Bi.add('white', boxAt(c, V(1, 0, 0), V(0, 1, 0), 0.49, 0.45, 0.1))
        Bi.add('metal', rod(c.clone().add(V(0, 0, 0.06)), c.clone().add(V(0, 0, 0.3)), 0.02, 6))
        Bi.add('dark', boxAt(c.clone().add(V(0, 0, 0.32)), V(1, 0, 0), V(0, 1, 0), 0.4, 0.06, 0.04))
      } }, IM)
    res.anchors.push({ key: 'destiny:fergo', name: 'XE ĐẠP TẬP FERGO', kind: 'exercise', pos: V(bays[2].x0 + 0.5, -0.4, -0.75), n: V(0, 0, 1) })
    withInterior(g, res, 'destiny', 'Destiny')
    at('destiny', g, V(S.L / 2, S.r, 0))
    at('destiny:window', g, V(xw, -S.r, 0))
  }
  // ---- Harmony (Node 2)
  {
    const S = LAY.harmony
    const g = placed('Harmony (Node 2)', V(S.x0, 0, 0), AX.px, AX.py)
    grp('harmony').add(g)
    const B = bucket('Harmony')
    B.add('node', shell(S.r, S.L))
    cbm(B, 0, -1)
    cbm(B, S.L, 1)
    for (const d of [V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)]) {
      const g2 = new T.CylinderGeometry(1.03, 1.03, G / 2 + 0.25, 40, 1, true)
      g2.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d))
      const c = V(4.3, 0, 0).addScaledVector(d, S.r + (G / 2 + 0.25) / 2 - 0.25)
      g2.translate(c.x, c.y, c.z)
      B.add('cbm', g2)
    }
    handrails(B, S.r, 0.7, 2.9)
    hull(g, B)
    const bays = [{ x0: 0.6, O: HARMONY[0][0], P: HARMONY[0][1], D: HARMONY[0][2], S: HARMONY[0][3] }, { x0: 0.6 + AISLE.pitch, O: HARMONY[1][0], P: HARMONY[1][1], D: HARMONY[1][2], S: HARMONY[1][3] }]
    const res = usInterior({ name: 'Harmony', key: 'harmony', L: S.L, r: S.r, bays, radial: { x0: 3.1, x1: 5.5, ports: { O: 'open', D: 'open', P: 'open', S: 'open' } }, lamps: 10 }, IM)
    withInterior(g, res, 'harmony', 'Harmony')
    at('harmony', g, V(S.L / 2, S.r, 0))
    // PMA-2 + IDA-2 forward, PMA-3 + IDA-3 zenith
    const pma = (name, origin, ax, up, dragonAt) => {
      const pg = placed(name, origin, ax, up)
      grp('harmony').add(pg)
      const Bp = bucket(name)
      Bp.add('white', latheX([[0.95, 0], [1.0, 0.1], [0.98, 0.9], [0.8, 1.5], [0.7, 1.86]], 40))
      Bp.add('metal', latheX([[0.7, 1.86], [1.2, 1.9], [1.2, 2.75], [0.95, 2.93]], 40)) // IDA (Ø 2.4 outer [E], 1.07 tall [S])
      Bp.add('dark', latheX([[0.42, 2.93], [0.95, 2.93]], 40))
      Bp.add('metal', boxAt(V(2.4, 1.3, 0), V(1, 0, 0), V(0, 1, 0), 0.4, 0.2, 0.3)) // the reflector target's post [E]
      cbm(Bp, 0, -1)
      hull(pg, Bp)
      // inside: a round tunnel (the cone's liner)
      const Bi = bucket(`${name} in`)
      Bi.add('tunnel', insideOut(latheX([[0.62, -0.15], [0.62, 0.2], [0.52, 1.5], [0.42, 2.93]], 32)))
      // the visiting Dragon's own hatch closes the far end (seen from inside) [M]
      Bi.add('hatchDoor', new T.CircleGeometry(0.43, 32).rotateY(-Math.PI / 2).translate(2.92, 0, 0))
      const ig = Bi.meshes(IM, new T.Group())
      ig.userData.interior = true
      pg.add(ig)
      void dragonAt
      return pg
    }
    pma('PMA-2 + IDA-2', V(LAY.pma2.x0, 0, 0), AX.px, AX.py)
    pma('PMA-3 + IDA-3', V(S.xr, LAY.pma3.y0, 0), AX.py, AX.nx)
    at('pma2', root, V(LAY.pma2.x0 + 1.0, 1.1, 0))
    at('ida3', root, V(S.xr + 1.2, LAY.ida3.y0 + 0.5, 0))
  }
  // ---- Columbus
  {
    const S = LAY.columbus
    const g = placed('Columbus', V(LAY.harmony.xr, 0, S.z0), AX.pz, AX.py)
    grp('columbus').add(g)
    const B = bucket('Columbus')
    B.add('node', shell(S.r, S.L))
    cbm(B, 0, -1)
    handrails(B, S.r, 0.7, S.L - 0.7)
    // the external payload sites on the starboard endcone (4 [S]): boxes on brackets [E]
    for (const [y, z] of [[1.3, 1.0], [-1.3, 1.0], [1.3, -1.0], [-1.3, -1.0]]) B.add('oru', boxAt(V(S.L + 0.35, y, z), V(1, 0, 0), V(0, 1, 0), 0.7, 0.9, 0.9))
    B.add('truss', boxAt(V(S.L - 0.05, 0, 0), V(1, 0, 0), V(0, 1, 0), 0.25, 3.2, 3.0))
    hull(g, B)
    const bays = COLUMBUS.map((b, i) => ({ x0: 0.7 + i * AISLE.pitch, ...mapAF(b, true) }))
    const res = usInterior({ name: 'Columbus', key: 'columbus', L: S.L, r: S.r, bays, ends: [{ hatch: 'open' }, { hatch: 'none' }], lamps: 8 }, IM)
    withInterior(g, res, 'columbus', 'Columbus')
    at('columbus', g, V(S.L * 0.55, S.r, 0))
  }
  // ---- Kibo: JEM-PM, ELM-PS, EF, JEMRMS
  {
    const S = LAY.kibo
    const g = placed('Kibo JEM-PM', V(LAY.harmony.xr, 0, S.z0), AX.nz, AX.py)
    grp('kibo').add(g)
    const B = bucket('Kibo')
    B.add('jem', shell(S.r, S.L))
    cbm(B, 0, -1)
    handrails(B, S.r, 0.7, S.L - 0.7)
    // the two windows on the port endcone [S JAXA-JPM]
    for (const zz of [-0.32, 0.32]) {
      const w = new T.CircleGeometry(0.16, 24).rotateY(Math.PI / 2).translate(S.L + 0.003, 0.62, zz)
      B.add('glass', w)
    }
    const yE = S.r + G / 2
    const cE = V(S.bay(6) + AISLE.pitch / 2, yE, 0)
    {
      const g2 = new T.CylinderGeometry(1.03, 1.03, G + 0.3, 40, 1, true)
      g2.translate(cE.x, S.r + (G + 0.3) / 2 - 0.3, 0)
      B.add('cbm', g2)
    }
    hull(g, B)
    const bays = KIBO.map((b, i) => ({ x0: S.bay(i + 1), ...mapAF(b, false), hatchName: 'CỬA LÊN KHOANG HẬU CẦN ELM-PS' }))
    const res = usInterior({ name: 'Kibo', key: 'kibo', L: S.L, r: S.r, bays, ends: [{ hatch: 'open' }, { hatch: 'airlock' }], lamps: 17,
      extras: (Bi) => {
        // the JEMRMS console's screens on the aft wall at bay 6 [S SAMS25]
        const xm = S.bay(6) + AISLE.pitch / 2
        for (const dy of [-0.25, 0.25]) Bi.add('screen', face(V(xm, 0.3 + dy * 0.4, -AISLE.a + 0.04), V(1, 0, 0), V(0, 1, 0), 0.38, 0.26, V(0, 0, 1)))
      } }, IM)
    withInterior(g, res, 'kibo', 'Kibo')
    at('kibo', g, V(S.L * 0.4, S.r, 0))
    // ELM-PS on top at bay 6
    const E = LAY.elm
    const ge = placed('Kibo ELM-PS', V(LAY.harmony.xr, E.y0, E.z), AX.py, AX.nx)
    grp('kibo').add(ge)
    const Be = bucket('ELM-PS')
    Be.add('jem', shell(E.r, E.L))
    cbm(Be, 0, -1)
    handrails(Be, E.r, 0.7, E.L - 0.7)
    hull(ge, Be)
    const st = (n) => R('stowage', n)
    const elmBays = [{ x0: 0.9, O: st('A1'), D: st('F1'), P: st('P1'), S: st('S1') }, { x0: 0.9 + AISLE.pitch, O: st('A2'), D: st('F2'), P: st('P2'), S: st('S2') }]
    withInterior(ge, usInterior({ name: 'ELM-PS', key: 'elm', L: E.L, r: E.r, bays: elmBays, ends: [{ hatch: 'open' }, { hatch: 'none' }], lamps: 4 }, IM), 'kibo', 'ELM-PS')
    at('elm', ge, V(E.L * 0.6, E.r, 0))
    // the Exposed Facility: a 5.6 x 5.0 m platform with payload boxes [S size; E layout]
    const Bf = bucket('JEM EF')
    const F = LAY.ef
    const fc = V(LAY.harmony.xr, 0, F.z0 - F.Lz / 2)
    Bf.add('truss', boxAt(fc, V(1, 0, 0), V(0, 1, 0), F.wx, 0.9, F.Lz))
    Bf.add('oru', boxAt(fc.clone().add(V(0, 0, F.Lz / 2 + 0.05)), V(1, 0, 0), V(0, 1, 0), 2.2, 2.2, 0.4))
    const rr = rng(5)
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) {
        const h = 0.6 + rr() * 0.8
        Bf.add(rr() < 0.4 ? 'kapton' : 'oru', boxAt(fc.clone().add(V(s * 1.3, 0.45 + h / 2, -F.Lz / 2 + 0.5 + i * 0.9)), V(1, 0, 0), V(0, 1, 0), 1.6, h, 0.8))
      }
    const gef = new T.Group()
    gef.name = 'Kibo Exposed Facility'
    Bf.meshes(ext, gef)
    grp('kibo').add(gef)
    at('ef', root, fc.clone().add(V(0, 1.6, 0)))
    // JEMRMS folded along the EF: base on the JPM port endcone top, two booms (10 m main arm [S]) [E pose]
    const Bj = bucket('JEMRMS')
    const base = V(LAY.harmony.xr, S.r - 0.15, S.z0 - S.L + 0.9)
    const sh = base.clone().add(V(0, 0.75, 0))
    const el = sh.clone().add(V(0.4, 0.15, -4.9))
    const wr = el.clone().add(V(-0.8, 0, -4.6))
    Bj.add('metal', rod(base, sh, 0.22, 12))
    Bj.add('white', rod(sh, el, 0.17, 12))
    Bj.add('white', rod(el, wr, 0.17, 12))
    Bj.add('metal', new T.SphereGeometry(0.28, 16, 12).translate(el.x, el.y, el.z))
    Bj.add('metal', rod(wr, wr.clone().add(V(0, -0.5, 0)), 0.2, 10))
    const gj = new T.Group()
    gj.name = 'JEMRMS'
    Bj.meshes(ext, gj)
    grp('kibo').add(gj)
    at('jemrms', root, el)
  }
  // ---- Quest airlock (equipment lock + crew lock)
  {
    const S = LAY.quest
    const g = placed('Quest airlock', V(LAY.unity.xr, 0, S.z0), AX.pz, AX.py)
    grp('unity').add(g)
    const B = bucket('Quest')
    B.add('us', latheX([[0, 0], [1.1, 0], [1.85, 0.35], [2.0, 0.6], [2.0, 2.7], [1.7, 3.05], [1.0, 3.15], [1.0, 5.2], [0.8, 5.5], [0, 5.5]], 48))
    cbm(B, 0, -1)
    handrails(B, 1.98, 0.7, 2.6, [0, 60, 120, 180, 240, 300])
    // the EVA hatch at the outboard end and the 2 O2 + 2 N2 tanks on the hull [S] (spheres Ø 0.9 [E])
    B.add('dark', new T.CircleGeometry(0.5, 32).rotateY(Math.PI / 2).translate(5.501, 0, 0))
    for (const [x, a] of [[1.3, 45], [2.4, 45], [1.3, 135], [2.4, 135]]) {
      const c = V(x, Math.cos(a * D2R) * 2.45, Math.sin(a * D2R) * 2.45)
      B.add(x < 2 ? 'white' : 'grey', new T.SphereGeometry(0.45, 18, 12).translate(c.x, c.y, c.z))
      B.add('truss', rod(c, c.clone().multiplyScalar(0.82).setX(x), 0.05, 6))
    }
    hull(g, B)
    const res = usInterior({ name: 'Quest equipment lock', key: 'quest', L: 3.15, r: 2.0, e1: 0.25, bays: [{ x0: 0.6, O: R('stowage', 'STW'), S: R('system', 'CA EQUIP'), D: R('stowage', 'STW-2'), P: R('system', 'AVIONICS') }], ends: [{ hatch: 'open' }, { hatch: 'open' }], lamps: 4,
      extras: (Bi) => {
        for (const sz of [-0.45, 0.45]) emu(Bi, V(2.3, -1.0, sz), V(0, 1, 0), V(-1, 0, 0))
        Bi.add('tunnel', insideOut(new T.CylinderGeometry(0.8, 0.8, 2.25, 32, 1, true).rotateZ(-Math.PI / 2).translate(4.2, 0, 0)))
        const d = new T.CircleGeometry(0.5, 28).rotateY(-Math.PI / 2).translate(5.3, 0, 0)
        Bi.add('hatchDoor', d)
        Bi.add('tunnel', new T.RingGeometry(0.5, 0.8, 32).rotateY(-Math.PI / 2).translate(5.31, 0, 0))
      } }, IM)
    res.anchors.push({ key: 'quest:emu', name: 'BỘ ĐỒ ĐI BỘ NGOÀI KHÔNG GIAN EMU', kind: 'suit', pos: V(2.3, 0.4, 0.45), n: V(-1, 0, 0) })
    res.anchors.push({ key: 'quest:crewlock', name: 'KHOANG ĐIỀU ÁP RA NGOÀI', kind: 'hatch', pos: V(4.2, 0, 0), n: V(-1, 0, 0) })
    withInterior(g, res, 'unity', 'Quest')
    at('quest', g, V(2.0, 2.0, 0))
  }
  // ---- Tranquility (Node 3) with the Cupola, Leonardo, BEAM, Bishop
  {
    const S = LAY.node3
    const g = placed('Tranquility (Node 3)', V(LAY.unity.xr, 0, S.z0), AX.nz, AX.py)
    grp('node3').add(g)
    const B = bucket('Tranquility')
    B.add('node', shell(S.r, S.L))
    cbm(B, 0, -1)
    cbm(B, S.L, 1)
    for (const d of [V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)]) {
      const g2 = new T.CylinderGeometry(1.03, 1.03, G / 2 + 0.25, 40, 1, true)
      g2.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d))
      const c = V(4.3, 0, 0).addScaledVector(d, S.r + (G / 2 + 0.25) / 2 - 0.25)
      g2.translate(c.x, c.y, c.z)
      B.add('cbm', g2)
    }
    handrails(B, S.r, 0.7, 2.9)
    hull(g, B)
    const bays = NODE3.map((b, i) => ({ x0: 0.6 + i * AISLE.pitch, ...mapAF(b, false) }))
    const res = usInterior({ name: 'Tranquility', key: 'node3', L: S.L, r: S.r, bays, radial: { x0: 3.1, x1: 5.5, ports: { O: null, D: 'open', P: 'open', S: 'open' }, depth: { D: S.r + G + 0.05 } }, ends: [{ hatch: 'open' }, { hatch: 'closed' }], lamps: 10,
      extras: (Bi) => {
        // T2 in its rack (fwd wall bay 5): the belt facing the aisle and its side rails [S T2 in a rack; E look]
        const xT = 0.6 + AISLE.pitch / 2
        Bi.add('belt', face(V(xT, -0.05, AISLE.a - 0.12), V(1, 0, 0), V(0, 1, 0), 0.52, 1.45, V(0, 0, -1)))
        for (const s of [-1, 1]) Bi.add('white', boxAt(V(xT + s * 0.32, -0.05, AISLE.a - 0.08), V(1, 0, 0), V(0, 1, 0), 0.08, 1.5, 0.12))
        for (const s of [-1, 1]) Bi.add('rail', rod(V(xT + s * 0.32, 0.55, AISLE.a - 0.15), V(xT + s * 0.32, 0.55, AISLE.a - 0.6), 0.02, 6))
        // WHC (fwd wall bay 4): a cubicle with a curtain bulging into the aisle [E]
        const xW = 0.6 + AISLE.pitch * 1.5
        Bi.add('cq', boxAt(V(xW, 0, AISLE.a - 0.2), V(1, 0, 0), V(0, 1, 0), 0.98, 1.5, 0.38))
        Bi.add('dark', rod(V(xW + 0.2, -0.3, AISLE.a - 0.4), V(xW + 0.1, -0.1, AISLE.a - 0.62), 0.04, 8))
        // ARED on the overhead of the radial section (by the inhibited zenith port) [S]: the platform, the bar, the
        // two Ø 20.3 cm vacuum cylinders [S ARED]
        const xa = 4.3
        Bi.add('white', boxAt(V(xa, AISLE.a - 0.06, 0), V(1, 0, 0), V(0, 0, 1), 1.9, 1.0, 0.1))
        for (const s of [-1, 1]) Bi.add('metal', rod(V(xa + s * 0.55, AISLE.a - 0.11, 0.38), V(xa + s * 0.55, AISLE.a - 0.11, -0.38), 0.1, 16))
        Bi.add('metal', rod(V(xa - 0.2, AISLE.a - 0.1, 0.55), V(xa - 0.2, 0.25, 0.55), 0.03, 8))
        Bi.add('metal', rod(V(xa - 0.2, AISLE.a - 0.1, -0.55), V(xa - 0.2, 0.25, -0.55), 0.03, 8))
        Bi.add('dark', rod(V(xa - 0.2, 0.25, 0.75), V(xa - 0.2, 0.25, -0.75), 0.025, 8))
      } }, IM)
    res.anchors.push({ key: 'node3:ared', name: 'MÁY TẬP TẠ ARED', sub: 'TỚI 272 KG LỰC · XI-LANH CHÂN KHÔNG', kind: 'exercise', pos: V(4.3, AISLE.a - 0.15, 0), n: V(0, -1, 0) })
    withInterior(g, res, 'node3', 'Tranquility')
    at('node3', g, V(3.0, S.r, 0))
    const wz = S.zr
    // Cupola (nadir)
    const cu = buildCupola(IM, ext)
    const gc = placed('Cupola', V(LAY.unity.xr, LAY.cupola.y0, wz), AX.px, AX.ny)
    gc.add(cu.group)
    cu.group.traverse((o) => o.isMesh && /exterior/.test(o.name) && (o.userData.cupolaShell = true))
    grp('node3').add(gc)
    {
      const Bc = bucket('Cupola CBM')
      Bc.add('cbm', lathe([[0.95, 0], [1.03, 0], [1.03, G + 0.02], [0.95, G + 0.02]], 40).translate(0, -G - 0.01, 0))
      const h = Bc.meshes(ext, new T.Group())
      h.userData.hull = true
      gc.add(h)
      const Bt2 = bucket('Cupola hatch tunnel')
      Bt2.add('tunnel', insideOut(new T.CylinderGeometry(0.68, 0.68, G + 0.2, 28, 1, true).translate(0, -G / 2 + 0.02, 0)))
      const tg = Bt2.meshes(IM, new T.Group())
      tg.userData.interior = true
      gc.add(tg)
    }
    for (const a of cu.anchors) {
      const o = new T.Object3D()
      o.position.copy(a.pos)
      gc.add(o)
      anchors[`in:${a.key}`] = o
      inside.push({ key: `in:${a.key}`, name: a.name, kind: a.kind, part: 'node3', mod: 'Cupola' })
    }
    at('cupola', gc, V(0, 1.3, 1.2))
    // Leonardo (forward from the radial section)
    {
      const P = LAY.leonardo
      const gl = placed('Leonardo PMM', V(P.x0, 0, wz), AX.px, AX.py)
      grp('node3').add(gl)
      const Bl = bucket('Leonardo')
      Bl.add('node', shell(P.r, P.L))
      cbm(Bl, 0, -1)
      handrails(Bl, P.r, 0.7, P.L - 0.7)
      hull(gl, Bl)
      const lb = LEONARDO.map((b, i) => ({ x0: 0.8 + i * AISLE.pitch, ...b }))
      withInterior(gl, usInterior({ name: 'Leonardo', key: 'pmm', L: P.L, r: P.r, bays: lb, ends: [{ hatch: 'open' }, { hatch: 'none' }], lamps: 8,
        extras: (Bi, { e1, R: rr }) => {
          // the aft endcone stuffed with bags [S G15]
          for (let i = 0; i < 14; i++) Bi.add(rr() < 0.3 ? 'bagBlue' : 'bag', boxAt(V(e1 - 0.25 - (i % 2) * 0.42, -0.75 + Math.floor(i / 2) * 0.24, (rr() - 0.5) * 1.1), V(1, 0, 0), V(0, 1, 0), 0.4, 0.23, 0.5 + rr() * 0.3))
        } }, IM), 'node3', 'Leonardo')
      at('leonardo', gl, V(P.L * 0.55, P.r, 0))
    }
    // BEAM (aft from the radial section): soft walls [S]
    {
      const P = LAY.beam
      const gb = placed('BEAM', V(P.x0, 0, wz), AX.nx, AX.py)
      grp('node3').add(gb)
      const Bb = bucket('BEAM')
      Bb.add('white', latheX([[1.0, 0], [1.0, 0.25], [1.45, 0.45], [1.6, 0.9], [1.6, 3.1], [1.45, 3.6], [0.9, 3.95], [0, 4.0]], 40))
      cbm(Bb, 0, -1)
      // the straps of the expanded shell [E]
      for (let k = 0; k < 6; k++) Bb.add('grey', new T.TorusGeometry(1.605, 0.02, 4, 48).rotateY(Math.PI / 2).translate(1.0 + k * 0.42, 0, 0))
      hull(gb, Bb)
      const Bi = bucket('BEAM in')
      Bi.add('soft', insideOut(latheX([[0.64, 0.05], [0.64, 0.3], [1.35, 0.5], [1.5, 0.95], [1.5, 3.05], [1.35, 3.5], [0.8, 3.85], [0, 3.9]], 32)))
      Bi.add('tunnel', insideOut(new T.CylinderGeometry(0.64, 0.64, 0.4, 28, 1, true).rotateZ(-Math.PI / 2).translate(-0.1, 0, 0)))
      const rr = rng(9)
      for (let i = 0; i < 26; i++) {
        const a = rr() * TAU
        const x = 1.2 + rr() * 2.2
        const c = V(x, Math.cos(a) * 1.25, Math.sin(a) * 1.25)
        Bi.add(rr() < 0.3 ? 'bagBlue' : 'bag', boxAt(c, V(1, 0, 0), V(0, Math.cos(a), Math.sin(a)), 0.5, 0.36, 0.42))
      }
      const ig = Bi.meshes(IM, new T.Group())
      ig.userData.interior = true
      gb.add(ig)
      at('beam', gb, V(2.2, 1.6, 0))
    }
    // Bishop (port end, along −z)
    {
      const P = LAY.bishop
      const gb = placed('Bishop airlock', V(LAY.unity.xr, 0, P.z0), AX.nz, AX.py)
      grp('node3').add(gb)
      const Bb = bucket('Bishop')
      Bb.add('white', latheX([[1.0, 0], [1.0, 0.2], [1.007, 0.8], [0.9, 1.4], [0.55, 1.72], [0, 1.8]], 40))
      cbm(Bb, 0, -1)
      Bb.add('dark', boxAt(V(1.79, 0, 0), V(1, 0, 0), V(0, 1, 0), 0.03, 0.6, 0.6))
      hull(gb, Bb)
      const Bi = bucket('Bishop in')
      Bi.add('closeout', insideOut(latheX([[0.64, -0.15], [0.64, 0.15], [0.92, 0.3], [0.94, 0.8], [0.84, 1.35], [0.5, 1.65], [0, 1.72]], 32)))
      const ig = Bi.meshes(IM, new T.Group())
      ig.userData.interior = true
      gb.add(ig)
      at('bishop', gb, V(1.0, 1.0, 0))
    }
    // Dextre parked on Node 3's zenith fixture [S G15]: 3.7 m tall body, two 3.51 m arms hanging [E pose]
    {
      const Bd = bucket('Dextre')
      const base = V(LAY.unity.xr, S.r, wz)
      const top = base.clone().add(V(0, 3.7, 0))
      Bd.add('metal', rod(base, base.clone().add(V(0, 0.4, 0)), 0.3, 12))
      Bd.add('white', boxAt(base.clone().add(V(0, 1.6, 0)), V(1, 0, 0), V(0, 1, 0), 0.9, 2.2, 0.8))
      Bd.add('dark', boxAt(base.clone().add(V(0, 2.95, 0)), V(1, 0, 0), V(0, 1, 0), 2.37, 0.5, 0.7))
      Bd.add('metal', rod(base.clone().add(V(0, 2.7, 0)), top, 0.18, 10))
      for (const s of [-1, 1]) {
        const sh = base.clone().add(V(s * 1.18, 2.95, 0))
        const el = sh.clone().add(V(s * 0.25, -1.75, 0.3))
        const wr = el.clone().add(V(-s * 0.1, -1.6, 0.25))
        Bd.add('white', rod(sh, el, 0.11, 10))
        Bd.add('white', rod(el, wr, 0.1, 10))
        Bd.add('dark', boxAt(wr, V(1, 0, 0), V(0, 1, 0), 0.3, 0.35, 0.3))
      }
      const gd = new T.Group()
      gd.name = 'Dextre'
      Bd.meshes(ext, gd)
      grp('arm').add(gd)
      at('dextre', root, base.clone().add(V(0, 2.95, 0)))
    }
  }
  // ---- Z1 truss on Unity zenith: the CMG housings, the Ku-band dish on its boom [S]
  {
    const Bz = bucket('Z1')
    const c = V(LAY.unity.xr, LAY.unity.r + G + 1.9, 0)
    Bz.add('truss', boxAt(c, V(1, 0, 0), V(0, 1, 0), 4.2, 3.8, 4.6))
    Bz.add('cbm', new T.CylinderGeometry(1.03, 1.03, G + 0.3, 32, 1, true).translate(LAY.unity.xr, LAY.unity.r + (G + 0.3) / 2 - 0.3, 0))
    for (const [x, z] of [[-1, -1.2], [1, -1.2], [-1, 1.2], [1, 1.2]]) Bz.add('white', new T.SphereGeometry(0.62, 16, 10, 0, TAU, 0, Math.PI / 2).translate(c.x + x * 0.95, c.y + 1.9, z))
    const mast = c.clone().add(V(-1.6, 1.9, 0))
    const top = mast.clone().add(V(-0.4, 3.0, 0))
    Bz.add('truss', rod(mast, top, 0.12, 8))
    const dish = new T.SphereGeometry(0.9, 24, 8, 0, TAU, 0, 0.55).rotateZ(Math.PI / 2).translate(top.x + 0.5, top.y, 0)
    Bz.add('white', dish)
    Bz.add('metal', rod(top, top.clone().add(V(0.5, 0, 0)), 0.06, 6))
    const gz = new T.Group()
    gz.name = 'Z1 truss'
    Bz.meshes(ext, gz)
    gz.userData.hull = true
    grp('truss').add(gz)
    at('z1', root, top)
  }

  // ================================================= Russian segment
  {
    // PMA-1
    const P = LAY.pma1
    const g = placed('PMA-1', V(P.x0, 0, 0), AX.nx, AX.py)
    grp('ru').add(g)
    const B = bucket('PMA-1')
    B.add('white', latheX([[0.95, 0], [1.0, 0.1], [0.98, 0.9], [0.8, 1.5], [0.62, 1.86]], 40))
    cbm(B, 0, -1)
    hull(g, B)
    const Bi = bucket('PMA-1 in')
    Bi.add('tunnel', insideOut(latheX([[0.62, -0.15], [0.62, 0.2], [0.5, 1.4], [0.4, 1.95]], 32)))
    const ig = Bi.meshes(IM, new T.Group())
    ig.userData.interior = true
    g.add(ig)
  }
  {
    // Zarya: forward adapter (Ø ~2.9 [E]) with the nadir port to Rassvet, cone, main cylinder Ø 4.1 [S]
    const P = LAY.zarya
    const g = placed('Zarya', V(P.x0, 0, 0), AX.nx, AX.py)
    grp('ru').add(g)
    const B = bucket('Zarya')
    B.add('rus', latheX([[0, 0], [0.62, 0], [0.62, 0.15], [1.25, 0.5], [1.45, 1.0], [1.45, 2.7], [1.7, 3.3], [2.05, 4.1], [2.05, 12.4], [1.55, 12.8], [0.62, 12.99], [0, 12.99]], 48))
    // the sealed zenith port and the nadir port (to Rassvet) on the forward section [S]
    for (const s of [1, -1]) B.add('metal', new T.CylinderGeometry(0.62, 0.62, 0.4, 28).translate(1.81, s * 1.55, 0))
    // the furled arrays (since 2007 [S NTRS-FGB]): short folded stacks on both sides [E]
    for (const s of [-1, 1]) {
      B.add('solar', boxAt(V(9.5, 0, s * 2.45), V(1, 0, 0), V(0, 1, 0), 3.2, 0.12, 0.8))
      B.add('truss', rod(V(9.5, 0, s * 2.05), V(9.5, 0, s * 2.2), 0.08, 6))
    }
    // Strela on Zarya [S], stowed ~1.8 m [S]
    B.add('metal', rod(V(6.0, 2.05, 0.6), V(6.0, 2.35, 0.6), 0.12, 8))
    B.add('white', rod(V(6.0, 2.42, 0.6), V(10.5, 2.42, 0.6), 0.09, 8))
    handrails(B, 2.05, 4.4, 12.2, [30, 90, 150, 210, 270, 330])
    hull(g, B)
    const segs = [{ x0: 0.3, x1: 3.6, h: 0.95, w: 0.95, c: 0.3 }, { x0: 3.6, x1: 12.6, h: 1.15, w: 1.3, c: 0.36 }]
    const res = ruInterior({ name: 'Zarya', key: 'zarya', L: P.L, r: 2.05, segs, holes: [{ x: 1.81, wall: 'D', r: 0.42, d: 1.8, n: 'CỬA XUỐNG RASSVET' }, { x: 1.81, wall: 'O', r: 0.42, d: 1.8, closed: true, n: 'CỬA TRÊN (BỊT KÍN)' }], tunnelOut: 0.1,
      extras: (Bi, ctx) => ruStowage(Bi, ctx, segs[1], 0.75) }, IM)
    res.anchors.push({ key: 'zarya:stow', name: 'KHO HÀNG ZARYA', kind: 'stowage', pos: V(8, 0, -1.2), n: V(0, 0, 1) })
    withInterior(g, res, 'ru', 'Zarya')
    at('zarya', g, V(8, 2.05, 0))
  }
  {
    // Zvezda: PkhO ball, small section Ø 2.9, cone, large section Ø 4.15, aft port [S RUS-AG]
    const P = LAY.zvezda
    const g = placed('Zvezda', V(P.x0, 0, 0), AX.nx, AX.py)
    grp('ru').add(g)
    const B = bucket('Zvezda')
    const prof = [[0, 0], [0.62, 0], [0.62, 0.1]]
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.18 + (i / 10) * Math.PI * 0.6
      prof.push([1.25 * Math.sin(a), 1.25 - 1.25 * Math.cos(a)])
    }
    prof.push([1.45, 2.4], [1.45, 6.0], [2.075, 7.2], [2.075, 12.5], [1.4, 12.9], [0.62, 12.95], [0.62, 13.1], [0, 13.1])
    B.add('rus', latheX(prof, 48))
    for (const s of [1, -1]) B.add('metal', new T.CylinderGeometry(0.62, 0.62, 0.3, 28).translate(1.25, s * 1.22, 0))
    // the two arrays (span 29.7 m [S]), 38 m² each: 12.8 x 3.0 m [D], on the large section
    for (const s of [-1, 1]) {
      B.add('truss', rod(V(10.6, 0, s * 2.07), V(10.6, 0, s * 2.7), 0.07, 6))
      for (let k = 0; k < 4; k++) {
        const cz = s * (2.7 + 1.6 * (k + 0.5) * 2)
        B.add('solar', face(V(10.6, 0.004, cz), V(0, 0, 1), V(1, 0, 0), 3.15, 3.0, V(0, 1, 0), [0, 0, 1, 2]))
        B.add('solarBack', face(V(10.6, -0.004, cz), V(0, 0, 1), V(1, 0, 0), 3.15, 3.0, V(0, -1, 0)))
      }
      B.add('truss', rod(V(10.6, 0, s * 2.7), V(10.6, 0, s * 14.85), 0.05, 6))
    }
    // windows: 22.5 cm in the PkhO and along the side [S count; E places]
    for (const [x, a] of [[1.0, 40], [1.0, 140], [1.0, 220], [1.0, 320], [8.5, 200], [8.5, 340]]) {
      const n = V(0, Math.cos(a * D2R), Math.sin(a * D2R))
      const rr = x < 2 ? 1.27 : 2.085
      const w = new T.CircleGeometry(0.12, 20)
      w.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), n))
      w.translate(x, n.y * rr, n.z * rr)
      B.add('glass', w)
    }
    B.add('metal', boxAt(V(9.2, -2.1, 0), V(1, 0, 0), V(0, 1, 0), 0.6, 0.1, 0.6)) // window 9's cover (nadir)
    handrails(B, 2.075, 7.4, 12.2, [30, 90, 150, 210, 270, 330])
    hull(g, B)
    const segs = [{ x0: 0.2, x1: 2.35, h: 0.95, w: 0.95, c: 0.3 }, { x0: 2.35, x1: 6.0, h: 0.95, w: 1.0, c: 0.3 }, { x0: 6.0, x1: 12.3, h: 1.15, w: 1.55, c: 0.4 }]
    const res = ruInterior({ name: 'Zvezda', key: 'zvezda', L: P.L, r: 1.25, segs, ends: [{ hatch: 'open' }, { hatch: 'closed' }],
      holes: [{ x: 1.25, wall: 'O', r: 0.42, d: 1.4, n: 'CỬA LÊN POISK' }, { x: 1.25, wall: 'D', r: 0.42, d: 1.4, n: 'CỬA XUỐNG NAUKA' }],
      extras: (Bi, ctx) => {
        zvezdaPost(Bi, ctx, segs[1])
        zvezdaKit(Bi, ctx, segs[2], segs[1])
      } }, IM)
    withInterior(g, res, 'ru', 'Zvezda')
    at('zvezda', g, V(9.0, 2.075, 0))
  }
  {
    // Rassvet (Zarya nadir), Poisk (Zvezda zenith), Nauka (Zvezda nadir), Prichal
    const ruVert = (name, key, origin, ax, up, L, r, extras, part = 'ru') => {
      const g = placed(name, origin, ax, up)
      grp(part).add(g)
      const B = bucket(name)
      B.add('rus', latheX([[0, 0], [0.62, 0], [0.62, 0.25], [r - 0.2, 0.55], [r, 0.8], [r, L - 0.8], [r - 0.2, L - 0.55], [0.62, L - 0.25], [0.62, L], [0, L]], 40))
      handrails(B, r, 1.0, L - 1.0, [0, 60, 120, 180, 240, 300])
      extras?.(B)
      hull(g, B)
      const seg = { x0: 0.3, x1: L - 0.3, h: Math.min(0.95, r - 0.35), w: Math.min(0.95, r - 0.35), c: 0.28 }
      const res = ruInterior({ name, key, L, r, segs: [seg], extras: (Bi, ctx) => ruStowage(Bi, ctx, seg, 0.45) }, IM)
      withInterior(g, res, part, name)
      at(key, g, V(L * 0.5, r, 0))
      return g
    }
    const RV = LAY.rassvet
    ruVert('Rassvet', 'rassvet', V(LAY.zarya.xn, RV.y0, 0), AX.ny, AX.px, RV.L, RV.r)
    const PO = LAY.poisk
    ruVert('Poisk', 'poisk', V(LAY.zvezda.xb, PO.y0, 0), AX.py, AX.nx, PO.L, PO.r, (B) => {
      // the two Ø 1 m EVA hatches on opposite sides [S] and Strela [S]
      for (const s of [-1, 1]) B.add('metal', new T.CylinderGeometry(0.55, 0.55, 0.06, 28).rotateX(Math.PI / 2).translate(2.2, 0, s * PO.r))
      B.add('metal', rod(V(1.4, PO.r, 0), V(1.4, PO.r + 0.3, 0), 0.12, 8))
      B.add('white', rod(V(1.4, PO.r + 0.38, 0), V(3.4, PO.r + 0.38, 0), 0.09, 8))
    })
    const NA = LAY.nauka
    {
      const g = placed('Nauka', V(LAY.zvezda.xb, NA.y0, 0), AX.ny, AX.px)
      grp('ru').add(g)
      const B = bucket('Nauka')
      B.add('rus', latheX([[0, 0], [0.62, 0], [0.62, 0.3], [1.0, 0.6], [1.45, 1.6], [1.45, 4.2], [2.125, 5.0], [2.125, 11.3], [1.6, 11.6], [1.25, 12.0], [1.25, 12.6], [0.62, 13.0], [0.62, 13.12], [0, 13.12]], 48))
      // the two arrays (span 23.9 m [S ZAK]) [E size 9.8 x 2.3]
      for (const s of [-1, 1]) {
        B.add('truss', rod(V(8.0, 0, s * 2.12), V(8.0, 0, s * 2.6), 0.06, 6))
        for (let k = 0; k < 3; k++) {
          const cz = s * (2.6 + 3.25 * (k + 0.5))
          B.add('solar', face(V(8.0, 0.004, cz), V(0, 0, 1), V(1, 0, 0), 3.2, 2.3, V(0, 1, 0), [0, 0, 1, 2]))
          B.add('solarBack', face(V(8.0, -0.004, cz), V(0, 0, 1), V(1, 0, 0), 3.2, 2.3, V(0, -1, 0)))
        }
      }
      // ERA folded along the hull (11.3 m [S]; 2 limbs of ~5 m) on the module's +x face [E]
      const e0 = V(4.6, 2.2, 0.0)
      const e1 = V(9.6, 2.25, 0.3)
      const e2 = V(5.0, 2.35, 0.75)
      B.add('metal', rod(V(4.6, 2.125, 0), e0, 0.14, 8))
      B.add('white', rod(e0, e1, 0.12, 10))
      B.add('white', rod(e1, e2, 0.12, 10))
      // the ERA airlock on the docking sphere (+x) [S] and the big window [E]
      B.add('white', new T.CylinderGeometry(0.6, 0.6, 1.1, 24).rotateZ(Math.PI / 2).translate(12.2, 1.7, 0))
      handrails(B, 2.125, 5.3, 11.0, [30, 90, 150, 210, 270, 330])
      hull(g, B)
      const segs = [{ x0: 0.3, x1: 4.6, h: 0.95, w: 0.95, c: 0.3 }, { x0: 4.6, x1: 11.3, h: 1.15, w: 1.4, c: 0.38 }, { x0: 11.3, x1: 12.85, h: 0.85, w: 0.85, c: 0.26 }]
      const res = ruInterior({ name: 'Nauka', key: 'nauka', L: NA.L, r: 2.125, segs,
        extras: (Bi) => {
          // the third Russian cabin and the second ASU toilet [S] (places [E])
          const c = V(6.0, 0, 1.4 - 0.36)
          Bi.add('ru:wall', boxAt(c, V(1, 0, 0), V(0, 1, 0), 0.85, 1.89, 0.72))
          Bi.add('cq', face(c.clone().setZ(1.4 - 0.725), V(1, 0, 0), V(0, 1, 0), 0.7, 1.7, V(0, 0, -1)))
          const t = V(10.4, 0, -(1.4 - 0.4))
          Bi.add('ru:green', boxAt(t, V(1, 0, 0), V(0, 1, 0), 0.8, 1.7, 0.75))
        } }, IM)
      res.anchors.push({ key: 'nauka:cabin', name: 'CABIN NGỦ THỨ BA', kind: 'cabin', pos: V(6.0, 0, 0.67), n: V(0, 0, -1) })
      withInterior(g, res, 'ru', 'Nauka')
      at('nauka', g, V(8.0, 2.125, 0))
      at('era', g, e1)
    }
    {
      // Prichal: a Ø 3.3 m ball with 6 ports (4 lateral covered) [S]
      const P = LAY.prichal
      const g = placed('Prichal', V(LAY.zvezda.xb, P.yc + P.r, 0), AX.ny, AX.px)
      grp('ru').add(g)
      const B = bucket('Prichal')
      B.add('rus', new T.SphereGeometry(P.r, 40, 24).translate(P.r, 0, 0))
      for (const d of [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)]) {
        const g2 = new T.CylinderGeometry(0.62, 0.62, 0.35, 24)
        g2.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d))
        const c = V(P.r, 0, 0).addScaledVector(d, P.r - 0.05)
        g2.translate(c.x, c.y, c.z)
        B.add(Math.abs(d.x) > 0.5 ? 'metal' : 'white', g2)
      }
      hull(g, B)
      const seg = { x0: 0.3, x1: 3.0, h: 0.9, w: 0.9, c: 0.28 }
      withInterior(g, ruInterior({ name: 'Prichal', key: 'prichal', L: 3.3, r: P.r, segs: [seg] }, IM), 'ru', 'Prichal')
      at('prichal', g, V(P.r, P.r, 0))
    }
  }

  // ================================================= the truss, the arrays, the radiators
  const TR = LAY.truss
  const wings = []
  const sarjs = []
  const trrjs = []
  {
    const Bt = bucket('Truss')
    const lattice = (Bt, z0, z1, w = TR.w, bay = 2.3) => {
      const h = w / 2
      const n = Math.max(1, Math.round(Math.abs(z1 - z0) / bay))
      const c = [[-h, -h], [h, -h], [h, h], [-h, h]]
      for (const [a, b] of c) Bt.add('truss', rod(V(a, b, z0), V(a, b, z1), 0.1, 6))
      for (let i = 0; i <= n; i++) {
        const z = z0 + ((z1 - z0) * i) / n
        for (let k = 0; k < 4; k++) {
          const [a0, b0] = c[k]
          const [a1, b1] = c[(k + 1) % 4]
          Bt.add('truss', rod(V(a0, b0, z), V(a1, b1, z), 0.06, 5))
          if (i < n) Bt.add('truss', rod(V(a0, b0, z), V(a1, b1, z + (z1 - z0) / n), 0.045, 4))
        }
      }
    }
    const rr = rng(31)
    const orus = (Bt, z0, z1, faces = ['-y', '+y', '-x', '+x']) => {
      const h = TR.w / 2
      for (let z = Math.min(z0, z1) + 0.4; z < Math.max(z0, z1) - 1.2; z += 1.3 + rr() * 0.8) {
        for (const f of faces) {
          if (rr() < 0.35) continue
          const L = 0.8 + rr() * 1.0
          const t = 0.4 + rr() * 0.4
          const s = 1.0 + rr() * 1.6
          const k = rr() < 0.75 ? 'oru' : rr() < 0.5 ? 'white' : 'kapton'
          const o = (rr() - 0.5) * (TR.w - s - 0.4)
          const c = f === '-y' ? V(o, -h - t / 2, z + L / 2) : f === '+y' ? V(o, h + t / 2, z + L / 2) : f === '-x' ? V(-h - t / 2, o, z + L / 2) : V(h + t / 2, o, z + L / 2)
          const U = f.endsWith('y') ? V(1, 0, 0) : V(0, 1, 0)
          const W = f.endsWith('y') ? V(0, 1, 0) : V(1, 0, 0)
          Bt.add(k, boxAt(c, U, W, s, t, L))
        }
      }
    }
    // inboard: P3..S3 (|z| <= 25.4), fixed to the station
    lattice(Bt, -25.4, 25.4)
    orus(Bt, -25.4, 25.4)
    // the Mobile Transporter's rails along the forward face [S rails; E face]
    for (const y of [-1.4, 1.4]) Bt.add('metal', rod(V(TR.w / 2 + 0.08, y, -20), V(TR.w / 2 + 0.08, y, 20), 0.06, 6))
    // S0's 4 struts to Destiny [S]
    for (const [dx, dz] of [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) {
      const zb = dz * 1.3
      Bt.add('truss', rod(V(dx, -TR.w / 2, dz), V(dx * 1.1, Math.sqrt(LAY.destiny.r ** 2 - zb * zb) - TR.y - 0.03, zb), 0.12, 6))
    }
    // the inboard ELC pallets and AMS-02 on S3/P3 [S count, E placement]
    for (const [z, up] of [[-23, -1], [-23, 1], [23, -1], [23, 1]]) Bt.add('oru', boxAt(V(0, up * (TR.w / 2 + 0.5), z), V(1, 0, 0), V(0, 1, 0), 4.3, 1.0, 3.2))
    Bt.add('metal', boxAt(V(0, TR.w / 2 + 2.6, 21.5), V(1, 0, 0), V(0, 1, 0), 3.0, 3.2, 3.2)) // AMS-02 on S3 upper [S]
    Bt.add('white', new T.TorusGeometry(1.3, 0.35, 10, 32).rotateX(Math.PI / 2).translate(0, TR.w / 2 + 3.0, 21.5))
    // the S-band antenna and the UHF on S1/P1 [E]
    for (const s of [-1, 1]) {
      const p = V(0, TR.w / 2 + 0.2, s * 12)
      Bt.add('truss', rod(p, p.clone().add(V(0, 1.4, 0)), 0.08, 6))
      Bt.add('white', new T.SphereGeometry(0.5, 16, 8, 0, TAU, 0, 0.5).translate(p.x, p.y + 1.4, p.z))
    }
    const gt = new T.Group()
    gt.name = 'Integrated truss (P3..S3)'
    gt.position.set(TR.x, TR.y, 0)
    Bt.meshes(ext, gt)
    grp('truss').add(gt)
    at('truss', root, V(TR.x, TR.y + TR.w / 2, 14))
    at('s0', root, V(TR.x, TR.y + TR.w / 2, 0))
    at('ams', root, V(TR.x, TR.y + TR.w / 2 + 3.4, 21.5))

    // the two SARJs (Ø ~3 m [S]) and everything outboard of them, which they turn
    for (const side of [-1, 1]) {
      const sarj = new T.Group()
      sarj.name = side > 0 ? 'Starboard SARJ' : 'Port SARJ'
      sarj.position.set(TR.x, TR.y, 0)
      grp('truss').add(sarj)
      sarjs.push(sarj)
      const Bo = bucket(sarj.name)
      Bo.add('metal', new T.CylinderGeometry(2.4, 2.4, 1.2, 32).rotateX(Math.PI / 2).translate(0, 0, side * LAY.sarj))
      const zs = (a, b) => [side * a, side * b]
      // S4/P4 lattice to the inboard IEA, S5, S6 lattice to the outboard IEA
      lattice(Bo, ...zs(25.4, 30.5))
      orus(Bo, ...zs(26.6, 30.5), ['-y', '+y'])
      lattice(Bo, ...zs(34.5, 36.5), 3.6)
      lattice(Bo, ...zs(36.5, 46.4))
      orus(Bo, ...zs(36.5, 46.4), ['-y', '+y', '-x'])
      for (const zc of LAY.ieas) {
        const z = side * zc
        // the IEA box: batteries, the beta gimbals top and bottom [S]
        Bo.add('oru', boxAt(V(0, 0, z), V(1, 0, 0), V(0, 1, 0), 4.4, 4.4, 4.0))
        Bo.add('dark', boxAt(V(-1.2, 0, z), V(1, 0, 0), V(0, 1, 0), 1.0, 4.42, 3.2))
        // the PV radiator: 3.12 x 13.6 m, 7 panels [S ATCS], aft of the IEA [E]
        const rad = new T.Group()
        for (let k = 0; k < 7; k++) Bo.add('radiator', face(V(-2.2 - 0.95 - k * 1.94, 0, z), V(1, 0, 0), V(0, 0, 1), 1.88, 3.12, V(0, 1, 0), [0, 0, 1, 1]))
        Bo.add('truss', rod(V(-2.2, 0, z - 1.4), V(-15.8, 0, z - 1.4), 0.05, 5))
        Bo.add('truss', rod(V(-2.2, 0, z + 1.4), V(-15.8, 0, z + 1.4), 0.05, 5))
        void rad
      }
      const go = new T.Group()
      Bo.meshes(ext, go)
      sarj.add(go)
      // the wings: 2 per IEA, top and bottom, each on its beta gimbal [S]
      for (const zc of LAY.ieas) {
        const z = side * zc
        for (const dir of [1, -1]) {
          const beta = new T.Group()
          beta.position.set(0, dir * 2.2, z)
          // the lower wing is the upper one turned over about x, so both blankets face the same way (+x at alpha 0)
          beta.rotation.x = dir > 0 ? 0 : Math.PI
          sarj.add(beta)
          const id = channel(side, zc, dir)
          const w = buildWing(ext, IROSA.has(id))
          w.name = `Wing ${id}`
          beta.add(w)
          wings.push({ beta, id, side, dir, irosa: IROSA.has(id) })
          if (dir > 0) at(`wing:${id}`, w, V(0, 20, 0))
          else at(`wing:${id}`, w, V(0, 20, 0))
        }
      }
      at(side > 0 ? 'sarjS' : 'sarjP', sarj, V(0, 2.4, side * LAY.sarj))
    }
    // the HRS radiator wings on S1/P1: 3 ORUs (23.3 x 3.4 m, 8 panels each [S ATCS]) on a TRRJ beam [E angle]
    for (const side of [-1, 1]) {
      const trrj = new T.Group()
      trrj.name = side > 0 ? 'S1 HRS radiator (TRRJ)' : 'P1 HRS radiator (TRRJ)'
      trrj.position.set(TR.x - TR.w / 2, TR.y - TR.w / 2, 0)
      grp('truss').add(trrj)
      trrjs.push(trrj)
      const Br = bucket(trrj.name)
      Br.add('metal', rod(V(0, 0, side * 9.6), V(0, 0, side * 20.6), 0.16, 10))
      for (let o = 0; o < 3; o++) {
        const zc = side * (9.9 + 1.7 + o * 3.5)
        for (let p = 0; p < 8; p++) {
          const y = -0.4 - (p + 0.5) * (23.3 / 8)
          Br.add('radiator', face(V(0, y, zc), V(0, 1, 0), V(0, 0, 1), 23.3 / 8 - 0.06, 3.4, V(1, 0, 0), [0, 0, 1, 1]))
        }
        Br.add('truss', rod(V(0, 0, zc - 1.7), V(0, -23.7, zc - 1.7), 0.04, 5))
        Br.add('truss', rod(V(0, 0, zc + 1.7), V(0, -23.7, zc + 1.7), 0.04, 5))
      }
      const gr = new T.Group()
      Br.meshes(ext, gr)
      trrj.add(gr)
      at(side > 0 ? 'hrsS' : 'hrsP', gr, V(0, -12, side * 15))
    }
  }

  // ================================================= the Mobile Base System and Canadarm2 [S sizes; E pose]
  {
    const Ba = bucket('Canadarm2')
    const mbs = V(TR.x + TR.w / 2 + 1.55, TR.y, 0)
    Ba.add('white', boxAt(mbs, V(1, 0, 0), V(0, 1, 0), 2.9, 4.5, 5.7))
    Ba.add('dark', boxAt(mbs.clone().add(V(1.46, 0, 0)), V(1, 0, 0), V(0, 1, 0), 0.04, 3.0, 4.0))
    Ba.add('metal', rod(mbs.clone().add(V(-1.45, 0, -2)), mbs.clone().add(V(-1.55 - 0.02, 0, -2)), 0.3, 8))
    // shoulder on the MBS top, boom 1 up (7.1 m [E]), elbow, boom 2 to port (7.1 m), wrist, LEE pointing down [E]
    const sh0 = mbs.clone().add(V(0.4, 2.25, 0))
    const sh = sh0.clone().add(V(0, 0.9, 0))
    const el = sh.clone().add(V(0, 7.1, 0))
    const wr = el.clone().add(V(0, 0, -7.1))
    Ba.add('metal', rod(sh0, sh, 0.22, 12))
    Ba.add('dark', new T.SphereGeometry(0.33, 16, 12).translate(sh.x, sh.y, sh.z))
    Ba.add('white', rod(sh, el, 0.18, 14))
    Ba.add('dark', new T.SphereGeometry(0.33, 16, 12).translate(el.x, el.y, el.z))
    Ba.add('white', rod(el, wr, 0.18, 14))
    Ba.add('dark', new T.SphereGeometry(0.3, 16, 12).translate(wr.x, wr.y, wr.z))
    Ba.add('metal', rod(wr, wr.clone().add(V(0, -1.2, 0)), 0.2, 12))
    Ba.add('dark', rod(wr.clone().add(V(0, -1.2, 0)), wr.clone().add(V(0, -1.5, 0)), 0.25, 12))
    // the boom cameras [S 4 cameras]
    for (const p of [sh.clone().lerp(el, 0.3), el.clone().lerp(wr, 0.7)]) Ba.add('dark', boxAt(p.clone().add(V(0.26, 0, 0)), V(1, 0, 0), V(0, 1, 0), 0.2, 0.2, 0.25))
    const ga = new T.Group()
    ga.name = 'Canadarm2 + MBS'
    Ba.meshes(ext, ga)
    grp('arm').add(ga)
    at('mbs', root, mbs.clone().add(V(1.45, 0, 2)))
    at('arm', root, el)
    at('armWrist', root, wr)
  }

  // ================================================= the 8 visiting vehicles of 2 Dec 2025 [S FACTS §1.3]
  const vv = grp('visitors')
  const vehicle = (key, obj, origin, dir, spin = 0) => {
    const g = new T.Group()
    g.name = key
    g.add(obj)
    obj.rotation.y = spin
    g.quaternion.setFromUnitVectors(V(0, 1, 0), dir)
    g.position.copy(origin)
    vv.add(g)
    return g
  }
  const ext2 = ext
  {
    const dk = (name, origin, dir) => {
      const d = buildDragon()
      d.setNose(1)
      d.root.updateMatrixWorld(true)
      const ay = d.anchors.dock.getWorldPosition(V()).y - 0.1
      if (opts.finish !== false) finish(d.root)
      const b = bake(d.root, name)
      // Dragon's frame: +y up the axis from the trunk; nose (docking face) at ay. dir = where the nose points (at the
      // port), so the trunk lies away from the station.
      const g = new T.Group()
      g.add(b)
      b.position.y = -ay
      const v = vehicle(name, g, origin, dir)
      return v
    }
    dk('Cargo Dragon CRS-33', V(LAY.dragonFwd, 0, 0), V(-1, 0, 0))
    dk('Crew-11 Dragon Endeavour', V(LAY.harmony.xr, LAY.dragonUp, 0), V(0, -1, 0))
    at('dragonFwd', root, V(LAY.dragonFwd + 5.5, 2.0, 0))
    at('dragonUp', root, V(LAY.harmony.xr + 1.9, LAY.dragonUp + 5.0, 0))
  }
  vehicle('HTV-X1', htvx(ext2), V(LAY.harmony.xr, LAY.htvx.y0, 0), V(0, -1, 0), 0)
  at('htvx', root, V(LAY.harmony.xr + 2.2, LAY.htvx.y0 - 4, 0))
  vehicle('Cygnus XL NG-23', cygnusXL(ext2), V(LAY.unity.xr, LAY.cygnus.y0, 0), V(0, -1, 0), Math.PI / 2)
  at('cygnus', root, V(LAY.unity.xr + 1.5, LAY.cygnus.y0 - 3.5, 0))
  vehicle('Soyuz MS-28', soyuzMS(ext2), V(LAY.zarya.xn, LAY.soyuz28, 0), V(0, -1, 0),Math.PI / 2)
  at('soyuz28', root, V(LAY.zarya.xn + 1.1, LAY.soyuz28 - 4, 0))
  vehicle('Soyuz MS-27', soyuzMS(ext2), V(LAY.zvezda.xb, LAY.soyuz27, 0), V(0, -1, 0),Math.PI / 2)
  at('soyuz27', root, V(LAY.zvezda.xb + 1.1, LAY.soyuz27 - 4, 0))
  vehicle('Progress MS-31', soyuzMS(ext2, { progress: true }), V(LAY.zvezda.xb, LAY.progress31, 0), V(0, 1, 0),Math.PI / 2)
  at('progress31', root, V(LAY.zvezda.xb + 1.1, LAY.progress31 + 3.5, 0))
  vehicle('Progress MS-32', soyuzMS(ext2, { progress: true }), V(LAY.progress32, 0, 0), V(-1, 0, 0),Math.PI / 2)
  at('progress32', root, V(LAY.progress32 - 3.5, 1.1, 0))

  if (opts.finish !== false) finish(root)

  /** alpha: SARJ angle (rad, about +z); betas: one angle for every wing or a function (wing) -> angle */
  const setArrays = (alpha = 0, beta = 0) => {
    for (const s of sarjs) s.rotation.z = alpha
    for (const w of wings) w.beta.rotation.y = typeof beta === 'function' ? beta(w) : beta
  }
  /** k: the HRS radiators' TRRJ angle, 0 = straight down, 1 = 70° aft (the default pose) [M] */
  const setRadiators = (ang = 70 * D2R) => {
    for (const t of trrjs) t.rotation.z = -ang
  }
  setRadiators()
  return { root, groups, anchors, inside, setArrays, setRadiators, wings, sarjs, mats: M, imats: IM, LAY }
}

// the wing channels (FACTS §4.1 [S WP-ROSA]): P6 2B 4B, P4 2A 4A, S4 1A 3A, S6 1B 3B; top/bottom per IEA [E]
function channel(side, zc, dir) {
  const outb = zc > 40
  if (side < 0) return outb ? (dir > 0 ? '2B' : '4B') : dir > 0 ? '4A' : '2A'
  return outb ? (dir > 0 ? '3B' : '1B') : dir > 0 ? '1A' : '3A'
}
// iROSAs fitted on 2 Dec 2025: 2B, 4B, 3A, 4A, 1A, 1B; not 2A, 3B [S]
const IROSA = new Set(['2B', '4B', '3A', '4A', '1A', '1B'])

/** one solar array wing along +y from its beta gimbal: mast canister, 2 blankets, the mast, the tip box; an iROSA */
function buildWing(mat, irosa) {
  const B = bucket('Wing')
  const Lw = 35.05
  const bw = 4.9 // blanket width [E]; 11.58 m across both with the mast gap [S]
  const L0 = 1.2
  const L1 = Lw - 0.6
  B.add('dark', boxAt(V(0, 0.6, 0), V(1, 0, 0), V(0, 1, 0), 0.9, 1.2, 11.58)) // the blanket boxes at the base
  B.add('metal', boxAt(V(0, 0.6, 0), V(1, 0, 0), V(0, 1, 0), 1.1, 1.0, 1.1)) // the mast canister
  B.add('metal', rod(V(0, 1.1, 0), V(0, L1, 0), 0.22, 4)) // the FAST mast (a square lattice, drawn as a bar)
  B.add('dark', boxAt(V(0, L1 + 0.3, 0), V(1, 0, 0), V(0, 1, 0), 0.4, 0.6, 11.58)) // tip box
  for (const s of [-1, 1]) {
    const cz = s * (11.58 / 2 - bw / 2)
    const len = L1 - L0
    B.add('solar', face(V(0.02, (L0 + L1) / 2, cz), V(0, 0, 1), V(0, 1, 0), bw, len, V(1, 0, 0), [0, 0, 1, len / 1.6]))
    B.add('solarBack', face(V(-0.02, (L0 + L1) / 2, cz), V(0, 0, 1), V(0, 1, 0), bw, len, V(-1, 0, 0)))
    // the tension wires along the blanket edges
    B.add('metal', rod(V(0, L0, cz + s * (bw / 2)), V(0, L1, cz + s * (bw / 2)), 0.02, 4))
  }
  if (irosa) {
    // iROSA: 18.3 x 6.0 m [S] on a bracket at the canister end, canted 10° off the legacy wing [S], sun side (+x)
    const tilt = 10 * D2R
    const n = V(Math.cos(tilt), -Math.sin(tilt), 0)
    const along = V(Math.sin(tilt), Math.cos(tilt), 0)
    const c0 = V(0.8, 1.5, 0)
    const c = c0.clone().addScaledVector(along, 18.3 / 2)
    B.add('irosa', face(c, V(0, 0, 1), along, 6.0, 18.3, n, [0, 0, 1, 18.3 / 1.6]))
    B.add('solarBack', face(c.clone().addScaledVector(n, -0.02), V(0, 0, 1), along, 6.0, 18.3, n.clone().negate()))
    for (const s of [-1, 1]) B.add('metal', rod(c0.clone().add(V(0, 0, s * 3.0)), c0.clone().addScaledVector(along, 18.3).add(V(0, 0, s * 3.0)), 0.07, 6))
    B.add('metal', rod(V(0, 1.2, 0), c0, 0.08, 6))
    B.add('metal', boxAt(c0, V(0, 0, 1), along, 6.3, 0.3, 0.3))
  }
  return B.meshes(mat, new T.Group())
}

/** the tour paths (world metres): the walk through the station and the way down into the Cupola */
export const PATH = {
  tour: [
    [LAY.zvezda.x0 - 11.2, 0.05, 0],
    [LAY.zvezda.x0 - 7.0, 0.05, 0],
    [LAY.zvezda.xb, 0.05, 0],
    [LAY.zarya.x0 - 9.0, 0.05, 0],
    [LAY.zarya.x0 - 2.0, 0.05, 0],
    [LAY.unity.x0 - 0.8, 0.05, 0],
    [LAY.unity.xr, 0.05, 0],
    [LAY.destiny.x0 + 4.2, 0.05, 0],
    [LAY.harmony.xr - 0.6, 0.05, 0],
    [LAY.harmony.xr, 0.05, -1.2],
    [LAY.harmony.xr, 0.05, LAY.kibo.z0 - 3.5],
    [LAY.harmony.xr, 0.05, LAY.elm.z],
  ],
  cupola: [
    [LAY.unity.xr + 3.0, 0.05, 0],
    [LAY.unity.xr, 0.05, 0],
    [LAY.unity.xr, 0.05, LAY.node3.zr + 0.7],
    [LAY.unity.xr, -0.6, LAY.node3.zr],
    [LAY.unity.xr, LAY.cupola.y0 - 0.55, LAY.node3.zr],
  ],
}
export { WALL }
