// Rockets: real engines and fins from the model kit; tanks, joints, stringers and paint generated from the design
// (diameter, tank length, engine count, fuel). y = 0 at the nozzle exits of each stage.
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { FuelId } from './data.ts'
import type { Rocket, StageInfo } from './sim.ts'
import { engineModel, kit } from './assets.ts'
import { engineRing } from './plume.ts'
import { relief, solarTex, type Relief } from './relief.ts'
import { rng, beam } from './world.ts'

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), TAU = Math.PI * 2
let logo: HTMLImageElement | null = null
export const setLogo = (i: HTMLImageElement) => { logo = i }

const std = (color: number, roughness: number, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
const M = { steel: std(0xb4bac0, 0.34, 0.9), dark: std(0x2b2e33, 0.55, 0.4), black: std(0x17191c, 0.55, 0.05), white: std(0xd0cdc5, 0.42), red: std(0x9c1710, 0.4), cream: std(0xe2c987, 0.5), alu: std(0x9da3a6, 0.45, 0.85), titan: std(0x8d867c, 0.38, 0.85), foam: std(0xb9622a, 0.93) }
M.dark.side = T.DoubleSide
interface Paint { base: string; band: string; ink: string; metal: T.MeshStandardMaterial }
const PAINT: Record<FuelId, Paint> = { bp: { base: '#8e130b', band: '#dcc07a', ink: '#f0dfae', metal: M.red }, eth: { base: '#d3d0c7', band: '#15171b', ink: '#15171b', metal: M.white }, ker: { base: '#d6d4cc', band: '#c8401c', ink: '#14213d', metal: M.white }, hyd: { base: '#b9622a', band: '#1f5fb8', ink: '#f4ead8', metal: M.white } }

function skin(s: StageInfo, i: number, first: boolean) {
  const W = 2048, circ = Math.PI * s.d, H = Math.min(4096, Math.max(256, Math.round(W * s.tankLen / circ / 64) * 64)), c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!, foam = s.fuel === 'hyd' && first, bp = s.fuel === 'bp', P = s.fuel === 'hyd' && !first ? { ...PAINT.ker, band: '#1f5fb8' } : PAINT[s.fuel], R = rng(11 + i * 7), m = W / circ, my = H / s.tankLen, D = s.d * my
  g.fillStyle = P.base; g.fillRect(0, 0, W, H)
  const wash = (n: number, rgb: () => string, alpha: () => number, w: number, h: number) => { for (let k = 0; k < n; k++) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1), C = rgb(); q.addColorStop(0, `rgba(${C},${alpha()})`); q.addColorStop(1, `rgba(${C},0)`); g.save(); g.translate(R() * W, R() * H); g.scale(w * (0.4 + R()), h * (0.4 + R())); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore() } }
  if (foam) {   // sprayed insulation: darkens in the Sun in blotches and bands
    wash(150, () => R() < 0.5 ? '92,42,14' : '226,142,70', () => 0.05 + R() * 0.11, 190, 150); for (let y = 0; y < H; y += 5 + R() * 12) { g.fillStyle = `rgba(${R() < 0.5 ? '80,36,12' : '240,160,90'},${R() * 0.06})`; g.fillRect(0, y, W, 2 + R() * 6) }
  } else {      // painted sheets: each panel a shade of its own, faint runs and grime
    const pw = W / Math.max(6, Math.round(circ)); for (let y = 0, r = 0; y < H; y += my, r++) for (let x = r % 2 ? -pw / 2 : 0; x < W; x += pw) { g.fillStyle = `rgba(${R() < 0.5 ? '30,34,42' : '255,255,255'},${R() * (bp ? 0.05 : 0.04)})`; g.fillRect(x, y, pw, my); g.fillStyle = 'rgba(44,46,52,.2)'; g.fillRect(x, y, pw, 2); g.fillRect(x, y, 2, my) }
    wash(70, () => R() < 0.6 ? '60,56,50' : '255,255,255', () => 0.02 + R() * 0.04, 160, 130)
  }
  const edge = (y: number, h: number, col: string, x = 0, w = W) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
  if (bp) { const n = Math.max(2, Math.round(s.tankLen / (s.d * 1.5))); for (let k = 0; k < n; k++) if (!first || (k !== n >> 1 && k !== (n >> 1) - 1)) edge(H * (k + 0.5) / n, 0.03 * D, P.band); edge(H - 0.5 * D, 0.22 * D, P.band) }
  else if (s.fuel === 'eth' && first) { const h = Math.min(H * 0.2, 1.25 * D); for (let k = 0; k < 8; k++) { const x = W * (k / 4 - 0.825); if (k % 2) edge(H - h, h, P.band, x, W / 4); else { edge(0, h * 0.8, P.band, x, W / 4); edge(H - h * 2, h, P.band, x, W / 4) } } }
  else if (s.fuel === 'ker' && first) { const h = 0.95 * D; for (let k = 0; k < 8; k += 2) edge(H - h, h, '#17191d', W * k / 8, W / 8); edge(0, 0.3 * D, '#17191d'); edge(0.34 * D, 0.07 * D, P.band) }
  else if (!foam) { edge(H * 0.06, Math.max(0.1 * D, 6), P.band); edge(H - 0.12 * D, 0.12 * D, '#17191d') }
  if (!foam) for (let k = 0; k < 150; k++) { const x = R() * W, y = R() * H, l = (0.3 + R() * 1.6) * my, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(58,50,42,${0.05 + R() * 0.09})`); q.addColorStop(1, 'rgba(58,50,42,0)'); g.fillStyle = q; g.fillRect(x, y, 1 + R() * 3, l) }
  if (!bp) { const y0 = foam ? 0.02 : 0.1, y1 = foam ? 0.3 : 0.5; for (let k = 0; k < 420; k++) { g.fillStyle = `rgba(246,250,255,${(0.03 + R() * 0.06) * (foam ? 0.5 : 1)})`; g.beginPath(); g.ellipse(R() * W, H * (y0 + (y1 - y0) * R()), 12 + R() * 90, 8 + R() * 46, 0, 0, 7); g.fill() } }   // frost on the liquid oxygen tank
  if (first) { const q = g.createLinearGradient(0, H, 0, H - 1.1 * D); q.addColorStop(0, 'rgba(24,20,18,.42)'); q.addColorStop(1, 'rgba(24,20,18,0)'); g.fillStyle = q; g.fillRect(0, H - 1.1 * D, W, 1.1 * D) }
  if (first && H > 500) for (const u of [0.3, 0.8]) {   // name up the side, towards the cameras
    const ns = Math.max(2, Math.round(s.tankLen / (s.d * 1.5))), Y = bp ? H * ((ns >> 1) + 0.5) / ns : H * (foam ? 0.67 : s.fuel === 'eth' ? 0.45 : s.fuel === 'ker' ? 0.4 : 0.52), px = Math.min(bp ? H / ns * 0.076 : 0.26 * D, H * (s.fuel === 'eth' ? 0.025 : 0.036)); g.save(); g.translate(W * u, Y); g.scale(m / my, 1); g.rotate(-Math.PI / 2); g.font = `700 ${px}px "Space Grotesk",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = `${px * 0.14}px`; g.fillStyle = P.ink; g.fillText('MỘT CHÚT VŨ TRỤ', 0, 0); const tw = g.measureText('MỘT CHÚT VŨ TRỤ').width; g.restore()
    const r = 0.15 * s.d, ly = bp ? Y - H / ns : Y - tw / 2 - r * my * 2
    if (logo && ly > H * 0.05) { g.save(); g.fillStyle = bp || foam ? '#1b1410' : P.ink; g.beginPath(); g.ellipse(W * u, ly, r * m * 1.15, r * my * 1.15, 0, 0, 7); g.fill(); g.drawImage(logo, W * u - r * m * 0.85, ly - r * my * 0.85, r * m * 1.7, r * my * 1.7); g.restore() }
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 16; const n = foam ? 1.1 : 0.75
  return new T.MeshPhysicalMaterial({ map: t, normalMap: relief(foam ? 'foam' : bp ? 'case' : 'panel', circ, s.tankLen), normalScale: new T.Vector2(n, n), roughness: foam ? 0.92 : bp ? 0.5 : 0.46, metalness: 0, clearcoat: foam ? 0 : 0.25, clearcoatRoughness: 0.35 })
}

