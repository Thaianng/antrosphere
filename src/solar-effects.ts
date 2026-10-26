import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { GraphicsQuality } from './graphics-quality'
import { SOLAR_DETAIL, solarLoops, solarLoopPoint, solarActivity, createSolarRegion, evolveSolarRegion, type SolarLoop } from './solar-detail'

const vertex = /* glsl */ `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv; varying vec3 vN; varying vec3 vView; varying float vPhase; varying float vLife;
attribute float phase;
#ifndef CHROMOSPHERE
attribute float regionId; uniform mat3 fieldPose[8]; uniform vec4 fieldState[8];
#endif
void main() {
  vec3 p = position, n = normal; vLife = 1.0;
  #ifndef CHROMOSPHERE
    int i = int(regionId + .5);
    p = normalize(position) * (1.004 + (length(position) - 1.004) * fieldState[i].y);
    p = fieldPose[i] * p; n = fieldPose[i] * n; vLife = fieldState[i].x;
  #endif
  vUv = uv; vN = normalize(normalMatrix * n); vPhase = phase;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`
const fragment = /* glsl */ `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float time; uniform float activity; uniform vec3 tint;
varying vec2 vUv; varying vec3 vN; varying vec3 vView; varying float vPhase; varying float vLife;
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
  if (vLife < .001) discard;
  float column = pow(max(0.0, abs(dot(normalize(vN), normalize(vView)))), .65);
  float flow = .5 + .5 * sin(vUv.x * 44.0 - time * 1.35 + vPhase);
  float fine = .72 + .28 * sin(vUv.x * 175.0 + vUv.y * 18.85 - time * 2.0 + vPhase);
  float light = column * (.5 + .65 * flow) * fine * vLife * activity;
  vec3 colour = mix(vec3(1.9, .12, .012), vec3(2.4, 1.05, .16), column * flow);
  gl_FragColor = vec4(colour * light * tint, 1.0);
}`

class FieldLine extends THREE.Curve<THREE.Vector3> {
  constructor(private loop: SolarLoop) { super() }
  getPoint(t: number, out = new THREE.Vector3()): THREE.Vector3 { return out.fromArray(solarLoopPoint(this.loop, t)) }
}

function fieldBasis(matrix: THREE.Matrix3, c: readonly number[], t: readonly number[]): THREE.Matrix3 {
  return matrix.set(c[0], t[0], c[1] * t[2] - c[2] * t[1], c[1], t[1], c[2] * t[0] - c[0] * t[2], c[2], t[2], c[0] * t[1] - c[1] * t[0])
}

/** One merged mesh; no particles, geometry rebuilds or allocations in the animation loop. */
export function createSolarEffects(quality: GraphicsQuality, surface: THREE.ShaderMaterial) {
  const profile = SOLAR_DETAIL[quality], loops = solarLoops(quality), group = new THREE.Group()
  const active: THREE.Vector4[] = [], feet: THREE.Vector3[] = [], inverseBasis: THREE.Matrix3[] = []
  const regions = Array.from({ length: profile.regions }, (_, slot) => createSolarRegion(slot))
  const poses = Array.from({ length: 8 }, () => new THREE.Matrix3()), lives = Array.from({ length: 8 }, () => new THREE.Vector4())
  const strengths = new Float32Array(16), temporary = new THREE.Vector3()
  const geometries = loops.map((loop, i) => {
    const geometry = new THREE.TubeGeometry(new FieldLine(loop), profile.segments, loop.width, profile.sides, false)
    geometry.setAttribute('phase', new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(loop.phase), 1))
    geometry.setAttribute('regionId', new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(Math.floor(i / profile.strands)), 1))
    if (i % profile.strands === 0) for (const t of [0, 1]) {
      const point = new THREE.Vector3().fromArray(solarLoopPoint(loop, t)).normalize()
      active.push(new THREE.Vector4(point.x, point.y, point.z, .035))
      feet.push(point)
    }
    if (i % profile.strands === 0) inverseBasis.push(fieldBasis(new THREE.Matrix3(), loop.centre, loop.tangent).transpose())
    return geometry
  })
  const merged = mergeGeometries(geometries)!
  merged.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.4) // GPU poses may move arches beyond the original template bounds.
  for (const geometry of geometries) geometry.dispose()
  const activity = { value: 1 }
  let projectedRadius = 0, seconds = 0
  const updateRegions = (): void => {
    surface.uniforms.time.value = seconds
    for (let i = 0; i < regions.length; i++) {
      const region = regions[i]
      if (evolveSolarRegion(region, seconds)) {
        fieldBasis(poses[i], region.centre, region.tangent).multiply(inverseBasis[i])
        for (let j = i * 2; j < i * 2 + 2; j++) {
          temporary.copy(feet[j]).applyMatrix3(poses[i])
          active[j].set(temporary.x, temporary.y, temporary.z, .035)
        }
      }
      lives[i].set(region.opacity, region.growth, region.age, region.generation)
      strengths[i * 2] = strengths[i * 2 + 1] = region.opacity
    }
  }
  updateRegions()
  Object.assign(surface.uniforms, { solarActivity: activity, nActive: { value: active.length }, activeRegions: { value: [...active, ...Array.from({ length: 16 - active.length }, () => new THREE.Vector4())] }, activeStrength: { value: strengths } })
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: surface.uniforms.time, tint: surface.uniforms.tint, activity, fieldPose: { value: poses }, fieldState: { value: lives } },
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
    update(pixels: number, radius: number, dt: number, animate: boolean): void {
      if (animate) seconds += dt
      updateRegions()
      projectedRadius = pixels; activity.value = solarActivity(radius); group.visible = pixels > (quality === 'lite' ? 28 : 14) && activity.value > .002
    },
    time: () => seconds,
    seek(value: number): void { if (Number.isFinite(value) && value >= 0) { seconds = value; updateRegions() } },
    state: () => ({ visible: group.visible, loops: loops.length, vertices: merged.attributes.position.count, activity: activity.value, projectedRadius, seconds, regions: regions.map(r => ({ generation: r.generation, age: r.age, opacity: r.opacity, growth: r.growth, centre: [...r.centre] })) }),
    dispose(): void { group.removeFromParent(); merged.dispose(); material.dispose(); shellGeometry.dispose(); shellMaterial.dispose() },
  }
}
