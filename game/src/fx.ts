// Smoke, fireballs and debris. Every particle is a pure function of (flight record, time), so any frame can be rendered on its own.
import * as T from 'three'
import { RE, OMEGA, FUELS, type FuelId } from './data.ts'
import type { Flight, Sample } from './sim.ts'
import { BASE, SUN, rng, type World } from './world.ts'

const ss = T.MathUtils.smoothstep
/** Pad-frame position and body direction of a sample. */
export function place(s: { x: number; y: number; t: number }, out = new T.Vector3()) { const r = Math.hypot(s.x, s.y), p = Math.atan2(s.x, s.y) - OMEGA * s.t; return out.set(r * Math.sin(p), r * Math.cos(p) - RE + BASE, 0) }
export const bodyAngle = (s: Sample) => s.phi + s.att

function atlas() {   // 2 × 2 soft cauliflower puffs: r = density, g/b = fake normal
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n * 2; const g = c.getContext('2d')!, R = rng(5)
  for (let k = 0; k < 4; k++) {
    const h = new Float32Array(n * n), blobs: number[][] = []; for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 0.27; blobs.push([0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0.05 + R() * 0.13 * (1.25 - r * 2)]) }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n; let m = 0; for (const [bx, by, br] of blobs) { const d = ((u - bx) ** 2 + (v - by) ** 2) / (br * br); if (d < 1) m = Math.max(m, Math.sqrt(1 - d) * br * 6) } const soft = Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) / 0.47); h[y * n + x] = Math.min(1, m * 0.62 + soft * 0.55) * Math.min(1, soft * 3.2) }
    for (let p = 0; p < 2; p++) { const q = h.slice(); for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += q[(y + j) * n + x + i]; h[y * n + x] = s / 9 } }
    const im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, hx = h[y * n + Math.min(n - 1, x + 2)] - h[y * n + Math.max(0, x - 2)], hy = h[Math.min(n - 1, y + 2) * n + x] - h[Math.max(0, y - 2) * n + x]; im.data[i * 4] = h[i] * 255; im.data[i * 4 + 1] = 128 - hx * 420; im.data[i * 4 + 2] = 128 + hy * 420; im.data[i * 4 + 3] = 255 } g.putImageData(im, (k % 2) * n, (k >> 1) * n)
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; return t
}
const VS = `attribute vec4 iPos;attribute vec4 iDat;attribute vec4 iCol;varying vec2 vU;varying vec4 vC;varying vec4 vD;varying vec2 vR;void main(){vec4 m=modelViewMatrix*vec4(iPos.xyz,1.);float c=cos(iDat.x),s=sin(iDat.x);vec2 q=mat2(c,s,-s,c)*position.xy;m.xy+=q*iPos.w;vU=(uv+vec2(mod(iDat.y,2.),floor(iDat.y*.5)))*.5;vC=iCol;vD=iDat;vR=vec2(c,s);vC.a*=smoothstep(1.,11.,-m.z-iPos.w*.35);gl_Position=projectionMatrix*m;}`
const FS = `precision highp float;uniform sampler2D map;uniform vec3 uSunV,uSunE,uSky,uUpV;varying vec2 vU;varying vec4 vC,vD;varying vec2 vR;
vec3 bb(float t){return vec3(1.,.34,.07)*smoothstep(0.,.45,t)*3.2+vec3(1.,.42,.08)*smoothstep(.3,.8,t)*5.+vec3(1.,.72,.3)*smoothstep(.78,1.,t)*7.;}
void main(){vec4 x=texture(map,vU);float a=smoothstep(.03,.85,x.r)*vC.a;if(a<.004)discard;vec2 n=(x.gb-.5)*2.;n=mat2(vR.x,vR.y,-vR.y,vR.x)*n;vec3 N=normalize(vec3(n*1.2,.75));
 float l=clamp(dot(N,uSunV)*.55+.45,0.,1.);l=mix(l,1.,.08)*(.42+.58*x.r);l=pow(l,1.9);vec3 c=vC.rgb*(uSunE*l*.3+uSky*(.4+.5*dot(N,uUpV)));c+=bb(clamp(vD.z*(.55+.75*x.r),0.,1.))+vec3(1.,.5,.18)*vD.w*(.4+x.r);gl_FragColor=vec4(c*a,a);}`

