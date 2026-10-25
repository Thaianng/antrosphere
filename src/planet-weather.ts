import * as THREE from 'three'

type WeatherUniforms = {
  elapsed: { value: number }
  look: { value: THREE.Vector2 }
  resolution: { value: THREE.Vector2 }
  dustAmount: { value: number }
  vortexAmount: { value: number }
  rainAmount: { value: number }
  windStrength: { value: number }
}

function particleGeometry(count: number): THREE.InstancedBufferGeometry {
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < count * 4; i++) {
    let hash = Math.imul(i + 17, 0x45d9f3b)
    hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b)
    seeds[i] = ((hash ^ (hash >>> 16)) >>> 0) / 4294967296
  }
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4))
  geometry.instanceCount = count
  return geometry
}

/** Fine airborne grains, driven on the GPU by a rotating dust column and a separate drifting wind field. */
export function dustParticles(uniforms: WeatherUniforms): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  const geometry = particleGeometry(2600)
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 seed;
      uniform float elapsed;
      uniform vec2 look;
      uniform vec2 resolution;
      uniform float dustAmount;
      uniform float vortexAmount;
      uniform float windStrength;
      varying vec2 grainUv;
      varying float grainAlpha;
      mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
      void main() {
        vec3 point;
        if (seed.w < 0.66) {
          float height = mod(seed.z * 11.0 + elapsed * 0.7, 11.0) + 1.3;
          float radius = (0.45 + height * 0.15) * (0.7 + seed.x * 0.7);
          float angle = seed.y * 6.2831853 + elapsed * (2.1 / (1.0 + radius * 0.3)) + height * 0.5;
          point = vec3(-5.0 + sin(elapsed * 0.1) * 0.5 + cos(angle) * radius, height, -19.0 + sin(angle) * radius);
        } else {
          point = vec3(mod(seed.x * 50.0 + elapsed * (2.0 + windStrength * 8.0), 50.0) - 25.0, seed.y * 9.0 + 2.4, -seed.z * 55.0 + 4.0);
        }
        vec3 view = point - vec3(0.0, 3.2, 6.0);
        view.xz = turn(-look.x) * view.xz;
        view.yz = turn(-look.y) * view.yz;
        float distance = max(0.3, -view.z);
        vec2 projected = vec2(view.x * 1.65 * resolution.y / resolution.x, view.y * 1.65);
        vec2 size = vec2(0.8 + seed.w * 1.4, 0.4) / resolution * distance * 2.0;
        projected += turn(-0.18) * (position.xy * size);
        gl_Position = vec4(projected, 0.0, distance);
        if (view.z > -0.3) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        grainUv = position.xy;
        grainAlpha = (0.08 + seed.x * 0.23) * exp(-distance * 0.014) * (seed.w < 0.66 ? vortexAmount : dustAmount);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 grainUv;
      varying float grainAlpha;
      void main() {
        float shape = exp(-dot(grainUv, grainUv) * 2.8);
        gl_FragColor = vec4(vec3(0.57, 0.33, 0.15), shape * grainAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false; mesh.renderOrder = 1
  return mesh
}

/** Wind-tilted rain streaks use the same camera projection as the ocean and stop at sea level. */
export function rainParticles(uniforms: WeatherUniforms, count: number): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  const geometry = particleGeometry(count)
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 seed;
      uniform float elapsed;
      uniform float rainAmount;
      uniform float windStrength;
      uniform vec2 look;
      uniform vec2 resolution;
      varying vec2 dropUv;
      varying float dropAlpha;
      mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
      void main() {
        float height = mod(seed.y * 24.0 - elapsed * (12.0 + seed.w * 6.0), 24.0);
        vec3 point = vec3(mod(seed.x * 50.0 + elapsed * windStrength * 5.0, 50.0) - 25.0, height, 5.0 - seed.z * 65.0);
        point += vec3(-windStrength * 0.22, 0.55, 0.0) * position.y;
        vec3 view = point - vec3(0.0, 1.5, 6.0);
        view.xz = turn(-look.x) * view.xz;
        view.yz = turn(-look.y) * view.yz;
        float distance = max(0.3, -view.z);
        vec2 projected = vec2(view.x * 1.65 * resolution.y / resolution.x, view.y * 1.65);
        projected.x += position.x * distance * 1.4 / resolution.x;
        gl_Position = vec4(projected, 0.0, distance);
        if (view.z > -0.3 || point.y < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        dropUv = position.xy;
        dropAlpha = rainAmount * (0.15 + seed.w * 0.3) * exp(-distance * 0.018);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 dropUv;
      varying float dropAlpha;
      void main() {
        float shape = (1.0 - abs(dropUv.x)) * (1.0 - smoothstep(0.65, 1.0, abs(dropUv.y)));
        gl_FragColor = vec4(0.62, 0.71, 0.8, shape * dropAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false; mesh.renderOrder = 1
  return mesh
}
