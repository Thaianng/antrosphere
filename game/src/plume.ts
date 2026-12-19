// Exhaust flames and the layout of engines under a stage.
import * as T from 'three'
import { FUELS, type FuelId } from './data.ts'

/** Engine positions on a circle (plus a centre one when there are 5 or more). */
export function engineRing(n: number, d: number) { const c = n >= 5 || n === 1 ? 1 : 0, k = n - c, rr = n === 1 ? 0 : d * (n === 2 ? 0.23 : n <= 4 ? 0.27 : 0.33), out: [number, number][] = []; if (c) out.push([0, 0]); for (let i = 0; i < k; i++) { const a = i * 2 * Math.PI / k + (k === 4 ? Math.PI / 4 : 0); out.push([Math.cos(a) * rr, Math.sin(a) * rr]) } return { pos: out, rr, centre: !!c, r: n === 1 ? d * 0.3 : Math.min(d * 0.2, rr * Math.sin(Math.PI / Math.max(2, k)) * 0.86) } }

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
  vec3 hot=mix(uCol,vec3(1.,.93,.8),clamp(exp(-x*.42)*exp(-e*e*3.4)*(1.-uBlue*.4),0.,1.)*.72);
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
