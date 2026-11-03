// The Tử Vi chart (lá số) drawn the way Vietnamese charts are laid out: twelve palaces round a centre that holds the birth
// details. The stars come from src/tuvi.ts (checked against lyso.vn); this file only lays them out.
import { AI_CALLS_PER_DAY } from '../src/ai-quota.ts'
import { tuvi, tuviDay, toVietnamTime, fromRange, HOUR_RANGES, MAJOR, ELEMENT, HUNG, CHOICES, stemBranch, palaceRelations, type TuVi, type TuViChoices } from '../src/tuvi.ts'
import { basic, BASIC_VERSION } from '../src/tuvi-basic.ts'
import { TUVI_HEADINGS } from '../src/tuvi-reading.ts'
import { feedback } from './feedback.ts'
import { toLunar, fromLunar, monthName, dayName, CAN, CHI } from '../src/lunar.ts'
import { patterns } from '../src/tuvi-patterns.ts'
import { saoChieuMenh, DIEU_TONE, tamTai, kimLau, hoangOc } from '../src/tuvi-han.ts'
import { DIEU_BODY } from '../src/cuudieu.ts'
import { aiReadings, AI_ICONS } from './ai.ts'
import { Doc, busy, domItems, snapshot } from './pdf.ts'
import { tzLabel } from './starmap.ts'
import { initTuViMachine } from './tuvi-machine.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string; login(): void }
type Person = { name: string; date: string; time: string | null; gender?: 'male' | 'female' | null }

/** Where each branch sits on the 4×4 board (row, column): Tỵ top left, round the edge clockwise; the middle is the centre. */
const CELL: [number, number][] = [[4, 3], [4, 2], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4]]
const EL_CLASS: Record<string, string> = { Kim: 'kim', Mộc: 'moc', Thủy: 'thuy', Hỏa: 'hoa', Thổ: 'tho' }
/** The stars that lead their column; the rest follow in the order they were placed. */
const FIRST = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ', 'Văn Xương', 'Văn Khúc', 'Tả Phụ', 'Hữu Bật', 'Thiên Khôi', 'Thiên Việt', 'Lộc Tồn', 'Thiên Mã',
  'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp']
const rank = (n: string) => { const i = FIRST.indexOf(n); return i < 0 ? FIRST.length : i }

