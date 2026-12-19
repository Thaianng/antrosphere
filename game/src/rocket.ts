// Procedural rockets: every part is generated from the design (diameter, tank length, engine count, fuel), y = 0 at the nozzle exits.
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { FUELS, type FuelId } from './data.ts'
import type { Rocket, StageInfo } from './sim.ts'
import { rng, beam } from './world.ts'

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const std = (color: number, roughness: number, metalness = 0, extra: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
const M = { steel: std(0xb9c0c6, 0.32, 0.85), dark: std(0x2b2e33, 0.55, 0.5), bell: std(0x6b5a4c, 0.36, 0.9, { side: T.DoubleSide }), gold: std(0xd9a032, 0.28, 0.95), black: std(0x15171a, 0.6, 0.1), white: std(0xf2efe8, 0.38), fin: std(0xd8402a, 0.42), solar: std(0x16265c, 0.2, 0.4) }
let logo: HTMLImageElement | null = null
export const setLogo = (i: HTMLImageElement) => { logo = i }

const PAINT: Record<FuelId, { base: string; band: string; ink: string }> = { bp: { base: '#c92a1e', band: '#f2b632', ink: '#ffe9b0' }, eth: { base: '#f5f1e6', band: '#1b1d22', ink: '#1b1d22' }, ker: { base: '#f7f5ef', band: '#e8512b', ink: '#14213d' }, hyd: { base: '#f4f7fa', band: '#1f6fd6', ink: '#14213d' } }
function skin(s: StageInfo, i: number, first: boolean) {
  const W = 2048, circ = Math.PI * s.d, H = Math.min(2048, Math.max(256, Math.round(W * s.tankLen / circ / 64) * 64)), c = document.createElement('canvas'); c.width = W; c.height = H
  const b = document.createElement('canvas'); b.width = W; b.height = H; const g = c.getContext('2d')!, q = b.getContext('2d')!, P = PAINT[s.fuel], R = rng(11 + i * 7), m = W / circ, my = H / s.tankLen
  g.fillStyle = P.base; g.fillRect(0, 0, W, H); q.fillStyle = '#808080'; q.fillRect(0, 0, W, H)
  for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,40,45' : '255,255,255'},${R() * 0.035})`; g.fillRect(R() * W, R() * H, 20 + R() * 300, 10 + R() * 200) }
  const rings = Math.max(2, Math.round(s.tankLen / 1.6)), ring = (y: number, w: number) => { g.fillStyle = 'rgba(20,24,30,.28)'; g.fillRect(0, y, W, w); q.fillStyle = '#4a4a4a'; q.fillRect(0, y, W, w); q.fillStyle = '#b0b0b0'; q.fillRect(0, y + w, W, w) }
  if (s.fuel === 'bp') {   // a giant firework: red paper, gold bands, stars
    for (const f of [0, 0.5, 0.93]) { g.fillStyle = P.band; g.fillRect(0, H * f, W, H * 0.07) }
    g.fillStyle = P.band; for (let k = 0; k < 90; k++) { const x = R() * W, y = H * (0.1 + R() * 0.82), r = 10 + R() * 26; g.beginPath(); for (let a = 0; a < 10; a++) { const t = a * Math.PI / 5, rr = a % 2 ? r * 0.42 : r; g.lineTo(x + Math.sin(t) * rr, y - Math.cos(t) * rr) } g.fill() }
    for (let k = 1; k < rings; k++) ring(H * k / rings, 2)
  } else {
    for (let k = 1; k < rings; k++) ring(H * k / rings, Math.max(2, 0.012 * my))
    for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(20,24,30,.13)'; g.fillRect(W * k / 8, 0, 2, H) }
    if (s.fuel === 'eth' && first) { const h = Math.min(H * 0.13, 0.9 * s.d * my); g.fillStyle = P.band; for (let a = 0; a < 2; a++) for (let k = 0; k < 8; k++) if ((k + a) % 2) g.fillRect(W * k / 8, H - h * (a + 1), W / 8, h) }
    else { g.fillStyle = P.band; g.fillRect(0, H * 0.05, W, Math.max(0.35 * my, H * 0.045)); if (first) { g.fillRect(0, H - 0.8 * my, W, 0.8 * my); g.fillStyle = P.ink; g.fillRect(0, H - 1.05 * my, W, 0.14 * my) } }
    const fr = g.createLinearGradient(0, H * 0.55, 0, H * 0.95); fr.addColorStop(0, 'rgba(255,255,255,0)'); fr.addColorStop(0.5, 'rgba(255,255,255,.35)'); fr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = fr; g.fillRect(0, H * 0.55, W, H * 0.4)
  }
  if (first && H > 500) for (const u of [0.22, 0.72]) {   // name up the side, towards the cameras
    g.save(); g.translate(W * u, H * (s.fuel === 'eth' ? 0.47 : 0.55)); g.scale(m / my, 1); g.rotate(-Math.PI / 2); const px = Math.min(0.42 * s.d * my, H * (s.fuel === 'eth' ? 0.05 : 0.064)); g.font = `700 ${px}px "Space Grotesk",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = P.ink; g.fillText('MỘT CHÚT VŨ TRỤ', 0, 0); g.restore()
    if (logo) { const r = 0.3 * s.d; g.save(); g.globalCompositeOperation = s.fuel === 'bp' ? 'source-over' : 'source-over'; g.fillStyle = P.ink; g.beginPath(); g.ellipse(W * u, H * 0.16, r * m * 1.15, r * my * 1.15, 0, 0, 7); g.fill(); g.drawImage(logo, W * u - r * m * 0.85, H * 0.16 - r * my * 0.85, r * m * 1.7, r * my * 1.7); g.restore() }
  }
  const t = new T.CanvasTexture(c), bt = new T.CanvasTexture(b); t.colorSpace = T.SRGBColorSpace; for (const x of [t, bt]) { x.wrapS = T.RepeatWrapping; x.anisotropy = 8 }
  return new T.MeshPhysicalMaterial({ map: t, bumpMap: bt, bumpScale: 1.2, roughness: s.fuel === 'bp' ? 0.62 : 0.34, metalness: 0.02, clearcoat: s.fuel === 'bp' ? 0 : 0.35, clearcoatRoughness: 0.3 })
}
function bellGeo(r: number, len: number, vac: boolean) { const p: T.Vector2[] = [], th = r * (vac ? 0.2 : 0.32); for (let i = 0; i <= 18; i++) { const u = i / 18; p.push(new T.Vector2(th + (r - th) * Math.pow(u, 0.62), -len * u)) } const g = new T.LatheGeometry(p, 36); const c = new T.CylinderGeometry(th * 1.5, th, len * 0.28, 20, 1); c.translate(0, len * 0.14, 0); const cap = new T.SphereGeometry(th * 1.5, 18, 8, 0, 7, 0, 1.57); cap.translate(0, len * 0.28, 0); return mergeGeometries([g, c, cap])! }
/** Engine positions on a circle (plus a centre one when there are 5 or more). */
export function engineRing(n: number, d: number) { const c = n >= 5 || n === 1 ? 1 : 0, k = n - c, rr = n === 1 ? 0 : d * (n === 2 ? 0.23 : n <= 4 ? 0.27 : 0.33), out: [number, number][] = []; if (c) out.push([0, 0]); for (let i = 0; i < k; i++) { const a = i * 2 * Math.PI / k + (k === 4 ? Math.PI / 4 : 0); out.push([Math.cos(a) * rr, Math.sin(a) * rr]) } return { pos: out, rr, centre: !!c, r: n === 1 ? d * 0.3 : Math.min(d * 0.2, rr * Math.sin(Math.PI / Math.max(2, k)) * 0.86) } }

export interface StageMesh { g: T.Group; y: number; len: number; noz: number; glow: T.MeshStandardMaterial; ring: ReturnType<typeof engineRing> }
export class RocketMesh {
  g = new T.Group(); stages: StageMesh[] = []; fair: T.Group[] = []; pay = new T.Group(); sat: T.Group[] = []; len = 0; topY = 0
  constructor(r: Rocket, kind: 'up' | 'orbit') {
    let y = 0
    r.stages.forEach((s, i) => {
      const g = new T.Group(), f = FUELS[s.fuel], first = i === 0, engLen = s.len - s.tankLen, R = s.d / 2, ring = engineRing(s.n, s.d); g.position.y = y
      const mesh = (ge: T.BufferGeometry, m: T.Material, Y = 0) => { const k = new T.Mesh(ge, m); k.position.y = Y; k.castShadow = k.receiveShadow = true; g.add(k); return k }
      const body = new T.CylinderGeometry(R, R, s.tankLen, 72, 1, true); body.rotateY(-Math.PI / 2); mesh(body, skin(s, i, first), engLen + s.tankLen / 2)
      if (first) mesh(new T.CylinderGeometry(R, R * 1.02, engLen * 0.55, 72, 1, true), s.fuel === 'bp' ? M.gold : M.dark, engLen * 0.725)   // skirt
      mesh(new T.CircleGeometry(R * 0.99, 48).rotateX(Math.PI / 2), M.steel, engLen * (first ? 0.47 : 1)); mesh(new T.SphereGeometry(R, 48, 10, 0, 7, 0, 0.6).scale(1, 0.45, 1).translate(0, -R * 0.37, 0), M.steel, engLen + s.tankLen)
      const glow = M.bell.clone(); glow.emissive = new T.Color(1, 0.28, 0.06); glow.emissiveIntensity = 0
      const bl = engLen * (first ? 0.85 : 0.92), bg = bellGeo(ring.r, bl * 0.75, !first); for (const [x, z] of ring.pos) { const k = mesh(bg, glow, bl * 0.75); k.position.x = x; k.position.z = z }
      for (const [x, z] of ring.pos) { const k = mesh(new T.CylinderGeometry(ring.r * 0.14, ring.r * 0.14, engLen * 0.5, 8), M.steel, engLen * 0.75); k.position.x = x + ring.r * 0.75; k.position.z = z }
      // raceway and four fins at the bottom
      const rw = mesh(new T.BoxGeometry(R * 0.1, s.tankLen * 0.94, R * 0.2), s.fuel === 'bp' ? M.gold : M.white, engLen + s.tankLen / 2); rw.position.z = -R * 1.02; rw.rotation.y = Math.PI / 2
      if (first) { const sh = new T.Shape(), a = s.d * 0.62, b = s.d * 0.95; sh.moveTo(0, 0); sh.lineTo(a, -a * 0.28); sh.lineTo(a, a * 0.22); sh.lineTo(0, b); const fg = new T.ExtrudeGeometry(sh, { depth: R * 0.07, bevelEnabled: true, bevelSize: R * 0.02, bevelThickness: R * 0.02, bevelSegments: 2 }); fg.translate(0, 0, -R * 0.035); for (let k = 0; k < 4; k++) { const fn = mesh(fg, s.fuel === 'bp' ? M.gold : s.fuel === 'eth' ? M.black : s.fuel === 'hyd' ? std(0x1f6fd6, 0.4) : M.fin, engLen * 0.55); fn.rotation.y = Math.PI / 4 + k * Math.PI / 2; fn.position.x = Math.cos(fn.rotation.y) * R * 0.97; fn.position.z = -Math.sin(fn.rotation.y) * R * 0.97 } }
      const nx = r.stages[i + 1]   // interstage belongs to the lower stage and leaves with it
      if (nx) { const L = nx.len - nx.tankLen, g1 = mesh(new T.CylinderGeometry(nx.d / 2, R, L, 72, 1, true), std(0x23272d, 0.5, 0.2, { side: T.DoubleSide }), s.len + L / 2); void g1; const rib: T.BufferGeometry[] = []; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; rib.push(beam(V(Math.cos(a) * R, -L / 2, Math.sin(a) * R), V(Math.cos(a) * nx.d / 2, L / 2, Math.sin(a) * nx.d / 2), R * 0.035)) } mesh(mergeGeometries(rib)!, M.steel, s.len + L / 2) }
      void f; this.g.add(g); this.stages.push({ g, y, len: s.len, noz: 0, glow, ring }); y += s.len
    })
    // fairing halves over the payload
    this.topY = y; const fr = r.fairD / 2, top = r.stages[r.stages.length - 1].d / 2, pts = [new T.Vector2(top, 0), new T.Vector2(fr, r.fairLen * 0.12), new T.Vector2(fr, r.fairLen * 0.45)]; for (let i = 1; i <= 16; i++) { const u = i / 16; pts.push(new T.Vector2(fr * Math.sqrt(Math.max(0, 1 - u ** 1.7)), r.fairLen * (0.45 + 0.55 * u))) }
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const cg = cv.getContext('2d')!, P = PAINT[r.stages[0].fuel]; cg.fillStyle = P.base; cg.fillRect(0, 0, 64, 256); cg.fillStyle = P.band; cg.fillRect(0, 0, 64, 62); cg.fillRect(0, 200, 64, 10); const ct = new T.CanvasTexture(cv); ct.colorSpace = T.SRGBColorSpace; const fm = new T.MeshPhysicalMaterial({ map: ct, roughness: 0.34, clearcoat: 0.3, side: T.DoubleSide })
    for (let h = 0; h < 2; h++) { const g = new T.Group(), k = new T.Mesh(new T.LatheGeometry(pts, 40, h * Math.PI, Math.PI), fm); k.castShadow = k.receiveShadow = true; g.add(k); g.position.y = y; this.g.add(g); this.fair.push(g) }
    this.payload(kind, r); this.pay.position.y = y; this.g.add(this.pay); this.len = y + r.fairLen
  }
  private payload(kind: string, r: Rocket) {
    const p = this.pay, s = Math.min(r.fairD * 0.36, 0.5), add = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, q: T.Object3D = p) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; q.add(k); return k }
    add(new T.CylinderGeometry(s * 0.5, s * 0.9, s * 0.6, 24), M.dark, 0, s * 0.3)
    if (kind === 'up') { add(new T.CylinderGeometry(s * 0.8, s * 0.8, s * 1.7, 32), M.white, 0, s * 1.45); add(new T.TorusGeometry(s * 0.81, s * 0.05, 8, 40), M.fin, 0, s * 1.9).rotation.x = Math.PI / 2; add(new T.ConeGeometry(s * 0.8, s * 1, 32), M.gold, 0, s * 2.8); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; add(new T.CylinderGeometry(s * 0.17, s * 0.17, s * 0.06, 16), M.black, Math.cos(a) * s * 0.8, s * 1.4, Math.sin(a) * s * 0.8).rotation.set(0, -a, Math.PI / 2) } return }
    const c = new T.Group(); c.position.y = s * 1.5; p.add(c); add(new T.CylinderGeometry(s * 0.85, s * 0.85, s * 1.5, 8), M.gold, 0, 0, 0, c); add(new T.CylinderGeometry(s * 0.62, s * 0.62, s * 0.1, 24), M.white, 0, s * 0.8, 0, c); const dish = add(new T.SphereGeometry(s * 0.6, 28, 10, 0, 7, 0, 0.9), new T.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.4, side: T.DoubleSide }), 0, s * 1.45, 0, c); dish.rotation.x = Math.PI; add(new T.CylinderGeometry(s * 0.02, s * 0.02, s * 0.8, 6), M.steel, 0, s * 1.2, 0, c)
    for (const sd of [-1, 1]) { const w = new T.Group(); w.position.set(sd * s * 0.85, 0, 0); c.add(w); const arm = new T.Group(); w.add(arm); for (let k = 0; k < 3; k++) { const pan = add(new T.BoxGeometry(s * 1.15, s * 1.35, s * 0.05), M.solar, sd * s * (0.85 + k * 1.22), 0, 0, arm); void pan; add(new T.BoxGeometry(s * 1.18, s * 0.04, s * 0.07), M.steel, sd * s * (0.85 + k * 1.22), 0, 0, arm); for (const q of [-0.68, 0.68]) add(new T.BoxGeometry(s * 1.2, s * 0.05, s * 0.08), M.steel, sd * s * (0.85 + k * 1.22), q * s, 0, arm) } add(new T.BoxGeometry(s * 0.3, s * 0.05, s * 0.05), M.steel, sd * s * 0.12, 0, 0, arm); this.sat.push(arm) }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, q = add(beam(V(0, 0, 0), V(Math.cos(a) * s * 1.6, -s * 1.5, Math.sin(a) * s * 1.6), s * 0.035), M.steel, Math.cos(a) * s * 0.7, -s * 0.6, Math.sin(a) * s * 0.7, c); void q }
    this.deploy(0)
  }
  /** Solar panels: 0 folded, 1 open. */
  deploy(k: number) { for (const a of this.sat) a.scale.x = 0.06 + 0.94 * k }
  heat(i: number, k: number) { const m = this.stages[i]?.glow; if (m) m.emissiveIntensity = k * 5 }
  dispose() { this.g.traverse(o => { const m = o as T.Mesh; if (m.isMesh) { m.geometry.dispose(); const t = m.material as T.MeshStandardMaterial; if (t.map) { t.map.dispose(); t.bumpMap?.dispose(); t.dispose() } } }); this.g.removeFromParent() }
}

// --- Exhaust: ray-marched through a box hanging from the nozzles ---
const PV = `varying vec3 vL;void main(){vL=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const PF = `precision highp float;varying vec3 vL;uniform vec3 uO,uCol;uniform float uR,uLen,uW,uExp,uT,uThr,uRing,uN,uCen,uBlue;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 d=normalize(vL-uO);vec3 bmin=vec3(-uW,-uLen,-uW),bmax=vec3(uW,0.,uW),a=(bmin-uO)/d,b=(bmax-uO)/d,mi=min(a,b),ma=max(a,b);float t0=max(max(mi.x,mi.y),max(mi.z,0.)),t1=min(ma.x,min(ma.y,ma.z));if(t1<=t0)discard;
 float R0=uRing+uR,st=(t1-t0)/34.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 c=vec3(0.);
 for(int i=0;i<34;i++){vec3 p=uO+d*(t0+(float(i)+j)*st);float s=-p.y,r=length(p.xz);
  float th=atan(p.z,p.x),k=6.2831853/max(uN,1.),tt=mod(th+k*.5+(uN>3.5&&uN<4.5?-.7853982:0.),k)-k*.5;float dr=length(vec2(cos(tt)*r-uRing,sin(tt)*r));if(uCen>.5)dr=min(dr,r);
  float mg=uRing>0.?smoothstep(uR*2.,uRing*5.+uR*6.,s):1.,e=mix(dr/uR,r/R0,mg),x=s/R0,w=1.+x*mix(.045,.62,uExp)+mix(.25,1.1,uExp)*(1.-exp(-x*1.2))*uExp;
  float turb=n3(vec3(p.x,p.y+uT*uR*55.,p.z)/(R0*(.5+.12*x)))-.5;float q=e/w+turb*(.12+.05*x)*(1.-uExp*.6);
  float ax=exp(-s/(uLen*.3))*smoothstep(uLen,uLen*.55,s),core=exp(-q*q*2.6);
  float di=(1.-uExp)*exp(-x*.085)*pow(.5+.5*cos(x*2.05),7.)*exp(-pow(e/.42,2.))*step(.05,x);
  float in_=core*ax/pow(w,1.35)*(.9+.5*turb);
  vec3 hot=mix(uCol,vec3(1.,.93,.8),clamp(exp(-x*.3)*exp(-e*e*3.)*(1.-uBlue*.4),0.,1.)*.8);
  c+=(hot*in_*(1.+3.*exp(-x*.5))+mix(vec3(1.,.9,.7),vec3(.75,.85,1.),uBlue)*di*2.6*ax)*st;}
 gl_FragColor=vec4(min(c/R0*uThr*mix(11.,5.,uBlue)*mix(1.,.5,uExp),vec3(180.)),1.);}`
export class Plume {
  m: T.ShaderMaterial; mesh: T.Mesh; light = new T.PointLight(0xffa860, 0, 0, 1.6)
  constructor() { this.m = new T.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide, uniforms: Object.fromEntries(['uR', 'uLen', 'uW', 'uExp', 'uT', 'uThr', 'uRing', 'uN', 'uCen', 'uBlue'].map(k => [k, { value: 0 }])) }); this.m.uniforms.uO = { value: new T.Vector3() }; this.m.uniforms.uCol = { value: new T.Vector3(1, 0.6, 0.2) }; const g = new T.BoxGeometry(1, 1, 1); this.mesh = new T.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5 }
  /** Place under parent at height y; e = expansion 0 (sea level) … 1 (vacuum). */
  set(parent: T.Object3D, y: number, ring: ReturnType<typeof engineRing>, fuel: FuelId, thr: number, e: number, time: number, cam: T.Vector3, floor = Infinity) {
    const on = thr > 0.02; this.mesh.visible = on; this.light.intensity = 0; if (!on) return
    if (this.mesh.parent !== parent) parent.add(this.mesh, this.light)
    const u = this.m.uniforms, n = ring.pos.length - (ring.centre ? 1 : 0), R0 = ring.rr + ring.r, solid = fuel === 'bp', L = Math.min(R0 * (fuel === 'hyd' ? 30 : solid ? 26 : 34) * (1 + e * 1.2) * (0.5 + 0.5 * thr), floor), W = R0 * Math.max(3.4, 1 + (L / R0) * (0.05 + 0.62 * e) * 1.4)
    u.uR.value = ring.r; u.uRing.value = ring.rr; u.uN.value = n; u.uCen.value = ring.centre ? 1 : 0; u.uLen.value = L; u.uW.value = W; u.uExp.value = e; u.uT.value = time; u.uThr.value = thr; u.uBlue.value = fuel === 'hyd' ? 1 : fuel === 'eth' ? 0.25 : 0; (u.uCol.value as T.Vector3).fromArray(FUELS[fuel].flame)
    // the box is expressed in plume space; geometry is rebuilt only through these attributes
    const p = this.mesh.geometry.attributes.position as T.BufferAttribute, o = new T.BoxGeometry(W * 2, L, W * 2).translate(0, -L / 2, 0).attributes.position as T.BufferAttribute; (p.array as Float32Array).set(o.array as Float32Array); p.needsUpdate = true
    this.mesh.position.set(0, y, 0); this.light.position.set(0, y - R0 * 4, 0); this.light.intensity = thr * R0 * R0 * 900 * (1 - e * 0.8) * (0.9 + 0.1 * Math.sin(time * 61)); this.light.color.setRGB(FUELS[fuel].flame[0], FUELS[fuel].flame[1], FUELS[fuel].flame[2])
    this.mesh.updateWorldMatrix(true, false); (u.uO.value as T.Vector3).copy(cam).applyMatrix4(this.mesh.matrixWorld.clone().invert())
  }
}
