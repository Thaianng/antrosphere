// Viking Orbiter (VO-75, Viking 1 and 2, 1975-80) with the Viking Lander Capsule; shared by the teardown pages and the GLB
// export (browser-safe: three.js only). Metres. Numbers and tags: scripts/crafts/VIKING-ORBITER-FACTS.md ([S] sourced,
// [D] derived, [E] estimate / read off a drawing, [M] MODEL). Main source: NASA RP-1027 vol. II (Holmberg et al. 1980).
//
// Frame (FACTS "Frame"): model x = VO +X, model y = VO -Z (the Sun line in cruise: engine, propulsion module and the cell
// faces of the arrays look +y), model z = VO +Y. y = 0 is the bus's Sun-side ring (the four V S/C separation points, taken
// as V S/C Z = 0 [E]), so the engine gimbal sits at y = 1.6 ([S] Z = -1.6 m) and the capsule's support fittings at
// y = -1.95 ([S] Z = +1.95 m). The lander capsule hangs below (-y), aeroshell apex toward the bus [S].
//  - bus: an octagonal ring 0.457 m high, faces alternately 1.397 m (long, on the diagonals) and 0.508 m (short, on the
//    axes) [S]; 16 bays, louvres / white plates / blankets per RP-1027 table 5 [S]; polished corner shields [S];
//  - propulsion module on the Sun side: two 0.9 x 1.45 m tanks (MMH, N2O4) side by side in one blanketed enclosure
//    with four solar energy controllers [S], the helium sphere at the bus end [S/E], the ring truss and the 1.34 kN engine
//    on its gimbal (60:1 bell, 26.7 cm exit, beryllium chamber, radiation-cooled extension) [S];
//  - four solar wings on outriggers at the short faces (bays 1, 5, 9, 13), two 1.57 x 1.23 m subpanels each, 9.75 m tip
//    to tip [S]; nitrogen jets on the tips (pitch on +-z, yaw/roll on +-x) [S]; the relay helix on the back of the +z
//    outboard subpanel [S];
//  - HGA 1.47 m on an az/el gimbal outboard of bay 3 [S], scan platform (2 VIS, IRTM, MAWD) outboard of bay 7 hanging on
//    the lander side [S], LGA post from bay 9 up the Sun line [S], Canopus tracker [S/E].
// buildVikingOrbiter(opts) -> {root, groups, pivots, anchors, mat, setWings, setHga, setScan, setEngine, dims}
//   opts: wings (0 stowed .. 1 deployed, 1), hga ('deployed' | 'stowed'), vlca (false: the VLC adapter truss + bioshield base
//   that stayed on the orbiter until after landing), fill (propellant 0..1, 0.6), finish.
// buildVikingStack(opts): the cruise stack, orbiter + VLCA + bioshield base + the capsule (aeroshell + base cover) under
//   pivot_lander_separation. buildVikingCapsule(opts): the capsule alone (+ setOpen nothing: exterior only).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { finish, metresTex, paintPanelTex, blanketTex, foilTex, pivot, markPivot, markCutaway } from './finish.mjs'

const PI = Math.PI
const D2R = PI / 180
export const VO = {
  bus: { h: 0.457, long: 1.397, short: 0.508, dS: 1.242, dL: 1.058, depth: 0.36 }, // [S h/long/short, D dS/dL, E depth]
  tank: { R: 0.45, L: 1.45, x: 0.46, y0: -0.11 }, // [S 0.9 x 1.4(55 in)/1.45(57 in), E placement]
  he: { R: 0.315, y: -0.28 }, // [S 0.63 m sphere, E place]
  encl: { half: 0.46, bevel: 0.06, top: 1.36 }, // [E]
  ringTruss: { y: 1.4, R: 0.3 }, // [E] ~ Z -1.34..-1.4 (3.29 m from the capsule fittings [S NSSDC])
  eng: { gimbal: 1.6, rt: 0.0172, re: 0.1335, rc: 0.045 }, // [S gimbal Z, exit 26.7 cm, throat 3.44 cm; E chamber]
  wing: { hinge: 1.69, L: 1.57, W: 1.23, gap: 0.03 }, // [S subpanel, D hinge so the tip is at 4.875]
  hga: { D: 1.47, fD: 0.3795, boom: 0.35, y: -0.55 }, // [S D, f/D; E mount]
  scan: { y: -0.6, r: 1.36 }, // [E]
  lga: { r: 1.15, top: 2.4 }, // [E]
  cap: { ring: -2.1, D: 3.54, Rn: 0.8763, half: 70, len: 1.66, bs: 0.064, bsR: 1.85, fit: { r: 1.53, y: -1.95 } }, // [S QRG / V2; D ring]
}
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647)
const hasDOM = () => typeof document !== 'undefined'

// ------------------------------------------------------------ textures at a physical scale
function canvasTex(N, draw, tileM, srgb = true) {
  if (!hasDOM()) return null
  const c = document.createElement('canvas'); c.width = c.height = N
  draw(c.getContext('2d'), N)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  return metresTex(t, tileM)
}
/** 2 x 2 cm silicon cells in strings (Fig. 80a): blue-black with silver interconnects, a whiter bus bar every 10 cells;
 *  one 1024 px tile = 0.4 m = 20 x 20 cells */
const cellTex = () => canvasTex(1024, (g, N) => {
  const R = rng(31), n = 20, c = N / n
  g.fillStyle = '#c3c6c9'; g.fillRect(0, 0, N, N)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const t = 0.9 + 0.2 * R()
    g.fillStyle = `rgb(${24 * t | 0},${32 * t | 0},${54 * t | 0})`
    g.fillRect(i * c + 2, j * c + 3, c - 4, c - 6)
    // grid fingers and the cover glass glint
    g.fillStyle = 'rgba(170,178,190,0.35)'; for (let k = 1; k < 6; k++) g.fillRect(i * c + 2, j * c + 3 + k * (c - 6) / 6, c - 4, 1)
    g.fillStyle = 'rgba(200,210,230,0.18)'; g.fillRect(i * c + 2, j * c + 3, c - 4, 4)
    g.fillStyle = 'rgba(150,156,166,0.9)'; g.fillRect(i * c + c * 0.1, j * c, c * 0.8, 3) // tab
  }
  g.fillStyle = 'rgba(225,228,232,0.95)'; g.fillRect(0, 0, N, 5); g.fillRect(0, N / 2, N, 4)
}, 0.4)
/** louvre blade stock: polished aluminium, faint lengthwise brushing (tile 0.4 m) */
const polishTex = (seed) => canvasTex(512, (g, N) => {
  const R = rng(seed)
  const gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, '#d9dde2'); gr.addColorStop(0.5, '#aeb3ba'); gr.addColorStop(1, '#d1d5da')
  g.fillStyle = gr; g.fillRect(0, 0, N, N)
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '70,74,80'},${0.03 + 0.05 * R()})`; g.fillRect(R() * N, R() * N, 1, 40 + R() * 200) }
}, 0.4)
/** SLA-561V in its phenolic honeycomb: salmon-tan elastomer with the 3/8 in hex cells showing (tile 0.2 m) */
const slaTex = () => canvasTex(512, (g, N) => {
  const R = rng(57)
  g.fillStyle = '#b57452'; g.fillRect(0, 0, N, N)
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '230,190,160' : '90,50,30'},${0.04 + 0.05 * R()})`; g.fillRect(R() * N, R() * N, 2 + R() * 9, 2 + R() * 9) }
  const s = N / 21 / 2 // hex radius in px (0.2 m / 21 cells across)
  g.strokeStyle = 'rgba(120,70,44,0.55)'; g.lineWidth = 1.4
  const w = s * Math.sqrt(3)
  for (let row = -1; row < N / (1.5 * s) + 1; row++) for (let col = -1; col < N / w + 1; col++) {
    const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * 1.5 * s
    g.beginPath(); for (let k = 0; k <= 6; k++) { const a = PI / 6 + k * PI / 3; g[k ? 'lineTo' : 'moveTo'](cx + s * Math.cos(a), cy + s * Math.sin(a)) } g.stroke()
  }
}, 0.2)

