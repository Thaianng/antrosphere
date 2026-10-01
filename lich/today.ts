// The almanac of a day (for the day panel), and "Your day": today's almanac against your year of birth, the good hours
// still ahead, and a card of the day (the same all day for you, a different one tomorrow) with a way on to a full spread.
import { mansion } from '../src/almanac.ts'
import { longitude } from '../src/natal.ts'
import { constellationAt } from '../src/birth.ts'
import { almanac, SPIRITS, TRUC, hourSpan, hourBranchNow, birthBranch, meet, branchName } from '../src/almanac.ts'
import { DECK, drawnName, cardOfDay } from '../src/tarot.ts'
import { yearName, toLunar } from '../src/lunar.ts'
import { face, BACK } from './tarot-art.ts'
import { pushToggle } from './push.ts'
import { dailyAi } from './daily.ts'
import type { initJournal } from './journal.ts'
import { shareButton } from './share.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string }
const K = 'me-birth'
/** Signed in? The card of the day is face down until then (and while we don't know yet). main.ts says, once it knows. */
let signedIn = false
export function account(on: boolean, login: () => void) { signedIn = on; signIn = login; dispatchEvent(new Event('account')) }
let signIn = () => {}
/** A card face down, in place of today's: turning it over means signing in. */
function facedown(card: HTMLElement, pic: HTMLElement, txt: HTMLElement, L: Ctx['L'], kicker: string) {
  pic.className = 'td-face down'; pic.innerHTML = BACK
  txt.innerHTML = '<small></small><b></b><p></p>'
  txt.querySelector('small')!.textContent = kicker
  const b = document.createElement('button')
  b.type = 'button'; b.className = 'pill alt td-flip'; b.textContent = L('Sign in to turn it over', 'Đăng nhập để lật bài'); b.onclick = () => signIn()
  txt.querySelector('b')!.replaceWith(b)
  txt.querySelector('p')!.remove()
  card.append(pic, txt)
}

/** The almanac of a day as a block for the day panel: hoàng đạo or hắc đạo and its spirit, the Trực and what it suits,
 *  the age that clashes, Tam Nương / Nguyệt Kỵ, and the six good hours (the one now marked, on today). */
