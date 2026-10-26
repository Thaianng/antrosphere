import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { GraphicsQuality } from './graphics-quality'
import { SOLAR_DETAIL, solarLoops, solarLoopPoint, solarActivity, type SolarLoop } from './solar-detail'

const vertex = /* glsl */ `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv; varying vec3 vN; varying vec3 vView; varying float vPhase;
attribute float phase;
void main() {
  vUv = uv; vN = normalize(normalMatrix * normal); vPhase = phase;
  vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`
const fragment = /* glsl */ `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float time; uniform float activity; uniform vec3 tint;
varying vec2 vUv; varying vec3 vN; varying vec3 vView; varying float vPhase;
void main() {
  #include <logdepthbuf_fragment>
  #ifdef CHROMOSPHERE
    float edge = pow(1.0 - abs(dot(normalize(vN), normalize(vView))), 5.0);
    float phase = vUv.x * 1608.495 + sin(vUv.y * 94.0) * 2.0 + time * .2;
    float resolved = 1.0 - smoothstep(.7, 2.5, fwidth(phase));
    float spicules = mix(.45, .15 + .85 * pow(.5 + .5 * sin(phase), 4.0), resolved);
    gl_FragColor = vec4(vec3(2.4, .28, .018) * edge * spicules * activity * tint, 1.0);
    return;
  #endif
  float column = pow(max(0.0, abs(dot(normalize(vN), normalize(vView)))), .65);
  float flow = .5 + .5 * sin(vUv.x * 44.0 - time * 1.35 + vPhase);
  float fine = .72 + .28 * sin(vUv.x * 175.0 + vUv.y * 18.85 - time * 2.0 + vPhase);
  float life = .58 + .42 * sin(time * .04 + vPhase) * sin(time * .04 + vPhase);
  float light = column * (.5 + .65 * flow) * fine * life * activity;
  vec3 colour = mix(vec3(1.9, .12, .012), vec3(2.4, 1.05, .16), column * flow);
  gl_FragColor = vec4(colour * light * tint, 1.0);
}`

class FieldLine extends THREE.Curve<THREE.Vector3> {
  constructor(private loop: SolarLoop) { super() }
  getPoint(t: number, out = new THREE.Vector3()): THREE.Vector3 { return out.fromArray(solarLoopPoint(this.loop, t)) }
}

/** One merged mesh; no particles, geometry rebuilds or allocations in the animation loop. */
export function createSolarEffects(quality: GraphicsQuality, surface: THREE.ShaderMaterial) {
  const profile = SOLAR_DETAIL[quality], loops = solarLoops(quality), group = new THREE.Group()
  const active: THREE.Vector4[] = []
  const geometries = loops.map((loop, i) => {
    const geometry = new THREE.TubeGeometry(new FieldLine(loop), profile.segments, loop.width, profile.sides, false)
    geometry.setAttribute('phase', new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(loop.phase), 1))
    if (i % profile.strands === 0) for (const t of [0, 1]) {
      const point = new THREE.Vector3().fromArray(solarLoopPoint(loop, t)).normalize()
      active.push(new THREE.Vector4(point.x, point.y, point.z, .035))
    }
    return geometry
  })
  const merged = mergeGeometries(geometries)!
  for (const geometry of geometries) geometry.dispose()
  const activity = { value: 1 }
  let projectedRadius = 0
  Object.assign(surface.uniforms, { solarActivity: activity, nActive: { value: active.length }, activeRegions: { value: [...active, ...Array.from({ length: 16 - active.length }, () => new THREE.Vector4())] } })
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: surface.uniforms.time, tint: surface.uniforms.tint, activity },
  })
  group.add(new THREE.Mesh(merged, material))
  const shellGeometry = new THREE.SphereGeometry(1.014, quality === 'lite' ? 64 : 128, quality === 'lite' ? 32 : 64)
  shellGeometry.setAttribute('phase', new THREE.Float32BufferAttribute(new Float32Array(shellGeometry.attributes.position.count), 1))
  const shellMaterial = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, defines: { CHROMOSPHERE: '' }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: material.uniforms,
  })
  group.add(new THREE.Mesh(shellGeometry, shellMaterial))
  return {
    group,
    update(pixels: number, radius: number): void { projectedRadius = pixels; activity.value = solarActivity(radius); group.visible = pixels > (quality === 'lite' ? 28 : 14) && activity.value > .002 },
    state: () => ({ visible: group.visible, loops: loops.length, vertices: merged.attributes.position.count, activity: activity.value, projectedRadius }),
    dispose(): void { group.removeFromParent(); merged.dispose(); material.dispose(); shellGeometry.dispose(); shellMaterial.dispose() },
  }
}
