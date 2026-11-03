// "Your year" (vận hạn năm): a birth (time, gender and birthplace optional) and a year give the folk almanac's reading,
// the Tử Vi decade and year palace, the personal year and months, and Jupiter and Saturn through the signs and houses
// (src/year.ts); then an AI reading with follow-up questions and a picture to share. Starts from the account's profile.
import { AI_CALLS_PER_DAY } from '../src/ai-quota.ts'
import { yearOf, folkLines, canChi, HOUSE, PLANET_YEAR, MAX_YEAR_QUESTION, type Year } from '../src/year.ts'
import type { Person } from '../src/couple.ts'
import { signName } from '../src/couple.ts'
import { MAJOR } from '../src/tuvi.ts'
import { CHI } from '../src/lunar.ts'
import { YEAR } from '../src/numerology.ts'
import { aiReadings, AI_ICONS } from './ai.ts'
import { shareButton } from './share.ts'
import { cityField } from './starmap.ts'
import { DIEU_BODY, dieuSky, compass } from '../src/cuudieu.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string; atlas: string }
/** Icons for the reading's five parts: overview, work and money, love and family, the quarters, advice. */
const ICONS = [AI_ICONS[0], AI_ICONS[3], AI_ICONS[2], '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 10v11M3 15.5h18"/>', AI_ICONS[4]]
const K = 'year-form'

