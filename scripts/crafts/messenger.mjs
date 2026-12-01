// MESSENGER (APL, 2004-2015), outside and in, shared by Antrosphere and the teardown page (browser-safe: three.js only).
// Numbers: teardown/messenger-shared/FACTS.md. Metres. Model frame from the G&C body frame (FACTS 0):
//   +y = -Z_sc (the top deck with the LVA; the launch adapter ring is at -y, the instrument deck around it),
//   +z = -Y_sc (toward the Sun: the sunshade's front), +x = X_sc (the solar-panel axis). Origin: the bus centre.
// Bus 1.42 (x) x 1.85 (y) x 1.27 (z) [axis assignment E, FACTS 1a]; sunshade 2.5 tall x 2.0 wide, a titanium frame
// with Nextel cloth, the centre bulging ~0.40 m sunward of the edges [E from the NASA model]; two single-sided panels
// 1.65 (radial) x 1.5 on 0.71 m booms (span 6.14 m), 2 rows of OSR mirrors per row of cells, turning about x; three
// identical titanium tanks 0.559 x 1.041 m (hemispherical ends), oxidizer in the centre on the body axis, the two fuel
// tanks beside it on the bus diagonal [E: the layout is not published], the small AUX tank and the helium tank under the
// top deck; the LEROS-1b on the top deck, four thruster modules at its corners (C 22 N + A/B 4.4 N), S1-S2 on the back
// face, P1-P2 through the shade; MDIS on its pivot, MLA, MASCS, XRS, GRS, NS on the instrument deck; the 3.6 m MAG boom
// out of the back; the front and back phased-array + fanbeam assemblies. Positions marked [E] are drawn from photos.
import * as T from 'three'
import { finish, markPivot } from './finish.mjs'

export const MSGR = {
  bus: [1.42, 1.85, 1.27],
  shade: { h: 2.5, w: 2.0, sag: 0.40, gap: 0.16 }, // gap: shade edge to the bus front face [E]
  panel: { radial: 1.65, h: 1.5, boom: 0.71 },
  tank: { d: 0.559, l: 1.041 },
  magBoom: 3.6,
  lva: { len: 0.52, exit: 0.22 }, // LEROS-1b envelope [E]
  launchKg: 1107.9,
  dryKg: 507.6,
}

const D2R = Math.PI / 180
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

/** crinkled aluminised Kapton: mottled amber with darker creases (colour + roughness, no normal map: see README LM note) */
function kaptonMaps(seed = 5) {
  const r = rng(seed)
  const col = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c89a3c'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 2600; i++) {
      const x = r() * w, y = r() * h, l = 6 + r() * 40, a = r() * Math.PI
      const v = r()
      g.strokeStyle = v < 0.5 ? `rgba(120,78,20,${0.10 + 0.2 * r()})` : `rgba(255,228,150,${0.10 + 0.22 * r()})`
      g.lineWidth = 1 + r() * 3
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * w, y = r() * h, rr = 20 + r() * 80
      const gr = g.createRadialGradient(x, y, 0, x, y, rr)
      gr.addColorStop(0, `rgba(255,236,170,${0.12 + 0.1 * r()})`); gr.addColorStop(1, 'rgba(255,236,170,0)')
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr)
    }
  }, true, [2, 2])
  const rough = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 1400; i++) {
      const v = 60 + r() * 120
      g.fillStyle = `rgb(${v},${v},${v})`
      g.fillRect(r() * w, r() * h, 2 + r() * 10, 1 + r() * 4)
    }
  }, false, [3, 3])
  return { col, rough }
}

/** Nextel cloth: off-white weave with panel seams */
function clothMaps() {
  const r = rng(11)
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e9e5da'; g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 4) { g.fillStyle = `rgba(150,140,120,${0.05 + 0.04 * r()})`; g.fillRect(0, y, w, 1.5) }
    for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(150,140,120,${0.04 + 0.04 * r()})`; g.fillRect(x, 0, 1.5, h) }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(110,100,80,${0.03 + 0.05 * r()})`; g.fillRect(r() * w, r() * h, 2 + r() * 30, 2 + r() * 6) }
    g.fillStyle = 'rgba(120,110,90,.35)'
    for (const y of [128, 256, 384]) g.fillRect(0, y - 1, w, 2) // stitched seams across the panel
  }, true, [1, 1])
}