export class Fx {
  n = 3400; geo = new T.InstancedBufferGeometry(); m: T.ShaderMaterial; mesh: T.Mesh; pos: Float32Array; dat: Float32Array; col: Float32Array; k = 0; private a: T.InstancedBufferAttribute[]; private tmp = new T.Vector3(); debris: T.InstancedMesh; private seeds: number[][] = []; org = new T.Vector3(); private key: { d: number; i: number }[] = []
  constructor(w: World) {
    const q = new T.PlaneGeometry(2, 2); this.geo.index = q.index; this.geo.setAttribute('position', q.attributes.position); this.geo.setAttribute('uv', q.attributes.uv); this.pos = new Float32Array(this.n * 4); this.dat = new Float32Array(this.n * 4); this.col = new Float32Array(this.n * 4)
    this.a = [this.pos, this.dat, this.col].map(x => { const b = new T.InstancedBufferAttribute(x, 4); b.setUsage(T.DynamicDrawUsage); return b }); ['iPos', 'iDat', 'iCol'].forEach((k, i) => this.geo.setAttribute(k, this.a[i]))
    this.m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { map: { value: atlas() }, uSunV: { value: new T.Vector3() }, uUpV: { value: new T.Vector3() }, uSunE: { value: new T.Vector3() }, uSky: { value: new T.Vector3() } } })
    this.mesh = new T.Mesh(this.geo, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; w.near.add(this.mesh)
    const R = rng(91); for (let i = 0; i < 4000; i++) this.seeds.push([R(), R(), R(), R(), R()])
    const dg = new T.CylinderGeometry(1, 1, 1.2, 14, 1, true, 0, 1.3); this.debris = new T.InstancedMesh(dg, new T.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.6, metalness: 0.2, side: T.DoubleSide }), 60); this.debris.frustumCulled = false; this.debris.castShadow = true; this.debris.visible = false; w.near.add(this.debris)
  }
  begin(org: T.Vector3) { this.k = 0; this.org.copy(org); this.mesh.position.copy(org); this.debris.visible = false }
  puff(p: T.Vector3, size: number, rot: number, tile: number, fire: number, glow: number, r: number, g: number, b: number, a: number) { if (this.k >= this.n || a < 0.004 || size <= 0) return; const i = this.k++ * 4; this.pos[i] = p.x - this.org.x; this.pos[i + 1] = p.y - this.org.y; this.pos[i + 2] = p.z - this.org.z; this.pos[i + 3] = size; this.dat[i] = rot; this.dat[i + 1] = tile; this.dat[i + 2] = fire; this.dat[i + 3] = glow; this.col[i] = r; this.col[i + 1] = g; this.col[i + 2] = b; this.col[i + 3] = a }
  private smokeOf(f: FuelId): [number, number, number, number] { return f === 'bp' ? [0.62, 0.58, 0.52, 1] : f === 'eth' ? [0.93, 0.93, 0.94, 0.55] : f === 'ker' ? [0.86, 0.83, 0.79, 0.8] : [0.98, 0.99, 1, 0.75] }
  /** Trail and pad clouds for a flight at time t. */
  flight(f: Flight, t: number) {
    const S = f.samples, p = this.tmp, c0 = this.smokeOf(f.r.stages[0].fuel), d = f.r.d, big = Math.sqrt(f.r.stages[0].fSl / 9e5), lift = f.events.find(e => e.k === 'liftoff')?.t ?? 1e9
    // ground cloud: exhaust turned outwards by the deflector while the rocket is low
    const lowEnd = Math.min(t, lift + 5.5), gn = 620
    for (let i = 0; i < gn; i++) { const te = 0.3 + i / gn * Math.max(0, Math.min(lift === 1e9 ? 60 : lift + 5.5, 60) - 0.3); if (te > lowEnd) break; const s = S[Math.min(S.length - 1, Math.round(te * 10))]; if (!s || s.thr <= 0) continue
      const q = this.seeds[i], age = t - te, str = Math.exp(-s.h / 45) * Math.min(1, s.thr * 1.4); if (str < 0.05) continue; const an = (q[0] < 0.46 ? 0 : q[0] < 0.92 ? Math.PI : -q[1] * Math.PI) + (q[1] - 0.62) * 0.7 * (q[0] < 0.46 ? 1 : -1), v = (26 + 30 * q[2]) * Math.sqrt(big) * str, dist = v * 1.6 * (1 - Math.exp(-age / 1.6)) + 2 + age * 0.9
      const sz = (0.9 + 2.2 * q[3] * q[3]) * (0.8 + big * 0.4) * (0.6 + Math.sqrt(age) * 1.35); p.set(Math.cos(an) * dist + age * 1.4, sz * 0.45 + age * (0.5 + q[4] * 1.3), Math.sin(an) * dist)
      this.puff(p, sz, q[2] * 6.28 + age * 0.08 * (q[3] - 0.5), i % 4, 0, Math.max(0, 1 - age / 0.35) * 5, c0[0] * (0.62 + 0.38 * q[4]), c0[1] * 0.985 * (0.62 + 0.38 * q[4]), c0[2] * 0.96 * (0.62 + 0.38 * q[4]), ss(age, 0, 0.25) * 0.72 * c0[3] * str * Math.exp(-age / 24)) }
    // trail: puffs equally spaced in time, denser at the start
    const tEnd = Math.min(t, 150), N = 2300
    for (let i = 0; i < N; i++) { const te = 1.2 + 148 * Math.pow(i / N, 1.35); if (te > tEnd) break; const s = f.at(te); if (s.thr <= 0.02 || s.h > 38000) continue
      const age = t - te, q = this.seeds[(i * 7) % 4000], fu = this.smokeOf(f.r.stages[s.st].fuel), hi = s.h / 1000, thin = Math.exp(-hi / 14); if (age < 0) continue; place(s, p); const a = bodyAngle(s), dd = d * (1.4 + 4 * Math.min(1, age * 3)); p.x -= Math.sin(a) * dd; p.y -= Math.cos(a) * dd
      const gap = s.vs * 148 * 1.35 * Math.pow(Math.max(i, 1) / N, 0.35) / N, sz = Math.max(gap * 0.75, d * (0.9 + 0.5 * q[3])) * (0.7 + 0.35 * Math.min(1, age * 2)) + Math.sqrt(age) * d * 0.75 * (1 + hi * 0.05) + age * (0.25 + hi * 0.06)
      const dr = age * (1.4 + hi * 0.5); p.x += dr * 0.8 + (q[0] - 0.5) * sz * 0.5; p.y += (q[1] - 0.5) * sz * 0.4; p.z += dr * 0.35 + (q[2] - 0.5) * sz * 0.5; if (p.y < sz * 0.3) p.y = sz * 0.3
      this.puff(p, sz, q[4] * 6.28 + age * 0.05, i % 4, 0, Math.max(0, 1 - age / 0.14) * 4, fu[0], fu[1], fu[2], ss(age, 0.02, 0.16) * 0.5 * fu[3] * thin * Math.exp(-age / 38)) }
  }
  /** Fireball of radius R0 at p, age seconds old; vac 1 = no air (spreads freely), vel = carried velocity. */
  blast(p0: T.Vector3, age: number, R0: number, vac: number, vel: T.Vector3, floor: number, seed = 0) {
    if (age < 0 || age > 60) return; const p = this.tmp, N = 520
    for (let i = 0; i < N; i++) { const q = this.seeds[(i * 3 + seed * 601) % 4000], late = i / N * 0.35, a = age - late; if (a < 0) continue; const th = q[0] * 6.2832, cz = q[1] * 2 - 1, sn = Math.sqrt(1 - cz * cz), sp = R0 * (0.5 + 1.9 * q[2]), dist = vac > 0.6 ? sp * a * 1.6 : sp * (1 - Math.exp(-a * 2.3)) + a * 0.4 * R0 * 0.1
      const carry = vac > 0.6 ? a : (1 - Math.exp(-a * 0.9)) / 0.9; p.set(p0.x + sn * Math.cos(th) * dist + vel.x * carry, p0.y + cz * dist + vel.y * carry + (1 - vac) * a * a * 0.12 * Math.min(a, 6) * R0 * 0.12, p0.z + sn * Math.sin(th) * dist + vel.z * carry)
      const life = (0.9 + 1.6 * q[3]) * Math.sqrt(R0 / 9), fire = Math.max(0, 1 - a / life), sz = R0 * (0.24 + 0.3 * q[4]) * (0.4 + 0.9 * (1 - Math.exp(-a * 3)) + a * 0.06); if (p.y < floor + sz * 0.4) p.y = floor + sz * 0.4; const dk = 0.16 + 0.22 * q[2]
      this.puff(p, sz, q[3] * 6.28 + a * 0.2, i % 4, Math.pow(fire, 0.8) * (0.75 + 0.35 * q[4]), 0, dk, dk * 0.95, dk * 0.9, (vac > 0.6 ? Math.exp(-a * 1.4) : Math.min(1, a * 12) * Math.exp(-a / 11)) * 0.85) }
    const D = this.debris, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), sc = new T.Vector3(); D.visible = age < 30
    for (let i = 0; i < 60; i++) { const q = this.seeds[(i * 11 + 900) % 4000], th = q[0] * 6.2832, cz = q[1] * 1.6 - 0.6, sn = Math.sqrt(Math.max(0, 1 - cz * cz)), sp = R0 * (1.2 + 3.6 * q[2]), k = vac > 0.6 ? age : (1 - Math.exp(-age * 0.28)) / 0.28; p.set(p0.x + (sn * Math.cos(th) * sp + vel.x) * k, p0.y + (cz * sp + vel.y) * k - (vac > 0.6 ? 0 : 4.9 * age * age * 0.8), p0.z + (sn * Math.sin(th) * sp + vel.z) * k); const gr = p.y < floor + 0.1; if (gr) p.y = floor + 0.1; const sw = gr ? 1 : age * (2 + 6 * q[3]); Q.setFromEuler(E.set(sw, sw * q[4], q[0] * 6)); const z = R0 * (0.02 + 0.07 * q[4] * q[4]); D.setMatrixAt(i, M.compose(p, Q, sc.set(z, z * (1 + q[0]), z)))
      if (!gr && vac < 0.6) for (let j = 0; j < 5; j++) { const b = age - j * 0.09; if (b > 0) { const kk = (1 - Math.exp(-b * 0.28)) / 0.28; p.set(p0.x + (sn * Math.cos(th) * sp + vel.x) * kk, p0.y + (cz * sp + vel.y) * kk - 4.9 * b * b * 0.8, p0.z + (sn * Math.sin(th) * sp + vel.z) * kk); this.puff(p, R0 * (0.05 + j * 0.02), q[2] * 6 + j, j % 4, j === 0 ? Math.max(0, 0.5 - age * 0.12) : 0, 0, 0.3, 0.28, 0.26, 0.4 * Math.exp(-age / 5)) } } }
    D.instanceMatrix.needsUpdate = true
  }
  end(w: World, k = 1) {
    // far to near, so that overlapping smoke blends correctly
    const c = w.cam.position, n = this.k, ks = this.key; while (ks.length < n) ks.push({ d: 0, i: 0 }); for (let i = 0; i < n; i++) { const o = ks[i]; o.i = i; o.d = (this.pos[i * 4] + this.org.x - c.x) ** 2 + (this.pos[i * 4 + 1] + this.org.y - c.y) ** 2 + (this.pos[i * 4 + 2] + this.org.z - c.z) ** 2 }
    const s = ks.slice(0, n).sort((a, b) => b.d - a.d); for (const [src, at] of [[this.pos, 0], [this.dat, 1], [this.col, 2]] as [Float32Array, number][]) { const cp = src.slice(0, n * 4), dst = this.a[at].array as Float32Array; for (let i = 0; i < n; i++) { const j = s[i].i * 4; dst[i * 4] = cp[j]; dst[i * 4 + 1] = cp[j + 1]; dst[i * 4 + 2] = cp[j + 2]; dst[i * 4 + 3] = cp[j + 3] } this.a[at].needsUpdate = true }
    this.geo.instanceCount = n; this.mesh.visible = n > 0; const u = this.m.uniforms, vm = new T.Matrix3().setFromMatrix4(w.cam.matrixWorldInverse); (u.uSunV.value as T.Vector3).copy(SUN).applyMatrix3(vm); (u.uUpV.value as T.Vector3).set(0, 1, 0).applyMatrix3(vm); (u.uSunE.value as T.Vector3).set(19, 17.6, 15.6).multiplyScalar(k); (u.uSky.value as T.Vector3).set(1.25, 1.7, 2.4).multiplyScalar(k)
  }
}
export const trailFuel = (f: Flight) => FUELS[f.r.stages[0].fuel]
