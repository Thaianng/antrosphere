// A printable star map: the whole sky above a place at a moment, drawn in the browser from the atlas's own star and
// constellation data and the same ephemeris (src/tonight.ts). Stereographic from the zenith, north up and east on the
// left, as when you lie on your back looking up. Signed in, only the parameters are saved; the picture is redrawn.
import { altAz, eclAltAz } from '../src/tonight.ts'
import { chart } from '../src/natal.ts'
import { FEATURED } from '../src/birth.ts'
import starsUrl from '../public/data/stars.bin?url'
import constUrl from '../public/data/constellations.bin?url'
import citiesUrl from '../public/data/cities.bin?url'
import { loadPacked } from '../src/pack.ts'
import { initStarMapMachine } from './star-map-machine.ts'

export type Params = { title: string; date: string; time: string; tz: number; place: string; lat: number; lon: number; theme: string; names: boolean }
type Saved = Params & { id: number }
type Person = { name: string; date: string; time: string | null; place?: string | null; lat?: number | null; lon?: number | null }
type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string; api: (path: string, method?: string, body?: unknown) => Promise<Response>; login: () => void }

const THEMES: Record<string, { bg: string; disc: string; star: string; line: string; hi: string; label: string; text: string; accent: string }> = {
  navy: { bg: '#0b1330', disc: '#0b1330', star: '#ffffff', line: 'rgba(255,255,255,0.12)', hi: 'rgba(175,205,255,0.62)', label: 'rgba(255,255,255,0.7)', text: '#f3efe6', accent: '#e8c77a' },
  paper: { bg: '#f3ede1', disc: '#101a3a', star: '#ffffff', line: 'rgba(255,255,255,0.12)', hi: 'rgba(175,205,255,0.62)', label: 'rgba(255,255,255,0.7)', text: '#101a3a', accent: '#9a7a3a' },
  ink: { bg: '#ffffff', disc: '#ffffff', star: '#000000', line: 'rgba(0,0,0,0.16)', hi: 'rgba(0,0,0,0.6)', label: 'rgba(0,0,0,0.7)', text: '#000000', accent: '#000000' }, // for a home printer
}
/** The planets as unlabelled points of light (visual magnitude, roughly) */
const PLANETS: [string, number][] = [['venus', -4], ['jupiter', -2.2], ['mars', 0.5], ['saturn', 0.7], ['mercury', 0]]
/** At most LABELS of the featured constellations above the horizon get brighter lines and (if names are on) a name; the
 *  rest keep faint lines and their stars, so the map reads from across a room. */
const NAMED = FEATURED
const LABELS = 12
const MAG_LIMIT = 6.5

let stars: number[] = [], lines: [string, string, number, number, number, number[][]][] = []
const load = Promise.all([loadPacked(starsUrl), loadPacked(constUrl)]).then(([s, c]: [number[], typeof lines]) => {
  for (let i = 0; i < s.length; i += 4) if (s[i + 2] <= MAG_LIMIT) stars.push(s[i], s[i + 1], s[i + 2])
  lines = c
})

/** The instant the map shows: the date and time as read on a clock at UTC offset tz (minutes). */
export const momentOf = (p: Params) => { const [y, m, d] = p.date.split('-').map(Number), [hh, mm] = p.time.split(':').map(Number); return Date.UTC(y, m - 1, d, hh, mm) - p.tz * 60e3 }
export const tzLabel = (tz: number) => `UTC${tz < 0 ? '−' : '+'}${Math.floor(Math.abs(tz) / 60)}${Math.abs(tz) % 60 ? ':' + String(Math.abs(tz) % 60).padStart(2, '0') : ''}`

