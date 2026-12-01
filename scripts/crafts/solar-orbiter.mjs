// Solar Orbiter (ESA/NASA, 2020-): the spacecraft outside and in, shared by Antrosphere and the teardown page
// (browser-safe: three.js only). Numbers: teardown/solo-shared/FACTS.md. Metres.
// Model frame from SOLO_SRF (FACTS 0a): x = SRF +Y, y = SRF +Z (the MGA side, "up"), z = SRF +X (the heat shield,
// toward the Sun). Origin: the launcher-separation plane on the rear face (SRF origin). Positions from the FK and
// ESA's model (FACTS 0b):
//   bus 1.97 (x) x 2.60 (y) x 2.20 (z) m; the shield base (5 cm honeycomb + 28 MLI layers) 10 cm in front of it on 10
//   titanium blades, the front stack (0.05 mm titanium foil in SolarBlack + 18 MLI layers) 24.5 cm further on 10
//   star brackets, 2.55 x 3.10 m with two corner cut-outs (SWA-PAS and SWA-HIS); eight feedthroughs with doors;
//   two wings of 3 panels (2.1 x 1.2 m) on 1.76 m yokes, root at |x| 0.94, turning about x; the 1.1 m HGA on a
//   2-axis gimbal under the rear; the MGA on the top; the 4.4 m boom from the rear (MAG-IBS, RPW-SCM, MAG-OBS,
//   SWA-EAS at the tip); three RPW antennas (1 m boom + 6.5 m stacer) in a "Y" seen from the Sun.
// ESTIMATES (drawn, labelled on the page): where each feedthrough sits on the shield, the instruments' boxes inside,
// the tank layout, which shield corners carry the cut-outs (both on the +x side here), the arrays' z position.
import * as T from 'three'
import { finish, blanketTex, foilTex, metresTex, markPivot, markCutaway } from './finish.mjs'

export const SOLO = {
  bus: { w: 1.97, h: 2.6, d: 2.2 },
  base: { w: 2.3, h: 2.97, z0: 2.3, z1: 2.38 },
  front: { w: 2.55, h: 3.1, z0: 2.6, z1: 2.64, notch: 0.34 },
  wing: { root: 0.94, yoke: 1.76, panels: 3, pl: 2.1, pw: 1.2, z: 1.15 },
  hga: { gimbal: [0.146, -1.42, 0.125], dish: 1.1, boom: 1.25 },
  mga: [-0.357, 1.334, 0.54],
  boom: { root: [0.82, -1.12, 0.0], len: 4.4 },
  rpw: { stub: 1.0, stacer: 6.5, theta: 125 },
  launchKg: 1720, // [MUL]
  // the eight feedthroughs (x, y on the shield) [E: positions]; key, label, aperture radius
  ft: [
    ['eui1', 'EUI-FSI', 0.18, -0.18, 0.045],
    ['eui2', 'EUI-HRI EUV', 0.42, -0.18, 0.05],
    ['eui3', 'EUI-HRI Lyα', 0.66, -0.18, 0.05],
    ['phi1', 'PHI-HRT', 0.5, 0.48, 0.07],
    ['phi2', 'PHI-FDT', 0.74, 0.62, 0.04],
    ['metis', 'Metis', -0.42, 0.22, 0.05],
    ['spice', 'SPICE', -0.36, -0.52, 0.055],
    ['stix', 'STIX', 0.12, 0.72, 0.045],
  ],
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
/** black MLI (carbon-loaded Kapton) quilted with tape seams */
function blackQuilt(seed = 3, cells = 6) {
  if (typeof document !== 'undefined') return blanketTex({ base: '#222326', seed, tileM: 1.3, seam: 0.9, gloss: true })
  const r = rng(seed)
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#1d1e20'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 1400; i++) {
      const x = r() * w, y = r() * h, l = 8 + r() * 50, a = r() * Math.PI
      g.strokeStyle = r() < 0.5 ? `rgba(0,0,0,${0.15 + 0.2 * r()})` : `rgba(120,124,130,${0.05 + 0.1 * r()})`
      g.lineWidth = 1 + r() * 3
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
    }
    const s = w / cells
    g.strokeStyle = 'rgba(70,72,76,.8)'; g.lineWidth = 5
    for (let i = 0; i <= cells; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke() }
    for (let i = 0; i <= cells; i++) for (let j = 0; j <= cells; j++) { g.fillStyle = 'rgba(150,152,156,.7)'; g.beginPath(); g.arc(i * s, j * s, 3, 0, 7); g.fill() }
  }, true, [1, 1])
}
/** SolarBlack on titanium foil: matte black with faint panel seams and rivet rows; one 1024 px tile = 2 x 2 panels of
 *  0.64 m (the plate is 2.55 x 3.10 m: about 4 x 5 panels), a metres texture on uv1 */
