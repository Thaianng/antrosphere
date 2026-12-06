// Hubble Space Telescope (as flown since SM4, 2009: SA3 rigid arrays, WFC3, COS, Soft Capture Mechanism), shared by the
// teardown page (browser-safe: three.js only). Numbers: teardown/hubble-shared/FACTS.md ([S] sourced, [D] derived, [E]
// estimate, MODEL = a modelling choice). Metres.
// Frame (MODEL, right-handed): +y = +V1 (the optical axis, toward the sky: the aperture door end), +z = +V2 (the solar
// array side), +x = +V3 (the HGA / aperture-door-hinge side). Origin at the primary mirror's vertex.
//  - aft shroud y -3.0 .. 0.7, R 2.05: polished aluminium tiles in strips with rivet rows (the photos S109E5768 and
//    S125E009990), gold trim strips, yellow handrails; the aft bulkhead: silver tile strips with dark strips, the ring
//    handrail, the aft LGA (gold cone), the Soft Capture Mechanism ring (SM4).
//  - equipment section y 0.7 .. 2.2: a 12-sided ring of bays, 4.2 m across the corners [S max diameter], 10 equipment
//    bays + 2 trunnion bays [S]; crinkled silver MLI doors and polished NOBL panels; batteries in bays 2 and 3 [S],
//    reaction wheels in bays 6 and 9 [S].
//  - forward shell y 2.2 .. 6.2 and light shield 6.2 .. 10.2, both 3.1 m across, 4 m long [S]; silver blankets; 4
//    magnetic torquers [S]; 2 grapple fixtures near the -V3 HGA [S]; scuff plates on +-V2 0.76 m out [S]; the aperture
//    door, ~3 m, hinged at +V3 (MODEL side), opening to 105 deg [S].
//  - OTA: the 2.4 m primary, R 11.04 m [S], central hole 0.6 m (MODEL), 0.3 m thick (MODEL); the 0.3 m secondary
//    4.9 m out (MODEL, FACTS [E]) on a 4-vane spider; central and main baffles; a graphite-epoxy metering truss (MODEL
//    layout); the 10 light-shield baffle rings [S]; the f/24 focus 1.5 m behind the primary vertex (MODEL).
//  - instruments: 4 axial bays behind the focus (ACS, COS, STIS, NICMOS) [S], 4 radial bays: WFC3 and FGS 1-3 [S]
//    (sizes and clocking MODEL); WFC3's radiator on the shroud [S].
//  - SA3: 2 wings 7.1 x 2.6 m [S], each two halves either side of its mast, the long side along V1, turning about the
//    mast (V2) to face the Sun; HGAs: 2 dishes 1.3 m [E] on 4 m booms (MODEL) at +-V3, latched flat on the forward shell
//    for launch [S].
// buildHubble(opts) -> {root, groups, parts, anchors, mat, setDoor(deg), setWings(deg), setHga(k), dims}
import * as T from 'three'
import { finish, metresTex, markCutaway, foilTex, paintPanelTex } from './finish.mjs'

const PI = Math.PI
const D2R = PI / 180
export const HST = {
  aft: { y0: -3.0, y1: 0.7, R: 2.05 },
  eq: { y0: 0.7, y1: 2.2, Rc: 2.1, n: 12 },
  fwd: { y0: 2.2, y1: 6.2, R: 1.55 },
  ls: { y0: 6.2, y1: 10.2, R: 1.55 },
  door: { R: 1.62, t: 0.09, max: 105 },
  pm: { D: 2.4, Rc: 11.04, hole: 0.3, t: 0.3 },
  sm: { D: 0.3, Rc: 1.358, y: 4.9 },
  focus: -1.5,
  wing: { L: 7.1, W: 2.6, y: 2.75, zIn: 2.3 },
  hga: { D: 1.3, L: 4.0, y: 2.45 },
}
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
/** SA3 cells: dark blue-violet, ~4 x 6 cm, silver interconnect lines; a tile = 0.6 m */
function cellMap() {
  return metresTex(canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#6d7380'; g.fillRect(0, 0, w, h)
    const nx = 15, ny = 10, cx = w / nx, cy = h / ny, r = rng(91)
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const k = r()
      g.fillStyle = k < 0.33 ? '#26285a' : k < 0.66 ? '#2a2c62' : '#232552'
      g.fillRect(x * cx + 2, y * cy + 2, cx - 4, cy - 4)
      g.fillStyle = 'rgba(190,196,214,.5)'
      for (let i = 1; i < 6; i++) g.fillRect(x * cx + 2, y * cy + (i * cy) / 6, cx - 4, 0.8)
    }
  }), 0.6)
}
/** the aft bulkhead (on the disc's own uv, the whole 4.1 m disc): silver tile strips ~0.12 m, dark strips, rivets */
function bulkheadMaps() {
  if (!hasDOM()) return {}
  const N = 2048, r = rng(17)
  const strips = []
  for (let y = 0, i = 0; y < N; i++) { const hgt = 46 + (r() * 14) | 0; strips.push([y, hgt, r()]); y += hgt }
  const col = canvasTex(N, N, (g) => {
    g.fillStyle = '#c9ccd0'; g.fillRect(0, 0, N, N)
    for (const [y, hgt, k] of strips) {
      // tiles along the strip, each with its own tone (polished, so the tone reads as reflectivity)
      for (let x = (k * 300) | 0 - 300; x < N; x += 240 + ((k * 97) | 0)) {
        const t = 0.9 + 0.12 * Math.abs(Math.sin(x * 0.013 + y * 0.07))
        g.fillStyle = `rgb(${(214 * t) | 0},${(217 * t) | 0},${(221 * t) | 0})`
        g.fillRect(x, y + 2, 238, hgt - 4)
      }
      g.fillStyle = 'rgba(120,124,130,.55)'; g.fillRect(0, y, N, 2)
    }
    // dark strips (the black-anodised / Kapton tapes in the photo)
    g.fillStyle = '#2a2d33'
    for (let i = 0; i < 14; i++) { const s = strips[(r() * strips.length) | 0]; const x = r() * N; g.fillRect(x, s[0] + 3, 200 + r() * 420, s[1] - 6) }
    // rivet pairs
    g.fillStyle = 'rgba(90,94,100,.8)'
    for (let i = 0; i < 260; i++) { const x = r() * N, y = r() * N; g.beginPath(); g.arc(x, y, 5, 0, 2 * PI); g.arc(x + 22, y, 5, 0, 2 * PI); g.fill() }
  })
  const rough = canvasTex(N, N, (g) => {
    g.fillStyle = 'rgb(40,40,40)'; g.fillRect(0, 0, N, N)
    for (const [y] of strips) { g.fillStyle = 'rgb(110,110,110)'; g.fillRect(0, y, N, 3) }
  }, false)
  return { map: col, roughnessMap: rough }
}
/** the equipment section's NOBL / bay-door panels: flat polished silver plates with a darker border; a tile = 1 bay */
function noblTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#b9bdc2'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#eef0f2'; g.fillRect(18, 18, w - 36, h - 36)
    g.strokeStyle = 'rgba(90,95,100,.7)'; g.lineWidth = 3
    g.strokeRect(60, 70, w - 120, 150); g.strokeRect(60, 290, w - 120, 150)
    g.fillStyle = 'rgba(80,84,90,.8)'
    for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(30 + (i % 6) * 90, i < 6 ? 30 : h - 30, 5, 0, 2 * PI); g.fill() }
  })
}

