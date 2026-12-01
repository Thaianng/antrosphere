// Apollo command and service module, Block II: CSM-107 "Columbia" as flown on Apollo 11 (July 1969), for the CDKG-05 film
// (GLB close-ups in Unreal) and the teardown pages (browser-safe: three.js only). Metres. Numbers and tags:
// scripts/crafts/APOLLO-CSM-FACTS.md ([S] sourced, [D] derived, [E] estimated / read off photos, [M] MODEL).
// Frame (as apollo1.mjs): origin on the axis at the CM aft heat shield's lowest point; +y = CM +X (toward the apex);
// +z = the side (crew) hatch; +x = the crew's right. phi (lathe convention): x = r sin phi, z = r cos phi.
//  CM: the Block II outer mould line: the aft heat shield a spherical cap (R 4.694 m) blending through a 0.196 m toroidal
//    shoulder into the 33 deg cone, Ø 3.912 m [S]; Avcoat on the aft shield; the crew compartment and forward heat shields
//    covered in aluminised polyimide tape (mirror finish) [S]; the forward heat shield round the docking tunnel
//    (jettisoned before the parachutes) [S]; docking ring with 12 capture latches [S], the probe (removable, extends);
//    the one-piece unified crew hatch, opening outward [S], 0.86 x 0.74 m [S]; five windows [S]; 12 RCS engines (10 aft,
//    2 forward) [S]; inside (cutaway): three couches, the main display console with the DSKY (dsky.mjs).
//  SM: 3.94 m cylinder + 0.58 m fairing [D], Ø 3.912 [S]; 7.49 m with the SPS nozzle [S]; six sectors 50/70/60/50/70/60 deg
//    [S]; 8 EPS radiators in the fairing [S]; two ECS radiators (2.8 m2 each) on sectors 2-3 and 5-6, lower half [S];
//    4 RCS quads (4 x R-4D, 0.67 x 0.82 m panels) [S] 7.25 deg off the axes [E]; VHF scimitars above the ECS radiators
//    [S]; the AJ10-137 SPS on a two-axis gimbal, nozzle 3.882 m long, exit Ø 2.501 m [S]; the S-band high-gain antenna
//    (four 0.79 m dishes round a 0.28 m square reflector) [S] on its boom at the aft end; no SIM bay (Apollo 11) [S].
// Pivots (GLB "pivot_<name>"): stage_SM (CM/SM separation plane), crew_hatch, forward_heat_shield, docking_ring,
//   docking_probe (remove) > probe_extend (slide +y), sps_gimbal_pitch > sps_gimbal_yaw, hga_deploy > hga_yaw > hga_pitch,
//   BPC (opts.bpc only).
// buildApolloCSM(opts) -> {root, groups, parts, anchors, mat, setHatch, setProbe, setHGA, setGimbal, setForwardShield,
//   dsky}. opts: hatch (0..1 open, 0), probe (0 retracted .. 1 extended, or false = removed; 0), hga (0 stowed .. 1
//   deployed, 1), hgaYaw / hgaPitch (deg, 0), gimbal ([pitch, yaw] deg), forwardShield (true), bpc (false), interior
//   (true), dsky (DSKY opts for the console DSKY), finish.
// buildApolloCSMDockedLM(opts) -> the same CSM, probe retracted, with buildLM() hard-docked on the ring (LM upside down).
import * as T from 'three'
import { finish, markPivot, markCutaway, pivot, metresTex, paintPanelTex } from './finish.mjs'
import { tilePair, tileTextures, OWN_RELIEF, applyOwnRelief, drawText } from './mercury.mjs'
import { buildDSKY } from './dsky.mjs'
import { buildLM, LM } from './apollo-lm.mjs'

const D2R = Math.PI / 180, TAU = Math.PI * 2
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)
const hasDOM = () => typeof document !== 'undefined'
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647)
const P = (r, phi, y) => new T.Vector3(r * Math.sin(phi), y, r * Math.cos(phi))

export const CSM = {
  cm: {
    Rs: 4.694, rc: 0.196, R: 1.956, cone: 33, // aft shield sphere, shoulder torus, max radius (Ø 3.912), cone half-angle [S]
    yC: 2.53, // top of the 33 deg cone = base of the forward heat shield [E]
    fwd: [[0.711, 2.53], [0.60, 2.70], [0.475, 2.84]], // forward heat shield (quadratic Bezier) [E]
    tunnel: { rIn: 0.405, rOut: 0.47, y0: 2.53, y1: 3.05 }, // [E] (0.81 m hatchway as the LM's [S])
    ring: { y0: 3.05, y1: 3.23, r: 0.50 }, // docking ring; top = 3.23 m CM height (10 ft 7 in) [S/D]
    probeTip: 3.48, probeStroke: 0.25, // 3.48 m with the probe [S]; stroke [E]
    t: 0.17, // shell to cabin wall [E]
  },
  hatch: { w: 0.86, h: 0.74, yMid: 1.42 }, // 34 x 29 in [S], height on the cone [E]
  sm: { top: -0.06, bot: -4.00, R: 1.956, fairTop: 0.52 }, // [D]
  sps: { gimbal: -2.95, top: -3.08, chamberEnd: -3.45, rCh: 0.22, throat: -3.62, rT: 0.158, joint: -4.15, rJ: 0.387, ti: 1.0, exit: -6.97, rE: 1.2505 },
  sectors: [[-20, 30], [30, 100], [100, 160], [160, 210], [210, 280], [280, 340]], // 50/70/60/50/70/60 [S], phase [M]
  quads: { az: [7.25, 97.25, 187.25, 277.25], y: -1.0, w: 0.67, h: 0.82 }, // panel size [S], place [E]
  ecs: { az: [100, 280], y: -2.85, h: 1.6, w: 1.75 }, // 2.8 m2 each [S], lower half [S], shape [E]
  eps: { n: 8, y0: 0.0, y1: 0.45, w: 0.62 }, // 8 in the fairing [S], size [E]
  hga: { az: 210, r: 1.70, boom: 1.25, dish: 0.79, horn: 0.28 }, // dishes [S], boom [E]
}
const C = CSM.cm
const tan = Math.tan(C.cone * D2R)
// the outer mould line: sphere -> torus -> cone -> forward heat shield
const SH = (() => {
  const rcC = C.R - C.rc
  const yc = C.Rs - Math.sqrt((C.Rs - C.rc) ** 2 - rcC ** 2)
  const d = new T.Vector2(rcC, yc - C.Rs).normalize()
  const A = new T.Vector2(rcC + C.rc * d.x, yc + C.rc * d.y) // sphere/torus tangent
  const B = new T.Vector2(rcC + C.rc * Math.cos(C.cone * D2R), yc + C.rc * Math.sin(C.cone * D2R)) // torus/cone tangent
  return { rcC, yc, A, B }
})()
export const cmR = (y) => {
  if (y <= SH.A.y) return Math.sqrt(Math.max(0, C.Rs * C.Rs - (C.Rs - y) ** 2))
  if (y <= SH.B.y) return SH.rcC + Math.sqrt(Math.max(0, C.rc * C.rc - (y - SH.yc) ** 2))
  if (y <= C.yC) return SH.B.x - (y - SH.B.y) * tan
  // forward heat shield: invert the Bezier in y (monotonic)
  const [p0, p1, p2] = C.fwd
  let lo = 0, hi = 1
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; const yy = (1 - m) ** 2 * p0[1] + 2 * m * (1 - m) * p1[1] + m * m * p2[1]; if (yy < y) lo = m; else hi = m }
  const u = (lo + hi) / 2
  return (1 - u) ** 2 * p0[0] + 2 * u * (1 - u) * p1[0] + u * u * p2[0]
}
/** outward unit normal (r, y) of the CM surface at height y */
const cmN = (y, e = 0.002) => new T.Vector2(1, -(cmR(y + e) - cmR(y - e)) / (2 * e)).normalize()
const nrm3 = (y, phi) => { const n = cmN(y); return new T.Vector3(n.x * Math.sin(phi), n.y, n.x * Math.cos(phi)) }

// ------------------------------------------------------------ textures
function cnv(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }
function dataTex(c, tile) { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; return metresTex(t, tile) }
/** colour + height + metalness + roughness drawn together in one tile (tw x th metres); k = px per metre */
function skinSet(W, H, tw, th, draw) {
  if (!hasDOM()) return { map: null, normal: null, metal: null, rough: null }
  const mc = cnv(W, H), rc = cnv(W, H)
  const m = mc.getContext('2d'), r = rc.getContext('2d')
  const pair = tilePair(W, H, (g, h) => draw(g, h, m, r, W, H, { u: W / tw, v: H / th }))
  const tt = tileTextures(pair, tw, th, 0.0006)
  return { map: tt.map, normal: tt.normal, metal: dataTex(mc, [tw, th]), rough: dataTex(rc, [tw, th]) }
}
function uvTex(W, H, draw) {
  if (!hasDOM()) return null
  const c = cnv(W, H); draw(c.getContext('2d'), W, H)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  return t
}