function solarBlack(seed = 7) {
  const r = rng(seed)
  return metresTex(canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#18181a'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '70,68,66'},${0.04 + 0.06 * r()})`; g.fillRect(r() * w, r() * h, 2 + r() * 30, 1 + r() * 2) }
    g.strokeStyle = 'rgba(60,60,62,.9)'; g.lineWidth = 3
    for (const t of [1.5, w / 2]) { g.beginPath(); g.moveTo(0, t); g.lineTo(w, t); g.stroke(); g.beginPath(); g.moveTo(t, 0); g.lineTo(t, h); g.stroke() }
    g.fillStyle = 'rgba(80,80,82,.8)'
    for (let k = 8; k < w; k += 22) for (const t of [10, w / 2 + 9]) { g.fillRect(k, t, 3, 3); g.fillRect(t, k, 3, 3) }
  }, true), 1.28)
}
/** titanium foil MLI: crumpled silver foil at its real scale */
function foilMap(seed = 11) {
  if (typeof document !== 'undefined') return foilTex({ base: '#b8bcc0', seed, tileM: 1.2 })
  return null
}
/** array face: triple-junction cells (8 x 4 cm) with OSR mirror stripes (3 rows in 10, the MPO design); one 1024 px
 *  tile = 8 cells (0.64 m) along the panel x 10 rows (0.4 m) across it, colour + metalness as metres textures */
function cellMaps(frac = 0.7, rows = 10, cols = 8) {
  const draw = (metal) => (g, w, h) => {
    g.fillStyle = metal ? '#000' : '#20242b'; g.fillRect(0, 0, w, h)
    const rh = h / rows, cw = w / cols
    for (let i = 0; i < rows; i++) {
      const osr = ((i % 10) / 10) >= frac
      for (let j = 0; j < cols; j++) {
        const x = j * cw + 3, y = i * rh + 3
        if (osr) { g.fillStyle = metal ? '#f2f2f2' : '#dfe5ec'; g.fillRect(x, y, cw - 6, rh - 6) }
        else {
          g.fillStyle = metal ? '#333' : '#16244a'; g.fillRect(x, y, cw - 6, rh - 6)
          if (!metal) {
            g.fillStyle = 'rgba(150,170,220,.16)'; g.fillRect(x, y + rh * 0.45, cw - 6, 2)
            g.fillStyle = 'rgba(170,175,185,.35)'; for (let k = 1; k < 6; k++) g.fillRect(x + (k * (cw - 6)) / 6, y, 1.5, rh - 6) // grid fingers
          }
        }
      }
    }
  }
  return { col: metresTex(canvasTex(1024, 1024, draw(false)), [0.64, 0.4]), metal: metresTex(canvasTex(1024, 1024, draw(true), false), [0.64, 0.4]) }
}
/** the honeycomb core seen in the section: ~9 mm cells, one 1024 px tile = 0.3 m */
function honeyMap() {
  return metresTex(canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, w, h)
    g.strokeStyle = '#5d6369'; g.lineWidth = 3
    const s = 32, dy = s * 0.866, rowsN = Math.round(h / dy), Y = h / rowsN
    for (let j = 0; j <= rowsN; j++) for (let x = 0; x < w + s; x += s * 1.5) {
      const ox = (j % 2) * s * 0.75
      g.beginPath()
      for (let k = 0; k <= 6; k++) { const a = (k * Math.PI) / 3; g.lineTo(x + ox + Math.cos(a) * s * 0.5, j * Y + Math.sin(a) * s * 0.5) }
      g.stroke()
    }
  }, true), 0.3)
}

export const SOLO_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const cells = cellMaps()
  const kind = (m, k) => { m.userData.kind = k; return m } // relief kind for finish() (cells: a faint orange-peel, not cloth)
  return {
    sb: kind(std('SolarBlack (black calcium phosphate on titanium)', 0xffffff, 0.86, 0.15, { map: solarBlack(), side: T.DoubleSide }), 'paint'),
    foil: std('Titanium foil MLI', 0xffffff, 0.34, 0.85, { map: foilMap(), side: T.DoubleSide }),
    mli28: std('Base MLI (28 layers)', 0xd9dcdf, 0.45, 0.6, { side: T.DoubleSide }),
    honey: std('Aluminium honeycomb', 0xffffff, 0.5, 0.7, { map: honeyMap(), side: T.DoubleSide }),
    black: std('Black MLI', 0xffffff, 0.8, 0.05, { map: blackQuilt(), side: T.DoubleSide }),
    sora: std('SORA radiator (white)', 0xf1f1ee, 0.5, 0.05, { side: T.DoubleSide }),
    osr: std('OSR mirrors', 0xe6ebf0, 0.06, 1.0, { side: T.DoubleSide }),
    cells: kind(std('Array: cells + OSR', 0xffffff, 0.14, 1.0, { map: cells.col, metalnessMap: cells.metal, envMapIntensity: 1.1 }), 'paint'),
    panelBack: std('Array back (conductive foil)', 0x6b6e72, 0.4, 0.8),
    cfrp: std('CFRP', 0x2b2e33, 0.55, 0.3, { side: T.DoubleSide }),
    ti: std('Titanium', 0x9ea3a8, 0.38, 0.85),
    alu: std('Aluminium', 0xc3c8cd, 0.32, 0.8, { side: T.DoubleSide }),
    tank: std('Tank (titanium)', 0xb5b9bd, 0.28, 0.9),
    hga: std('HGA (titanium, SolarBlack)', 0x232325, 0.75, 0.25, { side: T.DoubleSide }),
    box: std('Instrument box', 0x3a3d42, 0.55, 0.4),
    boxLight: std('Instrument housing', 0xd8d6d0, 0.6, 0.1),
    lens: std('Optics', 0x0c1016, 0.08, 0.6),
    door: std('Feedthrough door (titanium)', 0x4a4c50, 0.5, 0.7, { side: T.DoubleSide }),
    stacer: std('Stacer antenna (BeCu)', 0xd9d2c0, 0.35, 0.8),
    nozzle: std('Nozzle', 0x7a6f66, 0.42, 0.75, { side: T.DoubleSide }),
    n2o4: std('N2O4 (oxidiser)', 0xb8541f, 0.22, 0.0, { side: T.DoubleSide, emissive: new T.Color('#4a1404'), emissiveIntensity: 0.4 }),
    mmh: std('MMH (fuel)', 0xd8e6ea, 0.12, 0.0, { side: T.DoubleSide, transparent: true, opacity: 0.85 }),
  }
}

