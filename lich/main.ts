// Atlas Calendar: the Vietnamese lunar calendar computed from the real Moon and Sun, the 24 solar terms and the festivals,
// and the sky on your birthday. A side site of Atlas of Space; the maths lives in src/ (checked by npm run check).
import { toLunar, jdFromDate, yearName, yearAnimal, monthName, dayName, TERMS, termAt, termsBetween, type LunarDate } from '../src/lunar.ts'
import { birthSky } from '../src/birth.ts'
import { fromJD } from '../src/astro.ts'
import { moonAt } from '../src/calendar-machine.ts'
import { initCalendarMachine } from './orrery.ts'
import { initStarMap, cityField } from './starmap.ts'
import { initNatal } from './natal.ts'
import { initTuVi } from './tuvi.ts'
import { initTarot } from './tarot.ts'
import { initIChing } from './iching.ts'
import { initCouple } from './couple.ts'
import { initNumerology } from './numerology.ts'
import { initYear } from './year.ts'
import { initChartView } from './chart-view.ts'
import { almanacBlock, dayCard, initToday, initPickDays, account } from './today.ts'
import { initTuck } from './tuck.ts'
import { initJournal } from './journal.ts'
import { initTet } from './tet.ts'
import { initWelcome } from './welcome.ts'
import { readAccount, readHome } from '../src/home-context.ts'
import { startVisit } from '../src/visits.ts'
import { TARGETS } from '../src/usage-schema.ts'
import { calendarDate } from '../src/home.ts'
import { initAiQuota } from './ai-quota.ts'
import './style.css'

/** The main atlas; "See the sky at that moment" opens it there (?t=ISO#sky). */
const host = location.hostname
const ATLAS = host.endsWith('.workers.dev') ? `https://${host.replace(/^antrosphere-lich\./, 'antrosphere.')}/` // antrosphere-lich.<account>.workers.dev → antrosphere.…
  : /^(calendar|lich)\./.test(host) ? `https://${host.replace(/^(calendar|lich)\./, '')}/` : 'http://localhost:5173/' // calendar.<domain> → <domain>; dev: the atlas's dev server

// Three areas, each its own address so each can be found on its own: the calendar (/), what's about you (/cua-toi) and
// the things to try (/kham-pha). One page and one script; the address says which part shows.
type Area = 'cal' | 'me' | 'explore'
const PATHS: Record<Area, string> = { cal: '/', me: '/cua-toi', explore: '/kham-pha' }
const TOOLS: Record<string, Area> = { year: 'me', tuvi: 'me', bazi: 'me', natal: 'me', num: 'me', tarot: 'explore', iching: 'explore', couple: 'explore', map: 'explore' }
const AREA: Area = location.pathname.startsWith('/cua-toi') ? 'me' : location.pathname.startsWith('/kham-pha') ? 'explore' : 'cal'
const visit = startVisit('calendar')
const usagePage = AREA === 'cal' ? 'calendar' : AREA === 'me' ? 'personal' : 'explore'
if (!document.documentElement.classList.contains('calendar-welcome')) visit.track(usagePage, 'view')
const trackTarget = (event: 'feature' | 'complete', target: string) => {
  if (TARGETS.includes(target as typeof TARGETS[number])) visit.track(usagePage, event, target as typeof TARGETS[number])
}
document.addEventListener('usage-complete', e => trackTarget('complete', (e as CustomEvent<string>).detail))
document.addEventListener('click', e => {
  if (document.documentElement.matches('.calendar-welcome, .calendar-entering')) return
  const el = (e.target as Element).closest('button, a, summary')
  if (!el) return
  const tab = el.getAttribute('aria-controls')
  if (tab && tab in TOOLS) trackTarget('feature', tab)
  else if (el.closest('.jr')) trackTarget('feature', 'journal')
  else if (el.closest('.jr-back')) trackTarget('feature', 'lookback')
  else if (el.closest('#me-today')) trackTarget('feature', 'today')
})
const focusHomeAnchor = () => {
  if (!['#journal-today', '#journal-lookback'].includes(location.hash)) return
  requestAnimationFrame(() => { const el = document.getElementById(location.hash.slice(1)); if (el?.getClientRects().length) el.scrollIntoView({ block: 'start' }) })
}
addEventListener('account', focusHomeAnchor)
addEventListener('home-anchor-ready', focusHomeAnchor)
addEventListener('hashchange', focusHomeAnchor)
{ // old links (/#tarot, the morning note's /#me-today) go to the area that now has them
  const h = location.hash.slice(1), to = h === 'me-today' ? 'me' : TOOLS[h]
  if (to && to !== AREA) location.replace(PATHS[to] + location.hash)
}
document.documentElement.dataset.area = AREA

const stored = (() => { try { return localStorage.getItem('lang') } catch { return null } })()
const VI = (stored ?? navigator.language).toLowerCase().startsWith('vi')
const L = (en: string, vi: string) => (VI ? vi : en)
const LOCALE = VI ? 'vi-VN' : 'en-US'
document.documentElement.lang = VI ? 'vi' : 'en'
const $ = (id: string) => document.getElementById(id)!
const aiQuota = initAiQuota({ L })