/** Vertical hat stringers round a cylinder or cone, as one geometry. */
function stringers(r0: number, r1: number, y0: number, y1: number, n: number, w: number, h: number) { const b: T.BufferGeometry[] = [], a0 = Math.atan2(r1 - r0, y1 - y0); for (let i = 0; i < n; i++) { const g = new T.BoxGeometry(h, Math.hypot(y1 - y0, r1 - r0), w); g.rotateZ(-a0); g.translate((r0 + r1) / 2 + h * 0.4, (y0 + y1) / 2, 0); g.rotateY(i * TAU / n); b.push(g) } return mergeGeometries(b)! }
/** Ring frame standing proud of the skin. */
const band = (r: number, y: number, w: number, h: number) => new T.LatheGeometry([[r - 0.01, y - w / 2], [r + h, y - w / 2], [r + h, y + w / 2], [r - 0.01, y + w / 2]].map(([a, b]) => new T.Vector2(a, b)), 96)
const bolts = (r: number, y: number, n: number, s: number) => { const b: T.BufferGeometry[] = []; for (let i = 0; i < n; i++) { const g = new T.CylinderGeometry(s, s, s * 1.3, 6); g.rotateZ(Math.PI / 2); g.translate(r, y, 0); g.rotateY(i * TAU / n); b.push(g) } return mergeGeometries(b)! }

