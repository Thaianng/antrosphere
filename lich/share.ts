// A 9:16 picture (1080 × 1920) of a reading to share as a story: the page's night sky, a small heading, a title, the cards
// or hexagrams drawn from the page's own SVG, a few lines of text and the site's address. On a phone it goes to the share
// sheet; elsewhere (or if sharing is refused) it's downloaded.
const W = 1080, H = 1920, PAD = 84, SITE = 'calendar.antrosphere.space'
const GOLD = '#e8c27a', INK = '#eef2fb', DIM = '#9aa6bf', TONE = { good: '#9fe6b8', hard: '#ffc98b', '': INK }
const SANS = '"Space Grotesk", sans-serif', MONO = '"IBM Plex Mono", monospace'

export type Art = { svg: string; ratio: number; turn?: boolean; cap?: string; max?: number }
export type Line = { head?: string; text?: string; tone?: 'good' | 'hard' | '' }
export type Share = { kicker: string; title: string; sub?: string; art?: Art[]; lines: Line[] }

const image = (svg: string) => new Promise<HTMLImageElement>((ok, no) => {
  const img = new Image()
  img.onload = () => ok(img); img.onerror = no
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.includes('xmlns=') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))
})
/** Words laid into lines no wider than `w`; at most `max` lines, the last cut with an ellipsis. */
function wrap(c: CanvasRenderingContext2D, text: string, w: number, max: number) {
  const out: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const t = line ? `${line} ${word}` : word
    if (c.measureText(t).width <= w || !line) line = t
    else { out.push(line); line = word }
  }
  if (line) out.push(line)
  if (out.length > max) { out.length = max; let l = out[max - 1]; while (l && c.measureText(l + '…').width > w) l = l.slice(0, -1); out[max - 1] = l.trimEnd() + '…' }
  return out
}

export async function drawShare(s: Share) {
  // the Vietnamese letters live in their own subset of each font, loaded only when asked for with the text itself
  const text = [s.kicker.toUpperCase(), s.title, s.sub ?? '', ...s.lines.flatMap((l) => [l.head ?? '', l.text ?? '']), ...(s.art ?? []).map((a) => a.cap ?? '')].join(' ')
  await Promise.all([`500 64px ${SANS}`, `400 34px ${SANS}`, `400 26px ${MONO}`].map((f) => document.fonts.load(f, text).catch(() => null)))
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d')!
  // the sky: deep blue with a warm glow low down and a scatter of stars (the same every time)
  const g = c.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#0c1a3c'); g.addColorStop(0.6, '#142a5c'); g.addColorStop(1, '#241b48')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  const glow = c.createRadialGradient(W / 2, H * 0.36, 0, W / 2, H * 0.36, W * 0.8)
  glow.addColorStop(0, 'rgba(127,160,255,0.16)'); glow.addColorStop(1, 'rgba(127,160,255,0)')
  c.fillStyle = glow; c.fillRect(0, 0, W, H)
  let seed = 20260929
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (let i = 0; i < 260; i++) { c.globalAlpha = 0.15 + r() * 0.7; c.fillStyle = INK; c.beginPath(); c.arc(r() * W, r() * H, 0.6 + r() * 1.8, 0, 7); c.fill() }
  c.globalAlpha = 1
  const imgs = await Promise.all((s.art ?? []).map((a) => image(a.svg)))
  // the heading stays at the top; the rest is laid out once on a scratch canvas to measure it, then centred in the space left
  let y = 150
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'
  c.font = `400 26px ${MONO}`; c.fillStyle = GOLD
  c.fillText(s.kicker.toUpperCase().split('').join(' '), W / 2, y)
  y += 90
  c.font = `500 64px ${SANS}`; c.fillStyle = INK
  for (const l of wrap(c, s.title, W - PAD * 2, 3)) { c.fillText(l, W / 2, y); y += 78 }
  if (s.sub) { c.font = `400 32px ${SANS}`; c.fillStyle = DIM; for (const l of wrap(c, s.sub, W - PAD * 2, 2)) { c.fillText(l, W / 2, y); y += 44 } }
  y += 30
  const top = y, bottom = H - 170, scratch = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d')!
  const end = body(scratch, s, imgs, top, bottom)
  body(c, s, imgs, top + Math.max(0, (bottom - 40 - end) / 2), bottom)

  // the footer
  c.textAlign = 'center'; c.strokeStyle = 'rgba(232,194,122,0.4)'; c.lineWidth = 2
  c.beginPath(); c.moveTo(W / 2 - 90, H - 128); c.lineTo(W / 2 + 90, H - 128); c.stroke()
  c.font = `400 28px ${MONO}`; c.fillStyle = GOLD; c.fillText(SITE, W / 2, H - 76)
  return cv
}

