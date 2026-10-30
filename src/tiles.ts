// Streams imagery + elevation tiles onto a planet: real 3D terrain where the camera looks, only as detailed as
// the screen needs. Imagery uses the "GoogleCRS84Quad"-style grid (level z = 2^(z+1) × 2^z tiles of 256 px in plain
// lat/lon), so each tile is a lat/lon rectangle of the equirectangular base map (EOX Sentinel-2, NASA Trek).
import * as THREE from 'three'

export type DemSource =
  | { kind: 'terrarium' } // AWS Terrain Tiles, Web Mercator, height = R·256 + G + B/256 − 32768 m
  | { kind: 'gray8'; url: (z: number, row: number, col: number) => string; min: number; max: number; maxLevel: number } // NASA Trek 8-bit DEM, same grid
  | { kind: 'arcgis'; url: string; offset: number } // NASA Trek ArcGIS ImageServer, float32 metres (value − offset)
  | { kind: 'i16'; url: (z: number, row: number, col: number) => string; maxLevel: number } // self-hosted packs: whole metres, same grid (see heightTile)

export interface TileSource {
  url: (z: number, row: number, col: number) => string
  minLevel: number // first level sharper than the body's base texture
  maxLevel: number
  /** Greyscale imagery sharper than the colour source: tiles past maxLevel carry its detail in the colour of the maxLevel ancestor. */
  detail?: { url: (z: number, row: number, col: number) => string; maxLevel: number }
  dem?: DemSource
  radiusM: number
  sea?: boolean // clamp heights below 0 (Earth: the ocean surface, not the sea floor)
}

const SEG = 32 // terrain grid per tile side
const MAX_GPU_TILES = 240 // ~60 MB of 256² RGBA textures
const MAX_LOADS = 16

interface Tile {
  z: number; row: number; col: number
  dir: THREE.Vector3 // centre on the unit sphere
  ang: number // angular radius (rad)
  state: 0 | 1 | 2 | 3 // new, loading, ready, failed
  ctrl?: AbortController
  mesh?: THREE.Mesh
  wantedAt: number
  failedAt?: number
  fade: number
}

const _v = new THREE.Vector3(), _s = new THREE.Sphere(), _m = new THREE.Matrix4(), _f = new THREE.Frustum()

function dirOf(lat: number, lon: number, out = new THREE.Vector3()) {
  const cl = Math.cos(lat)
  return out.set(cl * Math.cos(lon), Math.sin(lat), -cl * Math.sin(lon)) // mesh convention: +X = lon 0, east = −Z
}

function bounds(z: number, row: number, col: number) {
  const dLat = Math.PI / 2 ** z, dLon = (2 * Math.PI) / 2 ** (z + 1)
  return { lat1: Math.PI / 2 - row * dLat, lon0: -Math.PI + col * dLon, dLat, dLon }
}

// ── Self-hosted tile packs (scripts/tiles/build.py) ──────────────────────────
// URL form: atp:<layer base>@<pack level>#z/row/col. One pack = a level-P tile and all its descendants, read by range.
type PackIndex = { z0: number; w0: number; r0: number; c0: number; index: Uint32Array; url: string }
const packIndexes = new Map<string, Promise<PackIndex>>()
const range = (url: string, from: number, to: number, signal?: AbortSignal) =>
  fetch(url, { headers: { Range: `bytes=${from}-${to}` }, signal }).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
