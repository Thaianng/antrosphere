// Telescope eyepiece for the night sky: real optics (magnification, true field, exit pupil, diffraction limit) and the
// look through an eyepiece (round field stop, seeing blur and shimmer, image orientation, a refractor's colour fringe).
// The planets themselves come from the real-scale scene; this module only decides how wide to look and how the view degrades.
import * as THREE from 'three'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'

export type ScopeKind = 'binocular' | 'refractor' | 'newton' | 'sct'
export interface Scope { id: string; name: [string, string]; kind: ScopeKind; D: number; F: number; fixedMag?: number; fixedField?: number }
export interface Eyepiece { f: number; afov: number }

/** Common instruments [en, vi]: aperture D and focal length F in mm. */
export const SCOPES: Scope[] = [
  { id: 'bino', name: ['Binoculars 10×50', 'Ống nhòm 10×50'], kind: 'binocular', D: 50, F: 0, fixedMag: 10, fixedField: 6.5 },
  { id: 'refr70', name: ['Refractor 70/700', 'Kính khúc xạ 70/700'], kind: 'refractor', D: 70, F: 700 },
  { id: 'newt130', name: ['Newtonian 130/900', 'Kính phản xạ Newton 130/900'], kind: 'newton', D: 130, F: 900 },
  { id: 'dob200', name: ['Dobsonian 200/1200', 'Kính Dobson 200/1200'], kind: 'newton', D: 200, F: 1200 },
  { id: 'sct280', name: ['Schmidt–Cassegrain 280/2800', 'Schmidt–Cassegrain 280/2800'], kind: 'sct', D: 280, F: 2800 },
]
/** Plössl-type eyepieces (52° apparent field), longest first. */
export const EYEPIECES: Eyepiece[] = [32, 25, 15, 10, 7, 5, 3.2].map((f) => ({ f, afov: 52 }))
/** Seeing (FWHM of the star image, arcsec). */
export const SEEING: { id: string; name: [string, string]; fwhm: number }[] = [
  { id: 'good', name: ['Steady air', 'Khí quyển ổn định'], fwhm: 0.9 },
  { id: 'avg', name: ['Average air', 'Khí quyển trung bình'], fwhm: 2 },
  { id: 'poor', name: ['Turbulent air', 'Khí quyển nhiễu động'], fwhm: 3.5 },
]

export interface Optics { mag: number; field: number; exitPupil: number; dawes: number; maxUseful: number; airySigma: number }
/** Magnification, true field (degrees), exit pupil (mm), Dawes limit (arcsec), highest useful power and the Airy core's σ (arcsec). */
export function optics(s: Scope, e: Eyepiece): Optics {
  const mag = s.fixedMag ?? s.F / e.f
  const field = s.fixedField ?? e.afov / mag
  // Airy disc FWHM ≈ 1.03 λ/D at 550 nm; σ = FWHM / 2.355
  const airyFwhm = (1.03 * 550e-6 / s.D) * 206265
  return { mag, field, exitPupil: s.D / mag, dawes: 116 / s.D, maxUseful: 2 * s.D, airySigma: airyFwhm / 2.355 }
}
/** Eyepieces that make sense for a scope: from the widest that still fits a 7 mm pupil to about 2.5×D power. */
export function usableEyepieces(s: Scope): Eyepiece[] {
  if (s.fixedMag) return [EYEPIECES[0]]
  return EYEPIECES.filter((e) => s.D / (s.F / e.f) <= 7.5 && s.F / e.f <= 2.5 * s.D)
}
/** How the image is turned: Newtonians invert (180°), star diagonals mirror, binoculars are upright. */
export const orientation = (k: ScopeKind) => (k === 'newton' ? 1 : k === 'refractor' || k === 'sct' ? 2 : 0)