/** The pictures and the lines from `y` down; where they end. */
function body(c: CanvasRenderingContext2D, s: Share, imgs: HTMLImageElement[], y: number, bottom: number) {
  c.textAlign = 'center'

  // the pictures: one row of up to five, two rows beyond, as large as fits in the space left for them
  if (s.art?.length) {
    const n = s.art.length, cols = n > 5 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols), gap = 28, capH = s.art.some((a) => a.cap) ? 50 : 0
    const room = Math.min(820, bottom - y - 560), w = Math.min((W - PAD * 2 - gap * (cols - 1)) / cols, (room / rows - capH) * s.art[0].ratio, s.art[0].max ?? (n === 1 ? 420 : 300)), h = w / s.art[0].ratio
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - cols * row : cols, col = i - cols * row
      const x0 = W / 2 - (inRow * w + (inRow - 1) * gap) / 2 + col * (w + gap), y0 = y + row * (h + capH + 16)
      c.save(); c.shadowColor = 'rgba(232,194,122,0.35)'; c.shadowBlur = 36
      if (s.art[i].turn) { c.translate(x0 + w / 2, y0 + h / 2); c.rotate(Math.PI); c.drawImage(imgs[i], -w / 2, -h / 2, w, h) }
      else c.drawImage(imgs[i], x0, y0, w, h)
      c.restore()
      if (s.art[i].cap) { c.font = `400 ${Math.min(26, w / 6)}px ${SANS}`; c.fillStyle = DIM; c.fillText(wrap(c, s.art[i].cap!, w + gap, 1)[0], x0 + w / 2, y0 + h + 36) }
    }
    y += rows * (h + capH + 16) + 40
  }

  // the lines, left-aligned, as many as fit above the footer
  c.textAlign = 'left'
  const many = s.lines.length > 4
  for (const l of s.lines) {
    if (y > bottom - 50) break
    if (l.head) {
      c.font = `500 ${many ? 32 : 36}px ${SANS}`; c.fillStyle = TONE[l.tone ?? '']
      for (const t of wrap(c, l.head, W - PAD * 2, 2)) { if (y > bottom - 40) break; c.fillText(t, PAD, y); y += many ? 42 : 48 }
    }
    if (l.text) {
      c.font = `400 ${many ? 29 : 33}px ${SANS}`; c.fillStyle = l.head ? DIM : INK
      const room = Math.max(1, Math.floor((bottom - y) / (many ? 40 : 46)))
      for (const t of wrap(c, l.text, W - PAD * 2, Math.min(many ? 2 : 5, room))) { c.fillText(t, PAD, y); y += many ? 40 : 46 }
    }
    y += many ? 18 : 30
  }
  return y
}

/** Draw the picture and share it, or download it where sharing files isn't offered. */
export async function share(s: Share, name: string) {
  const cv = await drawShare(s), blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, 'image/png'))
  if (!blob) return
  const file = new File([blob], `${name}.png`, { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: s.title }); return } catch (e) { if ((e as Error).name === 'AbortError') return }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name })
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4)
}

const ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>'
/** A "Share as a picture" button that builds its picture when pressed. */
export function shareButton(L: (en: string, vi: string) => string, make: () => Share | null, name: () => string) {
  const b = document.createElement('button')
  b.type = 'button'; b.className = 'pill alt share'
  b.innerHTML = `${ICON}<span></span>`
  b.querySelector('span')!.textContent = L('Share as a picture', 'Chia sẻ ảnh')
  b.onclick = async () => {
    const s = make()
    if (!s || b.disabled) return
    b.disabled = true
    try { await share(s, name()) } finally { b.disabled = false }
  }
  return b
}