export const VO_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}, kind) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    if (kind !== undefined) m.userData.kind = kind
    return m
  }
  const pol = polishTex(5)
  const tex = (t, fallback) => (t ? { map: t, color: 0xffffff } : { color: fallback })
  const whiteT = paintPanelTex({ base: '#e8e7e1', panelW: 0.5, panelH: 0.45, rivetPitch: 0.03, grime: 0.12, streaks: 0, seed: 61, tileM: 1.0 })
  const blackT = blanketTex({ base: '#2a2a2d', seed: 71, tileM: 0.8 })
  const silverT = blanketTex({ base: '#c4c7cb', seed: 73, tileM: 1.0, gloss: true })
  const goldT = foilTex({ base: '#c99b3d', seed: 77, tileM: 0.6, size: 512 })
  const bsT = paintPanelTex({ base: '#cfd2d4', panelW: 0.9, panelH: 0.7, rivetPitch: 0.06, grime: 0.08, streaks: 0, seed: 81, tileM: 1.8, size: 512 })
  const coverT = paintPanelTex({ base: '#ecebe6', panelW: 0.7, panelH: 0.6, rivetPitch: 0.05, grime: 0.15, streaks: 0.1, seed: 83, tileM: 1.4, size: 512 })
  return {
    white: std('White paint (shear plates)', whiteT ? 0xffffff : 0xe8e7e1, 0.6, 0.02, { map: whiteT }, 'paint'),
    whiteDish: std('HGA reflector (white paint)', 0xeeede8, 0.55, 0.0, { side: T.DoubleSide }, 'paint'),
    dishBack: std('HGA reflector back (graphite-epoxy)', 0x55575a, 0.6, 0.2, { side: T.DoubleSide }, 'paint'),
    black: std('Black MLI outer layer', 0xffffff, 0.75, 0.15, { ...tex(blackT, 0x2a2a2d), side: T.DoubleSide }, 'foil'),
    silver: std('Aluminised MLI (propulsion enclosure)', 0xffffff, 0.35, 0.75, { ...tex(silverT, 0xc4c7cb), side: T.DoubleSide }, 'foil'),
    gold: std('Gold Kapton (instrument wrap)', 0xffffff, 0.35, 0.85, { ...tex(goldT, 0xc99b3d) }, 'foil'),
    louver: std('Louvre blades (polished aluminium)', 0xffffff, 0.16, 0.95, { ...tex(pol, 0xc8ccd2) }, 'brushed'),
    polished: std('Polished aluminium shields', 0xffffff, 0.2, 0.95, { ...tex(pol, 0xc8ccd2) }, 'brushed'),
    alu: std('Aluminium structure', 0xa9adb2, 0.4, 0.85, {}, 'brushed'),
    ti: std('Titanium struts', 0x8d9298, 0.38, 0.85, {}, 'brushed'),
    frame: std('Panel frame (black anodised aluminium)', 0x222326, 0.5, 0.5, {}, 'brushed'),
    cells: std('Solar cells (2 x 2 cm, cover glass)', 0xffffff, 0.25, 0.4, { ...tex(cellTex(), 0x1b2335) }, null),
    panelBack: std('Solar panel back (white paint)', 0xffffff, 0.65, 0.02, { ...tex(whiteT, 0xe8e7e1) }, 'paint'),
    darkBox: std('Black painted housings', 0x1e1f22, 0.55, 0.2, {}, 'paint'),
    fibreglass: std('Fibreglass standoffs', 0xd8cfa8, 0.6, 0.0, {}, 'paint'),
    be: std('Beryllium chamber', 0x8a8d90, 0.45, 0.8, {}, 'brushed'),
    nozzleExt: std('Radiation-cooled nozzle extension (silicide-coated columbium)', 0x3b3a3c, 0.6, 0.55, { side: T.DoubleSide }, 'brushed'),
    nozzleIn: std('Nozzle interior (soot)', 0x1a1918, 0.85, 0.2, { side: T.DoubleSide }, null),
    lens: std('Optics (black glass)', 0x07090c, 0.08, 0.6, {}, null),
    radiator: std('MAWD radiator (white paint)', 0xf2f2ee, 0.5, 0.0, {}, 'paint'),
    groundPlate: std('Relay antenna ground plate (black paint)', 0x1c1d20, 0.6, 0.1, { side: T.DoubleSide }, 'paint'),
    helix: std('Relay helix (alodined aluminium)', 0xc9b36a, 0.4, 0.8, {}, 'brushed'),
    radome: std('LGA radome (fibreglass)', 0xe4dcc0, 0.55, 0.0, {}, 'paint'),
    // inside (cutaway)
    tank: std('Propellant tank wall (titanium)', 0x9aa0a6, 0.35, 0.85, { side: T.DoubleSide }, 'brushed'),
    tankWhite: std('Tank paint (white, inside the enclosure)', 0xe9e8e2, 0.6, 0.0, {}, 'paint'),
    mmh: std('MMH (fuel)', 0xd8dfe6, 0.1, 0.0, { transparent: true, opacity: 0.85 }),
    n2o4: std('Nitrogen tetroxide (oxidizer)', 0x8a3a12, 0.1, 0.0, { transparent: true, opacity: 0.88 }),
    n2: std('Nitrogen tank (titanium)', 0x9aa0a6, 0.35, 0.85, {}, 'brushed'),
    // capsule
    bioshield: std('Bioshield base (aluminised coating)', bsT ? 0xffffff : 0xcfd2d4, 0.4, 0.55, { map: bsT, side: T.DoubleSide }, 'paint'),
    sla: std('Aeroshell ablator (SLA-561V)', 0xffffff, 0.85, 0.0, { ...tex(slaTex(), 0xb57452), side: T.DoubleSide }, 'paint'),
    cover: std('Base cover (white paint)', coverT ? 0xffffff : 0xecebe6, 0.6, 0.05, { map: coverT, side: T.DoubleSide }, 'paint'),
  }
}

// ------------------------------------------------------------ geometry helpers
const Yv = new T.Vector3(0, 1, 0)
function mk(M) {
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Yv, d.normalize()); return m
  }
  return { add, tube }
}
/** octagon vertices (x, z) from the short-face distance (on the axes) and the long-face distance (on the diagonals) */
function octagon(dS, dL) {
  const pts = []
  for (let k = 0; k < 8; k++) {
    const a1 = k * PI / 4, a2 = (k + 1) * PI / 4
    const d1 = k % 2 ? dL : dS, d2 = (k + 1) % 2 ? dL : dS
    // intersection of n1.p = d1 and n2.p = d2
    const c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2)
    const det = c1 * s2 - s1 * c2
    pts.push([(d1 * s2 - d2 * s1) / det, (c1 * d2 - c2 * d1) / det])
  }
  return pts // vertex k sits between face k and face k+1
}
/** a stadium (two half circles of radius r, centres at +-c on x) as a THREE.Path / Shape */
function stadium(P, c, r, seg = 24) {
  P.moveTo(c, -r)
  P.absarc(c, 0, r, -PI / 2, PI / 2, false)
  P.lineTo(-c, r)
  P.absarc(-c, 0, r, PI / 2, 3 * PI / 2, false)
  P.lineTo(c, -r)
  return P
}
/** a horizontal shape drawn as (x, -z), laid at height y */
function flatShape(shape, y) {
  const g = new T.ShapeGeometry(shape, 24)
  g.rotateX(-PI / 2) // shape (x, s) -> (x, 0, -s), facing +y (the materials are double-sided)
  g.translate(0, y, 0)
  return g
}

