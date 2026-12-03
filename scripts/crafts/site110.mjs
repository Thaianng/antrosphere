// Baikonur Site 110, the N1 launch complex: one pad in full (the other ~500 m away in less detail), in metres.
// Numbers: scripts/crafts/SITE110-FACTS.md ([S] sourced, [E] estimated from photos, labelled MÔ HÌNH on screen).
//  - the flat steppe, a round concrete apron (R 130 m [E]) cut by the flame pit and three exhaust channels at 120 deg
//    ("trifoil" [S]); the pit five storeys deep (22 m modelled; FAS gives 42 m at its deepest) [S/E];
//    steel gratings over the channels near the pit [S: Space Review], blown away on the wrecked pad;
//  - the launch table: a ring 12 m across outside, 9 m inside [S] on four legs down into the pit, 24 support columns
//    (footholds [S], shape [E]) leaning out from the ring to the N1's base reference ring, set between the 24 outer
//    engines (the N1's outer engines sit at 15k + 7.5 deg, the columns at 15k);
//  - the rotating service tower, 145 m [S], a lattice box on two concentric rails (outer diameter 60 m [S]), with
//    working platforms that reach the rocket ('service') or are pulled in with the tower turned away ('launch');
//  - two lightning masts per pad, 180 m [S FAS/RSW 5L; RSW history says 185];
//  - the transporter-erector's two tracks 18 m apart [S], each a pair of 1,520 mm rails on a ballast bed;
//  - floodlight masts for night launches [E: no source describes them], low concrete service buildings [E].
// States (opts.state): 'launch' (default: tower turned away, platforms in), 'service' (tower at the rocket),
// 'wrecked' (after 5L, 3 Jul 1969 [S]: soot, the gratings gone, broken footholds, the service tower blown off its rail
// and leaning, one lightning mast fallen and twisted into a spiral, wreckage across the apron and the steppe).
// opts.pad: '110P' (right/east, = 110/38: 3L, 5L) or '110L' (left/west, = 110/37: 6L, 7L) [S]; the twin pad stands
// 500 m to the west of 110P (east of 110L) when opts.twin !== false. opts.night: floodlamps lit (opts.lights adds
// SpotLights). Frame: origin on the vehicle axis at deck level, +y up, +x down range (azimuth 62.8 deg [S FACTS]),
// azimuths in this file are measured in the deck plane from +x toward +z. The N1 (buildN1) goes at anchors.vehicle.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { finish, metresTex } from './finish.mjs'
import { n1R } from './n1.mjs'

const D2R = Math.PI / 180
export const SITE110 = {
  vehY: 5.0, // the N1's y = 0 (its nozzle exits) above the deck: the base stands on a crown of columns over the pit [E]
  baseRing: { r: 7.75, y: 1.0 }, // where the footholds meet the N1: under its base plate, just inside the skirt (n1.mjs)
  apron: 130, // [E]
  pit: { r: 10.5, depth: 22, ch: { w: 16, len: 190, az: [60, 180, 300] } }, // [S] three channels; sizes [E]
  table: { rOut: 6, rIn: 4.5, feet: 24 }, // [S]
  grate: 34, // gratings out to this radius [E]
  tower: { H: 145, rIn: 16, rOut: 30, w: 22, azLaunch: 240, azService: 0 }, // H, rOut [S]; the rest [E]
  masts: { H: 180, at: [[150, 30], [150, 270]] }, // [S] height; positions [E]
  rails: { gap: 18, gauge: 1.52, az: 120, len: 900 }, // gap [S]; Soviet gauge; direction [E]
  floods: { r: 95, H: 40, az: [90, 150, 210, 345] }, // [E]
  twin: 500, // [S]
}
const S = SITE110
const V = (x, y, z) => new T.Vector3(x, y, z)
const Yax = V(0, 1, 0)
const polar = (r, az, y = 0) => V(Math.cos(az * D2R) * r, y, Math.sin(az * D2R) * r)
function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }
function canvas(n) { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = c.height = n; return c }
function texOf(c, tileM) { if (!c) return null; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return metresTex(t, tileM) }