/**
 * returns {root, groups:{shield, bus, wings, hga, boom, rpw}, parts, anchors, mat,
 *          setWings(deg), setDoors({key: deg}), setHga(az, el), setBoom(k), setRpw(k), setShieldApart(k)}
 * temp: each mesh's userData.tempC where a number is published (FACTS 2/3: front 500, base MLI rated 300, arrays 230;
 *       the bus at equipment temperatures [E]); the thermal view leaves every other part grey
 */
export function buildSolo(opts = {}) {
  const M = opts.mat ?? SOLO_MAT()
  const root = new T.Group(); root.name = 'Solar Orbiter'
  root.userData = { units: 'metres', origin: 'SRF origin (rear face)', up: '+y = SRF +Z', sun: '+z = SRF +X', launchKg: SOLO.launchKg }
  const G = {}
  for (const k of ['shield', 'bus', 'inst', 'wings', 'hga', 'boom', 'rpw']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0], temp) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); if (temp !== undefined) m.userData.tempC = temp; g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 8, temp) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray(), temp)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const face = (g, name, w, h, pos, rot, mat, temp) => { const m = add(g, name, new T.PlaneGeometry(w, h), mat, pos, temp); m.rotation.set(...rot); return m }
  const P = {}
  const BUS_T = 20 // [E] equipment temperatures behind the shield (no flight number published: the page shows no number)

  // ============================================================ the heat shield
  {
    const g = G.shield
    const { front, base } = SOLO
    // the plate outline with two notches on the +x corners and the eight feedthrough holes
    const outline = (w, h, notch, holes) => {
      const s = new T.Shape()
      const hw = w / 2, hh = h / 2
      s.moveTo(-hw, -hh)
      if (notch) { s.lineTo(hw - notch, -hh); s.lineTo(hw - notch, -hh + notch); s.lineTo(hw, -hh + notch); s.lineTo(hw, hh - notch); s.lineTo(hw - notch, hh - notch); s.lineTo(hw - notch, hh) }
      else { s.lineTo(hw, -hh); s.lineTo(hw, hh) }
      s.lineTo(-hw, hh); s.lineTo(-hw, -hh)
      for (const [, , x, y, r] of holes ? SOLO.ft : []) { const p = new T.Path(); p.absarc(x, y, r * 1.6, 0, Math.PI * 2, true); s.holes.push(p) }
      return s
    }
    const plate = (shape, depth) => {
      const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 })
      // UVs: map the plate's x, y over [0, 1]
      const pos = geo.attributes.position, uv = geo.attributes.uv
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / front.w + 0.5, pos.getY(i) / front.h + 0.5)
      return geo
    }
    // the front stack, moving as one (setShieldApart pushes it forward in the exploded view)
    const fr = new T.Group(); fr.name = 'Front stack'; g.add(fr)
    P.front = fr
    add(fr, 'Front layer: titanium foil 0.05 mm, SolarBlack', plate(outline(front.w, front.h, front.notch, true), 0.004), M.sb, [0, 0, front.z1 - 0.004], 500)
    add(fr, 'Titanium MLI (18 layers)', plate(outline(front.w - 0.02, front.h - 0.02, front.notch, true), front.z1 - front.z0 - 0.006), M.foil, [0, 0, front.z0])
    anchor('front', fr, -0.9, 1.1, front.z1 + 0.01)
    anchor('frontEdge', fr, -front.w / 2, -0.9, front.z0 + 0.02)
    // ten star-shaped brackets across the 24.5 cm gap (positions [E]: a 2 x 5 grid)
    const br = new T.Group(); br.name = 'Star brackets'; g.add(br)
    P.brackets = br
    for (const x of [-0.75, 0.55]) for (const y of [-1.2, -0.6, 0, 0.6, 1.2]) {
      const hub = [x, y, (base.z1 + front.z0) / 2]
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + Math.PI / 4
        tube(br, 'Star bracket leg (titanium)', [x + 0.12 * Math.cos(a), y + 0.12 * Math.sin(a), base.z1], hub, 0.008, M.ti, 6)
      }
      tube(br, 'Star bracket stem', hub, [x, y, front.z0], 0.012, M.ti, 6)
    }
    anchor('brackets', br, 0.55, 1.2, (base.z1 + front.z0) / 2)
    // the base: 5 cm honeycomb panel + 28 layers of MLI, with the feedthrough holes
    const bs = new T.Group(); bs.name = 'Shield base'; g.add(bs)
    P.base = bs
    add(bs, 'Base: aluminium honeycomb 5 cm', plate(outline(base.w, base.h, 0.22, true), 0.05), M.honey, [0, 0, base.z0])
    add(bs, 'Base MLI (28 layers, rated 300 °C)', plate(outline(base.w, base.h, 0.22, true), base.z1 - base.z0 - 0.05), M.mli28, [0, 0, base.z0 + 0.05], 300)
    anchor('base', bs, -1.0, -1.25, base.z1)
    // ten titanium blades, 1.5 mm, across the 10 cm gap to the bus front
    const bl = new T.Group(); bl.name = 'Blades'; g.add(bl)
    P.blades = bl
    for (const [x, y] of [[-0.85, -1.15], [-0.85, 0], [-0.85, 1.15], [0.85, -1.15], [0.85, 0], [0.85, 1.15], [0, -1.22], [0, 1.22], [-0.4, 0.6], [0.4, -0.6]])
      add(bl, 'Titanium blade 1.5 mm', new T.BoxGeometry(0.0015 * 6, 0.16, base.z0 - SOLO.bus.d), M.ti, [x, y, (base.z0 + SOLO.bus.d) / 2])
    anchor('blades', bl, -0.85, 1.15, (base.z0 + SOLO.bus.d) / 2)
    // the feedthrough tubes through base and gap to the front, and the doors on the front
    P.doors = {}
    for (const [key, label, x, y, r] of SOLO.ft) {
      add(g, `Feedthrough ${label}`, new T.CylinderGeometry(r * 1.55, r * 1.55, front.z1 - SOLO.bus.d, 24, 1, true).rotateX(Math.PI / 2), M.foil, [x, y, (front.z1 + SOLO.bus.d) / 2])
      // a hinged flap over the hole (hinge on its +y edge) [S: hinged, ESA-HS]
      const hinge = new T.Group(); hinge.name = `Door ${label} hinge`; hinge.position.set(x, y + r * 1.75, front.z1 + 0.006); fr.add(hinge)
      add(hinge, `Door ${label}`, new T.BoxGeometry(r * 3.4, r * 3.5, 0.006), M.door, [0, -r * 1.75, 0.003], 500)
      add(hinge, 'Door hinge', new T.CylinderGeometry(0.008, 0.008, r * 3.2, 8).rotateZ(Math.PI / 2), M.ti, [0, 0, 0.004])
      P.doors[key] = markPivot(hinge, `door_${label}`)
      anchor(`ft_${key}`, fr, x, y, front.z1 + 0.02)
    }
  }

  // ============================================================ the bus
  {
    const g = G.bus
    const { w, h, d } = SOLO.bus
    const hx = w / 2, hy = h / 2
    face(g, 'Bus +x panel (MLI)', d, h, [hx, 0, d / 2], [0, Math.PI / 2, 0], M.black, BUS_T)
    face(g, 'Bus -x panel (MLI)', d, h, [-hx, 0, d / 2], [0, -Math.PI / 2, 0], M.black, BUS_T)
    face(g, 'Bus top panel (MLI)', w, d, [0, hy, d / 2], [-Math.PI / 2, 0, 0], M.black, BUS_T)
    face(g, 'Bus bottom panel (MLI)', w, d, [0, -hy, d / 2], [Math.PI / 2, 0, 0], M.black, BUS_T)
    face(g, 'Bus rear panel (MLI)', w, h, [0, 0, 0], [0, Math.PI, 0], M.black, BUS_T)
    face(g, 'Bus front panel (+X, under the shield)', w, h, [0, 0, d], [0, 0, 0], M.foil, BUS_T)
    // white SORA payload radiators on the -x panel (SRF -Y) [MUL Fig. 14]
    for (const [y, z] of [[0.55, 1.3], [-0.45, 1.3], [0.55, 0.45], [-0.45, 0.45]]) face(g, 'SORA radiator', 0.75, 0.9, [-hx - 0.004, y, z], [0, -Math.PI / 2, 0], M.sora, BUS_T)
    anchor('sora', g, -hx - 0.01, 0.55, 1.3)
    // central cylinder + launch adapter ring (1194 mm)
    markCutaway(add(g, 'Central cylinder', new T.CylinderGeometry(0.6, 0.6, d * 0.96, 40, 1, true).rotateX(Math.PI / 2), M.cfrp, [0, 0, d / 2], BUS_T))
    add(g, 'Launch adapter ring (1,194 mm)', new T.TorusGeometry(0.597, 0.022, 8, 64), M.alu, [0, 0, -0.02])
    anchor('ring', g, 0, -0.597, -0.02)
    // two propellant tanks in the cylinder: 149 kg N2O4, 99.7 kg MMH [S: masses; E: layout]
    P.tanks = []
    for (const [z, name, mat, r] of [[0.6, 'N2O4 tank (149 kg)', M.n2o4, 0.42], [1.55, 'MMH tank (99.7 kg)', M.mmh, 0.42]]) {
      const tg = new T.Group(); tg.name = name; tg.position.set(0, 0, z); g.add(tg)
      add(tg, 'Tank shell', new T.SphereGeometry(r, 32, 16), M.tank, [0, 0, 0], BUS_T)
      add(tg, name.split(' (')[0], new T.SphereGeometry(r * 0.96, 32, 16, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.7), mat, [0, 0, 0])
      markCutaway(tg)
      P.tanks.push(tg)
    }
    anchor('tanks', g, 0, 0.35, 1.0)
    // four reaction wheels, two star trackers (on the -x/top rear corner)
    for (const [sx, y, z] of [[1, 0.9, 0.35], [-1, 0.9, 0.35], [1, -0.9, 0.35], [-1, -0.9, 0.35]]) {
      // each wheel on a bracket bolted to the side panel
      markCutaway(add(g, 'Reaction wheel', new T.CylinderGeometry(0.16, 0.16, 0.09, 24), M.box, [sx * (hx - 0.26), y, z], BUS_T)).rotation.x = Math.PI / 2
      markCutaway(add(g, 'Wheel bracket', new T.BoxGeometry(0.12, 0.2, 0.08), M.alu, [sx * (hx - 0.06), y, z], BUS_T))
    }
    anchor('wheels', g, 0.67, 0.9, 0.35)
    for (const x of [-0.6, -0.3]) add(g, 'Star tracker', new T.CylinderGeometry(0.07, 0.09, 0.22, 16), M.box, [x, hy + 0.1, 0.25], BUS_T).rotation.x = -0.6
    anchor('st', g, -0.45, hy + 0.2, 0.25)
    // 10 N thrusters at the rear corners (9 per branch [EOP]: 4 corner pairs + 1 drawn)
    for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]])
      for (let k = 0; k < 2; k++) {
        const n = add(g, 'Thruster 10 N', new T.ConeGeometry(0.03, 0.08, 10, 1, true), M.nozzle, [sx * (hx - 0.08 - k * 0.1), sy * (hy - 0.08), -0.05])
        n.rotation.x = -Math.PI / 2
      }
    anchor('thr', g, hx - 0.08, hy - 0.08, -0.08)
    // the electronics boxes on the inner walls (illustration)
    for (const [sx, y, z] of [[1, 0.3, 0.9], [1, -0.4, 0.9], [-1, 0.3, 0.9], [-1, -0.4, 0.9]]) markCutaway(add(g, 'Electronics unit', new T.BoxGeometry(0.3, 0.5, 0.6), M.box, [sx * (hx - 0.155), y, z], BUS_T)) // on the side walls
  }

  // ============================================================ the remote-sensing instruments behind the shield (inside)
  {
    const g = G.inst
    const z1 = SOLO.bus.d - 0.02
    const tel = (key, name, x, y, len, w, h, mat = M.boxLight) => {
      const b = add(g, name, new T.BoxGeometry(w, h, len), mat, [x, y, z1 - len / 2], BUS_T)
      add(g, `${name} aperture`, new T.CylinderGeometry(Math.min(w, h) * 0.32, Math.min(w, h) * 0.32, 0.03, 20).rotateX(Math.PI / 2), M.lens, [x, y, z1 + 0.01])
      anchor(`in_${key}`, g, x, y + h / 2, z1 - len * 0.4)
      return b
    }
    const ft = Object.fromEntries(SOLO.ft.map(([k, , x, y]) => [k, [x, y]]))
    tel('eui', 'EUI (3 telescopes)', 0.42, -0.18, 0.9, 0.7, 0.2)
    tel('phi', 'PHI (2 telescopes)', 0.62, 0.54, 1.0, 0.45, 0.32)
    tel('metis', 'Metis coronagraph', ft.metis[0], ft.metis[1], 1.4, 0.26, 0.3)
    tel('spice', 'SPICE spectrograph', ft.spice[0], ft.spice[1], 1.1, 0.3, 0.26)
    tel('stix', 'STIX X-ray imager', ft.stix[0], ft.stix[1], 0.6, 0.18, 0.18, M.box)
    // SoloHI outside on the -x panel, looking past the shield edge, 22.5 deg off the Sun line toward -x
    const hi = new T.Group(); hi.name = 'SoloHI'; hi.position.set(-SOLO.bus.w / 2 - 0.13, 0.75, 1.75); hi.rotation.y = -(22.5 * Math.PI) / 180; g.add(hi)
    add(hi, 'SoloHI body', new T.BoxGeometry(0.22, 0.3, 0.5), M.box, [0, 0, 0], BUS_T)
    for (let k = 0; k < 4; k++) add(hi, 'SoloHI baffle vane', new T.BoxGeometry(0.24, 0.02, 0.12), M.black, [0, 0.16 + k * 0.025, 0.15 + k * 0.03])
    add(hi, 'SoloHI lens', new T.CylinderGeometry(0.05, 0.05, 0.03, 16).rotateX(Math.PI / 2), M.lens, [0, 0.05, 0.26])
    anchor('solohi', hi, 0, 0.18, 0.2)
    // EPD: SIS on the -x panel near the top; STEP and EPT-HET on the +x panel [E positions]
    add(g, 'EPD-SIS', new T.BoxGeometry(0.18, 0.2, 0.35), M.box, [-SOLO.bus.w / 2 - 0.1, 1.05, 0.9], BUS_T)
    anchor('epd', g, -SOLO.bus.w / 2 - 0.18, 1.12, 0.9)
    for (const y of [0.95, -0.95]) add(g, 'EPD-EPT-HET', new T.BoxGeometry(0.16, 0.2, 0.22), M.box, [SOLO.bus.w / 2 + 0.09, y, 1.7], BUS_T)
    add(g, 'EPD-STEP', new T.BoxGeometry(0.12, 0.14, 0.14), M.box, [SOLO.bus.w / 2 + 0.07, 0.5, 1.95], BUS_T)
    // SWA-PAS and SWA-HIS at the two notched shield corners, looking at the Sun through the cut-outs
    const nx = SOLO.front.w / 2 - SOLO.front.notch / 2, ny = SOLO.front.h / 2 - SOLO.front.notch / 2
    add(g, 'SWA-PAS (protons, alphas)', new T.BoxGeometry(0.22, 0.22, 0.3), M.boxLight, [nx - 0.05, -ny + 0.05, SOLO.bus.d + 0.1], BUS_T)
    add(g, 'SWA-HIS (heavy ions)', new T.BoxGeometry(0.24, 0.24, 0.34), M.boxLight, [nx - 0.05, ny - 0.05, SOLO.bus.d + 0.1], BUS_T)
    tube(g, 'PAS bracket', [SOLO.bus.w / 2, -1.25, SOLO.bus.d - 0.1], [nx - 0.05, -ny + 0.05, SOLO.bus.d], 0.02, M.ti, 6)
    tube(g, 'HIS bracket', [SOLO.bus.w / 2, 1.25, SOLO.bus.d - 0.1], [nx - 0.05, ny - 0.05, SOLO.bus.d], 0.02, M.ti, 6)
    anchor('pas', g, nx, -ny, SOLO.front.z1)
    anchor('his', g, nx, ny, SOLO.front.z1)
  }

  // ============================================================ the arrays: 2 wings x 3 panels, turning about x
  {
    const g = G.wings
    const { root: r0, yoke, panels, pl, pw, z } = SOLO.wing
    P.wings = [1, -1].map((s) => {
      const hinge = new T.Group(); hinge.name = `Wing ${s > 0 ? '+Y' : '-Y'}`; hinge.position.set(s * r0, 0, z); g.add(hinge)
      markPivot(hinge, `wing_${s > 0 ? '+Y' : '-Y'}`)
      add(hinge, 'Array drive', new T.CylinderGeometry(0.08, 0.08, 0.14, 16).rotateZ(Math.PI / 2), M.alu, [s * 0.07, 0, 0])
      for (const sy of [-1, 1]) tube(hinge, 'Yoke strut', [s * 0.1, 0, 0], [s * yoke, sy * pw * 0.4, 0], 0.022, M.cfrp, 8)
      tube(hinge, 'Yoke cross bar', [s * yoke, -pw * 0.42, 0], [s * yoke, pw * 0.42, 0], 0.02, M.cfrp, 8)
      for (let i = 0; i < panels; i++) {
        const cx = s * (yoke + pl * (i + 0.5))
        add(hinge, 'Panel: cells + OSR', new T.PlaneGeometry(pl - 0.04, pw), M.cells, [cx, 0, 0.012], 230)
        add(hinge, 'Panel back', new T.PlaneGeometry(pl - 0.04, pw).rotateY(Math.PI), M.panelBack, [cx, 0, -0.012], 230)
        add(hinge, 'Panel edge', new T.BoxGeometry(pl - 0.04, pw, 0.02), M.cfrp, [cx, 0, 0], 230)
      }
      return hinge
    })
    anchor('wing', P.wings[0], yoke + pl * 1.7, pw * 0.4, 0.02)
  }

  // ============================================================ HGA: 1.1 m dish on its 2-axis gimbal under the rear
  {
    const g = G.hga
    const base = new T.Group(); base.name = 'HGA gimbal (azimuth)'; base.position.set(...SOLO.hga.gimbal); g.add(base); markPivot(base, 'HGA_azimuth', null, [0, 1, 0])
    add(base, 'HGA mount', new T.CylinderGeometry(0.08, 0.1, 0.18, 12), M.alu, [0, 0.12, 0])
    const el = new T.Group(); el.name = 'HGA elevation'; base.add(el); markPivot(el, 'HGA_elevation', null, [1, 0, 0])
    add(el, 'Elevation joint', new T.CylinderGeometry(0.06, 0.06, 0.2, 12).rotateZ(Math.PI / 2), M.alu)
    const L = SOLO.hga.boom
    tube(el, 'HGA boom', [0, 0, 0], [0, -L, 0], 0.035, M.cfrp, 10)
    const R = SOLO.hga.dish / 2
    const pts = []; for (let i = 0; i <= 16; i++) { const r = (R * i) / 16; pts.push(new T.Vector2(r, (r * r) / (4 * 0.38))) }
    const dish = new T.Group(); dish.name = 'HGA dish'; dish.position.set(0, -L, 0); dish.rotation.x = -Math.PI / 2; el.add(dish)
    add(dish, 'HGA dish 1.1 m (titanium, SolarBlack)', new T.LatheGeometry(pts, 48), M.hga, [0, 0.02, 0])
    for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; tube(dish, 'Sub-reflector strut', [R * 0.8 * Math.cos(a), 0.15, R * 0.8 * Math.sin(a)], [0, 0.42, 0], 0.007, M.ti, 6) }
    add(dish, 'Sub-reflector', new T.CylinderGeometry(0.06, 0.06, 0.02, 16), M.hga, [0, 0.42, 0])
    P.hga = { base, el, dish }
    anchor('hga', dish, 0, 0.25, R)
    // MGA: a small dish on the top rear corner, one hinge
    const mga = new T.Group(); mga.name = 'MGA'; mga.position.set(...SOLO.mga); g.add(mga); markPivot(mga, 'MGA_hinge', null, [1, 0, 0])
    add(mga, 'MGA hinge', new T.CylinderGeometry(0.04, 0.04, 0.14, 10).rotateZ(Math.PI / 2), M.alu)
    const mp = []; for (let i = 0; i <= 8; i++) { const r = (0.2 * i) / 8; mp.push(new T.Vector2(r, (r * r) / 0.4)) }
    add(mga, 'MGA dish', new T.LatheGeometry(mp, 32), M.hga, [0, 0.08, 0]).rotation.x = -0.4
    anchor('mga', mga, 0, 0.18, 0)
  }

  // ============================================================ the 4.4 m instrument boom (anti-Sun)
  {
    const g = G.boom
    const [x0, y0, z0] = SOLO.boom.root
    const root = new T.Group(); root.name = 'Boom root (tripod)'; root.position.set(x0, y0, z0); g.add(root)
    for (const [a, b] of [[0.15, 0.1], [-0.15, 0.1], [0, -0.16]]) tube(root, 'Boom tripod leg', [a, b, 0.25], [0, 0, -0.05], 0.02, M.ti, 8)
    add(root, 'Boom root fitting', new T.SphereGeometry(0.05, 14, 10), M.alu, [0, 0, -0.05])
    // inboard + outboard segments (a hinge between): deployed along -z with a slight rise toward +y
    const inb = new T.Group(); inb.name = 'Boom inboard'; inb.position.set(0, 0, -0.05); root.add(inb); markPivot(inb, 'boom_inboard')
    const dir = new T.Vector3(0.0, 0.1, -1).normalize()
    const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, -1), dir)
    inb.quaternion.copy(quat)
    const h = SOLO.boom.len / 2
    tube(inb, 'Boom inboard segment (CFRP)', [0, 0, 0], [0, 0, -h], 0.04, M.cfrp, 14)
    const out = new T.Group(); out.name = 'Boom outboard'; out.position.set(0, 0, -h); inb.add(out); markPivot(out, 'boom_outboard')
    add(out, 'Boom hinge', new T.CylinderGeometry(0.055, 0.055, 0.14, 16).rotateZ(Math.PI / 2), M.alu)
    tube(out, 'Boom outboard segment (CFRP)', [0, 0, 0], [0, 0, -h], 0.035, M.cfrp, 14)
    // sensors at their stations along the boom (distances from the root, m) [S order; E stations]
    const station = (s) => (s <= h ? [inb, -s] : [out, -(s - h)])
    // each sensor on a bracket clamped round the boom (the sensor's own height hs)
    const sensor = (key, name, s, geo, mat, hs) => { const [grp, z] = station(s); const r = grp === inb ? 0.04 : 0.035; add(grp, `${name.split(' (')[0]} clamp`, new T.CylinderGeometry(r + 0.012, r + 0.012, 0.05, 16).rotateX(Math.PI / 2), M.alu, [0, 0, z]); add(grp, `${name.split(' (')[0]} bracket`, new T.BoxGeometry(0.05, 0.05, 0.04), M.alu, [0, r + 0.03, z]); add(grp, name, geo, mat, [0, r + 0.05 + hs / 2, z]); anchor(key, grp, 0, r + 0.1, z) }
    sensor('ibs', 'MAG-IBS (inboard fluxgate)', 1.3, new T.BoxGeometry(0.08, 0.08, 0.1), M.boxLight, 0.08)
    sensor('scm', 'RPW-SCM (search coil)', 2.4, new T.CylinderGeometry(0.04, 0.04, 0.2, 14).rotateX(Math.PI / 2), M.box, 0.08)
    sensor('obs', 'MAG-OBS (outboard fluxgate)', 4.25, new T.BoxGeometry(0.08, 0.08, 0.1), M.boxLight, 0.08)
    const [tg, tz] = station(SOLO.boom.len)
    add(tg, 'SWA-EAS mount', new T.CylinderGeometry(0.05, 0.05, 0.1, 16).rotateX(Math.PI / 2), M.alu, [0, 0, tz + 0.02])
    add(tg, 'SWA-EAS (electrons, boom tip)', new T.CylinderGeometry(0.11, 0.11, 0.2, 20), M.boxLight, [0, 0, tz - 0.08])
    anchor('eas', tg, 0, 0.13, tz - 0.08)
    P.boom = { root, inb, out, dir: quat.clone() }
  }

  // ============================================================ RPW: three antennas, 1 m boom + 6.5 m stacer, in a Y
  {
    const g = G.rpw
    const th = (SOLO.rpw.theta * Math.PI) / 180
    const z = 1.65
    const defs = [
      ['ANT1', [0, SOLO.bus.h / 2 - 0.13, z], [0, 1, 0]],
      ['ANT2', [0.84, -1.09, z], [Math.sin(th), Math.cos(th), 0]],
      ['ANT3', [-0.84, -1.09, z], [-Math.sin(th), Math.cos(th), 0]],
    ]
    // each antenna: a root bracket on the bus edge, the 1 m CFRP boom (Ø 50 mm), the stacer deployment unit (Ø 100 mm,
    // MLI-wrapped) that the boom runs into, and the BeCu stacer (Ø 28 mm) with its end cap; the stacer and the cap move
    // with setRpw so the cap always sits on the stacer's end
    P.rpw = defs.map(([name, at, d]) => {
      const a = new T.Group(); a.name = `RPW ${name}`; a.position.set(...at); a.quaternion.setFromUnitVectors(Y, new T.Vector3(...d)); g.add(a)
      markPivot(a, `RPW_${name}`)
      add(a, 'RPW boom root bracket', new T.CylinderGeometry(0.05, 0.06, 0.1, 12), M.alu, [0, 0.02, 0])
      tube(a, 'RPW rigid boom (1 m)', [0, 0.06, 0], [0, SOLO.rpw.stub - 0.12, 0], 0.025, M.ti, 12)
      add(a, 'Stacer canister', new T.CylinderGeometry(0.05, 0.05, 0.16, 16), M.black, [0, SOLO.rpw.stub - 0.06, 0])
      add(a, 'Stacer canister end ring', new T.CylinderGeometry(0.03, 0.045, 0.03, 16), M.alu, [0, SOLO.rpw.stub + 0.035, 0])
      const st = add(a, 'Stacer antenna (6.5 m)', new T.CylinderGeometry(0.014, 0.014, 1, 10), M.stacer, [0, SOLO.rpw.stub + 0.5, 0])
      const tip = add(a, 'Stacer end cap', new T.SphereGeometry(0.018, 12, 8), M.stacer, [0, SOLO.rpw.stub + 1, 0])
      return { g: a, st, tip }
    })
    anchor('rpw', P.rpw[0].g, 0, SOLO.rpw.stub + 3.5, 0)
  }

  // ------------------------------------------------------------ controls
  const setWings = (deg) => { for (const w of P.wings) w.rotation.x = (-deg * Math.PI) / 180 }
  const setDoors = (map = {}) => { for (const [k, h] of Object.entries(P.doors)) h.rotation.x = (-(map[k] ?? 0) * Math.PI) / 180 }
  const setHga = (az = 0, el = 0) => { P.hga.base.rotation.y = (az * Math.PI) / 180; P.hga.el.rotation.x = (el * Math.PI) / 180 }
  const setBoom = (k = 1) => {
    // stowed: the two segments folded back along the rear panel; deployed: straight out
    P.boom.inb.quaternion.copy(P.boom.dir).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), (1 - k) * Math.PI * 0.5))
    P.boom.out.rotation.y = (1 - k) * Math.PI * 0.98
  }
  const setRpw = (k = 1) => { for (const a of P.rpw) { const L = Math.max(0.02, SOLO.rpw.stacer * k); const y0 = SOLO.rpw.stub + 0.045; a.st.scale.set(1, L, 1); a.st.position.y = y0 + L / 2; a.st.visible = k > 0.003; a.tip.position.y = y0 + L } }
  const setShieldApart = (k = 0) => { P.front.position.z = 1.3 * k; P.brackets.position.z = 0.75 * k; P.base.position.z = 0.4 * k; P.blades.position.z = 0.12 * k }
  setWings(0); setDoors({}); setHga(0, 0); setBoom(1); setRpw(1)
  finish(root, opts.finish)
  return { root, groups: G, parts: P, anchors, mat: M, setWings, setDoors, setHga, setBoom, setRpw, setShieldApart }
}