function packIndex(url: string): Promise<PackIndex> {
  let p = packIndexes.get(url)
  if (!p) {
    p = (async () => {
      let head = await range(url, 0, 65535) // the index of a 6-level pack fits; deeper packs need a second read
      const bytes = new DataView(head).getUint32(16, true)
      if (head.byteLength < 20 + bytes) head = await range(url, 0, 19 + bytes)
      const v = new DataView(head) // header: 'ATP1', u8 z0, u8 top, u8 w0, u8 0, u32 r0, u32 c0, u32 index bytes
      return { z0: v.getUint8(4), w0: v.getUint8(6), r0: v.getUint32(8, true), c0: v.getUint32(12, true), index: new Uint32Array(head.slice(20, 20 + bytes)), url }
    })()
    p.catch(() => packIndexes.delete(url))
    packIndexes.set(url, p)
  }
  return p
}
async function packFetch(url: string, signal: AbortSignal): Promise<Response> {
  const [, base, p, zs, rs, cs] = /^atp:(.*)@(\d+)#(\d+)\/(\d+)\/(\d+)$/.exec(url)!
  const P = +p, z = +zs, row = +rs, col = +cs
  const file = z < P ? `${base}/root.atp` : `${base}/${P}/${row >> (z - P)}/${col >> (z - P)}.atp`
  const k = await packIndex(file), d = z - k.z0
  let i = k.w0 * ((4 ** d - 1) / 3) // tiles on the pack's coarser levels
  i += (row - (k.r0 << d)) * (k.w0 << d) + (col - (k.c0 << d))
  const offset = k.index[i * 2], length = k.index[i * 2 + 1]
  if (!length) return new Response(null, { status: 404 })
  return new Response(await range(file, offset, offset + length - 1, signal), { headers: { 'content-type': 'application/octet-stream' } })
}

/** fetch() that retries network hiccups (not HTTP errors or aborts) a few times with backoff. */
export async function fetchRetry(url: string, signal: AbortSignal, tries = 3): Promise<Response> {
  for (let i = 0; ; i++) {
    try { return await (url.startsWith('atp:') ? packFetch(url, signal) : fetch(url, { signal })) } catch (e) {
      if ((e as Error).name === 'AbortError' || i + 1 >= tries) throw e
      await new Promise((ok) => setTimeout(ok, 800 * 2 ** i))
    }
  }
}

// ── Colourised detail ────────────────────────────────────────────────────────
const colourCache = new Map<string, Promise<ImageBitmap>>()
function colourTile(url: string, signal: AbortSignal): Promise<ImageBitmap> {
  let p = colourCache.get(url)
  if (!p) {
    p = fetchRetry(url, signal).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status))))).then((b) => createImageBitmap(b))
    p.catch(() => colourCache.delete(url))
    colourCache.set(url, p)
    if (colourCache.size > 64) colourCache.delete(colourCache.keys().next().value!) // ponytail: FIFO, not LRU
  }
  return p
}

/** Colour from the (blurrier) colour tile, local contrast from the greyscale detail tile: colour · detail / low-pass(detail),
 *  the low pass taken at the colour crop's own resolution so broad brightness still comes from the colour map. */
function colourise(colour: ImageBitmap, sx: number, sy: number, sw: number, detail: ImageBitmap): Promise<ImageBitmap> {
  const S = detail.width, canvas = new OffscreenCanvas(S, S), g = canvas.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingQuality = 'high'
  g.drawImage(colour, sx, sy, sw, sw, 0, 0, S, S)
  const out = g.getImageData(0, 0, S, S)
  g.drawImage(detail, 0, 0, S, S)
  const fine = g.getImageData(0, 0, S, S).data
  const n = Math.max(2, Math.round(sw)), small = new OffscreenCanvas(n, n)
  small.getContext('2d')!.drawImage(detail, 0, 0, n, n)
  g.drawImage(small, 0, 0, S, S)
  const low = g.getImageData(0, 0, S, S).data, px = out.data
  for (let i = 0; i < px.length; i += 4) {
    if (fine[i] < 3 || low[i] < 3) continue // gap in the detail mosaic: colour map alone
    const k = Math.min(2.5, Math.max(0.3, (fine[i] / low[i]) ** 2)) // CTX is low-contrast; square to read beside the relief shading
    px[i] *= k; px[i + 1] *= k; px[i + 2] *= k
  }
  g.putImageData(out, 0, 0)
  return createImageBitmap(canvas)
}

