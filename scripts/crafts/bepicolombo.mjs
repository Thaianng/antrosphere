// BepiColombo (ESA/JAXA, 2018-): the Mercury Composite Spacecraft, outside and in, shared by Antrosphere and the
// teardown page (browser-safe: three.js only). Numbers: teardown/bepi-shared/FACTS.md. Metres.
// Model frame from the SPICE body frames (FACTS 0a): x = +X_sc (the MTM wing hinge axis; the MPO HGA side),
// y = -Z_sc (UP the stack: MTM -> MPO -> MOSIF -> Mio), z = +Y_sc (toward the Sun in cruise; the MPO radiator is the
// -z face). Origin: the MTM/MPO interface point on the separation plane (the FK origin).
// Proportions are measured on ESA's SPICE model (public/models/bepicolombo.glb, world/10,000 = metres) [D]:
//   MTM body 3.2 x 1.45 x 3.1 m on a 0.63 m lower bay, two wings of 5 panels (15 m each, ~30 m tip to tip, 42 m2);
//   the CFRP cone from the 1,666 mm launch ring to the MPO; four T6 ion engines at the corners of a square on the
//   bottom (+Z_sc), each on its gimbal; 12 x 10 N thrusters. Xenon (~580 kg) and bipropellant tanks: count and layout
//   NOT published, drawn as an illustration (3 xenon + 2 biprop) and labelled so on the page.
//   MPO box 3.6 x 1.8 x 2.2 m (ESA quotes 2.4 x 2.2 x 1.7 without the radiator wings) with the 3.7 m radiator and its
//   angled fins on -z, the single 3-panel wing on +z (axis tilted 24 deg from +Y_sc toward +Z_sc), the 1.1 m HGA on
//   the top panel at +x, the MGA horn on its 2 m boom, two central tanks + two small ones, 4 x 22 N on the nadir (the
//   bottom, facing the MTM in cruise).
//   MOSIF: a truss cone covered in MLI, open at the top, ~2.1 m tall; Mio: an octagon inside a 1.8 m circle, 1.1 m
//   tall, upper band 70 % cells / 30 % OSR, lower band OSR, the 0.8 m flat helical-array HGA (despun) on top, four
//   15 m wires and two 5 m masts stowed (the page deploys them).
import * as T from 'three'
import { finish, blanketTex, foilTex, metresTex, markPivot, markCutaway } from './finish.mjs'

export const BEPI = {
  mtm: { w: 3.2, d: 3.1, y0: -1.51, y1: -0.07, bay: 0.63, cone: [0.833, 0.655], wingLen: 15.0, panels: 5, panelH: 1.72, yoke: 1.0, wingY: -0.78 },
  mpo: { w: 3.6, d: 2.2, y0: 0.06, y1: 1.86, radW: 3.7, wingTilt: 24, panels: 3, panelL: 1.55, panelW: 2.3, hga: 1.1, mgaBoom: 2.0 },
  mosif: { y0: 1.86, y1: 4.0, r0: 1.18, r1: 1.38 },
  mio: { r: 0.9, y0: 1.96, h: 1.1, hga: 0.8, wire: 15, mast: 5 },
  t6: { r: 0.17, len: 0.34, at: 0.86 },
  launchKg: 4043.2, // [BEN] Table 1
  modKg: { mtm: 1827.9, mpo: 1819.8, mio: 274.7, mosif: 120.8 },
}

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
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
/** high-temperature MLI: off-white ceramic cloth quilted in a grid (the MPO and MOSIF look) */
function quiltMap(base = '#e6e4de', seed = 3, cells = 8) {
  if (typeof document !== 'undefined') return blanketTex({ base, seed, tileM: 1.2 + cells * 0.05 })
  const r = rng(seed)
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,115,100,${0.02 + 0.04 * r()})`; g.fillRect(r() * w, r() * h, 2 + r() * 40, 1 + r() * 3) }
    const s = w / cells
    g.strokeStyle = 'rgba(110,105,95,.45)'; g.lineWidth = 2
    for (let i = 0; i <= cells; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke() }
    for (let i = 0; i <= cells; i++) for (let j = 0; j <= cells; j++) { g.fillStyle = 'rgba(80,78,70,.6)'; g.beginPath(); g.arc(i * s, j * s, 3, 0, 7); g.fill() }
  }, true, [1, 1])
}
/** gold Kapton blanket, creased */
function kaptonMap(seed = 5) {
  if (typeof document !== 'undefined') return foilTex({ base: '#c89a3c', seed })
  const r = rng(seed)
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c89a3c'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 2200; i++) {
      const x = r() * w, y = r() * h, l = 6 + r() * 40, a = r() * Math.PI
      g.strokeStyle = r() < 0.5 ? `rgba(120,78,20,${0.1 + 0.2 * r()})` : `rgba(255,228,150,${0.1 + 0.22 * r()})`
      g.lineWidth = 1 + r() * 3
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
    }
  }, true, [2, 2])
}
/** solar panel faces: MTM (all cells, dark blue strings), MPO/Mio (cells with OSR stripes: frac = cell share in 10 rows).
 *  One 1024 px tile = cols x rows cells over tileM metres (metres textures on uv1: 8 x 4 cm cells) */
function cellMaps(frac = 1, rows = 16, cols = 8, tileM = [0.64, 0.64]) {
  const draw = (metal) => (g, w, h) => {
    g.fillStyle = metal ? '#000' : '#20242b'; g.fillRect(0, 0, w, h)
    const rh = h / rows, cw = w / cols
    for (let i = 0; i < rows; i++) {
      const osr = frac < 1 && ((i % 10) / 10) >= frac
      for (let j = 0; j < cols; j++) {
        const x = j * cw + 3, y = i * rh + 3
        if (osr) { g.fillStyle = metal ? '#f2f2f2' : '#dfe5ec'; g.fillRect(x, y, cw - 6, rh - 6) }
        else {
          g.fillStyle = metal ? '#333' : '#17264a'; g.fillRect(x, y, cw - 6, rh - 6)
          if (!metal) {
            g.fillStyle = 'rgba(150,170,220,.16)'; g.fillRect(x, y + rh * 0.45, cw - 6, 2)
            g.fillStyle = 'rgba(170,175,185,.35)'; for (let k = 1; k < 6; k++) g.fillRect(x + (k * (cw - 6)) / 6, y, 1.5, rh - 6) // grid fingers
          }
        }
      }
    }
  }
  return { col: metresTex(canvasTex(1024, 1024, draw(false)), tileM), metal: metresTex(canvasTex(1024, 1024, draw(true), false), tileM) }
}
/** the back of the MTM panels: dark CFRP with the copper harness the selfies show (runs that wrap across the tile) */
function panelBackMap(seed = 9) {
  const r = rng(seed)
  return metresTex(canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#26282b'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '80,84,90'},${0.05 + 0.06 * r()})`; g.fillRect(r() * w, r() * h, 2 + r() * 20, 1 + r() * 2) }
    g.strokeStyle = 'rgba(205,130,50,.85)'; g.lineWidth = 5
    for (let k = 0; k < 8; k++) {
      const y0 = (k + 0.5) * (h / 8), A = 6 + r() * 14, ph = r() * 6.28, n = 1 + Math.floor(r() * 2)
      g.beginPath()
      for (let x = 0; x <= w; x += 8) { const y = y0 + A * Math.sin((x / w) * 6.2832 * n + ph); x ? g.lineTo(x, y) : g.moveTo(x, y) }
      g.stroke()
    }
  }, true), [1.2, 1.0])
}
/** the radiator fins: polished angled slats every 2.5 cm (bright, metallic); one tile = 0.5 m */
function finMap() {
  return metresTex(canvasTex(1024, 1024, (g, w, h) => {
    const n = 20, p = h / n
    for (let i = 0; i < n; i++) {
      const y = i * p
      const gr = g.createLinearGradient(0, y, 0, y + p)
      gr.addColorStop(0, '#f4f6f8'); gr.addColorStop(0.6, '#9aa3ac'); gr.addColorStop(1, '#4a5058')
      g.fillStyle = gr; g.fillRect(0, y, w, p)
    }
  }, true), 0.5)
}