/** [lunar day, month, English, Vietnamese, short label, note en, note vi] */
const FEASTS: [number, number, string, string, string, string, string][] = [
  [1, 1, 'Tết, the Lunar New Year', 'Tết Nguyên Đán', 'Tết', 'Usually the second new Moon after the winter solstice, so it always falls between 21 January and 20 February.', 'Thường là lần trăng mới thứ hai sau Đông chí, nên luôn rơi vào khoảng 21/1 đến 20/2.'],
  [2, 1, 'Tết (day 2)', 'Mùng 2 Tết', 'Tết', '', ''],
  [3, 1, 'Tết (day 3)', 'Mùng 3 Tết', 'Tết', '', ''],
  [15, 1, 'First full moon of the year', 'Rằm tháng Giêng', 'Rằm', 'The first full Moon of the lunar year (Tết Nguyên Tiêu).', 'Trăng rằm đầu tiên của năm âm lịch (Tết Nguyên Tiêu).'],
  [10, 3, 'Hùng Kings’ Festival', 'Giỗ Tổ Hùng Vương', 'Giỗ Tổ', 'A public holiday in Vietnam.', 'Ngày nghỉ lễ ở Việt Nam.'],
  [15, 4, 'Vesak', 'Lễ Phật Đản', 'Phật Đản', 'The full Moon of the fourth month.', 'Rằm tháng Tư.'],
  [5, 5, 'Double Fifth festival', 'Tết Đoan Ngọ', 'Đoan Ngọ', 'Fifth day of the fifth month, close to the summer solstice.', 'Mùng 5 tháng 5, “Tết giết sâu bọ”, gần ngày Hạ chí.'],
  [15, 7, 'Vu Lan (Ghost Festival)', 'Lễ Vu Lan', 'Vu Lan', 'The full Moon of the seventh month.', 'Rằm tháng Bảy.'],
  [15, 8, 'Mid-Autumn Festival', 'Tết Trung thu', 'Trung thu', 'The full Moon nearest the autumn equinox, the Harvest Moon: for a few nights it rises soon after sunset.', 'Trăng rằm gần Thu phân nhất: mấy đêm liền trăng mọc ngay sau hoàng hôn nên trông đặc biệt sáng và to.'],
  [23, 12, 'Kitchen Gods’ Day', 'Ông Công Ông Táo', 'Táo Quân', 'A week before Tết, when the Kitchen Gods report to Heaven.', 'Một tuần trước Tết, ngày tiễn Táo Quân về trời.'],
]
const feast = (l: LunarDate) => (l.leap ? undefined : FEASTS.find(([d, m]) => d === l.day && m === l.month))
const NAMES: Record<string, [string, string]> = { sun: ['Sun', 'Mặt Trời'], moon: ['Moon', 'Mặt Trăng'], mercury: ['Mercury', 'Sao Thủy'], venus: ['Venus', 'Sao Kim'], mars: ['Mars', 'Sao Hỏa'], jupiter: ['Jupiter', 'Sao Mộc'], saturn: ['Saturn', 'Sao Thổ'] }