export const HST_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const kind = (m, k, relief) => { m.userData.kind = k; if (relief !== undefined) m.userData.relief = relief; return m }
  const dom = hasDOM()
  // physical gold (F0 ≈ 1.0, 0.78, 0.34 linear) - clean and glossy: no crinkle relief
  const gold = new T.Color().setRGB(1.0, 0.76, 0.33, T.LinearSRGBColorSpace)
  const polish = dom ? paintPanelTex({ base: '#e2e5e8', panelW: 0.95, panelH: 0.34, seam: 0.4, rivets: true, rivetPitch: 0.045, grime: 0.02, streaks: 0, tone: 0.07, seed: 5, tileM: 1.9, size: 2048 }) : null
  const mli = dom ? foilTex({ base: '#cdd0d4', seed: 11, tileM: 1.3, facets: 900, contrast: 0.9 }) : null
  const blanket = dom ? foilTex({ base: '#d6d8db', seed: 23, tileM: 2.2, facets: 420, contrast: 0.45 }) : null
  const bh = bulkheadMaps()
  return {
    polish: kind(std('Aft shroud (polished aluminium tiles)', dom ? 0xffffff : 0xe2e5e8, 0.3, 0.92, { map: polish }), 'brushed', 0.3),
    bulk: kind(std('Aft bulkhead (polished tiles)', 0xffffff, 0.32, 0.9, { map: bh.map ?? null, roughnessMap: bh.roughnessMap ?? null }), null),
    mli: kind(std('Silver MLI (aluminised Teflon)', dom ? 0xffffff : 0xcdd0d4, 0.3, 0.72, { map: mli, side: T.DoubleSide }), 'foil', 0.5),
    blanket: kind(std('Silver thermal blanket (forward shell, light shield)', dom ? 0xffffff : 0xd6d8db, 0.36, 0.55, { map: blanket }), 'foil', 0.22),
    nobl: kind(std('NOBL panel (polished silver)', 0xffffff, 0.16, 0.75, { map: dom ? noblTex() : null }), null),
    gold: kind(std('Gold (handrails, trim, LGA)', gold, 0.16, 1.0), null),
    goldTape: kind(std('Gold tape (trim strips)', new T.Color().setRGB(0.92, 0.62, 0.2, T.LinearSRGBColorSpace), 0.22, 0.6), null),
    goldPaint: kind(std('Gold-yellow handrail', new T.Color().setRGB(0.95, 0.62, 0.08, T.LinearSRGBColorSpace), 0.24, 0.55), null),
    white: std('White paint', 0xecebe6, 0.45, 0.0),
    radiator: kind(std('Radiator (white silvered Teflon)', 0xf1f1ee, 0.18, 0.15), null),
    door: kind(std('Aperture door (solar-reflective tape)', 0xe9ebee, 0.2, 0.9), null),
    black: std('Flat black (baffles, door inside)', 0x0d0e10, 0.9, 0.0, { side: T.DoubleSide }),
    baffleIn: std('Baffle interior (flat black)', 0x0b0c0e, 0.92, 0.0, { side: T.BackSide }),
    mirror: std('Primary mirror (Al + MgF2)', 0xf4f6f8, 0.03, 1.0),
    mirror2: std('Secondary mirror (Al + MgF2)', 0xf4f6f8, 0.03, 1.0),
    ule: std('Mirror body (ULE glass, honeycomb)', 0xdfe6ea, 0.35, 0.0),
    truss: std('Graphite-epoxy truss', 0x3a3d42, 0.45, 0.3),
    ring: std('Main ring (titanium)', 0x9aa0a6, 0.3, 0.9),
    si: kind(std('Instrument enclosure (silver)', 0xd9dcdf, 0.22, 0.95), 'brushed', 0.4),
    siDark: std('Instrument enclosure (black anodised)', 0x2c2e33, 0.45, 0.4),
    box: std('Electronics box (gold iridite)', 0xb89c55, 0.35, 0.8),
    batt: std('NiH2 battery cells', 0x8d9298, 0.35, 0.7),
    rwa: std('Reaction wheel housing', 0x5b6068, 0.35, 0.7),
    cells: kind(std('Solar cells', 0xffffff, 0.22, 0.4, { map: dom ? cellMap() : null }), null),
    panelBack: std('Array back (white)', 0xe4e3dd, 0.55, 0.0),
    frame: kind(std('Array frame (aluminium)', 0xc9cdd1, 0.25, 0.9), 'brushed'),
    mast: kind(std('Array mast (aluminium tube)', 0xd0d3d6, 0.22, 0.9), 'brushed'),
    dish: std('HGA dish (white)', 0xeceae4, 0.4, 0.0, { side: T.DoubleSide }),
    alu: kind(std('Aluminium fittings', 0xc3c7cb, 0.28, 0.9), 'brushed'),
    torquer: std('Magnetic torquer (black)', 0x26282c, 0.5, 0.3),
  }
}