let TEX = null
export const CSM_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}, kind) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    if (kind !== undefined) m.userData.kind = kind
    return m
  }
  const withMaps = (name, set, fallback, roughness, metalness, kind, extra = {}) => {
    const m = std(name, set.map ? 0xffffff : fallback, roughness, metalness, { map: set.map, metalnessMap: set.metal, roughnessMap: set.rough, ...extra }, kind)
    if (set.normal) OWN_RELIEF.set(m, set.normal)
    return m
  }
  const X = (TEX ??= (() => {
    // ---- the CM tape: 0.1 m strips of aluminised polyimide laid along the meridians [E width], overlapping edges,
    //      a few butt joints, handling smudges and soft wrinkles; mirror metal with a per-strip roughness
    const tape = skinSet(1024, 2048, 0.6, 1.2, (g, h, m, r, W, H, k) => {
      const R = rng(107)
      g.fillStyle = '#cfd2d5'; g.fillRect(0, 0, W, H)
      m.fillStyle = '#fff'; m.fillRect(0, 0, W, H)
      r.fillStyle = 'rgb(40,40,40)'; r.fillRect(0, 0, W, H)
      const sw = 0.1 * k.u
      for (let i = 0; i < 6; i++) {
        const x0 = i * sw
        const t = 0.94 + 0.1 * R()
        g.fillStyle = `rgb(${207 * t | 0},${210 * t | 0},${214 * t | 0})`; g.fillRect(x0, 0, sw, H)
        // the strip's own sheen: a slow wash along it
        const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(255,255,255,${0.05 * R()})`); gr.addColorStop(0.5, `rgba(60,64,70,${0.06 * R()})`); gr.addColorStop(1, `rgba(255,255,255,${0.05 * R()})`)
        g.fillStyle = gr; g.fillRect(x0, 0, sw, H)
        const rough = 22 + R() * 34
        r.fillStyle = `rgb(${rough | 0},${rough | 0},${rough | 0})`; r.fillRect(x0, 0, sw, H)
        // overlap edge: a raised lip, a fine dark line and a bright edge
        h.fillStyle = 'rgb(150,150,150)'; h.fillRect(x0, 0, 4, H)
        g.fillStyle = 'rgba(70,74,80,0.55)'; g.fillRect(x0, 0, 1.5, H)
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x0 + 2, 0, 1.2, H)
        // butt joints across the strip
        for (let j = 0; j < 1 + (R() < 0.5); j++) {
          const y = R() * H
          g.fillStyle = 'rgba(60,64,70,0.5)'; g.fillRect(x0, y, sw, 1.5)
          h.fillStyle = 'rgb(145,145,145)'; h.fillRect(x0, y - 1, sw, 4)
        }
      }
      // wrinkles: soft long creases, mostly across the strips
      h.filter = 'blur(3px)'; g.filter = 'blur(1px)'
      for (let i = 0; i < 70; i++) {
        const x = R() * W, y = R() * H, a = (R() - 0.5) * 1.2 + (R() < 0.7 ? 0 : Math.PI / 2), L = 20 + R() * 90
        const dx = Math.cos(a) * L, dy = Math.sin(a) * L
        for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) {
          g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - dx + ox, y - dy + oy); g.lineTo(x + dx + ox, y + dy + oy); g.stroke()
          g.strokeStyle = 'rgba(40,44,50,0.10)'; g.beginPath(); g.moveTo(x - dx + ox + 2, y - dy + oy + 2); g.lineTo(x + dx + ox + 2, y + dy + oy + 2); g.stroke()
          h.strokeStyle = 'rgba(190,190,190,0.6)'; h.lineWidth = 5; h.beginPath(); h.moveTo(x - dx + ox, y - dy + oy); h.lineTo(x + dx + ox, y + dy + oy); h.stroke()
        }
      }
      h.filter = 'none'; g.filter = 'none'
      // smudges (handling, outgassing): rougher, slightly darker
      for (let i = 0; i < 10; i++) {
        const x0 = R() * W, y0 = R() * H, rr = 60 + R() * 160, al = 0.04 + 0.05 * R()
        for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) {
          const x = x0 + ox, y = y0 + oy
          if (x + rr < 0 || x - rr > W || y + rr < 0 || y - rr > H) continue
          const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(120,116,108,${al})`); gr.addColorStop(1, 'rgba(120,116,108,0)')
          g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr)
          const gq = r.createRadialGradient(x, y, 0, x, y, rr); gq.addColorStop(0, 'rgba(90,90,90,0.25)'); gq.addColorStop(1, 'rgba(90,90,90,0)')
          r.fillStyle = gq; r.fillRect(x - rr, y - rr, 2 * rr, 2 * rr)
        }
      }
    })
    const P2 = (o) => paintPanelTex({ size: 1024, ...o })
    const avcoat = P2({ base: '#9a8e7c', panelW: 0.5, panelH: 0.5, seam: 0.25, rivets: false, grime: 0.45, tone: 0.04, stagger: false, seed: 31, tileM: 2 })
    const sm = P2({ size: 1024, base: '#d3d6d9', panelW: 1.03, panelH: 1.31, seam: 0.5, rivets: true, rivetPitch: 0.045, grime: 0.18, streaks: 0.12, tone: 0.03, seed: 32, tileM: 2.06 })
    const ecs = P2({ base: '#eeefee', panelW: 0.11, panelH: 1.6, seam: 0.45, rivets: false, grime: 0.08, tone: 0.012, stagger: false, seed: 33, tileM: 1.6 })
    const eps = P2({ base: '#ecedec', panelW: 0.052, panelH: 0.45, seam: 0.55, rivets: false, grime: 0.08, tone: 0.01, stagger: false, seed: 34, tileM: 0.45 })
    const shieldSM = P2({ base: '#3b3a38', panelW: 0.6, panelH: 0.6, seam: 0.4, rivets: true, rivetPitch: 0.05, grime: 0.4, tone: 0.05, seed: 35, tileM: 1.2 })
    // the SPS extension: columbium with its dark silicide coat (radial bands), titanium below eps 40 [E]
    const cb = skinSet(1024, 1024, 1.0, 1.0, (g, h, m, r, W, H) => {
      const R = rng(71)
      g.fillStyle = '#4a4540'; g.fillRect(0, 0, W, H); m.fillStyle = 'rgb(150,150,150)'; m.fillRect(0, 0, W, H); r.fillStyle = 'rgb(165,165,165)'; r.fillRect(0, 0, W, H)
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '120,110,100' : '20,18,16'},${0.04 + 0.06 * R()})`; g.fillRect(R() * W, R() * H, 2 + R() * 8, 40 + R() * 300) }
      for (let y = 0; y < H; y += H / 8) { g.fillStyle = 'rgba(25,22,20,0.4)'; g.fillRect(0, y, W, 3); h.fillStyle = 'rgb(110,110,110)'; h.fillRect(0, y, W, 3) }
    })
    const ti = skinSet(1024, 1024, 1.0, 1.0, (g, h, m, r, W, H) => {
      const R = rng(72)
      g.fillStyle = '#8b8b88'; g.fillRect(0, 0, W, H); m.fillStyle = 'rgb(235,235,235)'; m.fillRect(0, 0, W, H); r.fillStyle = 'rgb(105,105,105)'; r.fillRect(0, 0, W, H)
      for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '200,196,186' : '60,58,54'},${0.03 + 0.05 * R()})`; g.fillRect(R() * W, R() * H, 1 + R() * 3, 60 + R() * 400) }
      for (let i = 0; i < 30; i++) { const x = R() * W, y = R() * H, rr = 30 + R() * 120; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(120,96,140,${0.05 * R()})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr) }
    })
    // switch-panel faces for the console (uv0 decal)
    const panel = uvTex(2048, 512, (g, w, h) => {
      const R = rng(9)
      g.fillStyle = '#454a50'; g.fillRect(0, 0, w, h)
      g.strokeStyle = '#2c3035'; g.lineWidth = 4
      for (let i = 0; i < 7; i++) g.strokeRect(8 + i * 291, 8, 283, h - 16)
      for (let i = 0; i < 640; i++) {
        const x = 24 + R() * (w - 48), y = 24 + R() * (h - 48)
        if (x > w * 0.43 && x < w * 0.57) continue // the DSKY sits here
        const q = R()
        if (q < 0.12) { g.fillStyle = '#e8e6df'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.fillStyle = '#1d2126'; g.beginPath(); g.arc(x, y, 12.5, 0, 7); g.fill(); g.strokeStyle = '#f2f0ea'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y - 7); g.stroke() }
        else if (q < 0.2) { g.fillStyle = '#1b1e22'; g.fillRect(x - 10, y - 10, 20, 20); g.fillStyle = R() < 0.5 ? '#d9d6cf' : '#b3a77a'; g.fillRect(x - 7, y - 4, 14, 8) }
        else { g.fillStyle = '#d9d6cf'; g.fillRect(x - 2.5, y - 9, 5, 12); g.fillStyle = '#9da2a8'; g.fillRect(x - 6, y + 3, 12, 4); g.fillStyle = 'rgba(240,240,235,0.8)'; g.font = '9px Arial'; g.fillText('ON', x - 6, y - 12) }
      }
    })
    return { tape, avcoat, sm, ecs, eps, shieldSM, cb, ti, panel }
  })())
  return {
    tape: withMaps('CM aluminised polyimide tape (over Avcoat)', X.tape, 0xcfd2d5, X.tape.map ? 1.0 : 0.18, 1.0, 'foil', { side: T.DoubleSide }),
    avcoat: std('CM aft heat shield (Avcoat 5026-39G ablator)', X.avcoat ? 0xffffff : 0x9a8e7c, 0.88, 0.0, { map: X.avcoat, side: T.DoubleSide }, 'paint'),
    sill: std('CM heat shield section (ablator over steel honeycomb)', 0x8c8172, 0.85, 0.05, { side: T.DoubleSide }, 'paint'),
    cabin: std('CM cabin wall (grey paint)', 0x8f969b, 0.7, 0.15, { side: T.DoubleSide }, 'paint'),
    vessel: std('CM inner structure (aluminium)', 0xa9aeb2, 0.45, 0.6, { side: T.DoubleSide }, 'brushed'),
    alu: std('Bare aluminium fittings', 0xbfc3c6, 0.32, 0.85, {}, 'brushed'),
    ring: std('Docking ring (anodised aluminium)', 0xb7b4ab, 0.35, 0.8, { side: T.DoubleSide }, 'brushed'),
    steel: std('Probe and latch steel', 0x8e9296, 0.3, 0.9, {}, 'brushed'),
    dark: std('Dark grey hardware', 0x33363a, 0.6, 0.3, {}, 'paint'),
    black: std('Black anodised parts', 0x18191b, 0.5, 0.4, {}, 'paint'),
    rcsPort: std('CM RCS nozzle (scorched)', 0x2a2522, 0.7, 0.4, {}, 'paint'),
    window: std('CM window (fused silica, coated)', 0x16202a, 0.05, 0.3, { transparent: true, opacity: 0.9 }, null),
    windowFrame: std('CM window frame (dark ablator)', 0x3b3631, 0.7, 0.1, {}, 'paint'),
    chute: std('Parachute deployment bag (nylon cloth)', 0xd8d1bf, 0.95, 0.0, {}, 'cloth'),
    smSkin: std('SM aluminium skin (aluminised paint)', X.sm ? 0xffffff : 0xd3d6d9, 0.32, 0.55, { map: X.sm, side: T.DoubleSide }, 'paint'),
    beamCap: std('SM radial beam cap (aluminium)', 0xc8cbce, 0.3, 0.85, {}, 'brushed'),
    ecs: std('SM ECS radiator (white paint)', X.ecs ? 0xffffff : 0xeeefee, 0.5, 0.05, { map: X.ecs, side: T.DoubleSide }, 'paint'),
    eps: std('SM EPS radiator (white paint)', X.eps ? 0xffffff : 0xecedec, 0.5, 0.05, { map: X.eps, side: T.DoubleSide }, 'paint'),
    quadPanel: std('RCS quad panel (polished aluminium)', 0xdfe2e4, 0.2, 0.95, { side: T.DoubleSide }, 'paint'),
    quad: std('RCS quad housing (aluminium)', 0xc9ccce, 0.28, 0.85, {}, 'brushed'),
    r4d: std('R-4D nozzle (columbium, silicide coat)', 0x5a554f, 0.5, 0.6, { side: T.DoubleSide }, 'brushed'),
    shieldSM: std('SM aft heat shield (fibreglass)', X.shieldSM ? 0xffffff : 0x3b3a38, 0.7, 0.1, { map: X.shieldSM, side: T.DoubleSide }, 'paint'),
    cb: withMaps('SPS nozzle extension (columbium, silicide coat)', X.cb, 0x4a4540, 0.6, 0.6, 'brushed', { side: T.DoubleSide }),
    ti: withMaps('SPS nozzle extension (titanium)', X.ti, 0x8b8b88, X.ti.map ? 0.8 : 0.42, 0.9, 'brushed', { side: T.DoubleSide }),
    ablChamber: std('SPS ablative chamber (dark)', 0x2b2826, 0.75, 0.2, { side: T.DoubleSide }, 'paint'),
    hgaDish: std('HGA reflector (white paint)', 0xeeeeea, 0.45, 0.05, { side: T.DoubleSide }, 'paint'),
    hgaBack: std('HGA reflector back (aluminium)', 0xbfc2c4, 0.35, 0.8, { side: T.DoubleSide }, 'brushed'),
    gold: std('Gold-plated feed', 0xc9a14a, 0.3, 0.95, {}, 'brushed'),
    scimitar: std('VHF scimitar antenna (white paint)', 0xe9e9e5, 0.5, 0.05, {}, 'paint'),
    tank: std('SPS propellant tank (titanium)', 0x9a9fa3, 0.4, 0.8, {}, 'brushed'),
    he: std('Helium tank (titanium)', 0x8f959a, 0.38, 0.85, {}, 'brushed'),
    cryo: std('Cryogenic tank (Inconel, vacuum jacket)', 0xb2b5b8, 0.3, 0.85, {}, 'brushed'),
    fuelCell: std('Fuel cell (gold-anodised housing)', 0xb89a50, 0.35, 0.85, {}, 'brushed'),
    couch: std('Couch frame (aluminium)', 0x9ea4a9, 0.4, 0.75, {}, 'brushed'),
    fabric: std('Couch fabric (beta cloth)', 0xc7bfae, 0.9, 0.0, {}, 'cloth'),
    console: std('Main display console', 0xffffff, 0.6, 0.25, { map: X.panel }, null),
    consoleBox: std('Console structure (grey paint)', 0x50565c, 0.6, 0.3, {}, 'paint'),
    bpc: std('Boost protective cover (white paint)', 0xf0f0ec, 0.6, 0.0, { side: T.DoubleSide }, 'paint'),
    red: std('Docking light red (emissive)', 0x5a0a08, 0.3, 0.0, { emissive: 0xff2010, emissiveIntensity: 1.0 }, null),
    green: std('Docking light green (emissive)', 0x0a4010, 0.3, 0.0, { emissive: 0x20ff40, emissiveIntensity: 1.0 }, null),
    amber: std('Docking light amber (emissive)', 0x5a3a08, 0.3, 0.0, { emissive: 0xffb020, emissiveIntensity: 1.0 }, null),
    beacon: std('Rendezvous beacon lens (emissive)', 0x666a70, 0.15, 0.0, { emissive: 0xe8f0ff, emissiveIntensity: 1.0 }, null),
    lens: std('Spotlight lens (glass)', 0x9aa3ad, 0.05, 0.6, {}, null),
  }
}