// ------------------------------------------------------------ the orbiter
export function buildVikingOrbiter(opts = {}) {
  const M = opts.mat ?? VO_MAT()
  const { add, tube } = mk(M)
  const root = new T.Group(); root.name = opts.name ?? 'Viking Orbiter'
  const G = {}
  for (const k of ['bus', 'prop', 'antennas', 'wings', 'scan']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const pivots = {}
  const B = VO.bus
  const yB = -B.h // the lander-side ring

  // ============================================================ bus ring: 16 bays
  {
    const g = G.bus
    const outer = octagon(B.dS, B.dL), inner = octagon(B.dS - B.depth, B.dL - B.depth)
    const shape = new T.Shape(outer.map(([x, z]) => new T.Vector2(x, -z)))
    shape.holes.push(new T.Path(inner.map(([x, z]) => new T.Vector2(x, -z)).reverse()))
    const ring = new T.ExtrudeGeometry(shape, { depth: B.h, bevelEnabled: false })
    ring.rotateX(-PI / 2) // shape (x, s, d) -> (x, d, -s): s = -z, so z stays z; extrusion d -> +y
    ring.translate(0, yB, 0)
    add(g, 'Bus ring (blanketed upper and lower rings)', ring, M.black)
    // closures over the central opening: the Sun side round the propulsion enclosure, the lander side round the helium sphere
    const E = VO.encl
    const top = new T.Shape(inner.map(([x, z]) => new T.Vector2(x, -z)))
    top.holes.push(stadium(new T.Path(), E.half - 0.1, E.half + E.bevel - 0.005))
    add(g, 'Bus closure blanket (Sun side)', flatShape(top, 0.002, true), M.black)
    const bot = new T.Shape(inner.map(([x, z]) => new T.Vector2(x, -z)))
    const hr = Math.sqrt(VO.he.R ** 2 - (yB - VO.he.y) ** 2) + 0.004
    bot.holes.push(new T.Path().absarc(0, 0, hr, 0, PI * 2, true))
    add(g, 'Bus closure blanket (lander side)', flatShape(bot, yB - 0.002), M.black)

    // bay faces. Face k at angle k*45 deg (0 = +x, 90 = +z); short faces k even (bays 1, 5, 9, 13), long faces k odd
    // (three bays each, the middle one the small mechanical compartment). Finishes per RP-1027 table 5 [S].
    const LOUVER = new Set([1, 2, 4, 5, 6, 8, 10, 12, 13, 14]), BLANKET = new Set([3, 7, 9, 11])
    const yc = yB + B.h / 2, fh = B.h - 0.03
    for (let k = 0; k < 8; k++) {
      const a = k * PI / 4, n = new T.Vector3(Math.cos(a), 0, Math.sin(a)), t = new T.Vector3(-Math.sin(a), 0, Math.cos(a))
      const d = k % 2 ? B.dL : B.dS
      const widths = k % 2 ? [0.52, 0.357, 0.52] : [B.short]
      const first = k % 2 ? 2 + (k - 1) * 2 : 1 + k * 2 // bay numbers: face 0 -> 1, face 1 -> 2..4, face 2 -> 5 ...
      let s0 = -(k % 2 ? B.long : B.short) / 2
      widths.forEach((w, i) => {
        const bay = first + i, sc = s0 + w / 2
        s0 += w
        const c = n.clone().multiplyScalar(d).addScaledVector(t, sc)
        const face = new T.Group(); face.name = `Bay ${bay}`; face.position.set(c.x, yc, c.z)
        // local: x along the face (-t, so the frame stays right-handed), y up, z out (n)
        face.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(t.clone().negate(), Yv, n)); g.add(face)
        const pw = w - 0.012
        if (BLANKET.has(bay)) {
          add(face, `Bay ${bay} blanket`, new T.BoxGeometry(pw, fh, 0.03), M.black, [0, 0, 0.015])
        } else {
          add(face, `Bay ${bay} shear plate`, new T.BoxGeometry(pw, fh, 0.008), M.white, [0, 0, 0.004])
          const lw = bay === 15 ? pw / 2 - 0.01 : bay === 16 ? 0 : pw - 0.04
          if (LOUVER.has(bay) || bay === 15) {
            const lx = bay === 15 ? -pw / 4 : 0
            // frame, actuator housing (bimetal springs) along the bottom, blades (vertical, half open)
            const lh = fh - 0.1
            for (const sx of [-1, 1]) add(face, 'Louvre frame', new T.BoxGeometry(0.015, lh + 0.06, 0.03), M.polished, [lx + sx * (lw / 2 + 0.0075), 0.02, 0.023])
            add(face, 'Louvre frame', new T.BoxGeometry(lw + 0.03, 0.015, 0.03), M.polished, [lx, 0.02 + (lh + 0.06) / 2 - 0.0075, 0.023])
            add(face, 'Louvre actuator housing', new T.BoxGeometry(lw + 0.03, 0.05, 0.035), M.polished, [lx, 0.02 - (lh + 0.06) / 2 + 0.025, 0.0255])
            const nb = Math.max(3, Math.round(lw / 0.045)), pitch = lw / nb
            const geos = []
            for (let b = 0; b < nb; b++) {
              const bg = new T.BoxGeometry(0.05, lh - 0.012, 0.0025)
              bg.rotateY(0.5) // half open
              bg.translate(lx - lw / 2 + pitch * (b + 0.5), 0.02 + 0.005, 0.026)
              geos.push(bg)
            }
            const blades = add(face, `Bay ${bay} louvre blades`, mergeGeometries(geos), M.louver)
            blades.userData.blades = nb
          }
        }
      })
    }
    // polished aluminium shields on the eight outboard corners
    outer.forEach(([x, z], k) => {
      const a = Math.atan2(z, x)
      const m = add(g, 'Corner shield (polished)', new T.BoxGeometry(0.12, B.h, 0.012), M.polished, [x + Math.cos(a) * 0.006, yB + B.h / 2, z + Math.sin(a) * 0.006])
      m.rotation.y = -a + PI / 2
    })
    // two nitrogen spheres in bays 3 and 11 (7 kg each at 30.3 MPa; ≈24 l) [S/D]
    for (const k of [1, 5]) {
      const a = k * PI / 4, r = B.dL - B.depth / 2
      markCutaway(add(g, 'Nitrogen tank (titanium, 7 kg N2 at 30.3 MPa)', new T.SphereGeometry(0.179, 24, 16), M.n2, [Math.cos(a) * r, yB + 0.179 + 0.004, Math.sin(a) * r]))
    }
    // Canopus tracker on the Sun-side ring over bay 12, its sunshade looking out across the Sun line [S position / E size]
    {
      const a = 5 * PI / 4 + 0.32, r = B.dL - 0.12
      const tr = new T.Group(); tr.name = 'Canopus tracker'; tr.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); tr.rotation.y = -a; g.add(tr)
      add(tr, 'Canopus tracker housing', new T.BoxGeometry(0.22, 0.14, 0.16), M.black, [0, 0.07, 0])
      const sh = add(tr, 'Canopus tracker sunshade', new T.CylinderGeometry(0.065, 0.075, 0.24, 24, 1, true), M.darkBox, [0.23, 0.08, 0])
      sh.rotation.z = PI / 2
      add(tr, 'Canopus tracker optics', new T.CircleGeometry(0.055, 24).rotateY(PI / 2), M.lens, [0.13, 0.08, 0])
      anchor('canopus', tr, 0.3, 0.08, 0)
    }
    // cruise Sun sensor (bay 6) and the Sun gate on the ring top
    {
      const a = 3 * PI / 4 - 0.3, r = B.dL - 0.1
      add(g, 'Cruise Sun sensor', new T.BoxGeometry(0.08, 0.05, 0.08), M.darkBox, [Math.cos(a) * r, 0.025, Math.sin(a) * r])
      add(g, 'Cruise Sun sensor diffuser', new T.CylinderGeometry(0.025, 0.025, 0.012, 16), M.radome, [Math.cos(a) * r, 0.056, Math.sin(a) * r])
    }
    anchor('bus', g, B.dS, yB + B.h / 2, 0.1)
    anchor('louvres', g, Math.cos(PI / 4) * B.dL + 0.05, yB + B.h / 2, Math.sin(PI / 4) * B.dL - 0.3)
  }

  // ============================================================ propulsion module
  const fill = opts.fill ?? 0.6
  {
    const g = G.prop
    const { R, L, x: tx, y0 } = VO.tank
    const yc0 = y0 + R, yc1 = y0 + L - R // cylinder ends
    // tank profile (lathe), and the propellant up from the engine end (settled under thrust) to `fill`
    const prof = (rr, a = y0, b = y0 + L) => {
      const pts = []
      for (let i = 0; i <= 12; i++) { const t = -PI / 2 + (i / 12) * PI / 2; pts.push(new T.Vector2(Math.cos(t) * rr, yc0 + Math.sin(t) * rr)) }
      for (let i = 0; i <= 12; i++) { const t = (i / 12) * PI / 2; pts.push(new T.Vector2(Math.cos(t) * rr, yc1 + Math.sin(t) * rr)) }
      return pts.filter((p) => p.y >= a - 1e-6 && p.y <= b + 1e-6)
    }
    for (const [sx, name, mat] of [[-1, 'fuel', M.mmh], [1, 'oxidiser', M.n2o4]]) {
      const tg = new T.Group(); tg.name = `Propellant tank (${name})`; tg.position.x = sx * tx; g.add(tg)
      markCutaway(add(tg, `Propellant tank wall (${name}, 0.717 m3)`, new T.LatheGeometry(prof(R), 48), M.tank))
      // propellant: from the +y end down to the fill level (a lathe closed by a flat top)
      const lvl = y0 + L - fill * L
      const inner = prof(R - 0.006).filter((p) => p.y >= lvl)
      const rAt = (yy) => (yy < yc0 ? Math.sqrt(Math.max(0, (R - 0.006) ** 2 - (yy - yc0) ** 2)) : yy > yc1 ? Math.sqrt(Math.max(0, (R - 0.006) ** 2 - (yy - yc1) ** 2)) : R - 0.006)
      const pp = [new T.Vector2(0, lvl), new T.Vector2(rAt(lvl), lvl), ...inner]
      if (fill > 0.02) markCutaway(add(tg, `Propellant (${name})`, new T.LatheGeometry(pp, 48), mat))
      // the tabs and struts to the bus's Sun-side ring (the tanks are structure) [S]
      for (const sz of [-1, 1]) {
        const tab = [sx * (R - 0.02), yc0 + 0.05, sz * 0.18]
        const foot = [sx * (B.dS - B.depth) - sx * tx, 0.004, sz * 0.3]
        markCutaway(tube(tg, 'Tank support strut', tab, foot, 0.018, M.ti))
        markCutaway(add(tg, 'Tank load tab', new T.BoxGeometry(0.06, 0.08, 0.04), M.ti, [sx * (R - 0.02), yc0 + 0.05, sz * 0.18]))
      }
    }
    anchor('tanks', g, 0.3, 0.7, 0.35)
    // the blanketed enclosure round both tanks (bus blanket + propulsion module blanket) [S], with its four solar energy
    // controllers (motorised louvred windows) [S]
    const E = VO.encl
    const st = stadium(new T.Shape(), E.half, E.half)
    const depth = E.top - 2 * E.bevel - 0.01
    const encl = new T.ExtrudeGeometry(st, { depth, bevelEnabled: true, bevelThickness: E.bevel, bevelSize: E.bevel, bevelSegments: 5, curveSegments: 32 })
    encl.rotateX(-PI / 2); encl.translate(0, E.bevel + 0.004, 0)
    add(g, 'Propulsion module enclosure (aluminised MLI)', encl, M.silver)
    const zF = E.half + E.bevel
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
      const sec = new T.Group(); sec.name = 'Solar energy controller'; sec.position.set(sx * 0.22, 0.62, sz * (zF + 0.002)); sec.rotation.y = sz > 0 ? 0 : PI; g.add(sec)
      const w = 0.34, h = 0.62
      add(sec, 'SEC frame', new T.BoxGeometry(w + 0.03, h + 0.03, 0.02), M.polished, [0, 0, 0.01])
      add(sec, 'SEC window (black cavity)', new T.PlaneGeometry(w, h), M.darkBox, [0, 0, 0.0205])
      const geos = []
      for (let b = 0; b < 8; b++) { const bg = new T.BoxGeometry(w - 0.01, 0.07, 0.003); bg.rotateX(0.6); bg.translate(0, -h / 2 + (b + 0.5) * h / 8, 0.035); geos.push(bg) }
      add(sec, 'SEC louvre blades', mergeGeometries(geos), M.louver)
      add(sec, 'SEC drive motor', new T.CylinderGeometry(0.03, 0.03, 0.08, 16), M.alu, [w / 2 - 0.03, h / 2 + 0.055, 0.03])
      for (const ex of [-1, 1]) add(sec, 'SEC motor bracket', new T.BoxGeometry(0.02, 0.04, 0.03), M.alu, [w / 2 - 0.03 + ex * 0.03, h / 2 + 0.025, 0.03])
      if (sx > 0 && sz > 0) anchor('sec', sec, 0, 0, 0.05)
    }
    // the helium sphere at the bus end, under the tanks, wrapped [S size / E place]
    const he = VO.he
    add(g, 'Pressurant tank (helium, 0.63 m, blanketed)', new T.SphereGeometry(he.R, 40, 24), M.black, [0, he.y, 0])
    markCutaway(tube(g, 'Pressurant tank strut', [0, he.y + he.R * 0.7, he.R * 0.7], [0, -0.004, B.dS - B.depth + 0.02], 0.014, M.ti))
    markCutaway(tube(g, 'Pressurant tank strut', [0, he.y + he.R * 0.7, -he.R * 0.7], [0, -0.004, -(B.dS - B.depth + 0.02)], 0.014, M.ti))
    anchor('helium', g, 0, he.y - he.R, 0.1)
    // ring truss over the tank ends, the thrust mount struts to the gimbal ring [S/E]
    const rt = VO.ringTruss
    add(g, 'Engine ring truss', new T.TorusGeometry(rt.R, 0.02, 10, 48).rotateX(PI / 2), M.ti, [0, rt.y, 0])
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = Math.atan2(sz, sx)
      tube(g, 'Ring truss strut (to the tank dome)', [Math.cos(a) * rt.R, rt.y, Math.sin(a) * rt.R], [sx * (tx - 0.12), E.top - 0.03, sz * 0.12], 0.016, M.ti)
      tube(g, 'Thrust mount strut (titanium)', [Math.cos(a) * rt.R, rt.y, Math.sin(a) * rt.R], [Math.cos(a) * 0.1, VO.eng.gimbal - 0.02, Math.sin(a) * 0.1], 0.014, M.ti)
    }
    add(g, 'Gimbal ring (aluminium)', new T.TorusGeometry(0.1, 0.014, 10, 32).rotateX(PI / 2), M.alu, [0, VO.eng.gimbal, 0])
    // the engine on its gimbal: injector + valves below the gimbal, beryllium chamber and throat, the 60:1 bell (beryllium to
    // e≈8, then the radiation-cooled extension) [S]
    const en = VO.eng
    const eng = pivot(g, 'engine_gimbal', [0, en.gimbal, 0], [1, 0, 0])
    pivots.engine = eng
    const yT = 0.2 // throat above the gimbal [E]
    const prof2 = [[0.0, -0.06], [0.05, -0.06], [0.06, -0.045], [0.06, -0.01], [en.rc, 0], [en.rc, 0.13], [0.03, 0.17], [en.rt, yT]]
    add(eng, 'Injector head', new T.CylinderGeometry(0.07, 0.07, 0.06, 24), M.alu, [0, -0.03, 0])
    for (const s of [-1, 1]) add(eng, 'Propellant valve (PIA)', new T.BoxGeometry(0.07, 0.05, 0.06), M.darkBox, [0, -0.03, s * 0.1])
    add(eng, 'Beryllium thrust chamber', new T.LatheGeometry(prof2.map(([r, y]) => new T.Vector2(r, y)), 32), M.be)
    const bell = (r0, r1, n = 24) => {
      const pts = []
      const L = 0.35 // [D 80 % bell for 60:1]
      for (let i = 0; i <= n; i++) {
        const s = i / n
        const r = en.rt + (en.re - en.rt) * (1 - (1 - s) ** 1.7)
        if (r >= r0 - 1e-6 && r <= r1 + 1e-6) pts.push(new T.Vector2(r, yT + s * L))
      }
      return pts
    }
    const rBe = en.rt * Math.sqrt(8)
    add(eng, 'Beryllium nozzle (to e = 8)', new T.LatheGeometry(bell(en.rt, rBe), 40), M.be)
    add(eng, 'Radiation-cooled nozzle extension (60:1)', new T.LatheGeometry(bell(rBe, en.re + 1e-4), 64), M.nozzleExt)
    const inner = bell(en.rt, en.re + 1e-4).map((p) => new T.Vector2(p.x - 0.0025, p.y)).reverse()
    add(eng, 'Nozzle interior', new T.LatheGeometry(inner, 64), M.nozzleIn)
    add(eng, 'Nozzle exit stiffener ring', new T.TorusGeometry(en.re, 0.004, 8, 64).rotateX(PI / 2), M.nozzleExt, [0, yT + 0.35, 0])
    add(eng, 'Gimbal trunnion block', new T.BoxGeometry(0.2, 0.04, 0.04), M.ti, [0, 0, 0])
    anchor('engine', eng, en.re, yT + 0.25, 0)
    // two actuators from the ring truss to the chamber collar (pitch on x, yaw on z)
    for (const [ax, az] of [[1, 0], [0, 1]]) {
      tube(g, 'Gimbal actuator (electromechanical)', [ax * rt.R, rt.y + 0.02, az * rt.R], [ax * (en.rc + 0.03), en.gimbal + 0.12, az * (en.rc + 0.03)], 0.02, M.alu)
      add(eng, 'Actuator clevis', new T.BoxGeometry(0.035, 0.035, 0.035), M.ti, [ax * (en.rc + 0.012), 0.12, az * (en.rc + 0.012)])
    }
  }

  // ============================================================ antennas: HGA (bay 3), LGA (bay 9)
  {
    const g = G.antennas
    const H = VO.hga
    const a = PI / 4 // bay 3: the long face between +x and +z
    const n = new T.Vector3(Math.cos(a), 0, Math.sin(a))
    const base = new T.Group(); base.name = 'HGA mount (bay 3)'; base.position.set(n.x * B.dL, H.y, n.z * B.dL)
    base.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(n.clone(), Yv, new T.Vector3().crossVectors(n, Yv)))
    g.add(base)
    // base local: x radial out, y up, z = n x y
    tube(base, 'HGA boom-outrigger', [0, yB - H.y + 0.01, 0], [H.boom - 0.06, 0, 0], 0.035, M.alu)
    tube(base, 'HGA boom-outrigger', [0, yB - H.y + 0.01, -0.18], [H.boom - 0.06, 0, 0], 0.025, M.alu)
    tube(base, 'HGA boom-outrigger', [0, yB - H.y + 0.01, 0.18], [H.boom - 0.06, 0, 0], 0.025, M.alu)
    add(base, 'HGA azimuth actuator', new T.CylinderGeometry(0.07, 0.07, 0.12, 24).rotateZ(PI / 2), M.black, [H.boom, 0, 0])
    const az = pivot(base, 'hga_azimuth', [H.boom + 0.06, 0, 0], [1, 0, 0])
    add(az, 'HGA azimuth yoke', new T.BoxGeometry(0.12, 0.05, 0.24), M.alu, [0.06, 0, 0])
    for (const s of [-1, 1]) add(az, 'HGA yoke arm', new T.BoxGeometry(0.06, 0.05, 0.03), M.alu, [0.15, 0, s * 0.105])
    add(az, 'HGA elevation actuator', new T.CylinderGeometry(0.05, 0.05, 0.09, 20).rotateX(PI / 2), M.black, [0.15, 0, 0.165])
    const el = pivot(az, 'hga_elevation', [0.15, 0, 0], [0, 0, 1])
    add(el, 'HGA elevation hub', new T.CylinderGeometry(0.04, 0.04, 0.18, 20).rotateX(PI / 2), M.alu)
    // the dish: boresight along el local +x (default), vertex 0.22 m out
    const dish = new T.Group(); dish.name = 'HGA reflector'; dish.position.set(0.22, 0, 0); dish.rotation.z = -PI / 2; el.add(dish)
    add(el, 'HGA dish arm', new T.BoxGeometry(0.2, 0.06, 0.06), M.alu, [0.1, 0, 0])
    // dish local: +y = boresight
    const R = H.D / 2, f = H.fD * H.D, depth = (R * R) / (4 * f)
    const pts = []; for (let i = 0; i <= 28; i++) { const rr = 0.06 + ((R - 0.06) * i) / 28; pts.push(new T.Vector2(rr, (rr * rr) / (4 * f))) }
    add(dish, 'HGA reflector 1.47 m (front)', new T.LatheGeometry(pts, 96), M.whiteDish)
    add(dish, 'HGA reflector back', new T.LatheGeometry(pts.map((p) => new T.Vector2(p.x, p.y - 0.012)), 96), M.dishBack)
    add(dish, 'HGA rim', new T.TorusGeometry(R, 0.012, 8, 96).rotateX(PI / 2), M.alu, [0, depth - 0.006, 0])
    add(dish, 'HGA hub', new T.CylinderGeometry(0.1, 0.12, 0.06, 24), M.alu, [0, -0.01, 0])
    // back ribs and the blanketed cross-piece [S]
    for (let i = 0; i < 8; i++) {
      // ribs follow the reflector's back (a chord would cut through the bowl)
      const b = (i / 8) * PI * 2, rp = []
      for (let k = 0; k <= 12; k++) { const rr = 0.1 + (R * 0.92 - 0.1) * k / 12; rp.push(new T.Vector3(Math.cos(b) * rr, (rr * rr) / (4 * f) - 0.024, Math.sin(b) * rr)) }
      add(dish, 'HGA back rib', new T.TubeGeometry(new T.CatmullRomCurve3(rp), 24, 0.011, 8), M.dishBack)
    }
    add(dish, 'HGA back cross-piece (blanketed)', new T.BoxGeometry(R * 1.2, 0.06, 0.1), M.black, [0, -0.045, 0])
    // feed on a three-point, six-member truss [S]
    const feedY = f
    add(dish, 'HGA S/X feed', new T.CylinderGeometry(0.05, 0.07, 0.14, 24), M.white, [0, feedY - 0.07, 0])
    add(dish, 'HGA feed cap', new T.CylinderGeometry(0.05, 0.05, 0.01, 24), M.radome, [0, feedY + 0.005, 0])
    for (let i = 0; i < 3; i++) {
      const b = (i / 3) * PI * 2 + PI / 2, r1 = R * 0.9
      const foot = [Math.cos(b) * r1, (r1 * r1) / (4 * f), Math.sin(b) * r1]
      for (const s of [-1, 1]) {
        const c = b + s * 0.35
        tube(dish, 'HGA feed truss member', foot, [Math.cos(c) * 0.06, feedY - 0.12, Math.sin(c) * 0.06], 0.008, M.white, 8)
      }
      add(dish, 'HGA feed truss foot', new T.BoxGeometry(0.04, 0.02, 0.04), M.alu, [foot[0], foot[1] + 0.006, foot[2]])
    }
    tube(dish, 'HGA coax / waveguide', [0, 0.02, 0.03], [Math.cos(PI / 2) * 0.06 + 0.0, feedY - 0.12, 0.06], 0.008, M.alu, 8)
    pivots.hgaAz = az; pivots.hgaEl = el
    anchor('hga', dish, R * 0.6, depth * 0.5, 0)
    G.hgaDish = dish

    // LGA: a post up the Sun line from bay 9 (-x), the cup and radome on top, two launch dampers [S position / E length]
    const L = VO.lga
    const lx = -L.r
    add(g, 'LGA base fitting', new T.CylinderGeometry(0.05, 0.06, 0.05, 20), M.alu, [lx, 0.025, 0])
    add(g, 'LGA post (polished)', new T.CylinderGeometry(0.028, 0.028, L.top - 0.15, 20), M.polished, [lx, 0.05 + (L.top - 0.15) / 2, 0])
    const yTop = 0.05 + L.top - 0.15
    add(g, 'LGA reflector cup', new T.CylinderGeometry(0.11, 0.04, 0.09, 32, 1, true), M.polished, [lx, yTop + 0.045, 0])
    add(g, 'LGA cup interior (white)', new T.CylinderGeometry(0.105, 0.035, 0.085, 32, 1, true), M.radiator, [lx, yTop + 0.047, 0]).material = M.radiator
    add(g, 'LGA radome', new T.CylinderGeometry(0.112, 0.112, 0.012, 32), M.radome, [lx, yTop + 0.096, 0])
    add(g, 'LGA probe', new T.CylinderGeometry(0.01, 0.01, 0.06, 10), M.alu, [lx, yTop + 0.03, 0])
    for (const s of [-1, 1]) {
      tube(g, 'LGA damper', [lx, 0.55, s * 0.03], [lx + 0.15, 0.006, s * 0.45], 0.012, M.alu)
      add(g, 'LGA damper foot', new T.BoxGeometry(0.05, 0.012, 0.05), M.alu, [lx + 0.15, 0.006, s * 0.45])
    }
    add(g, 'LGA damper collar', new T.CylinderGeometry(0.04, 0.04, 0.05, 16), M.alu, [lx, 0.55, 0])
    anchor('lga', g, lx, yTop + 0.06, 0.1)
  }

  // ============================================================ the scan platform (bay 7, lander side)
  {
    const g = G.scan
    const S = VO.scan
    const a = 3 * PI / 4
    const n = new T.Vector3(Math.cos(a), 0, Math.sin(a)), tn = new T.Vector3().crossVectors(n, Yv)
    const base = new T.Group(); base.name = 'Scan platform mount (bay 7)'; base.position.set(n.x * B.dL, yB, n.z * B.dL)
    base.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(n, Yv, tn)); g.add(base)
    // outrigger down to the clock actuator
    const cr = S.r - B.dL
    for (const s of [-1, 1]) tube(base, 'Scan platform outrigger', [0, 0.004, s * 0.16], [cr, S.y - yB + 0.06, 0], 0.025, M.alu)
    tube(base, 'Scan platform outrigger', [0, 0.2, 0], [cr, S.y - yB + 0.06, 0], 0.025, M.alu)
    add(base, 'Clock actuator', new T.CylinderGeometry(0.08, 0.08, 0.1, 24), M.black, [cr, S.y - yB + 0.05, 0])
    const clock = pivot(base, 'scan_clock', [cr, S.y - yB, 0], [0, 1, 0])
    add(clock, 'Scan platform yoke', new T.BoxGeometry(0.1, 0.12, 0.08), M.alu, [0, -0.06, 0])
    add(clock, 'Cone actuator', new T.CylinderGeometry(0.06, 0.06, 0.1, 20).rotateX(PI / 2), M.black, [0, -0.15, 0.09])
    const cone = pivot(clock, 'scan_cone', [0, -0.15, 0], [0, 0, 1])
    add(cone, 'Cone shaft', new T.CylinderGeometry(0.035, 0.035, 0.1, 16).rotateX(PI / 2), M.alu, [0, 0, 0.0])
    // platform: structure box (blanketed), camera electronics with louvres on top, two VIS telescopes side by side, the
    // MAWD box with its white radiator, the IRTM below (four small telescopes) (Fig. 46) [S layout / E sizes]
    const P = new T.Group(); P.name = 'Scan platform'; P.position.set(0.1, -0.42, 0); cone.add(P)
    add(cone, 'Platform hanger', new T.BoxGeometry(0.2, 0.3, 0.06), M.alu, [0.05, -0.15, 0])
    add(P, 'Platform structure (blanketed)', new T.BoxGeometry(0.62, 0.26, 0.5), M.black, [0.15, -0.02, 0])
    add(P, 'VIS camera electronics', new T.BoxGeometry(0.3, 0.22, 0.46), M.gold, [-0.02, 0.22, 0])
    const lv = new T.Group(); lv.name = 'Camera electronics louvres'; lv.position.set(-0.02, 0.33, 0); P.add(lv)
    add(lv, 'Louvre frame', new T.BoxGeometry(0.28, 0.015, 0.44), M.polished, [0, 0.0075, 0])
    const geos = []
    for (let b = 0; b < 9; b++) { const bg = new T.BoxGeometry(0.26, 0.002, 0.045); bg.rotateX(0.5); bg.translate(0, 0.03, -0.2 + b * 0.05); geos.push(bg) }
    add(lv, 'Camera louvre blades', mergeGeometries(geos), M.louver)
    for (const s of [-1, 1]) {
      const tel = add(P, 'VIS telescope (475 mm f/3.5 Cassegrain)', new T.CylinderGeometry(0.109, 0.109, 0.66, 40), M.gold, [0.46, 0.2, s * 0.115])
      tel.rotation.z = PI / 2
      add(P, 'VIS sunshade lip', new T.TorusGeometry(0.106, 0.006, 8, 40).rotateY(PI / 2), M.darkBox, [0.79, 0.2, s * 0.115])
      add(P, 'VIS aperture (secondary mirror housing)', new T.CircleGeometry(0.1, 40).rotateY(PI / 2), M.darkBox, [0.7915, 0.2, s * 0.115])
      add(P, 'VIS secondary mirror', new T.CylinderGeometry(0.035, 0.035, 0.03, 24).rotateZ(PI / 2), M.lens, [0.805, 0.2, s * 0.115])
    }
    add(P, 'MAWD box', new T.BoxGeometry(0.22, 0.2, 0.18), M.gold, [0.36, -0.02, 0.34])
    add(P, 'MAWD radiator (white)', new T.BoxGeometry(0.18, 0.006, 0.15), M.radiator, [0.36, 0.083, 0.34])
    add(P, 'MAWD scan mirror port', new T.CircleGeometry(0.04, 24).rotateY(PI / 2), M.lens, [0.471, -0.02, 0.34])
    add(P, 'IRTM housing', new T.BoxGeometry(0.22, 0.14, 0.24), M.gold, [0.28, -0.22, -0.05])
    for (let i = 0; i < 4; i++) {
      const tz = -0.05 + (i % 2 ? 0.055 : -0.055), ty = -0.22 + (i < 2 ? 0.032 : -0.032)
      add(P, 'IRTM telescope', new T.CylinderGeometry(0.025, 0.025, 0.08, 20).rotateZ(PI / 2), M.alu, [0.43, ty, tz])
      add(P, 'IRTM aperture', new T.CircleGeometry(0.02, 20).rotateY(PI / 2), M.lens, [0.4705, ty, tz])
    }
    add(P, 'IRTM mirror base plate', new T.BoxGeometry(0.24, 0.01, 0.26), M.polished, [0.28, -0.295, -0.05])
    pivots.scanClock = clock; pivots.scanCone = cone
    anchor('scan', P, 0.8, 0.2, 0)
    anchor('irtm', P, 0.45, -0.22, -0.05)
    anchor('mawd', P, 0.4, 0.0, 0.34)
  }

  // ============================================================ four solar wings at the short faces
  const W = VO.wing
  const wings = []
  {
    // [face angle, tag, jets] : pitch jets on +-z (VO +-Y), yaw/roll on +-x (VO +-X) [S]
    const DEF = [[0, '+x', 'yawroll'], [PI / 2, '+z', 'pitch'], [PI, '-x', 'yawroll'], [3 * PI / 2, '-z', 'pitch']]
    for (const [a, tag, jets] of DEF) {
      const wb = new T.Group(); wb.name = `Solar wing ${tag}`; wb.rotation.y = -a; G.wings.add(wb)
      // outrigger from the short face to the inboard hinge (local x radial, y up, z across) [S/E]
      const hx = W.hinge
      for (const s of [-1, 1]) {
        tube(wb, 'Wing outrigger (upper)', [B.dS, -0.01, s * 0.22], [hx - 0.015, 0, s * 0.45], 0.02, M.alu)
        tube(wb, 'Wing outrigger (diagonal)', [B.dS, yB + 0.05, s * 0.1], [hx - 0.015, -0.005, s * 0.45], 0.016, M.alu)
        add(wb, 'Inboard hinge bracket', new T.BoxGeometry(0.05, 0.05, 0.06), M.alu, [hx - 0.02, 0, s * 0.45])
        add(wb, 'Outrigger blanket shade', new T.BoxGeometry(hx - B.dS - 0.05, 0.006, 0.05), M.black, [(hx + B.dS) / 2 - 0.02, 0.026, s * 0.33])
      }
      {
        // cross-member between the diagonals with the deployment rate limiter on it
        const t = (hx - 0.1 - B.dS) / (hx - 0.015 - B.dS), y = yB + 0.05 + t * (-0.005 - yB - 0.05), z = 0.1 + t * 0.35
        tube(wb, 'Outrigger cross-member', [hx - 0.1, y, -z], [hx - 0.1, y, z], 0.014, M.alu)
        add(wb, 'Rate limiter (polished)', new T.CylinderGeometry(0.03, 0.03, 0.12, 16).rotateX(PI / 2), M.polished, [hx - 0.1, y, 0])
      }
      const inb = pivot(wb, `solar_wing_${tag}`, [hx, 0, 0], [0, 0, 1])
      const panel = (g, name, x0, y0) => {
        const L = W.L, Wd = W.W, cx = x0 + L / 2
        add(g, `${name} substrate`, new T.BoxGeometry(L, 0.008, Wd), M.panelBack, [cx, y0, 0])
        add(g, `${name} cells`, new T.PlaneGeometry(L - 0.04, Wd - 0.04).rotateX(-PI / 2), M.cells, [cx, y0 + 0.0042, 0])
        // frame on the back: perimeter, two lengthwise and one crosswise member (Fig. 80b)
        // (one merged mesh per panel: thin square tubes, left sharp-edged to keep the GLB small)
        const fy = y0 - 0.004 - 0.015
        const fr = []
        const bx = (w, h, d, x, y, z) => fr.push(new T.BoxGeometry(w, h, d).translate(x, y, z))
        for (const s of [-1, 1]) bx(L, 0.03, 0.03, cx, fy, s * (Wd / 2 - 0.015))
        for (const s of [-1, 1]) bx(0.03, 0.03, Wd - 0.06, x0 + 0.015 + (s > 0 ? L - 0.03 : 0), fy, 0)
        for (const s of [-1, 1]) bx(L - 0.06, 0.022, 0.02, cx, fy + 0.004, s * Wd / 6)
        bx(0.02, 0.022, Wd - 0.06, cx, fy + 0.004, 0)
        add(g, `${name} frame and stiffeners`, mergeGeometries(fr), M.frame)
      }
      panel(inb, 'Inboard subpanel', 0.015, 0)
      for (const s of [-1, 1]) add(inb, 'Inboard hinge fitting', new T.BoxGeometry(0.04, 0.04, 0.05), M.alu, [0.0, -0.015, s * 0.45])
      // the midpoint hinge (on the cell side: the pair folds cells together) [S]
      const fx = 0.015 + W.L + W.gap / 2, fy = 0.012
      for (const s of [-1, 1]) {
        add(inb, 'Outboard hinge knuckle', new T.CylinderGeometry(0.012, 0.012, 0.08, 12).rotateX(PI / 2), M.polished, [fx, fy, s * 0.4])
        add(inb, 'Outboard hinge leaf', new T.BoxGeometry(0.03, 0.045, 0.07), M.polished, [fx - 0.019, fy - 0.022, s * 0.4])
      }
      const out = pivot(inb, `solar_wing_${tag}_fold`, [fx, fy, 0], [0, 0, 1])
      panel(out, 'Outboard subpanel', 0.015, -fy)
      for (const s of [-1, 1]) add(out, 'Outboard hinge leaf', new T.BoxGeometry(0.03, 0.045, 0.07), M.polished, [0.019, -0.022, s * 0.4])
      // tip: latch, attitude-control jet package with its acquisition Sun sensor on fibreglass standoffs [S]
      const tipX = 0.015 + W.L
      const yo = -fy
      add(out, 'Tip latch assembly', new T.BoxGeometry(0.06, 0.05, 0.1), M.polished, [tipX + 0.03, yo - 0.02, 0.3])
      const jp = new T.Group(); jp.name = `Attitude-control jets (${jets === 'pitch' ? 'pitch' : 'yaw and roll'})`; jp.position.set(tipX + 0.05, yo - 0.01, -0.1); out.add(jp)
      add(jp, 'Jet manifold housing (white and polished)', new T.BoxGeometry(0.1, 0.07, 0.14), M.white)
      const noz = (dir, at, name) => {
        const m = add(jp, name, new T.CylinderGeometry(0.004, 0.011, 0.035, 14, 1, true), M.polished, at)
        m.quaternion.setFromUnitVectors(Yv, new T.Vector3(...dir).normalize())
        add(jp, `${name} valve`, new T.CylinderGeometry(0.012, 0.012, 0.025, 12), M.alu, at.map((v, i) => v - dir[i] * 0.028)).quaternion.copy(m.quaternion)
      }
      if (jets === 'pitch') { noz([0, 1, 0], [0.02, 0.058, 0], 'Pitch jet'); noz([0, -1, 0], [0.02, -0.058, 0], 'Pitch jet') }
      else {
        noz([0, 1, 0], [0.02, 0.058, -0.03], 'Yaw jet'); noz([0, -1, 0], [0.02, -0.058, -0.03], 'Yaw jet')
        const c = Math.sin(25 * D2R) // roll jets canted 25 deg out of the panel plane [S]
        noz([c, 0, 1], [0.0, 0, 0.088], 'Roll jet'); noz([c, 0, -1], [0.0, 0, -0.088], 'Roll jet')
      }
      for (const s of [-1, 1]) tube(jp, 'Fibreglass standoff', [0.05, 0.0, s * 0.03], [0.12, 0.0, s * 0.03], 0.006, M.fibreglass, 8)
      add(jp, 'Acquisition Sun sensor', new T.BoxGeometry(0.04, 0.05, 0.1), M.darkBox, [0.14, 0.0, 0])
      add(jp, 'Acquisition Sun sensor window', new T.PlaneGeometry(0.03, 0.08).rotateX(-PI / 2), M.lens, [0.14, 0.0251, 0])
      // the relay antenna (381 MHz quadrifilar helix over a black ground plate) on the back of the +z outboard subpanel,
      // folded flat for launch, deployed on a spring strut [S]
      if (tag === '+z') {
        const ry = yo - 0.004 - 0.015 + 0.004 - 0.011 // the lengthwise stiffener's underside
        add(out, 'Relay antenna hinge', new T.BoxGeometry(0.05, 0.03, 0.08), M.alu, [W.L * 0.62, ry - 0.015, -W.W / 6])
        const ra = pivot(out, 'relay_antenna', [W.L * 0.62, ry - 0.03, -W.W / 6], [0, 0, 1])
        pivots.relay = ra
        tube(ra, 'Relay antenna spring strut', [0, 0, 0], [0, -0.28, 0], 0.014, M.alu)
        add(ra, 'Relay antenna ground plate', new T.BoxGeometry(0.4, 0.006, 0.4), M.groundPlate, [0, -0.283, 0])
        add(ra, 'Relay helix centre post', new T.CylinderGeometry(0.012, 0.012, 0.34, 12), M.helix, [0, -0.286 - 0.17, 0])
        for (let k = 0; k < 4; k++) {
          const pts = []
          for (let i = 0; i <= 32; i++) { const t = i / 32, ang = k * PI / 2 + t * PI * 1.5; pts.push(new T.Vector3(Math.cos(ang) * 0.08, -0.29 - t * 0.31, Math.sin(ang) * 0.08)) }
          pts.push(new T.Vector3(0.0, -0.6, 0)) // bend in to the post top
          add(ra, 'Relay helix element', new T.TubeGeometry(new T.CatmullRomCurve3(pts), 64, 0.005, 8), M.helix)
          tube(ra, 'Relay helix feed spoke', [0, -0.29, 0], [Math.cos(k * PI / 2) * 0.08, -0.29, Math.sin(k * PI / 2) * 0.08], 0.004, M.helix, 6)
        }
        anchor('relay', ra, 0.1, -0.4, 0)
      }
      if (tag === '+x') { anchor('panel', inb, W.L * 0.6, 0.01, 0.3); anchor('jets', jp, 0.05, 0.0, 0.0); anchor('hinge', inb, W.L + 0.015, 0.01, 0.4) }
      if (tag === '-z') anchor('panelBack', out, W.L * 0.5, -0.05, 0.2)
      wings.push({ base: wb, inb, out, tag })
    }
  }

  // ============================================================ VLC adapter truss and bioshield base (stay on the orbiter)
  const vlca = new T.Group(); vlca.name = 'VLC adapter and bioshield base'; root.add(vlca)
  if (opts.vlca) buildVlca(vlca, M, { add, tube })
  vlca.visible = !!opts.vlca
  markPivot(vlca, 'vlca_jettison', [0, yB, 0], [0, -1, 0])

  // ------------------------------------------------------------ controls
  /** k: 0 stowed (pairs folded cells-together, swung up along the propulsion module) .. 1 deployed. The pair swings out
   *  first; at ≈55 deg the outboard subpanel unlatches and flips 180 deg; the pair locks at 90 deg to the Sun line [S] */
  const setWings = (k = 1) => {
    k = Math.min(1, Math.max(0, k))
    const k1 = 0.6
    const swing = k < k1 ? (k / k1) * 55 : 55 + ((k - k1) / (1 - k1)) * 35 // degrees out from stowed
    const flip = k < k1 ? 180 : 180 * (1 - (k - k1) / (1 - k1))
    for (const w of wings) { w.inb.rotation.z = (90 - swing) * D2R; w.out.rotation.z = flip * D2R }
  }
  /** az about the boom (deg), el (deg, 0 = boresight radial out, + toward the Sun side) */
  const setHga = (azDeg = 0, elDeg = 40) => { pivots.hgaAz.rotation.x = azDeg * D2R; pivots.hgaEl.rotation.z = elDeg * D2R }
  /** clock about the vertical (deg, 0 = telescopes radial out of bay 7), cone (deg, 0 = horizontal, + toward the lander side) */
  const setScan = (clockDeg = 0, coneDeg = 0) => { pivots.scanClock.rotation.y = clockDeg * D2R; pivots.scanCone.rotation.z = -coneDeg * D2R }
  /** engine gimbal (deg, +-8.9 [S]) */
  const setEngine = (pitchDeg = 0, yawDeg = 0) => { pivots.engine.rotation.set(pitchDeg * D2R, 0, yawDeg * D2R) }

  setWings(opts.wings ?? 1)
  if (opts.hga === 'stowed') setHga(0, -90); else setHga(0, 40)
  setScan(opts.scanClock ?? 0, opts.scanCone ?? 0)
  setEngine(0, 0)
  if (opts.finish !== false) finish(root, opts.finish)
  return { root, groups: { ...G, vlca }, pivots: { ...pivots, wings }, anchors, mat: M, setWings, setHga, setScan, setEngine, dims: VO }
}

