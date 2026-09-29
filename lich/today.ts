// The almanac of a day (for the day panel), and "Your day": today's almanac against your year of birth, the good hours
// still ahead, and a card of the day (the same all day for you, a different one tomorrow) with a way on to a full spread.
import { almanac, SPIRITS, TRUC, hourSpan, hourBranchNow, birthBranch, meet, branchName } from '../src/almanac.ts'
import { DECK, drawnName } from '../src/tarot.ts'
import { yearName, toLunar } from '../src/lunar.ts'
import { face } from './tarot-art.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string }
const K = 'me-birth'

/** The almanac of a day as a block for the day panel: hoàng đạo or hắc đạo and its spirit, the Trực and what it suits,
 *  the age that clashes, Tam Nương / Nguyệt Kỵ, and the six good hours (the one now marked, on today). */
export function almanacBlock({ VI, L }: Ctx, y: number, m: number, d: number, today: boolean) {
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
  box.append(head, dl, hh, hours)
  return box
}

/** A small seeded random, so the card of the day is the same all day for the same person. */
function seeded(s: string) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296 }
}

export function initToday(ctx: Ctx) {
  const { VI, L } = ctx, k = VI ? 1 : 0
  const el = document.getElementById('me-today')!
  const get = () => { try { return localStorage.getItem(K) ?? '' } catch { return '' } }
  const render = () => {
    const v = new Date(Date.now() + 7 * 3600e3), y = v.getUTCFullYear(), m = v.getUTCMonth() + 1, d = v.getUTCDate(), ymd = `${y}-${m}-${d}`
    const a = almanac(y, m, d), birth = get(), now = hourBranchNow()
    el.innerHTML = `<h2><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg><span></span></h2><div class="td-body"></div>`
    el.querySelector('h2 span')!.textContent = L('Your day', 'Hôm nay của bạn')
    const body = el.querySelector('.td-body')!
    const p = (cls: string, text: string) => { const e = document.createElement('p'); e.className = cls; e.textContent = text; return e }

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
      const head = document.createElement('p'), who = document.createElement('small'), edit = document.createElement('button')
      head.className = `td-age ${say[1]}`
      who.textContent = L(`Born in a year of ${yearName(lb)}`, `Tuổi ${yearName(lb)}`)
      edit.type = 'button'; edit.className = 'td-edit'; edit.textContent = L('change', 'đổi')
      edit.onclick = () => { try { localStorage.removeItem(K) } catch { /* nothing kept */ } render(); (el.querySelector('#td-date') as HTMLInputElement)?.focus() }
      who.append(' · ', edit)
      head.append(who, `${L('Today', 'Hôm nay')} (${L('day of', 'ngày')} ${branchName(a.dayBranch)}) ${say[0]}`)
      body.append(head)
    } else {
      const f = document.createElement('label'), s = document.createElement('span'), inp = document.createElement('input')
      f.className = 'field td-ask'; s.textContent = L('Your date of birth, to read today for your age (kept on this device only)', 'Ngày sinh của bạn, để xem hôm nay theo tuổi (chỉ lưu trên máy này)')
      inp.type = 'date'; inp.id = 'td-date'; inp.min = '1900-01-01'; inp.max = new Date().toISOString().slice(0, 10)
      inp.onchange = () => { if (!inp.value) return; try { localStorage.setItem(K, inp.value) } catch { /* not kept */ } render() }
      f.append(s, inp); body.append(f)
    }
    body.append(p(`td-kind ${a.good ? 'good' : 'bad'}`, `${a.good ? L('Auspicious day', 'Ngày Hoàng đạo') : L('Inauspicious day', 'Ngày Hắc đạo')} · ${L('Trực', 'Trực')} ${TRUC[a.truc].name[0]}: ${TRUC[a.truc].note[VI ? 0 : 1]}.`))

    // good hours still ahead today (from 23:00 the hour of Tý is already tomorrow's)
    const late = v.getUTCHours() >= 23, t = new Date(Date.UTC(y, m - 1, d + 1))
    const nowGood = (late ? almanac(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()) : a).goodHours.includes(now)
    const ahead = late ? [] : a.goodHours.filter((h) => h > now)
    body.append(p('td-hours', `${nowGood ? L(`Now is a good hour (${branchName(now)}, ${hourSpan(now)}).`, `Đang là giờ hoàng đạo (${branchName(now)}, ${hourSpan(now)}).`) : L(`Now (${branchName(now)}) is not a good hour.`, `Giờ ${branchName(now)} hiện tại không phải giờ hoàng đạo.`)} ${ahead.length ? L('Still ahead: ', 'Còn lại: ') + ahead.map((h) => `${branchName(h)} ${hourSpan(h)}`).join(', ') + '.' : L('No more good hours today.', 'Hôm nay không còn giờ hoàng đạo nào.')}`))

    // the card of the day
    const r = seeded(`${ymd}|${birth}`), id = Math.floor(r() * 78), rev = r() < 0.5
    const card = document.createElement('div'), pic = document.createElement('span'), txt = document.createElement('div'), go = document.createElement('a')
    card.className = 'td-card'
    pic.className = `td-face${rev ? ' rev' : ''}`; pic.innerHTML = face(id, VI)
    txt.innerHTML = '<small></small><b></b><p></p>'
    txt.querySelector('small')!.textContent = L('Card of the day', 'Lá bài hôm nay')
    txt.querySelector('b')!.textContent = drawnName([id, rev], VI ? 'vi' : 'en')
    txt.querySelector('p')!.textContent = (rev ? DECK[id].rev : DECK[id].up)[k]
    go.href = '#tarot'; go.className = 'td-go'; go.textContent = L('Draw a full spread →', 'Rút trải bài đầy đủ →')
    go.onclick = () => setTimeout(() => document.getElementById('tarot')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    txt.append(go); card.append(pic, txt); body.append(card)
  }
  render()
  // a new day, a new card: look again when the page comes back into view and every few minutes (the hours change too)
  let shown = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 13)
  const again = () => { const key = `${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 13)}`; if (key !== shown) { shown = key; render() } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) again() })
  setInterval(again, 5 * 60e3)
}
