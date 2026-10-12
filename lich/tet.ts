// The calendar's Tết card: when the next Tết falls, the sky on New Year's Eve, which way the almanac says to set out on
// the first three days, and who suits a house to step in first (xông đất), from the host's year and the saved birthdays.
import { toLunar, yearName } from '../src/lunar.ts'
import { branchName, hourSpan } from '../src/almanac.ts'
import { tonight } from '../src/tonight.ts'
import { tetYear, tetDay, outings, firstGuests } from '../src/tet.ts'
import { outingCompass } from './outing-compass.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; atlas: string }
type Person = { name: string; date: string }
const PLANET: Record<string, [string, string]> = { mercury: ['Mercury', 'Sao Thủy'], venus: ['Venus', 'Sao Kim'], mars: ['Mars', 'Sao Hỏa'], jupiter: ['Jupiter', 'Sao Mộc'], saturn: ['Saturn', 'Sao Thổ'] }
const HANOI = [21.03, 105.85]
const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
const lunarYear = (date: string) => { const [y, m, d] = date.split('-').map(Number); return toLunar(d, m, y).year }

export function initTet({ VI, L, atlas }: Ctx) {
  const root = document.getElementById('tet-content')!, k = VI ? 0 : 1
  const v = new Date(Date.now() + 7 * 3600e3), ly = tetYear(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate()), [y, m, d] = tetDay(ly)
  const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate())) / 864e5)
  const weekday = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(VI ? 'vi-VN' : 'en-US', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
  document.getElementById('tet-toggle')!.textContent = `Tết ${yearName(ly)} ${y}`

  // New Year's Eve: midnight between the last day of the old year and the first of the new, in Vietnam
  const eve = Date.UTC(y, m - 1, d) - 7 * 3600e3, T = tonight(HANOI[0], HANOI[1], eve - 7 * 3600e3)
  const seen = T.planets.filter((p) => p.from <= eve && p.to >= eve).map((p) => PLANET[p.id]?.[VI ? 1 : 0]).filter(Boolean)
  const sky = el('p', 'tet-sky', L(`New Year's Eve has no Moon: the year starts at a new Moon. ${seen.length ? `At midnight over Hanoi you can see ${seen.join(', ')}.` : 'No bright planet is up over Hanoi at midnight.'} `,
    `Đêm giao thừa không có trăng, vì năm mới bắt đầu đúng ngày trăng mới. ${seen.length ? `Lúc 0 giờ trên trời Hà Nội thấy được ${seen.join(', ')}.` : 'Lúc 0 giờ trên trời Hà Nội không có hành tinh sáng nào.'} `))
  const go = el('a', '', L('See that sky ↗', 'Xem bầu trời lúc giao thừa ↗')) as HTMLAnchorElement
  go.href = `${atlas}?t=${encodeURIComponent(new Date(eve).toISOString())}#sky`; go.target = '_blank'; go.rel = 'noopener'
  sky.append(go)

  // setting out: mùng 1 to 3
  const out = el('div', 'tet-out')
  outings(ly).forEach((o, i) => {
    const r = el('div', 'tet-day')
    r.id = `tet-outing-${i + 1}`
    const bearings = el('div', 'tet-bearings'), text = el('div', 'tet-directions')
    text.append(el('span', 'compass-hy', `${L('Joy (Hỷ Thần)', 'Hỷ Thần')}: ${o.hy[k]}`), el('span', 'compass-tai', `${L('Wealth (Tài Thần)', 'Tài Thần')}: ${o.tai[k]}`))
    bearings.append(outingCompass(o, { VI, L }), text)
    r.append(el('b', '', `${L('Day', 'Mùng')} ${i + 1} · ${o.d}/${o.m} · ${o.day}`), bearings,
      el('small', '', `${L('Good hours', 'Giờ tốt')}: ${o.hours.map((h) => `${branchName(h)} ${hourSpan(h)}`).join(', ')}`))
    out.append(r)
  })

  // the first guest: from the host's lunar birth year (the profile's, if any), and who among the saved birthdays suits
  const host = el('input') as HTMLInputElement, list = el('ol', 'tet-guests'), mine = el('p', 'tet-mine')
  host.type = 'number'; host.min = '1900'; host.max = String(ly); host.inputMode = 'numeric'; host.id = 'tet-host'
  try { const b = localStorage.getItem('me-birth'); if (b) host.value = String(lunarYear(b)) } catch { /* none */ }
  let people: Person[] = []
  const guests = () => {
    const h = +host.value
    if (!(h >= 1900 && h <= ly)) { list.replaceChildren(); mine.textContent = ''; return }
    const g = firstGuests(h, ly, ly - 70, ly - 16)
    list.replaceChildren(...g.slice(0, 8).map((x) => { const li = el('li'); li.append(el('b', '', `${x.year} · ${x.name}`), el('span', '', x.why.map((w) => w[k]).join('; '))); return li }))
    const fit = people.filter((p) => g.some((x) => x.year === lunarYear(p.date)))
    mine.textContent = fit.length ? L(`From your saved birthdays: ${fit.map((p) => p.name).join(', ')}.`, `Trong những người bạn đã lưu: ${fit.map((p) => p.name).join(', ')}.`) : ''
  }
  host.oninput = guests
  const field = el('label', 'field tet-host'), lab = el('span', '', L('Host’s year of birth (lunar)', 'Năm sinh âm lịch của gia chủ'))
  field.append(lab, host)

  root.append(
    el('p', 'tet-when', `${L('New Year’s Day', 'Mùng 1 Tết')}: ${weekday}${days > 0 ? ` · ${L(`${days} days to go`, `còn ${days} ngày`)}` : days === 0 ? ` · ${L('today', 'hôm nay')}` : ''}`),
    sky,
    el('h3', '', L('Setting out (xuất hành)', 'Xuất hành đầu năm')), el('p', 'note keep', L('North is at the top of each diagram. These are almanac directions, not a phone compass.', 'Bắc ở phía trên mỗi sơ đồ. Đây là hướng theo lịch vạn niên, không dùng cảm biến la bàn.')), out,
    el('h3', '', L('The first guest (xông đất)', 'Xông đất')), field, list, mine,
    el('p', 'note', L('Customs as Vietnamese almanacs give them, not science: the directions follow each day’s stem; the first guest weighs the ages’ branches, stems and elements, leaving out any that clash with the host or the new year. A cheerful, kind first guest is what the custom is really about.',
      'Đây là phong tục theo lịch vạn niên, không phải khoa học: hướng xuất hành theo can của ngày; tuổi xông đất xét địa chi, thiên can và mệnh, bỏ các tuổi xung với gia chủ hoặc với năm mới. Điều cốt lõi của tục xông đất vẫn là một người vui vẻ, tử tế đến chúc Tết.')),
  )
  guests()
  // signed in with a profile: that birth year is the host's, unless one was typed
  addEventListener('profile', (e) => { if (!host.value) { host.value = String(lunarYear((e as CustomEvent<Person>).detail.date)); guests() } })
  return { people(p: Person[]) { people = p; guests() } }
}
