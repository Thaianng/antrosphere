// Hubble/Webb release images as deep-zoom layers, hung on the sky where they were taken (their AVM metadata:
// centre, field of view, roll) at the object's distance. Built by `scripts/tiles/build.py sky`.
import * as THREE from 'three'
import { DEG, eclToScene, eqToEcl } from './astro'
import { fetchRetry } from './tiles'

/** Atlas object id -> its release images (packs under <VITE_TILE_BASE>/sky/<name>/). */
export const SKY_IMAGES: Record<string, string[]> = {
  m42: ['m42-hubble'], m1: ['m1-hubble'], m16: ['m16-webb'], carina: ['carina-hubble', 'carina-webb'],
  m57: ['m57-webb'], helix: ['helix-webb'], m31: ['m31-hubble'],
}

type Meta = { maxLevel: number; width: number; height: number; ra: number; dec: number; fov: [number, number]; rotation: number; title: string; credit: string }
type Tile = { tex?: THREE.Texture; state: 0 | 1 | 2 | 3; used: number } // idle, loading, loaded, failed

const vert = /* glsl */ `
uniform vec4 rect, uvRect;
varying vec2 vUv, vP;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() {
  vUv = uvRect.xy + uv * uvRect.zw;
  vP = rect.xy + uv * rect.zw;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 0.0, 1.0);
  gl_Position.z = gl_Position.w * 0.99999; // galaxy distances run out of clip-space z precision
  gl_Position *= 1e-6; // same point (homogeneous), but w ~ 1e12 out at Andromeda breaks perspective-correct varyings
  #include <logdepthbuf_vertex>
}`
const frag = /* glsl */ `
uniform sampler2D map;
uniform float opacity;
uniform vec2 feather;
varying vec2 vUv, vP;
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  vec2 e = smoothstep(vec2(0.0), feather, 0.5 - abs(vP)); // soft frame edges
  vec3 c = texture2D(map, vUv).rgb;
  float data = smoothstep(0.002, 0.012, max(c.r, max(c.g, c.b))); // mosaics leave pure black where nothing was imaged
  gl_FragColor = vec4(c * 0.75, opacity * e.x * e.y * data); // a little under the bloom pass
}`
const quad = new THREE.BufferGeometry()
quad.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3))
quad.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
quad.setIndex([0, 1, 2, 0, 2, 3])

const eq = (x: number, y: number, z: number) => { const [a, b, c] = eqToEcl(x, y, z); return eclToScene(a, b, c) }
const MAX_LOADS = 8, KEEP = 600
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _c = new THREE.Vector3(), _sph = new THREE.Sphere(), _frustum = new THREE.Frustum(), _pv = new THREE.Matrix4()

/** Frame of a picture hung on the sky at `ly` (AVM centre, field and roll; rotation: north this far left of up, degrees):
 *  columns are image right and up scaled to the field (fovW/fovH in degrees), and the direction toward Earth. */
export function skyFrame(ra: number, dec: number, rotation: number, fovW: number, fovH: number, ly: number, lyu: number, at: THREE.Vector3) {
  const a = ra * DEG, d = dec * DEG, pa = -rotation * DEG
  const dir = eq(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d))
  const east = eq(-Math.sin(a), Math.cos(a), 0), north = eq(-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d))
  const up = north.clone().multiplyScalar(Math.cos(pa)).addScaledVector(east, Math.sin(pa))
  const right = north.clone().multiplyScalar(Math.sin(pa)).addScaledVector(east, -Math.cos(pa)) // east is on the left, as seen from Earth
  const w = fovW * DEG * ly * lyu, h = fovH * DEG * ly * lyu
  return new THREE.Matrix4().makeBasis(right.multiplyScalar(w), up.multiplyScalar(h), dir.clone().negate().multiplyScalar(w)).setPosition(dir.multiplyScalar(ly * lyu).sub(at))
}

export class SkyImage {
  readonly group = new THREE.Group()
  opacity = 0
  /** opacity after the off-axis fade, as drawn last frame */
  shown = 0
  private tiles = new Map<string, Tile>()
  private meshes: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = []
  private loading = 0
  private frame = 0

  /** `at`: the host node's position in its parent frame; `ly`: its distance; `lyu`: scene units per light year. */
  constructor(readonly meta: Meta, private base: string, at: THREE.Vector3, ly: number, lyu: number, private window: [number, number] = [0.55, 0.85]) {
    this.group.matrixAutoUpdate = false
    this.group.matrix.copy(skyFrame(meta.ra, meta.dec, meta.rotation, meta.fov[0], meta.fov[1], ly, lyu, at))
  }

  /** window: the |cos| range of the off-axis angle over which the flat picture fades in. */
  static async load(base: string, name: string, at: THREE.Vector3, ly: number, lyu: number, window?: [number, number]) {
    const r = await fetch(`${base}/sky/${name}/meta.json`)
    if (!r.ok) throw new Error(`${name}: ${r.status}`)
    return new SkyImage(await r.json(), `${base}/sky/${name}`, at, ly, lyu, window)
  }

  /** Tile (z, r, c) in plane units: x, y in [-0.5, 0.5] across the image, y up. */
  private rect(z: number, r: number, c: number) {
    const k = 256 * 2 ** (this.meta.maxLevel - z), W = this.meta.width, H = this.meta.height
    return [(c * k) / W - 0.5, 0.5 - ((r + 1) * k) / H, k / W, k / H] as const
  }