/** a strip between two equal-length point lists (uv: u along, v across) */
function ribbon(A, B) {
  const n = A.length
  const pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = []
  for (let i = 0; i < n; i++) {
    A[i].toArray(pos, i * 6); B[i].toArray(pos, i * 6 + 3)
    uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4)
    if (i < n - 1) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const lathe = (pts, seg = 128, p0 = 0, pl = TAU) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0.0005, r), y)), seg, p0, pl)
/** the CM surface between y0 and y1 (offset off along r), points dense where the profile bends */
const band = (y0, y1, off = 0, n = 0) => {
  n ||= Math.max(4, Math.ceil((y1 - y0) / 0.05))
  return range(y0, y1, n).map((y) => [cmR(y) + off, y])
}

export function buildApolloCSM(opts = {}) {
  const M = opts.mat ?? CSM_MAT()
  const root = new T.Group()
  root.name = 'Apollo 11 CSM-107 Columbia (Block II)'
  root.userData = { units: 'metres', origin: 'CM aft heat shield, on the axis', up: '+y (CM +X)', facts: 'scripts/crafts/APOLLO-CSM-FACTS.md' }
  const G = {}
  for (const k of ['cm', 'sm']) { G[k] = new T.Group(); G[k].name = k === 'cm' ? 'Command module' : 'Service module'; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => {
    const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); m.castShadow = m.receiveShadow = true; g.add(m); return m
  }
  const Yv = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 12) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b)
    const m = add(g, name, new T.CylinderGeometry(r, r, A.distanceTo(B), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Yv, B.clone().sub(A).normalize())
    return m
  }
  /** put a mesh built in its parent's frame under a pivot (bakes the pivot's inverse into the geometry) */
  const bakeInto = (pv, m) => {
    pv.updateMatrix(); m.updateMatrix()
    m.geometry = m.geometry.clone().applyMatrix4(new T.Matrix4().copy(pv.matrix).invert().multiply(m.matrix))
    m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1)
    pv.add(m)
    return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor:${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const parts = {}
  const H = CSM.hatch
  const hy0 = H.yMid - H.h * Math.cos(C.cone * D2R) / 2, hy1 = H.yMid + H.h * Math.cos(C.cone * D2R) / 2
  const gap = H.w / cmR(H.yMid) // radians
  const yMax = SH.yc

  // ===================================================================== CM outer shell
  {
    const g = G.cm
    add(g, 'CM aft heat shield', lathe([...range(0.0005, SH.A.y, 10).map((y) => [cmR(y), y]), ...range(SH.A.y, yMax, 6).slice(1).map((y) => [cmR(y), y])], 160), M.avcoat)
    // the taped surface: shoulder above the widest point, the cone (with the hatch opening), the cone top
    const lowTop = hy0
    add(g, 'CM crew compartment heat shield (taped)', lathe([...range(yMax, SH.B.y, 6).map((y) => [cmR(y), y]), ...band(SH.B.y, lowTop).slice(1)], 192), M.tape)
    add(g, 'CM crew compartment heat shield (taped)', lathe(band(hy0, hy1, 0, 14), 192, gap / 2, TAU - gap), M.tape)
    add(g, 'CM crew compartment heat shield (taped)', lathe(band(hy1, C.yC), 192), M.tape)
    // the hatch opening's sills (the heat shield and structure in section)
    const tW = C.t
    for (const y of [hy0, hy1]) add(g, 'Hatch opening sill', lathe([[cmR(y) - tW, y], [cmR(y), y]], 24, -gap / 2, gap), M.sill)
    for (const s of [-1, 1]) {
      const ys = range(hy0, hy1, 10)
      add(g, 'Hatch opening sill', ribbon(ys.map((y) => P(cmR(y), s * gap / 2, y)), ys.map((y) => P(cmR(y) - tW, s * gap / 2, y))), M.sill)
    }
    // inside the shell: the cabin wall (the pressure vessel seen from the cabin), aft and forward bulkheads
    const yv0 = 0.42, yv1 = C.yC - 0.08
    const vr = (y) => cmR(y) - tW
    add(g, 'Cabin wall', lathe(range(yv0, hy0, 8).map((y) => [vr(y), y]), 128), M.cabin)
    add(g, 'Cabin wall', lathe(range(hy0, hy1, 8).map((y) => [vr(y), y]), 128, gap / 2, TAU - gap), M.cabin)
    add(g, 'Cabin wall', lathe(range(hy1, yv1, 8).map((y) => [vr(y), y]), 128), M.cabin)
    add(g, 'Cabin aft bulkhead', lathe([[0.0005, yv0], [vr(yv0), yv0]], 96), M.cabin)
    add(g, 'Cabin forward bulkhead (tunnel)', lathe([[C.tunnel.rOut, yv1], [vr(yv1), yv1]], 96), M.cabin)
    // the cone top: forward bulkhead of the forward compartment (under the forward heat shield)
    add(g, 'Forward compartment deck', lathe([[C.tunnel.rOut, C.yC], [cmR(C.yC), C.yC]], 96), M.vessel)
    // docking tunnel (through the forward compartment) with the forward hatch near its bottom
    const TU = C.tunnel
    add(g, 'Docking tunnel', lathe([[TU.rOut, yv1], [TU.rOut, TU.y1], [TU.rIn, TU.y1], [TU.rIn, yv1 + 0.08], [TU.rOut - 0.01, yv1 + 0.02]], 96), M.vessel)
    add(g, 'Forward (tunnel) hatch', lathe([[0.0005, C.yC + 0.07], [0.2, C.yC + 0.06], [TU.rIn, C.yC + 0.02], [TU.rIn, C.yC - 0.02], [0.0005, C.yC - 0.0]], 64), M.alu)
    add(g, 'Forward hatch handle', new T.TorusGeometry(0.06, 0.008, 8, 24, Math.PI), M.dark, [0, C.yC + 0.065, 0])
    anchor('tunnel', g, 0.3, TU.y1 - 0.1, 0.2)
    // parachutes and drogue packs on the deck round the tunnel (seen once the forward heat shield is off)
    for (let i = 0; i < 3; i++) {
      const a = (i * 120 + 60) * D2R
      const m = add(g, 'Main parachute pack', new T.CapsuleGeometry(0.07, 0.14, 6, 16), M.chute, [Math.sin(a) * 0.56, C.yC + 0.07, Math.cos(a) * 0.56])
      m.rotation.set(0, a, Math.PI / 2); m.scale.set(1, 1, 0.9)
    }
    for (const a of [0, 180]) add(g, 'Drogue mortar', new T.CylinderGeometry(0.07, 0.07, 0.12, 20), M.dark, [Math.sin(a * D2R) * 0.56, C.yC + 0.06, Math.cos(a * D2R) * 0.56])
    // windows: two side (9 in square), two rendezvous (8 x 9 in) [S]; places [E]
    const win = (name, phi, y, w, h, round = false) => {
      const at = P(cmR(y) + 0.004, phi, y), n = nrm3(y, phi)
      const grp = new T.Group(); grp.name = name; grp.position.copy(at); grp.lookAt(at.clone().add(n)); g.add(grp)
      const s = new T.Shape(); const hole = new T.Path()
      if (round) { s.absarc(0, 0, w / 2 + 0.045, 0, TAU); hole.absarc(0, 0, w / 2, 0, TAU, true) }
      else { s.moveTo(-w / 2 - 0.045, -h / 2 - 0.045); s.lineTo(w / 2 + 0.045, -h / 2 - 0.045); s.lineTo(w / 2 + 0.045, h / 2 + 0.045); s.lineTo(-w / 2 - 0.045, h / 2 + 0.045); s.closePath(); hole.moveTo(-w / 2, -h / 2); hole.lineTo(-w / 2, h / 2); hole.lineTo(w / 2, h / 2); hole.lineTo(w / 2, -h / 2); hole.closePath() }
      s.holes.push(hole)
      add(grp, `${name} frame`, new T.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 32 }), M.windowFrame, [0, 0, -0.008])
      add(grp, `${name} pane`, round ? new T.CircleGeometry(w / 2, 40) : new T.PlaneGeometry(w, h), M.window, [0, 0, -0.002])
      add(grp, `${name} recess`, round ? new T.CircleGeometry(w / 2, 40) : new T.PlaneGeometry(w, h), M.black, [0, 0, -0.012])
      return grp
    }
    for (const s of [-1, 1]) {
      win(s < 0 ? 'Left side window' : 'Right side window', s * 64 * D2R, 1.72, 0.229, 0.229)
      win(s < 0 ? 'Left rendezvous window' : 'Right rendezvous window', s * 17 * D2R, 2.14, 0.203, 0.229)
    }
    // CM RCS: 12 engines, 10 aft + 2 forward [S]; places [E]; scorched recessed nozzles
    const ports = [[-5, 2.32], [5, 2.32], [82, 0.86], [98, 0.86], [262, 0.86], [278, 0.86], [52, 0.98], [128, 0.98], [232, 0.98], [308, 0.98], [172, 0.86], [188, 0.86]]
    for (const [az, y] of ports) {
      const a = az * D2R, n = nrm3(y, a)
      const pt = P(cmR(y), a, y)
      const m = add(g, 'CM RCS engine nozzle', lathe([[0.06, -0.01], [0.055, 0.0], [0.03, -0.035], [0.018, -0.05]], 24), M.rcsPort)
      m.position.copy(pt); m.quaternion.setFromUnitVectors(Yv, n)
      const ring = add(g, 'CM RCS port ring', new T.TorusGeometry(0.062, 0.008, 8, 28), M.windowFrame)
      ring.position.copy(pt).addScaledVector(n, -0.003); ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n)
    }
    // the CM side of the CM/SM umbilical, 180 deg from the hatch [S]
    anchor('cm', g, 1.0, 1.4, 1.0)
    anchor('tape', g, 0.6, 1.9, 1.0)
    anchor('aftShield', g, 1.2, 0.15, 1.2)
  }

  // ===================================================================== docking ring, probe, forward heat shield
  {
    const g = G.cm
    const R = C.ring, TU = C.tunnel
    const ringG = pivot(g, 'docking_ring', [0, R.y0, 0], [0, 1, 0])
    ringG.name = 'Docking ring'
    const y0 = 0, y1 = R.y1 - R.y0
    add(ringG, 'Docking ring', lathe([[TU.rIn, y0], [R.r, y0], [R.r, y1 - 0.05], [R.r - 0.03, y1], [TU.rIn + 0.012, y1], [TU.rIn, y1 - 0.02], [TU.rIn, y0]], 128), M.ring)
    // 12 capture latches on the inside of the ring [S], with their bellcranks [E]
    for (let i = 0; i < 12; i++) {
      const a = (i * 30 + 15) * D2R
      const L = new T.Group(); L.name = 'Docking ring capture latch'; L.rotation.y = a; ringG.add(L)
      add(L, 'Capture latch body', new T.BoxGeometry(0.06, 0.1, 0.05), M.dark, [0, y1 - 0.07, TU.rIn - 0.02])
      add(L, 'Capture latch hook', new T.BoxGeometry(0.03, 0.05, 0.03), M.steel, [0, y1 - 0.005, TU.rIn - 0.035])
      add(L, 'Latch bungee', new T.CylinderGeometry(0.008, 0.008, 0.1, 8), M.steel, [0.025, y1 - 0.12, TU.rIn - 0.03])
    }
    for (let i = 0; i < 8; i++) { const a = i * 45 * D2R; add(ringG, 'Docking ring separation charge fitting', new T.CylinderGeometry(0.018, 0.018, 0.03, 12).rotateX(Math.PI / 2), M.dark, [Math.sin(a) * (R.r + 0.008), 0.045, Math.cos(a) * (R.r + 0.008)]).lookAt(Math.sin(a) * 9, R.y0 + 0.045, Math.cos(a) * 9) }
    parts.ring = ringG
    anchor('ring', ringG, 0.5, 0.2, 0.2)

    // the probe: removable assembly in the tunnel (pivot_docking_probe), the head on a piston (pivot_probe_extend)
    const pb = 3.0
    const probe = pivot(g, 'docking_probe', [0, pb, 0], [0, 1, 0])
    probe.name = 'Docking probe'
    // three pitch arms from the tunnel wall to the probe cylinder, three shock attenuators
    for (let i = 0; i < 3; i++) {
      const a = (i * 120 + 30) * D2R, c = Math.sin(a), s = Math.cos(a)
      tube(probe, 'Probe pitch arm', [c * (TU.rIn - 0.004), -0.04, s * (TU.rIn - 0.004)], [c * 0.075, 0.02, s * 0.075], 0.018, M.steel)
      add(probe, 'Pitch arm tunnel fitting', new T.BoxGeometry(0.06, 0.06, 0.03), M.dark, [c * (TU.rIn - 0.015), -0.04, s * (TU.rIn - 0.015)]).lookAt(0, pb - 0.04, 0)
      tube(probe, 'Probe shock attenuator', [c * (TU.rIn - 0.02), -0.02, s * (TU.rIn - 0.02)], [c * 0.07, 0.2, s * 0.07], 0.022, M.alu)
      tube(probe, 'Attenuator rod', [c * 0.2, 0.1, s * 0.2], [c * 0.07, 0.2, s * 0.07], 0.012, M.steel)
    }
    add(probe, 'Probe cylinder', lathe([[0.09, -0.14], [0.09, 0.1], [0.075, 0.12], [0.075, 0.3], [0.055, 0.31], [0.0005, 0.31]], 48), M.alu)
    add(probe, 'Probe cylinder base', lathe([[0.0005, -0.16], [0.07, -0.16], [0.09, -0.14]], 48), M.dark)
    add(probe, 'Probe preload handle', new T.TorusGeometry(0.06, 0.01, 8, 24, Math.PI), M.dark, [0, -0.17, 0]).rotation.x = Math.PI
    add(probe, 'Probe umbilical cable', new T.CylinderGeometry(0.01, 0.01, 0.2, 8), M.black, [0.1, -0.02, 0.02])
    const ext = pivot(probe, 'probe_extend', [0, 0.30, 0], [0, 1, 0])
    ext.name = 'Probe piston and head'
    add(ext, 'Probe piston', new T.CylinderGeometry(0.045, 0.045, 0.40, 32), M.steel, [0, -0.17, 0])
    const tipL = C.probeTip - pb - 0.30
    add(ext, 'Probe head', lathe([[0.045, tipL - 0.17], [0.07, tipL - 0.12], [0.07, tipL - 0.08], [0.05, tipL - 0.03], [0.02, tipL - 0.005], [0.0005, tipL]], 48), M.steel)
    for (let i = 0; i < 3; i++) {
      const a = i * 120 * D2R
      const k = add(ext, 'Capture latch (probe head)', new T.BoxGeometry(0.02, 0.05, 0.018), M.dark, [Math.sin(a) * 0.066, tipL - 0.07, Math.cos(a) * 0.066])
      k.rotation.y = a
    }
    parts.probe = probe; parts.probeExt = ext
    anchor('probe', ext, 0.08, tipL - 0.1, 0.0)

    // the forward heat shield: a thick ring of revolution round the tunnel (jettisoned as one piece)
    const fh = pivot(g, 'forward_heat_shield', [0, C.yC, 0], [0, 1, 0])
    fh.name = 'Forward heat shield'
    const top = C.fwd[2][1]
    const outer = range(C.yC, top, 16).map((y) => [cmR(y), y - C.yC])
    const inner = range(top - 0.05, C.yC + 0.005, 10).map((y) => [Math.max(TU.rOut + 0.005, cmR(y) - 0.05), y - C.yC])
    add(fh, 'Forward heat shield (taped)', lathe(outer, 160), M.tape)
    add(fh, 'Forward heat shield (inside)', lathe([[TU.rOut + 0.005, top - C.yC], ...inner, [cmR(C.yC), 0.005]], 96), M.sill)
    parts.fwdShield = fh
    anchor('fwdShield', fh, 0.5, 0.2, 0.3)
  }

  // ===================================================================== the unified crew hatch (Block II): one piece, outward
  {
    const g = G.cm
    const c = 0.006 // clearance round the hatch
    const phiH = gap / 2 - 0.002
    const H0 = P(cmR(hy0) + 0.012, phiH, hy0), H1 = P(cmR(hy1) + 0.012, phiH, hy1)
    const axis = H1.clone().sub(H0).normalize()
    const hp = pivot(g, 'crew_hatch', H0.clone().add(H1).multiplyScalar(0.5), axis)
    hp.name = 'Crew hatch (unified, opens outward)'
    hp.quaternion.setFromUnitVectors(Yv, axis)
    const base = hp.quaternion.clone()
    const ya = hy0 + c, yb = hy1 - c, p0 = -gap / 2 + c / cmR(H.yMid), pl = gap - 2 * c / cmR(H.yMid)
    const th = C.t - 0.012
    const mk = (name, geo, mat) => bakeInto(hp, new T.Mesh(geo, mat)).name = name
    mk('Crew hatch outer skin (taped)', lathe(range(ya, yb, 12).map((y) => [cmR(y), y]), 40, p0, pl), M.tape)
    mk('Crew hatch inner face', lathe(range(ya, yb, 12).map((y) => [cmR(y) - th, y]), 40, p0, pl), M.cabin)
    for (const y of [ya, yb]) mk('Crew hatch edge', lathe([[cmR(y) - th, y], [cmR(y), y]], 40, p0, pl), M.sill)
    for (const ph of [p0, p0 + pl]) { const ys = range(ya, yb, 10); mk('Crew hatch edge', ribbon(ys.map((y) => P(cmR(y), ph, y)), ys.map((y) => P(cmR(y) - th, ph, y))), M.sill) }
    // the hatch window (round, 9 in) [S], an outside handle socket, two hinge knuckles, inside: the handle, gearbox,
    // counterbalance and the latch linkage [S items, E sizes]
    const wy = H.yMid + 0.08
    const wAt = P(cmR(wy) + 0.004, -0.02, wy), wn = nrm3(wy, -0.02)
    const wg = new T.Group(); wg.position.copy(wAt); wg.lookAt(wAt.clone().add(wn)); g.add(wg); wg.updateMatrix()
    const wmesh = (name, geo, mat, z) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.z = z; wg.add(m); m.updateMatrix(); m.applyMatrix4(wg.matrix); g.remove(wg); return bakeInto(hp, m) }
    wmesh('Hatch window frame', new T.RingGeometry(0.1145, 0.16, 48), M.windowFrame, 0.001)
    wmesh('Hatch window pane', new T.CircleGeometry(0.1145, 48), M.window, -0.004)
    wmesh('Hatch window recess', new T.CircleGeometry(0.1145, 48), M.black, -0.012)
    const sock = P(cmR(H.yMid - 0.12) + 0.002, gap * 0.28, H.yMid - 0.12)
    const sm = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.012, 20), M.dark); sm.name = 'Hatch external handle socket'; sm.position.copy(sock); sm.quaternion.setFromUnitVectors(Yv, nrm3(H.yMid - 0.12, gap * 0.28)); bakeInto(hp, sm)
    for (const y of [hy0 + 0.12, hy1 - 0.12]) {
      const k = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.09, 16), M.alu); k.name = 'Hatch hinge knuckle'
      k.position.copy(P(cmR(y) + 0.012, phiH, y)); k.quaternion.setFromUnitVectors(Yv, axis); bakeInto(hp, k)
    }
    const inN = nrm3(H.yMid, 0).negate()
    const inside = (name, geo, mat, phi, y, d) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.copy(P(cmR(y) - th, phi, y)).addScaledVector(inN, d); m.lookAt(m.position.clone().add(inN)); return bakeInto(hp, m) }
    inside('Hatch gearbox', new T.BoxGeometry(0.16, 0.12, 0.06), M.dark, -0.05, H.yMid, 0.03)
    inside('Hatch handle', new T.BoxGeometry(0.05, 0.3, 0.03), M.alu, 0.08, H.yMid, 0.016)
    inside('Hatch counterbalance', new T.CylinderGeometry(0.03, 0.03, 0.42, 12).rotateX(Math.PI / 2), M.steel, gap * 0.38, H.yMid, 0.03)
    inside('Hatch latch linkage', new T.BoxGeometry(0.6, 0.02, 0.02), M.steel, 0, hy0 + 0.08, 0.012)
    inside('Hatch latch linkage', new T.BoxGeometry(0.6, 0.02, 0.02), M.steel, 0, hy1 - 0.08, 0.012)
    // the opening direction: rotation about +axis that moves the hatch centre outward
    const cen = P(cmR(H.yMid), 0, H.yMid).sub(hp.position)
    const sgn = Math.sign(new T.Vector3().crossVectors(axis, cen).dot(nrm3(H.yMid, 0))) || 1
    parts.hatch = { pivot: hp, base, sign: sgn }
    anchor('hatch', G.cm, 0, H.yMid, cmR(H.yMid) + 0.05)
  }

  // ===================================================================== interior (cutaway): couches, console with the DSKY
  if (opts.interior !== false) {
    const g = new T.Group(); g.name = 'Cabin interior'; G.cm.add(g)
    markCutaway(g, 'CM cabin')
    const yb = 0.42
    ;[-0.66, 0, 0.66].forEach((x, i) => {
      const c = new T.Group(); c.name = ['Left couch (Commander)', 'Centre couch (CM Pilot)', 'Right couch (LM Pilot)'][i]; c.position.set(x, 0.66, 0.05); g.add(c)
      const pan = (name, a, b, w = 0.56) => {
        const A = new T.Vector3(...a), B = new T.Vector3(...b)
        const m = add(c, name, new T.BoxGeometry(w, 0.05, A.distanceTo(B)), M.fabric)
        m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), B.clone().sub(A).normalize())
      }
      pan('Couch back', [0, 0.02, -0.02], [0, 0.02, 0.98]); pan('Couch seat pan', [0, 0.04, -0.02], [0, 0.44, -0.36]); pan('Couch leg pan', [0, 0.44, -0.38], [0, 0.4, -0.86], 0.42)
      add(c, 'Couch headrest', new T.BoxGeometry(0.3, 0.1, 0.18), M.fabric, [0, 0.08, 0.9])
      for (const sx of [-0.3, 0.3]) {
        tube(c, 'Couch frame', [sx, -0.02, 0.95], [sx, -0.02, -0.02], 0.02, M.couch)
        tube(c, 'Couch frame', [sx, 0.0, -0.02], [sx * 0.85, 0.42, -0.38], 0.018, M.couch)
        tube(c, 'Couch strut (attenuator)', [sx, -0.02, 0.4], [sx, yb - 0.66 - 0.02, 0.4], 0.025, M.couch)
      }
    })
    // the main display console across the cabin above the crew, facing down to them [S place, E size]
    const yM = 1.6, rr = cmR(yM) - C.t
    const mdc = new T.Group(); mdc.name = 'Main display console'; mdc.position.set(0, yM, -0.05); mdc.rotation.x = 0.93; g.add(mdc)
    const halfW = Math.sqrt(Math.max(0.1, rr * rr - 0.05 * 0.05)) + 0.02
    add(mdc, 'Main display console face', new T.BoxGeometry(halfW * 2, 0.55, 0.012), M.console, [0, 0, 0.04])
    add(mdc, 'Main display console structure', new T.BoxGeometry(halfW * 2 - 0.02, 0.5, 0.08), M.consoleBox, [0, 0, -0.006])
    const ds = buildDSKY({ ...(opts.dsky || {}), finish: false })
    ds.root.position.set(0, 0.0, 0.046 + 0.004 - 0.171)
    mdc.add(ds.root)
    parts.dsky = ds
    add(g, 'Lower equipment bay', new T.BoxGeometry(1.1, 0.8, 0.3), M.consoleBox, [0, 0.95, -(cmR(0.95) - C.t) + 0.12])
    anchor('dsky', ds.root, 0, 0, 0.2)
  }

  // ===================================================================== service module
  const S = CSM.sm
  {
    const g = G.sm
    const L = S.top - S.bot
    add(g, 'SM skin (sector panels)', new T.CylinderGeometry(S.R, S.R, L, 192, 1, true), M.smSkin, [0, (S.top + S.bot) / 2, 0])
    add(g, 'SM forward bulkhead', lathe([[0.0005, S.top], [S.R, S.top]], 128), M.smSkin)
    // the fairing (with the 8 EPS radiators) up to the CM's shoulder
    add(g, 'CM/SM fairing', lathe([[S.R, S.top], [S.R, S.fairTop - 0.03], [S.R - 0.006, S.fairTop]], 192), M.smSkin)
    add(g, 'Fairing lip', new T.TorusGeometry(S.R - 0.003, 0.006, 6, 192).rotateX(Math.PI / 2), M.alu, [0, S.fairTop - 0.004, 0])
    const E = CSM.eps
    for (let i = 0; i < E.n; i++) {
      const a = (i * 360 / E.n + 22.5) * D2R, w = E.w / S.R
      add(g, 'EPS radiator panel', new T.CylinderGeometry(S.R + 0.006, S.R + 0.006, E.y1 - E.y0, 24, 1, true, a - w / 2, w), M.eps, [0, (E.y0 + E.y1) / 2, 0])
    }
    // the sector boundaries: radial beam caps outside, the six beams inside (cutaway)
    const ecsTop = CSM.ecs.y + CSM.ecs.h / 2 + 0.04, ecsBot = CSM.ecs.y - CSM.ecs.h / 2 - 0.04
    for (const [a0] of CSM.sectors) {
      const a = a0 * D2R
      const spans = CSM.ecs.az.includes(a0) ? [[ecsTop, S.top], [S.bot, ecsBot]] : [[S.bot, S.top]]
      for (const [y0, y1] of spans) add(g, 'SM radial beam cap', new T.BoxGeometry(0.07, y1 - y0, 0.008), M.beamCap, [Math.sin(a) * (S.R + 0.002), (y0 + y1) / 2, Math.cos(a) * (S.R + 0.002)]).rotation.y = a
      markCutaway(add(g, 'SM radial beam', new T.BoxGeometry(0.03, L, S.R - 0.56), M.vessel, [Math.sin(a) * (S.R + 0.56) / 2, (S.top + S.bot) / 2, Math.cos(a) * (S.R + 0.56) / 2]), 'SM interior').rotation.y = a
    }
    // the CM/SM umbilical on the fairing, 180 deg from the hatch [S]; three tension ties [S] seen once the CM is off
    const um = new T.Group(); um.name = 'CM/SM umbilical'; um.rotation.y = Math.PI; g.add(um)
    add(um, 'Umbilical fairing', new T.BoxGeometry(0.24, 0.5, 0.1), M.smSkin, [0, 0.33, S.R + 0.02])
    add(um, 'Umbilical connector', new T.BoxGeometry(0.16, 0.08, 0.12), M.dark, [0, 0.6, 1.92])
    for (let i = 0; i < 3; i++) {
      const a = (i * 120 + 60) * D2R
      add(g, 'CM/SM tension tie', new T.BoxGeometry(0.1, 0.1, 0.14), M.alu, [Math.sin(a) * 1.5, S.top + 0.05, Math.cos(a) * 1.5]).rotation.y = a
    }
    // ECS radiators on sectors 2-3 and 5-6, lower half [S]
    for (const az of CSM.ecs.az) {
      const w = CSM.ecs.w / S.R, a = az * D2R
      add(g, 'ECS radiator', new T.CylinderGeometry(S.R + 0.006, S.R + 0.006, CSM.ecs.h, 48, 1, true, a - w / 2, w), M.ecs, [0, CSM.ecs.y, 0])
      for (const dy of [-1, 1]) add(g, 'ECS radiator manifold', new T.CylinderGeometry(S.R + 0.014, S.R + 0.014, 0.04, 48, 1, true, a - w / 2, w), M.alu, [0, CSM.ecs.y + dy * (CSM.ecs.h / 2 + 0.02), 0])
    }
    // VHF scimitar antennas just above the ECS radiators [S]
    for (const az of CSM.ecs.az) {
      const sg = new T.Group(); sg.name = 'VHF scimitar antenna'; sg.rotation.y = az * D2R; sg.position.y = CSM.ecs.y + CSM.ecs.h / 2 + 0.25; g.add(sg)
      const s = new T.Shape()
      s.moveTo(0, -0.05); s.quadraticCurveTo(0.34, -0.02, 0.36, 0.42); s.quadraticCurveTo(0.24, 0.12, 0, 0.18); s.closePath()
      const geo = new T.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, -0.007).rotateY(-Math.PI / 2)
      add(sg, 'Scimitar blade', geo, M.scimitar, [0, 0, S.R - 0.002])
      add(sg, 'Scimitar base', new T.BoxGeometry(0.06, 0.26, 0.03), M.alu, [0, 0.06, S.R + 0.004])
    }
    // the four RCS quads (4 x R-4D each: two axial, two roll) on their polished panels [S]
    parts.quads = []
    for (const az of CSM.quads.az) {
      const q = new T.Group(); q.name = 'SM RCS quad'; q.rotation.y = az * D2R; q.position.y = CSM.quads.y; g.add(q)
      const w = CSM.quads.w / S.R
      add(q, 'RCS quad panel', new T.CylinderGeometry(S.R + 0.008, S.R + 0.008, CSM.quads.h, 24, 1, true, -w / 2, w), M.quadPanel)
      add(q, 'RCS quad housing', new T.BoxGeometry(0.36, 0.5, 0.16), M.quad, [0, 0, S.R + 0.07])
      const eng = (name, dir, at) => {
        const e = new T.Group(); e.name = name; e.position.set(...at); e.quaternion.setFromUnitVectors(Yv, new T.Vector3(...dir).normalize()); q.add(e)
        add(e, 'R-4D valve body', new T.CylinderGeometry(0.03, 0.03, 0.07, 16), M.alu, [0, -0.02, 0])
        add(e, 'R-4D chamber', new T.CylinderGeometry(0.022, 0.026, 0.06, 16), M.r4d, [0, 0.04, 0])
        add(e, 'R-4D nozzle', lathe([[0.018, 0.07], [0.03, 0.12], [0.05, 0.19], [0.062, 0.24]], 32), M.r4d)
      }
      const z = S.R + 0.08
      eng('R-4D (fires forward, +X)', [0, 1, 0.12], [0, 0.25, z])
      eng('R-4D (fires aft, -X)', [0, -1, 0.12], [0, -0.25, z])
      eng('R-4D (roll +)', [1, 0, 0.1], [0.18, 0, z])
      eng('R-4D (roll -)', [-1, 0, 0.1], [-0.18, 0, z])
      parts.quads.push(q)
    }
    // lights: rendezvous beacon, spotlight, docking (running) lights [S items, E places]
    const lamp = (name, az, y, mat, r = 0.035) => {
      const a = az * D2R
      const b = add(g, `${name} housing`, new T.CylinderGeometry(r * 1.4, r * 1.6, 0.04, 20), M.alu, [Math.sin(a) * (S.R + 0.018), y, Math.cos(a) * (S.R + 0.018)])
      b.quaternion.setFromUnitVectors(Yv, new T.Vector3(Math.sin(a), 0, Math.cos(a)))
      const l = add(g, name, new T.SphereGeometry(r, 20, 10, 0, TAU, 0, Math.PI / 2), mat, [Math.sin(a) * (S.R + 0.038), y, Math.cos(a) * (S.R + 0.038)])
      l.quaternion.copy(b.quaternion)
      return l
    }
    lamp('Docking light (red)', 270 - 18, -0.35, M.red)
    lamp('Docking light (green)', 90 + 18, -0.35, M.green)
    lamp('Docking light (amber)', 0 + 20, -0.35, M.amber)
    lamp('Docking light (amber)', 180 + 20, -0.35, M.amber)
    lamp('Rendezvous beacon', 180 - 30, -0.5, M.beacon, 0.05)
    {
      const a = 40 * D2R
      const sp = new T.Group(); sp.name = 'Rendezvous spotlight'; sp.position.set(Math.sin(a) * S.R, -0.62, Math.cos(a) * S.R); sp.rotation.y = a; g.add(sp)
      add(sp, 'Spotlight housing', new T.BoxGeometry(0.22, 0.2, 0.12), M.alu, [0, 0, 0.06])
      add(sp, 'Spotlight lens', new T.CircleGeometry(0.075, 32), M.lens, [0, 0, 0.1205])
    }
    // aft: bulkhead, the SM aft heat shield round the SPS
    add(g, 'SM aft bulkhead', lathe([[0.45, S.bot], [S.R, S.bot]], 128), M.vessel)
    add(g, 'SM aft heat shield', lathe([[S.R - 0.01, S.bot - 0.002], [S.R - 0.12, S.bot - 0.05], [0.5, S.bot - 0.06], [0.44, S.bot - 0.02]], 128), M.shieldSM)
    add(g, 'SM aft ring', new T.TorusGeometry(S.R - 0.008, 0.01, 6, 192).rotateX(Math.PI / 2), M.alu, [0, S.bot, 0])
    anchor('sm', g, S.R * 0.72, -1.6, S.R * 0.72)
    anchor('quad', g, Math.sin(CSM.quads.az[0] * D2R) * (S.R + 0.2), CSM.quads.y, Math.cos(CSM.quads.az[0] * D2R) * (S.R + 0.2))
    anchor('ecs', g, Math.sin(100 * D2R) * (S.R + 0.05), CSM.ecs.y, Math.cos(100 * D2R) * (S.R + 0.05))

    // inside (cutaway): centre section with the two helium tanks, SPS tanks in sectors 2/3/5/6, fuel cells and
    // cryogenic tanks in sector 4 [S], sector 1 empty on Apollo 11 [S]
    const inG = new T.Group(); inG.name = 'SM interior'; g.add(inG); markCutaway(inG, 'SM interior')
    add(inG, 'SM centre section', new T.CylinderGeometry(0.56, 0.56, L, 64, 1, true), M.vessel, [0, (S.top + S.bot) / 2, 0])
    for (const y of [-0.65, -1.75]) {
      add(inG, 'Helium tank', new T.SphereGeometry(0.48, 32, 16), M.he, [0, y, 0])
      add(inG, 'Helium tank mount ring', new T.TorusGeometry(0.52, 0.04, 8, 48).rotateX(Math.PI / 2), M.alu, [0, y, 0])
      for (let i = 0; i < 4; i++) { const a = i * 90 * D2R; tube(inG, 'Helium tank mount strut', [Math.sin(a) * 0.52, y, Math.cos(a) * 0.52], [Math.sin(a) * 0.56, y, Math.cos(a) * 0.56], 0.03, M.alu) }
    }
    const sec = (i) => ((CSM.sectors[i][0] + CSM.sectors[i][1]) / 2) * D2R
    for (const [i, name] of [[1, 'SPS oxidizer storage tank (sector 2)'], [2, 'SPS fuel storage tank (sector 3)'], [4, 'SPS oxidizer sump tank (sector 5)'], [5, 'SPS fuel sump tank (sector 6)']]) {
      const a = sec(i)
      add(inG, name, new T.CapsuleGeometry(0.5, L - 1.0, 8, 32), M.tank, [Math.sin(a) * 1.25, (S.top + S.bot) / 2, Math.cos(a) * 1.25])
    }
    const a4 = sec(3), w4 = (CSM.sectors[3][1] - CSM.sectors[3][0]) * D2R
    for (const y of [-1.35, -2.35, -3.25]) add(inG, 'Sector 4 shelf', lathe([[0.56, y], [S.R - 0.01, y]], 16, a4 - w4 / 2, w4), M.vessel)
    for (const [r, da] of [[1.55, -0.2], [0.95, 0.0], [1.55, 0.2]]) add(inG, 'Fuel cell', new T.CylinderGeometry(0.26, 0.28, 1.05, 32), M.fuelCell, [Math.sin(a4 + da) * r, -1.35 + 0.525, Math.cos(a4 + da) * r])
    for (const r of [0.93, 1.61]) add(inG, 'Cryogenic oxygen tank', new T.SphereGeometry(0.33, 32, 16), M.cryo, [Math.sin(a4) * r, -2.35 + 0.33, Math.cos(a4) * r])
    for (const r of [0.92, 1.6]) add(inG, 'Cryogenic hydrogen tank', new T.SphereGeometry(0.335, 32, 16), M.cryo, [Math.sin(a4) * r, -3.25 + 0.335, Math.cos(a4) * r])
    // SPS thrust mount (struts from the aft bulkhead to the gimbal ring) and the two gimbal actuators
    const sp = CSM.sps
    for (let i = 0; i < 4; i++) {
      const a = (i * 90 + 45) * D2R
      tube(g, 'SPS thrust mount strut', [Math.sin(a) * 0.9, S.bot + 0.01, Math.cos(a) * 0.9], [Math.sin(a) * 0.22, sp.gimbal, Math.cos(a) * 0.22], 0.035, M.alu)
    }
    add(g, 'SPS gimbal ring', new T.TorusGeometry(0.22, 0.03, 10, 48).rotateX(Math.PI / 2), M.steel, [0, sp.gimbal, 0])
    for (const [ax, az] of [[1, 0], [0, 1]]) tube(g, ax ? 'SPS pitch actuator' : 'SPS yaw actuator', [ax * 0.9, S.bot + 0.02, az * 0.9], [ax * 0.24, sp.chamberEnd + 0.05, az * 0.24], 0.04, M.steel)
  }

  // ===================================================================== SPS engine on its gimbal
  {
    const sp = CSM.sps
    const gp = pivot(G.sm, 'sps_gimbal_pitch', [0, sp.gimbal, 0], [1, 0, 0])
    gp.name = 'SPS gimbal (pitch)'
    const gy = pivot(gp, 'sps_gimbal_yaw', [0, 0, 0], [0, 0, 1])
    gy.name = 'SPS gimbal (yaw)'
    const o = -sp.gimbal
    const ly = (y) => y + o
    add(gy, 'SPS gimbal block', new T.BoxGeometry(0.42, 0.12, 0.42), M.steel, [0, 0, 0])
    add(gy, 'SPS injector and valves', new T.CylinderGeometry(0.2, 0.24, ly(sp.gimbal) - ly(sp.top) + 0.05, 32), M.dark, [0, (ly(sp.gimbal) + ly(sp.top)) / 2 - 0.05, 0])
    for (let i = 0; i < 2; i++) add(gy, 'SPS propellant valve', new T.BoxGeometry(0.14, 0.12, 0.1), M.alu, [i ? 0.25 : -0.25, ly(sp.top) + 0.06, 0])
    add(gy, 'SPS chamber and throat (ablative)', lathe([[sp.rCh + 0.02, ly(sp.top)], [sp.rCh, ly(sp.chamberEnd)], [sp.rT, ly(sp.throat)], [sp.rJ, ly(sp.joint)]].reverse(), 64), M.ablChamber)
    add(gy, 'SPS extension joint ring', new T.TorusGeometry(sp.rJ + 0.01, 0.018, 8, 64).rotateX(Math.PI / 2), M.steel, [0, ly(sp.joint), 0])
    // the bell: columbium from eps 6 to 40, titanium to the exit (r 1.0 at eps 40) [E]
    const bell = (u) => [sp.rJ + (sp.rE - sp.rJ) * (1 - (1 - u) ** 1.8), sp.joint + (sp.exit - sp.joint) * u]
    const us = range(0, 1, 48)
    let uTi = us.find((u) => bell(u)[0] >= sp.ti) ?? 0.6
    const cbP = us.filter((u) => u <= uTi).map(bell), tiP = us.filter((u) => u >= uTi).map(bell)
    add(gy, 'SPS nozzle extension (columbium)', lathe(cbP.map(([r, y]) => [r, ly(y)]).reverse(), 128), M.cb)
    add(gy, 'SPS nozzle extension (titanium)', lathe(tiP.map(([r, y]) => [r, ly(y)]).reverse(), 128), M.ti)
    for (const u of [0.18, 0.4, uTi]) { const [r, y] = bell(u); add(gy, 'SPS nozzle stiffener ring', new T.TorusGeometry(r + 0.008, 0.012, 8, 96).rotateX(Math.PI / 2), M.steel, [0, ly(y), 0]) }
    add(gy, 'SPS exit ring', new T.TorusGeometry(sp.rE, 0.012, 8, 128).rotateX(Math.PI / 2), M.ti, [0, ly(sp.exit), 0])
    parts.gimbal = { pitch: gp, yaw: gy }
    anchor('sps', gy, 0.9, ly(sp.exit) + 1.2, 0.4)
  }

  // ===================================================================== S-band high-gain antenna
  {
    const A = CSM.hga
    const mount = new T.Group(); mount.name = 'HGA mount'; mount.rotation.y = A.az * D2R; mount.position.y = S.bot - 0.06; G.sm.add(mount)
    add(mount, 'HGA hinge bracket', new T.BoxGeometry(0.2, 0.1, 0.16), M.alu, [0, 0.03, A.r])
    const dep = pivot(mount, 'hga_deploy', [0, 0, A.r], [1, 0, 0])
    dep.name = 'HGA boom (deploy hinge)'
    add(dep, 'HGA hinge', new T.CylinderGeometry(0.035, 0.035, 0.16, 16).rotateZ(Math.PI / 2), M.steel, [0, 0, 0])
    tube(dep, 'HGA boom', [0, -0.02, 0], [0, -A.boom, 0], 0.035, M.alu)
    // yaw about the boom, pitch about the yoke's cross axis; the array: four 0.79 m dishes round a 0.28 m square
    const yaw = pivot(dep, 'hga_yaw', [0, -A.boom, 0], [0, 1, 0])
    yaw.name = 'HGA yaw'
    add(yaw, 'HGA yaw drive', new T.CylinderGeometry(0.07, 0.07, 0.14, 24), M.dark, [0, -0.07, 0])
    add(yaw, 'HGA yoke', new T.BoxGeometry(0.5, 0.04, 0.06), M.alu, [0, -0.16, 0])
    for (const sx of [-1, 1]) add(yaw, 'HGA yoke arm', new T.BoxGeometry(0.04, 0.2, 0.06), M.alu, [sx * 0.23, -0.27, 0])
    const pit = pivot(yaw, 'hga_pitch', [0, -0.34, 0], [1, 0, 0])
    pit.name = 'HGA pitch'
    add(pit, 'HGA pitch axle', new T.CylinderGeometry(0.025, 0.025, 0.46, 12).rotateZ(Math.PI / 2), M.steel, [0, 0, 0])
    add(pit, 'HGA electronics box', new T.BoxGeometry(0.36, 0.36, 0.22), M.alu, [0, -0.18, 0])
    // the array looks along local -y (away from the boom) at zero pitch: dishes centred in a 2 x 2 square
    const arr = new T.Group(); arr.name = 'HGA array'; arr.position.y = -0.3; pit.add(arr)
    add(arr, 'HGA wide-beam reflector (square)', new T.BoxGeometry(A.horn, 0.02, A.horn), M.hgaDish, [0, -0.02, 0])
    add(arr, 'HGA wide-beam feed', new T.CylinderGeometry(0.02, 0.035, 0.12, 16), M.gold, [0, -0.09, 0])
    const off = A.dish / 2 + 0.01
    for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const d = new T.Group(); d.name = 'HGA dish'; d.position.set(dx * off, -0.03, dz * off); arr.add(d)
      const f = 0.33 * A.dish, R = A.dish / 2
      const prof = range(0, 1, 14).map((u) => { const r = u * R; return [r, -(r * r) / (4 * f)] })
      // concave side faces -y (away from the electronics box), focus at y = -f
      add(d, 'HGA dish reflector', lathe(prof, 64), M.hgaDish)
      add(d, 'HGA dish back', lathe(prof.map(([r, y]) => [r, y + 0.006]), 64), M.hgaBack)
      add(d, 'HGA dish rim', new T.TorusGeometry(R, 0.008, 6, 64).rotateX(Math.PI / 2), M.hgaBack, [0, -R * R / (4 * f) + 0.003, 0])
      // the feed at the focus on a single strut
      tube(d, 'HGA feed strut', [0, 0.002, 0], [0, -f + 0.03, 0], 0.01, M.alu)
      add(d, 'HGA feed', new T.CylinderGeometry(0.03, 0.02, 0.06, 16), M.gold, [0, -f + 0.03, 0])
      tube(d, 'HGA dish arm', [0, 0.02, 0], [-dx * off, 0.05, -dz * off], 0.018, M.alu)
    }
    add(arr, 'HGA array hub', new T.BoxGeometry(0.32, 0.06, 0.32), M.alu, [0, 0.03, 0])
    parts.hga = { deploy: dep, yaw, pitch: pit }
    anchor('hga', pit, 0.5, -0.4, 0.5)
  }

  // ===================================================================== boost protective cover (launch only)
  if (opts.bpc) {
    const bp = pivot(root, 'BPC', [0, SH.B.y, 0], [0, 1, 0])
    bp.name = 'Boost protective cover'
    const pts = [[cmR(SH.B.y) + 0.06, 0], ...band(SH.B.y + 0.1, C.yC).map(([r, y]) => [r + 0.07, y - SH.B.y]), [cmR(C.fwd[2][1]) + 0.07, C.fwd[2][1] - SH.B.y], [C.ring.r + 0.05, C.ring.y1 + 0.05 - SH.B.y], [0.3, C.ring.y1 + 0.3 - SH.B.y]]
    add(bp, 'Boost protective cover', lathe(pts, 128), M.bpc)
    for (const s of [-1, 1]) add(bp, 'BPC window', new T.CircleGeometry(0.08, 24), M.window, P(cmR(2.14) + 0.075, s * 17 * D2R, 2.14 - SH.B.y).toArray()).lookAt(P(4, s * 17 * D2R, 3.5))
    parts.bpc = bp
  }

  // separation plane: the SM leaves the CM at the SM forward bulkhead
  markPivot(G.sm, 'stage_SM', [0, S.top, 0], [0, 1, 0])

  // ---- moving parts
  const probeBase = parts.probe.position.clone(), extBase = parts.probeExt.position.clone(), fwdBase = parts.fwdShield.position.clone()
  const setHatch = (open = 0) => {
    const h = parts.hatch
    h.pivot.quaternion.copy(h.base).multiply(new T.Quaternion().setFromAxisAngle(Yv, h.sign * open * 100 * D2R))
  }
  const setProbe = (s = 0) => {
    // s: 0 retracted, 1 extended; false: removed (stowed in the cabin)
    parts.probe.visible = s !== false
    parts.probe.position.copy(probeBase)
    parts.probeExt.position.copy(extBase).add(new T.Vector3(0, C.probeStroke * (s || 0), 0))
  }
  const setHGA = (deploy = 1, yawDeg = 0, pitchDeg = 0) => {
    parts.hga.deploy.rotation.x = -deploy * 90 * D2R
    parts.hga.yaw.rotation.y = yawDeg * D2R
    parts.hga.pitch.rotation.x = pitchDeg * D2R
  }
  const setGimbal = (pitchDeg = 0, yawDeg = 0) => { parts.gimbal.pitch.rotation.x = pitchDeg * D2R; parts.gimbal.yaw.rotation.z = yawDeg * D2R }
  const setForwardShield = (off = 0) => { parts.fwdShield.position.copy(fwdBase).add(new T.Vector3(0, off * 3, 0)); parts.fwdShield.visible = off < 1 || opts.keepShield }
  setHatch(opts.hatch ?? 0)
  setProbe(opts.probe ?? 0)
  setHGA(opts.hga ?? 1, opts.hgaYaw ?? 0, opts.hgaPitch ?? 0)
  setGimbal(...(opts.gimbal ?? [0, 0]))
  if (opts.forwardShield === false) parts.fwdShield.visible = false

  finish(root, opts.finish)
  applyOwnRelief(root)
  return { root, groups: G, parts, anchors, mat: M, setHatch, setProbe, setHGA, setGimbal, setForwardShield, dsky: parts.dsky }
}

