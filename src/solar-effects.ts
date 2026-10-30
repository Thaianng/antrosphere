import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { GraphicsQuality } from './graphics-quality'
import { SOLAR_DETAIL, solarLoops, solarLoopPoint, solarActivity, solarSpotRadius, createSolarRegion, evolveSolarRegion } from './solar-detail'
import { solarRibbonGeometry } from './solar-ribbons'
import { NOISE } from './shaders'

const vertex = /* glsl */ `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv; varying vec3 vN; varying vec3 vView; varying vec3 vLocal; varying float vPhase; varying float vLife;
attribute float phase;
#ifndef CHROMOSPHERE
attribute float regionId; uniform mat3 fieldPose[8]; uniform vec4 fieldState[8];
#endif
void main() {
  vec3 p = position, n = normal; vLife = 1.0;
  #ifndef CHROMOSPHERE
    int i = int(regionId + .5);
    p = normalize(position) * (.998 + (length(position) - .998) * fieldState[i].y);
    p = fieldPose[i] * p; n = fieldPose[i] * n; vLife = fieldState[i].x;
  #endif
  vUv = uv; vN = normalize(normalMatrix * n); vPhase = phase;
  vLocal = p;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`
const fragment = /* glsl */ `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float time; uniform float activity; uniform vec3 tint; uniform vec3 camObj; uniform float sheetGain;
varying vec2 vUv; varying vec3 vN; varying vec3 vView; varying vec3 vLocal; varying float vPhase; varying float vLife;
${NOISE}
void main() {
  #include <logdepthbuf_fragment>
  #ifdef CHROMOSPHERE
    vec3 p = normalize(vLocal), ray = normalize(vLocal - camObj);
    float impact = length(cross(vLocal, ray));
    float aa = max(fwidth(impact), .00001);
    float resolved = 1.0 - smoothstep(.45, 1.3, length(fwidth(p * 480.0)));
    float coarseResolved = 1.0 - smoothstep(.45, 1.3, length(fwidth(p * 48.0)));
    // A thin, soft limb veil: it must not paint a striped overlay across the photosphere.
    float rim = smoothstep(.998 - aa, 1.003, impact) * (1.0 - smoothstep(1.004, 1.011, impact));
    if (rim < .001) discard;
    vec3 drift = vec3(time * .035, -time * .021, time * .015);
    vec3 warp = vec3(noise(p * 48.0 + drift), noise(p * 48.0 + drift + 17.3), noise(p * 48.0 + drift + 41.7)) - .5;
    float mottled = noise(p * 480.0 + warp * 2.0 + drift);
    float density = mix(.55, .28 + .72 * smoothstep(.25, .8, mottled), resolved);
    density *= mix(.8, .45 + .75 * smoothstep(-.3, .3, warp.x), coarseResolved);
    gl_FragColor = vec4(vec3(1.4, .23, .03) * rim * density * activity * tint, 1.0);
  #else
  if (vLife < .001) discard;
  float across = vUv.y * 2.0 - 1.0;
  vec3 q = vec3(vUv.x * 12.0 - time * .65, across * 1.3, vPhase * .7 + time * .07);
  float cloud = fbm(q), wisps = noise(q * 3.7 + cloud * 2.0);
  float offset = (noise(q * .8 + 19.0) - .5) * .45;
  float profile = exp(-pow(across + offset, 2.0) * 2.4) * (1.0 - smoothstep(.55, 1.0, abs(across)));
  float facing = dot(normalize(vN), normalize(vView));
  float viewWeight = .15 + .85 * facing * facing;
  // Feet root into a bright knot where the field lines enter the photosphere.
  float foot = exp(-min(vUv.x, 1.0 - vUv.x) * 14.0);
  float density = profile * smoothstep(.17, .78, cloud * .65 + wisps * .35 + foot * .3) * viewWeight * sheetGain * vLife * activity * (1.0 + foot);
  if (density < .001) discard;
  // Cool material absorbs the bright disk behind it; off the limb the same material is emissive.
  vec3 ray = normalize(vLocal - camObj);
  float b = dot(vLocal, ray), h = b * b - dot(vLocal, vLocal) + 1.0;
  float aa = max(fwidth(h), .00001);
  float diskBehind = smoothstep(-aa, aa, h) * (1.0 - step(0.0, b));
  vec3 colour = mix(vec3(1.35, .12, .022), vec3(1.85, .48, .1), wisps);
  vec3 emission = colour * density * (.6 + .8 * cloud) * (1.0 - .92 * diskBehind) * tint;
  gl_FragColor = vec4(emission, density * .2 * diskBehind);
  #endif
}`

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
  const camObj = { value: new THREE.Vector3(0, 0, 5.5) }, inverseWorld = new THREE.Matrix4()
  const geometries = loops.map((loop, i) => {
    const geometry = solarRibbonGeometry(loop, profile.segments, profile.sheets)
    geometry.setAttribute('phase', new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(loop.phase), 1))
    geometry.setAttribute('regionId', new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(Math.floor(i / profile.strands)), 1))
    if (i % profile.strands === 0) for (const t of [0, 1]) {
      const point = new THREE.Vector3().fromArray(solarLoopPoint(loop, t)).normalize()
      active.push(new THREE.Vector4(point.x, point.y, point.z, solarSpotRadius(Math.floor(i / profile.strands), 0, t)))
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
          active[j].set(temporary.x, temporary.y, temporary.z, solarSpotRadius(i, region.generation, j % 2))
        }
      }
      lives[i].set(region.opacity, region.growth, region.age, region.generation)
      strengths[i * 2] = strengths[i * 2 + 1] = region.opacity
    }
  }
  updateRegions()
  Object.assign(surface.uniforms, { solarActivity: activity, nActive: { value: active.length }, activeRegions: { value: [...active, ...Array.from({ length: 16 - active.length }, () => new THREE.Vector4())] }, activeStrength: { value: strengths } })
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { time: surface.uniforms.time, tint: surface.uniforms.tint, activity, camObj, sheetGain: { value: 2 / (profile.sheets * Math.sqrt(profile.strands)) }, fieldPose: { value: poses }, fieldState: { value: lives } },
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
    update(pixels: number, radius: number, dt: number, animate: boolean, cameraPosition: THREE.Vector3): void {
      if (animate) seconds += dt
      updateRegions()
      projectedRadius = pixels; activity.value = solarActivity(radius); group.visible = pixels > (quality === 'lite' ? 28 : 14) && activity.value > .002
      camObj.value.copy(cameraPosition).applyMatrix4(inverseWorld.copy(group.matrixWorld).invert())
    },
    time: () => seconds,
    seek(value: number): void { if (Number.isFinite(value) && value >= 0) { seconds = value; updateRegions() } },
    state: () => ({ visible: group.visible, loops: loops.length, vertices: merged.attributes.position.count, activity: activity.value, projectedRadius, seconds, regions: regions.map(r => ({ generation: r.generation, age: r.age, opacity: r.opacity, growth: r.growth, centre: [...r.centre] })) }),
    dispose(): void { group.removeFromParent(); merged.dispose(); material.dispose(); shellGeometry.dispose(); shellMaterial.dispose() },
  }
}
