import * as THREE from 'three'

/**
 * Martian dust on a lander or rover: fine orange dust settles on upward faces and cakes the low parts and wheels,
 * the way Perseverance's deck and wheels look after a few hundred sols (NASA/JPL-Caltech self-portraits, e.g. PIA24543).
 * The pattern lives in the rover's frame (wheels: in their own frame, so it rolls with them).
 */
export interface MarsDust {
  /** 0 = factory clean, about 0.7 = after a few hundred sols (default), 1 = heavily coated. */
  amount: number
}

const DUST = new THREE.Color().setRGB(.44, .21, .1) // linear; sRGB ≈ #b07c58, Jezero dust in NASA colour-calibrated frames

export function addMarsDust(root: THREE.Object3D, amount = .7): MarsDust {
  const uniforms = { uDustAmount: { value: amount }, uDustColor: { value: DUST.clone() }, uDustRootInv: { value: new THREE.Matrix4() } }
  const sync = (): void => { uniforms.uDustRootInv.value.copy(root.matrixWorld).invert() }
  const done = new Map<THREE.Material, THREE.Material>()
  root.traverse(o => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    let wheel = false
    for (let a: THREE.Object3D | null = mesh; a && a !== root.parent; a = a.parent) if (/^wheel_[LR][FMB]$/.test(a.name)) wheel = true
    const dusty = (mat: THREE.Material): THREE.Material => {
      if (!(mat instanceof THREE.MeshStandardMaterial)) return mat
      const key = wheel ? mat.clone() : mat // wheels share materials with the body; give them their own copy
      if (!wheel && done.has(mat)) return done.get(mat)!
      key.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, uniforms)
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform mat4 uDustRootInv;varying vec3 vDustPos;varying vec3 vDustN;varying vec3 vDustObj;')
          .replace('#include <project_vertex>', `#include <project_vertex>
            vDustPos = (uDustRootInv * modelMatrix * vec4(transformed, 1.)).xyz;
            vDustN = normalize(mat3(uDustRootInv) * mat3(modelMatrix) * objectNormal);
            vDustObj = transformed;`)
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
            uniform float uDustAmount; uniform vec3 uDustColor; varying vec3 vDustPos; varying vec3 vDustN; varying vec3 vDustObj;
            float dustHash(vec3 p) { p = mod(p, 289.); return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
            float dustNoise(vec3 p) {
              vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
              return mix(mix(mix(dustHash(i), dustHash(i + vec3(1, 0, 0)), f.x), mix(dustHash(i + vec3(0, 1, 0)), dustHash(i + vec3(1, 1, 0)), f.x), f.y),
                         mix(mix(dustHash(i + vec3(0, 0, 1)), dustHash(i + vec3(1, 0, 1)), f.x), mix(dustHash(i + vec3(0, 1, 1)), dustHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
            }`)
          .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
            {
              vec3 dn = normalize(vDustN) * (gl_FrontFacing ? 1. : -1.);
              ${wheel
                ? 'vec3 dp = vDustObj; float cover = .85;'
                : 'vec3 dp = vDustPos; float cover = clamp(smoothstep(.05, .75, dn.y) * 1.2 + (1. - smoothstep(.12, .7, vDustPos.y)) * .55 * smoothstep(-.6, .2, dn.y), 0., 1.);'}
              float grain = smoothstep(.15, .85, dustNoise(dp * 9.) * .45 + dustNoise(dp * 31.) * .35 + dustNoise(dp * 120.) * .2);
              float d = clamp(uDustAmount * cover * mix(.35, 1.25, grain), 0., .92);
              diffuseColor.rgb = mix(diffuseColor.rgb, uDustColor, d);
              roughnessFactor = mix(roughnessFactor, .96, d);
              metalnessFactor = mix(metalnessFactor, 0., d);
            }`)
      }
      const prev = key.customProgramCacheKey.bind(key)
      key.customProgramCacheKey = () => prev() + (wheel ? '|mars-dust-wheel' : '|mars-dust')
      key.needsUpdate = true
      if (!wheel) done.set(mat, key)
      return key
    }
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(dusty) : dusty(mesh.material)
    const before = mesh.onBeforeRender
    mesh.onBeforeRender = (...args) => { sync(); before.apply(mesh, args) }
  })
  sync()
  return { get amount() { return uniforms.uDustAmount.value }, set amount(v: number) { uniforms.uDustAmount.value = v } }
}
