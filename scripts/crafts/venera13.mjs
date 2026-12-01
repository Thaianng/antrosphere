// Venera 13 (4V-1M No. 760, 1981-82): the lander, its 2.4 m entry sphere and the flyby bus, shared by Antrosphere and the
// teardown page (browser-safe: three.js only). Numbers: teardown/venera13-shared/FACTS.md. Metres.
// Lander frame (FACTS 0a, a MODEL convention): origin on the ground at the centre of the landing ring, +y up the axis
// (ring -> pressure sphere -> drag plate -> antenna cylinder), +x camera 1's window, -x camera 2's; the drill and the
// twin thermal pipes on +z, the PrOP-V arm on -z.
// Sizes (Venera 9 values that carried over, FACTS 0b): lander 2.0 m tall; titanium sphere 0.80 m + 12 cm insulation
// (1.04 m outside); drag plate 2.1 m; cylinder on top 0.80 x 0.40 m with the helical antenna; camera windows 0.9 m up.
// MODEL (drawn, labelled on the page): the landing ring's diameter (1.2 m: NTRS's reverse-engineered 1.8 m cannot fit
// inside the 2.4 m entry sphere together with the 2.1 m drag plate [D]) and section, the 18 struts' layout, the
// sphere's height (bottom at 0.6 m), the drill and penetrometer arms, the azimuths of everything round the axis.
// The entry sphere: 2.4 m, two hemispheres split horizontally (MODEL), dark shutters. The bus: a 1.1 m cylinder,
// 2.8 m long with a toroidal instrument ring, two 1.25 x 2.1 m wings, the 1.6 m dish, the KTDU-425A at the bottom.
import * as T from 'three'
import { finish, paintPanelTex, markPivot, markCutaway } from './finish.mjs'

export const V13 = {
  ring: { R: 0.5, r: 0.1, y: 0.12 }, // MODEL: 1.2 m outside, the most that fits in the 2.4 m sphere with the 2.1 m plate
  sphere: { rTi: 0.4, rOut: 0.52, cy: 1.12 },
  plate: { R: 1.05, rIn: 0.42, y: 1.6 },
  cyl: { r: 0.4, y0: 1.6, y1: 2.0 },
  camY: 0.9,
  entry: { R: 1.2, cy: 1.15 },
  bus: { r: 0.55, len: 2.8, wingW: 1.25, wingL: 2.1, hga: 1.6 },
  massLander: 760,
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
/** the landing ring's perforated skin: bright metal with rows of round holes (alpha) */
function perforated() {
  const col = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#c9ccd0'; g.fillRect(0, 0, w, h)
    const r = rng(5)
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '80,80,84'},${0.04 + 0.06 * r()})`; g.fillRect(r() * w, r() * h, 20 + r() * 60, 1 + r() * 2) }
  }, true, [8, 1])
  const alpha = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#000'
    for (let y = 16; y < h; y += 24) for (let x = 12 + ((y / 24) % 2) * 12; x < w; x += 24) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill() }
  }, false, [8, 1])
  return { col, alpha }
}
/** the entry sphere: an ablative dark finish below, white-grey paint above with dark shutters */
function entryMap() {
  return canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, '#d9d8d2'); gr.addColorStop(0.5, '#cfcdc6'); gr.addColorStop(0.52, '#4a3f36'); gr.addColorStop(1, '#2d2722')
    g.fillStyle = gr; g.fillRect(0, 0, w, h)
    const r = rng(13)
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + 0.04 * r()})`; g.fillRect(r() * w, r() * h, 4 + r() * 30, 2 + r() * 8) }
    g.strokeStyle = 'rgba(40,40,40,.45)'; g.lineWidth = 2
    for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo((i * w) / 12, 0); g.lineTo((i * w) / 12, h / 2); g.stroke() }
  }, true, [1, 1])
}
/** solar wing: dark cells in strings (1970s Soviet silicon) */
function cellMap() {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#1a2335'; g.fillRect(0, 0, w, h)
    for (let y = 2; y < h; y += 14) for (let x = 2; x < w; x += 14) { g.fillStyle = '#23345a'; g.fillRect(x, y, 12, 12); g.fillStyle = 'rgba(160,180,220,.14)'; g.fillRect(x, y + 5, 12, 1) }
    g.fillStyle = '#8a8f96'
    for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h)
  }, true, [1, 1])
}