/** VLC adapter truss (3 points on the capsule side to 4 on the bus) + the bioshield base [S/E] */
function buildVlca(g, M, { add, tube }) {
  const C = VO.cap, yB = -VO.bus.h
  const busPts = [0, 1, 2, 3].map((i) => { const a = i * PI / 2; return [Math.cos(a) * 1.0, yB - 0.03, Math.sin(a) * 1.0] })
  const capA = [30, 150, 270].map((d) => d * D2R)
  const capPts = capA.map((a) => [Math.cos(a) * C.fit.r, C.fit.y, Math.sin(a) * C.fit.r])
  for (const p of busPts) {
    add(g, 'VLCA separation fitting (bus)', new T.BoxGeometry(0.08, 0.06, 0.08), M.alu, [p[0], p[1] + 0.03 - 0.0, p[2]])
    add(g, 'VLCA separation spring', new T.CylinderGeometry(0.018, 0.018, 0.08, 12), M.polished, [p[0] * 0.92, yB - 0.04, p[2] * 0.92])
  }
  const pairs = [[0, 0], [0, 2], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2], [3, 0]]
  for (const [b, c] of pairs) tube(g, 'VLCA truss member', busPts[b], capPts[c], 0.03, M.alu, 12)
  for (const p of capPts) add(g, 'VLC support fitting', new T.BoxGeometry(0.12, 0.08, 0.12), M.ti, [p[0], p[1] - 0.02, p[2]])
  // bioshield base: a shell over the aeroshell, 3.7 m o.d. [S], offset bs from the aeroshell [E]
  const prof = aeroProfile(C.bs).map(([r, y]) => new T.Vector2(r, y))
  prof.push(new T.Vector2(C.bsR, C.ring + 0.035))
  add(g, 'Bioshield base', new T.LatheGeometry(prof, 96), M.bioshield)
  add(g, 'Bioshield base ring (cap joint)', new T.TorusGeometry(C.bsR - 0.04, 0.035, 10, 96).rotateX(PI / 2), M.alu, [0, C.ring + 0.03, 0])
  add(g, 'Bioshield separation ring', new T.TorusGeometry(1.8, 0.035, 10, 96).rotateX(PI / 2), M.alu, [0, C.ring, 0])
}
/** aeroshell profile [r, y] from the apex to the rim, offset `off` along y (the bioshield base); 70 deg sphere-cone */
function aeroProfile(off = 0) {
  const C = VO.cap, th = C.half * D2R, R = C.D / 2
  const rT = C.Rn * Math.cos(th), capD = C.Rn * (1 - Math.sin(th))
  const coneH = (R - rT) * Math.tan(PI / 2 - th)
  const yApex = C.ring + capD + coneH
  const pts = []
  for (let i = 0; i <= 10; i++) { const t = (i / 10) * (PI / 2 - th); pts.push([C.Rn * Math.sin(t), yApex - C.Rn * (1 - Math.cos(t)) + off]) }
  pts.push([R, C.ring + off])
  return pts
}

