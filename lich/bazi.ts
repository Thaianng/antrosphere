import { bazi, baziTerms, baziRelations, cleanBazi, annualPillar, tenGod, termName, ELEMENTS, ELEMENT_EN, BRANCH_ELEMENT, GODS, HAN_CAN, type Bazi, type BaziInput, type BaziRelation } from '../src/bazi.ts'
import { CAN, CHI, fromLunar } from '../src/lunar.ts'
import { cityField, tzLabel } from './starmap.ts'
import { shareButton } from './share.ts'
import { AI_INTRO, AI_ICONS, aiReadings } from './ai.ts'
import './bazi.css'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
const KEY = 'bazi-v1'

export function initBazi({ VI, L, LOCALE }: Ctx): void {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const form = $<HTMLFormElement>('bz-form'), name = $<HTMLInputElement>('bz-name'), date = $<HTMLInputElement>('bz-date'), time = $<HTMLInputElement>('bz-time')
  const tz = $<HTMLSelectElement>('bz-tz'), gender = $<HTMLSelectElement>('bz-gender'), boundary = $<HTMLSelectElement>('bz-boundary'), clock = $<HTMLSelectElement>('bz-clock')
  const longitude = $<HTMLInputElement>('bz-longitude'), place = $<HTMLInputElement>('bz-place'), view = $<HTMLInputElement>('bz-view'), cal = $<HTMLSelectElement>('bz-cal')
  const ld = $<HTMLInputElement>('bz-ld'), lm = $<HTMLSelectElement>('bz-lm'), ly = $<HTMLInputElement>('bz-ly'), leap = $<HTMLInputElement>('bz-leap')
  const error = $('bz-error'), result = $('bz-result'), status = $('bz-status')
  let shown: Bazi | null = null, shownName = ''
  const el = <T extends keyof HTMLElementTagNameMap>(tag: T, cls = '', text = '') => {
    const node = document.createElement(tag); node.className = cls; node.textContent = text; return node
  }
  const elementName = (i: number) => (VI ? ELEMENTS : ELEMENT_EN)[i]
  const polarity = (stem: number) => stem % 2 ? L('Yin', 'Âm') : L('Yang', 'Dương')
  const stemLabel = (s: number) => `${CAN[s]} · ${polarity(s)} ${elementName(Math.floor(s / 2))}`
  const godName = (day: number, stem: number) => GODS[tenGod(day, stem)][VI ? 0 : 1]
  const positions = [L('Year', 'Năm'), L('Month', 'Tháng'), L('Day', 'Ngày'), L('Hour', 'Giờ'), L('Annual pillar', 'Lưu niên')]
  const fmt = (utc: number, offset: number, withTime = false) => new Date(utc + offset * 60e3).toLocaleString(LOCALE, { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric', ...(withTime && { hour: '2-digit', minute: '2-digit' }) })
  const texts: Record<string, [string, string]> = {
    't-bz': ['BaZi · Four Pillars', 'Bát tự · Tứ trụ'],
    'bz-lead': ['Discover the four pillars of your birth, your Day Master and the rhythm of ten-year cycles.', 'Khám phá bốn trụ ngày sinh, Nhật chủ và các chặng đại vận của bạn.'],
    'l-bz-name': ['Name (optional)', 'Họ tên (không bắt buộc)'], 'l-bz-cal': ['Birth calendar', 'Lịch ngày sinh'],
    'l-bz-date': ['Date of birth', 'Ngày sinh dương lịch'], 'l-bz-lunar': ['Lunar date in the Vietnamese calendar', 'Ngày sinh theo lịch âm Việt Nam'],
    'l-bz-leap': ['Leap month', 'Tháng nhuận'], 'l-bz-time': ['Birth time (leave blank if unknown)', 'Giờ sinh (để trống nếu không rõ)'],
    'l-bz-tz': ['UTC offset at birth', 'Múi giờ tại thời điểm sinh'], 'l-bz-gender': ['Gender for luck cycles', 'Giới tính để tính đại vận'],
    'l-bz-view': ['Year to explore', 'Năm muốn xem'], 'bz-options-title': ['Time conventions & birthplace', 'Quy ước tính giờ và nơi sinh'],
    'l-bz-boundary': ['Day changes at', 'Quy ước đổi trụ ngày'], 'l-bz-clock': ['Clock for day and hour', 'Giờ dùng để lập ngày và giờ'],
    'l-bz-place': ['Birth city (optional)', 'Thành phố sinh (không bắt buộc)'], 'l-bz-longitude': ['Birth longitude (east positive)', 'Kinh độ nơi sinh (đông là số dương)'],
    'bz-time-note': ['Choose the offset in force at birth, including any daylight saving. Solar time uses longitude and an approximate equation of time. In both day conventions, the late Zi hour uses the next day’s stem.', 'Chọn múi giờ áp dụng khi sinh, tính cả giờ mùa hè nếu có. Giờ Mặt Trời dùng kinh độ và phương trình thời gian gần đúng. Ở cả hai quy ước, can giờ Tý sau 23:00 tính theo ngày tiếp theo.'],
    'bz-go': ['Build my chart', 'Lập lá số Bát tự'], 'bz-example': ['Try an example', 'Thử với ví dụ'],
    'bz-empty': ['Your chart appears here. A birth date is enough to start; a time makes the chart more precise.', 'Lá số sẽ hiện ở đây. Bạn có thể bắt đầu với ngày sinh, rồi bổ sung giờ để xác định đủ bốn trụ.'],
    'bz-pillars-title': ['Your four pillars', 'Bốn trụ của bạn'], 'bz-elements-title': ['Five elements in the chart', 'Ngũ hành trong lá số'],
    'bz-elements-note': ['Counts of visible and hidden stems in the determined pillars, with equal weight. These counts do not measure strength or identify a useful element.', 'Đếm can lộ và tàng can trong các trụ đã xác định, mỗi can tính một lần. Số lượng không phải độ vượng suy hay kết luận dụng thần.'],
    'bz-relations-title': ['Relations between pillars', 'Quan hệ giữa các trụ'], 'bz-relations-note': ['These are structural relationships. A combination does not by itself establish transformation or a favourable outcome.', 'Đây là các quan hệ trong cấu trúc lá số. Có hợp chưa đồng nghĩa đã hóa hay tạo kết quả tốt.'],
    'bz-year-title': ['Annual pillar & ten-year cycles', 'Lưu niên và đại vận'], 'bz-glossary-title': ['Understand the Ten Gods', 'Hiểu các thập thần'],
    'bz-method-title': ['How this chart is calculated', 'Lá số này được tính thế nào?'],
    'bz-method-note': ['Year changes at the instant of Start of Spring; months change at the twelve Jie solar terms. Day and hour use your selected local clock. Luck cycles use the year stem and gender, with three days to a year and minute-based conversion. These traditional interpretations are for reflection.', 'Năm đổi đúng thời điểm Lập xuân; tháng đổi theo 12 tiết. Ngày và giờ dùng hệ giờ bạn chọn tại nơi sinh. Đại vận xét can năm và giới tính, quy đổi ba ngày thành một năm theo khoảng cách tính đến phút. Phần diễn giải thuộc hệ thống truyền thống, dùng để tham khảo.'],
    'bz-forget': ['Clear this device’s saved chart', 'Xóa lá số đã lưu trên máy này'],
    'bz-ai': ['Reading by AI', 'Luận giải bằng AI'], 'bz-ai-intro': AI_INTRO,
  }
  for (const [id, words] of Object.entries(texts)) $(id).textContent = L(...words)
  const options = (select: HTMLSelectElement, values: [string, string][]) => select.replaceChildren(...values.map(([value, label]) => new Option(label, value)))
  options(cal, [['solar', L('Gregorian', 'Dương lịch')], ['lunar', L('Vietnamese lunar', 'Âm lịch Việt Nam')]])
  options(gender, [['', L('Not given', 'Chưa nêu')], ['male', L('Male', 'Nam')], ['female', L('Female', 'Nữ')]])
  options(boundary, [['zi', L('23:00 · Zi begins', '23:00 · bắt đầu giờ Tý')], ['midnight', L('00:00 · midnight', '00:00 · nửa đêm')]])
  options(clock, [['civil', L('Local civil time', 'Giờ dân dụng tại nơi sinh')], ['solar', L('Apparent solar time', 'Giờ Mặt Trời thực')]])
  options(lm, Array.from({ length: 12 }, (_, i) => [String(i + 1), `${L('Month', 'Tháng')} ${i + 1}`]))
  for (let n = -720; n <= 840; n += 15) tz.add(new Option(tzLabel(n), String(n)))
  tz.value = '420'; view.value = String(new Date(Date.now() + 7 * 3600e3).getUTCFullYear())
  ld.setAttribute('aria-label', L('Lunar day', 'Ngày âm')); lm.setAttribute('aria-label', L('Lunar month', 'Tháng âm')); ly.setAttribute('aria-label', L('Lunar year', 'Năm âm'))
  const toggle = () => {
    const lunar = cal.value === 'lunar', solarClock = clock.value === 'solar'
    $('bz-date-field').hidden = lunar; date.disabled = lunar
    $('bz-lunar').hidden = !lunar
    for (const input of [ld, lm, ly, leap]) input.disabled = !lunar
    $('bz-longitude-field').hidden = !solarClock; longitude.disabled = !solarClock; longitude.required = solarClock
  }
  toggle(); cal.addEventListener('change', toggle); clock.addEventListener('change', toggle)
  form.addEventListener('invalid', e => { const details = (e.target as HTMLElement).closest('details'); if (details) details.open = true }, true)
  cityField(place, $<HTMLDataListElement>('bz-cities'), city => { if (city) longitude.value = String(city[2]) })

  const relationLine = (r: BaziRelation, pillars: Bazi['stable']) => {
    const label: Record<BaziRelation['kind'], string> = {
      stemUnion: L('Stem combination', 'Thiên can ngũ hợp'), branchUnion: L('Six harmonies', 'Địa chi lục hợp'), clash: L('Clash', 'Địa chi lục xung'), harm: L('Harm', 'Địa chi lục hại'), trine: L('Complete three-harmony group', 'Đủ bộ tam hợp'),
    }
    return `${label[r.kind]}: ${r.positions.map(i => `${r.kind === 'stemUnion' ? CAN[pillars[i]!.stem] : CHI[pillars[i]!.branch]} (${positions[i]})`).join(' + ')}`
  }
  const renderYear = (chart: Bazi) => {
    const y = +view.value
    if (!Number.isInteger(y) || y < 1900 || y > 2199) return
    const annual = annualPillar(y), start = baziTerms(y).find(t => t.index === 21)!.utc, end = baziTerms(y + 1).find(t => t.index === 21)!.utc
    const heading = el('div', 'bz-annual'), title = el('div')
    title.append(el('small', '', L('Annual pillar', 'Lưu niên')), el('h4', '', `${y} · ${annual.name}`), el('p', '', `${L('From Start of Spring', 'Từ Lập xuân')} ${fmt(start, chart.input.tz, true)} · ${tzLabel(chart.input.tz)}`))
    if (chart.dayMaster !== null) title.append(el('p', '', `${L('Stem relative to Day Master', 'Can so với Nhật chủ')}: ${godName(chart.dayMaster, annual.stem)}`))
    heading.append(el('span', 'bz-annual-han', annual.han), title)
    const ul = el('ul', 'bz-relation-list'), extended = [...chart.stable, annual]
    ul.append(...baziRelations(extended).filter(r => r.positions.includes(4)).map(r => el('li', '', relationLine(r, extended))))
    $('bz-annual').replaceChildren(heading, ul)
    const luck = chart.luck
    if (!luck) {
      $('bz-luck').replaceChildren(el('p', 'bz-message', L('Add a known birth time and gender to calculate the start of the ten-year cycles.', 'Bổ sung giờ sinh và giới tính để xác định tuổi khởi vận và các đại vận.')))
      return
    }
    const age = `${luck.years} ${L('years', 'năm')} ${luck.months} ${L('months', 'tháng')} ${luck.days} ${L('days', 'ngày')} ${luck.hours} ${L('hours', 'giờ')}`
    const intro = el('p', 'bz-luck-intro', `${luck.forward ? L('Forward cycles', 'Đại vận thuận') : L('Reverse cycles', 'Đại vận nghịch')} · ${L('Starts at age', 'Khởi vận lúc')} ${age}. ${L('First transition', 'Giao vận đầu')}: ${fmt(luck.start, chart.input.tz, true)}.`)
    const grid = el('ol', 'bz-cycles')
    for (const cycle of luck.cycles) {
      const active = cycle.start < end && cycle.end > start, li = el('li', active ? 'is-active' : '')
      li.title = `${fmt(cycle.start, chart.input.tz, true)} → ${fmt(cycle.end, chart.input.tz, true)}`
      li.append(el('small', '', `${new Date(cycle.start + chart.input.tz * 60e3).getUTCFullYear()}–${new Date(cycle.end + chart.input.tz * 60e3).getUTCFullYear()}`), el('b', '', cycle.pillar.name), el('span', 'bz-cycle-han', cycle.pillar.han), el('span', '', `${L('From', 'Từ')} ${fmt(cycle.start, chart.input.tz)}`))
      if (chart.dayMaster !== null) li.append(el('span', '', godName(chart.dayMaster, cycle.pillar.stem)))
      if (active) li.append(el('em', '', `${L('Overlaps', 'Có hiệu lực trong')} ${y}`))
      grid.append(li)
    }
    $('bz-luck').replaceChildren(intro, el('p', 'note keep', L('Each cycle lasts ten years from its transition. Highlighted cycles overlap the solar year selected above; a year may contain a transition.', 'Mỗi vận kéo dài mười năm từ lúc giao vận. Vận được đánh dấu có thời gian giao với năm tiết khí đang xem; một năm có thể đổi vận.')), grid)
  }
  const render = (chart: Bazi) => {
    const dm = chart.dayMaster
    $('bz-result-title').textContent = shownName ? `${L('BaZi of', 'Bát tự của')} ${shownName}` : L('Your BaZi chart', 'Lá số Bát tự của bạn')
    $('bz-birth-summary').textContent = `${chart.input.date.split('-').reverse().join('/')} · ${chart.input.time ?? L('time unknown', 'chưa rõ giờ')} · ${tzLabel(chart.input.tz)}`
    const master = $('bz-master'); master.replaceChildren()
    if (dm !== null) {
      master.dataset.element = String(Math.floor(dm / 2))
      master.append(el('span', 'bz-master-han', HAN_CAN[dm]), el('div', '', ''))
      master.lastElementChild!.append(el('small', '', L('Day Master', 'Nhật chủ')), el('h3', '', stemLabel(dm)), el('p', '', L('The day stem is the reference for the Ten Gods throughout this chart.', 'Can ngày là mốc để xác định thập thần trong toàn bộ lá số.')))
    } else {
      delete master.dataset.element
      master.append(el('h3', '', L('Day Master depends on birth time', 'Nhật chủ còn phụ thuộc giờ sinh')), el('p', '', L('The selected day convention or solar clock allows more than one day pillar. Both possibilities are shown below.', 'Theo quy ước đổi ngày hoặc hệ giờ đang chọn, ngày sinh có thể thuộc nhiều trụ ngày. Các khả năng được hiển thị bên dưới.')))
    }
    const grid = $('bz-pillars'); grid.replaceChildren()
    chart.pillars.forEach((choices, i) => {
      const card = el('article', 'bz-pillar'); card.dataset.position = String(i)
      card.append(el('h4', '', positions[i]))
      if (choices.length !== 1) {
        card.classList.add('is-uncertain')
        card.append(el('strong', 'bz-han', '？'), el('p', 'bz-pillar-name', choices.map(p => p.name).join(' / ') || L('Time unknown', 'Chưa rõ giờ')), el('small', '', L('A birth time is needed to determine this pillar.', 'Cần giờ sinh để xác định trụ này.')))
      } else {
        const p = choices[0]; card.dataset.element = String(Math.floor(p.stem / 2))
        card.append(el('strong', 'bz-han', p.han), el('p', 'bz-pillar-name', p.name), el('p', 'bz-stem-detail', `${polarity(p.stem)} ${elementName(Math.floor(p.stem / 2))} · ${L('branch', 'chi')} ${elementName(BRANCH_ELEMENT[p.branch])}`))
        card.append(el('p', 'bz-god', i === 2 ? L('Day Master', 'Nhật chủ') : dm !== null ? godName(dm, p.stem) : '—'))
        card.append(el('small', 'bz-hidden-label', L('Hidden stems', 'Tàng can')))
        for (const s of p.hidden) { const row = el('div', 'bz-hidden-stem'); row.dataset.element = String(Math.floor(s / 2)); row.append(el('b', '', CAN[s]), el('span', '', dm === null ? elementName(Math.floor(s / 2)) : godName(dm, s))); card.append(row) }
      }
      grid.append(card)
    })
    const messages: HTMLElement[] = []
    if (chart.instant === null) messages.push(el('p', '', L('No hour was assumed. Only determined pillars contribute to the element counts and relationships. Luck cycles await a birth time.', 'Không tự giả định giờ sinh. Chỉ các trụ đã xác định được tính vào thống kê ngũ hành và quan hệ. Đại vận cần thêm giờ sinh.')))
    if (chart.nearTerm) messages.push(el('p', '', `${L('Born within 15 minutes of a month boundary. Check the recorded birth minute.', 'Sinh trong vòng 15 phút quanh giao tiết. Bạn nên kiểm tra lại phút sinh đã ghi.')} ${termName(chart.previous, VI)} ${fmt(chart.previous.utc, chart.input.tz, true)} → ${termName(chart.next, VI)} ${fmt(chart.next.utc, chart.input.tz, true)}.`))
    $('bz-notices').replaceChildren(...messages); $('bz-notices').hidden = !messages.length
    const bars = $('bz-elements'); bars.replaceChildren()
    const peak = Math.max(1, ...chart.counts)
    chart.counts.forEach((n, i) => {
      const row = el('div', 'bz-element-row'); row.dataset.element = String(i)
      const track = el('span', 'bz-element-track'), bar = el('span', 'bz-element-fill'); bar.style.width = `${n / peak * 100}%`; track.append(bar); track.setAttribute('aria-hidden', 'true')
      row.append(el('span', '', elementName(i)), track, el('b', '', String(n))); bars.append(row)
    })
    $('bz-relations').replaceChildren(...(chart.relations.length ? chart.relations.map(r => el('li', '', relationLine(r, chart.stable))) : [el('li', '', L('No listed combination, clash or harm between the determined pillars.', 'Chưa có quan hệ hợp, xung, hại trong các nhóm đang xét giữa những trụ đã xác định.'))]))
    const facts = [L('The natal year is set by Start of Spring, and the month by the most recent Jie solar term.', 'Trụ năm lấy mốc Lập xuân; trụ tháng lấy tiết gần nhất đã qua.')]
    if (chart.instant !== null) facts.push(`${L('Previous term', 'Tiết trước')}: ${termName(chart.previous, VI)} ${fmt(chart.previous.utc, chart.input.tz, true)}. ${L('Next term', 'Tiết sau')}: ${termName(chart.next, VI)} ${fmt(chart.next.utc, chart.input.tz, true)}.`)
    if (chart.clock) facts.push(`${L('Clock used for day/hour', 'Giờ dùng để lập ngày/giờ')}: ${chart.clock.date.split('-').reverse().join('/')} ${chart.clock.time}${chart.input.clock === 'solar' ? ` (${L('correction', 'hiệu chỉnh')} ${chart.clock.correction >= 0 ? '+' : ''}${chart.clock.correction.toFixed(1)} ${L('minutes', 'phút')})` : ''}.`)
    facts.push(chart.input.dayBoundary === 'zi' ? L('Day changes at 23:00. The Zi hour uses the next day’s stem.', 'Trụ ngày đổi lúc 23:00. Giờ Tý dùng can ngày tiếp theo.') : L('Day changes at 00:00. The late Zi hour still uses the next day’s stem.', 'Trụ ngày đổi lúc 00:00. Giờ Tý sau 23:00 vẫn dùng can ngày tiếp theo.'))
    $('bz-method-facts').replaceChildren(...facts.map(t => el('li', '', t)))
    renderYear(chart)
    result.hidden = false; $('bz-empty').hidden = true; status.hidden = true
  }

  const showError = (text: string, target?: HTMLElement) => { error.textContent = text; error.hidden = false; target?.setAttribute('aria-invalid', 'true'); target?.focus() }
  form.onsubmit = e => {
    e.preventDefault(); result.hidden = true; shown = null
    for (const field of form.querySelectorAll('[aria-invalid]')) field.removeAttribute('aria-invalid')
    let dt = date.value
    if (cal.value === 'lunar') {
      const converted = fromLunar(+ld.value, +lm.value, +ly.value, leap.checked)
      if (!converted) { showError(L('This Vietnamese lunar date does not exist. Check the day and leap month.', 'Ngày âm lịch Việt Nam này không tồn tại. Kiểm tra ngày và tháng nhuận.'), ld); return }
      dt = `${converted[0]}-${String(converted[1]).padStart(2, '0')}-${String(converted[2]).padStart(2, '0')}`
    }
    const input = cleanBazi({ date: dt, time: time.value || null, tz: +tz.value, gender: gender.value || null, dayBoundary: boundary.value, clock: clock.value, longitude: longitude.value.trim() ? +longitude.value : null })
    if (!input || !Number.isInteger(+view.value) || +view.value < 1900 || +view.value > 2199) { showError(L('Check the birth date (1900–2099), the birth clock and the year to explore (1900–2199). Solar time requires a longitude.', 'Kiểm tra ngày sinh (1900–2099), quy ước giờ và năm xem (1900–2199). Giờ Mặt Trời cần kinh độ.'), !dt ? date : clock.value === 'solar' && !longitude.value ? longitude : view); return }
    try { shown = bazi(input) } catch { showError(L('This chart could not be calculated. Check the birth details and try again.', 'Chưa tính được lá số này. Kiểm tra thông tin sinh rồi thử lại.')); return }
    shownName = name.value.trim().slice(0, 60); error.hidden = true
    try { localStorage.setItem(KEY, JSON.stringify({ ...input, name: shownName, place: place.value.trim().slice(0, 100), view: +view.value })) } catch { /* usable without storage */ }
    render(shown); ai.sync(request())
    document.dispatchEvent(new CustomEvent('usage-complete', { detail: 'bazi' }))
    $('bz-result-title').focus({ preventScroll: true }); result.scrollIntoView({ block: 'start', behavior: 'auto' })
  }
  form.addEventListener('input', e => {
    error.hidden = true
    if (e.target === view && shown && view.validity.valid && view.value) { renderYear(shown); ai.sync(request()); return }
    if (shown) { shown = null; result.hidden = true; status.textContent = L('Birth details changed. Build the chart again to update it.', 'Thông tin sinh đã thay đổi. Lập lại lá số để cập nhật.'); status.hidden = false }
  })
  const fill = (b: Partial<BaziInput> & { name?: string; place?: string; view?: number }) => {
    cal.value = 'solar'; name.value = b.name ?? ''; date.value = b.date ?? ''; time.value = b.time ?? ''; tz.value = String(b.tz ?? 420)
    gender.value = b.gender ?? ''; boundary.value = b.dayBoundary ?? 'zi'; clock.value = b.clock ?? 'civil'; longitude.value = b.longitude == null ? '' : String(b.longitude); place.value = b.place ?? ''
    if (b.view && b.view >= 1900 && b.view <= 2199) view.value = String(b.view)
    toggle()
  }
  // The AI reading: the chart's input, the name and the year to read; the server works the chart out again.
  const request = () => shown && +view.value >= 1900 && +view.value <= 2199 ? { kind: 'bazi', name: shownName, ...shown.input, time: shown.input.time ?? '', view: +view.value } : null
  const ai = aiReadings({
    ctx: { VI, L, LOCALE }, out: 'bz-ai-out', cta: 'bz-ai-cta', btn: 'bz-ai', saved: 'bz-ai-saved', kind: 'bazi', icons: AI_ICONS, request,
    key: (b) => JSON.stringify([b.name, b.date, b.time, b.tz, b.gender, b.dayBoundary, b.clock, b.longitude, b.view]),
    label: (b) => `${b.name || L('BaZi', 'Bát tự')} · ${b.date.split('-').reverse().join('/')}${b.time ? ` ${b.time}` : ''} · ${L('year', 'năm')} ${b.view}`,
    open: (b) => {
      fill({ ...b, time: b.time || null })
      const input = cleanBazi({ date: b.date, time: b.time || null, tz: b.tz, gender: b.gender, dayBoundary: b.dayBoundary, clock: b.clock, longitude: b.longitude })
      if (!input) return
      try { shown = bazi(input) } catch { return }
      shownName = b.name ?? ''; error.hidden = true; render(shown)
    },
    examples: [['What kind of work suits my Day Master?', 'Nhật chủ của tôi hợp với công việc nào?'], ['What should I focus on this year?', 'Năm nay tôi nên tập trung vào điều gì?'], ['How do I balance the elements I lack?', 'Tôi nên cân bằng hành còn thiếu thế nào?']],
    note: ['Written by a language model from your chart, so it can be wrong. BaZi is a traditional system for reflection, not for telling the future. Kept in your account.', 'Do mô hình ngôn ngữ viết từ lá số của bạn, nên có thể sai. Bát tự là hệ thống truyền thống để suy ngẫm, không phải để đoán trước tương lai. Đã lưu trong tài khoản của bạn.'],
  })
  $('bz-example').onclick = () => { fill({ date: '2000-01-07', time: '12:00', name: L('Example chart', 'Lá số minh họa'), gender: 'male' }); form.requestSubmit() }
  $('bz-forget').onclick = () => { try { localStorage.removeItem(KEY) } catch {} fill({}); shown = null; result.hidden = true; error.hidden = true; status.hidden = true; $('bz-empty').hidden = false; date.focus() }
  $('bz-share').append(shareButton(L, () => shown && ({
    kicker: L('BaZi · Four Pillars', 'Bát tự · Tứ trụ'), title: shownName || L('My chart', 'Lá số của tôi'), sub: `${shown.input.date.split('-').reverse().join('/')} · ${shown.input.time ?? L('time unknown', 'chưa rõ giờ')} · ${tzLabel(shown.input.tz)}`,
    lines: [...shown.pillars.map((p, i) => ({ head: `${positions[i]}: ${p.map(x => x.name).join(' / ') || L('Unknown', 'Chưa rõ')}` })), { head: shown.dayMaster === null ? L('Day Master undetermined', 'Nhật chủ chưa xác định') : `${L('Day Master', 'Nhật chủ')}: ${stemLabel(shown.dayMaster)}`, text: `${shown.input.dayBoundary === 'zi' ? L('Day changes at 23:00', 'Đổi trụ ngày lúc 23:00') : L('Day changes at 00:00', 'Đổi trụ ngày lúc 00:00')} · ${shown.input.clock === 'solar' ? `${L('Apparent solar time', 'Giờ Mặt Trời thực')} · ${shown.input.longitude}°` : L('Local civil time', 'Giờ dân dụng')}` }],
  }), () => 'bat-tu'))
  const meanings = [
    ['Peers and shared identity.', 'Đồng hành, cùng tính chất với Nhật chủ.'], ['Peers of the other polarity; sharing and competition.', 'Cùng hành, khác âm dương; chia sẻ và cạnh tranh.'],
    ['What the Day Master produces, of the same polarity.', 'Nhật chủ sinh ra, cùng âm dương; biểu đạt và tạo ra giá trị.'], ['What the Day Master produces, of the other polarity.', 'Nhật chủ sinh ra, khác âm dương; biểu đạt và đổi mới.'],
    ['What the Day Master controls, of the same polarity.', 'Nhật chủ khắc, cùng âm dương; một dạng quan hệ Tài.'], ['What the Day Master controls, of the other polarity.', 'Nhật chủ khắc, khác âm dương; một dạng quan hệ Tài.'],
    ['What controls the Day Master, of the same polarity.', 'Khắc Nhật chủ, cùng âm dương; một dạng quan hệ Quan Sát.'], ['What controls the Day Master, of the other polarity.', 'Khắc Nhật chủ, khác âm dương; một dạng quan hệ Quan Sát.'],
    ['What produces the Day Master, of the same polarity.', 'Sinh Nhật chủ, cùng âm dương; một dạng quan hệ Ấn.'], ['What produces the Day Master, of the other polarity.', 'Sinh Nhật chủ, khác âm dương; một dạng quan hệ Ấn.'],
  ]
  const glossary = $('bz-glossary')
  GODS.forEach((god, i) => { const item = el('div'); item.append(el('dt', '', god[VI ? 0 : 1]), el('dd', '', L(meanings[i][0], meanings[i][1]))); glossary.append(item) })
  addEventListener('profile', e => {
    if (date.value || ld.value || ly.value) return
    const p = (e as CustomEvent<{ name: string; date: string; time?: string | null; gender?: BaziInput['gender']; lon?: number | null; place?: string | null }>).detail
    fill({ name: p.name, date: p.date, time: p.time ?? null, gender: p.gender ?? null, longitude: p.lon ?? null, place: p.place ?? '' })
  })
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (cleanBazi(saved)) fill(saved)
    else date.value = localStorage.getItem('me-birth') ?? ''
  } catch { /* first visit / unavailable storage */ }
}