export function almanacBlock({ VI, L }: Ctx, y: number, m: number, d: number, today: boolean, atlas = '') {
  const a = almanac(y, m, d), k = VI ? 0 : 1, t = TRUC[a.truc], now = today ? hourBranchNow() : -1
  const box = document.createElement('div'), head = document.createElement('p'), dl = document.createElement('dl'), hours = document.createElement('ul')
  box.className = 'alm'
  head.className = `alm-day ${a.good ? 'good' : 'bad'}`
  head.innerHTML = '<b></b><span></span>'
  head.querySelector('b')!.textContent = a.good ? L('Auspicious day (hoàng đạo)', 'Ngày Hoàng đạo') : L('Inauspicious day (hắc đạo)', 'Ngày Hắc đạo')
  head.querySelector('span')!.textContent = SPIRITS[a.spirit].name[k]
  const rows: [string, string][] = [
    [L('Officer (Trực)', 'Trực'), `${t.name[0]}${VI ? '' : ` (${t.name[1]})`}: ${t.note[k]}`],
    [L('Clashes with', 'Tuổi xung'), L(`those born in a year of ${branchName(a.clash)}`, `tuổi ${branchName(a.clash)}`)],
    [L('In harmony with', 'Tuổi hợp'), [(a.dayBranch + 4) % 12, (a.dayBranch + 8) % 12, (13 - a.dayBranch) % 12].sort((x, y) => x - y).map(branchName).join(', ')],
  ]
  if (a.tamNuong) rows.push([L('Note', 'Lưu ý'), L('a Tam Nương day, traditionally avoided for weddings and new ventures', 'ngày Tam Nương, dân gian kiêng cưới hỏi, khởi sự')])
  if (a.nguyetKy) rows.push([L('Note', 'Lưu ý'), L('a Nguyệt Kỵ day (5th, 14th, 23rd), traditionally avoided for travel', 'ngày Nguyệt Kỵ (mùng 5, 14, 23), dân gian kiêng đi xa')])
  for (const [dt, dd] of rows) { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = dt; b.textContent = dd; dl.append(a, b) }
  hours.className = 'hours'
  hours.setAttribute('aria-label', L('Good hours', 'Giờ hoàng đạo'))
  for (const h of a.goodHours) {
    const li = document.createElement('li')
    li.innerHTML = '<b></b><small></small>'
    li.querySelector('b')!.textContent = branchName(h); li.querySelector('small')!.textContent = hourSpan(h)
    if (h === now) { li.className = 'now'; li.title = L('now', 'đang là giờ này') }
    hours.append(li)
  }
  const hh = document.createElement('p')
  hh.className = 'alm-h'; hh.textContent = L('Good hours', 'Giờ hoàng đạo')
  // the day's mansion, and the real stars it names (the day's is a counted cycle, so the Moon is usually elsewhere)
  const mn = mansion(y, m, d), at = new Date(Date.UTC(y, m - 1, d, 14)), moon = constellationAt(longitude('moon', +at / 864e5 + 2440587.5)) // 21:00 in Vietnam
  const mb = document.createElement('div'), mh = document.createElement('p'), mp = document.createElement('p'), go = document.createElement('a')
  mb.className = 'alm-mn'; mh.className = 'alm-mn-h'
  mh.append(L('Lunar mansion (Nhị thập bát tú): ', 'Nhị thập bát tú: '), Object.assign(document.createElement('b'), { textContent: `${L('', 'sao ')}${mn.name}` }), ` · ${mn.full}`)
  mp.textContent = L(`A real group of stars, in ${mn.where[0]}. The almanac counts the mansions one a day, so the Moon is usually elsewhere: ${today ? 'tonight' : 'that evening'} it is in ${moon[0]}.`,
    `Đây là một nhóm sao có thật, nằm trong chòm ${mn.where[1]}. Lịch đếm mỗi ngày một sao theo vòng 28 ngày, nên Mặt Trăng thật thường ở chỗ khác: ${today ? 'tối nay' : 'tối hôm đó'} nó ở chòm ${moon[1]}.`)
  mb.append(mh, mp)
  if (atlas) { go.href = `${atlas}?t=${encodeURIComponent(at.toISOString())}#sky`; go.target = '_blank'; go.rel = 'noopener'; go.className = 'td-go'; go.textContent = L('See the sky that evening ↗', 'Xem bầu trời tối hôm đó ↗'); mb.append(go) }
  box.append(head, dl, hh, hours, mb)
  return box
}

/** The card of a day for the Day tab: the same card "Your day" showed on it (it follows the day and your birth date). */
export function dayCard({ VI, L }: Ctx, y: number, m: number, d: number) {
  let birth = ''
  try { birth = localStorage.getItem(K) ?? '' } catch { /* none */ }
  const [id, rev] = cardOfDay(`${y}-${m}-${d}`, birth), card = document.createElement('div'), pic = document.createElement('span'), txt = document.createElement('div')
  card.className = 'td-card day-card'
  if (!signedIn) { facedown(card, pic, txt, L, L('Card of the day', 'Lá bài của ngày')); return card }
  pic.className = `td-face${rev ? ' rev' : ''}`; pic.innerHTML = face(id, VI)
  txt.innerHTML = '<small></small><b></b><p></p>'
  txt.querySelector('small')!.textContent = L('Card of the day', 'Lá bài của ngày')
  txt.querySelector('b')!.textContent = drawnName([id, rev], VI ? 'vi' : 'en')
  txt.querySelector('p')!.textContent = (rev ? DECK[id].rev : DECK[id].up)[VI ? 1 : 0]
  card.append(pic, txt)
  return card
}

