// Two people's compatibility (hợp đôi): each one's name, birth date, time (optional) and gender (optional), then the folk
// reading of their ages and the aspects between their charts, each marked favourable, neutral or needing care, and an AI
// reading of the pair with follow-up questions (lich/ai.ts). The form is kept on this device only.
import { AI_CALLS_PER_DAY } from '../src/ai-quota.ts'
import { couple, planetName, signName, MAX_COUPLE_QUESTION, type Person } from '../src/couple.ts'
import { aiReadings } from './ai.ts'
import { toLunar } from '../src/lunar.ts'
import { shareButton } from './share.ts'
import { cityField } from './starmap.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
/** Icons for the reading's four parts: the answer or overview, where they meet, what needs care, advice. */
const COUPLE_ICONS = ['<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
  '<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17h.01"/>', '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>']
const K = 'couple'

export function initCouple(ctx: Ctx) {
  const { VI, L, LOCALE } = ctx, lang = VI ? 'vi' : 'en', k = VI ? 0 : 1
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const q = $<HTMLTextAreaElement>('cp-q'), go = $<HTMLButtonElement>('cp-go'), result = $('cp-result'), err = $('cp-err')
  const field = (w: 'a' | 'b', f: string) => $<HTMLInputElement & HTMLSelectElement>(`cp-${w}-${f}`)
  /** each one's birthplace, once it matches a city in the list */
  const where: Record<'a' | 'b', { lat: number; lon: number } | null> = { a: null, b: null }
  const person = (w: 'a' | 'b'): Person => ({ name: field(w, 'name').value.trim().slice(0, 60), date: field(w, 'date').value, time: field(w, 'time').value, gender: field(w, 'gender').value as Person['gender'],
    ...(where[w] && { place: field(w, 'place').value.trim(), ...where[w] }) })
  const fill = (w: 'a' | 'b', p: Person) => {
    field(w, 'name').value = p.name; field(w, 'date').value = p.date; field(w, 'time').value = p.time; field(w, 'gender').value = p.gender
    field(w, 'place').value = p.place ?? ''; where[w] = p.lat != null && p.lon != null ? { lat: p.lat, lon: p.lon } : null
  }
  for (const w of ['a', 'b'] as const) cityField(field(w, 'place'), $<HTMLDataListElement>(`cp-${w}-cities`), (c) => { where[w] = c && { lat: c[1], lon: c[2] } })
  let shown: { a: Person; b: Person; question: string } | null = null

  const BADGE = { good: L('favourable', 'thuận'), fair: L('neutral', 'bình'), hard: L('needs care', 'cần dung hòa') }
  const render = (a: Person, b: Person) => {
    const v = new Date(Date.now() + 7 * 3600e3), r = couple(a, b, toLunar(v.getUTCDate(), v.getUTCMonth() + 1, v.getUTCFullYear()).year), n = { good: 0, fair: 0, hard: 0 }
    for (const c of r.criteria) n[c.verdict]++
    const li = (cls: string, small: string, title: string, text: string) => {
      const e = document.createElement('li'), h = document.createElement('h4'), s = document.createElement('small'), p = document.createElement('p'), t = document.createElement('span')
      e.className = cls; s.textContent = small; t.className = 'cp-badge'; t.textContent = title; h.append(s, t); p.textContent = text; e.append(h, p)
      return e
    }
    const sum = document.createElement('p')
    sum.className = 'cp-sum'
    sum.innerHTML = (['good', 'fair', 'hard'] as const).map((v) => `<span class="${v}"><b>${n[v]}</b> ${BADGE[v]}</span>`).join('')
    const list = document.createElement('ol')
    list.className = 'tr-list cp-list'
    list.append(...r.criteria.map((c) => li(c.verdict, c.name[k], BADGE[c.verdict], c.detail[k])))
    const asp = document.createElement('ul')
    asp.className = 'cp-asp'
    asp.append(...(r.cross.length ? r.cross.slice(0, 8).map((x) => {
      const e = document.createElement('li')
      e.className = x.soft ? 'good' : 'hard'
      e.textContent = `${a.name}: ${planetName(x.a, lang)} · ${x.name[k]} · ${b.name}: ${planetName(x.b, lang)} (${x.orb}°)`
      return e
    }) : [Object.assign(document.createElement('li'), { textContent: L('No close aspects between the two charts.', 'Không có góc chiếu nào đủ gần giữa hai lá số.') })]))
    const h1 = document.createElement('h3'), h2 = document.createElement('h3')
    h1.textContent = L(`${a.name} & ${b.name}: the two ages`, `${a.name} & ${b.name}: xem tuổi`)
    h2.textContent = L('Between the two charts', 'Góc chiếu giữa hai lá số')
    const noMoon = !a.time || !b.time ? [Object.assign(document.createElement('p'), { className: 'note keep', textContent: L('Without both birth times the Moon is left out.', 'Thiếu giờ sinh của một người nên không xét Mặt Trăng.') })] : []
    // the folk checks for a wedding this lunar year and next
    const h3 = document.createElement('h3'), wed = document.createElement('ul'), wnote = document.createElement('p')
    h3.textContent = L('If you are planning a wedding', 'Nếu tính chuyện cưới')
    wed.className = 'cp-asp'
    wed.append(...r.years.map((w) => {
      const e = document.createElement('li'), bad = w.kimLau.some((x) => x.kim) || w.tamTai.length
      e.className = bad ? 'hard' : 'good'
      e.textContent = `${L('Lunar year', 'Năm')} ${w.year} (${w.name}): ${[
        ...w.kimLau.map((x) => `${x.name} ${L(`aged ${x.age}`, `${x.age} tuổi mụ`)}, ${x.kim ?? L('no Kim Lâu', 'không phạm Kim Lâu')}`),
        ...w.tamTai.map((x) => `${x.name} ${L(`in Tam Tai (${x.n}/3)`, `gặp Tam Tai (năm ${x.n}/3)`)}`)].join('; ') || L('no Tam Tai for either', 'không ai gặp Tam Tai')}`
      return e
    }))
    wnote.className = 'note'
    wnote.textContent = L('Kim Lâu (by the woman\'s age counted the Vietnamese way) and Tam Tai are folk taboos on a wedding\'s timing, not on whether two people suit each other.', 'Kim Lâu (theo tuổi mụ của người nữ) và Tam Tai là kiêng kỵ dân gian về thời điểm cưới, không nói gì về việc hai người hợp hay không.')
    // with birth times: the Tử Vi palaces of marriage, and the Ascendant and 7th house
    const deep: HTMLElement[] = []
    const ul = (items: string[]) => { const e = document.createElement('ul'); e.className = 'cp-asp cp-plain'; e.append(...items.map((t) => Object.assign(document.createElement('li'), { textContent: t }))); return e }
    const head = (t: string) => Object.assign(document.createElement('h3'), { textContent: t })
    const note = (t: string) => Object.assign(document.createElement('p'), { className: 'note', textContent: t })
    if (r.tuvi) deep.push(head(L('Tử Vi: the palace of marriage', 'Tử Vi: cung Phu Thê')), ul([...r.tuvi.people.flatMap((x) => [`${x.name} · ${x.phuThe}`, `${x.name} · ${x.menh}`]),
      ...r.tuvi.fits.filter((f) => f.stars.length).map((f) => L(`${f.of}'s Phu Thê shares ${f.stars.join(', ')} with ${f.to}'s Mệnh.`, `Phu Thê của ${f.of} có ${f.stars.join(', ')} trùng cung Mệnh của ${f.to}.`))]))
    else deep.push(head(L('Tử Vi: the palace of marriage', 'Tử Vi: cung Phu Thê')), note(L('Add both birth times and genders to read each one\'s Phu Thê palace.', 'Nhập giờ sinh và giới tính của cả hai để xem cung Phu Thê của mỗi người.')))
    if (r.houses.length) deep.push(head(L('Ascendant and 7th house', 'Cung Mọc và nhà 7')), ul(r.houses.map((h) => `${h.name}: ${L('Ascendant', 'Mọc')} ${signName(h.asc, lang)}, ${L('7th house', 'nhà 7')} ${signName(h.desc, lang)}${h.in.length ? `; ${h.in.map((x) => `${planetName(x.planet, lang)} ${L('of', 'của')} ${h.other} ${L(`in house ${x.house}`, `ở nhà ${x.house}`)}`).join(', ')}` : ''}`)))
    else deep.push(note(L('With a birth time and birthplace, each one\'s Ascendant and 7th house (partnership) are read too.', 'Có giờ và nơi sinh thì xem thêm cung Mọc và nhà 7 (hôn nhân, đối tác) của mỗi người.')))
    $('cp-table').replaceChildren(h1, sum, list, ...deep, h2, asp, ...noMoon, h3, wed, wnote)
    result.hidden = false
  }

  const save = () => { try { localStorage.setItem(K, JSON.stringify({ a: person('a'), b: person('b'), question: q.value })) } catch { /* not kept */ } }
  const request = () => shown && { kind: 'couple', name: `${shown.a.name} & ${shown.b.name}`, date: '', time: '', a: shown.a, b: shown.b, question: shown.question }
  const ai = aiReadings({
    ctx, out: 'cp-ai-out', cta: 'cp-ai-cta', btn: 'cp-ai', saved: 'cp-ai-saved', kind: 'couple', icons: COUPLE_ICONS, request,
    key: (b) => JSON.stringify([b.a, b.b, b.question]),
    label: (b) => `${b.a.name} & ${b.b.name} · ${b.question ? `«${b.question.length > 40 ? b.question.slice(0, 40) + '…' : b.question}»` : L('general reading', 'xem chung')}${b.date ? ` · ${new Date(`${b.date}T${b.time || '00:00'}:00Z`).toLocaleDateString(LOCALE)}` : ''}`,
    open: (b) => { fill('a', b.a); fill('b', b.b); q.value = b.question ?? ''; save(); shown = { a: b.a, b: b.b, question: b.question ?? '' }; render(b.a, b.b) },
    examples: [['Why do we keep arguing about small things?', 'Vì sao chúng tôi hay cãi nhau vì chuyện nhỏ?'], ['How can we understand each other better?', 'Làm sao để hiểu nhau hơn?'], ['Would we work well together in business?', 'Chúng tôi có hợp làm ăn chung không?']],
    note: ['Written by a language model from the two birth dates and your question, so it can be wrong. Age matching and astrology are traditions for reflection, not a verdict on anyone. Kept in your account.', 'Do mô hình ngôn ngữ viết từ ngày sinh của hai người và câu hỏi của bạn, nên có thể sai. Xem tuổi và chiêm tinh là để suy ngẫm, không phải phán quyết về ai. Đã lưu trong tài khoản của bạn.'],
  })

  $('cp-share').append(shareButton(L, () => {
    if (!shown) return null
    const r = couple(shown.a, shown.b), n = { good: 0, fair: 0, hard: 0 }
    for (const c of r.criteria) n[c.verdict]++
    return {
      kicker: L('Couple', 'Hợp đôi'),
      art: [{ svg: '<svg viewBox="0 0 160 100"><g fill="none" stroke="#e8c27a" stroke-width="2.4"><circle cx="58" cy="50" r="40"/><circle cx="102" cy="50" r="40"/></g><path d="M80 17.4a40 40 0 0 1 0 65.2a40 40 0 0 1 0-65.2z" fill="rgba(232,194,122,0.25)"/></svg>', ratio: 1.6, max: 360 }],
      title: `${shown.a.name} & ${shown.b.name}`, sub: (['good', 'fair', 'hard'] as const).map((v) => `${n[v]} ${BADGE[v]}`).join(' · '),
      lines: [...(shown.question ? [{ text: `«${shown.question}»` }] : []), ...r.criteria.map((c) => ({ head: `${c.name[k]}: ${BADGE[c.verdict]}`, tone: c.verdict === 'fair' ? '' as const : c.verdict, text: c.detail[k] }))],
    }
  }, () => 'hop-doi'))
  go.onclick = () => {
    const a = person('a'), b = person('b'), bad = [a, b].find((p) => !p.name || !p.date || +p.date.slice(0, 4) < 1900 || +p.date.slice(0, 4) > 2099)
    if (bad) { err.textContent = L('Enter a name and a birth date (1900–2099) for both.', 'Nhập tên và ngày sinh (1900–2099) cho cả hai người.'); err.hidden = false; (field(bad === a ? 'a' : 'b', bad.name ? 'date' : 'name')).focus(); return }
    err.hidden = true; save()
    shown = { a, b, question: q.value.trim().slice(0, MAX_COUPLE_QUESTION) }
    render(a, b); ai.sync(request())
    result.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }

  // words
  $('t-cp').textContent = L('Couple', 'Hợp đôi')
  $('t-cp-note').textContent = L('Two people side by side: the Vietnamese way of matching ages (the element of each birth year, the stems and branches, and for a man and a woman the Eight Mansions), and how the Sun, Moon, Venus and Mars of one meet the other\'s; with birth times, each one\'s Tử Vi palace of marriage, and with birthplaces their Ascendant and 7th house (times are Vietnam time). For reflecting on a relationship, not judging it; it has no scientific basis. The other person\'s details stay on this device unless you ask for an AI reading.',
    'Đặt hai người cạnh nhau: xem tuổi theo dân gian (mệnh ngũ hành, thiên can, địa chi, và cung phi bát trạch cho một nam một nữ), cùng Mặt Trời, Mặt Trăng, Sao Kim, Sao Hỏa của người này gặp người kia ra sao; có giờ sinh thì xem thêm cung Phu Thê trong Tử Vi, có nơi sinh thì xem cung Mọc và nhà 7 (giờ sinh theo giờ Việt Nam). Để hiểu nhau hơn, không phải để phán xét một mối quan hệ; nó không có cơ sở khoa học. Thông tin của người kia chỉ ở trên máy này, trừ khi bạn xin luận giải AI.')
  for (const w of ['a', 'b'] as const) {
    $(`l-cp-${w}`).textContent = w === 'a' ? L('First person', 'Người thứ nhất') : L('Second person', 'Người thứ hai')
    $(`l-cp-${w}-name`).textContent = L('Name', 'Tên')
    $(`l-cp-${w}-date`).textContent = L('Birth date (solar)', 'Ngày sinh (dương lịch)')
    $(`l-cp-${w}-time`).textContent = L('Time (optional)', 'Giờ sinh (không bắt buộc)')
    $(`l-cp-${w}-gender`).textContent = L('Gender (optional)', 'Giới tính (không bắt buộc)')
    $(`l-cp-${w}-place`).textContent = L('Birthplace (optional)', 'Nơi sinh (không bắt buộc)')
    $(`l-cp-${w}-extra`).textContent = L('Additional birth details (optional)', 'Thông tin sinh bổ sung (không bắt buộc)')
    field(w, 'place').placeholder = L('City', 'Thành phố')
    field(w, 'gender').replaceChildren(...[['', L('Not given', 'Không nêu')], ['male', L('Male', 'Nam')], ['female', L('Female', 'Nữ')]].map(([v, t]) => new Option(t, v)))
  }
  $('l-cp-q').textContent = L(`Your question (optional, up to ${MAX_COUPLE_QUESTION} characters)`, `Câu hỏi của bạn (không bắt buộc, tối đa ${MAX_COUPLE_QUESTION} ký tự)`)
  q.placeholder = L('e.g. What should we watch out for if we move in together?', 'Ví dụ: Nếu về chung một nhà, chúng tôi cần lưu ý gì?')
  $('cp-gender-note').textContent = L('The Eight Mansions reading needs one man and one woman; everything else works for any couple.', 'Cung phi bát trạch cần một nam một nữ; các phần khác dùng được cho mọi cặp đôi.')
  go.textContent = L('See how you match', 'Xem hợp đôi')
  $('cp-ai').textContent = L('Reading by AI', 'Luận giải bằng AI')
  $('cp-ai-intro').textContent = L(`A reading of the two of you and your question, written by a language model: the answer or overview, where you meet, what needs care and advice. Kept in your account (sign in; ${AI_CALLS_PER_DAY} free AI calls per day shared by all features, including follow-up questions; resets at 00:00 Vietnam time).`,
    `Bài luận về hai bạn theo câu hỏi, do mô hình ngôn ngữ viết: trả lời câu hỏi, điểm hợp nhau, điểm cần dung hòa và lời khuyên. Được lưu trong tài khoản (cần đăng nhập; ${AI_CALLS_PER_DAY} lượt AI miễn phí mỗi ngày dùng chung mọi chức năng, kể cả hỏi thêm; cấp lại lúc 00:00 giờ Việt Nam).`)

  // the first person is the account's profile, unless someone else was put there
  addEventListener('profile', (e) => {
    const p = (e as CustomEvent<{ name: string; date: string; time: string | null; gender: Person['gender'] | null; place: string | null; lat: number | null; lon: number | null }>).detail, a = person('a')
    if (a.date && a.date !== p.date && a.name !== p.name) return
    fill('a', { name: p.name, date: p.date, time: p.time ?? '', gender: p.gender ?? '', place: p.place, lat: p.lat, lon: p.lon })
  })
  // the last pair, else the first person's date from "Your day"
  try {
    const s = JSON.parse(localStorage.getItem(K) ?? 'null') as { a: Person; b: Person; question: string } | null
    if (s?.a && s.b) { fill('a', s.a); fill('b', s.b); q.value = s.question ?? '' }
    else field('a', 'date').value = localStorage.getItem('me-birth') ?? ''
  } catch { /* nothing kept */ }
}