export const V13_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const perf = perforated()
  return {
    ring: std('Landing ring (perforated metal)', 0xffffff, 0.38, 0.85, { map: perf.col, alphaMap: perf.alpha, alphaTest: 0.5, side: T.DoubleSide }),
    ringInner: std('Landing ring inner wall', 0x7b7f84, 0.5, 0.7, { side: T.DoubleSide }),
    teeth: std('Sawtooth crown', 0xb9bdc2, 0.35, 0.85, { side: T.DoubleSide }),
    strut: std('Strut (titanium)', 0x9ea3a8, 0.4, 0.85),
    // the thin titanium skin over the 12 cm insulation: matte light-grey sheet in gores (8 round x 4 high, ~0.4 m),
    // flush fastener rows along the joints (museum hardware); relief as paint (soft orange-peel), never crumpled foil
    skin: ((t) => std('Sphere skin (thin titanium over insulation)', t ? 0xffffff : 0xbfc1bf, 0.62, 0.3, { map: t, userData: { kind: 'paint' } }))(paintPanelTex({ base: '#bfc1bf', panelW: 0.41, panelH: 0.41, seam: 0.4, rivets: true, rivetPitch: 0.04, grime: 0.12, streaks: 0, tone: 0.02, stagger: false, seed: 31, tileM: 0.82 })),
    ti: std('Titanium pressure hull', 0x8d9298, 0.35, 0.9, { side: T.DoubleSide }),
    foam: std('Insulation (KG-25 foam + PTKV-260)', 0xd8cfb8, 0.95, 0.0, { side: T.DoubleSide, userData: { kind: 'paint' } }),
    inner: std('Inner lining (fibreglass + foil)', 0xc9b77a, 0.6, 0.4, { side: T.DoubleSide }),
    salt: std('Lithium nitrate heat sink', 0xe8ecef, 0.3, 0.0),
    box: std('Electronics', 0x3c4046, 0.55, 0.4),
    boxG: std('Electronics (green)', 0x4f6b4a, 0.6, 0.2),
    plate: std('Drag plate (titanium)', 0xbfc3c7, 0.32, 0.88, { side: T.DoubleSide }),
    cyl: std('Antenna cylinder', 0xd5d6d2, 0.55, 0.3, { side: T.DoubleSide }),
    helix: std('Helical antenna', 0xc89a52, 0.35, 0.9),
    quartz: new T.MeshPhysicalMaterial({ name: 'Quartz window (10 mm)', color: 0xd8f0ff, roughness: 0.05, metalness: 0, transmission: 0.6, transparent: true, opacity: 0.6, side: T.DoubleSide }),
    cap: std('Lens cap', 0xd0d2d4, 0.4, 0.8, { side: T.DoubleSide }),
    lens: std('Optics', 0x0c1016, 0.08, 0.6),
    pipe: std('Thermal pipe', 0xa9adb2, 0.35, 0.85),
    red: std('Groza-2 loop (red)', 0xb3261e, 0.5, 0.1),
    chartG: std('Colour chart grey', 0x8a8a8a, 0.6, 0), chartR: std('Colour chart red', 0xb8261c, 0.6, 0), chartGr: std('Colour chart green', 0x2f8a3a, 0.6, 0), chartB: std('Colour chart blue', 0x2546a8, 0.6, 0),
    drill: std('Drill (GZU VB02)', 0x8c8f94, 0.35, 0.85),
    entry: std('Entry sphere', 0xffffff, 0.7, 0.1, { map: entryMap(), side: T.DoubleSide }),
    entryIn: std('Entry sphere inside', 0x8e8a80, 0.8, 0.2, { side: T.DoubleSide }),
    shutter: std('Thermal shutter', 0x2a2c30, 0.4, 0.6),
    busPaint: ((t) => std('Bus (light grey paint)', t ? 0xffffff : 0xc7cac6, 0.55, 0.25, { side: T.DoubleSide, map: t }))(paintPanelTex({ base: '#c7cac6', panelW: 0.5, panelH: 0.5, seam: 0.35, rivetPitch: 0.035, grime: 0.2, streaks: 0, seed: 13, tileM: 1.0 })),
    // the propellant tank block and its lower dome are welded tanks (two circumferential welds, two long ones), not
    // riveted panels; the N2 bottles are plain painted spheres
    busTank: ((t) => std('Bus tank block (light grey paint, welded)', t ? 0xffffff : 0xc7cac6, 0.55, 0.25, { side: T.DoubleSide, map: t }))(paintPanelTex({ base: '#c7cac6', panelW: 1.73, panelH: 0.84, seam: 0.3, rivets: false, grime: 0.15, streaks: 0, tone: 0.015, stagger: false, seed: 17, tileM: 1.73 })),
    bottle: std('N2 bottle (light grey paint)', 0xc7cac6, 0.5, 0.25),
    busTorus: std('Instrument ring (pressurised, painted)', 0xb2b6b2, 0.5, 0.4, { userData: { kind: 'paint' } }),
    mli: std('Bus MLI (dark)', 0x2b2d31, 0.85, 0.05, { side: T.DoubleSide }),
    cells: std('Solar cells', 0xffffff, 0.3, 0.5, { map: cellMap() }),
    panelBack: std('Panel back', 0x8a8e92, 0.5, 0.6, { side: T.DoubleSide }),
    dish: std('HGA dish (white)', 0xeceae4, 0.5, 0.1, { side: T.DoubleSide }),
    blue: std('Astro-sensor (light blue)', 0x8db7d6, 0.5, 0.2),
    nozzle: std('KTDU nozzle', 0x5f5a55, 0.45, 0.8, { side: T.DoubleSide }),
    chute: std('Parachute (canopy)', 0xf1eee6, 0.9, 0, { side: T.DoubleSide }),
    line: new T.LineBasicMaterial({ color: 0x8a8578 }),
  }
}