export function initToday(ctx: Ctx & { journal: ReturnType<typeof initJournal> }) {
  const { VI, L } = ctx, k = VI ? 1 : 0
  const el = document.getElementById('me-today')!
  const get = () => { try { return localStorage.getItem(K) ?? '' } catch { return '' } }
  const push = pushToggle({ VI, L }), ai = dailyAi({ VI, L }), jr = ctx.journal.box(true), back = ctx.journal.lookBack(), test = ctx.journal.selfTest()
  back.load()
  // the look back and the self-test share one place under the journal, a tab each (both need an account)
  const more = document.createElement('div'), tabs = document.createElement('div')
  more.className = 'jr-more'; tabs.className = 'jr-tabs'; tabs.setAttribute('role', 'tablist')
  const tab = (key: string, text: string) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = text
    b.onclick = () => { more.dataset.tab = key; for (const x of tabs.children) x.setAttribute('aria-selected', String(x === b)); if (key === 'test') test.root.open = true }
    return b
  }
  tabs.append(tab('back', L('Month look-back', 'Nhìn lại tháng')), tab('test', L('Test it yourself', 'Tự kiểm chứng')))
  ;(tabs.firstChild as HTMLButtonElement).click()
  more.append(tabs, back.root, test.root)
  new MutationObserver(() => { more.hidden = back.root.hidden }).observe(back.root, { attributes: true, attributeFilter: ['hidden'] })
  more.hidden = true
  const render = () => {
    const v = new Date(Date.now() + 7 * 3600e3), y = v.getUTCFullYear(), m = v.getUTCMonth() + 1, d = v.getUTCDate(), ymd = `${y}-${m}-${d}`
    const a = almanac(y, m, d), birth = get(), now = hourBranchNow()
    el.innerHTML = `<h2><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg><span></span></h2><div class="td-body"></div>`
    el.querySelector('h2 span')!.textContent = L('Your day', 'Hôm nay của bạn')
    const body = el.querySelector('.td-body')!
    // one line each; the whole sentence under it when opened
    const row = (cls: string, short: string, ...more: (string | Node)[]) => {
      const d = document.createElement('details'), s = document.createElement('summary'), t = document.createElement('p')
      d.className = `td-row ${cls}`; s.textContent = short; t.append(...more); d.append(s, t); return d
    }

    // the day against your year
    if (birth) {
      const b = birthBranch(birth), lb = toLunar(+birth.slice(8, 10), +birth.slice(5, 7), +birth.slice(0, 4)).year, rel = meet(b, a.dayBranch)
      const say = {
        clash: [L('clashes with your year: go gently, avoid big decisions and arguments today.', 'xung với tuổi bạn: nên nhẹ nhàng, tránh quyết định lớn và tranh cãi hôm nay.'), 'bad'],
        trine: [L('is in harmony with your year (tam hợp): a good day to get things moving.', 'tam hợp với tuổi bạn: thuận để khởi động việc.'), 'good'],
        pair: [L('pairs with your year (lục hợp): good for meeting people and agreements.', 'lục hợp với tuổi bạn: tốt cho gặp gỡ, thỏa thuận.'), 'good'],
        same: [L('shares your year’s branch: a steady day, keep to your own pace.', 'cùng chi với tuổi bạn: ngày bình ổn, cứ giữ nhịp của mình.'), ''],
        none: [L('neither clashes nor harmonises with your year: an ordinary day.', 'không xung không hợp với tuổi bạn: ngày bình thường.'), ''],
      }[rel]
      const short = { clash: L('clashes with your year', 'xung tuổi'), trine: L('in harmony (tam hợp)', 'tam hợp'), pair: L('pairs with your year (lục hợp)', 'lục hợp'), same: L('same branch as your year', 'cùng chi'), none: L('an ordinary day for you', 'bình thường') }[rel]
      const edit = document.createElement('button')
      edit.type = 'button'; edit.className = 'td-edit'; edit.textContent = L('change birth date', 'đổi ngày sinh')
      edit.onclick = () => { try { localStorage.removeItem(K) } catch { /* nothing kept */ } render(); dispatchEvent(new Event('me-birth')); (el.querySelector('#td-date') as HTMLInputElement)?.focus() }
      body.append(row(`td-age ${say[1]}`, `${L(`Born in ${yearName(lb)}`, `Tuổi ${yearName(lb)}`)} · ${L('day of', 'ngày')} ${branchName(a.dayBranch)}: ${short}`,
        `${L('Today', 'Hôm nay')} (${L('day of', 'ngày')} ${branchName(a.dayBranch)}) ${say[0]} `, edit))
    } else {
      const f = document.createElement('label'), s = document.createElement('span'), inp = document.createElement('input')
      f.className = 'field td-ask'; s.textContent = L('Your date of birth, to read today for your age (kept on this device only)', 'Ngày sinh của bạn, để xem hôm nay theo tuổi (chỉ lưu trên máy này)')
      inp.type = 'date'; inp.id = 'td-date'; inp.min = '1900-01-01'; inp.max = new Date().toISOString().slice(0, 10)
      inp.onchange = () => { if (!inp.value) return; try { localStorage.setItem(K, inp.value) } catch { /* not kept */ } render(); dispatchEvent(new Event('me-birth')) }
      f.append(s, inp); body.append(f)
    }
    body.append(row(`td-kind ${a.good ? 'good' : 'bad'}`, `${a.good ? L('Auspicious day', 'Ngày Hoàng đạo') : L('Inauspicious day', 'Ngày Hắc đạo')} · ${L('Trực', 'Trực')} ${TRUC[a.truc].name[0]}`, `${TRUC[a.truc].note[VI ? 0 : 1]}.`))

    // good hours still ahead today (from 23:00 the hour of Tý is already tomorrow's)
    const late = v.getUTCHours() >= 23, t = new Date(Date.UTC(y, m - 1, d + 1))
    const nowGood = (late ? almanac(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()) : a).goodHours.includes(now)
    const ahead = late ? [] : a.goodHours.filter((h) => h > now)
    body.append(row('td-hours', `${nowGood ? L(`Good hour now (${branchName(now)})`, `Đang giờ tốt (${branchName(now)})`) : L('Not a good hour now', 'Giờ này không phải giờ tốt')}${ahead.length ? ` · ${L('still ahead', 'còn')} ${ahead.map((h) => branchName(h)).join(', ')}` : ''}`, `${nowGood ? L(`Now is a good hour (${branchName(now)}, ${hourSpan(now)}).`, `Đang là giờ hoàng đạo (${branchName(now)}, ${hourSpan(now)}).`) : L(`Now (${branchName(now)}) is not a good hour.`, `Giờ ${branchName(now)} hiện tại không phải giờ hoàng đạo.`)} ${ahead.length ? L('Still ahead: ', 'Còn lại: ') + ahead.map((h) => `${branchName(h)} ${hourSpan(h)}`).join(', ') + '.' : L('No more good hours today.', 'Hôm nay không còn giờ hoàng đạo nào.')}`))

    // the card of the day
    const [id, rev] = cardOfDay(ymd, birth)
    const card = document.createElement('div'), pic = document.createElement('span'), txt = document.createElement('div'), go = document.createElement('a')
    card.className = 'td-card'
    go.href = '/kham-pha#tarot'; go.className = 'td-go'; go.textContent = L('Draw a full spread →', 'Rút trải bài đầy đủ →')
    const sh = shareButton(L, () => ({
      kicker: `${L('Card of the day', 'Lá bài hôm nay')} · ${d}/${m}/${y}`, title: drawnName([id, rev], VI ? 'vi' : 'en'), sub: birth ? `${L('For', 'Cho tuổi')} ${yearName(toLunar(+birth.slice(8, 10), +birth.slice(5, 7), +birth.slice(0, 4)).year)}` : undefined,
      art: [{ svg: face(id, VI), ratio: 0.6, turn: rev }],
      lines: [{ text: (rev ? DECK[id].rev : DECK[id].up)[k] }, { head: `${a.good ? L('Auspicious day', 'Ngày Hoàng đạo') : L('Inauspicious day', 'Ngày Hắc đạo')} · ${L('Trực', 'Trực')} ${TRUC[a.truc].name[0]}`, tone: a.good ? 'good' : 'hard', text: `${L('Good hours', 'Giờ tốt')}: ${a.goodHours.map((h) => `${branchName(h)} ${hourSpan(h)}`).join(', ')}` }],
    }), () => `la-bai-${ymd}`)
    sh.classList.add('td-share')
    if (signedIn) {
      pic.className = `td-face${rev ? ' rev' : ''}`; pic.innerHTML = face(id, VI)
      txt.innerHTML = '<small></small><b></b><p></p>'
      txt.querySelector('small')!.textContent = L('Card of the day', 'Lá bài hôm nay')
      txt.querySelector('b')!.textContent = drawnName([id, rev], VI ? 'vi' : 'en')
      txt.querySelector('p')!.textContent = (rev ? DECK[id].rev : DECK[id].up)[k]
      txt.append(go, sh); card.append(pic, txt)
    } else { facedown(card, pic, txt, L, L('Card of the day', 'Lá bài hôm nay')); txt.append(go) }
    body.append(card)
    el.append(ai.box, jr.root, more, push)
    ai.sync(ymd, birth)
    jr.show(v.toISOString().slice(0, 10), false, signedIn ? L(`The card of the day is ${drawnName([id, rev], 'en')}: what in your day does it bring to mind?`, `Lá bài hôm nay là ${drawnName([id, rev], 'vi')}: nó gợi cho bạn điều gì trong ngày hôm nay?`) : undefined)
  }
  render()
  addEventListener('account', render)
  // signed in with a profile: that birth date is "you"
  addEventListener('profile', (e) => {
    const date = (e as CustomEvent<{ date: string }>).detail.date
    if (date === get()) return
    try { localStorage.setItem(K, date) } catch { /* not kept */ }
    render(); dispatchEvent(new Event('me-birth'))
  })
  // a new day, a new card: look again when the page comes back into view and every few minutes (the hours change too)
  let shown = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 13)
  const again = () => { const key = `${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 13)}`; if (key !== shown) { shown = key; render() } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) again() })
  setInterval(again, 5 * 60e3)
}

