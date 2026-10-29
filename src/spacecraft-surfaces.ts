import * as THREE from 'three'

type Surface = 'foil' | 'fabric'
const size = 256
const pixels = new Map<Surface, { normal: Uint8Array; roughness: Uint8Array }>()

// Periodic, deterministic fields: no texture seam or random change on model switch.
function noise(x: number, y: number, period: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
  const smooth = (v: number) => v * v * (3 - 2 * v)
  const hash = (a: number, b: number) => {
    let n = Math.imul((a % period + period) % period + 17, 374761393) ^ Math.imul((b % period + period) % period + 53, 668265263)
    n = Math.imul(n ^ n >>> 13, 1274126177)
    return ((n ^ n >>> 16) >>> 0) / 4294967295
  }
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix, iy), hash(ix + 1, iy), smooth(fx)), THREE.MathUtils.lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), smooth(fx)), smooth(fy))
}

function surfacePixels(kind: Surface) {
  const cached = pixels.get(kind)
  if (cached) return cached
  const height = new Float32Array(size * size), normal = new Uint8Array(size * size * 4), roughness = new Uint8Array(normal.length)
  const ridge = (v: number) => Math.pow(Math.abs(v * 2 - 1), .7)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size
    const warpX = noise(u * 5, v * 5, 5) * .7, warpY = noise(u * 5 + 1.3, v * 5 + 2.7, 5) * .7
    height[y * size + x] = kind === 'foil'
      ? .5 * ridge(noise(u * 11 + warpX, v * 11 + warpY, 11)) + .22 * ridge(noise(u * 23, v * 23, 23)) + .28 * noise(u * 4, v * 4, 4)
      : .13 * noise(u * 16, v * 16, 16) + .012 * Math.sin(u * Math.PI * 64) * Math.sin(v * Math.PI * 64)
  }
  const sample = (x: number, y: number) => height[((y + size) % size) * size + (x + size) % size]
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, dx = (sample(x + 1, y) - sample(x - 1, y)) * 8, dy = (sample(x, y + 1) - sample(x, y - 1)) * 8
    const length = Math.hypot(dx, dy, 1)
    normal.set([Math.round((.5 - dx / length * .5) * 255), Math.round((.5 - dy / length * .5) * 255), Math.round((.5 + .5 / length) * 255), 255], i)
    const value = Math.round(255 * (.72 + sample(x, y) * .28))
    roughness.set([value, value, value, 255], i)
  }
  const result = { normal, roughness }; pixels.set(kind, result); return result
}

function texture(data: Uint8Array): THREE.DataTexture {
  const map = new THREE.DataTexture(data, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.needsUpdate = true
  return map
}

/** Textures belong to one loaded model. Its normal disposal path frees them. */
export function createSpacecraftSurfaceDetail() {
  const maps = new Map<Surface, { normal: THREE.Texture; roughness: THREE.Texture }>()
  return (material: THREE.MeshStandardMaterial, lunarFoil = false): void => {
    if (material.map || material.normalMap || material.bumpMap || material.roughnessMap || /binding/i.test(material.name)) return
    const kind: Surface | null = lunarFoil || /foil|insulation|gold/i.test(material.name) ? 'foil' : /thermal blanket/i.test(material.name) ? 'fabric' : null
    if (!kind) return
    let pair = maps.get(kind)
    if (!pair) {
      const data = surfacePixels(kind)
      pair = { normal: texture(data.normal), roughness: texture(data.roughness) }; maps.set(kind, pair)
    }
    material.normalMap = pair.normal; material.roughnessMap = pair.roughness
    let strength = kind === 'foil' ? .55 : .45
    if (/black/i.test(material.name)) strength = .2
    else if (/silver/i.test(material.name)) strength = .3
    material.normalScale.setScalar(strength)
    material.needsUpdate = true
  }
}
