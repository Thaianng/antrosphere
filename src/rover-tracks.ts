import * as THREE from 'three'

/**
 * Wheel tracks for the Perseverance rig (src/rover-rig.ts): every wheel lays a ribbon on the ground as the rover drives.
 * The ribbon multiplies the ground underneath (2× multiply blend: 0.5 = unchanged), so it works on any terrain shader.
 * Relief: the pressed-in tread with one groove per grouser (48 round the 0.263 m wheel, about 3.4 cm apart),
 * a low berm of pushed-out sand along each edge, lit by the sun direction. Later wheels hide earlier ones where they overlap.
 */
export interface RoverTracks {
  readonly object: THREE.Object3D
  /** Call after each rig.settle(): adds track wherever a wheel has moved 2 cm or more. */
  update(): void
  clear(): void
  /** Direction toward the Sun (world); set it when the sun moves. */
  readonly sun: THREE.Vector3
}

const WHEELS = ['LB', 'RB', 'LM', 'RM', 'LF', 'RF'] as const // drawn first = on top (the last wheel over a spot wins)
const GROUSER = 2 * Math.PI * 0.263 / 48, HALF = 0.25, STEP = 0.02, COLS = [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1], C = COLS.length

/** `sun` may be a live vector owned by the scene (e.g. MoonSurface.sunDir); it is read every frame. */
export function createRoverTracks(rover: THREE.Object3D, heightAt: (x: number, z: number) => number, { capacity = 6000, sun = new THREE.Vector3(.4, .8, .3).normalize() } = {}): RoverTracks {
  const object = new THREE.Group(); object.name = 'rover-tracks'
  const material = new THREE.ShaderMaterial({
    uniforms: { uSun: { value: sun } },
    transparent: true, depthWrite: true, depthFunc: THREE.LessEqualDepth,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: `
      attribute vec2 track; attribute vec3 along; attribute float soft; varying float vSoft; varying vec2 vT; varying vec3 vAlong; varying vec3 vSide;
      void main() {
        vT = track; vAlong = along; vSoft = soft; vSide = normalize(cross(vec3(0., 1., 0.), along));
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform vec3 uSun; varying float vSoft; varying vec2 vT; varying vec3 vAlong; varying vec3 vSide;
      const float G = ${GROUSER.toFixed(5)}, HALF = ${HALF.toFixed(3)};
      float th(vec2 p) { p = mod(p, 289.); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float tn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(th(i), th(i + vec2(1, 0)), f.x), mix(th(i + vec2(0, 1)), th(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float u = vT.x, y = vT.y * HALF, sg = sign(y);
        // Sand crumbles unevenly: the edges wander and the grooves come and go.
        float n1 = tn(vec2(u * 9., y * 9.)), n2 = tn(vec2(u * 41., y * 37.) + 17.);
        float a = abs(y) + (n1 - .5) * .025;
        // Across the track (metres): tread floor 1 cm down out to the wheel edge (0.17 m), a 6 mm berm of pushed sand beyond it.
        float e0 = .15, e1 = .18, t = clamp((a - e0) / (e1 - e0), 0., 1.);
        float inside = 1. - t * t * (3. - 2. * t);
        float dhdy = .010 * 6. * t * (1. - t) / (e1 - e0) * sg;
        float bp = (a - .2) / .022, berm = exp(-bp * bp);
        dhdy += .006 * berm * (-2. * bp / .022) * sg;
        // Grouser grooves along the track, gently curved across it like Perseverance's; faded where they would alias.
        float phase = (u + .9 * y * y) / G * 6.2831853;
        float fade = inside * (1. - smoothstep(.25, .6, fwidth(u) / G));
        float dhdu = .0025 * (.45 + .9 * n1) * cos(phase + (n2 - .5) * 1.4) * 6.2831853 / G * fade;
        vec3 grad = dhdu * normalize(vAlong) + dhdy * vSide;
        float lit = clamp(1. - dot(grad, uSun) / max(uSun.y, .15), .5, 1.5);
        float tone = mix(1., .88 + .08 * (n2 - .5), inside) * mix(1., 1.04 + .04 * (n1 - .5), berm);
        float edge = (1. - smoothstep(.22, HALF, a)) * vSoft;
        gl_FragColor = vec4(vec3(.5 * mix(1., tone * lit, edge)), 1.);
      }`,
  })
  const strips = WHEELS.map((w, i) => {
    const wheel = rover.getObjectByName('wheel_' + w)
    const soft = new Float32Array(capacity * C), pos = new Float32Array(capacity * C * 3), track = new Float32Array(capacity * C * 2), along = new Float32Array(capacity * C * 3)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('track', new THREE.BufferAttribute(track, 2).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('along', new THREE.BufferAttribute(along, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('soft', new THREE.BufferAttribute(soft, 1).setUsage(THREE.DynamicDrawUsage))
    const index: number[] = []
    for (let k = 0; k < capacity - 1; k++) for (let c = 0; c < C - 1; c++) { const a = C * k + c, b = a + C; index.push(a, b, a + 1, a + 1, b, b + 1) }
    g.setIndex(index); g.setDrawRange(0, 0)
    const mesh = new THREE.Mesh(g, material); mesh.frustumCulled = false; mesh.renderOrder = -10 + i; object.add(mesh)
    return { wheel, g, pos, track, along, soft, n: 0, u: 0, last: null as THREE.Vector3 | null, lift: .003 + .0006 * (WHEELS.length - i) }
  })
  const p = new THREE.Vector3(), d = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  const put = (s: typeof strips[number], k: number, c: THREE.Vector3, dir: THREE.Vector3): void => {
    side.crossVectors(up, dir).normalize()
    COLS.forEach((v, j) => {
      const x = c.x + side.x * HALF * v, z = c.z + side.z * HALF * v, o = C * k + j
      const h = heightAt(x, z), slope = Math.hypot(heightAt(x + .04, z) - h, heightAt(x, z + .04) - h) / .04
      // Sand takes a print, rock does not: the track fades out where the ground steepens into a boulder.
      s.soft[o] = 1 - THREE.MathUtils.smoothstep(slope, .22, .45)
      s.pos.set([x, h + s.lift, z], o * 3); s.track.set([s.u, v], o * 2); s.along.set([dir.x, 0, dir.z], o * 3)
    })
  }
  return {
    object, sun,
    update() {
      for (const s of strips) {
        if (!s.wheel) continue
        s.wheel.getWorldPosition(p)
        if (!s.last) { s.last = p.clone(); continue }
        d.subVectors(p, s.last); d.y = 0
        const len = d.length(); if (len < STEP) continue
        d.divideScalar(len)
        if (s.n === 0) { put(s, 0, s.last, d); s.n = 1 }
        if (s.n >= capacity) { // full: drop the oldest half so a long drive keeps its recent track
          const h = capacity >> 1
          s.pos.copyWithin(0, h * C * 3); s.track.copyWithin(0, h * C * 2); s.along.copyWithin(0, h * C * 3); s.soft.copyWithin(0, h * C); s.n -= h
        }
        s.u += len; put(s, s.n, p, d); s.n++; s.last.copy(p)
        for (const name of ['position', 'track', 'along', 'soft']) s.g.getAttribute(name).needsUpdate = true
        s.g.setDrawRange(0, Math.max(0, (s.n - 1) * (C - 1) * 6))
      }
    },
    clear() { for (const s of strips) { s.n = 0; s.u = 0; s.last = null; s.g.setDrawRange(0, 0) } },
  }
}
