// A birth chart the way astrologers print one (the wheel, the positions, the aspect grid) as an A4 PNG, plus the planets
// right now. The numbers come from src/natal.ts and match astro.com to about an arcminute; the page says plainly that
// astrology isn't science and reads nothing into the chart.
import { chart, aspects, ASPECTS, BODIES, dms, signOf, type Chart } from '../src/natal.ts'
import { SIGNS } from '../src/birth.ts'
import { cityField, tzLabel, drawStarMap } from './starmap.ts'
import { SUN, MOON, ASC, IN_SIGN, IN_HOUSE, ASPECT } from './readings.ts'
import { NAME, houseOf as houseIn, birthChart, type Birth } from '../src/reading.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
type Person = { name: string; date: string; time: string | null; place?: string | null; lat?: number | null; lon?: number | null }
type P = { name: string; date: string; time: string; tz: number; place: string; lat: number; lon: number; theme: string }

const T = '︎' // text, not emoji, presentation
const GLYPH: Record<string, string> = { sun: '☉', moon: '☽', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄', uranus: '♅', neptune: '♆', pluto: '♇', node: '☊', chiron: '⚷', asc: 'AC', mc: 'MC' }
const ZODIAC = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((z) => z + T)
const ASPECT_GLYPH = ['☌', '⚹', '□', '△', '☍']
/** Icons for the AI reading's five parts: overview, personality, feelings, work, growth. */
const AI_ICONS = ['<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>', '<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-4 3-6 7-6 0 4-3 6-7 6z"/>']
/** What each house is about, 1–12. */
const HOUSE_AREA: [string, string][] = [['self and appearance', 'bản thân, ngoại hình'], ['money and values', 'tiền bạc, giá trị'], ['communication, siblings, learning', 'giao tiếp, anh chị em, học hành'], ['home, family, roots', 'nhà, gia đình, cội nguồn'], ['creativity, romance, children', 'sáng tạo, tình yêu, con cái'], ['work, routine, health', 'công việc, nếp sống, sức khoẻ'], ['partners, marriage', 'đối tác, hôn nhân'], ['intimacy, shared resources, change', 'sự thân mật, tài chính chung, biến chuyển'], ['beliefs, study, travel', 'niềm tin, học vấn, đi xa'], ['career, reputation', 'sự nghiệp, danh tiếng'], ['friends, groups, hopes', 'bạn bè, tập thể, ước mơ'], ['inner life, solitude', 'nội tâm, sự tĩnh lặng']]
const SYM = `'Noto Sans Symbols', 'Noto Sans Symbols 2', 'DejaVu Sans', sans-serif`
const THEMES: Record<string, { bg: string; ink: string; dim: string; line: string; accent: string; hard: string; soft: string; el: string[] }> = {
  navy: { bg: '#0b1330', ink: '#f3efe6', dim: 'rgba(243,239,230,0.55)', line: 'rgba(243,239,230,0.22)', accent: '#e8c77a', hard: '#ff7a6b', soft: '#7fb2ff', el: ['#e0604f', '#5fa05a', '#d9b44a', '#4f86d9'] },
  paper: { bg: '#f3ede1', ink: '#101a3a', dim: 'rgba(16,26,58,0.55)', line: 'rgba(16,26,58,0.22)', accent: '#9a7a3a', hard: '#c8412f', soft: '#2f62b8', el: ['#c8412f', '#3f8a3a', '#b8902a', '#2f62b8'] },
  ink: { bg: '#ffffff', ink: '#000000', dim: 'rgba(0,0,0,0.6)', line: 'rgba(0,0,0,0.3)', accent: '#000000', hard: '#000000', soft: '#000000', el: ['#000', '#000', '#000', '#000'] },
}

/** Spread glyph angles (degrees) so neighbours sit at least gap apart, keeping each as close to its own place as it can. */
function spread(angles: number[], gap: number) {
  const idx = angles.map((a, i) => [a, i]).sort((x, y) => x[0] - y[0]), pos = idx.map(([a]) => a)
  for (let it = 0; it < 200; it++) {
    let moved = false
    for (let k = 0; k < pos.length; k++) {
      const j = (k + 1) % pos.length, d = ((pos[j] - pos[k] + 360) % 360) || (pos.length === 1 ? 360 : 0)
      if (d < gap) { const push = (gap - d) / 2; pos[k] -= push; pos[j] += push; moved = true }
    }
    if (!moved) break
  }
  const out: number[] = []
  idx.forEach(([, i], k) => (out[i] = pos[k]))
  return out
}

function draw(cv: HTMLCanvasElement, p: P, c: Chart, W: number, ctx: Ctx) {
  const H = Math.round(W * Math.SQRT2), s = W / 2480, th = THEMES[p.theme] ?? THEMES.navy
  cv.width = W; cv.height = H
  const g = cv.getContext('2d')!, cx = W / 2, R = 940 * s, cy = 500 * s + R
  const ang = (lon: number) => ((180 + lon - c.asc) * Math.PI) / 180 // the Ascendant on the left, the zodiac counter-clockwise
  const at = (lon: number, r: number): [number, number] => [cx + r * R * Math.cos(ang(lon)), cy - r * R * Math.sin(ang(lon))]
  const ring = (r: number, w = 2) => { g.lineWidth = w * s; g.beginPath(); g.arc(cx, cy, r * R, 0, 2 * Math.PI); g.stroke() }
  const text = (t: string, x: number, y: number, size: number, font = `'Space Grotesk', sans-serif`, weight = 400) => { g.font = `${weight} ${Math.round(size * s)}px ${font}`; g.fillText(t, x, y) }
  g.fillStyle = th.bg; g.fillRect(0, 0, W, H)
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = 'round'

  // header
  g.fillStyle = th.ink
  let fs = 96
  do { g.font = `400 ${Math.round(fs * s)}px 'Space Grotesk', sans-serif`; fs *= 0.94 } while (g.measureText(p.name || ctx.L('Birth chart', 'Lá số')).width > W * 0.84 && fs > 30)
  g.fillText(p.name || ctx.L('Birth chart', 'Lá số'), cx, 170 * s)
  const [y, m, d] = p.date.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(ctx.LOCALE, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  g.fillStyle = th.dim
  text(`${date} · ${p.time} (${tzLabel(p.tz)}) · ${p.place ? p.place + ' · ' : ''}${Math.abs(p.lat).toFixed(2)}°${p.lat >= 0 ? ctx.L('N', 'B') : ctx.L('S', 'N')} ${Math.abs(p.lon).toFixed(2)}°${p.lon >= 0 ? ctx.L('E', 'Đ') : ctx.L('W', 'T')}`, cx, 262 * s, 40, `'Space Grotesk', sans-serif`, 300)
  text(ctx.L('Tropical zodiac · Placidus houses', 'Hoàng đạo nhiệt đới · hệ nhà Placidus'), cx, 318 * s, 30, `'IBM Plex Mono', monospace`)

  // zodiac band: element tints, sign glyphs, degree ticks
  for (let z = 0; z < 12; z++) {
    g.beginPath(); g.moveTo(...at(z * 30, 0.86))
    for (let l = 0; l <= 30; l += 2) g.lineTo(...at(z * 30 + l, 1))
    for (let l = 30; l >= 0; l -= 2) g.lineTo(...at(z * 30 + l, 0.86))
    g.globalAlpha = p.theme === 'ink' ? 0 : 0.14; g.fillStyle = th.el[z % 4]; g.fill(); g.globalAlpha = 1
    g.fillStyle = p.theme === 'ink' ? th.ink : th.el[z % 4]
    text(ZODIAC[z], ...at(z * 30 + 15, 0.93), 62, SYM)
  }
  g.strokeStyle = th.line
  for (let l = 0; l < 360; l++) { g.lineWidth = (l % 10 ? 1.5 : 2.5) * s; g.beginPath(); g.moveTo(...at(l, 0.86)); g.lineTo(...at(l, l % 30 === 0 ? 1 : l % 10 === 0 ? 0.835 : l % 5 === 0 ? 0.845 : 0.852)); g.stroke() }
  g.strokeStyle = th.dim; ring(1, 3); ring(0.86, 2.5); ring(0.55, 2); ring(0.49, 1.5)

  // houses: cusp lines, numbers; the four angles bold and labelled
  c.cusps.forEach((l, i) => {
    const axis = i % 3 === 0
    g.strokeStyle = axis ? th.ink : th.line; g.lineWidth = (axis ? 4 : 2) * s
    g.beginPath(); g.moveTo(...at(l, 0.49)); g.lineTo(...at(l, axis ? 1.06 : 0.86)); g.stroke()
    const next = c.cusps[(i + 1) % 12], mid = l + (((next - l + 360) % 360) / 2)
    g.fillStyle = th.dim; text(String(i + 1), ...at(mid, 0.52), 30, `'IBM Plex Mono', monospace`)
  })
  g.fillStyle = th.ink
  ;[['AC', c.cusps[0]], ['IC', c.cusps[3]], ['DC', c.cusps[6]], ['MC', c.cusps[9]]].forEach(([t, l]) => text(t as string, ...at(l as number, 1.11), 40, `'Space Grotesk', sans-serif`, 500))

  // aspect lines inside
  const lonOf = (id: string) => (id === 'asc' ? c.asc : id === 'mc' ? c.mc : c.bodies.find((b) => b.id === id)!.lon)
  const asp = aspects(c)
  for (const a of asp) {
    if (a.kind === 0) continue
    g.strokeStyle = a.kind === 2 || a.kind === 4 ? th.hard : th.soft; g.lineWidth = (a.kind === 1 ? 2 : 3) * s
    g.globalAlpha = Math.max(0.35, 1 - Math.abs(a.orb) / 8); g.setLineDash(a.kind === 1 ? [10 * s, 10 * s] : [])
    g.beginPath(); g.moveTo(...at(lonOf(a.a), 0.49)); g.lineTo(...at(lonOf(a.b), 0.49)); g.stroke()
  }
  g.globalAlpha = 1; g.setLineDash([])

  // planets: a tick at the true place, the glyph nudged clear of its neighbours, its degree beside it
  const disp = spread(c.bodies.map((b) => b.lon), 7)
  c.bodies.forEach((b, i) => {
    g.strokeStyle = th.ink; g.lineWidth = 3 * s
    g.beginPath(); g.moveTo(...at(b.lon, 0.86)); g.lineTo(...at(b.lon, 0.83)); g.stroke()
    g.strokeStyle = th.line; g.lineWidth = 1.5 * s
    g.beginPath(); g.moveTo(...at(b.lon, 0.83)); g.lineTo(...at(disp[i], 0.77)); g.stroke()
    g.fillStyle = th.ink; text(GLYPH[b.id] + T, ...at(disp[i], 0.735), 64, SYM)
    g.fillStyle = th.dim; text(`${Math.floor(b.lon % 30)}°${b.retro ? 'r' : ''}`, ...at(disp[i], 0.645), 28, `'IBM Plex Mono', monospace`)
  })

  // positions table (left) and aspect grid (right)
  const top = 2590 * s, row = 48 * s
  g.textAlign = 'left'
  const rows: [string, number, boolean][] = [...c.bodies.map((b): [string, number, boolean] => [b.id, b.lon, b.retro]), ['asc', c.asc, false], ['mc', c.mc, false]]
  rows.forEach(([id, l, r], k) => {
    const yy = top + k * row
    g.fillStyle = th.ink; text(GLYPH[id] + (id === 'asc' || id === 'mc' ? '' : T), 170 * s, yy, id === 'asc' || id === 'mc' ? 26 : 38, id === 'asc' || id === 'mc' ? `'Space Grotesk', sans-serif` : SYM, 500)
    g.fillStyle = th.dim; text(NAME[id][ctx.VI ? 1 : 0], 240 * s, yy, 30)
    g.fillStyle = th.ink; text(dms(l), 590 * s, yy, 30, `'IBM Plex Mono', monospace`)
    g.fillStyle = p.theme === 'ink' ? th.ink : th.el[signOf(l) % 4]; text(ZODIAC[signOf(l)], 745 * s, yy, 36, SYM)
    g.fillStyle = th.dim; text(SIGNS[signOf(l)][ctx.VI ? 1 : 0] + (r ? '  r' : ''), 800 * s, yy, 28)
  })
  const pts = [...BODIES.filter((b) => b !== 'node' && b !== 'chiron'), 'asc', 'mc'], cell = 56 * s, gx = 1330 * s, gy = top - 25 * s
  g.textAlign = 'center'; g.strokeStyle = th.line; g.lineWidth = 1.5 * s
  pts.forEach((id, i) => {
    g.fillStyle = th.ink; text(GLYPH[id] + (id === 'asc' || id === 'mc' ? '' : T), gx + i * cell + cell / 2, gy + i * cell + cell / 2, id === 'asc' || id === 'mc' ? 20 : 32, id === 'asc' || id === 'mc' ? `'Space Grotesk', sans-serif` : SYM, 500)
    for (let j = 0; j < i; j++) {
      const x = gx + j * cell, yy = gy + i * cell
      g.strokeRect(x, yy, cell, cell)
      const a = asp.find((q) => (q.a === pts[j] && q.b === id) || (q.a === id && q.b === pts[j]))
      if (a) { g.fillStyle = a.kind === 0 ? th.ink : a.kind === 2 || a.kind === 4 ? th.hard : th.soft; text(ASPECT_GLYPH[a.kind] + T, x + cell / 2, yy + cell / 2 - 5 * s, 30, SYM); g.fillStyle = th.dim; text(`${Math.abs(a.orb).toFixed(0)}°`, x + cell - 13 * s, yy + cell - 11 * s, 15, `'IBM Plex Mono', monospace`) }
    }
  })
  g.fillStyle = th.dim; g.textAlign = 'left'
  ASPECTS.forEach(([en], k) => text(`${ASPECT_GLYPH[k]}${T} ${ctx.VI ? ['Hợp', 'Lục hợp', 'Vuông', 'Tam hợp', 'Đối'][k] : en}`, gx + (k % 3) * 250 * s, gy + pts.length * cell + 50 * s + Math.floor(k / 3) * 44 * s, 26, SYM))
  g.textAlign = 'center'; g.globalAlpha = 0.6
  text(ctx.L('Astronomical positions, computed from the real sky. Astrology has no scientific basis.', 'Vị trí thiên văn tính từ bầu trời thật. Chiêm tinh không có cơ sở khoa học.'), cx, H - 140 * s, 26, `'Space Grotesk', sans-serif`, 300)
  g.globalAlpha = 0.45; text('Atlas Calendar', cx, H - 90 * s, 26, `'Space Grotesk', sans-serif`, 300)
  g.globalAlpha = 1
}

export function initNatal(ctx: Ctx) {
  const { L, VI } = ctx
  const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T
  const cv = $<HTMLCanvasElement>('nt-canvas'), tz = $<HTMLSelectElement>('nt-tz'), theme = $<HTMLSelectElement>('nt-theme'), place = $('nt-place')
  let lat = 21.035, lon = 105.848, people: Person[] = []
  for (let m = -720; m <= 840; m += 15) tz.add(new Option(tzLabel(m), String(m)))
  tz.value = String(-new Date().getTimezoneOffset())
  place.value = VI ? 'Hà Nội' : 'Hanoi'
  for (const [k, en, vi] of [['navy', 'Night blue', 'Xanh đêm'], ['paper', 'Paper', 'Giấy kem'], ['ink', 'Black on white (printer)', 'Đen trắng (máy in)']]) theme.add(new Option(L(en, vi), k))
  const params = (): P | null => {
    const date = $('nt-date').value, time = $('nt-time').value
    return date && time ? { name: $('nt-name').value.trim(), date, time, tz: +tz.value, place: place.value.trim(), lat, lon, theme: theme.value } : null
  }
  const fonts = Promise.all([document.fonts.load(`40px 'Noto Sans Symbols'`, '☉☽☿♀♂♃♄♅♆♇☊♈♉♊♋♌♍♎♏♐♑♒♓☌☍'), document.fonts.load(`40px 'Noto Sans Symbols 2'`, '⚷⚹△□'), document.fonts.load("400 40px 'Space Grotesk'"), document.fonts.load("400 40px 'IBM Plex Mono'")]).catch(() => {})
  let queued = 0
  const redraw = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(async () => {
    const p = params()
    $('nt-need').hidden = !!p; cv.parentElement!.hidden = !p
    if (!p) { $('nt-read').hidden = true; return }
    const c = birthChart(p)
    read(c)
    await fonts; draw(cv, p, c, 1000, ctx)
  }) }
  // ── AI readings: queued on the server (oldest first), kept in the account ──
  type Reading = { id: number; birth: Birth; lang: string; status: string; text?: string | null; position?: number; created: number }
  const out = $('nt-ai-out'), btn = $<HTMLButtonElement>('nt-ai')
  const api = (path: string, method = 'GET', body?: unknown) => fetch(`/api/${path}`, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }).catch(() => null)
  const key = (b: Pick<Birth, 'date' | 'time' | 'tz' | 'lat' | 'lon'>) => `${b.date} ${b.time} ${b.tz} ${b.lat.toFixed(3)} ${b.lon.toFixed(3)}`
  let shown = '', watching = 0
  const say = (t: string) => { const p = document.createElement('p'); p.className = 'note'; p.textContent = t; out.replaceChildren(p); out.hidden = false }
  const whenOf = (b: Pick<Birth, 'date' | 'time'>) => new Date(`${b.date}T${b.time}:00Z`).toLocaleString(ctx.LOCALE, { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
  /** Show a reading, whatever its state; while it waits, look again every few seconds. */
  const show = (r: Reading) => {
    shown = key(r.birth); watching = r.id
    if (r.status === 'queued' || r.status === 'running') {
      say(r.status === 'running' ? L('Writing your reading… (usually 10–20 seconds)', 'Đang viết lời luận giải… (thường mất 10–20 giây)')
        : L(`In the queue: ${r.position === 1 ? 'you are next' : `number ${r.position}`}. You can leave this page; the reading will be kept in your account.`, `Đang xếp hàng: ${r.position === 1 ? 'bạn là người tiếp theo' : `bạn đứng thứ ${r.position}`}. Bạn có thể rời trang, lời giải sẽ được lưu vào tài khoản.`))
      setTimeout(async () => { if (watching !== r.id) return; const d = await (await api(`readings/${r.id}`))?.json().catch(() => null); if (d?.reading && watching === r.id) { show(d.reading); if (d.reading.status === 'done') list() } }, 3000)
      return
    }
    if (r.status === 'failed' || !r.text) return say(L("The model couldn't write this reading; try again later.", 'Mô hình chưa viết được lời giải này, bạn thử lại sau nhé.'))
    // the five parts: the overview as a lead, the other four as cards; the sources in brackets set quieter
    const parts: { title: string; paras: string[] }[] = []
    for (const l of r.text.split('\n').map((x) => x.replace(/\*\*/g, '').trim()).filter(Boolean)) {
      if (l.startsWith('#')) parts.push({ title: l.replace(/^#+\s*/, ''), paras: [] })
      else (parts.at(-1) ?? parts[parts.push({ title: '', paras: [] }) - 1]).paras.push(l)
    }
    const para = (t: string) => {
      const el = document.createElement('p')
      t.split(/(\([^)]*\))/).forEach((bit, i) => { if (!bit) return; if (i % 2) { const c = document.createElement('span'); c.className = 'cite'; c.textContent = bit; el.append(c) } else el.append(bit) })
      return el
    }
    const part = ({ title, paras }: { title: string; paras: string[] }, i: number) => {
      const sec = document.createElement('section'), h = document.createElement('h4')
      sec.className = i ? 'ai-sec' : 'ai-lead'
      if (title) { h.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${AI_ICONS[i] ?? ''}</svg>`; h.append(title); sec.append(h) }
      sec.append(...paras.map(para))
      return sec
    }
    const head = document.createElement('header'), h = document.createElement('h3'), meta = document.createElement('p'), grid = document.createElement('div')
    head.className = 'ai-head'; h.textContent = L('AI reading', 'Luận giải AI'); meta.textContent = `${r.birth.name} · ${whenOf(r.birth)} · ${r.birth.place}`; head.append(h, meta)
    grid.className = 'ai-grid'; grid.append(...parts.slice(1).map((x, i) => part(x, i + 1)))
    out.replaceChildren(head, ...(parts[0] ? [part(parts[0], 0)] : []), grid)
    const note = document.createElement('p'); note.className = 'note'
    note.textContent = L('Written by a language model from the chart above (it is sent only the positions, not the name, date or place), so it can be wrong or contradict itself. Kept in your account.', 'Do mô hình ngôn ngữ viết từ lá số ở trên (chỉ gửi vị trí các hành tinh, không gửi tên, ngày sinh hay nơi sinh), nên có thể sai hoặc mâu thuẫn. Đã lưu trong tài khoản của bạn.')
    out.append(note); out.hidden = false; $('nt-ai-cta').hidden = true
  }
  btn.onclick = async () => {
    const p = params()
    if (!p) return
    btn.disabled = true
    const r = await api('readings', 'POST', { lang: VI ? 'vi' : 'en', name: p.name || L('Birth chart', 'Lá số'), date: p.date, time: p.time, tz: p.tz, place: p.place || `${lat.toFixed(3)}, ${lon.toFixed(3)}`, lat, lon })
    btn.disabled = false
    const d = await r?.json().catch(() => null) as { reading?: Reading; limit?: number; error?: string } | null
    if (r?.ok && d?.reading) { show(d.reading); list(); return }
    $('nt-ai-cta').hidden = false
    say(r?.status === 401 ? L('Sign in to get an AI reading.', 'Đăng nhập để dùng luận giải AI.')
      : r?.status === 429 ? L(`You've used today's ${d?.limit} readings; come back tomorrow.`, `Bạn đã dùng hết ${d?.limit} lượt hôm nay, mai quay lại nhé.`)
      : d?.error === 'busy' ? L('One of your readings is still in the queue; wait for it to finish.', 'Một lời giải của bạn vẫn đang xếp hàng, đợi nó xong đã nhé.')
      : d?.error === 'too many' ? L(`You have ${d.limit} saved readings; delete some first.`, `Bạn đã lưu ${d.limit} lời giải, hãy xoá bớt trước.`)
      : r?.status === 503 ? L('AI readings are not switched on yet.', 'Luận giải AI chưa được bật.')
      : L("Couldn't send the request; try again later.", 'Chưa gửi được yêu cầu, bạn thử lại sau nhé.'))
  }
  /** The readings saved in the account: open one (its chart comes back into the form) or delete it. */
  const list = async () => {
    const d = await (await api('readings'))?.json().catch(() => null) as { readings?: Reading[] } | null
    const box = $('nt-ai-saved'), rs = d?.readings ?? []
    box.hidden = !rs.length
    const h = document.createElement('h3'); h.textContent = L('Saved AI readings', 'Các lời giải AI đã lưu')
    const ul = document.createElement('ul'); ul.className = 'b-list'
    box.replaceChildren(h, ul)
    ul.append(...rs.map((r) => {
      const li = document.createElement('li'), open = document.createElement('button'), del = document.createElement('button')
      const b = r.birth, when = whenOf(b)
      const state = r.status === 'done' ? '' : r.status === 'failed' ? L(' · failed', ' · lỗi') : L(' · waiting', ' · đang chờ')
      open.textContent = `${b.name} · ${when} · ${b.place}${state}`
      open.onclick = async () => {
        $('nt-name').value = b.name; $('nt-date').value = b.date; $('nt-time').value = b.time; tz.value = String(b.tz); place.value = b.place; setCoords(b.lat, b.lon)
        const full = await (await api(`readings/${r.id}`))?.json().catch(() => null)
        if (full?.reading) { show(full.reading); pick('tb-ai'); requestAnimationFrame(() => requestAnimationFrame(() => $('nt-tabs').scrollIntoView({ behavior: 'smooth', block: 'start' }))) }
      }
      del.className = 'x'; del.textContent = '×'; del.setAttribute('aria-label', L('Delete', 'Xoá'))
      del.onclick = async () => { if (watching === r.id) { watching = 0; out.hidden = true }; await api(`readings/${r.id}`, 'DELETE'); list() }
      li.append(open, del)
      return li
    }))
  }
  list()
  /** The big three, as traditional astrology reads them; a word of caution when a placement sits on a sign's edge. */
  const read = (c: Chart) => {
    const items: [string, number, [string, string][], string, string, number][] = [
      ['sun', c.bodies[0].lon, SUN, L('the core self', 'con người cốt lõi'), L('Born with the Sun at the very edge of a sign (a “cusp”): astrologers say both signs show.', 'Mặt Trời nằm sát ranh giới hai cung (“giáp cung”): theo chiêm tinh, người này mang nét của cả hai cung.'), 1],
      ['moon', c.bodies[1].lon, MOON, L('feelings and needs', 'cảm xúc và nhu cầu'), L('The Moon was near the edge of a sign and moves one sign every 2½ days: an hour or two either way would change it.', 'Mặt Trăng ở sát ranh giới cung và cứ 2,5 ngày lại sang cung mới: giờ sinh lệch một hai tiếng là có thể đổi cung.'), 1],
      ['asc', c.asc, ASC, L('first impressions', 'ấn tượng đầu tiên'), L('The Ascendant is near the edge of a sign and moves a degree every 4 minutes: check the birth time and time zone.', 'Cung Mọc ở sát ranh giới cung và dịch 1° mỗi 4 phút: nên kiểm tra lại giờ sinh và múi giờ.'), 2],
    ]
    $('nt-read-list').replaceChildren(...items.map(([id, lon, texts, what, edge, near]) => {
      const z = signOf(lon), deg = lon % 30, el = document.createElement('article')
      el.innerHTML = '<h4><span class="g"></span> <b></b> <small></small></h4><p></p>' + (deg < near || deg > 30 - near ? '<p class="edge"></p>' : '')
      el.querySelector('.g')!.textContent = GLYPH[id] + (id === 'asc' ? '' : T)
      el.querySelector('b')!.textContent = `${NAME[id][VI ? 1 : 0]} ${L('in', 'ở')} ${SIGNS[z][VI ? 1 : 0]}`
      el.querySelector('small')!.textContent = what
      el.querySelector('p')!.textContent = texts[z][VI ? 1 : 0]
      if (el.querySelector('.edge')) el.querySelector('.edge')!.textContent = edge
      return el
    }))
    const houseOf = (l: number) => houseIn(c.cusps, l) - 1
    const card = (glyph: string, title: string, sub: string, text: string) => {
      const el = document.createElement('article')
      el.innerHTML = '<h4><span class="g"></span> <b></b> <small></small></h4><p></p>'
      el.querySelector('.g')!.textContent = glyph; el.querySelector('b')!.textContent = title
      el.querySelector('small')!.textContent = sub; el.querySelector('p')!.textContent = text
      return el
    }
    /** A tab's panel: its heading (shown in the PDF, where every panel follows the last) and its cards. */
    const panel = (id: string, title: string, els: HTMLElement[]) => {
      const h = document.createElement('h3'), grid = document.createElement('div')
      h.className = 'ph'; h.textContent = title; grid.className = 'read-grid'; grid.append(...els)
      $(id).replaceChildren(h, grid)
    }
    const k = VI ? 1 : 0, nm = (id: string) => NAME[id][k]
    const WHAT: Record<string, [string, string]> = { mercury: ['mind and words', 'cách suy nghĩ và giao tiếp'], venus: ['love and taste', 'cách yêu và điều mình trân trọng'], mars: ['drive and action', 'cách hành động'], jupiter: ['growth and luck', 'phát triển và may mắn'], saturn: ['lessons and duty', 'bài học và trách nhiệm'] }
    const planets = (['mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const).map((id) => {
      const l = c.bodies.find((b) => b.id === id)!.lon
      return card(GLYPH[id] + T, `${nm(id)} ${L('in', 'ở')} ${SIGNS[signOf(l)][k]}`, WHAT[id][k], IN_SIGN[id][signOf(l)][k])
    })
    const houses = c.bodies.filter((b) => IN_HOUSE[b.id]).map((b) => {
      const h = houseOf(b.lon)
      return card(GLYPH[b.id] + T, `${nm(b.id)} ${L('in house', 'ở nhà')} ${h + 1}`, HOUSE_AREA[h][k], IN_HOUSE[b.id][h][k])
    })
    const ASP_NAME = VI ? ['hợp', 'lục hợp', 'vuông góc', 'tam hợp', 'đối đỉnh'] : ['conjunct', 'sextile', 'square', 'trine', 'opposite']
    const order = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn']
    const asps = aspects(c).filter((a) => order.includes(a.a) && order.includes(a.b)).sort((x, y) => Math.abs(x.orb) - Math.abs(y.orb)).flatMap((a) => {
      const [p, q] = order.indexOf(a.a) < order.indexOf(a.b) ? [a.a, a.b] : [a.b, a.a], t = ASPECT[`${p}-${q}`]?.[a.kind === 0 ? 0 : a.kind === 1 || a.kind === 3 ? 1 : 2]
      if (!t || !t[k]) return []
      return [card(`${GLYPH[p]}${T} ${ASPECT_GLYPH[a.kind]}${T} ${GLYPH[q]}${T}`, `${nm(p)} ${ASP_NAME[a.kind]} ${nm(q)}`, `${L('orb', 'sai số')} ${Math.abs(a.orb).toFixed(1)}°`, t[k])]
    })
    panel('tp-planets', L('The personal planets', 'Các hành tinh cá nhân'), planets)
    panel('tp-houses', L('The houses: where it plays out', 'Các nhà: năng lượng thể hiện ở đâu'), houses)
    panel('tp-aspects', L('Aspects: how they get along', 'Góc chiếu: các hành tinh tương tác ra sao'), asps)
    $('tb-aspects').hidden = !asps.length
    const p = params()
    if (p && key(p) !== shown) { watching = 0; shown = ''; out.hidden = true; out.replaceChildren(); $('nt-ai-cta').hidden = false } // another chart
    $('nt-read').hidden = false
  }
  const setCoords = (a: number, b: number) => { lat = a; lon = b; $('nt-coord').textContent = `${a.toFixed(3)}, ${b.toFixed(3)}`; redraw() }
  setCoords(lat, lon)
  cityField(place, $<HTMLDataListElement>('nt-cities'), (c) => c && setCoords(c[1], c[2]))
  for (const id of ['nt-name', 'nt-date', 'nt-time', 'nt-tz', 'nt-theme']) $(id).addEventListener('input', redraw)
  $('nt-png').onclick = async () => {
    const p = params()
    if (!p) return
    const big = document.createElement('canvas')
    await fonts; draw(big, p, birthChart(p), 2480, ctx) // A4 at 300 dpi
    big.toBlob((b) => { if (!b) return; const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: `birth-chart-${p.date}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4) }, 'image/png')
  }
  const from = $<HTMLSelectElement>('nt-from')
  from.onchange = () => {
    const b = people[+from.value]
    if (!from.value || !b) return
    $('nt-name').value = b.name; $('nt-date').value = b.date; $('nt-time').value = b.time ?? ''
    if (b.lat != null && b.lon != null) { place.value = b.place ?? ''; setCoords(b.lat, b.lon) }
    from.value = ''; redraw()
  }

  // the planets right now, as a small live table
  const now = () => {
    const c = chart(Date.now(), lat, lon)
    $('nt-now').replaceChildren(...c.bodies.map((b) => {
      const tr = document.createElement('tr')
      for (const [t, cls] of [[GLYPH[b.id] + T, 'g'], [NAME[b.id][VI ? 1 : 0], ''], [dms(b.lon), 'n'], [ZODIAC[signOf(b.lon)] + ' ' + SIGNS[signOf(b.lon)][VI ? 1 : 0], ''], [b.retro ? 'r' : '', 'r']]) {
        const td = document.createElement('td'); td.textContent = t; if (cls) td.className = cls; tr.append(td)
      }
      return tr
    }))
    $('nt-now-t').textContent = new Date().toLocaleString(ctx.LOCALE, { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }
  now(); setInterval(now, 60e3)

  $('t-natal').textContent = L('Birth chart', 'Lá số chiêm tinh')
  $('t-natal-note').textContent = L('The wheel astrologers draw, from the real positions of the Sun, Moon and planets at birth (tropical zodiac, Placidus houses; within about an arcminute of astro.com). It needs the time of birth and the right time zone: the Ascendant moves a degree every four minutes. Astrology has no scientific basis; this only shows where things were.',
    'Vòng lá số như các trang chiêm tinh vẫn vẽ, tính từ vị trí thật của Mặt Trời, Mặt Trăng và các hành tinh lúc sinh (hoàng đạo nhiệt đới, hệ nhà Placidus; lệch astro.com khoảng một phút cung). Cần giờ sinh và đúng múi giờ: Cung Mọc dịch 1° sau mỗi 4 phút (vd miền Nam trước 1975 dùng UTC+8). Chiêm tinh không có cơ sở khoa học; ở đây chỉ cho thấy các thiên thể ở đâu.')
  for (const [id, en, vi] of [['l-nt-from', 'From a birthday', 'Lấy từ ngày sinh'], ['l-nt-name', 'Name', 'Tên'], ['l-nt-date', 'Date of birth', 'Ngày sinh'], ['l-nt-time', 'Time of birth', 'Giờ sinh'], ['l-nt-tz', 'Time zone', 'Múi giờ'], ['l-nt-place', 'Birthplace', 'Nơi sinh'], ['l-nt-theme', 'Style', 'Kiểu'], ['t-nt-now', 'The planets now', 'Các hành tinh lúc này']]) $(id).textContent = L(en, vi)
  $('nt-need').textContent = L('Enter a date and time of birth to draw the chart.', 'Nhập ngày và giờ sinh để vẽ lá số.')
  $('nt-png').textContent = L('Download PNG', 'Tải PNG')
  $('nt-ai').textContent = L('Full reading by AI', 'Luận giải chi tiết bằng AI')
  // Tabs over the readings (arrow keys move between them)
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('#nt-tabs [role=tab]')]
  const pick = (id: string) => { for (const t of tabs) { const on = t.id === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $(t.getAttribute('aria-controls')!).hidden = !on } }
  tabs.forEach((t) => {
    t.onclick = () => pick(t.id)
    t.onkeydown = (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, on = tabs.filter((x) => !x.hidden)
      if (d) { const n = on[(on.indexOf(t) + d + on.length) % on.length]; pick(n.id); n.focus() }
    }
  })
  for (const [id, en, vi] of [['tb-big', 'Sun, Moon, Rising', 'Bộ ba chính'], ['tb-planets', 'Planets', 'Hành tinh'], ['tb-houses', 'Houses', 'Các nhà'], ['tb-aspects', 'Aspects', 'Góc chiếu'], ['tb-ai', '✦ AI reading', '✦ Luận giải AI']]) $(id).textContent = L(en, vi)
  $('ph-big').textContent = L('Sun, Moon and Ascendant', 'Mặt Trời, Mặt Trăng và Cung Mọc')
  $('nt-ai-intro').textContent = L('A full reading written by a language model from this chart: an overview, personality, feelings and relationships, work, and growth. It takes a few seconds to a minute and is kept in your account (signed in, 5 a day).',
    'Bài luận giải đầy đủ do mô hình ngôn ngữ viết từ lá số này: tổng quan, tính cách, cảm xúc và các mối quan hệ, công việc, cách phát triển. Mất vài giây đến một phút, được lưu trong tài khoản (cần đăng nhập, 5 lượt mỗi ngày).')

  /** PDF: the browser's print, to “Save as PDF”, with a light starry page (see @media print), the chart drawn sharper for it. */
  $('t-nt-pdf').textContent = L('Export PDF', 'Xuất PDF')
  $('nt-pdf').onclick = async () => {
    const p = params()
    if (!p) return
    $('pdf-title').textContent = L('Birth chart', 'Lá số chiêm tinh') + (p.name ? ` · ${p.name}` : '')
    $('pdf-who').textContent = [whenOf(p) + ` (${tzLabel(p.tz)})`, p.place, `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`].filter(Boolean).join(' · ')
    const ai = !out.hidden && !!out.querySelector('.ai-lead, .ai-sec')
    $('nt-pdf-foot').textContent = L(`Atlas Calendar · calendar.antrosphere.space — positions computed from the real sky; astrology has no scientific basis.${ai ? ' The AI reading was written by a language model from the positions only and can be wrong.' : ''}`,
      `Atlas Calendar · calendar.antrosphere.space — vị trí tính từ bầu trời thật; chiêm tinh không có cơ sở khoa học.${ai ? ' Phần luận giải AI do mô hình ngôn ngữ viết từ vị trí các hành tinh, có thể sai.' : ''}`)
    const c = birthChart(p), title = document.title
    $('pdf-sky-t').textContent = L('The sky at the moment of birth', 'Bầu trời lúc chào đời')
    await fonts; draw(cv, p, c, 2000, ctx)
    await drawStarMap($<HTMLCanvasElement>('nt-sky'), { title: p.name, date: p.date, time: p.time, tz: p.tz, place: p.place, lat, lon, theme: p.theme, names: true }, 1800, ctx)
    document.title = [L('Birth chart', 'La so'), p.name].filter(Boolean).join(' - ')
    // in the PDF the note on traditional meanings goes before the AI reading, not after it
    const note = $('nt-read-note'); $('tp-ai').before(note)
    const done = () => { document.body.classList.remove('print-natal'); document.title = title; $('nt-read').append(note); draw(cv, p, c, 1000, ctx) }
    addEventListener('afterprint', done, { once: true })
    document.body.classList.add('print-natal'); print()
  }
  $('t-nt-read').textContent = L('What traditional astrology says', 'Chiêm tinh truyền thống nói gì')
  $('nt-read-note').textContent = L('These are the meanings astrologers traditionally give these placements, written for this site. Read them for fun and for the culture: controlled tests have found no link between birth charts and personality, and descriptions like these tend to feel true for almost anyone (the Barnum effect).',
    'Đây là ý nghĩa mà chiêm tinh truyền thống gán cho các vị trí này, được viết riêng cho trang. Hãy đọc để giải trí và tìm hiểu văn hoá: các thử nghiệm có đối chứng không thấy lá số liên quan tới tính cách, và những mô tả kiểu này thường nghe đúng với hầu như ai (hiệu ứng Barnum).')
  place.placeholder = L('City', 'Thành phố')
  redraw()

  return {
    people(list: Person[]) {
      people = list
      from.replaceChildren(new Option(L('Choose someone…', 'Chọn một người…'), ''), ...list.map((b, i) => new Option(`${b.name || L('The date above', 'Ngày vừa nhập ở trên')} · ${b.date.split('-').reverse().join('/')}${b.time ? ' ' + b.time : ''}`, String(i))))
      $('nt-from-f').hidden = !list.length
    },
  }
}