export interface StageMesh { g: T.Group; y: number; len: number; glow: T.MeshStandardMaterial[]; ring: ReturnType<typeof engineRing> }
export class RocketMesh {
  g = new T.Group(); stages: StageMesh[] = []; fair: T.Group[] = []; pay = new T.Group(); sat: T.Group[] = []; len = 0; topY = 0; private bin: { dispose(): void }[] = []
  private own<X extends { dispose(): void }>(x: X) { this.bin.push(x); return x }
  private mesh(o: T.Object3D, ge: T.BufferGeometry, m: T.Material, y = 0) { const k = new T.Mesh(this.own(ge), m); k.position.y = y; k.castShadow = k.receiveShadow = true; o.add(k); return k }
  /** A copy of a shared material with relief at its real size on a surface w × h metres. */
  private tuned(b: T.MeshStandardMaterial, k: Relief, w: number, h: number, n = 0.8) { const m = this.own(b.clone()); m.normalMap = this.own(relief(k, w, h)); m.normalScale.set(n, n); return m }
  constructor(r: Rocket, kind: 'up' | 'orbit') {
    let y = 0; r.stages.forEach((s, i) => { this.stage(s, i, y, r.stages[i + 1]); y += s.len }); this.topY = y
    this.fairing(r, y); this.payload(kind, r); this.pay.position.y = y; this.g.add(this.pay); this.len = y + r.fairLen
  }
  private stage(s: StageInfo, i: number, y: number, nx?: StageInfo) {
    const g = new T.Group(), first = i === 0, L0 = s.len - s.tankLen, R = s.d / 2, ring = engineRing(s.n, s.d), bp = s.fuel === 'bp', foam = s.fuel === 'hyd' && first, P = PAINT[s.fuel], circ = TAU * R, top = L0 + s.tankLen, k1 = Math.max(0.35, Math.min(1, s.d / 2)); g.position.y = y
    const mesh = (ge: T.BufferGeometry, m: T.Material, Y = 0) => this.mesh(g, ge, m, Y), around = (a: number, o: T.Mesh, rr: number) => { o.position.x = Math.cos(a) * rr; o.position.z = -Math.sin(a) * rr; o.rotation.y = a; return o }
    const sk = this.own(skin(s, i, first)); this.own(sk.map!); this.own(sk.normalMap!); mesh(new T.CylinderGeometry(R, R, s.tankLen, 128, 1, true).rotateY(-Math.PI / 2), sk, L0 + s.tankLen / 2)
    const dome = (Y: number, up: number, m: T.Material) => mesh(new T.SphereGeometry(R * 0.985, 64, 16, 0, TAU, 0, Math.PI / 2).scale(1, 0.42 * up, 1), m, Y); dome(top, 1, foam ? this.tuned(M.foam, 'foam', circ, s.d) : M.alu); if (!first) { const q = this.own(M.alu.clone()); q.side = T.DoubleSide; dome(L0 + 0.02, -0.75, q) }
    // joints, frames, stringers
    if (bp) { const n = Math.max(2, Math.round(s.tankLen / (s.d * 1.5))); for (let k = 0; k <= n; k++) { const Y = L0 + s.tankLen * k / n; mesh(band(R, Y, 0.11 * k1, 0.028 * k1), M.red); if (k && k < n) { mesh(band(R, Y - 0.1 * k1, 0.03 * k1, 0.02 * k1), M.alu); mesh(bolts(R + 0.028 * k1, Y, Math.round(circ / (0.11 * k1)), 0.013 * k1), M.alu) } } }
    else {
      const a = L0 + s.tankLen * (foam ? 0.66 : s.fuel === 'ker' ? 0.25 : 0.46), h = Math.min(s.d * 0.42, s.tankLen * 0.14), ns = Math.max(24, Math.round(circ / (0.13 * k1)))
      if (first && s.fuel !== 'eth') { mesh(stringers(R, R, a, a + h, ns, 0.045 * k1, 0.034 * k1), foam ? M.foam : M.white); for (const Y of [a, a + h]) mesh(band(R, Y, 0.05 * k1, 0.04 * k1), foam ? M.foam : M.white) }
      for (const Y of [L0, top - 0.03]) mesh(band(R, Y, 0.07 * k1, 0.022 * k1), P.metal); if (!foam) { mesh(bolts(R + 0.022 * k1, L0, Math.round(circ / (0.12 * k1)), 0.011 * k1), M.alu); if (s.fuel === 'eth') for (let k = 1; k < 4; k++) mesh(band(R, L0 + s.tankLen * k / 4, 0.02 * k1, 0.008), M.white) }
    }
    // systems tunnel with clips, and the outside feed line of the large stages
    const tl = s.tankLen * 0.93, tw = 0.16 * k1 + 0.02 * s.d, cl: T.BufferGeometry[] = [], nc = Math.max(3, Math.round(tl / 0.9)); for (let k = 0; k < nc; k++) cl.push(new T.BoxGeometry(0.112 * k1, 0.045 * k1, tw * 1.18).translate(0, (k / (nc - 1) - 0.5) * tl * 0.96, 0))
    around(-Math.PI * 0.08, mesh(new RoundedBoxGeometry(0.1 * k1, tl, tw, 3, 0.025 * k1), bp ? M.cream : M.white, L0 + s.tankLen * 0.49), R + 0.02 * k1); around(-Math.PI * 0.08, mesh(mergeGeometries(cl)!, M.alu, L0 + s.tankLen * 0.49), R + 0.02 * k1)
    if (first && (foam || s.fuel === 'ker')) {
      const fr = 0.055 * s.d, ya = L0 * 0.75, yb = L0 + s.tankLen * (foam ? 0.72 : 0.32), rr = R + fr * 1.25, p = new T.CatmullRomCurve3([V(rr, ya, 0), V(rr, ya + (yb - ya) * 0.3, 0), V(rr, ya + (yb - ya) * 0.6, 0), V(rr, yb - fr * 5, 0), V(rr - fr * 0.6, yb - fr * 1.6, 0), V(R - fr, yb, 0)], false, 'centripetal')
      around(Math.PI * 0.42, mesh(new T.TubeGeometry(p, 90, fr, 20), foam ? M.white : M.alu), 0); const c2: T.BufferGeometry[] = []; for (let Y = ya + 0.8; Y < yb - fr * 6; Y += 1.7) c2.push(new T.TorusGeometry(fr * 1.08, fr * 0.16, 8, 28).rotateX(Math.PI / 2).translate(rr, Y, 0), new T.BoxGeometry(fr * 1.6, fr * 0.3, fr * 0.5).translate(R + fr * 0.2, Y, 0)); if (c2.length) around(Math.PI * 0.42, mesh(mergeGeometries(c2)!, M.alu), 0)
    }
    if (first) {   // tail: skirt with stringers, quilted heat shield, boots round the engines
      const y0 = L0 * 0.34, fl = bp ? R * 1.13 : R * 1.015, sm = this.tuned(bp ? M.red : s.fuel === 'eth' ? M.black : M.white, 'panel', circ, L0)
      mesh(new T.CylinderGeometry(R, fl, L0 - y0, 128, 1, true), sm, (L0 + y0) / 2); if (s.fuel !== 'eth') mesh(stringers(fl, R, y0 + 0.03, L0 - 0.04, Math.max(20, Math.round(circ / (0.2 * k1))), 0.05 * k1, 0.03 * k1), sm); mesh(band(fl, y0 + 0.03 * k1, 0.06 * k1, 0.03 * k1), M.alu)
      mesh(new T.CircleGeometry(fl * 0.995, 96).rotateX(Math.PI / 2), this.tuned(std(0x6c655c, 0.95), 'quilt', s.d, s.d), y0 + 0.05 * k1); mesh(new T.TorusGeometry(fl * 0.985, 0.025 * k1, 8, 96).rotateX(Math.PI / 2), M.dark, y0)
      for (const [x, z] of ring.pos) { const b = mesh(new T.CylinderGeometry(ring.r * 0.72, ring.r * 0.86, 0.16 * k1, 40, 1, true), M.dark, y0 - 0.03 * k1); b.position.x = x; b.position.z = z }
    } else {       // thrust frame and gas bottles, seen once the stage below has gone
      const b: T.BufferGeometry[] = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.5; b.push(new T.SphereGeometry(s.d * 0.085, 24, 16).translate(Math.cos(a) * R * 0.66, L0 * 0.86, Math.sin(a) * R * 0.66)) } mesh(mergeGeometries(b)!, M.titan)
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; mesh(beam(V(Math.cos(a) * R * 0.9, L0, Math.sin(a) * R * 0.9), V(Math.cos(a + 0.4) * ring.r * 0.7, L0 * 0.5, Math.sin(a + 0.4) * ring.r * 0.7), 0.028 * s.d), M.alu) }
    }
    const glow: T.MeshStandardMaterial[] = [], eng = engineModel(s.fuel, !first, glow, (first ? L0 * 0.34 + 0.06 * k1 : L0 * 0.98) / ring.r, q => this.own(q)); for (const m of glow) this.own(m)
    ring.pos.forEach(([x, z], k) => { const e = k ? eng.g.clone() : eng.g; e.scale.setScalar(ring.r); e.position.set(x, 0, z); e.rotation.y = -Math.atan2(z, x || 1e-9) + Math.PI * 0.25; g.add(e) })
    // fins of the two early rockets, from the Redstone model
    if (first && (bp || s.fuel === 'eth')) for (let k = 0; k < 4; k++) { const f = new T.Group(); for (const p of kit.fin_red ?? []) { const m = new T.Mesh(p.geo, bp ? (/white/i.test(p.mat.name) ? M.cream : M.red) : p.mat); m.castShadow = m.receiveShadow = true; f.add(m) } f.scale.setScalar(R * (bp ? 0.8 : 1)); f.rotation.y = Math.PI / 4 + k * Math.PI / 2; const o = R * (bp ? 0.24 : 0.01); f.position.set(Math.cos(f.rotation.y) * o, 0.02, -Math.sin(f.rotation.y) * o); g.add(f) }
    if (nx) {      // the interstage belongs to the lower stage and leaves with it
      const L = nx.len - nx.tankLen, n = Math.max(24, Math.round(circ / (0.16 * k1))), dk = s.fuel === 'hyd' || s.fuel === 'eth' ? M.white : M.black, im = this.tuned(dk, 'panel', circ, L); im.side = T.DoubleSide
      mesh(new T.CylinderGeometry(nx.d / 2, R, L, 128, 1, true), im, s.len + L / 2); mesh(stringers(R, nx.d / 2, s.len + 0.05, s.len + L - 0.05, n, 0.04 * k1, 0.026 * k1), dk); for (const [Y, q] of [[s.len + 0.04 * k1, R], [s.len + L * 0.5, (R + nx.d / 2) / 2], [s.len + L - 0.04 * k1, nx.d / 2]]) mesh(band(q, Y, 0.06 * k1, 0.034 * k1), dk)
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.3, b = mesh(new T.CapsuleGeometry(0.04 * s.d, 0.2 * s.d, 8, 20), M.white, s.len + L * 0.42); b.position.x = Math.cos(a) * (R + 0.02 * s.d); b.position.z = Math.sin(a) * (R + 0.02 * s.d) }
    }
    this.g.add(g); this.stages.push({ g, y, len: s.len, glow, ring })
  }
  /** Ogive shells over the payload, blankets inside. */
  private fairing(r: Rocket, y: number) {
    const fr = r.fairD / 2, top = r.stages[r.stages.length - 1].d / 2, F = r.fairLen, fuel = r.stages[0].fuel, P = PAINT[fuel], pts = [new T.Vector2(top, 0), new T.Vector2(top, F * 0.02), new T.Vector2(fr, F * 0.1)]; for (let i = 0; i <= 6; i++) pts.push(new T.Vector2(fr, F * (0.12 + 0.3 * i / 6))); for (let i = 1; i <= 28; i++) { const u = i / 28; pts.push(new T.Vector2(Math.max(0.0005, fr * Math.sqrt(Math.max(0, 1 - u ** 1.8))), F * (0.42 + 0.58 * u))) }
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g2 = cv.getContext('2d')!, R = rng(31); g2.fillStyle = fuel === 'bp' ? P.base : '#d4d2ca'; g2.fillRect(0, 0, 1024, 1024); for (let k = 0; k < 120; k++) { g2.fillStyle = `rgba(50,48,44,${R() * 0.035})`; g2.fillRect(R() * 1024, R() * 1024, 2 + R() * 90, 30 + R() * 260) } g2.fillStyle = P.band; g2.fillRect(0, 800, 1024, 22); g2.fillStyle = 'rgba(20,22,26,.5)'; for (const x of [0, 1018]) g2.fillRect(x, 0, 6, 1024)
    if (logo) { g2.globalAlpha = 0.95; g2.fillStyle = '#14213d'; g2.beginPath(); g2.ellipse(512, 690, 105, 78, 0, 0, 7); g2.fill(); g2.drawImage(logo, 432, 630, 160, 120); g2.globalAlpha = 1 }
    const ct = this.own(new T.CanvasTexture(cv)); ct.colorSpace = T.SRGBColorSpace; ct.anisotropy = 8; const fm = this.own(new T.MeshPhysicalMaterial({ map: ct, roughness: 0.36, clearcoat: 0.3, normalMap: this.own(relief('panel', Math.PI * fr, F)), normalScale: new T.Vector2(0.4, 0.4) })), inn = this.tuned(std(0xcfc9bb, 0.85), 'quilt', Math.PI * fr, F); inn.side = T.BackSide
    for (let h = 0; h < 2; h++) { const g = new T.Group(), ge = this.own(new T.LatheGeometry(pts, 64, h * Math.PI, Math.PI)), uv = ge.attributes.uv, ps = ge.attributes.position; for (let k = 0; k < uv.count; k++) uv.setY(k, ps.getY(k) / F); for (const m of [fm, inn]) { const k = new T.Mesh(ge, m); k.castShadow = k.receiveShadow = m === fm; if (m === inn) k.scale.set(0.985, 0.995, 0.985); g.add(k) } if (!h) this.mesh(g, band(top, 0.03, 0.05, 0.02), M.alu); g.position.y = y; this.g.add(g); this.fair.push(g) }
  }
  private payload(kind: string, r: Rocket) {
    const p = this.pay, s = Math.min(r.fairD * 0.36, 0.5), add = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, q: T.Object3D = p) => { const k = this.mesh(q, g, m, y); k.position.x = x; k.position.z = z; return k }
    const foil = this.tuned(std(0xd08a1e, 0.22, 1), 'foil', s * 4, s * 1.5, 0.9), silver = this.tuned(std(0xc9ccd0, 0.2, 1), 'foil', s * 3, s * 1.5, 0.9)
    add(new T.CylinderGeometry(s * 0.5, s * 0.9, s * 0.6, 40, 1, true), M.alu, 0, s * 0.3); add(stringers(s * 0.9, s * 0.5, 0.01, s * 0.6, 24, s * 0.03, s * 0.03), M.alu); add(band(s * 0.5, s * 0.6, s * 0.06, s * 0.05), M.steel)
    if (kind === 'up') {   // sounding payload: instrument can with windows and a foil nose
      add(new T.CylinderGeometry(s * 0.8, s * 0.8, s * 1.7, 48), M.white, 0, s * 1.45); for (const y of [0.64, 1.45, 2.26]) add(band(s * 0.8, s * y, s * 0.06, s * 0.03), M.alu); add(band(s * 0.8, s * 1.9, s * 0.14, s * 0.012), M.red); add(new T.ConeGeometry(s * 0.8, s, 48), foil, 0, s * 2.8)
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, x = Math.cos(a) * s * 0.8, z = Math.sin(a) * s * 0.8; add(new T.CylinderGeometry(s * 0.17, s * 0.17, s * 0.06, 24), M.black, x, s * 1.4, z).rotation.set(0, -a, Math.PI / 2); add(new T.TorusGeometry(s * 0.17, s * 0.025, 8, 24), M.steel, x * 1.04, s * 1.4, z * 1.04).rotation.y = Math.PI / 2 - a } return
    }
    const c = new T.Group(); c.position.y = s * 1.5; p.add(c); add(new RoundedBoxGeometry(s * 1.25, s * 1.5, s * 1.25, 3, s * 0.05), foil, 0, 0, 0, c); add(new T.BoxGeometry(s, s * 1.1, s * 0.04), silver, 0, 0, s * 0.635, c); add(new T.BoxGeometry(s * 0.5, s * 0.35, s * 0.2), M.white, s * 0.2, s * 0.3, s * 0.7, c); add(new T.CylinderGeometry(s * 0.16, s * 0.18, s * 0.4, 28), M.black, -s * 0.3, -s * 0.25, s * 0.75, c).rotation.x = Math.PI / 2; add(new T.CylinderGeometry(s * 0.5, s * 0.5, s * 0.06, 40), M.alu, 0, s * 0.78, 0, c)
    const dp: T.Vector2[] = []; for (let i = 0; i <= 14; i++) { const u = i / 14; dp.push(new T.Vector2(s * 0.62 * u + 1e-4, s * 0.2 * u * u)) } const wm = this.own(std(0xefece4, 0.45)); wm.side = T.DoubleSide; add(new T.LatheGeometry(dp, 56), wm, 0, s * 0.92, 0, c); add(new T.CylinderGeometry(s * 0.06, s * 0.09, s * 0.1, 20), M.alu, 0, s * 1.36, 0, c); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; add(beam(V(Math.cos(a) * s * 0.5, s * 1.06, Math.sin(a) * s * 0.5), V(0, s * 1.36, 0), s * 0.02), M.steel, 0, 0, 0, c) } add(new T.CylinderGeometry(s * 0.1, s * 0.1, s * 0.16, 20), M.steel, 0, s * 0.85, 0, c)
    const pm = this.own(std(0xffffff, 0.22, 0.35)); pm.map = solarTex()
    for (const sd of [-1, 1]) { const w = new T.Group(); w.position.set(sd * s * 0.64, 0, 0); c.add(w); const arm = new T.Group(); w.add(arm); for (let k = 0; k < 3; k++) { const X = sd * s * (0.95 + k * 1.22); add(new T.BoxGeometry(s * 1.15, s * 1.35, s * 0.035), M.alu, X, 0, 0, arm); add(new T.PlaneGeometry(s * 1.1, s * 1.3), pm, X, 0, s * 0.02, arm); add(new T.PlaneGeometry(s * 1.1, s * 1.3), M.dark, X, 0, -s * 0.02, arm).rotation.y = Math.PI; for (const q of [-0.4, 0.4]) add(new T.CylinderGeometry(s * 0.025, s * 0.025, s * 0.1, 10), M.steel, X + sd * s * 0.6, q * s, 0, arm) } add(new T.BoxGeometry(s * 0.4, s * 0.06, s * 0.06), M.steel, sd * s * 0.16, 0, 0, arm); this.sat.push(arm) }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; add(new T.CylinderGeometry(s * 0.012, s * 0.02, s * 1.8, 8), M.steel, Math.cos(a) * s * 1.1, -s * 1.05, Math.sin(a) * s * 1.1, c).quaternion.setFromUnitVectors(V(0, 1, 0), V(-Math.cos(a) * 0.75, 0.75, -Math.sin(a) * 0.75).normalize()) }
    this.deploy(0)
  }
  /** Solar panels: 0 folded, 1 open. */
  deploy(k: number) { for (const a of this.sat) a.scale.x = 0.06 + 0.94 * k }
  heat(i: number, k: number) { for (const m of this.stages[i]?.glow ?? []) m.emissiveIntensity = k * 5 }
  dispose() { for (const o of this.bin) o.dispose(); this.bin.length = 0; this.g.removeFromParent() }
}