/** The field stop's diameter as a share of the shorter screen side. */
export const STOP = 0.9
/** Vertical camera FOV (degrees) that puts the true field exactly across the round field stop. */
export function cameraFov(field: number, w: number, h: number) {
  const stopPx = STOP * Math.min(w, h)
  return 2 * Math.atan(Math.tan((field * Math.PI) / 360) * (h / stopPx)) * 180 / Math.PI
}

/** Eyepiece post-process: seeing blur + shimmer, round field stop, orientation, colour fringe, brightness by exit pupil. */
export function createEyepiecePass() {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, res: { value: new THREE.Vector2(1, 1) }, on: { value: 0 }, time: { value: 0 },
      sigma: { value: 1 }, // blur σ in pixels (Airy ⊕ seeing)
      wobble: { value: 0 }, // tip-tilt and boiling amplitude in pixels
      flip: { value: 0 }, fringe: { value: 0 }, gain: { value: 1 }, stop: { value: STOP },
    },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform vec2 res; uniform float on, time, sigma, wobble, flip, fringe, gain, stop; varying vec2 vUv;
float h(vec2 p){ p = mod(p, 289.0); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y) - 0.5; }
vec3 tap(vec2 uv){ vec3 c = texture2D(tDiffuse, uv).rgb; return clamp(c, 0.0, 64.0) * step(0.0, c.r + c.g + c.b + 1.0); } // no NaN bleeding
void main(){
  if (on < 0.5) { gl_FragColor = texture2D(tDiffuse, vUv); return; }
  vec2 px = vUv * res, c = res * 0.5; float R = stop * 0.5 * min(res.x, res.y);
  vec2 d = px - c; float r = length(d);
  float edge = smoothstep(R, R - 1.5, r);
  if (edge <= 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  // orientation: 1 = rotated 180° (Newtonian), 2 = mirrored left-right (star diagonal)
  if (flip > 0.5 && flip < 1.5) d = -d; else if (flip > 1.5) d.x = -d.x;
  // seeing: the whole image wanders (tip-tilt) and boils in cells a few arcsec across
  float t = time;
  vec2 tilt = vec2(n(vec2(t * 3.1, 1.7)), n(vec2(4.2, t * 2.7))) * 1.6 + vec2(n(vec2(t * 9.0, 7.0)), n(vec2(3.0, t * 8.3))) * 0.6;
  vec2 cell = (d + c) / max(sigma * 6.0, 6.0);
  vec2 boil = vec2(n(cell + vec2(t * 2.3, 0.0)), n(cell + vec2(0.0, t * 2.1) + 31.0));
  vec2 p = c + d + (tilt + boil * 1.2) * wobble;
  // blur: golden-angle disc of 24 taps weighted as a Gaussian of σ
  vec3 acc = vec3(0.0); float wsum = 0.0;
  for (int i = 0; i < 24; i++) {
    float fi = float(i) + 0.5, rr = sqrt(fi / 24.0) * 2.4 * sigma, a = fi * 2.39996;
    vec2 o = vec2(cos(a), sin(a)) * rr; float w = exp(-0.5 * rr * rr / max(sigma * sigma, 1e-4));
    vec2 q = (p + o) / res;
    vec3 s = fringe > 0.0 ? vec3(tap(q + normalize(d + 1e-5) * fringe / res).r, tap(q).g, tap(q - normalize(d + 1e-5) * fringe / res).b) : tap(q);
    acc += s * w; wsum += w;
  }
  vec3 col = acc / wsum * gain;
  if (fringe > 0.0) col += vec3(0.10, 0.0, 0.18) * smoothstep(0.35, 1.2, max(max(col.r, col.g), col.b)) * 0.25; // achromat's violet halo on bright limbs
  col += vec3(0.0045, 0.005, 0.0075); // even a dark sky glows faintly against the black field stop
  float vign = 1.0 - 0.22 * pow(r / R, 4.0);
  gl_FragColor = vec4(col * vign * edge, 1.0);
}`,
  })
  pass.enabled = false
  return pass
}