/** steppe in summer/autumn: dry grass, bare clay, salt streaks; one 40 m tile */
function steppeTex(seed = 11) {
  const c = canvas(1024); if (!c) return null
  const g = c.getContext('2d'), r = rnd(seed)
  g.fillStyle = '#9d916f'; g.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 40; i++) { const x = r() * 1024, y = r() * 1024, rr = 40 + r() * 160; const gr = g.createRadialGradient(x, y, 0, x, y, rr); const k = r() < 0.5; gr.addColorStop(0, k ? 'rgba(186,174,140,.35)' : 'rgba(110,104,74,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) { g.save(); g.translate(ox, oy); g.fillRect(-ox, -oy, 1024, 1024); g.restore() } }
  for (let i = 0; i < 60000; i++) { const k = r(); g.fillStyle = k < 0.45 ? `rgba(112,102,72,${0.15 + 0.25 * r()})` : k < 0.85 ? `rgba(196,184,150,${0.1 + 0.2 * r()})` : `rgba(84,86,62,${0.2 + 0.2 * r()})`; g.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 1 + r() * 2) }
  return texOf(c, 90)
}
/** poured concrete apron: 6 m slabs with tar-filled joints, stains, tyre marks; soot near the pit drawn separately */
function concreteTex(seed = 5) {
  const c = canvas(1024); if (!c) return null
  const g = c.getContext('2d'), r = rnd(seed)
  g.fillStyle = '#aeaaa1'; g.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 30000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '80,78,72' : '214,210,200'},${0.04 + 0.08 * r()})`; g.fillRect(r() * 1024, r() * 1024, 2, 2) }
  for (let i = 0; i < 10; i++) { const x = r() * 1024, y = r() * 1024, rr = 30 + r() * 120; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(70,66,58,${0.12 + 0.12 * r()})`); gr.addColorStop(1, 'rgba(70,66,58,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024) }
  g.strokeStyle = 'rgba(40,38,34,.7)'; g.lineWidth = 3
  for (const p of [1.5, 512]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 1024); g.moveTo(0, p); g.lineTo(1024, p); g.stroke() }
  return texOf(c, 12)
}
/** soot: black at the centre, streaked out along the channels, ragged edge (radial texture on a disc of radius R) */
function sootTex(wrecked, seed = 3) {
  const c = canvas(1024); if (!c) return null
  const g = c.getContext('2d'), r = rnd(seed)
  g.clearRect(0, 0, 1024, 1024)
  const cx = 512
  const gr = g.createRadialGradient(cx, cx, 0, cx, cx, 512)
  gr.addColorStop(0, `rgba(20,18,16,${wrecked ? 0.95 : 0.75})`); gr.addColorStop(wrecked ? 0.55 : 0.25, `rgba(30,27,24,${wrecked ? 0.7 : 0.35})`); gr.addColorStop(1, 'rgba(30,27,24,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 2600; i++) { const a = r() * Math.PI * 2, d = Math.pow(r(), 0.6) * 500; g.fillStyle = `rgba(16,14,12,${0.05 + 0.15 * r()})`; g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cx + Math.sin(a) * d, 3 + 20 * r(), 2 + 6 * r(), a, 0, Math.PI * 2); g.fill() }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t
}

export function buildSite110(opts = {}) {
  const pad = opts.pad ?? '110P'
  const state = opts.state ?? 'launch'
  const wrecked = state === 'wrecked'
  const lod = opts.lod ?? 0 // 1 = the twin seen from 500 m: no gratings detail, no platforms
  const std = (name, color, rough, metal, kind, extra = {}) => { const m = new T.MeshStandardMaterial({ name, color, roughness: rough, metalness: metal, ...extra }); if (kind !== undefined) m.userData.kind = kind; return m }
  const st = steppeTex(), ct = concreteTex(), so = sootTex(wrecked)
  const M = {
    ground: std('Steppe ground', st ? 0xffffff : 0x9d916f, 0.97, 0, null, { map: st }),
    concrete: std('Concrete apron slab', ct ? 0xffffff : 0xaeaaa1, 0.92, 0, null, { map: ct }),
    channel: std('Flame channel concrete (scorched)', 0x55514b, 0.95, 0, null),
    soot: new T.MeshStandardMaterial({ name: 'Soot decal (plain)', color: 0xffffff, map: so, transparent: !!so, opacity: so ? 1 : 0.6, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    steel: std('Launch table steel (dark grey paint)', 0x5f6366, 0.6, 0.45, 'paint'),
    grate: std('Grating steel', 0x45484a, 0.6, 0.6, 'brushed'),
    tower: std('Service tower steel (aluminium paint)', 0xb9b8b2, 0.55, 0.4, 'paint'),
    towerDark: std('Service tower deck steel', 0x6c6f70, 0.6, 0.45, 'paint'),
    red: std('Warning paint red (tower top, masts)', 0xb03a2b, 0.6, 0.15, 'paint'),
    white: std('Warning paint white (masts)', 0xdedbd2, 0.6, 0.1, 'paint'),
    rail: std('Rail steel', 0x56585a, 0.4, 0.8, 'brushed'),
    ballast: std('Ballast bed (crushed stone ground)', 0x77736a, 1, 0, null),
    building: std('Service building concrete wall', 0xa29e94, 0.9, 0, 'paint'),
    roof: std('Building roof (tar slab)', 0x3c3a37, 0.95, 0, null),
    lampOn: new T.MeshStandardMaterial({ name: 'Floodlamp lit (emissive)', color: 0xfff3d6, emissive: 0xffe2b0, emissiveIntensity: opts.night ? 4 : 0, roughness: 0.4 }),
    burnt: std('Burnt wreckage steel', 0x2e2c2a, 0.85, 0.4, 'brushed'),
    burntWhite: std('Scorched shell panel (white paint)', 0x6f6a62, 0.85, 0.2, 'paint', { side: T.DoubleSide }),
  }
  const root = new T.Group(); root.name = `Site 110 ${pad} (${state})`
  root.userData = { units: 'metres', up: '+y', origin: 'vehicle axis at deck level', downrangeAzimuthDeg: 62.8, state, pad, facts: 'scripts/crafts/SITE110-FACTS.md', model: 'MÔ HÌNH: [E] sizes estimated from photos' }
  const anchors = {}
  const anchor = (k, p) => { const o = new T.Object3D(); o.name = 'anchor ' + k; o.position.copy(p); root.add(o); anchors[k] = o; return o }
  const add = (g, name, geo, mat, at) => { const m = new T.Mesh(geo, mat); m.name = name; if (at) m.position.set(...at); m.castShadow = m.receiveShadow = true; g.add(m); return m }
  const keep = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g }
  const merge = (gs) => mergeGeometries(gs.map((g) => keep(g.index ? g.toNonIndexed() : g)))
  const bar = (a, b, s) => { const d = b.clone().sub(a); const g = new T.BoxGeometry(s, d.length(), s); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Yax, d.clone().normalize())); g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); return g }
  const tube = (a, b, r, sides = 8) => { const d = b.clone().sub(a); const g = new T.CylinderGeometry(r, r, d.length(), sides, 1, false); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Yax, d.clone().normalize())); g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); return g }
  const R = rnd(pad === '110P' ? 17 : 29)
  const P = S.pit, w2 = P.ch.w / 2

  // ---- ground: the steppe (a disc 12 km across, top at y = -0.05) and the apron (3 slabs between the channels)
  if (opts.ground !== false) add(root, 'Steppe ground', new T.CylinderGeometry(opts.groundR ?? 6000, opts.groundR ?? 6000, 0.2, 128).translate(0, -0.15, 0), M.ground)
  {
    const gs = []
    const ai = Math.asin(w2 / P.r) / D2R, ao = Math.asin(w2 / S.apron) / D2R
    for (let i = 0; i < 3; i++) {
      const a0 = P.ch.az[i], a1 = P.ch.az[(i + 1) % 3] + (i === 2 ? 360 : 0)
      const sh = new T.Shape()
      const pts = []
      for (let k = 0; k <= 8; k++) pts.push(polar(P.r, a0 + ai + (a1 - a0 - 2 * ai) * k / 8))
      for (let k = 0; k <= 48; k++) pts.push(polar(S.apron, a1 - ao - (a1 - a0 - 2 * ao) * k / 48))
      pts.forEach((p, k) => (k ? sh.lineTo(p.x, -p.z) : sh.moveTo(p.x, -p.z)))
      gs.push(new T.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(0, -0.4, 0))
    }
    add(root, 'Concrete apron slab', merge(gs), M.concrete)
    add(root, 'Soot decal (plain)', new T.CircleGeometry(wrecked ? 95 : 55, 96).rotateX(-Math.PI / 2).translate(0, 0.012, 0), M.soot)
  }
  // ---- the pit and the three channels: walls between the channel mouths, a floor, sloping channel floors, side walls
  {
    const walls = [], floors = []
    const ai = Math.asin(w2 / P.r)
    for (let i = 0; i < 3; i++) {
      const a0 = P.ch.az[i] * D2R + ai, a1 = P.ch.az[(i + 1) % 3] * D2R + (i === 2 ? Math.PI * 2 : 0) - ai
      // CylinderGeometry's theta runs from +z toward +x; ours from +x toward +z: theta = PI/2 - az
      walls.push(new T.CylinderGeometry(P.r, P.r, P.depth, 12, 1, true, Math.PI / 2 - a1, a1 - a0).translate(0, -P.depth / 2, 0))
    }
    floors.push(new T.CircleGeometry(P.r + 0.5, 48).rotateX(-Math.PI / 2).translate(0, -P.depth, 0))
    const s0 = Math.sqrt(P.r * P.r - w2 * w2), L = P.ch.len
    for (const az of P.ch.az) {
      const q = new T.Quaternion().setFromAxisAngle(Yax, -az * D2R)
      const yAt = (s) => -P.depth * (1 - Math.min(1, Math.max(0, (s - s0) / (L - s0))))
      // floor: a strip from the pit to grade
      const f = new T.PlaneGeometry(L - s0 + 1, P.ch.w + 0.6, 24, 1).rotateX(-Math.PI / 2)
      const p = f.attributes.position
      for (let k = 0; k < p.count; k++) { const s = p.getX(k) + (L + s0) / 2 - 0.5; p.setXYZ(k, s, yAt(s), p.getZ(k)) }
      f.computeVertexNormals(); f.applyQuaternion(q); floors.push(f)
      // side walls: quads from grade down to the floor, both sides
      for (const sd of [-1, 1]) {
        const wg = new T.PlaneGeometry(L - s0, 1, 24, 1)
        const wp = wg.attributes.position
        for (let k = 0; k < wp.count; k++) { const s = wp.getX(k) + (L + s0) / 2, top = wp.getY(k) > 0; wp.setXYZ(k, s, top ? 0 : yAt(s) - 0.3, sd * w2) }
        wg.computeVertexNormals(); wg.applyQuaternion(q); walls.push(wg)
      }
    }
    const wm = M.channel.clone(); wm.side = T.DoubleSide; wm.name = 'Flame pit wall concrete (scorched)'
    add(root, 'Flame pit wall concrete (scorched)', merge(walls), wm)
    add(root, 'Flame channel concrete (scorched)', merge(floors), M.channel)
    anchor('pit', polar(P.r * 0.5, 0, -10))
  }
  // ---- gratings over the channels near the pit (cross bars on two runners resting on the wall tops) [S; layout E]
  const s0 = Math.sqrt(P.r * P.r - w2 * w2)
  if (!lod) {
    const gs = []
    for (const az of P.ch.az) {
      const q = new T.Quaternion().setFromAxisAngle(Yax, -az * D2R)
      const parts = []
      for (const sd of [-1, 1]) parts.push(new T.BoxGeometry(S.grate - s0, 0.3, 0.3).translate((S.grate + s0) / 2, -0.15, sd * (w2 - 0.15)))
      if (!wrecked) for (let s = s0 + 0.6; s < S.grate; s += 0.45) parts.push(new T.BoxGeometry(0.2, 0.22, P.ch.w - 0.6).translate(s, -0.11, 0))
      for (const g of parts) { g.applyQuaternion(q); gs.push(g) }
    }
    add(root, 'Grating steel', merge(gs), M.grate)
  }
  // ---- the launch table: ring (Ø 12 / 9 m) on four legs into the pit, 24 footholds out to the N1's base ring
  const tbl = new T.Group(); tbl.name = 'Launch table'; root.add(tbl)
  {
    const Tb = S.table, ring = []
    ring.push(new T.CylinderGeometry(Tb.rOut, Tb.rOut, 1.5, 96, 1, true).translate(0, -0.75, 0), new T.CylinderGeometry(Tb.rIn, Tb.rIn, 1.5, 96, 1, true).translate(0, -0.75, 0))
    ring.push(new T.RingGeometry(Tb.rIn, Tb.rOut, 96).rotateX(-Math.PI / 2), new T.RingGeometry(Tb.rIn, Tb.rOut, 96).rotateX(Math.PI / 2).translate(0, -1.5, 0))
    const legs = []
    for (const a of [30, 150, 270]) legs.push(tube(polar(Tb.rOut - 0.6, a, -1.5), polar(P.r - 0.8, a, -P.depth), 0.7, 10))
    for (const a of [90, 210, 330]) legs.push(tube(polar(Tb.rIn + 0.6, a, -1.5), polar(Tb.rIn + 0.6, a, -P.depth), 0.6, 10))
    add(tbl, 'Launch table ring steel (dark grey paint)', merge(ring), M.steel)
    add(tbl, 'Launch table leg steel (dark grey paint)', merge(legs), M.steel)
    // footholds: 24 columns at 15k deg (between the outer engines, at 15k + 7.5) on radial beams from the ring, each
    // braced back to the ring, a shoe on top under the N1's base plate [S count; shape E]
    const yTop = S.vehY + S.baseRing.y, rc = S.baseRing.r, feet = [], bent = []
    for (let k = 0; k < Tb.feet; k++) {
      const a = 15 * k
      const g = [new T.BoxGeometry(rc + 0.6 - (Tb.rOut - 0.5), 0.6, 0.5).translate((rc + 0.6 + Tb.rOut - 0.5) / 2, -0.3, 0).rotateY(-a * D2R)]
      if (wrecked && R() < 0.35) { feet.push(...g); continue } // column torn off, the beam stays
      const lean = wrecked && R() < 0.5
      const top = lean ? polar(rc + 2.2, a + 5, yTop - 1.6) : polar(rc, a, yTop - 0.3)
      g.push(bar(polar(rc, a, 0), top, 0.42), bar(polar(Tb.rOut - 0.3, a, 0), polar(rc, a, 2.6).lerp(top, lean ? 0.3 : 0), 0.24))
      g.push(new T.BoxGeometry(0.8, 0.3, 0.6).rotateY(-a * D2R).translate(top.x, top.y + 0.15, top.z))
      ;(lean ? bent : feet).push(...g)
    }
    add(tbl, 'Foothold steel (dark grey paint)', merge(feet), M.steel)
    if (bent.length) add(tbl, 'Burnt wreckage steel (bent footholds)', merge(bent), M.burnt)
  }
  anchor('vehicle', V(0, S.vehY, 0))
  anchor('table', polar(S.table.rOut + 1, 100, 0.5))
  // ---- circular rails for the service tower (on the apron; across the gratings)
  const Tw = S.tower
  {
    const gs = []
    for (const r of [Tw.rIn, Tw.rOut]) for (const d of [-S.rails.gauge / 2, S.rails.gauge / 2]) gs.push(new T.TorusGeometry(r + d, 0.08, 6, 256).rotateX(Math.PI / 2).translate(0, 0.08, 0))
    add(root, 'Rail steel (tower track)', merge(gs), M.rail)
  }
  // ---- the service tower: a lattice box between the rails, platforms toward the rocket, a crane on top
  const towerAz = opts.towerAz ?? (state === 'service' ? Tw.azService : Tw.azLaunch)
  const tw = new T.Group(); tw.name = 'Service tower (145 m)'; root.add(tw)
  {
    const d = Tw.rOut - Tw.rIn, H = Tw.H, w = Tw.w, x0 = Tw.rIn, x1 = Tw.rOut
    const legs = [], br = [], decks = [], bog = [], topRed = []
    const cols = [[x0, -w / 2], [x0, 0], [x0, w / 2], [x1, -w / 2], [x1, 0], [x1, w / 2]]
    const yb = 1.6 // the lattice starts on the bogies
    for (const [x, z] of cols) legs.push(new T.BoxGeometry(0.9, H - yb, 0.9).translate(x, yb + (H - yb) / 2, z))
    const step = 7
    for (let y = yb; y < H - 1; y += step) {
      const y1 = Math.min(H, y + step)
      // horizontals round the perimeter and across
      for (const x of [x0, x1]) br.push(bar(V(x, y1, -w / 2), V(x, y1, w / 2), 0.35))
      for (const z of [-w / 2, 0, w / 2]) br.push(bar(V(x0, y1, z), V(x1, y1, z), 0.35))
      // X braces on the four outer faces (the inner face, toward the rocket, is left open for the platforms)
      for (const [a, b] of [[V(x1, y, -w / 2), V(x1, y1, 0)], [V(x1, y1, -w / 2), V(x1, y, 0)], [V(x1, y, 0), V(x1, y1, w / 2)], [V(x1, y1, 0), V(x1, y, w / 2)]]) br.push(bar(a, b, 0.25))
      for (const z of [-w / 2, w / 2]) br.push(bar(V(x0, y, z), V(x1, y1, z), 0.25), bar(V(x0, y1, z), V(x1, y, z), 0.25))
    }
    // bogies: four trucks riding the two rails, joined by girders the legs stand on
    for (const x of [x0, x1]) for (const z of [-w / 2 + 2, w / 2 - 2]) bog.push(new T.BoxGeometry(3.2, 1.2, 5).translate(x, 0.16 + 0.6, z))
    for (const x of [x0, x1]) bog.push(new T.BoxGeometry(1.4, 0.4, w + 1).translate(x, 1.36 + 0.2, 0))
    for (const z of [-w / 2, 0, w / 2]) bog.push(new T.BoxGeometry(d + 1.4, 0.4, 1.2).translate((x0 + x1) / 2, 1.56 + 0.2, z))
    // working platforms: decks inside the tower, cantilevered out to the rocket when servicing [levels E]
    const levels = [14, 26, 33, 46, 52, 63, 70, 79, 88, 97, 106]
    for (const y of levels) {
      decks.push(new T.BoxGeometry(d, 0.5, w).translate((x0 + x1) / 2, y, 0))
      if (state === 'service' && !lod) {
        const rr = n1R(y - S.vehY) + 0.5
        decks.push(new T.BoxGeometry(x0 - rr + 0.2, 0.5, 8).translate((x0 + rr) / 2 - 0.1, y, 0))
        for (const sd of [-1, 1]) decks.push(bar(V(rr + 0.3, y + 0.25, sd * 3.8), V(x0, y + 1.25, sd * 3.8), 0.12)) // rails
        for (const sd of [-1, 1]) decks.push(bar(V(x0, y - 4, sd * 3.6), V(rr + 1, y - 0.25, sd * 3.6), 0.3)) // knee braces
      }
    }
    // the top: a cabin and a jib crane, red/white
    topRed.push(new T.BoxGeometry(d, 6, w).translate((x0 + x1) / 2, H + 3, 0))
    topRed.push(new T.BoxGeometry(24, 1.6, 1.6).translate(x0 - 6, H + 7, 0), new T.BoxGeometry(2, 3, 2).translate(x0 + 3, H + 7.5, 0))
    add(tw, 'Service tower steel (aluminium paint)', merge([...legs, ...br]), wrecked ? M.burnt : M.tower)
    add(tw, 'Service tower deck steel', merge(decks), M.towerDark)
    add(tw, 'Tower bogie steel', merge(bog), M.towerDark)
    add(tw, 'Warning paint red (tower top, masts)', merge(topRed), M.red)
    tw.rotation.y = -towerAz * D2R
    if (wrecked) {
      // blown off its rail [S Vick, uncertain]: pushed out 3 m and leaning 3 deg outward about its outer foot
      const pv = new T.Group(); pv.name = 'Service tower (off its rail)'; root.add(pv)
      root.remove(tw); pv.add(tw)
      const foot = polar(Tw.rOut + 3, towerAz)
      pv.position.copy(foot)
      tw.position.copy(polar(-Tw.rOut, towerAz)) // so the tower stands 3 m further out than on its rail
      const axis = polar(1, towerAz + 90)
      pv.quaternion.setFromAxisAngle(axis, 3 * D2R)
      // its bogies now rest on the apron beside the rail: drop the whole thing onto y = 0 at the outer foot
      pv.position.y = -0.16
    }
    anchor('tower', polar((x0 + x1) / 2, towerAz, 90))
  }
  // ---- lightning masts, 180 m, red/white bands; on the wrecked pad the first one lies twisted on the steppe
  {
    const bandsR = [], bandsW = [], tips = []
    S.masts.at.forEach(([r, az], i) => {
      const p = polar(r, az)
      if (wrecked && i === 0) {
        // a 22 m stump, and the rest fallen toward the pad, twisted into a spiral [S RSW 5L, WP]
        for (let b = 0; b < 2; b++) (b % 2 ? bandsR : bandsW).push(new T.CylinderGeometry(2.0 - 0.1 * b, 2.2 - 0.1 * b, 11, 10).translate(p.x, 5.5 + 11 * b - 0.05, p.z))
        const dir = p.clone().negate().normalize(), side = V(-dir.z, 0, dir.x), pts = []
        for (let k = 0; k <= 60; k++) {
          const s = k / 60, along = 6 + s * 140, coil = s * s * 4.5 * Math.PI, rad = 2 + 16 * s * s
          pts.push(p.clone().add(dir.clone().multiplyScalar(along + Math.cos(coil) * rad * 0.5)).add(side.clone().multiplyScalar(Math.sin(coil) * rad)).setY(1.3 - 0.05))
        }
        pts[0].setY(1.3); pts.unshift(p.clone().setY(22))
        const curve = new T.CatmullRomCurve3(pts)
        tips.push(new T.TubeGeometry(curve, 240, 1.3, 8, false))
        return
      }
      const H = S.masts.H, n = 9
      for (let b = 0; b < n; b++) { const r0 = 2.2 - (1.7 * b) / n, r1 = 2.2 - (1.7 * (b + 1)) / n; (b % 2 ? bandsR : bandsW).push(new T.CylinderGeometry(r1, r0, H / n, 10).translate(p.x, (b + 0.5) * (H / n) - 0.05, p.z)) }
      tips.push(new T.CylinderGeometry(0.05, 0.3, 12, 6).translate(p.x, H + 6 - 0.05, p.z))
      if (!anchors.mast) anchor('mast', p.clone().setY(150))
    })
    add(root, 'Warning paint red (masts)', merge(bandsR), M.red)
    add(root, 'Warning paint white (masts)', merge(bandsW), M.white)
    add(root, wrecked ? 'Burnt wreckage steel (fallen mast)' : 'Mast tip steel', merge(tips), wrecked ? M.burnt : M.rail)
    if (wrecked) anchor('fallenMast', polar(S.masts.at[0][0] - 60, S.masts.at[0][1], 4))
  }
  // ---- the erector's two tracks (18 m apart), Soviet gauge, on ballast beds, from the table out across the steppe
  {
    const rails = [], bed = [], q = new T.Quaternion().setFromAxisAngle(Yax, -S.rails.az * D2R)
    const r0 = S.table.rOut + 6, L = S.rails.len
    for (const s of [-1, 1]) {
      bed.push(new T.BoxGeometry(L, 0.1, 4).translate(r0 + L / 2, -0.05 + 0.001, s * S.rails.gap / 2).applyQuaternion(q))
      for (const g of [-1, 1]) rails.push(new T.BoxGeometry(L, 0.16, 0.08).translate(r0 + L / 2, 0.08 + 0.001, s * S.rails.gap / 2 + g * S.rails.gauge / 2).applyQuaternion(q))
    }
    add(root, 'Ballast bed (crushed stone ground)', merge(bed), M.ballast)
    add(root, 'Rail steel (erector tracks)', merge(rails), M.rail)
    anchor('rails', polar(80, S.rails.az, 2))
  }
  // ---- floodlight masts (night launches): a lattice-free steel pole, a lamp bank of 3 x 4 lamps facing the pad [E]
  const lampPos = []
  {
    const poles = [], heads = [], lamps = []
    for (const az of S.floods.az) {
      const p = polar(S.floods.r, az), H = S.floods.H
      poles.push(new T.CylinderGeometry(0.35, 0.6, H, 10).translate(p.x, H / 2 - 0.05, p.z), new T.CylinderGeometry(1.4, 1.6, 0.6, 12).translate(p.x, 0.25, p.z))
      const f = p.clone().negate().normalize(), sd = V(-f.z, 0, f.x)
      const c = p.clone().setY(H + 2).add(f.clone().multiplyScalar(0.9))
      const yaw = Math.atan2(f.x, f.z)
      heads.push(new T.BoxGeometry(6, 4.2, 0.6).rotateX(0.25).rotateY(yaw).translate(c.x, c.y, c.z), new T.BoxGeometry(0.8, 2.4, 0.8).translate(p.x, H + 0.9, p.z))
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const at = c.clone().add(sd.clone().multiplyScalar(-2.1 + 1.4 * i)).add(V(0, -1.3 + 1.3 * j, 0)).add(f.clone().multiplyScalar(0.36 - 0.3 * (j - 1) * 0.25))
        lamps.push(new T.CylinderGeometry(0.45, 0.45, 0.14, 14).rotateX(Math.PI / 2 - 0.25).rotateY(yaw).translate(at.x, at.y, at.z))
      }
      lampPos.push(c.clone().add(f.clone().multiplyScalar(1.2)))
    }
    add(root, 'Floodlight pole steel', merge(poles), M.towerDark)
    add(root, 'Floodlight head steel', merge(heads), M.towerDark)
    add(root, 'Floodlamp lit (emissive)', merge(lamps), M.lampOn)
  }
  // ---- service buildings on the edge of the apron and beyond (low concrete blocks) [E]
  {
    const walls = [], roofs = []
    for (const [r, az, w, d, h] of [[150, 200, 30, 12, 6], [175, 220, 18, 10, 4], [160, 335, 24, 14, 7], [220, 100, 40, 16, 8]]) {
      const p = polar(r, az), yaw = -az * D2R
      walls.push(new T.BoxGeometry(d, h, w).rotateY(yaw).translate(p.x, h / 2 - 0.05, p.z))
      roofs.push(new T.BoxGeometry(d + 0.4, 0.3, w + 0.4).rotateY(yaw).translate(p.x, h + 0.1, p.z))
    }
    add(root, 'Service building concrete wall', merge(walls), M.building)
    add(root, 'Building roof (tar slab)', merge(roofs), M.roof)
  }
  // ---- the wreck: crumpled shell panels, broken spheres, NK-15 bells, concrete chunks (sitting on the ground)
  if (wrecked) {
    const panels = [], steel = [], chunks = []
    const rest = (g, r) => { g.computeBoundingBox(); const top = r < S.apron ? 0 : -0.05; g.translate(0, top - g.boundingBox.min.y, 0); return g }
    const crumple = (geo, k) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + k * Math.sin(3.1 * y + 1.7 * z), y + k * Math.sin(2.3 * x + 4.1 * z), z + k * Math.sin(3.7 * x + 2.9 * y)) } geo.computeVertexNormals(); return geo }
    for (let i = 0; i < 70; i++) {
      const r = 14 + Math.pow(R(), 1.6) * 320, az = R() * 360, p = polar(r, az)
      const kind = R()
      if (kind < 0.55) {
        const s = 1.5 + R() * 5
        const g = crumple(new T.PlaneGeometry(s, s * (0.4 + R() * 0.6), 8, 6), 0.15 + R() * 0.35).rotateX(-Math.PI / 2 + (R() - 0.5) * 0.5).rotateY(R() * 6.3)
        panels.push(rest(g, r).translate(p.x, 0, p.z))
      } else if (kind < 0.75) {
        const rr = 2 + R() * 4
        const g = crumple(new T.SphereGeometry(rr, 16, 10, 0, Math.PI * (0.4 + R() * 0.6), 0, Math.PI * (0.3 + R() * 0.4)), 0.2).rotateX(R() * 6.3).rotateZ(R() * 6.3)
        panels.push(rest(g, r).translate(p.x, 0, p.z))
      } else if (kind < 0.88) {
        const prof = [[0.15, 0], [0.22, 0.3], [0.4, 1.0], [0.6, 1.8], [0.75, 2.6]].map(([a, b]) => new T.Vector2(a, b))
        const g = crumple(new T.LatheGeometry(prof, 20), 0.06).rotateX(Math.PI / 2 + (R() - 0.5) * 0.4).rotateY(R() * 6.3)
        steel.push(rest(g, r).translate(p.x, 0, p.z))
      } else if (r < S.apron) {
        const g = new T.BoxGeometry(1 + R() * 3, 0.4, 1 + R() * 2).rotateX((R() - 0.5) * 0.5).rotateZ((R() - 0.5) * 0.5).rotateY(R() * 6.3)
        chunks.push(rest(g, r).translate(p.x, 0, p.z))
      }
    }
    // bent grating bars tossed onto the apron
    for (let i = 0; i < 14; i++) { const p = polar(36 + R() * 50, R() * 360); steel.push(rest(new T.BoxGeometry(P.ch.w * (0.3 + R() * 0.5), 0.22, 0.12).rotateZ((R() - 0.5) * 0.2).rotateY(R() * 6.3), 0).translate(p.x, 0, p.z)) }
    add(root, 'Scorched shell panel (white paint)', merge(panels), M.burntWhite)
    add(root, 'Burnt wreckage steel', merge(steel), M.burnt)
    if (chunks.length) add(root, 'Broken concrete apron slab', merge(chunks), M.concrete)
    add(root, 'Soot decal (plain) on the steppe', new T.CircleGeometry(260, 96).rotateX(-Math.PI / 2).translate(0, -0.05 + 0.012, 0), M.soot)
    anchor('wreck', polar(40, 160, 1.5))
  }
  finish(root, opts.finish)
  // ---- the twin pad, 500 m away (the other side of the pair), at less detail [S 500 m; layout mirrored E]
  if (opts.twin !== false) {
    const tw2 = buildSite110({ pad: pad === '110P' ? '110L' : '110P', state: opts.twinState ?? 'launch', twin: false, ground: false, lod: 1, night: opts.night, finish: opts.finish })
    // +x is azimuth 62.8 deg; west is 270 - 62.8 = 207.2 deg from +x toward +z, east is 27.2
    tw2.root.position.copy(polar(S.twin, pad === '110P' ? 207.2 : 27.2))
    tw2.root.name = 'Twin pad ' + tw2.root.userData.pad
    root.add(tw2.root)
    anchors.twin = tw2.root
  }
  if (opts.lights && opts.night) for (const p of lampPos) {
    const s = new T.SpotLight(0xffe6c0, 3e5, 600, 0.42, 0.6, 1.6); s.name = 'Floodlight'
    s.position.copy(p); s.target.position.set(0, 40, 0); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.camera.near = 2
    root.add(s, s.target)
  }
  return { root, anchors, mat: M, SITE: S, state, pad, lamps: lampPos }
}

// named variants for scripts/export-glb.mjs (it calls builders with no arguments); the ground is 3 km across for export
export const buildSite110Launch = () => buildSite110({ state: 'launch', groundR: 1500 })
export const buildSite110Service = () => buildSite110({ state: 'service', groundR: 1500 })
export const buildSite110Night = () => buildSite110({ state: 'launch', night: true, groundR: 1500 })
export const buildSite110Wrecked = () => buildSite110({ state: 'wrecked', groundR: 1500 })
export const buildSite110L = () => buildSite110({ pad: '110L', state: 'launch', twinState: 'wrecked', groundR: 1500 })