/** What a day is chosen for: the Trực that suit it (best first), those to avoid, and whether Tam Nương, Nguyệt Kỵ and the
 *  seventh lunar month (tháng cô hồn) rule a day out, as Vietnamese almanacs have it. */
const PURPOSES: { id: string; name: [string, string]; truc: number[]; avoid: number[]; strict: boolean; ghost: boolean }[] = [
  { id: 'wedding', name: ['Wedding, engagement', 'Cưới hỏi, ăn hỏi'], truc: [8, 4, 10, 2], avoid: [6, 7, 11, 1], strict: true, ghost: true },
  { id: 'open', name: ['Opening a shop or business', 'Khai trương, mở hàng'], truc: [8, 10, 2, 3], avoid: [6, 7, 11, 9], strict: true, ghost: true },
  { id: 'move', name: ['Moving house', 'Nhập trạch, chuyển nhà'], truc: [8, 10, 4, 2], avoid: [6, 7, 11, 5], strict: true, ghost: true },
  { id: 'build', name: ['Breaking ground, building', 'Động thổ, xây sửa nhà'], truc: [5, 8, 4, 3], avoid: [6, 7, 11, 0, 10], strict: true, ghost: true },
  { id: 'sign', name: ['Signing, agreements', 'Ký kết, giao dịch'], truc: [4, 8, 3, 2], avoid: [6, 7, 11], strict: false, ghost: false },
  { id: 'travel', name: ['Setting out on a journey', 'Xuất hành, đi xa'], truc: [0, 10, 8, 3], avoid: [6, 7, 11, 1, 4, 9], strict: true, ghost: false },
  { id: 'study', name: ['Starting school, a course', 'Nhập học, khai bút'], truc: [10, 8, 4, 3], avoid: [6, 7, 11], strict: false, ghost: false },
]