// Dates are plain calendar days (UTC arithmetic, no DST); "today" is today in Vietnam, where the lunar calendar is kept.
type Day = { y: number; m: number; d: number }
const vnNow = () => { const v = new Date(Date.now() + 7 * 3600e3); return { y: v.getUTCFullYear(), m: v.getUTCMonth() + 1, d: v.getUTCDate() } }
const addDays = (a: Day, n: number): Day => { const v = new Date(Date.UTC(a.y, a.m - 1, a.d + n)); return { y: v.getUTCFullYear(), m: v.getUTCMonth() + 1, d: v.getUTCDate() } }
const same = (a: Day, b: Day) => a.y === b.y && a.m === b.m && a.d === b.d
const lunarOf = (a: Day) => toLunar(a.d, a.m, a.y)
/** Solar terms starting on each Vietnamese civil day of [from, from + n days), keyed "y-m-d": [term, instant ms]. */
function termDays(from: Day, n: number) {
  const out = new Map<string, [number, number]>(), jd0 = jdFromDate(from.d, from.m, from.y) - 0.5 - 7 / 24
  for (const [i, jd] of termsBetween(jd0, jd0 + n)) { const v = new Date(fromJD(jd) + 7 * 3600e3); out.set(`${v.getUTCFullYear()}-${v.getUTCMonth() + 1}-${v.getUTCDate()}`, [i, fromJD(jd)]) }
  return out
}
const key = (a: Day) => `${a.y}-${a.m}-${a.d}`
const fmtTime = (ms: number) => new Date(ms).toLocaleString(LOCALE, { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })
let sel: Day = calendarDate(new URLSearchParams(location.search).get('date')) ?? vnNow(), view = { y: sel.y, m: sel.m }
const WD = VI ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function renderMonth() {
  const first = { y: view.y, m: view.m, d: 1 }, lead = (new Date(Date.UTC(view.y, view.m - 1, 1)).getUTCDay() + 6) % 7, start = addDays(first, -lead)
  const terms = termDays(start, 42), today = vnNow()
  $('m-title').textContent = VI ? `Tháng ${view.m} năm ${view.y}` : new Date(Date.UTC(view.y, view.m - 1, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  ;($('prev') as HTMLButtonElement).disabled = view.y === 1800 && view.m === 1
  ;($('next') as HTMLButtonElement).disabled = view.y === 2199 && view.m === 12
  const l0 = lunarOf(first), l1 = lunarOf({ y: view.y, m: view.m, d: new Date(Date.UTC(view.y, view.m, 0)).getUTCDate() })
  $('m-lunar').textContent = `${L('Lunar', 'Âm lịch')} ${l0.month === l1.month ? `${L('month', 'tháng')} ${l0.month}` : `${L('months', 'tháng')} ${l0.month}–${l1.month}`} · ${L('year', 'năm')} ${yearName(l1.year)}`
  const grid = $('grid'), jd = journal.days(view.y, view.m)
  const focusDay = sel.y === view.y && sel.m === view.m ? sel : first
  grid.replaceChildren()
  for (let i = 0; i < 42; i++) {
    const a = addDays(start, i), l = lunarOf(a), f = feast(l), tm = terms.get(key(a)), b = document.createElement('button')
    const bd = bdaysOn(a, l)
    b.id = `cal-day-${a.y}-${a.m}-${a.d}`
    b.dataset.date = `${a.y}-${String(a.m).padStart(2, '0')}-${String(a.d).padStart(2, '0')}`
    b.tabIndex = same(a, focusDay) ? 0 : -1
    b.disabled = a.y < 1800 || a.y > 2199
    b.className = 'cell' + (a.m !== view.m ? ' out' : '') + (i % 7 === 6 ? ' sun' : '') + (l.day === 1 || l.day === 15 ? ' l1' : '') + (f ? ' feast' : '') + (bd ? ' bday' : '')
    if (same(a, today)) b.classList.add('today')
    if (a.m === view.m && jd.has(a.d)) b.classList.add('jr-on')
    if (same(a, sel)) b.setAttribute('aria-current', 'date')
    const tag = f ? f[4] : bd || (tm ? TERMS[tm[0]][VI ? 1 : 0] : '')
    b.innerHTML = `<span class="sd">${a.d}</span><span class="ld">${l.day === 1 ? `${l.day}/${l.month}${l.leap ? L(' leap', ' n') : ''}` : l.day}</span>${tag ? `<span class="tag${f ? '' : bd ? ' bd' : ' term'}"></span>` : ''}`
    if (tag) b.querySelector('.tag')!.textContent = tag
    b.setAttribute('aria-label', `${a.d}/${a.m}/${a.y} · ${L('lunar', 'âm lịch')} ${l.day}/${l.month}${tag ? ' · ' + tag : ''}`)
    b.onclick = () => { sel = a; if (a.m !== view.m) view = { y: a.y, m: a.m }; renderMonth(); renderDay(); $(`cal-day-${key(a)}`).focus({ preventScroll: true }) }
    grid.append(b)
  }
}

function renderDay() {
  machine?.show(sel)
  const l = lunarOf(sel), [en, vi] = yearAnimal(l.year), f = feast(l), term = TERMS[termAt(l.jd)]
  const noon = Date.UTC(sel.y, sel.m - 1, sel.d, 13) // 20:00 in Vietnam: the Moon as you'd see it that evening
  const mo = moonAt(noon), next = termDays(addDays(sel, 1), 20).values().next().value
  const date = new Date(Date.UTC(sel.y, sel.m - 1, sel.d)).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const rows: [string, string][] = [
    [L('Lunar date', 'Ngày âm'), `${l.day}/${l.month}${l.leap ? L(' (leap month)', ' (tháng nhuận)') : ''}`],
    [L('Day', 'Ngày'), dayName(l.jd)], [L('Month', 'Tháng'), monthName(l)], [L('Year', 'Năm'), `${yearName(l.year)} · ${VI ? vi : en}`],
    [L('Solar term', 'Tiết khí'), VI ? term[1] : `${term[0]} (${term[1]})`],
    [L('Moon (evening)', 'Trăng (buổi tối)'), `${Math.round(mo.lit * 100)}% · ${mo.lit > 0.97 ? L('full', 'tròn') : mo.lit < 0.03 ? L('new', 'không trăng') : mo.waxing ? L('waxing', 'đang tròn dần') : L('waning', 'đang khuyết dần')}`],
  ]
  if (next) rows.push([L('Next term', 'Tiết tiếp theo'), `${TERMS[next[0]][VI ? 1 : 0]} · ${fmtTime(next[1])}`])
  const el = $('day')
  el.innerHTML = `<p class="kicker"></p><h2 class="big"></h2><p class="sub"></p>${f ? '<p class="feast"><b></b><span></span></p>' : ''}<dl>${rows.map(() => '<dt></dt><dd></dd>').join('')}</dl>`
  el.querySelector('.kicker')!.textContent = date
  el.querySelector('.big')!.textContent = `${l.day}`
  el.querySelector('.sub')!.textContent = `${L('month', 'tháng')} ${l.month}${l.leap ? L(' leap', ' nhuận') : ''} ${L('of', 'năm')} ${yearName(l.year)}`
  if (f) { el.querySelector('.feast b')!.textContent = VI ? f[3] : f[2]; el.querySelector('.feast span')!.textContent = VI ? f[6] : f[5] }
  const dts = el.querySelectorAll('dt'), dds = el.querySelectorAll('dd')
  rows.forEach(([k, v], i) => { dts[i].textContent = k; dds[i].textContent = v })
  const t = vnNow()
  el.append(almanacBlock({ VI, L }, sel.y, sel.m, sel.d, t.y === sel.y && t.m === sel.m && t.d === sel.d, ATLAS), dayCard({ VI, L }, sel.y, sel.m, sel.d), dayJournal.root)
  dayJournal.show(`${sel.y}-${String(sel.m).padStart(2, '0')}-${String(sel.d).padStart(2, '0')}`)
}

// ───────────── Account (signed in on the atlas's root domain; the cookie is shared) and saved birthdays ─────────────
type Saved = { id: number; name: string; date: string; time: string | null; place: string | null; lat: number | null; lon: number | null; gender: 'male' | 'female' | null; self: boolean }
let me: { name: string; picture: string } | null = null, saved: Saved[] = [], editing: number | null = null
/** The birthplace typed above, once it matches a city in the list. */
let bWhere: { lat: number; lon: number } | null = null
const where = () => ({ place: bWhere ? ($('b-place') as HTMLInputElement).value.trim() : null, lat: bWhere?.lat ?? null, lon: bWhere?.lon ?? null })
/** Names whose birthday (solar, or lunar: the lunar day and month they were born on) falls on this day. */
function bdaysOn(a: Day, l: LunarDate) {
  return saved.flatMap((p) => {
    const [y, m, d] = p.date.split('-').map(Number), pl = toLunar(d, m, y), out: string[] = []
    if (a.m === m && a.d === d && a.y >= y) out.push(p.name)
    if (!l.leap && l.day === pl.day && l.month === pl.month && l.year > pl.year) out.push(`${p.name} (${L('lunar', 'âm')})`)
    return out
  }).join(', ')
}
const api = (path: string, method = 'GET', body?: unknown) => fetch(`/api/${path}`, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
async function initAccount() {
  const context = await readAccount()
  if (!context.available) return
  me = context.user
  if (me) aiQuota.load().catch(error => console.error('AI quota initialization failed', { error }))
  star.account(!!me)
  tv.account(!!me)
  account(!!me, login) // the card of the day turns over
  const acct = $('acct'), save = $('b-save'), name = $('b-name') as HTMLInputElement
  save.hidden = $('b-name-f').hidden = false
  name.placeholder = L('Name (e.g. Mum)', 'Tên (vd: Mẹ)')
  if (!me) {
    acct.innerHTML = '<button class="login"></button>'
    acct.querySelector('button')!.textContent = L('Sign in with Google', 'Đăng nhập bằng Google')
    acct.querySelector('button')!.onclick = login
    save.textContent = L('Sign in to save', 'Đăng nhập để lưu')
    save.onclick = login
    return
  }
  acct.innerHTML = '<img alt="" referrerpolicy="no-referrer" width="24" height="24" /><span></span><button class="logout"></button>'
  Object.assign(acct.querySelector('img')!, { src: me.picture, hidden: !me.picture })
  acct.querySelector('span')!.textContent = me.name
  acct.querySelector('button')!.textContent = L('Sign out', 'Đăng xuất')
  acct.querySelector('button')!.onclick = async () => { await api('auth/logout', 'POST'); location.reload() }
  save.onclick = saveBirthday
  $('b-gender-f').hidden = $('b-self-f').hidden = false
  const home = await readHome()
  let birthdaysLoaded = !!home
  if (home) saved = home.birthdays
  else { const r = await api('birthdays'); if (r.ok) { saved = (await r.json() as { birthdays: Saved[] }).birthdays; birthdaysLoaded = true } }
  const mine = saved.find((p) => p.self)
  if (mine && !($('b-date') as HTMLInputElement).value) loadInto(mine)
  renderSaved(); renderMonth(); announce()
  let skipped = false
  try { skipped = !!localStorage.getItem('profile-skip') } catch { /* private window: ask */ }
  if (birthdaysLoaded && !mine && !skipped) askProfile()
}
/** Tell every tool who "me" is: the account's own profile, the default for the charts, "Your day" and Couple. */
const announce = () => { const mine = saved.find((p) => p.self); if (mine) dispatchEvent(new CustomEvent('profile', { detail: mine })) }
/** Once, after the first sign-in: the profile (name, birth date; time and gender optional), with consent. Skippable. */
function askProfile() {
  const d = $('profile') as HTMLDialogElement, f = (id: string) => $(id) as HTMLInputElement, err = $('pf-err')
  f('pf-name').value = me?.name ?? ''
  try { f('pf-date').value = localStorage.getItem('me-birth') ?? '' } catch { /* nothing kept */ }
  $('pf-skip').onclick = () => { try { localStorage.setItem('profile-skip', '1') } catch { /* asked again next time */ } d.close() }
  $('pf-form').onsubmit = async (e) => {
    e.preventDefault()
    const body = { name: f('pf-name').value, date: f('pf-date').value, time: f('pf-time').value || null, gender: f('pf-gender').value || null, self: true }
    const r = await api('birthdays', 'POST', body).catch(() => null)
    if (!r?.ok) { err.textContent = r?.status === 409 ? L('You already have 50 saved birthdays: mark one of them as you instead.', 'Bạn đã lưu đủ 50 ngày sinh: hãy đánh dấu "Đây là tôi" cho một người trong số đó.') : L('Couldn’t save, please try again.', 'Không lưu được, bạn thử lại nhé.'); err.hidden = false; return }
    const b = (await r.json() as { birthday: Saved }).birthday
    saved = [b, ...saved.map((x) => ({ ...x, self: false }))]
    loadInto(b); renderSaved(); renderMonth(); announce(); d.close()
  }
  d.showModal()
}
const login = () => { dispatchEvent(new Event('sign-in')); location.href = `/api/auth/login?return=${encodeURIComponent(location.href)}` } // 'sign-in': tools keep what was typed
async function saveBirthday() {
  const self = ($('b-self') as HTMLInputElement).checked
  const body = { name: ($('b-name') as HTMLInputElement).value, date: ($('b-date') as HTMLInputElement).value, time: ($('b-time') as HTMLInputElement).value || null, ...where(), gender: ($('b-gender') as HTMLSelectElement).value || null, self }
  if (!body.name.trim() || !body.date) { ($(body.name.trim() ? 'b-date' : 'b-name') as HTMLInputElement).focus(); return }
  const r = await api(editing ? `birthdays/${editing}` : 'birthdays', editing ? 'PUT' : 'POST', body)
  if (!r.ok) return alert(r.status === 409 ? L('You can save up to 50 birthdays.', 'Bạn lưu được tối đa 50 ngày sinh.') : L('Couldn’t save, please try again.', 'Không lưu được, bạn thử lại nhé.'))
  const b = (await r.json() as { birthday: Saved }).birthday
  saved = (editing ? saved.map((x) => (x.id === b.id ? b : x)) : [...saved, b]).map((x) => (self && x.id !== b.id ? { ...x, self: false } : x)).sort((x, y) => +y.self - +x.self)
  editing = b.id
  renderSaved(); renderMonth(); announce()
  trackTarget('complete', 'birthdays')
}
/** Put a saved birthday into the fields above, to see its sky and edit it. */
function loadInto(p: Saved) {
  editing = p.id
  ;($('b-name') as HTMLInputElement).value = p.name; ($('b-date') as HTMLInputElement).value = p.date; ($('b-time') as HTMLInputElement).value = p.time ?? ''
  ;($('b-place') as HTMLInputElement).value = p.place ?? ''; bWhere = p.lat != null && p.lon != null ? { lat: p.lat, lon: p.lon } : null
  ;($('b-gender') as HTMLSelectElement).value = p.gender ?? ''; ($('b-self') as HTMLInputElement).checked = p.self
  renderBirth()
}
/** Offer the star map the saved birthdays, plus the one typed above if it isn't one of them. */
function syncPeople() {
  const typed = { name: ($('b-name') as HTMLInputElement).value.trim(), date: ($('b-date') as HTMLInputElement).value, time: ($('b-time') as HTMLInputElement).value || null, ...where() }
  const list = [...saved, ...(typed.date && !saved.some((p) => p.date === typed.date && p.time === typed.time && p.lat === typed.lat) ? [typed] : [])]
  star.people(list); natal.people(list); tv.people(list); tet.people(saved)
}
function renderSaved() {
  syncPeople()
  const list = $('b-list')
  list.hidden = !me
  list.replaceChildren(...saved.map((p) => {
    const li = document.createElement('li'), pick = document.createElement('button'), del = document.createElement('button')
    li.classList.toggle('on', p.id === editing)
    pick.textContent = `${p.name} · ${p.date.split('-').reverse().join('/')}`
    if (p.self) pick.append(Object.assign(document.createElement('span'), { className: 'me', textContent: L('(you)', '(tôi)') }))
    pick.onclick = () => { loadInto(p); renderSaved() }
    del.className = 'x'; del.textContent = '×'; del.setAttribute('aria-label', L(`Delete ${p.name}`, `Xoá ${p.name}`))
    del.onclick = async () => {
      if (!confirm(L(`Delete ${p.name}’s birthday?`, `Xoá ngày sinh của ${p.name}?`))) return
      if (!(await api(`birthdays/${p.id}`, 'DELETE')).ok) return
      saved = saved.filter((x) => x !== p); if (editing === p.id) editing = null
      renderSaved(); renderMonth()
    }
    li.append(pick, del)
    return li
  }), Object.assign(document.createElement('li'), { className: 'new', innerHTML: `<button>+ ${L('Someone new', 'Người mới')}</button>` }))
  ;(list.lastElementChild!.firstElementChild as HTMLButtonElement).onclick = () => {
    editing = null
    for (const id of ['b-name', 'b-date', 'b-place']) ($(id) as HTMLInputElement).value = ''
    bWhere = null
    ;($('b-time') as HTMLInputElement).value = ''; ($('b-gender') as HTMLSelectElement).value = ''; ($('b-self') as HTMLInputElement).checked = false
    renderSaved(); renderBirth(); ($('b-name') as HTMLInputElement).focus()
  }
  $('b-save').textContent = editing ? L('Update', 'Cập nhật') : L('Save', 'Lưu')
}

// The sky on your birthday: each body's astrological sign beside the constellation it really stood in. No horoscope.
function renderBirth() {
  const dv = ($('b-date') as HTMLInputElement).value, time = ($('b-time') as HTMLInputElement).value, out = $('b-out')
  const when = new Date(`${dv}T${time || '12:00'}`)
  if (!dv || isNaN(+when)) return out.replaceChildren()
  const l = toLunar(when.getDate(), when.getMonth() + 1, when.getFullYear()), [en, vi] = yearAnimal(l.year)
  // no time: the whole day, from 00:00 to 23:59; a body that changed sign or constellation that day shows both
  const sky = birthSky(+when), first = time ? sky : birthSky(+new Date(`${dv}T00:00`)), last = time ? sky : birthSky(+new Date(`${dv}T23:59`))
  const both = (a: [string, string], b: [string, string]) => (a[1] === b[1] ? a[VI ? 1 : 0] : `${a[VI ? 1 : 0]} ${L('or', 'hoặc')} ${b[VI ? 1 : 0]}`)
  const rows = sky.map((b, i) => `<tr><td>${NAMES[b.id][VI ? 1 : 0]}</td><td>${both(first[i].sign, last[i].sign)}</td><td class="${b.sign[1] !== b.constellation[1] ? 'off' : ''}">${both(first[i].constellation, last[i].constellation)}</td></tr>`)
  out.innerHTML = `${time ? '' : `<p class="note">${L('No birth time: this is the whole day. The Moon moves about 13° a day, so it may have changed sign or constellation that day; both are shown. Add the time to be exact.', 'Chưa có giờ sinh nên đây là cả ngày hôm đó. Mặt Trăng đi khoảng 13° mỗi ngày nên có thể đã đổi cung hoặc đổi chòm trong ngày; khi đó hiện cả hai. Nhập giờ sinh để chính xác.')}</p>`}<p class="lunar"></p>
<table><thead><tr><th>${L('Body', 'Thiên thể')}</th><th>${L('Astrological sign', 'Cung chiêm tinh')}</th><th>${L('Actually in', 'Chòm sao thật')}</th></tr></thead><tbody>${rows.join('')}</tbody></table>
<p class="note">${L('The signs cut the ecliptic into twelve equal 30° slices counted from the March equinox, fixed about 2,000 years ago. Earth’s axis wobbles like a top (precession, one turn in 26,000 years), so the equinox has slid almost 30° since: the signs now sit nearly one constellation off the real stars. The constellations aren’t equal either (Virgo spans 44°, Scorpius 7°), and the Sun also crosses a 13th, Ophiuchus, from about 30 Nov to 17 Dec.',
    'Cung chiêm tinh chia hoàng đạo thành 12 phần đều nhau, mỗi phần 30°, tính từ điểm Xuân phân, và được định ra từ khoảng 2.000 năm trước. Trục Trái Đất xoay chậm như con quay (tuế sai, một vòng hết 26.000 năm) nên điểm Xuân phân đã trôi gần 30°: các cung giờ lệch gần trọn một chòm so với sao thật. Các chòm sao cũng không đều nhau (Xử Nữ rộng 44°, Bọ Cạp chỉ 7°), và Mặt Trời còn đi qua chòm thứ 13 là Xà Phu, từ khoảng 30/11 đến 17/12.')}</p>
<p class="note">${L('Astrology has no scientific basis: controlled tests have never found the planets’ places at birth to bear on personality or fate. Constellations for the Moon and planets are approximate (taken along the ecliptic).',
    'Chiêm tinh không có cơ sở khoa học: các thử nghiệm có đối chứng chưa từng thấy vị trí các hành tinh lúc sinh liên quan tới tính cách hay số phận. Chòm sao của Mặt Trăng và hành tinh là gần đúng (theo dải hoàng đạo).')}</p>
<a class="pill go" target="_blank" rel="noopener"></a>`
  const explanation = document.createElement('details'), summary = document.createElement('summary')
  explanation.className = 'reading-details'
  summary.textContent = L('Why signs differ from constellations', 'Vì sao cung chiêm tinh khác chòm sao thật?')
  explanation.append(summary, ...out.querySelectorAll('table ~ p.note'))
  out.querySelector('table')!.after(explanation)
  out.querySelector('.lunar')!.textContent = `${L('Lunar', 'Âm lịch')} ${l.day}/${l.month}${l.leap ? L(' (leap)', ' nhuận') : ''} ${L('year', 'năm')} ${yearName(l.year)} · ${L('born in the year of the', 'tuổi')} ${VI ? vi : en} · ${L('day', 'ngày')} ${dayName(l.jd)}`
  const go = out.querySelector<HTMLAnchorElement>('.go')!
  go.href = `${ATLAS}?t=${encodeURIComponent(when.toISOString())}#sky`
  go.textContent = L('See that sky in 3D on Atlas of Space ↗', 'Xem bầu trời lúc đó trên Atlas of Space ↗')
}

// static text
$('t-brand').textContent = 'Atlas Calendar'
for (const id of ['b-gender', 'pf-gender']) $(id).replaceChildren(...[['', L('Not given', 'Không nêu')], ['male', L('Male', 'Nam')], ['female', L('Female', 'Nữ')]].map(([v, t]) => new Option(t, v)))
$('pf-note').textContent = L('Enter your birth once and every tool starts from it: your birthday sky, birth chart, Tử Vi, BaZi, "Your day" and Couple. You can still look up anyone else, and change or delete this any time in "Birthday sky".',
  'Nhập ngày sinh một lần, mọi công cụ sẽ mặc định dùng nó: bầu trời ngày sinh, lá số chiêm tinh, Tử Vi, Bát tự, "Hôm nay của bạn" và Hợp đôi. Bạn vẫn xem cho người khác được, và sửa hay xoá bất cứ lúc nào ở mục "Bầu trời ngày sinh".')
$('l-pf-ok').textContent = L('Keep my birth date and time in my account to personalise the site (see the privacy page).', 'Tôi đồng ý lưu ngày giờ sinh vào tài khoản để cá nhân hoá trang (xem trang quyền riêng tư).')
document.title = {
  cal: L('Atlas Calendar · Vietnamese lunar calendar, good days and solar terms', 'Atlas Calendar · Lịch âm, ngày tốt xấu và tiết khí'),
  me: L('About you · Tử Vi, BaZi, your year, birth chart and numerology · Atlas Calendar', 'Của tôi · Tử Vi, Bát tự, vận hạn năm, chiêm tinh và thần số học · Atlas Calendar'),
  explore: L('Explore · Tarot, I Ching, couples and star maps · Atlas Calendar', 'Khám phá · Tarot, Kinh Dịch, hợp đôi và bản đồ sao · Atlas Calendar'),
}[AREA]
// what each area shows: the month and the day (/), your day and the birthday sky with your tools (/cua-toi), the rest (/kham-pha)
document.querySelector<HTMLElement>('.cal')!.hidden = AREA !== 'cal'
document.querySelector<HTMLElement>('.birth')!.hidden = AREA !== 'me'
document.querySelector<HTMLElement>('.side')!.hidden = AREA === 'explore'
$('pick-days').hidden = $('tet').hidden = AREA !== 'cal'
$('calendar-machine').hidden = AREA !== 'cal'
$('day').hidden = AREA !== 'cal' // the side card: the chosen day on /, "Your day" on /cua-toi
$('me-today').hidden = AREA !== 'me'
$('tools').hidden = AREA === 'cal'
{ // on the calendar, a way into the Tử Vi chart (it opens there whatever tool was used last)
  const go = $('go-tuvi') as HTMLAnchorElement
  go.hidden = AREA !== 'cal'; go.textContent = L('Set up your Tử Vi chart →', 'Lập lá số Tử Vi →')
  const bazi = $('go-bazi') as HTMLAnchorElement
  bazi.hidden = AREA !== 'cal'; bazi.textContent = L('Explore your BaZi · Four Pillars →', 'Lập lá số Bát tự · Tứ trụ →')
}
$('lang').textContent = VI ? 'English' : 'Tiếng Việt'
$('lang').onclick = () => { try { localStorage.setItem('lang', VI ? 'en' : 'vi') } catch {} location.reload() }
const atlas = $('atlas') as HTMLAnchorElement
atlas.href = ATLAS
atlas.textContent = 'Atlas of Space ↗'
$('today').textContent = L('Today', 'Hôm nay')
$('wd').innerHTML = WD.map((w) => `<span>${w}</span>`).join('')
for (const [id, en, vi] of [['l-b-name', 'Name', 'Tên'], ['l-b-date', 'Date of birth', 'Ngày sinh'], ['l-b-time', 'Time (if known)', 'Giờ sinh (nếu biết)'], ['l-b-place', 'Birthplace', 'Nơi sinh'], ['l-b-gender', 'Gender', 'Giới tính'], ['l-b-self', 'This is me', 'Đây là tôi'],
  ['pf-title', 'About you', 'Hồ sơ của bạn'], ['l-pf-name', 'Name', 'Tên'], ['l-pf-date', 'Date of birth', 'Ngày sinh'], ['l-pf-time', 'Time (if known)', 'Giờ sinh (nếu biết)'], ['l-pf-gender', 'Gender (optional)', 'Giới tính (không bắt buộc)'],
  ['pf-skip', 'Later', 'Để sau'], ['pf-save', 'Save', 'Lưu'],
  ['l-sm-title', 'Title', 'Tiêu đề'], ['l-sm-date', 'Date', 'Ngày'], ['l-sm-time', 'Time', 'Giờ'], ['l-sm-place', 'Place', 'Nơi chốn'], ['l-sm-theme', 'Style', 'Kiểu']]) $(id).textContent = L(en, vi)
$('t-birth').textContent = L('The sky on your birthday', 'Bầu trời ngày sinh')
$('t-birth-note').textContent = L('Where the Sun, Moon and planets really were, next to the astrological signs. Worked out in your browser; a date is only kept if you sign in and save it, and saved birthdays show up in the calendar.', 'Mặt Trời, Mặt Trăng và các hành tinh thật sự ở đâu, đặt cạnh cung chiêm tinh. Mọi thứ được tính ngay trong trình duyệt; ngày sinh chỉ được lưu khi bạn đăng nhập và bấm Lưu, và sinh nhật đã lưu sẽ hiện trên lịch.')
$('foot').textContent = L('Computed in your browser from the Moon’s and Sun’s motion (Vietnam time, UTC+7; lunar algorithm by Hồ Ngọc Đức). Part of Atlas of Space.',
  'Tính ngay trong trình duyệt từ chuyển động của Mặt Trăng và Mặt Trời (giờ Việt Nam, UTC+7; thuật toán âm lịch của Hồ Ngọc Đức). Một phần của Atlas of Space.')
$('prev').onclick = () => { view = view.m === 1 ? { y: view.y - 1, m: 12 } : { y: view.y, m: view.m - 1 }; renderMonth() }
$('next').onclick = () => { view = view.m === 12 ? { y: view.y + 1, m: 1 } : { y: view.y, m: view.m + 1 }; renderMonth() }
$('today').onclick = () => { sel = vnNow(); view = { y: sel.y, m: sel.m }; renderMonth(); renderDay() }
$('grid').setAttribute('aria-label', L('Calendar days; arrow keys move by day or week', 'Các ngày trên lịch; phím mũi tên đổi ngày hoặc tuần'))
$('grid').addEventListener('keydown', (e) => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button.cell')
  const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }, delta: number | undefined = offsets[e.key]
  if (!button || delta === undefined) return
  e.preventDefault()
  const [y, m, d] = button.dataset.date!.split('-').map(Number), next = addDays({ y, m, d }, delta)
  if (next.y < 1800 || next.y > 2199) return
  sel = next; view = { y: next.y, m: next.m }; renderMonth(); renderDay()
  $(`cal-day-${key(next)}`).focus({ preventScroll: true })
})
document.querySelector<HTMLElement>('.cal-hd')!.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  e.preventDefault(); $(e.key === 'ArrowLeft' ? 'prev' : 'next').click()
})
for (const id of ['b-date', 'b-time']) $(id).addEventListener('input', renderBirth)
for (const id of ['b-name', 'b-date', 'b-time']) $(id).addEventListener('input', syncPeople)
;($('b-place') as HTMLInputElement).placeholder = L('City', 'Thành phố')
cityField($('b-place') as HTMLInputElement, $('b-cities') as HTMLDataListElement, (c) => { bWhere = c && { lat: c[1], lon: c[2] }; syncPeople() })
const journal = initJournal({ VI, L, api, login }, () => renderMonth()), dayJournal = journal.box(false)
const machine = AREA === 'cal' ? initCalendarMachine({ VI, L, LOCALE }, day => { sel = day; view = { y: day.y, m: day.m }; renderMonth(); renderDay() }) : null
renderMonth(); renderDay()
const star = initStarMap({ VI, L, LOCALE, api, login }), natal = initNatal({ VI, L, LOCALE }), tv = initTuVi({ VI, L, LOCALE, login })
initTarot({ VI, L, LOCALE })
initIChing({ VI, L, LOCALE })
initCouple({ VI, L, LOCALE })
initNumerology({ VI, L, LOCALE })
initYear({ VI, L, LOCALE, atlas: ATLAS })
initChartView({ L })
initToday({ VI, L, journal })
const tet = initTet({ VI, L, atlas: ATLAS })
addEventListener('me-birth', renderDay); addEventListener('account', renderDay) // the card of the day follows the birth date
initPickDays({ VI, L, LOCALE, show: (y, m, d) => { sel = { y, m, d }; view = { y, m }; renderMonth(); renderDay(); document.querySelector('.side')!.scrollIntoView({ behavior: 'smooth', block: 'start' }) } })