/** the solar panel face: rows of OSR mirrors (two) and triple-junction cells (one), with thin gaps */
function panelMaps(rows = 30) {
  const draw = (metal) => (g, w, h) => {
    g.fillStyle = metal ? '#000' : '#30353c'; g.fillRect(0, 0, w, h)
    const rh = h / rows
    for (let i = 0; i < rows; i++) {
      const cell = i % 3 === 2
      const y = i * rh
      if (cell) {
        g.fillStyle = metal ? '#3a3a3a' : '#1a2440'
        g.fillRect(0, y + 1, w, rh - 2)
        if (!metal) for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(140,160,200,.18)'; g.fillRect(x, y + 1, 1, rh - 2) }
      } else {
        g.fillStyle = metal ? '#f0f0f0' : '#dfe4ea'
        g.fillRect(0, y + 1, w, rh - 2)
        if (!metal) for (let x = 0; x < w; x += 20) { g.fillStyle = 'rgba(60,70,80,.25)'; g.fillRect(x, y + 1, 1, rh - 2) }
      }
    }
  }
  return { col: canvasTex(256, 512, draw(false)), metal: canvasTex(256, 512, draw(true), false) }
}

export const MESSENGER_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const k = kaptonMaps()
  const p = panelMaps()
  return {
    kapton: std('MLI aluminised Kapton (gold)', 0xffffff, 0.55, 0.45, { map: k.col, roughnessMap: k.rough, side: T.DoubleSide }),
    kaptonDark: std('MLI black Kapton', 0x1d1c1a, 0.7, 0.2, { side: T.DoubleSide }),
    cloth: std('Sunshade Nextel cloth', 0xffffff, 0.92, 0.0, { map: clothMaps(), side: T.DoubleSide }),
    clothBack: std('Sunshade back (Kapton layers)', 0xd7c08a, 0.6, 0.35, { side: T.DoubleSide }),
    ti: std('Titanium frame', 0x9ea3a8, 0.38, 0.85),
    tank: std('Titanium tank', 0xb5b9bd, 0.28, 0.9, { side: T.FrontSide }),
    tankIn: std('Titanium tank (inside)', 0x4a4e52, 0.6, 0.6, { side: T.BackSide }),
    deck: std('Graphite composite deck', 0x2e3135, 0.62, 0.25, { side: T.DoubleSide }),
    deckLight: std('Composite panel (grey)', 0x5b6066, 0.55, 0.3, { side: T.DoubleSide }),
    panel: std('Solar panel: OSR mirrors + GaAs cells', 0xffffff, 0.16, 1.0, { map: p.col, metalnessMap: p.metal, envMapIntensity: 1.1 }),
    panelBack: std('Solar panel back (composite)', 0x3b3f44, 0.7, 0.2),
    boom: std('Boom (composite)', 0x2b2d30, 0.5, 0.3),
    white: std('White paint / radiator', 0xeceeef, 0.45, 0.05),
    silverTape: std('Silver Teflon tape', 0xdfe2e6, 0.22, 0.85),
    nozzle: std('LEROS-1b niobium nozzle', 0x6c625a, 0.42, 0.75, { side: T.DoubleSide }),
    nozzleIn: std('Nozzle throat', 0x2a2624, 0.5, 0.6, { side: T.DoubleSide }),
    thr: std('Thruster valve / nozzle', 0x8e9399, 0.35, 0.85),
    lens: std('Optics', 0x0c1016, 0.08, 0.6),
    paa: std('Phased array: slotted waveguides', 0xc9cdd1, 0.32, 0.8),
    paaSlot: std('Waveguide slots', 0x2c2f33, 0.5, 0.4),
    gold: std('Gold Kapton (MAG shield)', 0xd6a43d, 0.4, 0.8),
    black: std('Black anodised', 0x15171a, 0.5, 0.4),
    // propellants (the page levels them)
    n2h4: std('Hydrazine (clear)', 0xd8e6ea, 0.12, 0.0, { side: T.DoubleSide, transparent: true, opacity: 0.85 }),
    nto: std('N2O4 (red-brown)', 0xb8541f, 0.22, 0.0, { side: T.DoubleSide, emissive: new T.Color('#4a1404'), emissiveIntensity: 0.45 }),
    he: std('Helium bottle (composite overwrap)', 0x3b3a36, 0.55, 0.2, { side: T.DoubleSide }),
  }
}

/**
 * returns {root, groups:{shade, bus, power, prop, sci, mag, comm}, tanks:{ft1, ft2, ot, aux, he}, wings:[l, r],
 *          mdis, lvaExit (local pos of the LVA exit), anchors, setPanelAngle(deg), setMdis(deg)}
 * panel angle: the drive angle of FACTS 3 (90 = cells facing the Sun, +z); MDIS: 0 = nadir (-y), + toward the back (-z)
 */