  private get(z: number, r: number, c: number) {
    const key = `${z}/${r}/${c}`
    let t = this.tiles.get(key)
    if (!t) this.tiles.set(key, (t = { state: 0, used: 0 }))
    t.used = this.frame
    return t
  }

  private async fetch(t: Tile, z: number, r: number, c: number) {
    t.state = 1; this.loading++
    try {
      const res = await fetchRetry(`atp:${this.base}@3#${z}/${r}/${c}`, new AbortController().signal)
      if (!res.ok) throw new Error(String(res.status))
      const tex = new THREE.Texture(await createImageBitmap(await res.blob()))
      tex.flipY = false
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 8
      tex.generateMipmaps = true
      tex.minFilter = THREE.LinearMipmapLinearFilter
      tex.needsUpdate = true
      t.tex = tex; t.state = 2
    } catch { t.state = 3 } finally { this.loading-- }
  }

  update(camera: THREE.PerspectiveCamera, pxPerRad: number) {
    this.frame++
    this.group.updateWorldMatrix(true, false)
    const m = this.group.matrixWorld
    // off-axis the flat picture gives itself away: show it only looking roughly the way the telescope did
    const n = _c.setFromMatrixColumn(m, 2).normalize(), front = _v.copy(camera.position).sub(_v2.setFromMatrixPosition(m)).dot(n) > 0
    const facing = front ? -camera.getWorldDirection(_v).dot(n) : 0
    const alpha = this.opacity * THREE.MathUtils.smoothstep(facing, this.window[0], this.window[1])
    this.shown = alpha
    this.group.visible = alpha > 0.002
    if (!this.group.visible) return
    _frustum.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const sx = _v.setFromMatrixColumn(m, 0).length(), sy = _v.setFromMatrixColumn(m, 1).length()
    const { maxLevel: Z, width: W, height: H } = this.meta, leaves: [number, number, number][] = []
    const visit = (z: number, r: number, c: number) => {
      const [x, y, w, h] = this.rect(z, r, c)
      _sph.center.set(x + w / 2, y + h / 2, 0).applyMatrix4(m)
      _sph.radius = Math.hypot(w * sx, h * sy) / 2
      if (!_frustum.intersectsSphere(_sph)) return
      const px = ((w * sx) / Math.max(1e-30, camera.position.distanceTo(_sph.center) - _sph.radius / 2)) * pxPerRad
      if (z < Z && px > 256 * 1.2) {
        const k = 256 * 2 ** (Z - z - 1)
        for (const [dr, dc] of [[0, 0], [0, 1], [1, 0], [1, 1]]) if ((2 * c + dc) * k < W && (2 * r + dr) * k < H) visit(z + 1, 2 * r + dr, 2 * c + dc)
      } else leaves.push([z, r, c])
    }
    visit(0, 0, 0)
    // fetch coarse first; draw each leaf with its own texture, else the matching part of its nearest loaded ancestor
    const want = leaves.filter(([z, r, c]) => this.get(z, r, c).state === 0).sort((a, b) => a[0] - b[0])
    for (const [z, r, c] of want) {
      for (let a = 0; a < z; a++) { const t = this.get(a, r >> (z - a), c >> (z - a)); if (t.state === 0 && this.loading < MAX_LOADS) this.fetch(t, a, r >> (z - a), c >> (z - a)) }
      if (this.loading < MAX_LOADS) this.fetch(this.get(z, r, c), z, r, c)
    }
    let i = 0
    for (const [z, r, c] of leaves) {
      let s = 0, t = this.get(z, r, c)
      while (t.state !== 2 && s < z) { s++; t = this.get(z - s, r >> s, c >> s) }
      if (t.state !== 2) continue
      const mesh = this.meshes[i] ?? this.addMesh(), u = mesh.material.uniforms, n = 2 ** s, sub = 1 / n
      const [x, y, w, h] = this.rect(z, r, c)
      u.map.value = t.tex
      u.rect.value.set(x, y, w, h)
      u.uvRect.value.set((c & (n - 1)) * sub, ((r & (n - 1)) + 1) * sub, sub, -sub)
      u.opacity.value = alpha
      mesh.visible = true
      i++
    }
    for (; i < this.meshes.length; i++) this.meshes[i].visible = false
    if (this.tiles.size > KEEP) for (const [k, t] of [...this.tiles].sort((a, b) => a[1].used - b[1].used).slice(0, this.tiles.size - KEEP)) {
      if (t.state === 1 || t.used === this.frame || k === '0/0/0') continue
      t.tex?.dispose(); this.tiles.delete(k)
    }
  }

  private addMesh() {
    const { width: W, height: H } = this.meta, f = 0.1 * Math.min(W, H)
    const mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { map: { value: null }, rect: { value: new THREE.Vector4() }, uvRect: { value: new THREE.Vector4() }, opacity: { value: 0 }, feather: { value: new THREE.Vector2(f / W, f / H) } },
    }))
    mesh.frustumCulled = false
    mesh.renderOrder = 5 // the photograph covers the models behind and in front of it
    this.group.add(mesh)
    this.meshes.push(mesh)
    return mesh
  }

  dispose() {
    for (const t of this.tiles.values()) t.tex?.dispose()
    for (const m of this.meshes) m.material.dispose()
    this.group.removeFromParent()
  }
}