export const BEPI_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const mtmCells = cellMaps(1, 16, 8, [0.64, 0.64])
  const mpoCells = cellMaps(0.7, 10, 8, [0.64, 0.4])
  const mioCells = cellMaps(0.7, 10, 8, [0.64, 0.4])
  const kind = (m, k) => { m.userData.kind = k; return m } // relief kind for finish() (cells: a faint orange-peel, not cloth)
  return {
    quilt: std('High-temperature MLI (ceramic cloth, quilted)', 0xffffff, 0.9, 0.0, { map: quiltMap(), side: T.DoubleSide }),
    quiltMosif: std('MOSIF MLI', 0xffffff, 0.88, 0.0, { map: quiltMap('#ecebe6', 7, 6), side: T.DoubleSide }),
    whiteMli: std('MLI (white, MTM)', 0xeef0f1, 0.7, 0.05, { side: T.DoubleSide }),
    kapton: std('MLI aluminised Kapton (gold)', 0xffffff, 0.5, 0.5, { map: kaptonMap(), side: T.DoubleSide }),
    cfrp: std('CFRP structure', 0x2b2e33, 0.55, 0.3, { side: T.DoubleSide }),
    panelMtm: kind(std('MTM array: cells', 0xffffff, 0.22, 0.6, { map: mtmCells.col, metalnessMap: mtmCells.metal }), 'paint'),
    panelMpo: kind(std('MPO array: 70 % cells, 30 % OSR', 0xffffff, 0.14, 1.0, { map: mpoCells.col, metalnessMap: mpoCells.metal, envMapIntensity: 1.1 }), 'paint'),
    panelMio: kind(std('Mio side: cells + OSR', 0xffffff, 0.16, 1.0, { map: mioCells.col, metalnessMap: mioCells.metal }), 'paint'),
    panelBack: std('Array back (CFRP + harness)', 0xffffff, 0.6, 0.3, { map: panelBackMap() }),
    osr: std('OSR mirrors', 0xe6ebf0, 0.06, 1.0),
    fins: std('Radiator fins (polished, angled)', 0xffffff, 0.12, 0.95, { map: finMap() }),
    radiator: std('Radiator panel', 0xdfe3e7, 0.35, 0.4),
    ti: std('Titanium', 0x9ea3a8, 0.38, 0.85),
    tank: std('Tank (titanium)', 0xb5b9bd, 0.28, 0.9),
    tankXe: std('Xenon tank (CFRP overwrap)', 0x3a3b38, 0.5, 0.25),
    alu: std('Aluminium', 0xc3c8cd, 0.32, 0.8),
    black: std('Black anodised', 0x15171a, 0.5, 0.4),
    grid: std('T6 grid (molybdenum)', 0x6f6a66, 0.38, 0.85),
    hga: std('HGA (white high-temperature coat)', 0xf2f2ef, 0.5, 0.05, { side: T.DoubleSide }),
    hgaMio: std('Mio flat HGA (white)', 0xf3f2ee, 0.55, 0.05),
    nozzle: std('Nozzle', 0x7a6f66, 0.42, 0.75, { side: T.DoubleSide }),
    wire: std('Wire antenna', 0xd9d2c0, 0.4, 0.7),
    lens: std('Optics', 0x0c1016, 0.08, 0.6),
    // propellant (the page levels it): xenon is a supercritical fluid at ~0.6 t/m3+, drawn pale blue
    xe: std('Xenon (supercritical)', 0x9fb8d8, 0.15, 0.0, { side: T.DoubleSide, transparent: true, opacity: 0.85 }),
    n2h4: std('Hydrazine', 0xd8e6ea, 0.12, 0.0, { side: T.DoubleSide, transparent: true, opacity: 0.85 }),
    mon: std('MON-3 (oxidizer)', 0xb8541f, 0.22, 0.0, { side: T.DoubleSide, emissive: new T.Color('#4a1404'), emissiveIntensity: 0.4 }),
  }
}