export function buildMessenger(opts = {}) {
  const M = opts.mat ?? MESSENGER_MAT()
  const root = new T.Group(); root.name = 'MESSENGER'
  root.userData = { units: 'metres', origin: 'bus centre', up: '+y = top deck (LVA)', sun: '+z', launchKg: MSGR.launchKg }
  const G = {}
  for (const k of ['shade', 'bus', 'power', 'prop', 'sci', 'mag', 'comm']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 8) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const [BX, BY, BZ] = MSGR.bus
  const hx = BX / 2, hy = BY / 2, hz = BZ / 2

  // ============================================================ bus: composite box, decks, MLI
  {
    const g = G.bus
    // the MLI skin as six separate panels so a section can open one face (double-sided)
    const face = (name, w, h, pos, rot, mat = M.kapton) => {
      const m = add(g, name, new T.PlaneGeometry(w, h, 1, 1), mat, pos)
      m.rotation.set(...rot)
      return m
    }
    face('MLI back (+Y_sc)', BX, BY, [0, 0, -hz], [0, Math.PI, 0])
    face('MLI front (-Y_sc, in the shade)', BX, BY, [0, 0, hz], [0, 0, 0])
    face('MLI side +X', BZ, BY, [hx, 0, 0], [0, Math.PI / 2, 0])
    face('MLI side -X', BZ, BY, [-hx, 0, 0], [0, -Math.PI / 2, 0])
    // the top deck (composite, mostly bare around the engine) and the instrument deck below
    const top = add(g, 'Top deck (composite)', new T.BoxGeometry(BX + 0.02, 0.03, BZ + 0.02), M.deck, [0, hy, 0])
    void top
    add(g, 'Instrument deck (composite)', new T.BoxGeometry(BX + 0.02, 0.03, BZ + 0.02), M.deck, [0, -hy, 0])
    // corner longerons and mid frames
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(g, 'Longeron', [sx * hx, -hy, sz * hz], [sx * hx, hy, sz * hz], 0.018, M.deckLight, 6)
    // MLI seams, taped
    for (const y of [-0.3, 0.3]) {
      add(g, 'MLI tape seam', new T.BoxGeometry(BX + 0.006, 0.02, 0.004), M.kaptonDark, [0, y, -hz - 0.002])
      add(g, 'MLI tape seam', new T.BoxGeometry(0.004, 0.02, BZ + 0.006), M.kaptonDark, [hx + 0.002, y, 0])
      add(g, 'MLI tape seam', new T.BoxGeometry(0.004, 0.02, BZ + 0.006), M.kaptonDark, [-hx - 0.002, y, 0])
    }
    // radiators on the faces perpendicular to the Sun line (+x/-x), white [faces E, FACTS 1b]
    for (const sx of [-1, 1]) add(g, 'Radiator (diode heat pipes behind)', new T.PlaneGeometry(0.62, 0.9), M.white, [sx * (hx + 0.004), -0.25, -0.18]).rotation.y = sx * Math.PI / 2
    // the launch-vehicle adapter ring under the instrument deck [diameter E]
    add(g, 'Launch adapter ring', new T.CylinderGeometry(0.47, 0.47, 0.1, 64, 1, true), M.ti, [0, -hy - 0.07, 0])
    add(g, 'Adapter ring flange', new T.TorusGeometry(0.47, 0.012, 6, 64).rotateX(Math.PI / 2), M.ti, [0, -hy - 0.12, 0])
    // the battery (24.5 kg NiH2, 11 vessels) and the electronics, inside: visible in section
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2
      add(g, 'NiH2 battery vessel', new T.CapsuleGeometry(0.045, 0.16, 4, 12), M.thr, [0.42 + 0.11 * Math.cos(a), -0.55, -0.32 + 0.11 * Math.sin(a)])
    }
    add(g, 'Integrated electronics module', new T.BoxGeometry(0.34, 0.22, 0.26), M.black, [-0.44, -0.55, -0.34])
    add(g, 'Power distribution unit', new T.BoxGeometry(0.3, 0.16, 0.22), M.black, [-0.44, 0.62, -0.36])
    anchor('bus', g, hx, 0.2, -hz)
    anchor('battery', g, 0.42, -0.55, -0.32)
  }

  // ============================================================ sunshade: titanium frame + Nextel cloth, curved about y
  {
    const g = G.shade
    const { h: SH, w: SW, sag, gap } = MSGR.shade
    const R = ((SW / 2) ** 2 + sag * sag) / (2 * sag) // the curve through the edges and the centre
    const zEdge = hz + gap
    const zC = zEdge + sag
    const cz = zC - R // the curve's axis
    const half = Math.asin(SW / 2 / R)
    const N = 40
    const shapeGeo = (offset) => {
      // three.js cylinders put theta 0 on +z (x = r sin, z = r cos): the arc [-half, half] faces the Sun
      return new T.CylinderGeometry(R + offset, R + offset, SH, N, 6, true, -half, 2 * half)
    }
    add(g, 'Sunshade front: Nextel ceramic cloth', shapeGeo(0), M.cloth, [0, 0, cz])
    add(g, 'Sunshade back: Kapton layers', shapeGeo(-0.03), M.clothBack, [0, 0, cz])
    // the titanium frame: top and bottom bows, side posts, ribs, struts back to the bus
    const bow = (y) => {
      const pts = []
      for (let i = 0; i <= 32; i++) { const a = -half + (2 * half * i) / 32; pts.push(new T.Vector3(Math.sin(a) * R, y, cz + Math.cos(a) * R)) }
      const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.014, 6, false), M.ti)
      m.name = 'Sunshade frame bow'; g.add(m)
    }
    bow(SH / 2); bow(-SH / 2)
    for (const a of [-half, -half / 2, 0, half / 2, half]) {
      const x = Math.sin(a) * R, z = cz + Math.cos(a) * R
      tube(g, a === 0 || Math.abs(a) === half ? 'Sunshade frame post' : 'Sunshade rib', [x, -SH / 2, z - 0.015], [x, SH / 2, z - 0.015], Math.abs(a) === half ? 0.016 : 0.01, M.ti, 6)
    }
    // struts from the frame back to the bus front corners and the decks [E]
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) {
      const a = sx * half
      tube(g, 'Sunshade strut', [Math.sin(a) * R * 0.98, sy * SH * 0.46, cz + Math.cos(a) * R - 0.03], [sx * hx * 0.9, sy * hy * 0.92, hz], 0.012, M.ti, 6)
      tube(g, 'Sunshade strut', [Math.sin(a / 2) * R, sy * SH * 0.49, cz + Math.cos(a / 2) * R - 0.03], [sx * hx * 0.4, sy * hy, hz * 0.7], 0.01, M.ti, 6)
    }
    // the XRS solar monitor (SAX) behind the shade on its centre axis, silver Teflon tape; the digital Sun sensors
    add(g, 'XRS solar monitor (SAX)', new T.BoxGeometry(0.09, 0.07, 0.09), M.silverTape, [0, SH / 2 - 0.02, zC - 0.08])
    for (const sx of [-1, 1]) add(g, 'Digital Sun sensor', new T.BoxGeometry(0.06, 0.04, 0.05), M.black, [sx * (SW / 2 - 0.05), SH / 2 + 0.03, zEdge + 0.02])
    // P1/P2 thrusters fire through the shade: their ports on the cloth
    for (const sx of [-1, 1]) add(g, 'P thruster port (fires through the shade)', new T.CylinderGeometry(0.03, 0.03, 0.03, 16).rotateX(Math.PI / 2), M.thr, [sx * 0.3, -0.35, zC - 0.03 - (0.3 * 0.3) / (2 * R)])
    anchor('shade', g, -0.55, 0.85, zC - 0.06)
    anchor('shadeEdge', g, SW / 2, -0.9, zEdge)
    g.userData.R = R
    g.userData.cz = cz
    g.userData.zC = zC
  }

  // ============================================================ solar wings: boom + drive + panel, turning about x
  const wings = []
  {
    const g = G.power
    const { radial, h, boom } = MSGR.panel
    for (const sx of [-1, 1]) {
      const w = new T.Group(); w.name = sx > 0 ? 'Solar wing +X' : 'Solar wing -X'
      w.position.set(sx * hx, 0.05, 0)
      g.add(w)
      // the drive on the bus side
      add(w, 'Solar array drive', new T.CylinderGeometry(0.07, 0.07, 0.1, 20).rotateZ(Math.PI / 2), M.thr, [sx * 0.05, 0, 0])
      const turn = new T.Group(); turn.name = 'panel rotation'
      w.add(turn)
      tube(turn, 'Solar array boom', [sx * 0.08, 0, 0], [sx * (boom + 0.02), 0, 0], 0.025, M.boom, 10)
      tube(turn, 'Boom yoke', [sx * boom, -0.25, 0], [sx * boom, 0.25, 0], 0.016, M.boom, 8)
      // the panel: front face toward +z at the 90 deg drive angle
      const pz = 0.0
      const face = add(turn, 'Solar panel (OSR + cells)', new T.PlaneGeometry(radial, h), M.panel, [sx * (boom + radial / 2), 0, pz + 0.012])
      void face
      const backP = add(turn, 'Solar panel back', new T.PlaneGeometry(radial, h), M.panelBack, [sx * (boom + radial / 2), 0, pz - 0.012])
      backP.rotation.y = Math.PI
      add(turn, 'Panel substrate edge', new T.BoxGeometry(radial, h, 0.022), M.deckLight, [sx * (boom + radial / 2), 0, pz]).scale.set(1, 1, 1)
      // the edge frame
      for (const y of [-h / 2, h / 2]) add(turn, 'Panel frame', new T.BoxGeometry(radial, 0.02, 0.03), M.ti, [sx * (boom + radial / 2), y, pz])
      markPivot(w, `solar_wing_${sx > 0 ? '+X' : '-X'}`)
      wings.push({ w, turn, sx })
    }
    anchor('panel', wings[1].turn, MSGR.panel.boom + 1.2, 0.5, 0.03)
    anchor('panelL', wings[0].turn, -(MSGR.panel.boom + 1.2), -0.5, 0.03)
  }
  const setPanelAngle = (deg) => {
    // drive angle 90 = cells to the Sun (+z). Turning about x: the cell normal sweeps in the y-z plane
    for (const { turn } of wings) turn.rotation.x = -(deg - 90) * D2R
  }
  setPanelAngle(90)

  // ============================================================ propulsion: 3 main tanks, AUX, He, LVA, thrusters
  const tanks = {}
  {
    const g = G.prop
    const { d, l } = MSGR.tank
    const r = d / 2
    const mk = (name, x, z) => {
      const t = new T.Group(); t.name = name; t.position.set(x, -0.03, z); g.add(t)
      add(t, `${name} shell`, new T.CapsuleGeometry(r, l - d, 12, 40), M.tank)
      add(t, `${name} inside`, new T.CapsuleGeometry(r - 0.004, l - d, 12, 40), M.tankIn)
      // girth weld and mounting tabs
      add(t, 'Girth weld', new T.TorusGeometry(r + 0.003, 0.005, 6, 48).rotateX(Math.PI / 2), M.thr)
      for (const a of [0, Math.PI / 2, Math.PI, 1.5 * Math.PI]) add(t, 'Mounting tab', new T.BoxGeometry(0.05, 0.08, 0.02), M.deckLight, [Math.cos(a) * (r + 0.01), 0, Math.sin(a) * (r + 0.01)]).rotation.y = -a
      // outlet and line toward the top deck
      tube(t, 'Propellant line', [0, l / 2 - 0.02, 0], [0, l / 2 + 0.25, 0], 0.008, M.thr, 6)
      return t
    }
    // the bus diagonal: oxidizer on the axis, the fuel tanks either side [layout E]
    const dx = 0.44, dz = 0.36
    tanks.ot = mk('Oxidizer tank (N2O4)', 0, 0)
    tanks.ft1 = mk('Fuel tank 1 (N2H4)', dx, dz)
    tanks.ft2 = mk('Fuel tank 2 (N2H4)', -dx, -dz)
    tanks.aux = new T.Group(); tanks.aux.name = 'Auxiliary fuel tank (refillable)'; tanks.aux.position.set(-0.46, 0.66, 0.3); g.add(tanks.aux)
    add(tanks.aux, 'Auxiliary fuel tank shell', new T.SphereGeometry(0.15, 32, 16), M.tank)
    for (const dy of [-0.06, 0.06]) tube(g, 'Auxiliary tank mounting strut', [-0.46 - 0.13, 0.66 + dy, 0.3], [-hx + 0.004, 0.66 + dy, 0.3], 0.016, M.thr, 8)
    tanks.he = new T.Group(); tanks.he.name = 'Helium pressurant tank'; tanks.he.position.set(0.44, 0.68, -0.34); g.add(tanks.he)
    add(tanks.he, 'Helium tank shell', new T.SphereGeometry(0.2, 32, 16), M.he)
    // plumbing between the tanks (a few visible lines under the top deck)
    tube(g, 'Feed manifold', [-0.44, 0.75, -0.36], [0.44, 0.75, 0.36], 0.008, M.thr, 6)
    tube(g, 'Feed manifold', [0, 0.75, 0], [0, hy - 0.02, 0], 0.01, M.thr, 6)
    tube(g, 'Pressurant line', [0.44, 0.68, -0.34], [0, 0.78, 0], 0.006, M.thr, 6)

    // the LEROS-1b on the top deck, exhaust toward +y
    const L = MSGR.lva
    const lva = new T.Group(); lva.name = 'LEROS-1b (LVA, 672 N)'; lva.position.set(0, hy + 0.015, 0); g.add(lva)
    add(lva, 'LVA valve body', new T.CylinderGeometry(0.06, 0.07, 0.1, 24), M.thr, [0, 0.05, 0])
    add(lva, 'LVA combustion chamber', new T.CylinderGeometry(0.045, 0.05, 0.12, 24), M.nozzle, [0, 0.16, 0])
    const prof = []
    for (let i = 0; i <= 16; i++) { const u = i / 16; prof.push(new T.Vector2(0.03 + (L.exit / 2 - 0.03) * Math.pow(u, 0.72), 0.22 + u * (L.len - 0.22))) }
    add(lva, 'LVA nozzle (bell)', new T.LatheGeometry(prof, 48), M.nozzle)
    add(lva, 'LVA heat shield ring', new T.CylinderGeometry(0.16, 0.16, 0.012, 32), M.silverTape, [0, 0.1, 0])
    tanks.lvaExit = new T.Vector3(0, hy + 0.015 + L.len, 0)
    // four thruster modules at the top-deck corners: a C (22 N, firing +y like the LVA) and A/B (4.4 N, canted)
    const thrusters = []
    const thr = (g2, name, at, dir, size) => {
      const n = add(g2, name, new T.CylinderGeometry(size * 0.35, size, size * 2.4, 12), M.thr, at)
      n.quaternion.setFromUnitVectors(Y, new T.Vector3(...dir).normalize())
      thrusters.push({ n, at: new T.Vector3(...at), dir: new T.Vector3(...dir).normalize(), size })
      return n
    }
    for (const [sx, sz, nm] of [[1, 1, 'CA1'], [-1, 1, 'CA2'], [-1, -1, 'CB3'], [1, -1, 'CB4']]) {
      const x = sx * (hx - 0.12), z = sz * (hz - 0.12)
      add(g, `Thruster module ${nm}`, new T.BoxGeometry(0.14, 0.08, 0.14), M.black, [x, hy + 0.055, z])
      thr(g, `C thruster (22 N) ${nm}`, [x, hy + 0.13, z], [0, 1, 0], 0.025)
      thr(g, `A/B thruster (4.4 N) ${nm}`, [x + sx * 0.08, hy + 0.06, z], [sx, 0.35, 0.3 * sz], 0.012)
      thr(g, `A/B thruster (4.4 N) ${nm}`, [x, hy + 0.06, z + sz * 0.08], [0.3 * sx, 0.35, sz], 0.012)
    }
    // S1, S2 on the back face (exhaust -z: delta-v toward the Sun)
    for (const sx of [-1, 1]) thr(g, `S thruster (4.4 N) ${sx > 0 ? 'S1' : 'S2'}`, [sx * 0.35, 0.2, -hz - 0.03], [0, 0, -1], 0.012)
    for (const sx of [-1, 1]) tube(g, 'S thruster valve', [sx * 0.35, 0.2, -hz + 0.03], [sx * 0.35, 0.2, -hz - 0.018], 0.013, M.thr, 10)
    // P1, P2 behind the shade (exhaust +z through the cloth)
    for (const sx of [-1, 1]) thr(g, `P thruster (4.4 N) ${sx > 0 ? 'P1' : 'P2'}`, [sx * 0.3, -0.35, hz + 0.03], [0, 0, 1], 0.012)
    for (const sx of [-1, 1]) tube(g, 'P thruster valve', [sx * 0.3, -0.35, hz - 0.03], [sx * 0.3, -0.35, hz + 0.018], 0.013, M.thr, 10)
    tanks.thrusters = thrusters
    anchor('lva', g, 0, hy + 0.4, 0)
    anchor('ot', tanks.ot, 0, 0.35, 0)
    anchor('ft', tanks.ft1, 0, 0.35, 0)
    anchor('he', tanks.he, 0, 0.1, 0)
    anchor('thr', g, hx - 0.12, hy + 0.12, hz - 0.12)
  }

  // ============================================================ science: the instrument deck (-y) and around it
  let mdisPivot
  {
    const g = G.sci
    const yd = -hy - 0.015
    // MDIS: a pivot (rotation about x) carrying the WAC and the NAC (mounted upside down to it)
    mdisPivot = new T.Group(); mdisPivot.name = 'MDIS pivot'; mdisPivot.position.set(0.3, yd - 0.12, 0.28); g.add(mdisPivot); markPivot(mdisPivot, 'MDIS')
    add(g, 'MDIS pivot bracket', new T.BoxGeometry(0.26, 0.12, 0.06), M.deckLight, [0.3, yd - 0.06, 0.28])
    add(mdisPivot, 'MDIS pivot motor', new T.CylinderGeometry(0.05, 0.05, 0.3, 20).rotateZ(Math.PI / 2), M.thr)
    const wac = add(mdisPivot, 'MDIS wide-angle camera (WAC)', new T.BoxGeometry(0.1, 0.18, 0.11), M.black, [-0.07, -0.1, 0])
    add(mdisPivot, 'WAC filter wheel housing', new T.CylinderGeometry(0.07, 0.07, 0.04, 24), M.black, [-0.07, -0.02, 0])
    add(mdisPivot, 'WAC lens', new T.CylinderGeometry(0.025, 0.025, 0.02, 20), M.lens, [-0.07, -0.2, 0])
    add(mdisPivot, 'MDIS narrow-angle camera (NAC)', new T.CylinderGeometry(0.05, 0.05, 0.3, 24), M.white, [0.08, -0.13, 0])
    add(mdisPivot, 'NAC sunshade baffle', new T.CylinderGeometry(0.056, 0.05, 0.06, 24, 1, true), M.black, [0.08, -0.3, 0])
    add(mdisPivot, 'NAC lens', new T.CylinderGeometry(0.04, 0.04, 0.01, 20), M.lens, [0.08, -0.32, 0])
    void wac
    // MLA: four sapphire lenses in beryllium tubes around the laser
    const mla = new T.Group(); mla.name = 'MLA laser altimeter'; mla.position.set(-0.35, yd, 0.3); g.add(mla)
    add(mla, 'MLA body', new T.BoxGeometry(0.3, 0.12, 0.3), M.deckLight, [0, -0.06, 0])
    for (const [x, z] of [[-0.075, -0.075], [0.075, -0.075], [-0.075, 0.075], [0.075, 0.075]]) {
      add(mla, 'MLA receiver telescope (beryllium)', new T.CylinderGeometry(0.06, 0.06, 0.18, 24), M.thr, [x, -0.2, z])
      add(mla, 'MLA sapphire lens', new T.CylinderGeometry(0.052, 0.052, 0.01, 24), M.lens, [x, -0.295, z])
    }
    add(mla, 'MLA laser (1,064 nm)', new T.CylinderGeometry(0.025, 0.025, 0.2, 16), M.black, [0, -0.2, -0.17])
    // MASCS (UVVS with VIRS on top), XRS MXU (collimator), the NS, and the GRS outside the ring on the -X side
    add(g, 'MASCS UVVS', new T.BoxGeometry(0.14, 0.24, 0.12), M.white, [0.1, yd - 0.12, -0.32])
    add(g, 'MASCS VIRS', new T.BoxGeometry(0.1, 0.08, 0.1), M.black, [0.1, yd - 0.28, -0.32])
    add(g, 'XRS MXU (3 gas proportional counters)', new T.BoxGeometry(0.2, 0.1, 0.14), M.deckLight, [-0.1, yd - 0.05, -0.36])
    for (let i = 0; i < 3; i++) add(g, 'XRS Be-Cu collimator', new T.CylinderGeometry(0.03, 0.03, 0.05, 16), M.thr, [-0.16 + i * 0.06, yd - 0.12, -0.36])
    const grs = new T.Group(); grs.name = 'GRS (HPGe, cryocooled)'; grs.position.set(-hx + 0.12, yd - 0.04, -0.05); g.add(grs)
    add(grs, 'GRS anticoincidence shield', new T.CylinderGeometry(0.09, 0.09, 0.26, 24), M.white, [0, -0.13, 0])
    add(grs, 'GRS cryocooler', new T.CylinderGeometry(0.05, 0.05, 0.16, 20).rotateZ(Math.PI / 2), M.thr, [0.15, -0.08, 0])
    add(g, 'Neutron spectrometer', new T.BoxGeometry(0.2, 0.12, 0.16), M.white, [hx - 0.05, -0.55, -hz + 0.02])
    // EPS near the top deck, FIPS on the side [E]
    add(g, 'EPPS: EPS', new T.BoxGeometry(0.12, 0.08, 0.1), M.black, [-hx + 0.08, hy - 0.08, -hz - 0.04])
    add(g, 'EPPS: FIPS', new T.CylinderGeometry(0.06, 0.07, 0.08, 20).rotateZ(Math.PI / 2), M.silverTape, [-hx - 0.04, 0.35, 0.2])
    // the star trackers on the top deck
    for (const sx of [-1, 1]) {
      const st = add(g, 'Star tracker', new T.CylinderGeometry(0.04, 0.05, 0.14, 20), M.black, [sx * 0.2, hy + 0.08, -hz + 0.12])
      st.rotation.x = -0.5
    }
    anchor('mdis', mdisPivot, 0.08, -0.32, 0)
    anchor('mla', mla, 0, -0.3, 0)
    anchor('grs', grs, 0, -0.26, 0)
    anchor('mascs', g, 0.1, yd - 0.3, -0.32)
    anchor('xrs', g, -0.1, yd - 0.12, -0.36)
  }
  const setMdis = (deg) => { mdisPivot.rotation.x = -deg * D2R }

  // ============================================================ MAG boom: 3.6 m out of the back face
  {
    const g = G.mag
    const L = MSGR.magBoom
    const y0 = 0.55
    // a triangular lattice boom [E: hinged composite tube in photos; drawn as a slim tube with joints]
    tube(g, 'MAG boom (3.6 m)', [0, y0, -hz], [0, y0, -hz - L], 0.022, M.boom, 10)
    for (const f of [0.0, 0.33, 0.66]) add(g, 'Boom hinge', new T.CylinderGeometry(0.032, 0.032, 0.06, 12).rotateX(Math.PI / 2), M.thr, [0, y0, -hz - 0.03 - f * L])
    const tip = new T.Group(); tip.name = 'Magnetometer sensor'; tip.position.set(0, y0, -hz - L); g.add(tip)
    add(tip, 'Fluxgate sensor (gold Kapton shield)', new T.BoxGeometry(0.08, 0.08, 0.1), M.gold)
    // its own mini sunshade (white), toward the Sun (+z)
    add(tip, 'MAG mini sunshade', new T.PlaneGeometry(0.2, 0.2), M.white, [0, 0, 0.09])
    anchor('mag', g, 0, y0 + 0.05, -hz - L * 0.55)
    anchor('magTip', tip, 0, 0.06, 0)
  }

  // ============================================================ antennas: PAA + fanbeam + LGA, front and back
  {
    const g = G.comm
    const assembly = (name, z, facing) => {
      const a = new T.Group(); a.name = name; a.position.set(0.0, hy - 0.2, z); g.add(a)
      if (facing < 0) a.rotation.y = Math.PI
      // 8 slotted aluminium waveguide sticks, side by side, with slots
      const W = 0.5, H = 0.36
      for (let i = 0; i < 8; i++) {
        const x = -W / 2 + (W / 8) * (i + 0.5)
        add(a, 'PAA slotted waveguide', new T.BoxGeometry(W / 8 - 0.008, H, 0.03), M.paa, [x, 0, 0.02])
        for (let j = 0; j < 9; j++) add(a, 'Waveguide slot', new T.PlaneGeometry(0.012, 0.024), M.paaSlot, [x + (j % 2 ? 0.012 : -0.012), -H / 2 + 0.03 + j * (H - 0.06) / 8, 0.036])
      }
      add(a, 'Fanbeam (medium gain)', new T.BoxGeometry(W, 0.06, 0.03), M.paa, [0, -H / 2 - 0.05, 0.02])
      add(a, 'Low-gain antenna', new T.CylinderGeometry(0.04, 0.05, 0.06, 20).rotateX(Math.PI / 2), M.white, [W / 2 + 0.08, 0, 0.03])
      add(a, 'PAA backing plate', new T.BoxGeometry(W + 0.04, H + 0.16, 0.012), M.deckLight, [0, -0.03, 0])
      return a
    }
    assembly('Front PAA assembly (sun side)', hz + 0.01, 1)
    assembly('Back PAA assembly (anti-sun side)', -hz - 0.01, -1)
    // the top and bottom LGAs
    add(g, 'Low-gain antenna (top)', new T.CylinderGeometry(0.04, 0.05, 0.08, 20), M.white, [-0.45, hy + 0.06, 0.4])
    add(g, 'Low-gain antenna (bottom)', new T.CylinderGeometry(0.04, 0.05, 0.08, 20), M.white, [0.45, -hy - 0.06, -0.45])
    anchor('paa', g, 0.25, hy - 0.05, -hz - 0.03)
    anchor('paaF', g, 0.25, hy - 0.05, hz + 0.03)
  }

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  finish(root, opts.finish)
  return { root, groups: G, tanks, wings, mdis: mdisPivot, anchors, setPanelAngle, setMdis, mat: M }
}