/** "Pick a good day": the days ahead that suit a purpose (hoàng đạo, a fitting Trực, none of the days the almanac rules out,
 *  not clashing with your year), best first; choosing one shows it in the calendar. */
export function initPickDays(ctx: Ctx & { LOCALE: string; show(y: number, m: number, d: number): void }) {
  const { VI, L, LOCALE } = ctx, k = VI ? 0 : 1
  const el = document.getElementById('pick-days')!
  el.innerHTML = `<h2><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/></svg><span></span></h2>
    <p class="note"></p><div class="pd-form"><label class="field"><span></span><select id="pd-for"></select></label><label class="field"><span></span><select id="pd-span"></select></label></div><p class="pd-who note"></p><ol class="pd-list" id="pd-list"></ol>`
  const [h, note] = [el.querySelector('h2 span')!, el.querySelector('p.note')!], labels = el.querySelectorAll('.pd-form .field > span')
  h.textContent = L('Pick a good day', 'Chọn ngày tốt')
  note.textContent = L('From the folk almanac: hoàng đạo days whose Trực suits what you plan, leaving out Tam Nương, Nguyệt Kỵ and days that clash with your year. A tradition, not science; weigh it with your own plans.',
    'Theo lịch vạn niên dân gian: ngày hoàng đạo có Trực hợp việc bạn định làm, bỏ ngày Tam Nương, Nguyệt Kỵ và ngày xung tuổi. Đây là phong tục, không phải khoa học; hãy cân nhắc cùng kế hoạch thực tế.')
  labels[0].textContent = L('For', 'Việc'); labels[1].textContent = L('Within', 'Trong vòng')
  const sel = el.querySelector<HTMLSelectElement>('#pd-for')!, span = el.querySelector<HTMLSelectElement>('#pd-span')!, list = el.querySelector('#pd-list')!, who = el.querySelector('.pd-who')!
  for (const p of PURPOSES) sel.add(new Option(p.name[VI ? 1 : 0], p.id))
  for (const n of [30, 60, 90, 180]) span.add(new Option(L(`the next ${n} days`, `${n} ngày tới`), String(n)))
  span.value = '60'
  try { sel.value = localStorage.getItem('pd-for') ?? 'wedding'; span.value = localStorage.getItem('pd-span') ?? '60' } catch { /* defaults */ }

  const run = () => {
    try { localStorage.setItem('pd-for', sel.value); localStorage.setItem('pd-span', span.value) } catch { /* not kept */ }
    const p = PURPOSES.find((x) => x.id === sel.value)!, n = +span.value
    let birth = ''
    try { birth = localStorage.getItem(K) ?? '' } catch { /* none */ }
    const b = birth ? birthBranch(birth) : -1
    who.textContent = birth ? L(`For someone born in a year of ${yearName(toLunar(+birth.slice(8, 10), +birth.slice(5, 7), +birth.slice(0, 4)).year)} (from "Your day").`, `Theo tuổi ${yearName(toLunar(+birth.slice(8, 10), +birth.slice(5, 7), +birth.slice(0, 4)).year)} (lấy từ "Hôm nay của bạn").`)
      : L('Enter your date of birth in "Your day" to leave out days that clash with your year.', 'Nhập ngày sinh ở "Hôm nay của bạn" để bỏ những ngày xung tuổi.')
    const v = new Date(Date.now() + 7 * 3600e3), days: { t: Date; a: ReturnType<typeof almanac>; l: ReturnType<typeof toLunar>; score: number; why: string[] }[] = []
    for (let i = 1; i <= n; i++) {
      const t = new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate() + i)), y = t.getUTCFullYear(), m = t.getUTCMonth() + 1, d = t.getUTCDate()
      const a = almanac(y, m, d), l = toLunar(d, m, y)
      if (!a.good || p.avoid.includes(a.truc) || !p.truc.includes(a.truc)) continue
      if (p.strict && (a.tamNuong || a.nguyetKy)) continue
      if (p.ghost && l.month === 7 && !l.leap) continue
      const rel = b >= 0 ? meet(b, a.dayBranch) : 'none'
      if (rel === 'clash') continue
      const why = [SPIRITS[a.spirit].name[k], `${L('Trực', 'Trực')} ${TRUC[a.truc].name[0]}`]
      if (rel === 'trine') why.push(L('tam hợp with your year', 'tam hợp với tuổi'))
      if (rel === 'pair') why.push(L('lục hợp with your year', 'lục hợp với tuổi'))
      // the better the Trực for this purpose and the kinder to your year, the higher; Thanh Long and Kim Quỹ a little more
      days.push({ t, a, l, why, score: 4 - p.truc.indexOf(a.truc) + (rel === 'trine' || rel === 'pair' ? 2 : 0) + ([0, 4].includes(a.spirit) ? 1 : 0) })
    }
    days.sort((x, y) => y.score - x.score || +x.t - +y.t)
    const top = days.slice(0, 8).sort((x, y) => +x.t - +y.t)
    if (!top.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = L('No day in this span fits; try a longer one.', 'Không có ngày phù hợp trong khoảng này; thử khoảng dài hơn.'); list.replaceChildren(li); return }
    list.replaceChildren(...top.map(({ t, l, why, score }) => {
      const li = document.createElement('li'), btn = document.createElement('button'), when = document.createElement('b'), lun = document.createElement('small'), w = document.createElement('span')
      btn.type = 'button'
      when.textContent = t.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
      lun.textContent = `${L('lunar', 'âm')} ${l.day}/${l.month}${l.leap ? L(' leap', ' nhuận') : ''}`
      w.textContent = why.join(' · ')
      if (score >= 6) li.className = 'best'
      btn.append(when, lun, w)
      btn.onclick = () => ctx.show(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())
      li.append(btn)
      return li
    }))
  }
  sel.onchange = run; span.onchange = run
  addEventListener('me-birth', run)
  run()
  return { run }
}