/**
 * returns {root, groups:{mtm, mpo, mosif, mio}, parts (sub-groups the page moves), anchors, tanks, mat,
 *          setMtmWings(deg), setMpoWing(deg), setT6([[ax, az] x4]), setMioDeploy(wires 0..1, masts 0..1), setHga(az, el)}
 */
export function buildBepi(opts = {}) {
  const M = opts.mat ?? BEPI_MAT()
  const root = new T.Group(); root.name = 'BepiColombo MCS'
  root.userData = { units: 'metres', origin: 'MTM/MPO interface', up: '+y = -Z_sc (up the stack)', sun: '+z (+Y_sc)', launchKg: BEPI.launchKg }
  const G = {}
  for (const k of ['mtm', 'mpo', 'mosif', 'mio']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 8) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const face = (g, name, w, h, pos, rot, mat) => { const m = add(g, name, new T.PlaneGeometry(w, h), mat, pos); m.rotation.set(...rot); return m }
  const boxSkin = (g, label, w, h, d, cy, mats) => {
    // six separate faces (double-sided) so the section can open the box
    const hx = w / 2, hz = d / 2
    face(g, `${label} +x`, d, h, [hx, cy, 0], [0, Math.PI / 2, 0], mats.side)
    face(g, `${label} -x`, d, h, [-hx, cy, 0], [0, -Math.PI / 2, 0], mats.side)
    face(g, `${label} +z`, w, h, [0, cy, hz], [0, 0, 0], mats.front ?? mats.side)
    face(g, `${label} -z`, w, h, [0, cy, -hz], [0, Math.PI, 0], mats.back ?? mats.side)
    face(g, `${label} top`, w, d, [0, cy + h / 2, 0], [-Math.PI / 2, 0, 0], mats.top ?? mats.side)
    face(g, `${label} bottom`, w, d, [0, cy - h / 2, 0], [Math.PI / 2, 0, 0], mats.bottom ?? mats.side)
  }
  const P = {} // movable sub-parts
  const tanks = {}
  const liquid = (name, mat, r, len, at, g) => {
    // a capsule of liquid clipped by the page to its level (userData.levelY range set here, in the tank's local y)
    const m = add(g, name, new T.CapsuleGeometry(r * 0.97, Math.max(0.001, len - 2 * r), 8, 24), mat, at)
    m.userData.span = [at[1] - len / 2, at[1] + len / 2]
    return m
  }

  // ============================================================ MTM
  {
    const g = G.mtm
    const { w, d, y0, y1, bay } = BEPI.mtm
    const h = y1 - y0
    boxSkin(g, 'MTM MLI', w, h, d, (y0 + y1) / 2, { side: M.whiteMli, front: M.kapton, back: M.whiteMli, top: M.cfrp, bottom: M.cfrp })
    // the lower bay: four skirt panels down to the thruster floor (gold on the sides the selfies show)
    const yb = y0 - bay
    face(g, 'MTM lower bay +z', w, bay, [0, y0 - bay / 2, d / 2], [0, 0, 0], M.kapton)
    face(g, 'MTM lower bay -z', w, bay, [0, y0 - bay / 2, -d / 2], [0, Math.PI, 0], M.whiteMli)
    face(g, 'MTM lower bay +x', d, bay, [w / 2, y0 - bay / 2, 0], [0, Math.PI / 2, 0], M.whiteMli)
    face(g, 'MTM lower bay -x', d, bay, [-w / 2, y0 - bay / 2, 0], [0, -Math.PI / 2, 0], M.whiteMli)
    face(g, 'MTM thruster floor (lower tanker floor)', w, d, [0, yb, 0], [Math.PI / 2, 0, 0], M.cfrp)
    // the CFRP cone, launch ring (1,666 mm interface) to the MPO cup-cone
    const [rb, rt] = BEPI.mtm.cone
    add(g, 'Central CFRP cone', new T.CylinderGeometry(rt, rb, yb - -0.02 < 0 ? -0.02 - yb : 1, 48, 1, true), M.cfrp, [0, (yb - 0.02) / 2, 0])
    add(g, 'Launch adapter ring (1,666 mm)', new T.TorusGeometry(rb, 0.025, 8, 64).rotateX(Math.PI / 2), M.alu, [0, yb - 0.03, 0])
    add(g, 'Cup-cone to the MPO', new T.TorusGeometry(rt, 0.03, 8, 64).rotateX(Math.PI / 2), M.alu, [0, -0.03, 0])
    anchor('mtmCone', g, 0, yb * 0.5, rb * 0.9)
    // radiator (~9 m2) on the -z face behind a white panel [E: position]
    face(g, 'MTM radiator', w * 0.8, h * 0.8, [0, (y0 + y1) / 2, -d / 2 - 0.006], [0, Math.PI, 0], M.radiator)
    // xenon tanks (ILLUSTRATION: count and layout not published) around the cone, two biprop tanks
    const xr = 0.32, xl = 1.25
    const xeAt = [[1.05, 0.95], [-1.05, 0.95], [0, -1.12]]
    tanks.xe = xeAt.map(([x, z], i) => {
      const tg = new T.Group(); tg.name = `Xenon tank ${i + 1} (illustration)`; tg.position.set(x, (y0 + yb) / 2 + 0.25, z); g.add(tg)
      markCutaway(tg) // inside the MTM: seen in a section only
      add(tg, 'Xenon tank shell', new T.CapsuleGeometry(xr, xl - 2 * xr, 8, 32), M.tankXe)
      const liq = liquid('Xenon', M.xe, xr, xl, [0, 0, 0], tg)
      return { g: tg, liq, r: xr, len: xl }
    })
    tanks.mtmProp = [[1.05, -0.95], [-1.05, -0.95]].map(([x, z], i) => {
      const tg = new T.Group(); tg.name = `MTM biprop tank ${i + 1} (illustration)`; tg.position.set(x, (y0 + yb) / 2 + 0.3, z); g.add(tg)
      add(tg, 'Tank shell', new T.SphereGeometry(0.3, 32, 16), M.tank)
      markCutaway(tg)
      return tg
    })
    anchor('xenon', g, 1.05, (y0 + yb) / 2 + 0.6, 0.95 + 0.32)
    // power processing units (2 x PPU for the SEP) and the power box, on the inner walls
    for (const sx of [1, -1]) markCutaway(add(g, 'Power processing unit', new T.BoxGeometry(0.3, 0.5, 0.7), M.black, [sx * (w / 2 - 0.16), y0 + 0.4, 0])) // bolted to the side walls
    anchor('ppu', g, 1.3, y0 + 0.65, 0.35)
    // four T6 gridded ion engines on gimbals at the corners of a square under the floor
    const { r: tr, len: tl, at } = BEPI.t6
    P.t6 = []
    for (const [ti, [sx, sz]] of [[1, 1], [-1, 1], [-1, -1], [1, -1]].entries()) {
      const base = new T.Group(); base.name = 'Thruster pointing mechanism'; base.position.set(sx * at, yb, sz * at); g.add(base)
      add(base, 'TPM bracket', new T.CylinderGeometry(0.2, 0.24, 0.08, 16), M.alu, [0, -0.04, 0])
      const gim = new T.Group(); gim.name = 'T6 gimbal'; gim.position.set(0, -0.1, 0); base.add(gim); markPivot(gim, `T6_gimbal_${ti + 1}`)
      add(gim, 'T6 body', new T.CylinderGeometry(tr, tr * 1.05, tl, 32), M.alu, [0, -tl / 2, 0])
      add(gim, 'T6 grids (22 cm beam)', new T.CircleGeometry(0.11, 32).rotateX(Math.PI / 2), M.grid, [0, -tl - 0.003, 0])
      add(gim, 'T6 neutraliser', new T.CylinderGeometry(0.018, 0.018, 0.12, 8), M.ti, [tr * 0.95, -tl - 0.02, 0]).rotation.z = 0.5
      add(gim, 'T6 MLI wrap', new T.CylinderGeometry(tr * 1.06, tr * 1.08, tl * 0.6, 32, 1, true), M.kapton, [0, -tl * 0.4, 0])
      const exit = new T.Object3D(); exit.position.set(0, -tl - 0.01, 0); gim.add(exit)
      P.t6.push({ base, gim, exit })
    }
    anchor('t6', g, at, yb - 0.4, at)
    // twelve 10 N bipropellant thrusters: clusters at the four lower corners [E: positions]
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]])
      for (let k = 0; k < 3; k++) {
        const n = add(g, 'RCS 10 N', new T.ConeGeometry(0.03, 0.07, 10, 1, true), M.nozzle, [sx * (w / 2 - 0.08), yb + 0.08 + k * 0.09, sz * (d / 2 + 0.03)])
        n.rotation.x = sz * Math.PI / 2
      }
    anchor('rcs', g, w / 2 - 0.08, yb + 0.15, d / 2 + 0.05)
    // the three M-CAMs on the lower tanker floor edge, looking up the stack [FK-MTM]
    for (const [x, z] of [[-1.45, 0.9], [-1.38, 0.75], [1.45, 0.82]]) {
      const c = add(g, 'M-CAM (1024 x 1024, b/w)', new T.BoxGeometry(0.08, 0.09, 0.08), M.black, [x, yb + 0.02, d / 2 + 0.06])
      add(c, 'M-CAM lens', new T.CylinderGeometry(0.02, 0.02, 0.02, 12), M.lens, [0, 0.05, 0])
      void z
    }
    anchor('mcam', g, -1.45, yb + 0.05, d / 2 + 0.08)
    // the two wings: yoke + 5 panels each, turning about x; cells face +z at zero
    const { wingLen, panels, panelH, yoke, wingY } = BEPI.mtm
    const pl = (wingLen - w / 2 - yoke) / panels
    P.mtmWings = [1, -1].map((s) => {
      const hinge = new T.Group(); hinge.name = `MTM wing ${s > 0 ? '+X' : '-X'}`; hinge.position.set(s * w / 2, wingY, 0); g.add(hinge)
      markPivot(hinge, `MTM_wing_${s > 0 ? '+X' : '-X'}`)
      add(hinge, 'Solar array drive', new T.CylinderGeometry(0.09, 0.09, 0.16, 16), M.alu, [s * 0.08, 0, 0]).rotation.z = Math.PI / 2
      // the yoke: two struts in a V
      for (const sy of [-1, 1]) tube(hinge, 'Yoke strut', [s * 0.12, 0, 0], [s * yoke, sy * panelH * 0.38, 0], 0.025, M.cfrp, 8)
      for (let i = 0; i < panels; i++) {
        const cx = s * (yoke + pl * (i + 0.5))
        add(hinge, 'MTM panel (cells)', new T.PlaneGeometry(pl - 0.05, panelH), M.panelMtm, [cx, 0, 0.012])
        add(hinge, 'MTM panel back', new T.PlaneGeometry(pl - 0.05, panelH).rotateY(Math.PI), M.panelBack, [cx, 0, -0.012])
        add(hinge, 'Panel edge', new T.BoxGeometry(pl - 0.05, panelH, 0.022), M.cfrp, [cx, 0, 0]).scale.set(1, 1, 1)
      }
      return hinge
    })
    anchor('mtmWing', P.mtmWings[0], wingLen * 0.55, panelH * 0.5, 0.02)
  }

  // ============================================================ MPO
  {
    const g = G.mpo
    const { w, d, y0, y1, radW } = BEPI.mpo
    const h = y1 - y0, cy = (y0 + y1) / 2
    boxSkin(g, 'MPO MLI', w, h, d, cy, { side: M.quilt, front: M.quilt, back: M.radiator, top: M.quilt, bottom: M.quilt })
    // the radiator: 3.7 m across the -z face, with the angled polished fins (against Mercury's infrared)
    const rad = add(g, 'Radiator fins (3.7 m)', new T.PlaneGeometry(radW, h * 0.94), M.fins, [0, cy, -d / 2 - 0.05])
    rad.rotation.y = Math.PI
    for (const sx of [-1, 1]) add(g, 'Radiator frame', new T.BoxGeometry(0.04, h * 0.96, 0.1), M.alu, [sx * radW / 2, cy, -d / 2 - 0.03])
    anchor('radiator', g, 0.6, cy + 0.3, -d / 2 - 0.08)
    // star trackers on the radiator panel
    for (const x of [-1.2, -0.95, 1.1]) add(g, 'Star tracker baffle', new T.CylinderGeometry(0.06, 0.08, 0.2, 16), M.black, [x, y1 - 0.12, -d / 2 - 0.12]).rotation.x = -1.2
    // the "double-H" structure inside, two central tanks (+2 small) [BEN]
    // inside the MPO (seen in a section only): the double-H walls, the tanks, the instruments' boxes
    markCutaway(add(g, 'Double-H structure (heat-pipe walls)', new T.BoxGeometry(0.03, h * 0.94, d * 0.9), M.alu, [0.55, cy, 0]))
    markCutaway(add(g, 'Double-H structure (heat-pipe walls)', new T.BoxGeometry(0.03, h * 0.94, d * 0.9), M.alu, [-0.55, cy, 0]))
    markCutaway(add(g, 'Double-H cross wall', new T.BoxGeometry(1.1, h * 0.94, 0.03), M.alu, [0, cy, 0]))
    tanks.mpo = [[0, 0.5, 'MON-3', M.mon], [0, -0.5, 'Hydrazine', M.n2h4]].map(([x, z, name, mat]) => {
      const tg = new T.Group(); tg.name = `MPO main tank (${name})`; tg.position.set(x, cy, z); g.add(tg)
      const r = 0.36, len = h * 0.86
      add(tg, 'Tank shell', new T.CapsuleGeometry(r, len - 2 * r, 8, 32), M.tank)
      const liq = liquid(name, mat, r, len, [0, 0, 0], tg)
      markCutaway(tg)
      return { g: tg, liq, r, len }
    })
    for (const x of [-1.05, 1.05]) markCutaway(add(g, 'Small tank', new T.SphereGeometry(0.2, 24, 12), M.tank, [x, cy - 0.3, 0.45]))
    anchor('mpoTanks', g, 0, cy + 0.55, 0.85)
    // instruments on the inner walls / nadir: boxes with apertures through the bottom (+Z_sc = -y)
    const inst = [
      ['BELA laser altimeter', [0.9, y0 + 0.25, 0.55], [0.32, 0.4, 0.32]],
      ['SIMBIO-SYS cameras', [-0.95, y0 + 0.25, 0.45], [0.36, 0.42, 0.3]],
      ['MIXS X-ray', [1.25, y0 + 0.22, -0.3], [0.26, 0.34, 0.26]],
      ['MGNS gamma/neutron', [-1.3, y0 + 0.3, -0.35], [0.3, 0.4, 0.3]],
      ['MERTIS thermal IR', [0.3, y0 + 0.2, -0.75], [0.3, 0.3, 0.28]],
      ['SERENA particle analysers', [-0.4, y0 + 0.2, -0.75], [0.28, 0.3, 0.26]],
    ]
    for (const [name, p, s] of inst) {
      // each box stands on the nadir panel; its aperture goes through the panel
      markCutaway(add(g, name, new T.BoxGeometry(...s), M.black, [p[0], y0 + s[1] / 2, p[2]]))
      add(g, `${name} aperture`, new T.CylinderGeometry(0.06, 0.07, 0.06, 16), M.lens, [p[0], y0 - 0.01, p[2]])
    }
    anchor('bela', g, 0.9, y0 - 0.02, 0.55)
    anchor('simbio', g, -0.95, y0 - 0.02, 0.45)
    // 4 x 22 N main thrusters on the nadir face (bottom), facing the MTM in cruise
    P.mpoThr = []
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const n = add(g, '22 N bipropellant thruster', new T.CylinderGeometry(0.035, 0.07, 0.16, 16, 1, true), M.nozzle, [sx * 1.4, y0 - 0.08, sz * 0.8])
      const e = new T.Object3D(); e.position.set(sx * 1.4, y0 - 0.17, sz * 0.8); g.add(e)
      P.mpoThr.push(e); void n
    }
    anchor('mpoThr', g, 1.4, y0 - 0.1, 0.8)
    // 5 N attitude thrusters on the radiator side
    for (const sx of [-1, 1]) for (const sy of [0.2, 1.6]) add(g, 'RCS 5 N', new T.ConeGeometry(0.02, 0.05, 8, 1, true), M.nozzle, [sx * 1.7, y0 + sy, -d / 2 - 0.02]).rotation.x = -Math.PI / 2
    // HGA: 1.1 m dish on the top panel at +x, two-axis pointing mechanism
    const hgaBase = new T.Group(); hgaBase.name = 'HGA pointing mechanism'; hgaBase.position.set(w / 2 - 0.45, y1 + 0.02, 0); g.add(hgaBase); markPivot(hgaBase, 'HGA_azimuth', null, [0, 1, 0])
    add(hgaBase, 'HGA mast', new T.CylinderGeometry(0.06, 0.08, 0.28, 12), M.alu, [0, 0.12, 0])
    const hgaEl = new T.Group(); hgaEl.name = 'HGA elevation'; hgaEl.position.set(0, 0.28, 0); hgaBase.add(hgaEl); markPivot(hgaEl, 'HGA_elevation', null, [0, 0, 1])
    const R = BEPI.mpo.hga / 2
    const dishPts = []; for (let i = 0; i <= 16; i++) { const r = (R * i) / 16; dishPts.push(new T.Vector2(r, (r * r) / (4 * 0.42))) }
    const dish = add(hgaEl, 'HGA 1.1 m (titanium, white coat)', new T.LatheGeometry(dishPts, 48), M.hga, [0, 0.05, 0])
    for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; tube(hgaEl, 'Sub-reflector strut', [R * 0.8 * Math.cos(a), 0.12, R * 0.8 * Math.sin(a)], [0, 0.42, 0], 0.008, M.ti, 6) }
    add(hgaEl, 'Sub-reflector', new T.CylinderGeometry(0.06, 0.06, 0.02, 16), M.hga, [0, 0.42, 0])
    void dish
    P.hga = { base: hgaBase, el: hgaEl }
    anchor('hga', hgaEl, 0, 0.3, R)
    // MGA horn on its 2 m boom, stowed against the +z face (corner +z/top/-x)
    const mga = new T.Group(); mga.name = 'MGA boom'; mga.position.set(-w / 2 + 0.1, y1 - 0.05, d / 2 + 0.08); g.add(mga); markPivot(mga, 'MGA_boom')
    tube(mga, 'MGA boom (2.0 m)', [0, 0, 0], [BEPI.mpo.mgaBoom, 0, 0], 0.03, M.cfrp, 8)
    // the hinge bracket that holds the boom to the +z panel, and the horn's mount at the boom's end
    add(mga, 'MGA boom hinge', new T.BoxGeometry(0.1, 0.1, 0.1), M.alu, [0, 0, -0.04])
    add(mga, 'MGA horn mount', new T.BoxGeometry(0.1, 0.08, 0.08), M.alu, [BEPI.mpo.mgaBoom, 0, 0.03])
    add(mga, 'MGA horn (X band)', new T.ConeGeometry(0.12, 0.25, 16, 1, true), M.alu, [BEPI.mpo.mgaBoom, 0, 0.18]).rotation.x = -Math.PI / 2
    P.mga = mga
    anchor('mga', mga, BEPI.mpo.mgaBoom, 0.05, 0.1)
    // MAG boom (3.2 m), stowed along the -x side
    const mag = new T.Group(); mag.name = 'MAG boom'; mag.position.set(-w / 2 - 0.05, y1 - 0.3, -0.6); g.add(mag); markPivot(mag, 'MAG_boom')
    tube(mag, 'MAG boom (3.2 m, stowed)', [0, 0, 0], [0, 0, 1.4], 0.02, M.cfrp, 6)
    add(mag, 'MAG sensor', new T.BoxGeometry(0.08, 0.08, 0.1), M.kapton, [0, 0, 1.45])
    // SIXS on the top panel looking at the Sun (+z)
    add(g, 'SIXS', new T.BoxGeometry(0.16, 0.12, 0.12), M.black, [-0.8, y1 + 0.06, d / 2 - 0.15])
    // the single wing: 3 panels, on the +z face, axis tilted 24 deg from +z toward -y (+Z_sc)
    const tilt = (BEPI.mpo.wingTilt * Math.PI) / 180
    const wingAxis = new T.Group(); wingAxis.name = 'MPO wing axis (24 deg)'; wingAxis.position.set(0.5, cy + 0.25, d / 2); wingAxis.rotation.x = tilt; g.add(wingAxis)
    add(wingAxis, 'MPO solar array drive', new T.CylinderGeometry(0.08, 0.08, 0.18, 16), M.alu, [0, 0, 0.09]).rotation.x = Math.PI / 2
    const wing = new T.Group(); wing.name = 'MPO wing'; wingAxis.add(wing); markPivot(wing, 'MPO_wing')
    const { panels, panelL, panelW } = BEPI.mpo
    const boom = 0.75
    tube(wing, 'MPO wing boom', [0, 0, 0.1], [0, 0, boom], 0.035, M.cfrp, 8)
    for (let i = 0; i < panels; i++) {
      const cz = boom + panelL * (i + 0.5)
      add(wing, 'MPO panel (70 % cells / 30 % OSR)', new T.PlaneGeometry(panelW, panelL - 0.04).rotateX(-Math.PI / 2), M.panelMpo, [0, 0.012, cz])
      add(wing, 'MPO panel back', new T.PlaneGeometry(panelW, panelL - 0.04).rotateX(Math.PI / 2), M.panelBack, [0, -0.012, cz])
      add(wing, 'Panel edge', new T.BoxGeometry(panelW, 0.02, panelL - 0.04), M.cfrp, [0, 0, cz])
    }
    P.mpoWing = wing
    anchor('mpoWing', wing, panelW * 0.3, 0.02, boom + panelL * 1.6)
    anchor('mpo', g, w / 2, cy + 0.4, d / 2)
  }

  // ============================================================ MOSIF
  {
    const g = G.mosif
    const { y0, y1, r0, r1 } = BEPI.mosif
    // an octagonal truss cone covered in MLI, open at the top
    const sh = add(g, 'MOSIF sunshield (MLI on a truss)', new T.CylinderGeometry(r1, r0, y1 - y0, 8, 1, true), M.quiltMosif, [0, (y0 + y1) / 2, 0])
    // the truss runs along the octagon's corners (the cylinder's vertices sit at k x 45 deg, as the struts do)
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4
      tube(g, 'MOSIF truss', [r0 * Math.cos(a), y0, r0 * Math.sin(a)], [r1 * Math.cos(a), y1, r1 * Math.sin(a)], 0.02, M.ti, 6)
    }
    add(g, 'MOSIF top ring', new T.TorusGeometry(r1, 0.025, 6, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 2), M.ti, [0, y1, 0])
    add(g, 'MOSIF base ring (Mio interface)', new T.TorusGeometry(0.62, 0.03, 8, 48).rotateX(Math.PI / 2), M.alu, [0, y0 + 0.05, 0])
    anchor('mosif', g, r1 * 0.85, y1 - 0.4, r1 * 0.4)
  }

  // ============================================================ Mio
  {
    const g = G.mio
    const { r, y0, h, hga, wire, mast } = BEPI.mio
    const body = new T.Group(); body.name = 'Mio (spins)'; body.position.set(0, y0 + h / 2, 0); g.add(body); markPivot(body, 'Mio_spin', null, [0, 1, 0])
    P.mioSpin = body
    // octagonal prism: upper band cells+OSR, lower band OSR, decks 40 cm apart inside
    const side = 2 * r * Math.sin(Math.PI / 8)
    const ap = r * Math.cos(Math.PI / 8)
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4
      const up = add(body, 'Mio side: cells (70 %) + OSR', new T.PlaneGeometry(side, h * 0.55), M.panelMio, [ap * Math.sin(a), h * 0.2, ap * Math.cos(a)])
      up.rotation.y = a
      const lo = add(body, 'Mio side: OSR', new T.PlaneGeometry(side, h * 0.4), M.osr, [ap * Math.sin(a), -h * 0.28, ap * Math.cos(a)])
      lo.rotation.y = a
    }
    const oct = (y, name, mat) => add(body, name, new T.CylinderGeometry(r, r, 0.02, 8), mat, [0, y, 0]).rotation.set(0, Math.PI / 8, 0)
    oct(h / 2, 'Mio upper deck', M.kapton)
    oct(-h / 2, 'Mio lower deck', M.kapton)
    markCutaway(add(body, 'Mio thrust tube', new T.CylinderGeometry(0.3, 0.3, h * 0.95, 32, 1, true), M.cfrp, [0, 0, 0]))
    // inside Mio (section only): the inner decks, bulkheads, the N2 tank
    markCutaway(add(body, 'Mio inner deck', new T.CylinderGeometry(BEPI.mio.r, BEPI.mio.r, 0.02, 8), M.cfrp, [0, 0.2, 0])).rotation.set(0, Math.PI / 8, 0)
    markCutaway(add(body, 'Mio inner deck', new T.CylinderGeometry(BEPI.mio.r, BEPI.mio.r, 0.02, 8), M.cfrp, [0, -0.2, 0])).rotation.set(0, Math.PI / 8, 0)
    for (let k = 0; k < 4; k++) markCutaway(add(body, 'Mio bulkhead', new T.BoxGeometry(0.02, h * 0.9, r * 0.75), M.alu, [Math.sin((k * Math.PI) / 2 + 0.4) * 0.6, 0, Math.cos((k * Math.PI) / 2 + 0.4) * 0.6])).rotation.y = (k * Math.PI) / 2 + 0.4
    markCutaway(add(body, 'N2 tank (14.9 L)', new T.SphereGeometry(0.15, 20, 12), M.tank, [0, 0, 0]))
    markCutaway(add(body, 'N2 tank mounting post', new T.CylinderGeometry(0.025, 0.025, 0.4, 12), M.alu, [0, 0, 0]))
    anchor('mioIn', body, 0, 0, 0.3)
    // the despun flat HGA on a short mast
    const hgaMast = add(body, 'HGA despin mechanism', new T.CylinderGeometry(0.07, 0.09, 0.3, 16), M.alu, [0, h / 2 + 0.15, 0])
    void hgaMast
    const hg = new T.Group(); hg.name = 'Mio HGA (despun)'; hg.position.set(0, h / 2 + 0.33, 0); body.add(hg); markPivot(hg, 'Mio_HGA_despin', null, [0, 1, 0])
    add(hg, 'Mio HGA 0.8 m flat helical array', new T.CylinderGeometry(hga / 2, hga / 2, 0.05, 40), M.hgaMio, [0, 0, 0]).rotation.x = Math.PI / 2
    P.mioHga = hg
    anchor('mioHga', hg, 0, hga / 2, 0.05)
    // MGA-TX horn on the upper deck
    add(body, 'MGA-TX horn', new T.ConeGeometry(0.08, 0.18, 12, 1, true), M.alu, [0.55, h / 2 + 0.09, 0.2])
    // the 4 wires (2 pairs: WPT along x, MEFISTO along z) and 2 masts, stowed; setMioDeploy extends them
    P.wires = []
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2
      const wg = new T.Group(); wg.name = k % 2 ? 'MEFISTO wire (15 m)' : 'WPT wire (15 m)'; wg.position.set(ap * Math.sin(a), -0.05, ap * Math.cos(a)); wg.rotation.y = a; body.add(wg); markPivot(wg, `${k % 2 ? 'MEFISTO' : 'WPT'}_wire_${k + 1}`)
      add(wg, 'Wire spool', new T.CylinderGeometry(0.05, 0.05, 0.08, 12), M.alu, [0, 0, 0.02]).rotation.x = Math.PI / 2
      const wm = add(wg, 'Wire', new T.CylinderGeometry(0.004, 0.004, 1, 4), M.wire, [0, 0, 0.5])
      wm.rotation.x = Math.PI / 2
      add(wg, 'Wire tip probe', new T.SphereGeometry(0.03, 10, 6), M.wire, [0, 0, 1])
      P.wires.push({ g: wg, wire: wm, tip: wg.children[2], len: wire })
    }
    P.masts = []
    for (let k = 0; k < 2; k++) {
      const a = Math.PI / 4 + k * Math.PI
      const mg = new T.Group(); mg.name = k ? 'MAST (PWI search coil, 5 m)' : 'MAST (MGF magnetometer, 5 m)'; mg.position.set(ap * Math.sin(a), 0.25, ap * Math.cos(a)); mg.rotation.y = a; body.add(mg); markPivot(mg, k ? 'MAST_PWI' : 'MAST_MGF')
      const mm = add(mg, 'Mast', new T.CylinderGeometry(0.012, 0.012, 1, 6), M.ti, [0, 0, 0.5]); mm.rotation.x = Math.PI / 2
      add(mg, 'Mast sensor', new T.BoxGeometry(0.07, 0.07, 0.09), M.kapton, [0, 0, 1])
      P.masts.push({ g: mg, mast: mm, tip: mg.children[1], len: mast })
    }
    anchor('mio', body, ap, 0.25, 0.2)
    anchor('wires', body, 0, -0.05, ap + 0.1)
  }

  // ------------------------------------------------------------ controls
  const setMtmWings = (deg) => { for (const w of P.mtmWings) w.rotation.x = (-deg * Math.PI) / 180 }
  const setMpoWing = (deg) => { P.mpoWing.rotation.z = (deg * Math.PI) / 180 }
  const setT6 = (angles) => P.t6.forEach((t, i) => { const [ax, az] = angles?.[i] ?? [0, 0]; t.gim.rotation.set((ax * Math.PI) / 180, 0, (az * Math.PI) / 180) })
  const setMioDeploy = (wk = 0, mk = 0) => {
    for (const w of P.wires) {
      const L = Math.max(0.05, w.len * wk)
      w.wire.scale.set(1, L, 1); w.wire.position.z = L / 2; w.tip.position.z = L
      w.wire.visible = wk > 0.001
    }
    for (const m of P.masts) {
      const L = Math.max(0.05, m.len * mk)
      m.mast.scale.set(1, L, 1); m.mast.position.z = L / 2; m.tip.position.z = L
      m.mast.visible = mk > 0.001
    }
  }
  const setHga = (az = 0, el = 0) => { P.hga.base.rotation.y = (az * Math.PI) / 180; P.hga.el.rotation.z = (el * Math.PI) / 180 }
  // module separations: MPO off the MTM at the interface (origin), MOSIF off the MPO top, Mio off the MOSIF base ring
  markPivot(G.mtm, 'MTM_separation', [0, 0, 0], [0, -1, 0])
  markPivot(G.mpo, 'MPO_separation', [0, 0, 0], [0, 1, 0])
  markPivot(G.mosif, 'MOSIF_separation', [0, BEPI.mosif.y0, 0], [0, 1, 0])
  markPivot(G.mio, 'Mio_separation', [0, BEPI.mio.y0, 0], [0, 1, 0])
  setMioDeploy(0, 0)
  finish(root, opts.finish)
  return { root, groups: G, parts: P, anchors, tanks, mat: M, setMtmWings, setMpoWing, setT6, setMioDeploy, setHga }
}
