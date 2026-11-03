// A birth chart the way astrologers print one (the wheel, the positions, the aspect grid) as an A4 PNG, plus the planets
// right now. The numbers come from src/natal.ts and match astro.com to about an arcminute; the page says plainly that
// astrology isn't science and reads nothing into the chart.
import { AI_CALLS_PER_DAY } from '../src/ai-quota.ts'
import { chart, aspects, ASPECTS, BODIES, dms, signOf, type Chart } from '../src/natal.ts'
import { SIGNS } from '../src/birth.ts'
import { cityField, tzLabel, drawStarMap } from './starmap.ts'
import { SUN, MOON, ASC, IN_SIGN, IN_HOUSE, ASPECT } from './readings.ts'
import { NAME, houseOf as houseIn, birthChart, type Birth } from '../src/reading.ts'
import { aiReadings, AI_ICONS } from './ai.ts'
import { Doc, busy, domItems } from './pdf.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
type Person = { name: string; date: string; time: string | null; place?: string | null; lat?: number | null; lon?: number | null }
type P = { name: string; date: string; time: string; tz: number; place: string; lat: number; lon: number; theme: string }

const T = '︎' // text, not emoji, presentation
const GLYPH: Record<string, string> = { sun: '☉', moon: '☽', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄', uranus: '♅', neptune: '♆', pluto: '♇', node: '☊', chiron: '⚷', asc: 'AC', mc: 'MC' }
const ZODIAC = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((z) => z + T)
const ASPECT_GLYPH = ['☌', '⚹', '□', '△', '☍']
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
    return date && time && $('nt-date').validity.valid && $('nt-time').validity.valid ? { name: $('nt-name').value.trim(), date, time, tz: +tz.value, place: place.value.trim(), lat, lon, theme: theme.value } : null
  }
  const fonts = Promise.all([document.fonts.load(`40px 'Noto Sans Symbols'`, '☉☽☿♀♂♃♄♅♆♇☊♈♉♊♋♌♍♎♏♐♑♒♓☌☍'), document.fonts.load(`40px 'Noto Sans Symbols 2'`, '⚷⚹△□'), document.fonts.load("400 40px 'Space Grotesk'"), document.fonts.load("400 40px 'IBM Plex Mono'")]).catch(() => {})
  let queued = 0, drawing = 0
  const redraw = () => { const current = ++drawing; cancelAnimationFrame(queued); queued = requestAnimationFrame(async () => {
    const p = params(), date = $('nt-date'), time = $('nt-time'), error = $('nt-birth-error')
    const badDate = (date.value !== '' && !date.validity.valid) || date.validity.badInput, badTime = (time.value !== '' && !time.validity.valid) || time.validity.badInput
    date.setAttribute('aria-invalid', String(badDate)); time.setAttribute('aria-invalid', String(badTime))
    error.hidden = !badDate && !badTime
    error.textContent = badDate ? L('Enter a valid birth date from 1900 to 2099.', 'Nhập ngày sinh hợp lệ từ năm 1900 đến 2099.') : badTime ? L('Enter a valid birth time from 00:00 to 23:59.', 'Nhập giờ sinh hợp lệ từ 00:00 đến 23:59.') : ''
    for (const id of ['nt-png', 'nt-pdf']) {
      const button = $<HTMLButtonElement>(id)
      button.dataset.exportReady = String(!!p); button.disabled = !p || button.getAttribute('aria-busy') === 'true'
    }
    $('nt-need').hidden = !!p; cv.parentElement!.hidden = $('nt-view').hidden = !p
    if (!p) { $('nt-read').hidden = true; ai.sync(null); return }
    const c = birthChart(p)
    read(c)
    await fonts
    if (current !== drawing) return
    draw(cv, p, c, 1000, ctx)
  }) }
  // ── AI readings (lich/ai.ts) ──
  const key = (b: Pick<Birth, 'date' | 'time' | 'tz' | 'lat' | 'lon'>) => `${b.date} ${b.time} ${b.tz} ${b.lat.toFixed(3)} ${b.lon.toFixed(3)}`
  const whenOf = (b: Pick<Birth, 'date' | 'time'>) => new Date(`${b.date}T${b.time}:00Z`).toLocaleString(ctx.LOCALE, { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
  const ai = aiReadings({
    ctx, out: 'nt-ai-out', cta: 'nt-ai-cta', btn: 'nt-ai', saved: 'nt-ai-saved', kind: 'natal', icons: AI_ICONS,
    request: () => { const p = params(); return p && { name: p.name || L('Birth chart', 'Lá số'), date: p.date, time: p.time, tz: p.tz, place: p.place || `${lat.toFixed(3)}, ${lon.toFixed(3)}`, lat, lon } },
    key: (b) => key(b as Birth), label: (b) => `${b.name} · ${whenOf(b)} · ${b.place}`,
    open: (b) => {
      $('nt-name').value = b.name; $('nt-date').value = b.date; $('nt-time').value = b.time; tz.value = String(b.tz); place.value = b.place; setCoords(b.lat, b.lon)
      pick('tb-ai'); requestAnimationFrame(() => requestAnimationFrame(() => $('nt-tabs').scrollIntoView({ behavior: 'smooth', block: 'start' })))
    },
    examples: [['What kind of work suits me?', 'Tôi hợp với công việc như thế nào?'], ['How do I come across in love?', 'Trong tình cảm tôi là người thế nào?'], ['What should I work on most?', 'Tôi nên rèn luyện điều gì nhất?']],
    note: ['Written by a language model from the chart above (it is sent only the positions, not the name, date or place), so it can be wrong or contradict itself. Kept in your account.', 'Do mô hình ngôn ngữ viết từ lá số ở trên (chỉ gửi vị trí các hành tinh, không gửi tên, ngày sinh hay nơi sinh), nên có thể sai hoặc mâu thuẫn. Đã lưu trong tài khoản của bạn.'],
  })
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
    ai.sync(p) // another chart: its reading is put away
    $('nt-read').hidden = false
  }
  const setCoords = (a: number, b: number) => { lat = a; lon = b; $('nt-coord').textContent = `${a.toFixed(3)}, ${b.toFixed(3)}`; redraw() }
  $('nt-view').dataset.chartTitle = L('Birth chart', 'Lá số Chiêm tinh')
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
  const use = (b: Person) => {
    $('nt-name').value = b.name; $('nt-date').value = b.date; $('nt-time').value = b.time ?? ''
    if (b.lat != null && b.lon != null) { place.value = b.place ?? ''; setCoords(b.lat, b.lon) }
    redraw()
  }
  from.onchange = () => { const b = people[+from.value]; from.value = ''; if (b) use(b) }
  // the account's profile is where the chart starts
  addEventListener('profile', (e) => use((e as CustomEvent<Person>).detail))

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
    '')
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
      if (d) { e.preventDefault(); const n = on[(on.indexOf(t) + d + on.length) % on.length]; pick(n.id); n.focus() }
    }
  })
  for (const [id, en, vi] of [['tb-big', 'Sun, Moon, Rising', 'Bộ ba chính'], ['tb-planets', 'Planets', 'Hành tinh'], ['tb-houses', 'Houses', 'Các nhà'], ['tb-aspects', 'Aspects', 'Góc chiếu'], ['tb-ai', '✦ AI reading', '✦ Luận giải AI']]) $(id).textContent = L(en, vi)
  $('ph-big').textContent = L('Sun, Moon and Ascendant', 'Mặt Trời, Mặt Trăng và Cung Mọc')
  $('nt-ai-intro').textContent = L(`A full reading written by a language model from this chart: an overview, personality, feelings and relationships, work, and growth. It takes a few seconds to a minute and is kept in your account (sign in; ${AI_CALLS_PER_DAY} free AI calls per day shared by all features, including follow-up questions; resets at 00:00 Vietnam time).`,
    `Bài luận giải đầy đủ do mô hình ngôn ngữ viết từ lá số này: tổng quan, tính cách, cảm xúc và các mối quan hệ, công việc, cách phát triển. Mất vài giây đến một phút, được lưu trong tài khoản (cần đăng nhập; ${AI_CALLS_PER_DAY} lượt AI miễn phí mỗi ngày dùng chung mọi chức năng, kể cả hỏi thêm; cấp lại lúc 00:00 giờ Việt Nam).`)

  /** PDF, made here and downloaded (lich/pdf.ts): the chart, the sky at birth, the traditional meanings, the AI reading. */
  $('t-nt-pdf').textContent = L('Download PDF', 'Tải PDF')
  const pdfBtn = $<HTMLButtonElement>('nt-pdf')
  pdfBtn.onclick = async () => {
    const p = params()
    if (!p) return
    await busy(pdfBtn, L('Making the PDF…', 'Đang tạo PDF…'), L('Downloaded', 'Đã tải xong'), async () => {
      const shownAi = ai.shown(), name = L('Birth chart', 'Lá số chiêm tinh')
      const doc = await Doc.make(L(`Atlas Calendar · calendar.antrosphere.space — positions from the real sky; astrology has no scientific basis.${shownAi ? ' The AI reading can be wrong.' : ''}`,
        `Atlas Calendar · calendar.antrosphere.space — vị trí tính từ bầu trời thật; chiêm tinh không có cơ sở khoa học.${shownAi ? ' Phần luận giải AI có thể sai.' : ''}`))
      const wheel = document.createElement('canvas'), skyMap = document.createElement('canvas')
      await fonts; draw(wheel, p, birthChart(p), 2000, ctx)
      await drawStarMap(skyMap, { title: p.name, date: p.date, time: p.time, tz: p.tz, place: p.place, lat, lon, theme: p.theme, names: true }, 1600, ctx)
      doc.header('Atlas Calendar', name + (p.name ? ` · ${p.name}` : ''), [whenOf(p) + ` (${tzLabel(p.tz)})`, p.place, `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`].filter(Boolean).join(' · '))
      doc.add({ image: wheel })
      doc.page(); doc.add({ image: skyMap, caption: L('The sky at the moment of birth', 'Bầu trời lúc chào đời') })
      doc.page(); doc.header('Atlas Calendar', $('t-nt-read').textContent ?? '', '')
      for (const id of ['tp-big', 'tp-planets', 'tp-houses', 'tp-aspects']) domItems($(id)).forEach((it) => doc.add(it))
      doc.add({ note: $('nt-read-note').textContent ?? '' })
      if (shownAi) { doc.page(); domItems($('nt-ai-out')).forEach((it) => doc.add(it)) }
      await doc.save([L('Birth chart', 'La so chiem tinh'), p.name].filter(Boolean).join(' - '))
    })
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