// The three areas: links in the header, and the bar at the bottom on phones
{
  const names: Record<Area, [string, string]> = { cal: ['Calendar', 'Lịch'], me: ['About you', 'Của tôi'], explore: ['Explore', 'Khám phá'] }
  $('dock').setAttribute('aria-label', L('Sections', 'Các mục')); $('areas').setAttribute('aria-label', L('Sections', 'Các mục'))
  for (const a of document.querySelectorAll<HTMLAnchorElement>('#dock a, #areas a')) {
    const on = a.dataset.area === AREA, name = L(...names[a.dataset.area as Area])
    if (a.querySelector('span')) a.querySelector('span')!.textContent = name; else a.textContent = name
    a.classList.toggle('on', on)
    if (on) a.setAttribute('aria-current', 'page')
  }
}

// Chart tools as tabs, one shown at a time: the address selects one, otherwise the last tool used.
{
  let baziLoad: Promise<void> | null = null
  const loadBazi = () => {
    baziLoad ??= import('./bazi.ts').then(({ initBazi }) => {
      initBazi({ VI, L, LOCALE }); announce()
      const form = $('bz-form') as HTMLFormElement
      form.inert = false
      $('bazi').removeAttribute('aria-busy')
    }).catch(error => {
      console.error('BaZi initialization failed', error)
      baziLoad = null
      $('bz-error').textContent = L('Could not load BaZi. Select the BaZi tab again to retry.', 'Chưa tải được Bát tự. Chọn lại tab Bát tự để thử lại.')
      $('bz-error').hidden = false
    })
  }
  const all = [...document.querySelectorAll<HTMLButtonElement>('#tools [role=tab]')]
  for (const t of all) t.hidden = TOOLS[t.getAttribute('aria-controls')!] !== AREA
  const tabs = all.filter((t) => !t.hidden)
  const names: Record<string, [string, string]> = { 'tt-map': ['Star map', 'Bản đồ sao'], 'tt-natal': ['Birth chart', 'Chiêm tinh'], 'tt-tuvi': ['Tử Vi chart', 'Tử Vi'], 'tt-bazi': ['BaZi', 'Bát tự'], 'tt-tarot': ['Tarot', 'Tarot'], 'tt-iching': ['I Ching', 'Kinh Dịch'], 'tt-couple': ['Couple', 'Hợp đôi'], 'tt-num': ['Numerology', 'Thần số học'], 'tt-year': ['Your year', 'Vận hạn năm'] }
  $('tools').setAttribute('aria-label', AREA === 'me' ? L('For you', 'Dành cho bạn') : L('Explore', 'Khám phá'))
  for (const t of all) t.querySelector('span')!.textContent = L(...names[t.id])
  const pick = (id: string, keep = true) => {
    for (const t of tabs) { const on = t.id === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $(t.getAttribute('aria-controls')!).hidden = !on }
    const panel = $(id).getAttribute('aria-controls')!
    if (panel === 'bazi') loadBazi()
    if (!keep) return
    history.replaceState(null, '', `#${panel}`)
    try { localStorage.setItem('tool', panel) } catch { /* not kept */ }
  }
  tabs.forEach((t) => {
    t.onclick = () => pick(t.id)
    t.onkeydown = (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (d) { e.preventDefault(); const n = tabs[(tabs.indexOf(t) + d + tabs.length) % tabs.length]; pick(n.id); n.focus() }
    }
  })
  let last = ''
  try { last = localStorage.getItem('tool') ?? '' } catch { /* private window */ }
  const asked = tabs.find((t) => `#${t.getAttribute('aria-controls')}` === location.hash)
  const start = asked ?? tabs.find((t) => t.getAttribute('aria-controls') === last) ?? tabs[0] // the first tool is Tử Vi (/cua-toi), for someone who hasn't used any
  if (start) pick(start.id, false)
  if (asked) requestAnimationFrame(() => $('tools').scrollIntoView({ block: 'start' })) // shown only now, after the browser looked for it
  addEventListener('hashchange', () => { const t = tabs.find((x) => `#${x.getAttribute('aria-controls')}` === location.hash); if (t) pick(t.id, false) })
}
syncPeople()
initWelcome({ VI, L, LOCALE, atlas: ATLAS, visit }, initAccount)
initTuck(L)
/** Something entered shows it was taken: a field filled in keeps a lit edge, and a field changed or a button pressed gives
 *  a short glow (style.css: .filled, .pop). */
const pop = (el: Element) => { el.classList.remove('pop'); void (el as HTMLElement).offsetWidth; el.classList.add('pop') }
document.addEventListener('change', (e) => {
  const t = e.target
  if (!(t instanceof HTMLInputElement || t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement) || t.type === 'checkbox' || t.type === 'radio') return
  t.classList.toggle('filled', !!t.value); pop(t)
})
document.addEventListener('click', (e) => { const b = (e.target as Element).closest?.('.pill, .chip'); if (b) pop(b) })