/**
 * returns {root, groups:{shell, door, ota, si, eqbays, wings, hga, lga}, parts, anchors, mat, setDoor(deg),
 *          setWings(deg about the mast), setHga(k 0 latched .. 1 deployed), dims}
 */
export function buildHubble(opts = {}) {
  const M = opts.mat ?? HST_MAT()
  const root = new T.Group(); root.name = 'Hubble Space Telescope'
  const G = {}
  for (const k of ['shell', 'door', 'ota', 'si', 'eqbays', 'wings', 'hga', 'lga']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 8) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg)
  const cyl = (R, y0, y1, seg = 96, open = true) => { const g = new T.CylinderGeometry(R, R, y1 - y0, seg, 1, open); g.translate(0, (y0 + y1) / 2, 0); return g }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const P = {}
  const r = rng(7)
  /** a handrail: a tube on standoffs every ~0.5 m, offset h off the surface (the points are already offset) */
  const rail = (g, name, pts, mat = M.goldPaint, foot = null) => {
    const v = pts.map((p) => new T.Vector3(...p))
    for (let i = 0; i + 1 < v.length; i++) tube(g, name, v[i].toArray(), v[i + 1].toArray(), 0.016, mat, 10)
    for (const p of v) add(g, name + ' joint', new T.SphereGeometry(0.018, 10, 6), mat, p.toArray())
    if (foot) for (const [a, b] of foot) tube(g, name + ' standoff', a, b, 0.012, mat, 8)
  }

  // ============================================================ the shell
  const { aft, eq, fwd, ls } = HST
  {
    const g = G.shell
    // aft shroud: polished tiles; its inside dark grey
    P.aft = add(g, 'Aft shroud (polished aluminium tiles)', cyl(aft.R, aft.y0, aft.y1, 128), M.polish)
    add(g, 'Aft shroud inside', cyl(aft.R - 0.01, aft.y0, aft.y1, 96), M.baffleIn)
    markCutaway(P.aft, false)
    // the aft bulkhead disc (its own uv: the drawn tile strips), the rim ring
    const disc = new T.CircleGeometry(aft.R, 128).rotateX(PI / 2)
    P.bulk = add(g, 'Aft bulkhead (polished tiles)', disc, M.bulk, [0, aft.y0, 0])
    add(g, 'Aft bulkhead rim', new T.TorusGeometry(aft.R, 0.025, 8, 128).rotateX(PI / 2), M.alu, [0, aft.y0, 0])
    // the ring handrail beyond the rim (the photo: a yellow ring on brackets, slightly aft and outboard)
    {
      const R = aft.R + 0.1, y = aft.y0 + 0.12
      add(g, 'Aft handrail ring', new T.TorusGeometry(R, 0.018, 10, 160).rotateX(PI / 2), M.goldPaint, [0, y, 0])
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 2 * PI
        add(g, 'Handrail bracket', new T.BoxGeometry(0.12, 0.06, 0.05), M.goldPaint, [Math.cos(a) * (aft.R + 0.05), y, Math.sin(a) * (aft.R + 0.05)]).rotation.y = -a
      }
    }
    // gold trim strips on the shroud seams, and longitudinal handrails (6, clocked between them: MODEL)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI + 0.1, R = aft.R + 0.004
      const s = add(g, 'Gold trim strip', new T.BoxGeometry(0.045, aft.y1 - aft.y0 - 0.2, 0.006), M.goldTape, [Math.cos(a) * R, (aft.y0 + aft.y1) / 2, Math.sin(a) * R])
      s.rotation.y = PI / 2 - a
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI + 0.42, R = aft.R + 0.085, R0 = aft.R
      const c = Math.cos(a), s = Math.sin(a)
      const ys = [aft.y0 + 0.4, -1.6, -0.4, aft.y1 - 0.25]
      rail(g, 'Aft shroud handrail', ys.map((y) => [c * R, y, s * R]), M.goldPaint, ys.map((y) => [[c * R0, y, s * R0], [c * R, y, s * R]]))
    }
    // WFC3's radiator on the shroud (on +x, the radial bay: MODEL clocking), 0.8 x 2.2 m [S]
    {
      const a = 0, R = aft.R + 0.03
      const rad = add(g, 'WFC3 radiator', new T.BoxGeometry(0.03, 2.2, 0.8), M.radiator, [R, -1.4, 0]); rad.rotation.y = -a
      for (const dz of [-0.42, 0.42]) add(g, 'Radiator frame', new T.BoxGeometry(0.05, 2.24, 0.03), M.alu, [R, -1.4, dz])
      anchor('wfc3rad', g, R + 0.05, -1.4, 0)
    }
    // the aft LGA: a gold cone on a short post off the bulkhead (-z half: MODEL position)
    {
      const L = G.lga
      const x = 1.2, z = -1.25, y = aft.y0
      add(L, 'Aft LGA post', new T.CylinderGeometry(0.03, 0.03, 0.12, 12), M.alu, [x, y - 0.06, z])
      add(L, 'Aft LGA flange', new T.CylinderGeometry(0.1, 0.1, 0.015, 24), M.gold, [x, y - 0.13, z])
      add(L, 'Aft LGA cone (gold)', new T.CylinderGeometry(0.075, 0.018, 0.38, 24), M.gold, [x, y - 0.33, z])
      add(L, 'Aft LGA tip', new T.CylinderGeometry(0.018, 0.018, 0.03, 12), M.black, [x, y - 0.53, z])
      anchor('lgaAft', L, x, y - 0.33, z)
    }
    // the Soft Capture Mechanism (SM4): a ring with three targets at the bulkhead centre [S presence; sizes MODEL]
    {
      const y = aft.y0
      add(g, 'Soft Capture Mechanism ring', new T.CylinderGeometry(0.62, 0.62, 0.22, 64, 1, true), M.alu, [0, y - 0.11, 0])
      add(g, 'Soft Capture Mechanism face', new T.RingGeometry(0.4, 0.62, 64).rotateX(PI / 2), M.white, [0, y - 0.22, 0])
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * 2 * PI + 0.3
        add(g, 'SCM target', new T.CylinderGeometry(0.06, 0.06, 0.04, 16), M.black, [Math.cos(a) * 0.5, y - 0.25, Math.sin(a) * 0.5])
      }
      anchor('scm', g, 0, y - 0.15, 0)
    }
    anchor('bulk', g, 0, aft.y0, 0)
    anchor('aft', g, aft.R, -1.2, 0)

    // equipment section: 12 bays (k 0..11, bay number k + 1 counted from +x toward +z: MODEL); two trunnion bays on +-z
    const n = eq.n, Rc = eq.Rc, Rf = Rc * Math.cos(PI / n), side = 2 * Rc * Math.sin(PI / n)
    P.bays = []
    const bayN = [1, 2, 3, 4, 5, 'T', 6, 7, 8, 9, 10, 'T']
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * PI
      const c = Math.cos(a), s = Math.sin(a)
      const bay = new T.Group(); bay.name = `Equipment bay ${bayN[k]}`; bay.position.set(0, (eq.y0 + eq.y1) / 2, 0); bay.rotation.y = -a; g.add(bay)
      const hgt = eq.y1 - eq.y0
      // the door (outer face): NOBL plates on alternate bays, crinkled MLI on the others (S125E009990)
      const noblBay = k % 3 === 1
      add(bay, noblBay ? 'Bay door (NOBL panel)' : 'Bay door (silver MLI)', new T.BoxGeometry(0.04, hgt - 0.06, side - 0.05), noblBay ? M.nobl : M.mli, [Rf, 0, 0])
      add(bay, 'Bay frame', new T.BoxGeometry(0.05, hgt, 0.04), M.alu, [Rf, 0, side / 2 - 0.01])
      // door handrail (a horizontal bar under the door: MODEL)
      if (bayN[k] !== 'T') rail(bay, 'Bay handrail', [[Rf + 0.09, -hgt / 2 + 0.16, -side / 2 + 0.2], [Rf + 0.09, -hgt / 2 + 0.16, side / 2 - 0.2]], M.goldPaint,
        [[[Rf, -hgt / 2 + 0.16, -side / 2 + 0.2], [Rf + 0.09, -hgt / 2 + 0.16, -side / 2 + 0.2]], [[Rf, -hgt / 2 + 0.16, side / 2 - 0.2], [Rf + 0.09, -hgt / 2 + 0.16, side / 2 - 0.2]]])
      P.bays.push({ g: bay, n: bayN[k], a, c, s })
    }
    // top and bottom decks of the ring (12-gon annuli), the step down to the forward shell
    const deck = (y, name) => {
      const sh = new T.Shape()
      for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * PI + PI / n; const x = Rc * Math.cos(a), z = Rc * Math.sin(a); i ? sh.lineTo(x, z) : sh.moveTo(x, z) }
      const hole = new T.Path(); hole.absarc(0, 0, fwd.R - 0.01, 0, 2 * PI, true); sh.holes.push(hole)
      const geo = new T.ShapeGeometry(sh, 64).rotateX(PI / 2)
      // the 12-gon was drawn with its corners on the bay seams: turn it so the flats face the doors
      geo.rotateY(0)
      return add(g, name, geo, M.mli, [0, y, 0])
    }
    const top = deck(eq.y1, 'Equipment section top deck (MLI)'); top.material = M.mli
    // the 12-gon outline: corners between the doors
    top.rotation.y = 0
    deck(eq.y0, 'Equipment section bottom deck (MLI)').rotation.y = 0
    add(g, 'Equipment section inner wall', cyl(fwd.R - 0.01, eq.y0, eq.y1, 64), M.baffleIn)
    // trunnions on the two trunnion bays (+-z), the keel fitting under -x (MODEL)
    for (const sz of [-1, 1]) add(g, 'Trunnion pin', new T.CylinderGeometry(0.09, 0.09, 0.32, 24).rotateX(PI / 2), M.alu, [0, (eq.y0 + eq.y1) / 2, sz * (Rf + 0.16)])
    anchor('eq', g, Rf, (eq.y0 + eq.y1) / 2, 0)

    // forward shell and light shield: silver blankets, a joint ring between them, the dark inside
    P.fwd = add(g, 'Forward shell (silver thermal blanket)', cyl(fwd.R, fwd.y0, fwd.y1, 112), M.blanket)
    P.ls = add(g, 'Light shield (silver thermal blanket)', cyl(ls.R, ls.y0, ls.y1, 112), M.blanket)
    markCutaway(P.fwd, false); markCutaway(P.ls, false)
    add(g, 'Forward shell / light shield joint ring', new T.TorusGeometry(fwd.R + 0.01, 0.03, 8, 112).rotateX(PI / 2), M.alu, [0, fwd.y1, 0])
    add(g, 'Aperture rim', new T.TorusGeometry(ls.R + 0.005, 0.04, 8, 112).rotateX(PI / 2), M.alu, [0, ls.y1, 0])
    add(g, 'Forward shell inside (flat black)', cyl(fwd.R - 0.015, fwd.y0, ls.y1, 96), M.baffleIn)
    // the light shield's 10 internal baffle rings [S]
    for (let i = 0; i < 10; i++) add(g, 'Light-shield baffle ring', new T.RingGeometry(1.32, fwd.R - 0.02, 96).rotateX(-PI / 2), M.black, [0, ls.y0 + 0.25 + i * 0.38, 0])
    // 4 magnetic torquers 90 deg apart [S], clocked 45 deg off the HGA and array axes (MODEL)
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2, R = fwd.R + 0.12
      const tq = add(g, 'Magnetic torquer', new T.CylinderGeometry(0.06, 0.06, 2.6, 16), M.torquer, [Math.cos(a) * R, 4.3, Math.sin(a) * R])
      for (const dy of [-1.0, 1.0]) add(g, 'Torquer bracket', new T.BoxGeometry(0.1, 0.06, 0.1), M.alu, [Math.cos(a) * (fwd.R + 0.06), 4.3 + dy, Math.sin(a) * (fwd.R + 0.06)])
      void tq
    }
    // the 2 grapple fixtures, next to the -V3 HGA drive [S]
    for (const dz of [-0.55, 0.55]) {
      const y = 3.0, x = -(fwd.R + 0.04)
      add(g, 'Grapple fixture base', new T.BoxGeometry(0.06, 0.36, 0.36), M.alu, [x, y, dz])
      add(g, 'Grapple fixture pin', new T.CylinderGeometry(0.03, 0.03, 0.28, 12).rotateZ(PI / 2), M.white, [x - 0.17, y, dz])
      add(g, 'Grapple fixture target', new T.CylinderGeometry(0.07, 0.07, 0.02, 20).rotateZ(PI / 2), M.black, [x - 0.04, y + 0.25, dz])
    }
    // scuff plates on +-z of the light shield, on struts ~0.76 m out [S]
    for (const sz of [-1, 1]) {
      const y = 8.6, z = sz * (ls.R + 0.76)
      add(g, 'Scuff plate', new T.BoxGeometry(0.5, 1.0, 0.04), M.alu, [0, y, z])
      for (const dy of [-0.4, 0.4]) for (const dx of [-0.18, 0.18]) tube(g, 'Scuff plate strut', [dx, y + dy, sz * ls.R], [dx, y + dy, z], 0.02, M.alu, 8)
    }
    // magnetometers and Sun sensors near the aperture [S], the forward LGA (gold) on a mast at the rim
    for (const [a, nm] of [[0.9, 'Magnetometer'], [2.3, 'Magnetometer'], [-0.9, 'Coarse Sun sensor'], [-2.3, 'Coarse Sun sensor']]) {
      const R = ls.R + 0.08
      add(g, nm, new T.BoxGeometry(0.14, 0.12, 0.14), nm[0] === 'M' ? M.white : M.box, [Math.cos(a) * R, ls.y1 - 0.35, Math.sin(a) * R])
    }
    {
      const L = G.lga, a = -PI / 2 - 0.5, R = ls.R + 0.22, x = Math.cos(a) * R, z = Math.sin(a) * R, y = ls.y1 - 0.6
      tube(L, 'Forward LGA mast', [Math.cos(a) * ls.R, y - 0.4, Math.sin(a) * ls.R], [x, y, z], 0.025, M.alu, 10)
      add(L, 'Forward LGA flange', new T.CylinderGeometry(0.1, 0.1, 0.015, 24), M.gold, [x, y + 0.01, z])
      add(L, 'Forward LGA cone (gold)', new T.CylinderGeometry(0.018, 0.075, 0.38, 24), M.gold, [x, y + 0.21, z])
      add(L, 'Forward LGA tip', new T.CylinderGeometry(0.018, 0.018, 0.03, 12), M.black, [x, y + 0.415, z])
      anchor('lgaFwd', L, x, y + 0.2, z)
    }
    anchor('fwd', g, fwd.R, 4.2, 0)
    anchor('ls', g, ls.R, 8.2, 0)
  }

  // ============================================================ the aperture door (hinged at +x on the rim)
  {
    const { R, t } = HST.door
    const hinge = new T.Group(); hinge.name = 'Aperture door hinge'; hinge.position.set(ls.R + 0.04, ls.y1 + t / 2 + 0.03, 0); G.door.add(hinge)
    const d = new T.Group(); d.position.set(-R, 0, 0); hinge.add(d)
    add(d, 'Aperture door (solar-reflective tape)', new T.CylinderGeometry(R, R, t * 0.6, 112, 1, true), M.door)
    add(d, 'Aperture door outside', new T.CircleGeometry(R, 112).rotateX(-PI / 2), M.door, [0, t * 0.3, 0])
    add(d, 'Aperture door inside (flat black)', new T.CircleGeometry(R, 112).rotateX(PI / 2), M.black, [0, -t * 0.3, 0])
    // stiffening ribs on the outside (honeycomb panel with edge frame: MODEL)
    for (const dz of [-0.6, 0, 0.6]) add(d, 'Door rib', new T.BoxGeometry(2 * Math.sqrt(R * R - dz * dz) - 0.1, 0.03, 0.06), M.alu, [0, t * 0.3 + 0.015, dz])
    add(hinge, 'Door hinge arm', new T.BoxGeometry(0.4, 0.12, 0.5), M.alu, [-0.15, 0, 0])
    add(hinge, 'Door drive', new T.CylinderGeometry(0.09, 0.09, 0.6, 20).rotateX(PI / 2), M.alu, [0.02, -0.02, 0])
    P.door = hinge
    anchor('door', d, 0, t, 0)
  }

  // ============================================================ the OTA
  {
    const g = G.ota
    const { D, Rc, hole, t } = HST.pm
    const R = D / 2, sag = (x) => (x * x) / (2 * Rc)
    // the primary: front face (the mirror) and the body behind it
    const front = []
    for (let i = 0; i <= 24; i++) { const x = hole + ((R - hole) * i) / 24; front.push([x, sag(x)]) }
    P.primary = add(g, 'Primary mirror (Al + MgF2)', lathe(front.slice().reverse(), 128), M.mirror)
    const body = [[R, sag(R) - 0.002], [R, -t], [hole, -t], [hole, sag(hole) - 0.002]]
    const pb = add(g, 'Primary mirror body (ULE glass)', lathe(body, 128), M.ule)
    markCutaway(pb, false)
    // the main ring around it (titanium), the 24 figure-control actuators' reaction plate behind (beryllium) [S]
    add(g, 'Main ring', cyl(R + 0.12, -0.35, 0.15, 112, false), M.ring)
    add(g, 'Reaction plate (beryllium)', new T.CylinderGeometry(R - 0.05, R - 0.05, 0.06, 96), M.ring, [0, -t - 0.12, 0])
    for (let i = 0; i < 24; i++) {
      const ring = i < 6 ? 0.5 : i < 12 ? 0.8 : 1.05, k = i < 6 ? i / 6 : i < 12 ? (i - 6) / 6 + 1 / 12 : (i - 12) / 12
      const a = k * 2 * PI
      add(g, 'Figure-control actuator', new T.CylinderGeometry(0.025, 0.025, 0.1, 10), M.alu, [Math.cos(a) * ring, -t - 0.06, Math.sin(a) * ring])
    }
    // the central baffle (out of the hole) and the secondary's baffle
    add(g, 'Central baffle', cyl(hole + 0.03, -0.1, 1.7, 48), M.black)
    // the secondary: convex hyperboloid facing -y at y = sm.y, in a housing on a 4-vane spider
    {
      const r2 = HST.sm.D / 2, y = HST.sm.y
      const face = []
      for (let i = 0; i <= 12; i++) { const x = (r2 * i) / 12; face.push([x, y + (x * x) / (2 * HST.sm.Rc)]) }
      P.secondary = add(g, 'Secondary mirror (Al + MgF2)', lathe(face, 64), M.mirror2)
      P.secondary.material.side = T.DoubleSide
      add(g, 'Secondary housing', cyl(r2 + 0.04, y + 0.01, y + 0.35, 48, false), M.siDark)
      add(g, 'Secondary baffle', new T.CylinderGeometry(0.32, r2 + 0.05, 0.6, 48, 1, true), M.black, [0, y - 0.28, 0])
      for (let i = 0; i < 4; i++) {
        const a = PI / 4 + (i * PI) / 2
        const vane = add(g, 'Spider vane', new T.BoxGeometry(fwd.R - 0.25, 0.25, 0.012), M.black, [Math.cos(a) * (fwd.R / 2 + 0.1), y + 0.15, Math.sin(a) * (fwd.R / 2 + 0.1)])
        vane.rotation.y = -a
      }
      anchor('secondary', g, 0, y, 0)
    }
    // the metering truss (graphite-epoxy; MODEL: 3 rings of 8 bays with diagonals)
    {
      const rings = [0.3, 2.5, 4.7], Rt = 1.38, nb = 8
      for (const y of rings) add(g, 'Truss ring', new T.TorusGeometry(Rt, 0.025, 6, 64).rotateX(PI / 2), M.truss, [0, y, 0])
      for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < nb; i++) {
        const a0 = (i / nb) * 2 * PI, a1 = ((i + 0.5) / nb) * 2 * PI, a2 = ((i + 1) / nb) * 2 * PI
        const p = (a, y) => [Math.cos(a) * Rt, y, Math.sin(a) * Rt]
        tube(g, 'Metering truss strut', p(a0, rings[j]), p(a1, rings[j + 1]), 0.022, M.truss, 6)
        tube(g, 'Metering truss strut', p(a1, rings[j + 1]), p(a2, rings[j]), 0.022, M.truss, 6)
      }
    }
    anchor('primary', g, 0.8, sag(0.8), 0)
    anchor('focus', g, 0, HST.focus, 0)
  }

  // ============================================================ the instruments (aft shroud)
  {
    const g = G.si
    // 4 axial bays behind the focus: phone-booth boxes 0.9 x 0.9 x 2.2 m (MODEL sizes), clocked on the diagonals
    const axial = [['ACS', 1, 1], ['COS', -1, 1], ['STIS', -1, -1], ['NICMOS', 1, -1]]
    for (const [nm, sx, sz] of axial) {
      const b = add(g, `${nm} (axial instrument)`, new T.BoxGeometry(0.9, 2.2, 0.9), nm === 'NICMOS' ? M.siDark : M.si, [sx * 0.52, -1.75, sz * 0.52])
      markCutaway(b, false)
      add(g, `${nm} entrance aperture`, new T.CylinderGeometry(0.08, 0.08, 0.05, 20), M.black, [sx * 0.32, -0.63, sz * 0.32])
      add(g, `${nm} handle`, new T.TorusGeometry(0.12, 0.016, 8, 24, PI), M.goldPaint, [sx * 0.52, -2.86, sz * 0.52]).rotation.set(PI, 0, 0)
      anchor(nm.toLowerCase(), g, sx * 0.52, -1.75, sz * 0.52)
    }
    // the focal-plane structure (a ring frame around the f/24 focus)
    add(g, 'Focal plane structure', new T.TorusGeometry(0.95, 0.04, 8, 64).rotateX(PI / 2), M.alu, [0, -0.62, 0])
    // 4 radial bays on the axes: WFC3 (+x) and FGS 1-3 (MODEL clocking), wedge boxes 0.55 x 1.4 x 1.1
    const radial = [['WFC3', 0], ['FGS 1', PI / 2], ['FGS 2', PI], ['FGS 3', -PI / 2]]
    for (const [nm, a] of radial) {
      const b = new T.Group(); b.name = nm; b.rotation.y = -a; g.add(b)
      const box = add(b, `${nm} (radial instrument)`, new T.BoxGeometry(0.55, 1.4, 1.1), nm === 'WFC3' ? M.si : M.box, [1.68, -1.35, 0])
      markCutaway(box, false)
      add(b, `${nm} pickoff mirror arm`, new T.BoxGeometry(0.6, 0.06, 0.08), M.alu, [1.15, -0.72, 0])
      const c = Math.cos(a), s = Math.sin(a)
      anchor(nm.replace(' ', '').toLowerCase(), g, c * 1.68, -1.35, s * 1.68)
    }
    // the 3 rate sensor units (6 gyros) by the FGSs [S presence; position MODEL]
    for (let i = 0; i < 3; i++) {
      const a = PI / 2 + 0.5 + i * 0.35
      add(g, 'Rate sensor unit (2 gyros)', new T.BoxGeometry(0.3, 0.22, 0.25), M.box, [Math.cos(a) * 1.89, -2.55, Math.sin(a) * 1.89]).rotation.y = -a
    }
    anchor('rsu', g, Math.cos(PI / 2 + 0.85) * 1.75, -2.55, Math.sin(PI / 2 + 0.85) * 1.75)
    anchor('si', g, 0.52, -1.75, 0.52)
  }

  // ============================================================ the equipment bays' contents
  {
    const g = G.eqbays
    const n = eq.n, Rf = eq.Rc * Math.cos(PI / n)
    for (const b of P.bays) {
      const inner = new T.Group(); inner.name = `${b.g.name} contents`; inner.position.copy(b.g.position); inner.rotation.copy(b.g.rotation); g.add(inner)
      const hgt = eq.y1 - eq.y0 - 0.1
      if (b.n === 2 || b.n === 3) {
        // a battery module: 3 NiH2 batteries [S], each a rack of pressure-vessel cells
        for (let j = 0; j < 3; j++) add(inner, 'Battery tray', new T.BoxGeometry(0.48, 0.04, 0.72), M.alu, [Rf - 0.25, -0.45 + j * 0.45 - 0.21, 0])
        for (let j = 0; j < 3; j++) for (let c = 0; c < 6; c++) {
          const m = add(inner, 'NiH2 battery cell', new T.CylinderGeometry(0.06, 0.06, 0.38, 16), M.batt, [Rf - 0.2 - (c % 2) * 0.14, -0.45 + j * 0.45, -0.3 + ((c / 2) | 0) * 0.2])
          markCutaway(m, false)
        }
        anchor(`batt${b.n}`, inner, Rf - 0.25, 0, 0)
      } else if (b.n === 6 || b.n === 9) {
        // reaction wheels: 2 per bay [S 4 RWAs in bays 6 and 9], 45 kg each [S]; wheel ~0.6 m (MODEL)
        for (const dy of [-0.35, 0.35]) {
          const w = add(inner, 'Reaction wheel', new T.CylinderGeometry(0.29, 0.29, 0.14, 48).rotateZ(PI / 2), M.rwa, [Rf - 0.28, dy, 0])
          w.rotation.y = dy > 0 ? 0.5 : -0.5
          markCutaway(w, false)
          add(inner, 'Reaction wheel hub', new T.CylinderGeometry(0.06, 0.06, 0.2, 16).rotateZ(PI / 2), M.alu, [Rf - 0.28, dy, 0]).rotation.y = w.rotation.y
        }
        anchor(`rwa${b.n}`, inner, Rf - 0.28, 0, 0)
      } else if (b.n !== 'T') {
        for (let j = 0; j < 3; j++) {
          const m = add(inner, 'Electronics box', new T.BoxGeometry(0.48, 0.35, 0.7), M.box, [Rf - 0.25, -0.45 + j * 0.45, 0])
          markCutaway(m, false)
        }
      }
      void hgt
    }
  }

  // ============================================================ SA3 wings (+-z)
  {
    const { L, W, y, zIn } = HST.wing
    P.wings = []
    for (const sz of [1, -1]) {
      const root2 = new T.Group(); root2.name = `Solar array wing ${sz > 0 ? '+V2' : '-V2'}`; root2.position.set(0, y, 0); G.wings.add(root2)
      // the mast from the shell out through the wing's middle (along z)
      const mastEnd = sz * (zIn + W + 0.1)
      tube(root2, 'Array mast', [0, 0, sz * (fwd.R - 0.02)], [0, 0, mastEnd], 0.045, M.mast, 16)
      add(root2, 'Solar array drive', new T.CylinderGeometry(0.16, 0.16, 0.3, 24).rotateX(PI / 2), M.alu, [0, 0, sz * (fwd.R + 0.15)])
      add(root2, 'Mast saddle', new T.BoxGeometry(0.4, 0.3, 0.12), M.alu, [0, 0, sz * (fwd.R + 0.02)])
      // the wing turns about the mast
      const wing = new T.Group(); wing.name = 'Wing (turns about the mast)'; root2.add(wing)
      const half = L / 2 - 0.05
      for (const sy of [-1, 1]) {
        const pc = sy * (0.06 + half / 2), zc = sz * (zIn + W / 2)
        const front = add(wing, 'Solar cells', new T.PlaneGeometry(W - 0.06, half - 0.06), M.cells, [0.022, pc, zc]); front.rotation.set(0, PI / 2, 0)
        const back = add(wing, 'Array back (white)', new T.PlaneGeometry(W - 0.06, half - 0.06), M.panelBack, [-0.022, pc, zc]); back.rotation.set(0, -PI / 2, 0)
        // frame
        add(wing, 'Array frame', new T.BoxGeometry(0.05, half, 0.04), M.frame, [0, pc, sz * zIn])
        add(wing, 'Array frame', new T.BoxGeometry(0.05, half, 0.04), M.frame, [0, pc, sz * (zIn + W)])
        add(wing, 'Array frame', new T.BoxGeometry(0.05, 0.04, W), M.frame, [0, sy * (0.06 + half), zc])
        add(wing, 'Array frame', new T.BoxGeometry(0.05, 0.04, W), M.frame, [0, sy * 0.06, zc])
        add(wing, 'Array spar', new T.BoxGeometry(0.04, half, 0.03), M.frame, [0, pc, zc])
      }
      P.wings.push(wing)
      anchor(sz > 0 ? 'wing' : 'wingB', root2, 0, 1.6, sz * (zIn + W / 2))
    }
  }

  // ============================================================ HGAs (+-x)
  {
    const { D, L, y } = HST.hga
    P.hga = []
    for (const sx of [1, -1]) {
      const base = new T.Group(); base.name = `HGA ${sx > 0 ? '+V3' : '-V3'}`; base.position.set(sx * (fwd.R + 0.06), y, 0); base.rotation.y = sx > 0 ? 0 : PI; G.hga.add(base)
      add(base, 'HGA hinge', new T.BoxGeometry(0.16, 0.24, 0.3), M.alu, [-0.02, 0, 0])
      const hinge = new T.Group(); hinge.name = 'HGA boom hinge'; base.add(hinge)
      tube(hinge, 'HGA boom', [0, 0, 0], [L, 0, 0], 0.05, M.mast, 14)
      // the 2-axis gimbal at the boom end and the dish; the dish flips 180 deg about the boom between stowed and deployed
      const gim = new T.Group(); gim.name = 'HGA gimbal'; gim.position.set(L, 0, 0); hinge.add(gim)
      add(gim, 'HGA gimbal', new T.BoxGeometry(0.18, 0.18, 0.18), M.alu)
      const dg = new T.Group(); dg.position.set(0, -0.2, 0); gim.add(dg)
      const R = D / 2, depth = 0.18
      const prof = []
      for (let i = 0; i <= 16; i++) { const x = (R * i) / 16; prof.push([x, -depth + (depth * x * x) / (R * R)]) }
      // the dish opens toward local -y (stowed: outward)
      const dish = add(dg, 'HGA dish (white)', lathe(prof, 64), M.dish)
      dish.rotation.x = PI
      add(dg, 'HGA rim', new T.TorusGeometry(R, 0.015, 6, 64).rotateX(PI / 2), M.alu, [0, 0, 0])
      add(dg, 'HGA feed', new T.CylinderGeometry(0.04, 0.06, 0.35, 16), M.white, [0, -0.15, 0]).rotation.x = PI
      for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI; tube(dg, 'HGA feed strut', [Math.cos(a) * R * 0.9, -0.02, Math.sin(a) * R * 0.9], [0, -0.33, 0], 0.008, M.alu, 6) }
      P.hga.push({ hinge, gim, sx })
      anchor(sx > 0 ? 'hga' : 'hgaB', gim, 0, 0, 0)
    }
  }

  // ------------------------------------------------------------ controls
  /** the aperture door: deg open (0 closed, 105 max [S]) */
  const setDoor = (deg = 90) => { P.door.rotation.z = (-Math.min(HST.door.max, Math.max(0, deg)) * D2R) }
  /** the wings: their angle about the mast (deg; 0 = cells facing +x) */
  const setWings = (deg = 0) => { for (const w of P.wings) w.rotation.z = deg * D2R }
  /** the HGAs: 0 latched flat along the forward shell, 1 deployed (boom out along +-x, dish toward +y) */
  const setHga = (k = 1) => {
    for (const h of P.hga) { h.hinge.rotation.z = (PI / 2) * (1 - k); h.gim.rotation.x = PI * k }
  }
  setDoor(90); setWings(0); setHga(1)
  void r
  finish(root, opts.finish)
  return { root, groups: G, parts: P, anchors, mat: M, setDoor, setWings, setHga, dims: HST }
}
