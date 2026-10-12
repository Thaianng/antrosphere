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
import { PURPOSES, scanDays, type DayAssessment, type DayGate } from '../src/pick-days.ts'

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
    const accountNote = document.createElement('p')
    accountNote.id = 'td-account-note'; accountNote.className = 'note keep'; accountNote.hidden = signedIn
    accountNote.textContent = L('Sign in to use AI readings and save your journal. The birth date above is kept only on this device.', 'Đăng nhập để dùng luận giải AI và lưu nhật ký. Ngày sinh ở trên chỉ lưu trên thiết bị này.')
    el.append(accountNote, ai.box, jr.root, more, push)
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

/** "Pick a good day": the days ahead that suit a purpose (hoàng đạo, a fitting Trực, none of the days the almanac rules out,
 *  not clashing with your year), best first; choosing one shows it in the calendar. */
export function initPickDays(ctx: Ctx & { LOCALE: string; show(y: number, m: number, d: number): void }) {
  const { VI, L, LOCALE } = ctx, k = VI ? 0 : 1
  const el = document.getElementById('pick-days')!
  el.innerHTML = `<summary id="pd-toggle">${L('Pick a good day', 'Chọn ngày tốt')}</summary><div class="calendar-extra-content" id="pd-content">
    <p class="note"></p><div class="pd-form"><label class="field"><span></span><select id="pd-for"></select></label><label class="field"><span></span><select id="pd-span"></select></label></div><p class="pd-who note"></p><p id="pd-count" class="note keep" role="status"></p><ol class="pd-list" id="pd-list"></ol><details id="pd-explanation" class="reading-details"><summary>${L('Why a date fits or is excluded', 'Vì sao một ngày phù hợp hoặc bị loại?')}</summary><label class="field pd-inspect"><span>${L('Inspect any date in this span', 'Kiểm tra một ngày trong khoảng này')}</span><select id="pd-inspect"></select></label><p id="pd-inspect-status" class="note keep" role="status"></p><ol id="pd-checks" class="pd-checks"></ol><button id="pd-view" type="button" class="pill alt">${L('View this date on the calendar', 'Xem ngày này trên lịch')}</button></details></div>`
  const note = el.querySelector('p.note')!, labels = el.querySelectorAll('.pd-form .field > span')
  note.textContent = L('From the folk almanac: hoàng đạo days whose Trực suits what you plan, leaving out Tam Nương, Nguyệt Kỵ and days that clash with your year. A tradition, not science; weigh it with your own plans.',
    'Theo lịch vạn niên dân gian: ngày hoàng đạo có Trực hợp việc bạn định làm, bỏ ngày Tam Nương, Nguyệt Kỵ và ngày xung tuổi. Đây là phong tục, không phải khoa học; hãy cân nhắc cùng kế hoạch thực tế.')
  labels[0].textContent = L('For', 'Việc'); labels[1].textContent = L('Within', 'Trong vòng')
  const sel = el.querySelector<HTMLSelectElement>('#pd-for')!, span = el.querySelector<HTMLSelectElement>('#pd-span')!, list = el.querySelector('#pd-list')!, who = el.querySelector('.pd-who')!
  for (const p of PURPOSES) sel.add(new Option(p.name[VI ? 1 : 0], p.id))
  for (const n of [30, 60, 90, 180]) span.add(new Option(L(`the next ${n} days`, `${n} ngày tới`), String(n)))
  span.value = '60'
  try { sel.value = localStorage.getItem('pd-for') ?? 'wedding'; span.value = localStorage.getItem('pd-span') ?? '60' } catch { /* defaults */ }
  const inspect = el.querySelector<HTMLSelectElement>('#pd-inspect')!
  let scanned: DayAssessment[] = []
  const selected = (): DayAssessment => {
    const day = scanned.find(day => day.date === inspect.value)
    if (!day) throw new RangeError(`No inspected calendar date exists for "${inspect.value}".`)
    return day
  }
  const gateNames: Record<DayGate['id'], readonly [string, string]> = { spirit: ['Hoàng đạo', 'Auspicious day'], truc: ['Trực hợp việc', 'Suitable Trực'], taboo: ['Ngày kiêng kỵ', 'Day taboos'], month: ['Tháng âm lịch', 'Lunar month'], age: ['Tuổi của bạn', 'Your birth year'] }
  const inspectDay = (): void => {
    const day = selected()
    el.querySelector('#pd-inspect-status')!.textContent = `${day.d}/${day.m}/${day.y} · ${day.accepted ? L('Fits the current filters', 'Phù hợp bộ lọc hiện tại') : L('Excluded by the current filters', 'Bị loại theo bộ lọc hiện tại')}`
    el.querySelector('#pd-checks')!.replaceChildren(...day.gates.map(gate => {
      const row = document.createElement('li'), title = document.createElement('b'), detail = document.createElement('span')
      row.id = `pd-check-${gate.id}`; row.dataset.state = !gate.applies ? 'skip' : gate.pass ? 'pass' : 'fail'
      title.textContent = gateNames[gate.id][k]
      detail.textContent = !gate.applies ? L('Not applied', 'Không xét') : gate.id === 'spirit' ? `${SPIRITS[day.a.spirit].name[k]} · ${day.a.good ? L('fits', 'đạt') : L('excluded', 'loại')}` : gate.id === 'truc' ? `${TRUC[day.a.truc].name[0]} · ${gate.pass ? L('fits', 'đạt') : L('does not suit the purpose', 'không hợp việc')}` : gate.id === 'taboo' ? [day.a.tamNuong && 'Tam Nương', day.a.nguyetKy && 'Nguyệt Kỵ'].filter(Boolean).join(', ') || L('No day taboo', 'Không phạm') : gate.id === 'month' ? `${L('Month', 'Tháng')} ${day.l.month}${day.l.leap ? L(' leap', ' nhuận') : ''} · ${gate.pass ? L('fits', 'đạt') : L('excluded', 'loại')}` : gate.pass ? L('No clash with your year', 'Không xung tuổi') : L('Clashes with your year', 'Xung tuổi')
      row.append(title, detail); return row
    }))
  }
  inspect.onchange = inspectDay
  el.querySelector<HTMLButtonElement>('#pd-view')!.onclick = () => { const day = selected(); ctx.show(day.y, day.m, day.d) }

  const run = () => {
    try { localStorage.setItem('pd-for', sel.value); localStorage.setItem('pd-span', span.value) } catch { /* not kept */ }
    const p = PURPOSES.find((x) => x.id === sel.value)!, n = +span.value
    let birth = ''
    try { birth = localStorage.getItem(K) ?? '' } catch { /* none */ }
    who.textContent = birth ? L(`For someone born in a year of ${yearName(toLunar(+birth.slice(8, 10), +birth.slice(5, 7), +birth.slice(0, 4)).year)} (from "Your day").`, `Theo tuổi ${yearName(toLunar(+birth.slice(8, 10), +birth.slice(5, 7), +birth.slice(0, 4)).year)} (lấy từ "Hôm nay của bạn").`)
      : L('Enter your date of birth in "Your day" to leave out days that clash with your year.', 'Nhập ngày sinh ở "Hôm nay của bạn" để bỏ những ngày xung tuổi.')
    scanned = scanDays(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), n, p, birth)
    const days = scanned.filter(day => day.accepted).map(({ date, a, l, relation: rel, score }) => {
      const why = [SPIRITS[a.spirit].name[k], `${L('Trực', 'Trực')} ${TRUC[a.truc].name[0]}`]
      if (rel === 'trine') why.push(L('tam hợp with your year', 'tam hợp với tuổi'))
      if (rel === 'pair') why.push(L('lục hợp with your year', 'lục hợp với tuổi'))
      return { t: new Date(`${date}T00:00:00Z`), a, l, why, score }
    })
    days.sort((x, y) => y.score - x.score || +x.t - +y.t)
    const top = days.slice(0, 8).sort((x, y) => +x.t - +y.t)
    el.querySelector('#pd-count')!.textContent = L(`${days.length} of ${scanned.length} dates fit${top.length ? ` · showing ${top.length} suggestions` : ''}.`, `${days.length}/${scanned.length} ngày phù hợp${top.length ? ` · hiển thị ${top.length} gợi ý` : ''}.`)
    inspect.replaceChildren(...scanned.map(day => new Option(`${day.d}/${day.m}/${day.y} · ${day.accepted ? L('fits', 'phù hợp') : L('excluded', 'bị loại')}`, day.date)))
    inspect.value = top.length ? top[0].t.toISOString().slice(0, 10) : scanned[0].date
    inspectDay()
    if (!top.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = L('No day in this span fits; try a longer one.', 'Không có ngày phù hợp trong khoảng này; thử khoảng dài hơn.'); list.replaceChildren(li); return }
    list.replaceChildren(...top.map(({ t, l, why, score }) => {
      const li = document.createElement('li'), btn = document.createElement('button'), when = document.createElement('b'), lun = document.createElement('small'), w = document.createElement('span')
      btn.type = 'button'
      btn.id = `pd-day-${t.getUTCFullYear()}-${t.getUTCMonth() + 1}-${t.getUTCDate()}`
      when.textContent = t.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
      lun.textContent = `${L('lunar', 'âm')} ${l.day}/${l.month}${l.leap ? L(' leap', ' nhuận') : ''}`
      w.textContent = why.join(' · ')
      if (score >= 6) li.className = 'best'
      btn.append(when, lun, w)
      btn.onclick = () => { inspect.value = t.toISOString().slice(0, 10); inspectDay(); ctx.show(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()) }
      li.append(btn)
      return li
    }))
  }
  sel.onchange = run; span.onchange = run
  addEventListener('me-birth', run)
  run()
  return { run }
}
