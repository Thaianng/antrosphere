import * as THREE from 'three'

type Surface = 'foil' | 'fabric' | 'foam' | 'brushed' | 'coating' | 'cells'
const size = 1024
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
    let brushed = 0
    // Integer frequencies keep the streaks seamless when the tile repeats.
    if (kind === 'brushed') for (let k = 1; k <= 12; k++) brushed += Math.sin(2 * Math.PI * (v * (k * 13 % 97 + 20) + k * .37) + Math.sin(2 * Math.PI * u) * .4) / (k + 2)
    height[y * size + x] = kind === 'foil'
      ? .5 * ridge(noise(u * 11 + warpX, v * 11 + warpY, 11)) + .22 * ridge(noise(u * 23, v * 23, 23)) + .28 * noise(u * 4, v * 4, 4) + .06 * ridge(noise(u * 61, v * 61, 61))
      : kind === 'brushed' ? .025 * brushed + .04 * noise(u * 8, v * 8, 8) + .008 * noise(u * 4, v * 160, 160)
      : kind === 'foam' ? .10 * noise(u * 96, v * 96, 96) + .035 * noise(u * 31, v * 31, 31)
      : kind === 'coating' ? .06 * noise(u * 48, v * 48, 48) + .05 * noise(u * 6, v * 6, 6)
      // One tile = one solar cell: sunken gap at the edge, two busbars, fine silver fingers across the cell.
      : kind === 'cells' ? (Math.min(u, 1 - u, v, 1 - v) < .025 ? -.5 : 0) + (Math.abs(v - .3) < .012 || Math.abs(v - .7) < .012 ? .35 : 0)
        + .12 * Math.max(0, Math.cos(2 * Math.PI * u * 48) - .8) * 5 + .01 * noise(u * 32, v * 32, 32)
      : .13 * noise(u * 16, v * 16, 16) + .012 * Math.sin(u * Math.PI * 64) * Math.sin(v * Math.PI * 64) + .006 * Math.sin(u * Math.PI * 256) * Math.sin(v * Math.PI * 256)
  }
  const slope = size / 32 // same relief at any resolution
  const sample = (x: number, y: number) => height[((y + size) % size) * size + (x + size) % size]
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, dx = (sample(x + 1, y) - sample(x - 1, y)) * slope, dy = (sample(x, y + 1) - sample(x, y - 1)) * slope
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
  map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 16; map.generateMipmaps = true; map.needsUpdate = true
  return map
}

/** Textures belong to one loaded model. Its normal disposal path frees them. */
export function createSpacecraftSurfaceDetail() {
  const maps = new Map<string, { normal: THREE.Texture; roughness: THREE.Texture }>()
  return (material: THREE.MeshStandardMaterial, lunarFoil = false): void => {
    if (material.normalMap || material.bumpMap || material.roughnessMap || /binding|dish/i.test(material.name)) return
    // NASA's painted maps are 256-1024 px: a fine repeating detail layer keeps them from smearing up close
    const painted = !!material.map
    if (painted && material.metalness > 0) return // authored PBR stays as made
    const kind: Surface | null = /foam/i.test(material.name) ? 'foam' : lunarFoil || /foil|insulation|gold/i.test(material.name) ? 'foil' : /thermal blanket|parachute.*fabric/i.test(material.name) ? 'fabric'
      : /photovoltaic|solar.*cell/i.test(material.name) ? 'cells'
      : /brushed|alumin/i.test(material.name) ? 'brushed' : /baffle|black coating|composite shell|calcium-phosphate/i.test(material.name) || painted ? 'coating' : null
    if (!kind) return
    let pair = maps.get(kind + painted)
    if (!pair) {
      const data = surfacePixels(kind)
      pair = { normal: texture(data.normal), roughness: texture(data.roughness) }; maps.set(kind + painted, pair)
      for (const map of [pair.normal, pair.roughness]) map.repeat.setScalar(painted ? 8 : 1) // painted maps span the model's 0-1 atlas
    }
    material.normalMap = pair.normal; material.roughnessMap = pair.roughness
    let strength = painted ? (kind === 'foil' ? .4 : .2) : { foil: .55, fabric: .45, foam: .22, brushed: .35, coating: .3, cells: .35 }[kind]
    if (kind === 'foil' && /black/i.test(material.name)) strength = .2
    else if (/silver/i.test(material.name)) strength = .3
    material.normalScale.setScalar(strength)
    material.needsUpdate = true
  }
}