/** the Viking Lander Capsule exterior in its flight frame (aeroshell apex +y, base cover below): aeroshell 3.54 m 70 deg
 *  sphere-cone, nose radius 0.876 m, SLA-561V [S]; base cover two frusta and a flat top, the mortar on the axis [S/D] */
export function buildVikingCapsule(opts = {}) {
  const M = opts.mat ?? VO_MAT()
  const { add, tube } = mk(M)
  const C = VO.cap
  const root = new T.Group(); root.name = 'Viking Lander Capsule'
  const prof = aeroProfile(0)
  add(root, 'Aeroshell (SLA-561V ablator)', new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), 128), M.sla)
  add(root, 'Aeroshell rim ring', new T.TorusGeometry(C.D / 2 - 0.005, 0.02, 10, 128).rotateX(PI / 2), M.alu, [0, C.ring, 0])
  // base cover: rim 1.77 -> 0.92 at 62.18 deg half-angle, -> 0.4 at 40 deg, flat top [D from QRG angles and 1.66 m length]
  const aH = prof[0][1] - C.ring
  const H = C.len - aH
  const r0 = C.D / 2, r2 = 0.4
  const k1 = 1 / Math.tan(62.18 * D2R), k2 = 1 / Math.tan(40 * D2R)
  const b = (H - k1 * (r0 - r2)) / (k2 - k1), r1 = r2 + b
  const y1 = C.ring - k1 * (r0 - r1), yTop = C.ring - H
  const cov = [[0, yTop], [r2, yTop], [r1, y1], [r0, C.ring]].map(([r, y]) => new T.Vector2(r, y))
  add(root, 'Base cover (aluminium outer cone, glass-phenolic inner cone)', new T.LatheGeometry(cov, 128), M.cover)
  add(root, 'Base cover cone joint', new T.TorusGeometry(r1, 0.012, 8, 128).rotateX(PI / 2), M.alu, [0, y1, 0])
  add(root, 'Parachute mortar canister (0.38 m)', new T.CylinderGeometry(0.19, 0.19, 0.14, 48), M.cover, [0, yTop - 0.07, 0])
  add(root, 'Mortar cover', new T.CylinderGeometry(0.195, 0.195, 0.012, 48), M.darkBox, [0, yTop - 0.146, 0])
  // vents and separation fittings round the rim
  for (let i = 0; i < 3; i++) {
    const a = (30 + i * 120) * D2R
    add(root, 'Aeroshell separation fitting', new T.BoxGeometry(0.1, 0.05, 0.1), M.ti, [Math.cos(a) * 1.7, C.ring - 0.025, Math.sin(a) * 1.7])
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2, r = (r1 + r2) / 2, y = (y1 + yTop) / 2
    const v = add(root, 'Base cover vent', new T.CylinderGeometry(0.04, 0.04, 0.012, 20), M.darkBox, [Math.cos(a) * (r + 0.004), y, Math.sin(a) * (r + 0.004)])
    v.quaternion.setFromUnitVectors(Yv, new T.Vector3(Math.cos(a) * Math.cos(40 * D2R), -Math.sin(40 * D2R), Math.sin(a) * Math.cos(40 * D2R)))
  }
  void tube
  if (opts.finish !== false) finish(root, opts.finish)
  return { root, mat: M, dims: { yTop, y1, r1 } }
}

/** the cruise stack: orbiter + VLCA + bioshield base + the capsule on pivot_lander_separation */
export function buildVikingStack(opts = {}) {
  const M = opts.mat ?? VO_MAT()
  const vo = buildVikingOrbiter({ ...opts, mat: M, vlca: true, finish: false, name: 'Viking spacecraft (VO + VLC)' })
  const sep = pivot(vo.root, 'lander_separation', [0, VO.cap.ring, 0], [0, -1, 0])
  const cap = buildVikingCapsule({ mat: M, finish: false })
  cap.root.position.y = -VO.cap.ring
  sep.add(cap.root)
  const setSeparation = (d = 0) => { sep.position.y = VO.cap.ring - d }
  finish(vo.root, opts.finish)
  return { ...vo, capsule: cap, separation: sep, setSeparation }
}