export function initYear(ctx: Ctx) {
  const { VI, L, LOCALE } = ctx, k = VI ? 0 : 1, lang = VI ? 'vi' : 'en'
  const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T
  const name = $('yr-name'), date = $('yr-date'), time = $('yr-time'), gender = $<HTMLSelectElement>('yr-gender'), place = $('yr-place'), view = $<HTMLSelectElement>('yr-view'), q = $<HTMLTextAreaElement>('yr-q'), err = $('yr-err'), result = $('yr-result')
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
  let where: { lat: number; lon: number } | null = null
  let shown: (Person & { view: number; question: string }) | null = null
  cityField(place, $<HTMLDataListElement>('yr-cities'), (c) => { where = c && { lat: c[1], lon: c[2] } })

  // the years to choose: last year to two ahead (as the server allows); from November, next year first (Tết is near)
  const now = new Date(Date.now() + 7 * 3600e3), y0 = now.getUTCFullYear()
  for (let y = y0 - 1; y <= y0 + 2; y++) view.add(new Option(`${y} (${canChi((y + 6) % 10, (y + 8) % 12)})`, String(y)))
  view.value = String(now.getUTCMonth() >= 10 ? y0 + 1 : y0)
  gender.replaceChildren(...[['', L('Not given', 'Không nêu')], ['male', L('Male', 'Nam')], ['female', L('Female', 'Nữ')]].map(([v, t]) => new Option(t, v)))

  const person = (): Person => ({ name: name.value.trim().slice(0, 60) || L('Me', 'Tôi'), date: date.value, time: time.value, gender: gender.value as Person['gender'], ...(where && { place: place.value.trim(), lat: where.lat, lon: where.lon }) })
  const TONE_CLASS = { good: 'good', bad: 'hard', mixed: '' } as const

  /** The year's star as it really is: which body, tonight from Hanoi (or here), and a link to it in the 3D atlas. */
  let from = { lat: 21.028, lon: 105.854, here: false }
  const realStar = (dieu: string) => {
    const d = DIEU_BODY[dieu], box = el('div', 'yr-real')
    if (!d) return box
    const s = dieuSky(dieu, from.lat, from.lon, Date.now())!, hm = (t: number) => new Date(t).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone: from.here ? undefined : 'Asia/Ho_Chi_Minh' })
    const node = d.id === 'rahu' || d.id === 'ketu', where = from.here ? L('from where you are', 'từ chỗ bạn') : L('from Hanoi', 'nhìn từ Hà Nội')
    box.append(el('p', 'yr-real-h', L(`${dieu} is ${d.name[1]}, a real ${node ? 'point in the sky' : 'body'}`, `${dieu} chính là ${d.name[0]}`)), el('p', 'yr-real-what', d.what[k]))
    const c = s.constellation[VI ? 1 : 0]
    const line = d.id === 'sun' ? (s.up ? L(`Today it rises at ${hm(s.up.from)} and sets at ${hm(s.up.to)}, in front of ${c}.`, `Hôm nay mọc lúc ${hm(s.up.from)}, lặn lúc ${hm(s.up.to)}, đang ở trước chòm ${c}.`) : '')
      : s.up ? L(`Tonight ${where}: ${node ? 'above the horizon' : 'visible'} ${hm(s.up.from)}–${hm(s.up.to)}, highest around ${hm(s.up.best)} in the ${compass(s.up.az, 'en')} at ${Math.round(s.up.alt)}°; in ${c}.`,
        `Tối nay ${where}: ${node ? 'ở trên đường chân trời' : 'thấy được'} ${hm(s.up.from)}–${hm(s.up.to)}, cao nhất khoảng ${hm(s.up.best)} ở hướng ${compass(s.up.az, 'vi')}, cao ${Math.round(s.up.alt)}°; đang ở chòm ${c}.`)
      : s.glare ? L(`Tonight it's too close to the Sun to see; it stands in ${c}.`, `Tối nay nó ở quá gần Mặt Trời nên không thấy được; đang ở chòm ${c}.`)
      : L(`It stays below the horizon tonight; it stands in ${c}.`, `Tối nay nó ở dưới đường chân trời; đang ở chòm ${c}.`)
    const go = el('a', 'pill yr-real-go') as HTMLAnchorElement, here = el('button', 'yr-real-here', L('From where I am', 'Theo vị trí của tôi'))
    const focus = node ? 'sky' : d.id
    go.href = `${ctx.atlas}?t=${encodeURIComponent(new Date(s.up?.best ?? Date.now()).toISOString())}#${focus}`; go.target = '_blank'; go.rel = 'noopener'
    go.textContent = node ? L('See that sky on Atlas of Space ↗', 'Xem bầu trời lúc đó trên Atlas of Space ↗') : L(`See ${d.name[1]} in 3D ↗`, `Xem ${d.name[0]} dạng 3D ↗`)
    here.type = 'button'; here.hidden = from.here || !navigator.geolocation
    here.onclick = () => navigator.geolocation.getCurrentPosition((p) => { from = { lat: p.coords.latitude, lon: p.coords.longitude, here: true }; box.replaceWith(realStar(dieu)) })
    const row = el('div', 'yr-real-row'); row.append(go, here)
    box.append(el('p', '', line), row)
    return box
  }

  const render = (Y: Year) => {
    const head = el('p', 'yr-head')
    head.append(el('b', '', `${L('Year', 'Năm')} ${Y.view} · ${canChi(Y.vStem, Y.vBranch)}`), el('span', '', `${L('lunar age', 'tuổi mụ')} ${Y.age} · ${L('born in a year of', 'tuổi')} ${canChi(Y.stem, Y.branch)}`))
    // the folk almanac
    const folk = el('ul', 'cp-asp')
    folk.append(...folkLines(Y, lang).map(([a, v, t]) => { const li = el('li', t ? TONE_CLASS[t] : ''); li.append(el('b', '', `${a}: `), v); return li }))
    // Tử Vi
    const tv: HTMLElement[] = [el('h3', '', 'Tử Vi')]
    if (Y.tv) {
      const P = Y.tv.palaces, mains = (b: number) => P[b].stars.filter((s) => MAJOR.includes(s.name)).map((s) => s.name).join(', ') || L('no major star', 'vô chính diệu')
      const ul = el('ul', 'cp-asp cp-plain')
      if (Y.dai >= 0) ul.append(el('li', '', `${L('Decade', 'Đại vận')} ${P[Y.dai].decade}–${P[Y.dai].decade + 9}: ${L('palace', 'cung')} ${P[Y.dai].name} (${CHI[Y.dai]}) · ${mains(Y.dai)}`))
      ul.append(el('li', '', `${L("The year's palace (tiểu hạn)", 'Tiểu hạn')} ${Y.view}: ${L('palace', 'cung')} ${P[Y.tieu].name} (${CHI[Y.tieu]}) · ${mains(Y.tieu)}${P[Y.tieu].annual.length ? ` · ${L('annual stars', 'sao lưu niên')}: ${P[Y.tieu].annual.join(', ')}` : ''}`))
      tv.push(ul)
    } else tv.push(el('p', 'note keep', L('Add a birth time and gender to see the Tử Vi decade and the palace of the year.', 'Nhập giờ sinh và giới tính để xem đại vận và tiểu hạn Tử Vi.')))
    // numerology: the personal year and its months (this month lit when it's this year)
    const months = el('ol', 'yr-months'), thisMonth = Y.view === y0 ? now.getUTCMonth() + 1 : 0
    months.append(...Y.num.months.map((n, i) => { const li = el('li', i + 1 === thisMonth ? 'now' : ''); li.title = YEAR[n][k]; li.append(el('small', '', `${L('M', 'Th')}${i + 1}`), el('b', '', String(n))); return li }))
    // Jupiter and Saturn
    const sky = el('ul', 'cp-asp cp-plain')
    sky.append(...Y.sky.map((s) => {
      const li = el('li'), P = PLANET_YEAR[s.id]
      li.append(el('b', '', `${P.name[k]} `), el('small', '', `(${P.does[k]}) `), s.stretches.map((x) => `${L('M', 'Th')}${x.from}${x.to > x.from ? `–${x.to}` : ''} ${signName(x.sign * 30, lang)}${x.house ? ` (${L('house', 'nhà')} ${x.house} · ${HOUSE[x.house - 1][k]})` : ''}`).join('; '))
      if (s.back) li.append(el('em', '', ` · ${s.id === 'saturn' ? L('Saturn return', 'Sao Thổ trở về') : L('Jupiter return', 'Sao Mộc trở về')}`))
      return li
    }))
    $('yr-table').replaceChildren(head,
      el('h3', '', L('The folk almanac', 'Theo dân gian')), folk, ...(Y.folk.dieu ? [realStar(Y.folk.dieu.name)] : []), el('p', 'note', L('Customs by lunar age, to know rather than to fear.', 'Phong tục tính theo tuổi mụ, để biết mà cẩn trọng chứ không phải để lo sợ.')),
      ...tv,
      el('h3', '', L('Numerology', 'Thần số học')), el('p', 'yr-py', `${L(`Personal year ${Y.view}`, `Năm cá nhân ${Y.view}`)}: ${Y.num.year}. ${YEAR[Y.num.year][k]}`), months,
      el('h3', '', L('Jupiter and Saturn', 'Sao Mộc và Sao Thổ')), sky, ...(Y.houses ? [] : [el('p', 'note keep', L('Add a birth time and birthplace to see which of your houses they cross.', 'Nhập giờ sinh và nơi sinh để xem chúng đi qua nhà nào của bạn.'))]))
    result.hidden = false
  }

  const save = () => { try { localStorage.setItem(K, JSON.stringify({ ...person(), view: +view.value, question: q.value })) } catch { /* not kept */ } }
  const request = () => shown && { kind: 'year', ...shown }
  const ai = aiReadings({
    ctx, out: 'yr-ai-out', cta: 'yr-ai-cta', btn: 'yr-ai', saved: 'yr-ai-saved', kind: 'year', icons: ICONS, request,
    key: (b) => JSON.stringify([b.name, b.date, b.time, b.gender, b.lat ?? null, b.lon ?? null, b.view, b.question]),
    label: (b) => `${b.name} · ${b.view} · ${b.question ? `«${b.question.length > 40 ? b.question.slice(0, 40) + '…' : b.question}»` : L('the whole year', 'cả năm')}`,
    open: (b) => { fill(b as Person); view.value = String(b.view); q.value = b.question ?? ''; shown = { ...(b as Person), view: b.view, question: b.question ?? '' }; render(yearOf(shown, shown.view)) },
    examples: [['Is this a good year to change jobs?', 'Năm nay có nên đổi việc không?'], ['Which months suit starting something new?', 'Những tháng nào hợp khởi sự việc mới?'], ['What should I be careful about this year?', 'Năm nay tôi nên cẩn trọng điều gì?']],
    note: ['Written by a language model from the facts above and your question, so it can be wrong. For preparing, not for predicting. Kept in your account.', 'Do mô hình ngôn ngữ viết từ các dữ kiện ở trên và câu hỏi của bạn, nên có thể sai. Để chuẩn bị, không phải để đoán trước. Đã lưu trong tài khoản của bạn.'],
  })

  $('yr-share').append(shareButton(L, () => {
    if (!shown) return null
    const Y = yearOf(shown, shown.view), j = Y.sky[0]
    return {
      kicker: `${L('My year', 'Vận hạn năm')} ${Y.view} · ${canChi(Y.vStem, Y.vBranch)}`, title: shown.question || shown.name, sub: `${L('Lunar age', 'Tuổi mụ')} ${Y.age} · ${L('born', 'tuổi')} ${canChi(Y.stem, Y.branch)}`,
      art: [{ svg: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="none" stroke="#e8c27a" stroke-width="3"/><circle cx="100" cy="100" r="80" fill="none" stroke="rgba(232,194,122,0.4)" stroke-width="1.5"/><text x="100" y="118" text-anchor="middle" fill="#e8c27a" font-size="54" font-family="Space Grotesk, sans-serif">${Y.view}</text></svg>`, ratio: 1, max: 300 }],
      lines: [...folkLines(Y, lang).slice(0, 4).map(([a, v, t]) => ({ head: `${a}: ${v}`, tone: t === 'good' ? 'good' as const : t === 'bad' ? 'hard' as const : undefined })),
        { head: `${L('Personal year', 'Năm cá nhân')} ${Y.num.year}`, text: YEAR[Y.num.year][k] },
        { head: `${PLANET_YEAR.jupiter.name[k]}: ${j.stretches.map((x) => signName(x.sign * 30, lang)).filter((s, i, a) => a.indexOf(s) === i).join(' → ')}`, text: PLANET_YEAR.jupiter.does[k] }],
    }
  }, () => `van-han-${shown?.view ?? ''}`))

  const fill = (p: Partial<Person>) => {
    name.value = p.name ?? ''; date.value = p.date ?? ''; time.value = p.time ?? ''; gender.value = p.gender ?? ''
    place.value = p.place ?? ''; where = p.lat != null && p.lon != null ? { lat: p.lat, lon: p.lon } : null
  }
  $<HTMLButtonElement>('yr-go').onclick = () => {
    const p = person(), y = +p.date.slice(0, 4)
    if (!p.date || y < 1900 || y > 2099 || y > +view.value) { err.textContent = L('Enter a birth date (1900–2099) before the year you want to read.', 'Nhập ngày sinh (1900–2099), trước năm muốn xem.'); err.hidden = false; date.focus(); return }
    if (place.value.trim() && !where) { err.textContent = L('Pick the birthplace from the list, or leave it empty.', 'Chọn nơi sinh trong danh sách gợi ý, hoặc để trống.'); err.hidden = false; $<HTMLDetailsElement>('yr-details').open = true; place.focus(); return }
    err.hidden = true; save()
    shown = { ...p, view: +view.value, question: q.value.trim().slice(0, MAX_YEAR_QUESTION) }
    render(yearOf(shown, shown.view)); ai.sync(request())
    result.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }

  // words
  $('t-yr').textContent = L('Your year', 'Vận hạn năm')
  $('l-yr-extra').textContent = L('Additional birth details (optional)', 'Thông tin sinh bổ sung (không bắt buộc)')
  $('t-yr-note').textContent = L('Your year in every system on this site: the folk almanac by lunar age (Thái Tuế, the star of the year, Tam Tai, Kim Lâu, Hoang Ốc), the Tử Vi decade and year palace, your personal year and months, and where Jupiter and Saturn go. A birth time, gender and birthplace add more but are optional. For preparing, not predicting; none of it is science.',
    'Năm của bạn qua mọi hệ trên trang: dân gian theo tuổi mụ (Thái Tuế, sao chiếu mệnh, Tam Tai, Kim Lâu, Hoang Ốc), đại vận và tiểu hạn Tử Vi, năm và tháng cá nhân, đường đi của Sao Mộc và Sao Thổ. Giờ sinh, giới tính và nơi sinh giúp xem kỹ hơn nhưng không bắt buộc. Để chuẩn bị, không phải để đoán trước; các hệ này không phải khoa học.')
  for (const [id, en, vi] of [['l-yr-name', 'Name (optional)', 'Tên (không bắt buộc)'], ['l-yr-date', 'Date of birth', 'Ngày sinh (dương lịch)'], ['l-yr-time', 'Time of birth (optional)', 'Giờ sinh (không bắt buộc)'],
    ['l-yr-gender', 'Gender (optional)', 'Giới tính (không bắt buộc)'], ['l-yr-place', 'Birthplace (optional)', 'Nơi sinh (không bắt buộc)'], ['l-yr-view', 'Year to read', 'Năm xem']]) $(id).textContent = L(en, vi)
  place.placeholder = L('City', 'Thành phố')
  $('l-yr-q').textContent = L(`Your question (optional, up to ${MAX_YEAR_QUESTION} characters)`, `Câu hỏi của bạn (không bắt buộc, tối đa ${MAX_YEAR_QUESTION} ký tự)`)
  q.placeholder = L('e.g. Is this a good year to move house?', 'Ví dụ: Năm nay có hợp chuyển nhà không?')
  $('yr-go').textContent = L('Read my year', 'Xem vận hạn')
  $('yr-ai').textContent = L('Reading by AI', 'Luận giải bằng AI')
  $('yr-ai-intro').textContent = L(`A reading of your year written by a language model from all of the above: the year at a glance, work and money, love and family, quarter by quarter, and advice. Kept in your account (sign in; ${AI_CALLS_PER_DAY} free AI calls per day shared by all features, including follow-up questions; resets at 00:00 Vietnam time).`,
    `Bài luận cả năm do mô hình ngôn ngữ viết từ tất cả dữ kiện ở trên: tổng quan, công việc và tiền bạc, tình cảm và gia đình, nhịp từng quý, lời khuyên. Được lưu trong tài khoản (cần đăng nhập; ${AI_CALLS_PER_DAY} lượt AI miễn phí mỗi ngày dùng chung mọi chức năng, kể cả hỏi thêm; cấp lại lúc 00:00 giờ Việt Nam).`)

  // the account's profile fills an empty form; else what was entered last time
  addEventListener('profile', (e) => {
    const p = (e as CustomEvent<{ name: string; date: string; time: string | null; gender: Person['gender'] | null; place: string | null; lat: number | null; lon: number | null }>).detail
    if (!date.value) fill({ name: p.name, date: p.date, time: p.time ?? '', gender: p.gender ?? '', place: p.place, lat: p.lat, lon: p.lon })
  })
  try {
    const s = JSON.parse(localStorage.getItem(K) ?? 'null') as (Person & { question: string }) | null
    if (s) { fill(s); q.value = s.question ?? '' } else date.value = localStorage.getItem('me-birth') ?? ''
  } catch { /* nothing kept */ }
}