export function initTuVi(ctx: Ctx) {
  const { L } = ctx
  const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T
  const box = $<HTMLDivElement>('tv-chart'), gender = $<HTMLSelectElement>('tv-gender'), from = $<HTMLSelectElement>('tv-from')
  let people: Person[] = []

  const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
  /** The stars the options put somewhere else than the default chart does, by branch. */
  let moved = new Set<string>()
  const star = (name: string, bright?: string, big = false, bold = false, b = -1) => {
    const e = el('span', `st ${EL_CLASS[ELEMENT[name]] ?? ''}${big ? ' big' : ''}${bold ? ' b' : ''}${moved.has(`${b} ${name}`) ? ' moved' : ''}`, name)
    if (bright) e.append(el('small', '', ` (${bright})`))
    return e
  }

  const pname = (c: TuVi, b: number) => { const n = c.palaces[b].name; return n === 'Phu Thê' ? (c.gender === 'female' ? 'Phu Quân' : 'Thê Thiếp') : n }
  function palace(c: TuVi, b: number) {
    const p = c.palaces[b], cell = el('div', 'tv-cell' + (b === c.menh ? ' menh' : ''))
    cell.style.gridArea = `${CELL[b][0]} / ${CELL[b][1]}`
    cell.dataset.b = String(b); cell.tabIndex = 0; cell.setAttribute('role', 'button')
    const name = pname(c, b)
    const hd = el('div', 'tv-hd')
    hd.append(el('span', 'br', `${CAN[p.stem][0]}. ${CHI[b]}`), el('b', '', name))
    if (b === c.than) hd.append(el('span', 'than', 'Thân'))
    hd.append(el('span', 'dec', String(p.decade)))
    const voids = [c.tuan.includes(b) && 'Tuần', c.triet.includes(b) && 'Triệt'].filter(Boolean).join(' · ')
    if (voids) hd.append(el('span', 'void', voids))
    const major = el('div', 'tv-major'), good = el('div', 'col'), bad = el('div', 'col'), minor = el('div', 'tv-minor')
    for (const s of p.stars.filter((s) => MAJOR.includes(s.name))) major.append(star(s.name, s.bright, true, false, b))
    if (!major.childElementCount) major.append(el('span', 'empty', L('(no major star)', 'Vô chính diệu')))
    for (const s of p.stars.filter((s) => !MAJOR.includes(s.name)).sort((a, b) => rank(a.name) - rank(b.name))) (HUNG.has(s.name) ? bad : good).append(star(s.name, s.bright, false, s.name.startsWith('Hóa '), b))
    for (const s of p.annual) (HUNG.has(s) ? bad : good).append(el('span', `st luu${moved.has(`${b} L.${s}`) ? ' moved' : ''}`, `L.${s}`))
    minor.append(good, bad)
    const ft = el('div', 'tv-ft')
    ft.append(el('span', '', `${L('year', 'năm')} ${CHI[p.year]}`), el('b', '', p.stage), el('span', '', `${L('month', 'tháng')} ${p.month}`))
    cell.append(hd, major, minor, ft)
    return cell
  }

  function centre(c: TuVi, name: string, date: string, time: string, shown: string, o: TuViChoices) {
    const [y0, m0, d0] = date.split('-').map(Number), [y, m, d] = tuviDay(y0, m0, d0, +time.slice(0, 2), o), l = toLunar(d, m, y)
    const dayStem = (l.jd + 9) % 10, hourStem = (dayStem % 5) * 2 + c.hour
    const mid = el('div', 'tv-mid'), dl = el('dl')
    const row = (k: string, ...v: string[]) => { dl.append(el('dt', '', k)); const dd = el('dd'); dd.append(...v.map((x) => el('span', '', x))); dl.append(dd) }
    if (name) row(L('Name', 'Họ tên'), name)
    row(L('Year', 'Năm'), String(y), stemBranch(c.yearStem, c.yearBranch))
    row(L('Month', 'Tháng'), `${m} · ${L('lunar', 'âm')} ${l.month}${l.leap ? L(' leap', ' nhuận') : ''}`, monthName(l))
    row(L('Day', 'Ngày'), `${d}${d !== d0 ? L(' (Tý of the next day)', ' (giờ Tý tính sang ngày sau)') : ''} · ${L('lunar', 'âm')} ${l.day}`, dayName(l.jd))
    row(L('Hour', 'Giờ'), shown, `${CAN[hourStem % 10]} ${CHI[c.hour]}`)
    row(L('Year viewed', 'Năm xem'), String(c.view), `${stemBranch((c.view + 6) % 10, (c.view + 8) % 12)} · ${c.view - l.year + 1} ${L('years (lunar)', 'tuổi')}`)
    // the almanac's reading of the year viewed, by lunar age
    const age = c.view - c.lunar.year + 1, TONE = { good: L('good', 'tốt'), bad: L('bad', 'xấu'), mixed: L('middling', 'trung') }
    if (age >= 1) {
      const dieu = saoChieuMenh(age, c.gender), tt = tamTai(c.yearBranch, (c.view + 8) % 12), kl = kimLau(age), ho = hoangOc(age)
      row(L(`Year star ${c.view}`, `Sao chiếu mệnh ${c.view}`), dieu, TONE[DIEU_TONE[dieu]], L(`= ${DIEU_BODY[dieu].name[1]}`, `= ${DIEU_BODY[dieu].name[0]}`))
      const han = [tt && L(`Tam tai, year ${tt} of 3`, `Tam tai (năm thứ ${tt})`), kl, ho && `${ho[0]} (${TONE[ho[1]]})`].filter(Boolean) as string[]
      if (han.length) row(L('Age taboos', 'Hạn tuổi'), ...han)
    }
    const yang = c.yearStem % 2 === 0
    row(L('Yin/yang', 'Âm dương'), `${yang ? 'Dương' : 'Âm'} ${c.gender === 'male' ? 'Nam' : 'Nữ'}`, c.amDuong)
    row(L('Destiny (Mệnh)', 'Mệnh'), c.napAm)
    row(L('Cục', 'Cục'), c.cucName, c.menhCuc, `Thân cư ${c.palaces[c.than].name}`)
    row(L('Mệnh lord', 'Mệnh chủ'), c.menhChu)
    row(L('Thân lord', 'Thân chủ'), c.thanChu)
    mid.append(el('canvas'), dl)
    return mid
  }

  /** Tam phương tứ chính of the palace picked (Mệnh until another is clicked): its two tam hợp palaces and the one
   *  opposite (xung chiếu) are the ones that shine on it; nhị hợp (lục hợp) is its partner. Lines across the centre, as
   *  charts draw them, and a sentence under the chart. */
  let chart: TuVi | null = null, sel = -1
  const machine = initTuViMachine(ctx, b => { sel = b; chieu() })
  function chieu() {
    const c = chart
    if (!c) return
    const b = sel < 0 ? c.menh : sel, { trine: hop, opposite: xung, pair: nhi } = palaceRelations(b)
    machine.update(c, b)
    for (const cell of box.querySelectorAll<HTMLElement>('.tv-cell')) {
      const i = +cell.dataset.b!
      cell.classList.toggle('sel', i === b); cell.classList.toggle('hop', hop.includes(i)); cell.classList.toggle('xung', i === xung)
      cell.setAttribute('aria-pressed', String(i === b))
    }
    // the lines, from where each palace meets the centre
    const mid = box.querySelector<HTMLElement>('.tv-mid')!, cv = mid.querySelector('canvas')!, r = mid.getBoundingClientRect(), dpr = devicePixelRatio || 1
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr)
    const g = cv.getContext('2d')!
    g.scale(dpr, dpr)
    const pt = (i: number): [number, number] => {
      const q = box.querySelector(`.tv-cell[data-b="${i}"]`)!.getBoundingClientRect()
      return [Math.min(Math.max(q.left + q.width / 2 - r.left, 0), r.width), Math.min(Math.max(q.top + q.height / 2 - r.top, 0), r.height)]
    }
    const line = (a: number, z: number, color: string, dash: number[]) => { g.beginPath(); g.setLineDash(dash); g.strokeStyle = color; g.moveTo(...pt(a)); g.lineTo(...pt(z)); g.stroke() }
    g.lineWidth = 1.3
    line(b, hop[0], 'rgba(255, 184, 107, 0.55)', []); line(hop[0], hop[1], 'rgba(255, 184, 107, 0.55)', []); line(hop[1], b, 'rgba(255, 184, 107, 0.55)', [])
    line(b, xung, 'rgba(130, 180, 255, 0.6)', [5, 4])
    // the sentence
    const at = (i: number) => {
      const majors = c.palaces[i].stars.filter((s) => MAJOR.includes(s.name)).map((s) => s.name + (s.bright ? ` (${s.bright})` : ''))
      return `${pname(c, i)} (${CHI[i]}${majors.length ? ': ' + majors.join(', ') : L(': no major star', ': vô chính diệu')})`
    }
    const out = $('tv-chieu'), bb = (t: string, cls = '') => el('b', cls, t)
    out.replaceChildren(bb(L(`${pname(c, b)} (${CHI[b]})`, `Cung ${pname(c, b)} (${CHI[b]})`)), L(' is shone on by ', ' được chiếu bởi: '),
      L('tam hợp ', 'tam hợp '), bb(at(hop[0])), L(' and ', ' và '), bb(at(hop[1])), L('; xung chiếu ', '; xung chiếu '), bb(at(xung), 'x'),
      L('. Nhị hợp: ', '. Nhị hợp: '), at(nhi), '.', el('span', 'hint', L(' Click a palace to see its own.', ' Bấm vào một cung để xem cung đó.')))
  }
  /** The patterns (cách cục) of Mệnh; pointing at one lights up its palaces. */
  function cach(c: TuVi) {
    const pats = patterns(c), out = $('tv-cach'), ul = el('ul')
    const light = (at: number[]) => { for (const cell of box.querySelectorAll<HTMLElement>('.tv-cell')) cell.classList.toggle('pat', at.includes(+cell.dataset.b!)) }
    for (const p of pats) {
      const li = el('li', p.tone)
      li.tabIndex = 0
      li.append(el('b', '', p.name), L(p.en, p.vi))
      li.onmouseenter = li.onfocus = () => light(p.at)
      li.onmouseleave = li.onblur = () => light([])
      ul.append(li)
    }
    if (!pats.length) ul.append(el('li', '', L('None of the patterns looked for.', 'Không có cách nào trong số các cách được xét.')))
    const TONES = L(' · green: counted good, red: counted bad, gold: depends on brightness and company', ' · xanh: sách xếp tốt, đỏ: xấu, vàng: tùy độ sáng và sao đi kèm')
    out.replaceChildren(el('h3', '', L('Patterns (cách cục) of Mệnh', 'Cách cục của Mệnh') + TONES), ul)
  }
  const pick = (t: EventTarget | null) => {
    const cell = (t as HTMLElement).closest<HTMLElement>('.tv-cell')
    if (!cell) return
    const b = +cell.dataset.b!
    sel = sel === b ? -1 : b; chieu()
  }
  box.addEventListener('click', (e) => pick(e.target))
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e.target) } })
  new ResizeObserver(() => chieu()).observe(box)

  /** Lunar input: the day, month (leap or not) and year; the solar date field stays the one the chart is set from. */
  const cal = $<HTMLSelectElement>('tv-cal'), ll = $('tv-ll')
  const fromDate = () => { // the lunar fields, from the solar date
    const v = $('tv-date').value
    if (!v || !$('tv-date').validity.valid) return
    const [y, m, d] = v.split('-').map(Number), l = toLunar(d, m, y)
    $('tv-ld').value = String(l.day); $<HTMLSelectElement>('tv-lm').value = String(l.month); $('tv-ly').value = String(l.year); ll.checked = l.leap
    $('tv-solar').textContent = L(`= ${d}/${m}/${y} (solar)`, `= ${d}/${m}/${y} dương lịch`); $('tv-solar').className = ''
  }
  const toDate = () => { // the solar date, from the lunar fields
    const d = +$('tv-ld').value, m = +$<HTMLSelectElement>('tv-lm').value, y = +$('tv-ly').value, out = $('tv-solar')
    const r = d && y >= 1900 && y <= 2099 ? fromLunar(d, m, y, ll.checked) : null
    $('tv-date').value = r ? `${r[0]}-${String(r[1]).padStart(2, '0')}-${String(r[2]).padStart(2, '0')}` : ''
    out.className = r || !d || !y ? '' : 'bad'
    out.textContent = r ? L(`= ${r[2]}/${r[1]}/${r[0]} (solar)`, `= ${r[2]}/${r[1]}/${r[0]} dương lịch`)
      : d && y ? (ll.checked ? L(`${y} has no leap month ${m}, or it has no day ${d}.`, `Năm ${y} không có tháng ${m} nhuận, hoặc tháng này không có ngày ${d}.`) : L(`Month ${m} of ${y} has no day ${d}.`, `Tháng ${m} năm ${y} không có ngày ${d}.`)) : ''
    redraw()
  }
  const showCal = () => { const lunar = cal.value === 'lunar'; $('tv-lunar').hidden = !lunar; $('tv-date-f').hidden = lunar; if (lunar) fromDate() }
  const setDate = (v: string) => { $('tv-date').value = v; if (cal.value === 'lunar') fromDate() }

  /** The birth as the chart takes it: the date and time in Vietnam time (UTC+7), from the clock time where it happened. */
  const tz = $<HTMLSelectElement>('tv-tz'), mode = $<HTMLSelectElement>('tv-mode'), range = $<HTMLSelectElement>('tv-range'), need = $('tv-need'), hr = $('tv-hr')
  const hh = (n: number) => `${String(n).padStart(2, '0')}:00`
  /** A range's words: its hours where the birth was, Tý's two halves said as the start and end of the date given; the
   *  branch only when that clock is Vietnam's (elsewhere the branch is known once the range is converted). */
  const span = ([a, b]: [number, number], off: number) => L(`${hh(a)} to before ${hh(b)}`, `${hh(a)} đến trước ${hh(b)}`)
    + (a === 0 ? L(', start of the date given', ', đầu ngày đã chọn') : a === 23 ? L(', end of the date given', ', cuối ngày đã chọn') : '')
    + (off === 420 ? ` (${L('hour', 'giờ')} ${CHI[Math.floor((a + 1) / 2) % 12]})` : '')
  const ranges = () => { const v = range.value; range.replaceChildren(...HOUR_RANGES.map((r, i) => new Option(span(r, +tz.value), String(i)))); range.value = v || '5' }
  /** The birth as the chart takes it: the date and time in Vietnam time (UTC+7), from the clock time where it happened,
   *  or from a range of hours when the whole range is one chart; null (and why, under the form) when there is none. */
  const params = (): { name: string; date: string; time: string; shown: string; at?: { date: string; from: number; tz: number } } | null => {
    const date = $('tv-date').value, time = $('tv-time').value, off = +tz.value, m = mode.value, name = $('tv-name').value.trim()
    $('tv-time-f').hidden = m !== 'exact'; $('tv-range-f').hidden = m !== 'range'
    $('tv-vn').hidden = hr.hidden = true
    const error = $('tv-birth-error')
    error.hidden = true; error.textContent = ''
    for (const id of ['tv-date', 'tv-time']) $(id).removeAttribute('aria-invalid')
    need.textContent = L('Enter the date and time of birth to set up the chart.', 'Nhập ngày và giờ sinh để lập lá số.')
    const dateField = $('tv-date'), timeField = $('tv-time')
    if ((date && !dateField.validity.valid) || dateField.validity.badInput) {
      error.textContent = L('Enter a valid birth date from 1900 to 2099.', 'Nhập ngày sinh hợp lệ từ năm 1900 đến 2099.')
      error.hidden = false; dateField.setAttribute('aria-invalid', 'true'); return null
    }
    if (m === 'exact' && ((time && !timeField.validity.valid) || timeField.validity.badInput)) {
      error.textContent = L('Enter a valid birth time from 00:00 to 23:59.', 'Nhập giờ sinh hợp lệ từ 00:00 đến 23:59.')
      error.hidden = false; timeField.setAttribute('aria-invalid', 'true'); return null
    }
    if (m === 'none') {
      const go = el('a', '', L('See Your year →', 'Xem Vận hạn năm →')) as HTMLAnchorElement
      go.href = '#year'
      need.replaceChildren(L('A Tử Vi chart needs the hour of birth. ', 'Lá số Tử Vi cần giờ sinh. '), go,
        L(' needs only the date; it is a different reading and doesn’t stand in for the chart.', ' Phần này chỉ cần ngày sinh; đây là nội dung khác và không thay cho lá số.'))
      return null
    }
    if (!date) return null
    if (m === 'range') {
      const r = HOUR_RANGES[+range.value], f = fromRange(date, r[0], r[1], off, choices()), where = off === 420 ? '' : ` (${tzLabel(off)})`
      if (!f.ok) {
        need.textContent = L(`${hh(r[0])}–${hh(r[1])}${where} is ${f.vn[0]} to ${f.vn[1]} in Vietnam, which falls in ${f.days ? 'two chart days' : `two hours (${CHI[f.chi[0]]} and ${CHI[f.chi[1]]})`}. Give the exact time to set up the chart.`,
          `${hh(r[0])}–${hh(r[1])}${where} là ${f.vn[0]} đến ${f.vn[1]} giờ Việt Nam, rơi vào ${f.days ? 'hai ngày tính lá số khác nhau' : `hai giờ (${CHI[f.chi[0]]} và ${CHI[f.chi[1]]})`}. Chọn giờ cụ thể để lập lá số.`)
        return null
      }
      hr.hidden = false
      hr.textContent = L(`Range is enough: the chart needs only the hour's branch (${CHI[f.chi]}).`, `Khoảng này đủ: lá số chỉ cần giờ chi (${CHI[f.chi]}).`)
        + (off === 420 ? '' : L(` In Vietnam time that is ${f.date.split('-').reverse().join('/')}.`, ` Theo giờ Việt Nam là ngày ${f.date.split('-').reverse().join('/')}.`))
      return { name, date: f.date, time: f.time, shown: `${hh(r[0])}–${hh(r[1])}`, at: { date, from: r[0], tz: off } }
    }
    if (!time) return null
    const [vd, vt] = toVietnamTime(date, time, off)
    $('tv-vn').hidden = off === 420
    if (off !== 420) $('tv-vn').textContent = L(`${time} ${tzLabel(off)} on ${date.split('-').reverse().join('/')} is ${vt} on ${vd.split('-').reverse().join('/')} in Vietnam (UTC+7), which the chart is set up in.`,
      `${time} ngày ${date.split('-').reverse().join('/')} (${tzLabel(off)}) là ${vt} ngày ${vd.split('-').reverse().join('/')} giờ Việt Nam (UTC+7); lá số lập theo giờ này.`)
    return { name, date: vd, time: vt, shown: vt }
  }
  /** The basic overview (Vietnamese texts only): up to three points with their grounds, before any AI or signing in. */
  const basicBox = $<HTMLDetailsElement>('tv-basic')
  function renderBasic(c: TuVi) {
    const b = ctx.VI ? basic(c) : null
    basicBox.hidden = !b
    if (!b) return
    const summary = el('summary', '', 'Tổng quan cơ bản'), content = el('div', 'tv-basic-content'), list = el('div', 'tv-points')
    summary.id = 'tv-basic-h'
    for (const p of b.points) {
      const it = el('article', 'tv-point'), why = el('details'), sum = el('summary', '', 'Căn cứ')
      why.append(sum, el('p', '', p.why))
      it.append(el('h4', '', p.title), el('p', '', p.text), why, feedback(L, BASIC_VERSION, 't3', p.part))
      list.append(it)
    }
    if (!b.points.length) list.append(el('p', 'note keep', 'Chưa có tổng quan cơ bản cho tổ hợp này. Lá số đầy đủ ở dưới, và phần đọc sâu bằng AI vẫn dùng được sau khi đăng nhập.'))
    content.append(el('p', 'tv-basic-head', b.head), list, el('p', 'note', 'Viết sẵn, không phải AI. Tử Vi không có cơ sở khoa học.'))
    basicBox.replaceChildren(summary, content)
  }
  function redraw() {
    const p = params()
    const pdf = $<HTMLButtonElement>('tv-pdf')
    pdf.dataset.exportReady = String(!!p); pdf.disabled = !p || pdf.getAttribute('aria-busy') === 'true'
    need.hidden = !!p; box.hidden = $('tv-scroll').hidden = !p; $('tv-traditional-head').hidden = !p; $('tv-explore').hidden = !p; $('tv-read').hidden = !p; $('tv-chieu').hidden = !p; $('tv-cach').hidden = !p
    if (!p) { chart = null; basicBox.hidden = true; machine.clear(); ai.sync(null); return }
    const [y, m, d] = p.date.split('-').map(Number), [hh] = p.time.split(':').map(Number)
    const view = +$('tv-view').value || new Date().getFullYear()
    const g = gender.value === 'female' ? 'female' : 'male', o = choices(), c = tuvi(y, m, d, hh, g, { ...o, view })
    // what the options change: every star (and annual star) not where the default chart has it
    const where = (t: TuVi) => new Set(t.palaces.flatMap((p, b) => [...p.stars.map((s) => `${b} ${s.name}`), ...p.annual.map((s) => `${b} L.${s}`)]))
    const base = where(tuvi(y, m, d, hh, g, { view }))
    moved = new Set([...where(c)].filter((k) => !base.has(k)))
    box.replaceChildren(...c.palaces.map((_, b) => palace(c, b)), centre(c, p.name, p.date, p.time, p.shown, o))
    chart = c; chieu(); cach(c); renderBasic(c)
    const n = new Set([...moved].map((k) => k.split(' ').slice(1).join(' '))).size
    $('tv-school').textContent = Object.keys(o).length ? L(`changed: ${n} star${n === 1 ? '' : 's'} moved for this chart (dashed)`, `đã đổi: lá số này có ${n} sao đổi chỗ (viền nét đứt)`) : L('as Thái Thứ Lang and Lyso', 'theo Thái Thứ Lang, như Lyso')
    ai.sync(request())
  }
  /** The options away from the default (Thái Thứ Lang), from their selects. */
  const optSel = [...document.querySelectorAll<HTMLSelectElement>('#tv-opts select')]
  const choices = (): TuViChoices => Object.fromEntries(optSel.filter((e) => e.selectedIndex > 0).map((e) => [e.dataset.opt, e.value]))
  const setChoices = (o: TuViChoices = {}) => { for (const e of optSel) e.value = (o as Record<string, string>)[e.dataset.opt!] ?? e.options[0].value }
  /** The chart on screen, as the server takes it for a reading (it sets the chart up again from these). */
  const request = () => {
    const p = params(), o = choices()
    return p && { kind: 'tuvi', name: p.name || L('Tử Vi chart', 'Lá số Tử Vi'), date: p.date, time: p.time, gender: gender.value === 'female' ? 'female' : 'male', view: +$('tv-view').value || new Date().getFullYear(), ...(Object.keys(o).length && { opts: o }), ...(p.at && { at: p.at }) }
  }
  const ai = aiReadings({
    ctx, out: 'tv-ai-out', cta: 'tv-ai-cta', btn: 'tv-ai', saved: 'tv-ai-saved', kind: 'tuvi', icons: AI_ICONS, request,
    key: (b) => `${b.date} ${b.time} ${b.gender} ${b.view} ${JSON.stringify(b.opts ?? {})}`,
    label: (b) => `${b.name} · ${b.at ? `${b.at.date.split('-').reverse().join('/')} ${hh(b.at.from)}–${hh(HOUR_RANGES.find(([a]) => a === b.at.from)?.[1] ?? b.at.from)}` : `${b.date.split('-').reverse().join('/')} ${b.time}`} · ${b.gender === 'female' ? L('female', 'nữ') : L('male', 'nam')} · ${L('year', 'năm xem')} ${b.view}`,
    open: (b) => {
      // as it was entered: a range of hours with its date and time zone where the birth was, else the time (Vietnam time)
      $('tv-name').value = b.name; gender.value = b.gender; $('tv-view').value = String(b.view); setChoices(b.opts)
      if (b.at) { mode.value = 'range'; tz.value = String(b.at.tz); ranges(); range.value = String(HOUR_RANGES.findIndex(([a]) => a === b.at.from)); setDate(b.at.date) }
      else { mode.value = 'exact'; tz.value = '420'; ranges(); setDate(b.date); $('tv-time').value = b.time }
      redraw(); $('tv-read').scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
    parts: TUVI_HEADINGS,
    rate: (r, i) => feedback(L, 'ai-v1', 'ai', TUVI_HEADINGS.vi[i], String(r.id)),
    login: () => ctx.login(),
    examples: [['What should I watch for in the year viewed?', 'Năm xem tôi nên lưu ý điều gì?'], ['Which line of work suits me?', 'Tôi hợp với nghề nghiệp nào?'], ['What does my Phu Thê palace say?', 'Cung Phu Thê của tôi nói gì?']],
    note: ['Written by a language model from the chart above (it is sent only the stars, not the name), so it can be wrong or contradict itself. Kept in your account.', 'Do mô hình ngôn ngữ viết từ lá số ở trên (chỉ gửi vị trí các sao, không gửi tên), nên có thể sai hoặc mâu thuẫn. Đã lưu trong tài khoản của bạn.'],
  })

  gender.replaceChildren(new Option(L('Male', 'Nam'), 'male'), new Option(L('Female', 'Nữ'), 'female'))
  $('tv-view').value = String(new Date().getFullYear())
  for (let m = -720; m <= 840; m += 15) tz.add(new Option(m === 420 ? L('UTC+7 (Vietnam)', 'UTC+7 (Việt Nam)') : m === 480 ? L('UTC+8 (also Saigon 1960–1975)', 'UTC+8 (cả Sài Gòn 1960–1975)') : tzLabel(m), String(m)))
  tz.value = '420'
  tz.addEventListener('input', () => { ranges(); redraw() })
  mode.replaceChildren(new Option(L('I know the time', 'Biết giờ cụ thể'), 'exact'), new Option(L('I know roughly (a 2-hour range)', 'Biết khoảng giờ'), 'range'), new Option(L('I don’t know', 'Không biết giờ'), 'none'))
  ranges()
  mode.addEventListener('input', redraw); range.addEventListener('input', redraw)
  /** Each option's choices as CHOICES lists them, the default first. */
  const OPT_LABEL: Record<keyof typeof CHOICES, [string, string][]> = {
    nhamKhoa: [['Tả Phụ (Thái Thứ Lang)', 'Tả Phụ (Thái Thứ Lang)'], ['Thiên Phủ', 'Thiên Phủ']],
    canhKhoa: [['Dương Vũ Âm Đồng (Thái Thứ Lang)', 'Dương Vũ Âm Đồng (Thái Thứ Lang)'], ['Dương Vũ Đồng Âm', 'Dương Vũ Đồng Âm'], ['Dương Vũ Phủ Đồng (Trung Châu)', 'Dương Vũ Phủ Đồng (Trung Châu)']],
    ty: [['Tý of the next day (Lyso)', 'Tý của ngày hôm sau (Lyso)'], ['Tý of that day', 'Tý của ngày đó']],
    leap: [['as the month it repeats (Lyso)', 'như tháng thường cùng số (Lyso)'], ['as the next month', 'như tháng sau']],
  }
  for (const e of optSel) {
    const k = e.dataset.opt as keyof typeof CHOICES
    e.replaceChildren(...CHOICES[k].map((v, i) => new Option(L(...OPT_LABEL[k][i]), v)))
  }
  try { setChoices(JSON.parse(localStorage.getItem('tv-opts') ?? '{}')) } catch { /* private window: the defaults */ }
  for (const e of optSel) e.addEventListener('change', () => { try { localStorage.setItem('tv-opts', JSON.stringify(choices())) } catch { /* not kept */ } redraw() })
  for (const id of ['tv-name', 'tv-date', 'tv-time', 'tv-gender', 'tv-view']) $(id).addEventListener('input', redraw)
  cal.replaceChildren(new Option(L('Solar (Gregorian)', 'Dương lịch'), 'solar'), new Option(L('Lunar', 'Âm lịch'), 'lunar'))
  $('tv-lm').replaceChildren(...[...Array(12)].map((_, i) => new Option(L(`month ${i + 1}`, `tháng ${i + 1}`), String(i + 1))))
  cal.onchange = showCal
  for (const id of ['tv-ld', 'tv-lm', 'tv-ly', 'tv-ll']) $(id).addEventListener('input', toDate)
  const use = (b: Person) => {
    tz.value = '420'; ranges(); $('tv-name').value = b.name; setDate(b.date); $('tv-time').value = b.time ?? ''
    if (b.time) mode.value = 'exact'
    if (b.gender) gender.value = b.gender
    redraw()
  }
  from.onchange = () => { const b = people[+from.value]; from.value = ''; if (b) use(b) }
  // the account's profile is where the chart starts
  addEventListener('profile', (e) => { if (!restored) use((e as CustomEvent<Person>).detail) })

  $('t-tv').textContent = L('Tử Vi chart', 'Lá số Tử Vi')
  $('tv-traditional-title').textContent = L('Traditional chart', 'Lá số truyền thống')
  $('tv-expand').dataset.chartTitle = L('Traditional Tử Vi chart', 'Lá số Tử Vi truyền thống')
  $('tv-explore-title').textContent = L('Explore the palaces', 'Khám phá cung')
  $('tv-scroll-hint').textContent = L('Scroll sideways to see all twelve palaces, or choose View larger.', 'Vuốt ngang để xem đủ 12 cung, hoặc chọn Xem lớn.')
  $('tv-lead').textContent = L('Twelve palaces, a quick overview, and an AI reading in depth (sign in).', 'Lá số 12 cung, tổng quan nhanh, và luận giải sâu bằng AI (cần đăng nhập).')
  $('t-tv-note').textContent = L('The chart of Tử Vi đẩu số, placed by the rules of the Vietnamese books (Thái Thứ Lang) from the lunar date and hour of birth in Vietnam time (UTC+7; a birth abroad is converted from its time zone); a leap month counts as the month it repeats (see the options). Checked star by star against charts from lyso.vn. Like astrology, it has no scientific basis.',
    'Lá số Tử Vi đẩu số, an sao theo sách Việt (Thái Thứ Lang) từ ngày giờ sinh âm lịch theo giờ Việt Nam (UTC+7; sinh ở nước ngoài thì đổi từ múi giờ nơi sinh); tháng nhuận tính như tháng thường cùng số (đổi được trong tùy chọn an sao). Đã đối chiếu từng sao với lá số của lyso.vn. Cũng như chiêm tinh, Tử Vi không có cơ sở khoa học.')
  for (const [id, en, vi] of [['l-tv-from', 'From a birthday', 'Lấy từ ngày sinh'], ['l-tv-name', 'Name', 'Họ tên'], ['l-tv-cal', 'Calendar', 'Lịch'], ['l-tv-date', 'Date of birth', 'Ngày sinh (dương lịch)'], ['l-tv-lunar', 'Lunar date of birth (day, month, year)', 'Ngày sinh âm lịch (ngày, tháng, năm)'], ['l-tv-ll', 'leap month', 'tháng nhuận'], ['l-tv-mode', 'Time of birth', 'Giờ sinh'], ['l-tv-time', 'Time (where born)', 'Giờ (tại nơi sinh)'], ['l-tv-range', 'Range (where born)', 'Khoảng giờ (tại nơi sinh)'], ['t-tv-how', 'How the chart is set up', 'Cách lập lá số'], ['l-tv-tz', 'Time zone there', 'Múi giờ nơi sinh'], ['l-tv-gender', 'Gender', 'Giới tính'], ['l-tv-view', 'Year to view', 'Năm xem'], ['t-tv-pdf', 'Download PDF', 'Tải PDF'],
    ['t-tv-opts', 'Where the books differ', 'Tùy chọn an sao'], ['l-tv-nham', 'Nhâm years: Hóa Khoa', 'Năm Nhâm: Hóa Khoa'], ['l-tv-canh', 'Canh years: Tứ Hóa', 'Năm Canh: Tứ Hóa'],
    ['l-tv-ty', 'Born 23:00–23:59', 'Sinh 23:00–23:59'], ['l-tv-leap', 'Leap month counts', 'Tháng nhuận tính']]) $(id).textContent = L(en, vi)
  $('tv-opts-note').textContent = L('The books agree on almost every star; these are the places they don’t. The defaults are Thái Thứ Lang’s, which Lyso and most Vietnamese charts use. A star an option moves is dashed; the AI reading uses the chart as set here.',
    'Các sách thống nhất gần hết cách an sao; đây là những chỗ còn khác nhau. Mặc định theo Thái Thứ Lang, như Lyso và phần lớn lá số Việt Nam. Sao bị đổi chỗ so với mặc định có viền nét đứt; luận giải AI dùng đúng lá số đang chọn ở đây.')
  $('tv-ai').textContent = L('Full reading by AI', 'Luận giải chi tiết bằng AI')
  $('tv-ai-intro').textContent = L(`An AI reading of this chart in five parts, kept in your account (sign in; ${AI_CALLS_PER_DAY} free AI calls per day shared by all features, including follow-up questions; resets at 00:00 Vietnam time).`, `AI viết 5 phần từ lá số này, lưu trong tài khoản (cần đăng nhập; ${AI_CALLS_PER_DAY} lượt AI miễn phí mỗi ngày dùng chung mọi chức năng, kể cả hỏi thêm; cấp lại lúc 00:00 giờ Việt Nam).`)
  $('tv-need').textContent = L('Enter the date and time of birth to set up the chart.', 'Nhập ngày và giờ sinh để lập lá số.')
  $('tv-legend').textContent = L('Brightness: M miếu (strongest), V vượng, Đ đắc, B bình, H hãm (weakest). Colours: the star’s element (metal, wood, water, fire, earth). L. marks the annual stars of the year viewed; each palace’s foot gives the year of its tiểu hạn, its Tràng Sinh stage and its month in the year viewed; the number top right is the age its ten-year period (đại hạn) starts.',
    'Độ sáng: M miếu, V vượng, Đ đắc, B bình, H hãm. Màu chữ theo ngũ hành của sao: Kim, Mộc, Thủy, Hỏa, Thổ. Sao có chữ L. là sao lưu của năm xem; chân mỗi cung ghi năm tiểu hạn, vòng Tràng Sinh và tháng lưu của năm xem; số ở góc trên bên phải là tuổi bắt đầu đại hạn.')

  /** PDF, made here and downloaded (lich/pdf.ts): the chart as the page shows it, the legend, then the AI reading. */
  const pdfBtn = $<HTMLButtonElement>('tv-pdf')
  pdfBtn.onclick = async () => {
    const p = params()
    if (!p) return
    await busy(pdfBtn, L('Making the PDF…', 'Đang tạo PDF…'), L('Downloaded', 'Đã tải xong'), async () => {
      const shownAi = ai.shown()
      const doc = await Doc.make(L(`Atlas Calendar · calendar.antrosphere.space — placed by the Vietnamese books’ rules; Tử Vi has no scientific basis.${shownAi ? ' The AI reading can be wrong.' : ''}`,
        `Atlas Calendar · calendar.antrosphere.space — an sao theo sách Việt; Tử Vi không có cơ sở khoa học.${shownAi ? ' Phần luận giải AI có thể sai.' : ''}`))
      doc.header('Atlas Calendar', L('Tử Vi chart', 'Lá số Tử Vi') + (p.name ? ` · ${p.name}` : ''), '')
      doc.add({ image: snapshot(box, 2.4) })
      const ch = $('tv-chieu').cloneNode(true) as HTMLElement
      ch.querySelector('.hint')?.remove()
      doc.add({ note: ch.textContent ?? '' })
      const pats = chart ? patterns(chart).map((x) => `${x.name}: ${L(x.en, x.vi)}`) : []
      if (pats.length) doc.add({ note: L('Patterns of Mệnh — ', 'Cách cục của Mệnh — ') + pats.join(' ') })
      doc.add({ note: $('tv-legend').textContent ?? '' })
      if (shownAi) { doc.page(); domItems($('tv-ai-out')).forEach((it) => doc.add(it)) }
      await doc.save(['La so Tu Vi', p.name].filter(Boolean).join(' - '))
    })
  }
  /** Through signing in: what was entered is kept in this tab (sessionStorage) and put back once, on the way back, without
   *  asking the AI for anything. */
  const DRAFT = 'tv-draft', KEPT = ['tv-name', 'tv-cal', 'tv-date', 'tv-mode', 'tv-time', 'tv-tz', 'tv-range', 'tv-gender', 'tv-view']
  addEventListener('sign-in', () => {
    if (!$('tv-date').value) return
    try { sessionStorage.setItem(DRAFT, JSON.stringify({ f: Object.fromEntries(KEPT.map((id) => [id, $(id).value])), opts: choices() })) } catch { /* not kept */ }
  })
  let restored = false
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null') as { f: Record<string, string>; opts: TuViChoices } | null
    sessionStorage.removeItem(DRAFT)
    if (d) {
      for (const id of KEPT) { if (d.f[id] != null) $(id).value = d.f[id]; if (id === 'tv-tz') ranges() }
      setChoices(d.opts); showCal(); restored = true
      setTimeout(() => $('tv-read').scrollIntoView({ behavior: 'smooth', block: 'center' }), 400)
    }
  } catch { /* nothing kept */ }
  redraw()

  return {
    /** Signed in or not: signed out, the AI button signs in first (what was entered is kept). */
    account(on: boolean) {
      if (on) return
      $('tv-ai-intro').textContent = L('Sign in to read the AI reading and keep it. What you entered is kept.',
        'Đăng nhập để đọc luận giải AI và lưu bài. Thông tin vừa nhập được giữ lại.')
      const b = $<HTMLButtonElement>('tv-ai')
      b.textContent = L('Sign in to read in depth', 'Đăng nhập để đọc sâu'); b.onclick = () => ctx.login()
      $('tv-ai-saved').hidden = true
    },
    people(list: Person[]) {
      people = list
      from.replaceChildren(new Option(L('Choose someone…', 'Chọn một người…'), ''), ...list.map((b, i) => new Option(`${b.name || L('The date above', 'Ngày vừa nhập ở trên')} · ${b.date.split('-').reverse().join('/')}${b.time ? ' ' + b.time : ''}`, String(i))))
      $('tv-from-f').hidden = !list.length
    },
  }
}