// ── Elevation ────────────────────────────────────────────────────────────────
const pixelCache = new Map<string, Promise<Uint8ClampedArray | null>>()
function pixels(url: string, signal: AbortSignal): Promise<Uint8ClampedArray | null> {
  let p = pixelCache.get(url)
  if (!p) {
    p = fetchRetry(url, signal)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
      .then((bmp) => {
        const c = new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true })!
        c.drawImage(bmp, 0, 0)
        return c.getImageData(0, 0, 256, 256).data
      })
      .catch((e) => { pixelCache.delete(url); if (e.name === 'AbortError') throw e; return null })
    pixelCache.set(url, p)
    if (pixelCache.size > 300) pixelCache.delete(pixelCache.keys().next().value!) // oldest first
  }
  return p
}
const floatCache = new Map<string, Promise<Float32Array | null>>()
/** A 256² elevation tile (metres, north row first): gzip'd int16 residuals of the predictor left + up − up-left. */
function floats(url: string, signal: AbortSignal): Promise<Float32Array | null> {
  let p = floatCache.get(url)
  if (!p) {
    p = fetchRetry(url, signal)
      .then((r) => (r.ok ? new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((buf) => heightTile(new Int16Array(buf)))
      .catch((e) => { floatCache.delete(url); if (e.name === 'AbortError') throw e; return null })
    floatCache.set(url, p)
    if (floatCache.size > 300) floatCache.delete(floatCache.keys().next().value!)
  }
  return p
}
function heightTile(d: Int16Array) {
  const a = new Float32Array(65536)
  for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++, i++)
    a[i] = d[i] + (x ? a[i - 1] : 0) + (y ? a[i - 256] : 0) - (x && y ? a[i - 257] : 0)
  return a
}

function bilinear(px: Uint8ClampedArray, x: number, y: number, decode: (i: number) => number) {
  x = Math.min(Math.max(x - 0.5, 0), 254.999); y = Math.min(Math.max(y - 0.5, 0), 254.999)
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, i = (y0 * 256 + x0) * 4
  const a = decode(i), b = decode(i + 4), c = decode(i + 1024), d = decode(i + 1028)
  return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy
}

function bilinearFloat(a: Float32Array, x: number, y: number) {
  x = Math.min(Math.max(x - 0.5, 0), 254.999); y = Math.min(Math.max(y - 0.5, 0), 254.999)
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, i = y0 * 256 + x0
  return (a[i] * (1 - fx) + a[i + 1] * fx) * (1 - fy) + (a[i + 256] * (1 - fx) + a[i + 257] * fx) * fy
}

/** Float32 heights on a W×H grid whose pixel centres sit exactly on the given lon/lat edges (north row first). */
async function arcgisGrid(dem: Extract<DemSource, { kind: 'arcgis' }>, lon0: number, lat0: number, lon1: number, lat1: number, W: number, H: number, signal: AbortSignal) {
  const px = (lon1 - lon0) / (W - 1), py = (lat1 - lat0) / (H - 1), D = 180 / Math.PI
  const bbox = [lon0 - px / 2, lat0 - py / 2, lon1 + px / 2, lat1 + py / 2].map((v) => (v * D).toFixed(6)).join(',')
  const r = await fetchRetry(`${dem.url}/exportImage?bbox=${bbox}&bboxSR=4326&imageSR=4326&size=${W},${H}&format=bsq&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image`, signal)
  if (!r.ok) return null
  const buf = await r.arrayBuffer()
  if (buf.byteLength < W * H * 4) return null
  const v = new Float32Array(buf.slice(0, W * H * 4)) // followed by a 1-bit validity mask
  let sum = 0, n = 0
  for (const x of v) if (Math.abs(x) < 1e7 && x !== -32768) { sum += x; n++ }
  const fill = n ? sum / n : dem.offset
  for (let i = 0; i < v.length; i++) v[i] = (Math.abs(v[i]) < 1e7 && v[i] !== -32768 ? v[i] : fill) - dem.offset
  return v
}

/** Heights (m) for the tile's (SEG+1)² grid, north row first. */
async function heights(dem: DemSource, t: Tile, signal: AbortSignal) {
  const { lat1, lon0, dLat, dLon } = bounds(t.z, t.row, t.col)
  const h = new Float32Array((SEG + 1) ** 2)
  if (dem.kind === 'arcgis') {
    return arcgisGrid(dem, lon0, lat1 - dLat, lon0 + dLon, lat1, SEG + 1, SEG + 1, signal) // image row 0 = north, like our grid
  }
  if (dem.kind === 'i16') {
    const dz = Math.min(t.z, dem.maxLevel), sh = t.z - dz // float heights need no smoothing level
    const r = t.row >> sh, c = t.col >> sh, B = bounds(dz, r, c)
    const a = await floats(dem.url(dz, r, c), signal)
    if (!a) return null
    for (let i = 0; i <= SEG; i++) for (let j = 0; j <= SEG; j++) {
      const lat = lat1 - (dLat * i) / SEG, lon = lon0 + (dLon * j) / SEG
      h[i * (SEG + 1) + j] = bilinearFloat(a, ((lon - B.lon0) / B.dLon) * 256, ((B.lat1 - lat) / B.dLat) * 256)
    }
  } else if (dem.kind === 'gray8') {
    const dz = Math.max(0, Math.min(t.z - 1, dem.maxLevel)), sh = t.z - dz // one level coarser: smooths the 8-bit steps
    const r = t.row >> sh, c = t.col >> sh, B = bounds(dz, r, c)
    const px = await pixels(dem.url(dz, r, c), signal)
    if (!px) return null
    const k = (dem.max - dem.min) / 255, dec = (i: number) => dem.min + px[i] * k
    for (let i = 0; i <= SEG; i++) for (let j = 0; j <= SEG; j++) {
      const lat = lat1 - (dLat * i) / SEG, lon = lon0 + (dLon * j) / SEG
      h[i * (SEG + 1) + j] = bilinear(px, ((lon - B.lon0) / B.dLon) * 256, ((B.lat1 - lat) / B.dLat) * 256, dec)
    }
  } else {
    const zm = Math.max(0, Math.min(t.z - 1, 14)), n = 2 ** zm
    const merc = (lat: number) => ((1 - Math.log(Math.tan(Math.PI / 4 + Math.max(-1.4844, Math.min(1.4844, lat)) / 2)) / Math.PI) / 2) * n
    const tiles = new Map<string, Promise<Uint8ClampedArray | null>>()
    const coords: [number, number][] = []
    for (let i = 0; i <= SEG; i++) for (let j = 0; j <= SEG; j++) {
      const lat = lat1 - (dLat * i) / SEG, lon = lon0 + (dLon * j) / SEG
      const x = Math.min(((lon + Math.PI) / (2 * Math.PI)) * n, n - 1e-9), y = Math.min(merc(lat), n - 1e-9)
      coords.push([x, y])
      const key = `${Math.floor(x)}/${Math.floor(y)}`
      if (!tiles.has(key)) tiles.set(key, pixels(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zm}/${key}.png`, signal))
    }
    const got = new Map<string, Uint8ClampedArray | null>()
    for (const [k, p] of tiles) got.set(k, await p)
    coords.forEach(([x, y], i) => {
      const px = got.get(`${Math.floor(x)}/${Math.floor(y)}`)
      h[i] = px ? bilinear(px, (x % 1) * 256, (y % 1) * 256, (o) => px[o] * 256 + px[o + 1] + px[o + 2] / 256 - 32768) : 0
    })
  }
  return h
}

// ── Layer ────────────────────────────────────────────────────────────────────
export class TileLayer {
  readonly group = new THREE.Group()
  drawnCount = 0
  exaggeration = 1
  /** Video capture: tiles appear at full opacity at once instead of fading in. */
  static instant = false
  private pending = 0
  /** Nothing the current view needs is still waiting or loading. */
  get settled() { return this.pending === 0 && this.loading === 0 }
  /** Width of the base map currently on the sphere; tiles start at the first level sharper than it. */
  baseWidth = 0
  private tiles = new Map<string, Tile>()
  private loading = 0
  private frame = 0

  constructor(private src: TileSource, private baseMat: THREE.ShaderMaterial) {
    this.group.renderOrder = 0.5
  }

  get hasTerrain() { return !!this.src.dem }

  /** Lowest useful camera altitude (in body radii): where the finest level reaches ~1.8 screen px per texel. */
  get topLevel() { return this.src.detail?.maxLevel ?? this.src.maxLevel }
  minAltitude(screenPx: number) { return ((screenPx * Math.PI) / 2 ** this.topLevel / 256) * 0.55 }

  private tile(z: number, row: number, col: number) {
    const key = `${z}/${row}/${col}`
    let t = this.tiles.get(key)
    if (!t) {
      const { lat1, lon0, dLat, dLon } = bounds(z, row, col)
      const dir = dirOf(lat1 - dLat / 2, lon0 + dLon / 2)
      t = { z, row, col, dir, ang: Math.max(dLat, dLon * Math.cos(Math.max(0, Math.min(Math.abs(lat1), Math.abs(lat1 - dLat))))) * 0.75, state: 0, wantedAt: 0, fade: 0 }
      this.tiles.set(key, t)
    }
    return t
  }

  /** camObj: camera in the planet's object space (unit sphere). pxPerRad: screen pixels per radian at distance 1. */
  update(camObj: THREE.Vector3, camera: THREE.Camera, mesh: THREE.Object3D, pxPerRad: number, dt: number) {
    this.frame++
    // Level z spans 2^(z+9) px around the globe: a 4K base starts at level 4, an 8K base at level 5.
    const minLevel = Math.max(this.src.minLevel, Math.floor(Math.log2(Math.max(1, this.baseWidth))) - 8)
    const d = camObj.length()
    const camDir = camObj.clone().normalize()
    const horizon = Math.acos(Math.min(1, 1 / d)) + 0.05 // a little past the horizon: mountains poke over it
    _f.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const scale = mesh.getWorldScale(_v).x
    const kids = (t: Tile) => [0, 1, 2, 3].map((i) => this.tile(t.z + 1, t.row * 2 + (i >> 1), t.col * 2 + (i & 1)))
    const visible = (t: Tile) => {
      if (Math.acos(THREE.MathUtils.clamp(t.dir.dot(camDir), -1, 1)) - t.ang > horizon) return false
      _s.center.copy(t.dir).applyMatrix4(mesh.matrixWorld)
      _s.radius = (2 * Math.sin(t.ang / 2) + 0.012) * scale // + room for terrain
      return _f.intersectsSphere(_s)
    }
    const split = (t: Tile) => {
      const dist = Math.max(camObj.distanceTo(t.dir) - 2 * Math.sin(t.ang / 2), d - 1, 1e-9)
      return t.z < this.topLevel && (Math.PI / 2 ** t.z / 256 / dist) * pxPerRad > 1.6 // screen px per texel
    }

    // 1. Fetch what the screen needs directly (no level-by-level climb), plus a coarse ancestor to fill gaps fast.
    const want: Tile[] = []
    const leaves = (t: Tile) => {
      if (!visible(t)) return
      t.wantedAt = this.frame
      if (split(t)) { kids(t).forEach(leaves); return }
      if (t.z < minLevel) return
      if (t.state === 0) want.push(t)
      let a = t, has = t.state === 2
      for (let k = 0; k < 3 && !has && a.z > minLevel; k++) { a = this.tile(a.z - 1, a.row >> 1, a.col >> 1); has = a.state === 2 }
      if (!has && a.state === 0) want.push(a)
    }
    for (const col of [0, 1]) leaves(this.tile(0, 0, col))

    // 2. Draw without overlaps: a tile gives way to its children only once every visible child can be drawn.
    const covered = (t: Tile): boolean => (split(t) && kids(t).every((k) => !visible(k) || covered(k))) || t.state === 2
    const drawn: Tile[] = []
    const draw = (t: Tile) => {
      if (!visible(t)) return
      if (split(t) && kids(t).every((k) => !visible(k) || covered(k))) { kids(t).forEach(draw); return }
      if (t.state === 2 && t.z >= minLevel) drawn.push(t)
    }
    for (const col of [0, 1]) draw(this.tile(0, 0, col))

    for (const t of want) t.wantedAt = this.frame
    want.sort((a, b) => a.z - b.z || b.dir.dot(camDir) - a.dir.dot(camDir)) // coarse first, then centre of view
    this.pending = want.length
    for (const t of new Set(want)) { if (this.loading >= MAX_LOADS) break; if (t.state === 0) this.load(t) }
    for (const t of this.tiles.values()) {
      if (t.state === 1 && this.frame - t.wantedAt > 90) t.ctrl?.abort() // stale request
      if (t.state === 3 && this.frame - t.failedAt! > 600) t.state = 0 // retry failures after ~10 s
    }

    for (const t of this.tiles.values()) if (t.mesh) t.mesh.visible = false
    for (const t of drawn) {
      t.mesh!.visible = true
      t.wantedAt = this.frame
      if (t.fade < 1) { t.fade = TileLayer.instant ? 1 : Math.min(1, t.fade + dt * 3); (t.mesh!.material as THREE.ShaderMaterial).uniforms.tileFade.value = t.fade }
    }
    this.drawnCount = drawn.length
    this.evict()
  }

  hide() { this.drawnCount = 0; this.pending = 0; for (const t of this.tiles.values()) if (t.mesh) t.mesh.visible = false }

  private async load(t: Tile) {
    t.state = 1
    const ctrl = (t.ctrl = new AbortController())
    this.loading++
    try {
      const blob = (url: string) => fetchRetry(url, ctrl.signal).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      const top = this.src.maxLevel, s = t.z - top
      const image = s > 0
        ? Promise.all([colourTile(this.src.url(top, t.row >> s, t.col >> s), ctrl.signal), blob(this.src.detail!.url(t.z, t.row, t.col)).then((b) => createImageBitmap(b))])
          .then(([colour, detail]) => {
            const sw = colour.width / 2 ** s
            return colourise(colour, (t.col & (2 ** s - 1)) * sw, (t.row & (2 ** s - 1)) * sw, sw, detail)
          })
        : blob(this.src.url(t.z, t.row, t.col)).then((b) => createImageBitmap(b)) // decoded off the main thread
      const [img, h] = await Promise.all([image, this.src.dem ? heights(this.src.dem, t, ctrl.signal) : null])
      if (this.src.dem && !h) throw new Error('dem') // never draw a flat tile among raised neighbours
      const tex = new THREE.Texture(img)
      tex.flipY = false // ImageBitmap: row 0 = north, handled in the shader
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 8
      tex.needsUpdate = true
      t.mesh = this.makeMesh(t, tex, h)
      this.group.add(t.mesh)
      t.state = 2
    } catch (e) {
      t.state = (e as Error).name === 'AbortError' ? 0 : 3 // aborted: may retry later; failed: parent stays, retried later
      t.failedAt = this.frame
    } finally {
      this.loading--
      t.ctrl = undefined
    }
  }

  private makeMesh(t: Tile, tex: THREE.Texture, h: Float32Array | null) {
    const { lat1, lon0, dLat, dLon } = bounds(t.z, t.row, t.col)
    const N = SEG + 1, pos: number[] = [], uv: number[] = [], idx: number[] = []
    const lift = h ? 0 : 0.00022 // flat tiles sit just above the base sphere's facets
    const k = this.exaggeration / this.src.radiusM
    for (let i = 0; i <= SEG; i++) for (let j = 0; j <= SEG; j++) {
      const lat = lat1 - (dLat * i) / SEG, lon = lon0 + (dLon * j) / SEG
      let m = h ? h[i * N + j] : 0
      if (this.src.sea) m = Math.max(m, 0)
      const p = dirOf(lat, lon, _v).multiplyScalar(1 + lift + m * k)
      pos.push(p.x, p.y, p.z)
      uv.push((lon + Math.PI) / (2 * Math.PI), (lat + Math.PI / 2) / Math.PI) // global uv: night lights, clouds still line up
    }
    for (let i = 0; i < SEG; i++) for (let j = 0; j < SEG; j++) {
      const a = i * N + j, b = a + N
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals() // slopes light up and fall into shade with the real Sun direction
    if (h) {
      // Skirts: a strip hanging down from each edge hides cracks where neighbours use a different level.
      const nrm = [...(g.getAttribute('normal').array as Float32Array)]
      const edge = [...Array(N).keys()].map((j) => j) // north
        .concat([...Array(N).keys()].map((i) => i * N + SEG)) // east
        .concat([...Array(N).keys()].map((j) => SEG * N + SEG - j)) // south
        .concat([...Array(N).keys()].map((i) => (SEG - i) * N)) // west
      const drop = 1 - Math.max(0.1 * dLat, 2e-5)
      const base = pos.length / 3
      edge.forEach((v) => {
        pos.push(pos[v * 3] * drop, pos[v * 3 + 1] * drop, pos[v * 3 + 2] * drop)
        uv.push(uv[v * 2], uv[v * 2 + 1])
        nrm.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2])
      })
      for (let e = 0; e + 1 < edge.length; e++) {
        if ((e + 1) % N === 0) continue
        const a = edge[e], b = edge[e + 1], c = base + e, d = base + e + 1
        idx.push(a, c, b, b, c, d)
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
      g.setIndex(idx)
    }
    const m = new THREE.ShaderMaterial({
      vertexShader: this.baseMat.vertexShader, fragmentShader: this.baseMat.fragmentShader,
      defines: { ...this.baseMat.defines, TILE: '' },
      side: THREE.DoubleSide, // skirts are seen from either side
      uniforms: {
        ...this.baseMat.uniforms, // shared uniform objects: lighting, eclipses, clouds follow the base material
        tileMap: { value: tex },
        tileRect: { value: new THREE.Vector4((lon0 + Math.PI) / (2 * Math.PI), (lat1 - dLat + Math.PI / 2) / Math.PI, dLon / (2 * Math.PI), dLat / Math.PI) },
        tileFade: { value: 0 },
      },
    })
    const mesh = new THREE.Mesh(g, m)
    mesh.frustumCulled = false
    mesh.visible = false
    return mesh
  }

  private evict() {
    const withTex = [...this.tiles.values()].filter((t) => t.mesh)
    if (withTex.length <= MAX_GPU_TILES) return
    withTex.sort((a, b) => a.wantedAt - b.wantedAt)
    for (const t of withTex.slice(0, withTex.length - MAX_GPU_TILES)) {
      if (t.wantedAt === this.frame) break
      const m = t.mesh!
      this.group.remove(m)
      m.geometry.dispose()
      const mat = m.material as THREE.ShaderMaterial
      mat.uniforms.tileMap.value.dispose()
      mat.dispose()
      t.mesh = undefined
      t.state = 0
      t.fade = 0
    }
  }
}

/** Global heightmap (m, north row first): 2048×1024 from Trek 8-bit tiles, or 1024×512 floats from ArcGIS. */
export async function globalHeights(dem: Exclude<DemSource, { kind: 'terrarium' }>) {
  const ctrl = new AbortController()
  if (dem.kind === 'arcgis') {
    const W = 1024, H = 512, dx = Math.PI / W, dy = Math.PI / 2 / H // pixel centres
    const hm = await arcgisGrid(dem, -Math.PI + dx, -Math.PI / 2 + dy, Math.PI - dx, Math.PI / 2 - dy, W, H, ctrl.signal)
    if (!hm) throw new Error('dem')
    return { hm, W, H } // image row 0 = north
  }
  // Level 2 of the CRS84 grid is 8 × 4 tiles; all 32 are needed to cover the globe.
  const W = 2048, H = 1024, z = 2, cols = 2 ** (z + 1), hm = new Float32Array(W * H)
  if (dem.kind === 'i16') {
    await Promise.all([...Array(cols * 2 ** z).keys()].map(async (i) => {
      const r = Math.floor(i / cols), c = i % cols, a = await floats(dem.url(z, r, c), ctrl.signal)
      if (a) for (let y = 0; y < 256; y++) hm.set(a.subarray(y * 256, y * 256 + 256), (r * 256 + y) * W + c * 256)
    }))
    return { hm, W, H }
  }
  const k = (dem.max - dem.min) / 255
  await Promise.all([...Array(cols * 2 ** z).keys()].map(async (i) => {
    const r = Math.floor(i / cols), c = i % cols
    const px = await pixels(dem.url(z, r, c), ctrl.signal)
    if (!px) return // missing tile: that part stays flat
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) hm[(r * 256 + y) * W + c * 256 + x] = dem.min + px[(y * 256 + x) * 4] * k
  }))
  return { hm, W, H }
}

/** Planet-scale relief: a normal map from a global heightmap (x = east, y = north slopes). */
export function demNormalMap({ hm, W, H }: { hm: Float32Array; W: number; H: number }, radiusM: number, strength = 1.5) {
  // 3×3 box blur: 8-bit DEMs have ~80 m steps, which would otherwise read as flat plateaus.
  const sm = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += hm[Math.min(H - 1, Math.max(0, y + j)) * W + ((x + i + W) % W)]
    sm[y * W + x] = s / 9
  }
  const out = new Uint8Array(W * H * 4)
  const step = (Math.PI * radiusM) / H // metres per pixel north–south
  for (let y = 0; y < H; y++) {
    const lat = Math.PI / 2 - ((y + 0.5) / H) * Math.PI, cos = Math.max(Math.cos(lat), 1e-3)
    // Near the poles a pixel spans only step·cos(lat) east–west; differencing across ~1/cos(lat) pixels keeps the
    // ground baseline near `step`, so 8-bit DEM noise is not magnified into streaks converging on the pole.
    const n = Math.min(64, Math.max(1, Math.round(1 / cos))), ew = step * cos * n
    const yn = Math.max(y - 1, 0), ys = Math.min(y + 1, H - 1)
    for (let x = 0; x < W; x++) {
      const xe = (x + n) % W, xw = (x - n + W) % W
      const dx = ((sm[y * W + xe] - sm[y * W + xw]) / (2 * ew)) * strength // east slope
      const dy = ((sm[yn * W + x] - sm[ys * W + x]) / (2 * step)) * strength // north slope
      const l = Math.hypot(dx, dy, 1), o = ((H - 1 - y) * W + x) * 4 // row 0 = south (v = 0)
      out[o] = (-dx / l) * 127.5 + 127.5; out[o + 1] = (-dy / l) * 127.5 + 127.5; out[o + 2] = (1 / l) * 127.5 + 127.5; out[o + 3] = 255
    }
  }
  const t = new THREE.DataTexture(out, W, H)
  t.wrapS = THREE.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

/** The body's real shape (lumpy Vesta, oblate Ceres): a sphere displaced by the global heightmap. */
export function shapeGeometry({ hm, W, H }: { hm: Float32Array; W: number; H: number }, radiusM: number, lowerM = 0) {
  const g = new THREE.SphereGeometry(1, 192, 96)
  const pos = g.getAttribute('position'), uv = g.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) {
    const x = Math.min(uv.getX(i) * W, W - 1), y = Math.min((1 - uv.getY(i)) * H, H - 1)
    const r = 1 + (hm[Math.floor(y) * W + Math.floor(x)] - lowerM) / radiusM
    pos.setXYZ(i, pos.getX(i) * r, pos.getY(i) * r, pos.getZ(i) * r)
  }
  g.computeVertexNormals()
  return g
}