/** Draw the poster (A-series portrait, width W px) onto a canvas. */
function draw(cv: HTMLCanvasElement, p: Params, W: number, ctx: Pick<Ctx, 'VI' | 'L' | 'LOCALE'>) {
  const H = Math.round(W * Math.SQRT2), s = W / 2480, th = THEMES[p.theme] ?? THEMES.navy, ms = momentOf(p)
  cv.width = W; cv.height = H
  const g = cv.getContext('2d')!, R = W * 0.455, cx = W / 2, cy = R + 190 * s
  const proj = (alt: number, az: number): [number, number] => { const r = R * Math.tan(((90 - alt) * Math.PI) / 360), a = (az * Math.PI) / 180; return [cx - r * Math.sin(a), cy - r * Math.cos(a)] }
  g.fillStyle = th.bg; g.fillRect(0, 0, W, H)
  g.save()
  g.beginPath(); g.arc(cx, cy, R, 0, 2 * Math.PI); g.fillStyle = th.disc; g.fill(); g.clip()
  // constellation lines: the featured ones brighter, with a soft glow
  const featured: [string, number, number][] = [] // [name, x, y]
  for (const name of NAMED) {
    const c = lines.find((l) => l[0] === name)
    if (!c) continue
    const [alt, az] = altAz([c[3], c[4]], p.lat, p.lon, ms)
    if (alt >= 12 && featured.push([ctx.VI ? c[1] : c[0], ...proj(alt, az)]) === LABELS) break
  }
  const hot = new Set(featured.map((f) => f[0]))
  g.lineJoin = g.lineCap = 'round'
  for (const [en, vi, , , , polys] of lines) for (const pl of polys) {
    const on = hot.has(ctx.VI ? vi : en)
    g.strokeStyle = on ? th.hi : th.line; g.lineWidth = (on ? 3.2 : 2) * s
    g.shadowColor = on && p.theme !== 'ink' ? th.hi : 'transparent'; g.shadowBlur = 14 * s
    g.beginPath()
    let prev = -99
    for (let i = 0; i < pl.length; i += 2) {
      const [alt, az] = altAz([pl[i], pl[i + 1]], p.lat, p.lon, ms), [x, y] = proj(Math.max(alt, -40), az)
      if (alt > -40 && prev > -40) g.lineTo(x, y); else g.moveTo(x, y)
      prev = alt
    }
    g.stroke()
  }
  g.shadowColor = 'transparent'
  // the ecliptic, faint and dashed (with the names on, as are the AC and MC below)
  if (p.names) {
    g.strokeStyle = th.accent; g.globalAlpha = 0.6; g.lineWidth = 4 * s; g.setLineDash([18 * s, 14 * s])
    g.beginPath()
    for (let l = 0, prev = -99; l <= 360; l += 2) {
      const [alt, az] = eclAltAz(l, p.lat, p.lon, ms), [x, y] = proj(Math.max(alt, -40), az)
      if (alt > -40 && prev > -40) g.lineTo(x, y); else g.moveTo(x, y)
      prev = alt
    }
    g.stroke(); g.setLineDash([]); g.globalAlpha = 1
  }
  // stars, sized by brightness
  g.fillStyle = th.star
  for (let i = 0; i < stars.length; i += 3) {
    const [alt, az] = altAz([stars[i], stars[i + 1]], p.lat, p.lon, ms)
    if (alt < 0) continue
    const [x, y] = proj(alt, az)
    g.beginPath(); g.arc(x, y, s * (0.9 + 0.55 * (MAG_LIMIT - stars[i + 2]) ** 1.6), 0, 2 * Math.PI); g.fill()
  }
  // planets: bright dots, no names
  for (const [id, mag] of PLANETS) {
    const [alt, az] = altAz(id, p.lat, p.lon, ms)
    if (alt < 0) continue
    const [x, y] = proj(alt, az)
    g.beginPath(); g.arc(x, y, s * (0.9 + 0.55 * (MAG_LIMIT - mag) ** 1.6), 0, 2 * Math.PI); g.fill()
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'
  if (p.names) {
    g.font = `400 ${Math.round(34 * s)}px 'Space Grotesk', sans-serif`; g.fillStyle = th.label; g.letterSpacing = `${Math.round(3 * s)}px`
    for (const [name, x, y] of featured) g.fillText(name, x, y + 44 * s)
    g.letterSpacing = '0px'
  }
  // the Moon, the only body named
  const [mg, mz] = altAz('moon', p.lat, p.lon, ms), ma = mg - 0.95 * Math.cos((mg * Math.PI) / 180) // seen from the ground, not Earth's centre: up to ~1° lower
  if (ma > 0) {
    const [x, y] = proj(ma, mz), r = 26 * s
    g.fillStyle = p.theme === 'ink' ? '#000' : '#f1ecdf'
    g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill()
    g.font = `500 ${Math.round(32 * s)}px 'Space Grotesk', sans-serif`
    g.fillText(ctx.L('Moon', 'Mặt Trăng'), x, y + r + 30 * s)
  }
  g.restore() // (also resets textAlign)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  // horizon ring and compass points
  g.strokeStyle = th.accent; g.lineWidth = 5 * s
  g.beginPath(); g.arc(cx, cy, R + 14 * s, 0, 2 * Math.PI); g.stroke()
  g.fillStyle = th.accent; g.font = `500 ${Math.round(34 * s)}px 'Space Grotesk', sans-serif`
  const [N, E, S, Wd] = ctx.VI ? ['B', 'Đ', 'N', 'T'] : ['N', 'E', 'S', 'W']
  g.fillText(N, cx, cy - R - 50 * s); g.fillText(S, cx, cy + R + 52 * s); g.fillText(E, cx - R - 52 * s, cy); g.fillText(Wd, cx + R + 52 * s, cy)
  // the Ascendant (the ecliptic rising in the east, on the horizon) and the Midheaven (the ecliptic on the meridian),
  // the same points as the birth chart's AC and MC; each a dot with its name towards the centre
  if (p.names) {
    const c = chart(ms, p.lat, p.lon)
    g.font = `500 ${Math.round(38 * s)}px 'Space Grotesk', sans-serif`
    for (const [t, l] of [['AC', c.asc], ['MC', c.mc]] as const) {
      const [alt, az] = eclAltAz(l, p.lat, p.lon, ms)
      if (alt < -0.5) continue
      const [x, y] = t === 'AC' ? proj(0, az) : proj(alt, az), k = Math.hypot(x - cx, y - cy) || 1
      g.beginPath(); g.arc(x, y, 12 * s, 0, 2 * Math.PI); g.fill()
      g.fillText(t, x + ((cx - x) / k) * 50 * s, y + ((cy - y) / k) * 50 * s)
    }
  }
  // caption
  g.fillStyle = th.text
  let fs = 110 * s
  const title = p.title || ctx.L('The night sky', 'Bầu trời đêm')
  do { g.font = `400 ${Math.round(fs)}px 'Space Grotesk', sans-serif`; fs *= 0.94 } while (g.measureText(title).width > W * 0.84 && fs > 30 * s)
  const ty = cy + R + 230 * s
  g.fillText(title, cx, ty)
  g.fillStyle = th.accent; g.fillRect(cx - 60 * s, ty + 95 * s, 120 * s, 4 * s)
  const [y, m, d] = p.date.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(ctx.LOCALE, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const coord = `${Math.abs(p.lat).toFixed(3)}°${p.lat >= 0 ? ctx.L('N', 'B') : ctx.L('S', 'N')} · ${Math.abs(p.lon).toFixed(3)}°${p.lon >= 0 ? ctx.L('E', 'Đ') : ctx.L('W', 'T')}`
  g.fillStyle = th.text; g.font = `300 ${Math.round(46 * s)}px 'Space Grotesk', sans-serif`
  g.fillText(`${date} · ${p.time} (${tzLabel(p.tz)})`, cx, ty + 190 * s)
  if (p.place) g.fillText(p.place, cx, ty + 260 * s)
  g.font = `400 ${Math.round(32 * s)}px 'IBM Plex Mono', monospace`; g.globalAlpha = 0.7
  g.fillText(coord, cx, ty + (p.place ? 330 : 260) * s)
  g.globalAlpha = 0.45; g.font = `300 ${Math.round(26 * s)}px 'Space Grotesk', sans-serif`
  g.fillText('Atlas Calendar', cx, H - 90 * s)
  g.globalAlpha = 1
}

// places: the atlas's city list, matched without diacritics; a name shared by several cities means the largest
type City = [string, number, number]
const fold = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/\s+/g, '').toLowerCase()
let cities: City[] | null = null, citiesP: Promise<City[]> | null = null
/** City suggestions for a text input; onPick gets the matching city as the text changes (null when nothing matches). */
/** The star map for a moment and place, once the catalogue has loaded (the birth chart's PDF uses it). */
export async function drawStarMap(cv: HTMLCanvasElement, p: Params, W: number, ctx: Pick<Ctx, 'VI' | 'L' | 'LOCALE'>) {
  await load; await document.fonts.load("300 40px 'Space Grotesk'").catch(() => {})
  draw(cv, p, W, ctx)
}

export function cityField(input: HTMLInputElement, list: HTMLDataListElement, onPick: (c: City | null) => void) {
  const suggest = () => {
    if (!cities) { citiesP ??= loadPacked(citiesUrl).then((c: City[]) => (cities = c)); citiesP.then(suggest); return }
    const q = fold(input.value)
    list.replaceChildren(...(q ? cities.filter((c) => fold(c[0]).startsWith(q)).slice(0, 12) : []).map((c) => new Option(c[0])))
    onPick(q ? cities.find((c) => fold(c[0]) === q) ?? null : null)
  }
  input.addEventListener('focus', () => { if (!cities) suggest() })
  input.addEventListener('input', suggest)
  input.addEventListener('change', () => { const hit = cities?.find((c) => fold(c[0]) === fold(input.value)); if (hit) input.value = hit[0] })
}

export function initStarMap(ctx: Ctx) {
  const { L, VI } = ctx
  const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T
  const cv = $<HTMLCanvasElement>('sm-canvas'), tz = $<HTMLSelectElement>('sm-tz'), theme = $<HTMLSelectElement>('sm-theme'), place = $('sm-place')
  let lat = 21.035, lon = 105.848, saved: Saved[] = [], editing: number | null = null, signedIn = false
  // UTC offsets in 15-minute steps; the browser's own is the default
  for (let m = -720; m <= 840; m += 15) tz.add(new Option(tzLabel(m), String(m)))
  const now = new Date()
  tz.value = String(-now.getTimezoneOffset())
  $('sm-date').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  $('sm-time').value = '21:00'
  place.value = VI ? 'Hà Nội' : 'Hanoi'
  for (const [k, en, vi] of [['navy', 'Night blue', 'Xanh đêm'], ['paper', 'Paper', 'Giấy kem'], ['ink', 'Black on white (printer)', 'Đen trắng (máy in)']]) theme.add(new Option(L(en, vi), k))

  const params = (): Params => ({ title: $('sm-title').value.trim(), date: $('sm-date').value, time: $('sm-time').value || '21:00', tz: +tz.value, place: place.value.trim(), lat, lon, theme: theme.value, names: $('sm-names').checked })
  const fonts = Promise.all([document.fonts.load("400 40px 'Space Grotesk'"), document.fonts.load("300 40px 'Space Grotesk'"), document.fonts.load("400 40px 'IBM Plex Mono'")]).catch(() => {})
  let queued = 0, drawing = 0
  const machine = initStarMapMachine(ctx, ({ date, time }) => { $('sm-date').value = date; $('sm-time').value = time; guessed = false; redraw() })
  // what the map can't show: a birth time that was guessed, and daylight (the map always draws the stars as if it were dark)
  let guessed = false
  const caveats = () => {
    const p = params(), sun = altAz('sun', p.lat, p.lon, momentOf(p))[0], out: string[] = []
    if (guessed) out.push(L('No birth time saved, so 12:00 is used: the sky turns a full circle in a day, so enter the time if you know it.', 'Chưa lưu giờ sinh nên đang dùng 12:00. Bầu trời quay trọn một vòng mỗi ngày, nên nếu biết giờ hãy nhập vào.'))
    if (sun > -6) out.push(sun > 0 ? L(`At that moment the Sun was up (${Math.round(sun)}° high): it was daytime and no stars could be seen. The map shows the stars that were there behind the daylight.`, `Lúc đó Mặt Trời đang trên trời (cao ${Math.round(sun)}°): trời sáng, mắt thường không thấy sao. Bản đồ vẽ các ngôi sao vẫn ở đó, sau ánh sáng ban ngày.`)
      : L('At that moment it was twilight: only the brightest stars could be seen. The map shows them all.', 'Lúc đó là chạng vạng: mắt thường chỉ thấy vài sao sáng nhất. Bản đồ vẽ đủ tất cả.'))
    $('sm-sky').textContent = out.join(' '); $('sm-sky').hidden = !out.length
  }
  const redraw = () => {
    const current = ++drawing
    cancelAnimationFrame(queued)
    queued = requestAnimationFrame(async () => {
      const valid = !!$('sm-date').value && $('sm-date').validity.valid && !!$('sm-time').value && $('sm-time').validity.valid
      $('sm-machine-error').hidden = valid
      $<HTMLButtonElement>('sm-png').disabled = $<HTMLButtonElement>('sm-save').disabled = !valid
      if (!valid) { machine.clear(); cv.hidden = true; return }
      caveats(); await load; await fonts
      if (current !== drawing) return
      const p = params(); draw(cv, p, 1000, ctx); cv.hidden = false; machine.update(p, cv)
    })
  }
  const setCoords = (a: number, b: number) => { lat = a; lon = b; $('sm-coord').textContent = `${a.toFixed(3)}, ${b.toFixed(3)}`; redraw() }
  setCoords(lat, lon)

  cityField(place, $<HTMLDataListElement>('sm-cities'), (c) => c && setCoords(c[1], c[2]))
  $('sm-here').onclick = () => navigator.geolocation?.getCurrentPosition(
    (pos) => { place.value = L('Here', 'Nơi này'); setCoords(pos.coords.latitude, pos.coords.longitude) },
    () => alert(L('Couldn’t get your location.', 'Không lấy được vị trí của bạn.')),
  )
  for (const id of ['sm-title', 'sm-date', 'sm-time', 'sm-tz', 'sm-theme', 'sm-names', 'sm-place']) $(id).addEventListener('input', redraw)
  $('sm-time').addEventListener('input', () => { guessed = false }) // a time typed in is a real one

  $('sm-png').onclick = async () => {
    const p = params(), big = document.createElement('canvas')
    await load; await fonts
    draw(big, p, 2480, ctx) // A4 at 300 dpi
    big.toBlob((b) => { if (!b) return; const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: `star-map-${p.date}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4) }, 'image/png')
  }

  // saved maps (signed in)
  const show = (m: Params) => {
    guessed = false; $('sm-title').value = m.title; $('sm-date').value = m.date; $('sm-time').value = m.time; tz.value = String(m.tz); place.value = m.place; theme.value = m.theme; $('sm-names').checked = m.names
    setCoords(m.lat, m.lon)
  }
  const renderList = () => {
    const list = $('sm-list')
    list.hidden = !signedIn
    list.replaceChildren(...saved.map((m) => {
      const li = document.createElement('li'), pick = document.createElement('button'), del = document.createElement('button'), name = m.title || m.date.split('-').reverse().join('/')
      li.classList.toggle('on', m.id === editing)
      pick.textContent = name
      pick.onclick = () => { editing = m.id; show(m); renderList() }
      del.className = 'x'; del.textContent = '×'; del.setAttribute('aria-label', L(`Delete ${name}`, `Xoá ${name}`))
      del.onclick = async () => {
        if (!confirm(L(`Delete the star map “${name}”?`, `Xoá bản đồ sao “${name}”?`)) || !(await ctx.api(`starmaps/${m.id}`, 'DELETE')).ok) return
        saved = saved.filter((x) => x !== m); if (editing === m.id) editing = null
        renderList()
      }
      li.append(pick, del)
      return li
    }), Object.assign(document.createElement('li'), { className: 'new', innerHTML: `<button>+ ${L('New map', 'Bản đồ mới')}</button>` }))
    ;(list.lastElementChild!.firstElementChild as HTMLButtonElement).onclick = () => { editing = null; $('sm-title').value = ''; renderList(); $('sm-title').focus() }
    $('sm-save').textContent = !signedIn ? L('Sign in to save', 'Đăng nhập để lưu') : editing ? L('Update', 'Cập nhật') : L('Save', 'Lưu')
  }
  $('sm-save').onclick = async () => {
    if (!signedIn) return ctx.login()
    const r = await ctx.api(editing ? `starmaps/${editing}` : 'starmaps', editing ? 'PUT' : 'POST', params())
    if (!r.ok) return alert(r.status === 409 ? L('You can save up to 50 star maps.', 'Bạn lưu được tối đa 50 bản đồ sao.') : L('Couldn’t save, please try again.', 'Không lưu được, bạn thử lại nhé.'))
    const m = (await r.json() as { starmap: Saved }).starmap
    saved = editing ? saved.map((x) => (x.id === m.id ? m : x)) : [...saved, m]
    editing = m.id
    renderList()
  }

  $('t-map').textContent = L('Star map', 'Bản đồ sao')
  $('t-map-note').textContent = L('The whole sky above a place at a moment you choose: a first date, a birth, a wedding. Download it as a PNG ready to print on A4 (300 dpi). Signed in, only the settings are saved and the map is redrawn from them.',
    'Toàn bộ bầu trời trên một nơi vào đúng thời khắc bạn chọn: buổi hẹn đầu, ngày sinh, ngày cưới. Tải về ảnh PNG in được khổ A4 (300 dpi). Khi đăng nhập, chỉ các thông số được lưu và bản đồ được vẽ lại từ đó.')
  $('sm-title').placeholder = L('Title (e.g. The night we met)', 'Tiêu đề (vd: Đêm ta gặp nhau)')
  place.placeholder = L('City', 'Thành phố')
  $('sm-here').textContent = L('My location', 'Vị trí của tôi')
  $('sm-names-l').append(L('Names, ecliptic, AC and MC', 'Tên chòm sao, hoàng đạo, AC, MC'))
  $('sm-tz-l').textContent = L('Time zone', 'Múi giờ')
  $('sm-png').textContent = L('Download PNG', 'Tải PNG')
  $('sm-print-title').textContent = L('Preview the A4 print', 'Xem bản in A4')
  $('sm-machine-error').textContent = L('Choose a valid date (1800–2199) and a time to draw the sky.', 'Chọn ngày hợp lệ (1800–2199) và giờ để vẽ bầu trời.')
  redraw()

  // fill in from a birthday entered or saved above (the place and time zone stay as they are)
  const from = $<HTMLSelectElement>('sm-from')
  let people: Person[] = []
  from.onchange = () => {
    const b = people[+from.value]
    if (!from.value || !b) return
    $('sm-title').value = b.name ? L(`The sky the day ${b.name} was born`, `Bầu trời ngày ${b.name} chào đời`) : L('The sky the day you were born', 'Bầu trời ngày bạn chào đời')
    $('sm-date').value = b.date; $('sm-time').value = b.time || '12:00'; guessed = !b.time
    if (b.lat != null && b.lon != null) { place.value = b.place ?? ''; setCoords(b.lat, b.lon) }
    from.value = ''; editing = null // (place and time zone stay unless the birthday has a place)
    renderList(); redraw()
  }
  $('l-sm-from').textContent = L('From a birthday', 'Lấy từ ngày sinh')

  return {
    /** The birthdays to offer: saved ones, and the one being typed above. */
    people(list: Person[]) {
      people = list
      from.replaceChildren(new Option(L('Choose someone…', 'Chọn một người…'), ''), ...list.map((b, i) => new Option(`${b.name || L('The date above', 'Ngày vừa nhập ở trên')} · ${b.date.split('-').reverse().join('/')}${b.time ? ' ' + b.time : ''}`, String(i))))
      $('sm-from-f').hidden = !list.length
    },
    /** Called once the account is known (never without an API, e.g. vite dev). */
    account: async (me: boolean) => {
      signedIn = me
      $('sm-save').hidden = false
      if (me) { const r = await ctx.api('starmaps'); if (r.ok) saved = (await r.json() as { starmaps: Saved[] }).starmaps }
      renderList()
    },
  }
}