/**
 * returns {root, groups:{lander, entryTop, entryBot, bus, chute}, parts, anchors, mat,
 *          setCaps(k), setDrill(k), setArm(k), setChart(k), setEntry(open), setChute(k, kind)}
 */
export function buildVenera13(opts = {}) {
  const M = opts.mat ?? V13_MAT()
  const root = new T.Group(); root.name = 'Venera 13'
  const G = {}
  for (const k of ['lander', 'entryTop', 'entryBot', 'bus', 'chute']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 8) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const P = {}

  // ============================================================ the lander
  {
    const g = G.lander
    const { R, r, y } = V13.ring
    // the landing ring: a torus with a perforated outer skin and a plain inner wall
    add(g, 'Landing ring: perforated crush torus', new T.TorusGeometry(R, r, 20, 96).rotateX(Math.PI / 2), M.ring, [0, y, 0])
    add(g, 'Landing ring: inner wall', new T.TorusGeometry(R, r * 0.9, 12, 96).rotateX(Math.PI / 2), M.ringInner, [0, y, 0])
    // sawtooth crowns round the outer edge (new on Venera 13/14)
    {
      const n = 54
      const pos = []
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.5) / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2
        const ro = R + r * 0.95
        const p = (a, rr, yy) => [Math.cos(a) * rr, yy, Math.sin(a) * rr]
        pos.push(...p(a0, ro, y + 0.02), ...p(a2, ro, y + 0.02), ...p(a1, ro + 0.03, y + 0.065))
      }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals()
      add(g, 'Sawtooth crowns (anti-spin)', geo, M.teeth)
    }
    anchor('ring', g, R + r, y + 0.05, 0.3)
    anchor('teeth', g, -(R + r + 0.04), y + 0.08, 0.2)
    // 18 struts from the ring up to the sphere's lower half (MODEL layout: pairs leaning in a zig-zag)
    const { cy, rOut, rTi } = V13.sphere
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      const b = a + (i % 2 ? 0.35 : -0.35)
      tube(g, 'Shock strut', [Math.cos(a) * R * 0.97, y + r * 0.6, Math.sin(a) * R * 0.97], [Math.cos(b) * rOut * 0.78, cy - rOut * 0.62, Math.sin(b) * rOut * 0.78], 0.018, M.strut, 6)
    }
    anchor('struts', g, R * 0.6, 0.45, R * 0.4)
    // the insulated sphere (outer skin), in two halves so the section can open it; the Ti hull, insulation, lining
    const sph = new T.Group(); sph.name = 'Pressure sphere'; sph.position.set(0, cy, 0); g.add(sph)
    P.sphere = sph
    add(sph, 'Sphere skin (titanium over 12 cm insulation)', new T.SphereGeometry(rOut, 64, 32), M.skin)
    // everything under the skin is cutaway-only (seen in the section views)
    markCutaway(add(sph, 'Insulation (12 cm)', new T.SphereGeometry(rOut - 0.01, 48, 24), M.foam))
    markCutaway(add(sph, 'Titanium pressure hull (0.80 m)', new T.SphereGeometry(rTi, 48, 24), M.ti))
    markCutaway(add(sph, 'Inner lining', new T.SphereGeometry(rTi - 0.012, 40, 20), M.inner))
    // inside: decks of electronics, the heat-sink tank, the fan
    markCutaway(add(sph, 'Instrument deck', new T.CylinderGeometry(rTi * 0.92, rTi * 0.92, 0.02, 32), M.box, [0, 0.0, 0]))
    for (const [x, yy, z, w, h, d, m] of [[0.12, 0.12, 0.1, 0.2, 0.18, 0.18, M.box], [-0.14, 0.12, 0.05, 0.18, 0.2, 0.2, M.boxG], [0.02, 0.12, -0.18, 0.26, 0.16, 0.14, M.box], [0.1, -0.14, -0.08, 0.22, 0.2, 0.2, M.boxG], [-0.12, -0.14, 0.1, 0.2, 0.18, 0.2, M.box]])
      markCutaway(add(sph, 'Electronics unit', new T.BoxGeometry(w, h, d), m, [x, yy, z]))
    markCutaway(add(sph, 'Heat sink: lithium nitrate trihydrate (melts at 30 °C)', new T.CylinderGeometry(0.12, 0.12, 0.16, 24), M.salt, [0, 0.26, 0]))
    markCutaway(add(sph, 'Circulating fan', new T.CylinderGeometry(0.06, 0.06, 0.04, 16), M.box, [0, -0.26, 0]))
    anchor('hull', sph, rOut * 0.7, 0.2, rOut * 0.6)
    anchor('inside', sph, 0.1, 0.05, 0.2)
    anchor('heatsink', sph, 0, 0.32, 0.1)
    // camera windows: a quartz cylinder + its cap on +x and -x at 0.9 m; the periscope inside
    P.caps = []
    for (const s of [1, -1]) {
      const cx = s * (rOut * Math.cos(Math.asin((cy - V13.camY) / rOut)) + 0.02)
      add(g, 'Camera mount', new T.BoxGeometry(0.12, 0.14, 0.16), M.skin, [cx - s * 0.04, V13.camY, 0])
      add(g, 'Quartz pressure window (10 mm)', new T.CylinderGeometry(0.045, 0.045, 0.1, 24), M.quartz, [cx + s * 0.04, V13.camY, 0])
      markCutaway(add(g, 'Periscope', new T.CylinderGeometry(0.02, 0.02, 0.3, 10).rotateZ(Math.PI / 2), M.lens, [cx - s * 0.18, V13.camY, 0]))
      const cap = new T.Group(); cap.name = `Lens cap ${s > 0 ? 1 : 2}`; cap.position.set(cx + s * 0.04, V13.camY, 0); g.add(cap); markPivot(cap, `lens_cap_${s > 0 ? 1 : 2}`)
      add(cap, 'Lens cap (pyro-ejected)', new T.CylinderGeometry(0.06, 0.06, 0.12, 24, 1, true), M.cap)
      add(cap, 'Lens cap top', new T.CircleGeometry(0.06, 24).rotateX(-Math.PI / 2), M.cap, [0, 0.06, 0])
      P.caps.push({ g: cap, s, home: cap.position.clone() })
      anchor(s > 0 ? 'cam1' : 'cam2', g, cx + s * 0.06, V13.camY + 0.03, 0)
    }
    // the drag plate: a 2.1 m ring "like the brim of a hat", slightly coned, ribbed underneath
    const { R: pR, rIn, y: py } = V13.plate
    {
      const pts = [new T.Vector2(rIn, 0.04), new T.Vector2(pR, -0.06), new T.Vector2(pR, -0.075), new T.Vector2(rIn, 0.02)]
      add(g, 'Drag plate 2.1 m (titanium)', new T.LatheGeometry(pts, 96), M.plate, [0, py, 0])
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2
        tube(g, 'Drag plate rib', [Math.cos(a) * rIn, py - 0.01, Math.sin(a) * rIn], [Math.cos(a) * pR * 0.98, py - 0.08, Math.sin(a) * pR * 0.98], 0.01, M.strut, 6)
      }
      // spectrometer light pipes' receivers on the plate (above and below)
      add(g, 'Spectrometer receiver', new T.CylinderGeometry(0.03, 0.03, 0.04, 12), M.lens, [0.75, py + 0.0, 0.3])
    }
    anchor('plate', g, -pR * 0.8, py - 0.02, pR * 0.45)
    // the cylinder on top: parachute container + the meter-band helical antenna wound on it
    const { r: cr, y0, y1 } = V13.cyl
    add(g, 'Parachute container / antenna cylinder', new T.CylinderGeometry(cr, cr, y1 - y0, 48, 1, true), M.cyl, [0, (y0 + y1) / 2, 0])
    // the lid the pilot chute pulls off (pivot at the lid plane)
    const lid = new T.Group(); lid.name = 'Parachute lid'; lid.position.set(0, y1, 0); g.add(lid); markPivot(lid, 'parachute_lid')
    add(lid, 'Cylinder lid', new T.CircleGeometry(cr, 48).rotateX(-Math.PI / 2), M.cyl)
    {
      const pts = []
      const turns = 5
      for (let i = 0; i <= 400; i++) { const u = i / 400; const a = u * turns * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a) * (cr + 0.012), y0 + 0.03 + u * (y1 - y0 - 0.06), Math.sin(a) * (cr + 0.012))) }
      add(g, 'Helical antenna (meter band)', new T.TubeGeometry(new T.CatmullRomCurve3(pts), 400, 0.008, 6), M.helix)
    }
    anchor('cyl', g, cr, (y0 + y1) / 2 + 0.05, 0.1)
    // the twin thermal-control pipes on +z (from the sphere's top to the plate edge, cut at separation)
    for (const dx of [-0.06, 0.06]) tube(g, 'Thermal-control pipe', [dx, cy + 0.3, rOut * 0.55], [dx, py + 0.02, 0.55], 0.018, M.pipe, 8)
    anchor('pipes', g, 0.06, cy + 0.42, 0.55)
    // the drill (GZU VB02) on the ring under the pipes (+z), its telescoping head lowers to the ground
    const dr = new T.Group(); dr.name = 'GZU VB02 drill'; dr.position.set(0, y + 0.15, R - 0.08); g.add(dr)
    add(dr, 'Drill housing', new T.BoxGeometry(0.18, 0.3, 0.16), M.drill, [0, 0.12, 0])
    add(dr, 'Sample transfer tube', new T.CylinderGeometry(0.015, 0.015, 0.6, 8), M.pipe, [0, 0.5, -0.25]).rotation.x = 0.5
    const head = new T.Group(); head.name = 'Drill head'; head.position.set(0, -0.02, 0.09); dr.add(head); markPivot(head, 'drill_head')
    add(head, 'Drill head (telescoping)', new T.CylinderGeometry(0.025, 0.018, 0.2, 12), M.drill, [0, -0.1, 0])
    P.drill = head
    anchor('drill', dr, 0.09, 0.1, 0.1)
    // PrOP-V penetrometer: a spring arm on -z that swings down to the ground (MODEL ~0.6 m)
    const arm = new T.Group(); arm.name = 'PrOP-V arm'; arm.position.set(0, y + 0.12, -(R + r * 0.3)); g.add(arm); markPivot(arm, 'propv_arm', null, [1, 0, 0])
    add(arm, 'PrOP-V hinge', new T.CylinderGeometry(0.03, 0.03, 0.1, 10).rotateZ(Math.PI / 2), M.drill)
    tube(arm, 'PrOP-V arm (MODEL 0.6 m)', [0, 0, 0], [0, 0, -0.6], 0.015, M.strut, 6)
    add(arm, 'PrOP-V stamp (vane)', new T.BoxGeometry(0.08, 0.005, 0.08), M.drill, [0, -0.01, -0.6])
    add(arm, 'PrOP-V stamp (vane)', new T.BoxGeometry(0.005, 0.08, 0.08), M.drill, [0, 0.0, -0.6])
    P.arm = arm
    anchor('arm', arm, 0, 0.02, -0.4)
    // colour chart on the ring (grey, red, green, blue), on the camera-1 side
    const ch = new T.Group(); ch.name = 'Colour chart'; ch.position.set(R * 0.92, y + 0.12, -0.35); g.add(ch)
    ;[M.chartG, M.chartR, M.chartGr, M.chartB].forEach((m, i) => add(ch, 'Colour chart panel', new T.PlaneGeometry(0.06, 0.06), m, [0, 0, i * 0.065]).rotation.set(-Math.PI / 2, 0, 0))
    P.chart = ch
    anchor('chart', ch, 0, 0.03, 0.1)
    // Groza-2 loop antenna: a red disc on a shock absorber
    add(g, 'Groza-2 loop antenna (25 cm)', new T.CylinderGeometry(0.125, 0.125, 0.015, 32), M.red, [-R * 0.62, 0.45, -R * 0.55]).rotation.set(0.3, 0.7, 1.2)
    anchor('groza', g, -R * 0.62, 0.5, -R * 0.55)
  }

  // ============================================================ the entry sphere (two hemispheres)
  {
    const { R, cy } = V13.entry
    for (const [k, top] of [['entryTop', true], ['entryBot', false]]) {
      const g = G[k]
      const th0 = top ? 0 : Math.PI / 2, th1 = Math.PI / 2
      add(g, top ? 'Entry sphere upper hemisphere' : 'Entry sphere lower hemisphere (heat shield)', new T.SphereGeometry(R, 64, 32, 0, Math.PI * 2, th0, th1), M.entry, [0, cy, 0])
      add(g, 'Entry sphere inner wall', new T.SphereGeometry(R - 0.04, 48, 24, 0, Math.PI * 2, th0, th1), M.entryIn, [0, cy, 0])
      add(g, 'Split ring', new T.TorusGeometry(R, 0.025, 8, 96).rotateX(Math.PI / 2), M.strut, [0, cy, 0])
    }
    // the dark thermal shutters on the upper hemisphere
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const el = 0.45
      const m = add(G.entryTop, 'Thermal shutter', new T.BoxGeometry(0.34, 0.24, 0.02), M.shutter, [Math.cos(a) * Math.cos(el) * (R + 0.01), cy + Math.sin(el) * (R + 0.01), Math.sin(a) * Math.cos(el) * (R + 0.01)])
      m.lookAt(0, cy, 0)
    }
    anchor('entry', G.entryTop, R * 0.75, cy + R * 0.55, R * 0.3)
    anchor('heatshield', G.entryBot, -R * 0.7, cy - R * 0.6, R * 0.3)
  }

  // ============================================================ the parachutes (stowed by default)
  {
    const g = G.chute
    const mk = (name, area, len) => {
      const cg = new T.Group(); cg.name = name; g.add(cg); markPivot(cg, name.startsWith('Brake') ? 'brake_chute' : 'withdrawal_chute')
      const Rc = Math.sqrt(area / Math.PI)
      add(cg, `${name} canopy`, new T.SphereGeometry(Rc, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), M.chute, [0, len, 0])
      const pts = []
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const rr = Rc * Math.sin(Math.PI * 0.42); pts.push(new T.Vector3(0, 0, 0), new T.Vector3(Math.cos(a) * rr, len + Rc * Math.cos(Math.PI * 0.42), Math.sin(a) * rr)) }
      const l = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), M.line); l.name = `${name} lines`; cg.add(l)
      cg.visible = false
      return cg
    }
    P.chutes = { brake: mk('Brake chute (24 m²)', 24, 9), pilot: mk('Withdrawal chute (6 m²)', 6, 5) }
  }

  // ============================================================ the bus (flies by at 36,000 km)
  {
    const g = G.bus
    const { r, len, wingW, wingL, hga } = V13.bus
    const y0 = -len // the bus hangs below the entry sphere's adapter at y = 0 (stack frame)
    add(g, 'Bus: propellant tank block', new T.CylinderGeometry(r, r, len * 0.6, 40), M.busTank, [0, y0 + len * 0.55, 0])
    add(g, 'Toroidal instrument compartment', new T.TorusGeometry(r + 0.18, 0.2, 16, 48).rotateX(Math.PI / 2), M.busTorus, [0, y0 + len * 0.35, 0])
    add(g, 'Bus MLI band', new T.CylinderGeometry(r + 0.01, r + 0.01, len * 0.25, 40, 1, true), M.mli, [0, y0 + len * 0.72, 0])
    // the adapter cone: from the tank block's top up to where the entry sphere's surface is 0.6 m off the axis
    const yTank = y0 + len * 0.85, yAd = V13.entry.cy - Math.sqrt(V13.entry.R ** 2 - 0.36)
    add(g, 'Adapter to the entry sphere', new T.CylinderGeometry(0.6, r + 0.01, yAd - yTank, 32, 1, true), M.busPaint, [0, (yAd + yTank) / 2, 0])
    // KTDU-425A on the lower dome
    add(g, 'KTDU-425A nozzle', new T.CylinderGeometry(0.12, 0.3, 0.5, 32, 1, true), M.nozzle, [0, y0 - 0.05, 0])
    add(g, 'Lower dome', new T.SphereGeometry(r, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.busTank, [0, y0 + len * 0.25, 0])
    const exit = new T.Object3D(); exit.position.set(0, y0 - 0.3, 0); g.add(exit); P.busExit = exit
    anchor('engine', g, 0.2, y0 - 0.1, 0.2)
    // two wings (cells on +z face), relay helices on their backs, micro-thrusters at the tips
    P.wings = [1, -1].map((s) => {
      const w = new T.Group(); w.name = 'Solar wing'; w.position.set(s * (r + 0.2), y0 + len * 0.55, 0); g.add(w); markPivot(w, `solar_wing_${s > 0 ? '+x' : '-x'}`)
      tube(w, 'Wing boom', [0, 0, 0], [s * 0.3, 0, 0], 0.025, M.strut, 8)
      add(w, 'Solar panel 1.25 × 2.1 m', new T.PlaneGeometry(wingL, wingW), M.cells, [s * (0.3 + wingL / 2), 0, 0.01])
      add(w, 'Panel back', new T.PlaneGeometry(wingL, wingW).rotateY(Math.PI), M.panelBack, [s * (0.3 + wingL / 2), 0, -0.01])
      add(w, 'Relay helix (meter band, on the back)', new T.CylinderGeometry(0.05, 0.05, 0.5, 12).rotateX(Math.PI / 2), M.helix, [s * (0.3 + wingL * 0.6), 0, -0.27])
      add(w, 'Micro-thruster block', new T.BoxGeometry(0.06, 0.08, 0.06), M.box, [s * (0.3 + wingL), 0, 0])
      return w
    })
    anchor('wing', P.wings[0], 0.3 + wingL * 0.7, 0.3, 0.02)
    // the 1.6 m dish on a mast, and the astro-sensors (light blue)
    const dg = new T.Group(); dg.name = 'HGA'; dg.position.set(0, y0 + len * 0.82, -(r + 0.1)); g.add(dg)
    tube(dg, 'HGA mast', [0, 0, 0], [0, 0, -0.5], 0.03, M.strut, 8)
    const R = hga / 2
    const pts = []; for (let i = 0; i <= 16; i++) { const rr = (R * i) / 16; pts.push(new T.Vector2(rr, (rr * rr) / (4 * 0.6))) }
    const dish = add(dg, 'HGA 1.6 m', new T.LatheGeometry(pts, 48), M.dish, [0, 0, -0.5])
    dish.rotation.x = -Math.PI / 2
    anchor('hga', dg, 0, R * 0.8, -0.6)
    for (const a of [0.8, 2.2]) add(g, 'Astro-sensor', new T.BoxGeometry(0.12, 0.16, 0.12), M.blue, [Math.cos(a) * (r + 0.05), y0 + len * 0.82, Math.sin(a) * (r + 0.05)])
    // the three N2 bottles hang under the toroidal compartment
    for (const a of [3.6, 4.4, 5.2]) add(g, 'N₂ tank (350 atm)', new T.SphereGeometry(0.14, 20, 10), M.bottle, [Math.cos(a) * (r + 0.18), y0 + len * 0.35 - 0.33, Math.sin(a) * (r + 0.18)])
  }

  // separation planes for the export: the hemispheres split at the entry sphere's equator, the SA leaves the bus at the
  // adapter's top ring, the lander drops out of the lower hemisphere from its own ground plane
  markPivot(G.entryTop, 'entry_upper_hemisphere', [0, V13.entry.cy, 0])
  markPivot(G.entryBot, 'entry_lower_hemisphere', [0, V13.entry.cy, 0])
  markPivot(G.bus, 'bus_separation', [0, V13.entry.cy - Math.sqrt(V13.entry.R ** 2 - 0.36), 0])
  markPivot(G.lander, 'lander_release', [0, 0, 0])

  // ------------------------------------------------------------ controls
  const setCaps = (k = 0) => {
    // pyro-ejected: thrown outward and down, tumbling, landing ~0.5-1 m out (one bounce drawn)
    for (const c of P.caps) {
      const u = Math.min(1, Math.max(0, k))
      const fly = Math.min(1, u / 0.6)
      const x = c.home.x + c.s * (0.15 + 0.7 * fly)
      const yy = c.home.y + 0.5 * fly * (1 - fly) * 2 - (c.home.y - 0.05) * fly * fly
      c.g.position.set(x, Math.max(0.05, yy), c.home.z + 0.2 * fly * c.s)
      c.g.rotation.set(fly * 4 * c.s, 0, fly * 2.5)
    }
  }
  const setDrill = (k = 0) => { P.drill.position.y = -0.02 - 0.17 * Math.min(1, Math.max(0, k)) }
  // stowed (k = 0): the arm stands up against the lander; deployed (k = 1): swung down flat onto the ground outward
  const setArm = (k = 0) => { P.arm.rotation.x = (1 - Math.min(1, Math.max(0, k))) * 1.45 + 0.08 * k }
  const setChart = (k = 0) => { P.chart.visible = k > 0.01 }
  const setEntry = (open = 0) => {
    // open: 0 closed round the lander, 1 apart (the upper half pulled up and away, the lower dropped)
    G.entryTop.position.set(0.6 * open, 3.2 * open, 0); G.entryTop.rotation.z = 0.4 * open
    G.entryBot.position.set(-0.2 * open, -2.6 * open, 0)
  }
  const setChute = (k = 0, kind = 'brake') => {
    for (const [n, c] of Object.entries(P.chutes)) { c.visible = n === kind && k > 0.01; c.scale.setScalar(Math.max(0.01, k)) ; c.position.y = V13.cyl.y1 }
  }
  setCaps(0); setDrill(0); setArm(0); setChart(1); setEntry(0); setChute(0)
  finish(root, opts.finish)
  return { root, groups: G, parts: P, anchors, mat: M, setCaps, setDrill, setArm, setChart, setEntry, setChute }
}
