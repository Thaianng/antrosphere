// Relief tiles in real metres (normal maps) for rocket skins, foam, foil and blankets. Made once, shared.
import * as T from 'three'
import { rng } from './world.ts'

export type Relief = 'panel' | 'foam' | 'case' | 'foil' | 'quilt'
const SPAN: Record<Relief, number> = { panel: 2, foam: 1.1, case: 2, foil: 0.5, quilt: 0.6 }, tiles: Partial<Record<Relief, T.CanvasTexture>> = {}

function heights(k: Relief, n: number) {
  const h = new Float32Array(n * n), R = rng(17), m = n / SPAN[k]
  const noise = (f: number, amp: number) => {
    const g = new Float32Array(f * f).map(() => R() - 0.5), st = n / f, q = (i: number, j: number) => g[(j % f) * f + i % f]
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / st, v = y / st, i = u | 0, j = v | 0, a = u - i, b = v - j, A = a * a * (3 - 2 * a), B = b * b * (3 - 2 * b); h[y * n + x] += amp * ((q(i, j) * (1 - A) + q(i + 1, j) * A) * (1 - B) + (q(i, j + 1) * (1 - A) + q(i + 1, j + 1) * A) * B) }
  }
  if (k === 'foam') { noise(9, 3); noise(26, 2.2); noise(70, 1.8); noise(190, 1.2); return h }
  if (k === 'foil') {   // crumpled film: the upper envelope of random tilted facets
    const P = Array.from({ length: 150 }, () => [R() * n, R() * n, (R() - 0.5) * 0.5, (R() - 0.5) * 0.5, R() * 14])
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let b = -1e9; for (const [px, py, gx, gy, o] of P) { let dx = x - px, dy = y - py; dx -= Math.round(dx / n) * n; dy -= Math.round(dy / n) * n; const v = o + gx * dx + gy * dy - Math.hypot(dx, dy) * 0.28; if (v > b) b = v } h[y * n + x] = b * 0.9 }
    return h
  }
  if (k === 'quilt') { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = Math.abs(Math.sin(x / n * Math.PI * 4)), v = Math.abs(Math.sin(y / n * Math.PI * 4)); h[y * n + x] = 22 * Math.pow(Math.min(u, v), 0.4) } noise(40, 5); noise(90, 2); return h }
  noise(7, 0.9); noise(30, 0.35)   // slight oil-canning of thin skin
  const groove = (x0: number, y0: number, w: number, ht: number, d: number) => { for (let y = Math.max(0, y0 | 0); y < Math.min(n, y0 + ht); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(n, x0 + w); x++) h[y * n + x] += d }
  const dot = (cx: number, cy: number, r: number, d: number) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const q = 1 - (x * x + y * y) / (r * r); if (q > 0) h[(((cy + y) | 0) + n) % n * n + (((cx + x) | 0) + n) % n] += d * Math.sqrt(q) } }
  if (k === 'panel') {   // sheets 1 m wide, staggered, with rivet rows either side of every seam
    for (const y of [0.25, 1.25]) { groove(0, y * m, n, 3, -2.2); for (let x = 0; x < 2; x += 0.0625) for (const o of [-0.03, 0.03]) dot((x + 0.03) * m, (y + o) * m, 5, 1.6) }
    for (const [x, y0] of [[0.1, 0.25], [1.1, 0.25], [0.6, 1.25], [1.6, 1.25]]) { groove(x * m, y0 * m, 3, m, -2.2); if (y0 > 1) groove(x * m, 0, 3, 0.25 * m, -2.2); for (let y = 0; y < 1; y += 0.0625) for (const o of [-0.03, 0.03]) dot((x + o) * m, ((y0 + y + 0.03) % 2) * m, 5, 1.6) }
  } else { for (let i = 0; i < 70; i++) groove(0, R() * n, n, 1 + R() * 2, (R() - 0.5) * 0.7); groove(0, m * 1.9, n, 10, 2.2) }
  return h
}
function tile(k: Relief) {
  if (tiles[k]) return tiles[k]!
  const n = k === 'foil' ? 512 : 1024, h = heights(k, n), c = document.createElement('canvas'); c.width = c.height = n
  const g = c.getContext('2d')!, im = g.createImageData(n, n), z = 1 / (k === 'foil' ? 2.2 : 3.2)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * z, dy = (h[(y + 1) % n * n + x] - h[(y + n - 1) % n * n + x]) * z, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * n + x) * 4
    im.data[i] = 127.5 - dx * l * 127.5; im.data[i + 1] = 127.5 + dy * l * 127.5; im.data[i + 2] = 127.5 + l * 127.5; im.data[i + 3] = 255
  }
  g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return tiles[k] = t
}
/** Relief repeated so that it keeps its real size on a surface w × h metres. */
export function relief(k: Relief, w: number, h: number) { const t = tile(k).clone(); t.repeat.set(Math.max(1, Math.round(w / SPAN[k])), Math.max(0.1, h / SPAN[k])); return t }

let cells: T.CanvasTexture | null = null
/** Solar cells with their silver grid. */
export function solarTex() {
  if (cells) return cells
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!, R = rng(8); g.fillStyle = '#b9bdc4'; g.fillRect(0, 0, 512, 512)
  for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) {
    const a = x * 85.3 + 2, b = y * 64 + 2, v = R() * 14; g.fillStyle = `rgb(${12 + v * 0.4},${20 + v * 0.7},${62 + v * 2})`; g.beginPath(); g.roundRect(a, b, 81, 60, 8); g.fill()
    g.fillStyle = 'rgba(190,200,225,.55)'; for (const k of [0.33, 0.66]) g.fillRect(a, b + 60 * k, 81, 1.6); g.fillStyle = 'rgba(160,175,210,.16)'; for (let i = 4; i < 81; i += 5) g.fillRect(a + i, b, 1, 60)
  }
  cells = new T.CanvasTexture(c); cells.colorSpace = T.SRGBColorSpace; cells.anisotropy = 8; return cells
}