/** CSM-107 hard-docked with LM-5 Eagle (probe retracted, LM upside down on the docking ring; roll [M]). Gear deployed
 * as in lunar orbit before undocking (default) or opts.lmGear = 'stowed' (translunar coast). */
export function buildApolloCSMDockedLM(opts = {}) {
  const B = buildApolloCSM({ ...opts, probe: 0 })
  const lm = buildLM(opts.lm || {})
  if (opts.lmGear === 'stowed') {
    // translunar coast: gear folded as in the SLA (same fold as saturn-v.mjs) and contact probes off [E]
    const Bm = LM.beam
    for (const [i, g] of lm.legs.entries()) {
      const [ux, uz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][i]
      const pv = new T.Group(), hy = LM.IF - 0.25, hr = Bm + 0.32
      pv.position.set(ux * hr, hy, uz * hr); g.parent.add(pv)
      g.position.set(-ux * hr, -hy, -uz * hr); pv.add(g)
      pv.quaternion.setFromAxisAngle(new T.Vector3(-uz, 0, ux).normalize(), -146 * D2R)
      pv.scale.setScalar(0.78)
    }
    for (const p of lm.probes) p.visible = false
  }
  // LM frame: y up from the footpads, tunnel top at LM.tunnel.y1, its axis at z = LM.tunnel.z; flip about z
  lm.root.rotation.z = Math.PI
  lm.root.position.set(0, C.ring.y1 + LM.tunnel.y1, LM.tunnel.z)
  B.root.add(lm.root)
  markPivot(lm.root, 'LM_undock', [0, C.ring.y1, 0], [0, 1, 0])
  B.root.name = 'Apollo 11 CSM Columbia docked with LM Eagle'
  B.lm = lm
  return B
}
