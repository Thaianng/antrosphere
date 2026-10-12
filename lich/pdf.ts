// PDFs made in the browser and downloaded straight away (the print dialog saved nothing on phones): each A4 page is
// painted on a canvas (the starry background, a chart, cards of text) and the pages go into a small hand-written PDF as
// JPEGs. Text is part of the picture, so it can't be selected; in exchange the page looks the same everywhere.
const W = 1240, H = 1754, M = 90 // A4 at 150 dpi; the margin
const FONT = `'Space Grotesk', 'Noto Sans Symbols', 'Noto Sans Symbols 2', sans-serif`
const SKY = new URL('../public/textures/pdf-sky.jpg', import.meta.url).href
export const INK = '#e3e9f6', DIM = '#9fabc8', WARM = '#ffc47a', WHITE = '#ffffff'

let sky: Promise<HTMLImageElement> | null = null
const loadSky = () => (sky ??= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(i); i.src = SKY }))

/** A text run: its words wrap with the ones around it; cites are set quieter. */
export type Run = { text: string; color?: string }
export type Card = { title?: string; sub?: string; paras: Run[][]; lead?: boolean }
export type Item = { heading: string } | { card: Card } | { image: HTMLCanvasElement; caption?: string } | { note: string }

export class Doc {
  pages: HTMLCanvasElement[] = []
  g!: CanvasRenderingContext2D
  y = M
  constructor(private bg: HTMLImageElement, private foot: string) { this.page() }
  static async make(foot: string) { await document.fonts.ready; return new Doc(await loadSky(), foot) }
  page() {
    const c = document.createElement('canvas'); c.width = W; c.height = H
    const g = c.getContext('2d')!
    g.fillStyle = '#101a3a'; g.fillRect(0, 0, W, H)
    if (this.bg.naturalWidth) g.drawImage(this.bg, 0, 0, W, H)
    g.textBaseline = 'top'
    this.pages.push(c); this.g = g; this.y = M
    g.font = `300 17px ${FONT}`; g.fillStyle = DIM; g.textAlign = 'center'
    g.fillText(this.foot, W / 2, H - 52, W - 2 * M); g.textAlign = 'left'
  }
  font(size: number, weight = 400) { this.g.font = `${weight} ${size}px ${FONT}` }
  /** Lines of runs wrapped to width, each line a list of [text, color]. */
  wrap(runs: Run[], size: number, width: number, weight = 400) {
    this.font(size, weight)
    const lines: [string, string][][] = [[]]
    let x = 0
    for (const r of runs) for (const w of r.text.split(/(?<=\s)/)) {
      const ww = this.g.measureText(w).width
      if (x + ww > width && x > 0 && w.trim()) { lines.push([]); x = 0 }
      if (!x && !w.trim()) continue
      lines.at(-1)!.push([w, r.color ?? INK]); x += ww
    }
    return lines
  }
  line(l: [string, string][], x: number, y: number) { for (const [t, c] of l) { this.g.fillStyle = c; this.g.fillText(t, x, y); x += this.g.measureText(t).width } }
  room() { return H - 110 - this.y }
  header(kicker: string, title: string, who: string) {
    const g = this.g
    g.textAlign = 'center'
    this.font(17, 500); g.fillStyle = '#ffcf8a'; g.fillText(kicker.toUpperCase().split('').join(' '), W / 2, this.y)
    this.font(48, 400); g.fillStyle = WHITE; g.fillText(title, W / 2, this.y + 34, W - 2 * M)
    if (who) { this.font(21, 300); g.fillStyle = '#b9c4de'; g.fillText(who, W / 2, this.y + 98, W - 2 * M) }
    g.textAlign = 'left'; this.y += who ? 150 : 110
  }
  add(it: Item) {
    if ('heading' in it) {
      if (this.room() < 180) this.page()
      const g = this.g
      this.font(20, 500); g.fillStyle = WARM; g.fillText(it.heading.toUpperCase(), M, this.y + 10); this.y += 52
    } else if ('note' in it) {
      const ls = this.wrap([{ text: it.note, color: DIM }], 18, W - 2 * M, 300)
      if (this.room() < ls.length * 26) this.page()
      this.font(18, 300); for (const l of ls) { this.line(l, M, this.y); this.y += 26 }
      this.y += 14
    } else if ('image' in it) {
      const g = this.g, top = it.caption ? 60 : 0, maxH = H - 110 - this.y - top, s = Math.min((W - 2 * M) / it.image.width, maxH / it.image.height)
      if (it.caption) { this.font(34, 400); g.fillStyle = WHITE; g.textAlign = 'center'; g.fillText(it.caption, W / 2, this.y); g.textAlign = 'left'; this.y += top }
      const w = it.image.width * s, h = it.image.height * s
      g.drawImage(it.image, (W - w) / 2, this.y, w, h); this.y += h + 30
    } else this.card(it.card)
  }
  /** A card: a rounded glass box, its title, then its paragraphs; split across pages where it has to be. */
  card(c: Card) {
    const pad = 28, width = W - 2 * M - 2 * pad, size = c.lead ? 23 : 21, lh = Math.round(size * 1.55)
    const rows: { l: [string, string][]; h: number; size: number; weight: number }[] = []
    if (c.title) for (const l of this.wrap([{ text: c.title, color: WHITE }, ...(c.sub ? [{ text: '  ' + c.sub, color: DIM }] : [])], 24, width, 500)) rows.push({ l, h: 38, size: 24, weight: 500 })
    c.paras.forEach((p, i) => { for (const l of this.wrap(p, size, width)) rows.push({ l, h: lh, size, weight: 400 }); if (i < c.paras.length - 1) rows.push({ l: [], h: 12, size, weight: 400 }) })
    const total = rows.reduce((n, r) => n + r.h, 0) + 2 * pad
    if (total > this.room() && (total < H - 200 || this.room() < 200)) this.page()
    let i = 0
    while (i < rows.length) {
      let h = pad, j = i
      while (j < rows.length && h + rows[j].h + pad <= this.room()) h += rows[j++].h
      if (j === i) { this.page(); continue }
      this.box(M, this.y, W - 2 * M, h + pad, c.lead)
      let y = this.y + pad
      for (; i < j; i++) { this.font(rows[i].size, rows[i].weight); this.line(rows[i].l, M + pad, y); y += rows[i].h }
      this.y += h + pad + 18
      if (i < rows.length) this.page()
    }
  }
  box(x: number, y: number, w: number, h: number, warm = false) {
    const g = this.g
    g.beginPath(); g.roundRect(x, y, w, h, 16)
    g.fillStyle = warm ? 'rgba(70, 46, 18, 0.78)' : 'rgba(12, 18, 42, 0.76)'; g.fill()
    g.lineWidth = 1.5; g.strokeStyle = warm ? 'rgba(255, 184, 107, 0.45)' : 'rgba(160, 190, 255, 0.26)'; g.stroke()
  }
  async save(name: string) {
    const jpegs = await Promise.all(this.pages.map((c) => new Promise<Uint8Array>((ok) => c.toBlob(async (b) => ok(new Uint8Array(await b!.arrayBuffer())), 'image/jpeg', 0.86))))
    const url = URL.createObjectURL(pdf(jpegs))
    const a = Object.assign(document.createElement('a'), { href: url, download: name.replace(/[\\/:*?"<>|]+/g, '') + '.pdf' })
    document.body.append(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60e3)
  }
}

/** A PDF of full-page JPEGs, A4 (595 × 842 pt). */
export function pdf(jpegs: Uint8Array[]) {
  const enc = new TextEncoder(), parts: Uint8Array[] = [], offsets: number[] = []
  let len = 0
  const put = (p: Uint8Array | string) => { const b = typeof p === 'string' ? enc.encode(p) : p; parts.push(b); len += b.length }
  const obj = (n: number, body: (Uint8Array | string)[]) => { offsets[n] = len; put(`${n} 0 obj\n`); body.forEach(put); put('\nendobj\n') }
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')
  const n = jpegs.length, kids = jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')
  obj(1, ['<< /Type /Catalog /Pages 2 0 R >>'])
  obj(2, [`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`])
  jpegs.forEach((j, i) => {
    const p = 3 + i * 3, draw = `q 595.28 0 0 841.89 0 0 cm /Im Do Q`
    obj(p, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`])
    obj(p + 1, [`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`])
    obj(p + 2, [`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n`, j, '\nendstream'])
  })
  const xref = len, total = 3 + n * 3
  put(`xref\n0 ${total}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  return new Blob(parts as BlobPart[], { type: 'application/pdf' })
}

/** The cards and headings of a reading already on the page (the traditional meanings, an AI reading), in order. */
export function domItems(root: Element): Item[] {
  const items: Item[] = []
  const runs = (p: Element): Run[] => [...p.childNodes].map((n) => ({ text: n.textContent ?? '', color: n instanceof Element && n.classList.contains('cite') ? DIM : p.classList.contains('edge') ? WARM : INK }))
  for (const e of root.querySelectorAll('h3.ph, .ai-head h3, .ai-chat:has(.ai-a > p:not(.note)) h3, article:has(p:not(.note)), .ai-lead, .ai-sec')) {
    if (e.matches('h3')) { items.push({ heading: e.textContent ?? '' }); continue }
    const h = e.querySelector('h4'), small = h?.querySelector('small')
    const title = h ? [...h.childNodes].filter((n) => n !== small).map((n) => n.textContent).join('').trim() : ''
    items.push({ card: { title, sub: small?.textContent ?? '', paras: [...e.querySelectorAll('p')].map(runs), lead: e.classList.contains('ai-lead') } })
  }
  return items
}

/** An element as the page shows it, painted on a canvas at `scale`: each box with a background (and a border colour), then
 *  every piece of text where the browser laid it out, in its colour and font. Enough for a chart made of boxes and text. */
export function snapshot(root: HTMLElement, scale = 2) {
  const r0 = root.getBoundingClientRect(), c = document.createElement('canvas')
  c.width = Math.ceil(r0.width * scale); c.height = Math.ceil(r0.height * scale)
  const g = c.getContext('2d')!
  g.scale(scale, scale)
  const boxes = [root, ...root.querySelectorAll<HTMLElement>('*')]
  for (const e of boxes) {
    const s = getComputedStyle(e), r = e.getBoundingClientRect(), x = r.left - r0.left, y = r.top - r0.top
    if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent') { g.fillStyle = s.backgroundColor; g.fillRect(x, y, r.width, r.height) }
    if (parseFloat(s.borderTopWidth) > 0 && e !== root) { g.strokeStyle = s.borderTopColor; g.lineWidth = parseFloat(s.borderTopWidth); g.beginPath(); g.roundRect(x + 0.5, y + 0.5, r.width - 1, r.height - 1, parseFloat(s.borderTopLeftRadius) || 0); g.stroke() }
    if (e instanceof HTMLCanvasElement) g.drawImage(e, x, y, r.width, r.height)
    if (s.boxShadow.includes('inset')) { const m = s.boxShadow.match(/rgba?\([^)]*\)/); if (m) { g.strokeStyle = m[0]; g.lineWidth = 1.5; g.strokeRect(x + 1, y + 1, r.width - 2, r.height - 2) } }
  }
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), range = document.createRange()
  g.textBaseline = 'middle'
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent ?? ''
    if (!text.trim()) continue
    const s = getComputedStyle(n.parentElement!)
    g.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.fillStyle = s.color
    if ('letterSpacing' in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing
    const up = s.textTransform === 'uppercase' ? (t: string) => t.toLocaleUpperCase('vi') : (t: string) => t
    range.selectNodeContents(n)
    const rects = range.getClientRects()
    if (rects.length <= 1) { const r = range.getBoundingClientRect(); g.fillText(up(text), r.left - r0.left, r.top - r0.top + r.height / 2); continue }
    // wrapped: word by word, each where it landed
    let i = 0
    for (const w of text.split(/(\s+)/)) {
      if (w.trim()) { range.setStart(n, i); range.setEnd(n, i + w.length); const r = range.getBoundingClientRect(); g.fillText(up(w), r.left - r0.left, r.top - r0.top + r.height / 2) }
      i += w.length
    }
  }
  return c
}

/** A PDF button's job: while the PDF is made the button is off and says so (with a star running round its edge, in CSS);
 *  once downloaded it says so for a moment. */
export async function busy(btn: HTMLButtonElement, making: string, done: string, run: () => Promise<void>) {
  const label = btn.querySelector('span')!, was = label.textContent
  btn.disabled = true; btn.setAttribute('aria-busy', 'true'); label.textContent = making
  try {
    await run()
    label.textContent = done; btn.classList.add('done')
  } finally {
    btn.disabled = btn.dataset.exportReady === 'false'; btn.removeAttribute('aria-busy')
    setTimeout(() => { label.textContent = was; btn.classList.remove('done') }, 2200)
  }
}
