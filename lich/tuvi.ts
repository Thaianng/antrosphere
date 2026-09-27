// The Tử Vi chart (lá số) drawn the way Vietnamese charts are laid out: twelve palaces round a centre that holds the birth
// details. The stars come from src/tuvi.ts (checked against lyso.vn); this file only lays them out.
import { tuvi, tuviDay, MAJOR, ELEMENT, HUNG, CHOICES, stemBranch, type TuVi, type TuViChoices } from '../src/tuvi.ts'
import { toLunar, monthName, dayName, CAN, CHI } from '../src/lunar.ts'
import { aiReadings, AI_ICONS } from './ai.ts'
import { Doc, domItems, snapshot } from './pdf.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
type Person = { name: string; date: string; time: string | null }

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

  function palace(c: TuVi, b: number) {
    const p = c.palaces[b], cell = el('div', 'tv-cell' + (b === c.menh ? ' menh' : ''))
    cell.style.gridArea = `${CELL[b][0]} / ${CELL[b][1]}`
    const name = p.name === 'Phu Thê' ? (c.gender === 'female' ? 'Phu Quân' : 'Thê Thiếp') : p.name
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

  function centre(c: TuVi, name: string, date: string, time: string, o: TuViChoices) {
    const [y0, m0, d0] = date.split('-').map(Number), [y, m, d] = tuviDay(y0, m0, d0, +time.slice(0, 2), o), l = toLunar(d, m, y)
    const dayStem = (l.jd + 9) % 10, hourStem = (dayStem % 5) * 2 + c.hour
    const mid = el('div', 'tv-mid'), dl = el('dl')
    const row = (k: string, ...v: string[]) => { dl.append(el('dt', '', k)); const dd = el('dd'); dd.append(...v.map((x) => el('span', '', x))); dl.append(dd) }
    if (name) row(L('Name', 'Họ tên'), name)
    row(L('Year', 'Năm'), String(y), stemBranch(c.yearStem, c.yearBranch))
    row(L('Month', 'Tháng'), `${m} · ${L('lunar', 'âm')} ${l.month}${l.leap ? L(' leap', ' nhuận') : ''}`, monthName(l))
    row(L('Day', 'Ngày'), `${d}${d !== d0 ? L(' (Tý of the next day)', ' (giờ Tý tính sang ngày sau)') : ''} · ${L('lunar', 'âm')} ${l.day}`, dayName(l.jd))
    row(L('Hour', 'Giờ'), time, `${CAN[hourStem % 10]} ${CHI[c.hour]}`)
    row(L('Year viewed', 'Năm xem'), String(c.view), `${stemBranch((c.view + 6) % 10, (c.view + 8) % 12)} · ${c.view - l.year + 1} ${L('years (lunar)', 'tuổi')}`)
    const yang = c.yearStem % 2 === 0
    row(L('Yin/yang', 'Âm dương'), `${yang ? 'Dương' : 'Âm'} ${c.gender === 'male' ? 'Nam' : 'Nữ'}`, c.amDuong)
    row(L('Destiny (Mệnh)', 'Mệnh'), c.napAm)
    row(L('Cục', 'Cục'), c.cucName, c.menhCuc, `Thân cư ${c.palaces[c.than].name}`)
    row(L('Mệnh lord', 'Mệnh chủ'), c.menhChu)
    row(L('Thân lord', 'Thân chủ'), c.thanChu)
    mid.append(dl)
    return mid
  }

  const params = () => {
    const date = $('tv-date').value, time = $('tv-time').value
    return date && time ? { name: $('tv-name').value.trim(), date, time } : null
  }
  function redraw() {
    const p = params()
    $('tv-need').hidden = !!p; box.hidden = !p; $('tv-read').hidden = !p
    if (!p) return
    const [y, m, d] = p.date.split('-').map(Number), [hh] = p.time.split(':').map(Number)
    const view = +$('tv-view').value || new Date().getFullYear()
    const g = gender.value === 'female' ? 'female' : 'male', o = choices(), c = tuvi(y, m, d, hh, g, { ...o, view })
    // what the options change: every star (and annual star) not where the default chart has it
    const where = (t: TuVi) => new Set(t.palaces.flatMap((p, b) => [...p.stars.map((s) => `${b} ${s.name}`), ...p.annual.map((s) => `${b} L.${s}`)]))
    const base = where(tuvi(y, m, d, hh, g, { view }))
    moved = new Set([...where(c)].filter((k) => !base.has(k)))
    box.replaceChildren(...c.palaces.map((_, b) => palace(c, b)), centre(c, p.name, p.date, p.time, o))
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
    return p && { kind: 'tuvi', name: p.name || L('Tử Vi chart', 'Lá số Tử Vi'), date: p.date, time: p.time, gender: gender.value === 'female' ? 'female' : 'male', view: +$('tv-view').value || new Date().getFullYear(), ...(Object.keys(o).length && { opts: o }) }
  }
  const ai = aiReadings({
    ctx, out: 'tv-ai-out', cta: 'tv-ai-cta', btn: 'tv-ai', saved: 'tv-ai-saved', kind: 'tuvi', icons: AI_ICONS, request,
    key: (b) => `${b.date} ${b.time} ${b.gender} ${b.view} ${JSON.stringify(b.opts ?? {})}`,
    label: (b) => `${b.name} · ${b.date.split('-').reverse().join('/')} ${b.time} · ${b.gender === 'female' ? L('female', 'nữ') : L('male', 'nam')} · ${L('year', 'năm xem')} ${b.view}`,
    open: (b) => {
      $('tv-name').value = b.name; $('tv-date').value = b.date; $('tv-time').value = b.time; gender.value = b.gender; $('tv-view').value = String(b.view); setChoices(b.opts)
      redraw(); $('tv-read').scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
    note: ['Written by a language model from the chart above (it is sent only the stars, not the name), so it can be wrong or contradict itself. Kept in your account.', 'Do mô hình ngôn ngữ viết từ lá số ở trên (chỉ gửi vị trí các sao, không gửi tên), nên có thể sai hoặc mâu thuẫn. Đã lưu trong tài khoản của bạn.'],
  })

  gender.replaceChildren(new Option(L('Male', 'Nam'), 'male'), new Option(L('Female', 'Nữ'), 'female'))
  $('tv-view').value = String(new Date().getFullYear())
  /** Each option's choices as CHOICES lists them, the default first. */
  const OPT_LABEL: Record<keyof typeof CHOICES, [string, string][]> = {
    nhamKhoa: [['Tả Phụ (Thái Thứ Lang)', 'Tả Phụ (Thái Thứ Lang)'], ['Thiên Phủ', 'Thiên Phủ']],
    canhKhoa: [['Dương Vũ Âm Đồng (Thái Thứ Lang)', 'Dương Vũ Âm Đồng (Thái Thứ Lang)'], ['Dương Vũ Đồng Âm', 'Dương Vũ Đồng Âm'], ['Dương Vũ Phủ Đồng (Trung Châu)', 'Dương Vũ Phủ Đồng (Trung Châu)']],
    ty: [['Tý of that day', 'Tý của ngày đó'], ['Tý of the next day', 'Tý của ngày hôm sau']],
    leap: [['as the month it repeats (Lyso)', 'như tháng thường cùng số (Lyso)'], ['as the next month', 'như tháng sau']],
  }
  for (const e of optSel) {
    const k = e.dataset.opt as keyof typeof CHOICES
    e.replaceChildren(...CHOICES[k].map((v, i) => new Option(L(...OPT_LABEL[k][i]), v)))
  }
  try { setChoices(JSON.parse(localStorage.getItem('tv-opts') ?? '{}')) } catch { /* private window: the defaults */ }
  for (const e of optSel) e.addEventListener('change', () => { try { localStorage.setItem('tv-opts', JSON.stringify(choices())) } catch { /* not kept */ } redraw() })
  for (const id of ['tv-name', 'tv-date', 'tv-time', 'tv-gender', 'tv-view']) $(id).addEventListener('input', redraw)
  from.onchange = () => {
    const b = people[+from.value]
    if (!from.value || !b) return
    $('tv-name').value = b.name; $('tv-date').value = b.date; $('tv-time').value = b.time ?? ''
    from.value = ''; redraw()
  }

  $('t-tv').textContent = L('Tử Vi chart', 'Lá số Tử Vi')
  $('t-tv-note').textContent = L('The chart of Tử Vi đẩu số, placed by the rules of the Vietnamese books (Thái Thứ Lang) from the lunar date and hour of birth, in Vietnam time (UTC+7); a leap month counts as the month it repeats (see the options). Checked star by star against charts from lyso.vn. Like astrology, it has no scientific basis.',
    'Lá số Tử Vi đẩu số, an sao theo sách Việt (Thái Thứ Lang) từ ngày giờ sinh âm lịch, theo giờ Việt Nam (UTC+7); tháng nhuận tính như tháng thường cùng số (đổi được trong tùy chọn an sao). Đã đối chiếu từng sao với lá số của lyso.vn. Cũng như chiêm tinh, Tử Vi không có cơ sở khoa học.')
  for (const [id, en, vi] of [['l-tv-from', 'From a birthday', 'Lấy từ ngày sinh'], ['l-tv-name', 'Name', 'Họ tên'], ['l-tv-date', 'Date of birth', 'Ngày sinh (dương lịch)'], ['l-tv-time', 'Time of birth', 'Giờ sinh'], ['l-tv-gender', 'Gender', 'Giới tính'], ['l-tv-view', 'Year to view', 'Năm xem'], ['t-tv-pdf', 'Download PDF', 'Tải PDF'],
    ['t-tv-opts', 'Where the books differ', 'Tùy chọn an sao'], ['l-tv-nham', 'Nhâm years: Hóa Khoa', 'Năm Nhâm: Hóa Khoa'], ['l-tv-canh', 'Canh years: Tứ Hóa', 'Năm Canh: Tứ Hóa'],
    ['l-tv-ty', 'Born 23:00–23:59', 'Sinh 23:00–23:59'], ['l-tv-leap', 'Leap month counts', 'Tháng nhuận tính']]) $(id).textContent = L(en, vi)
  $('tv-opts-note').textContent = L('The books agree on almost every star; these are the places they don’t. The defaults are Thái Thứ Lang’s, which Lyso and most Vietnamese charts use. A star an option moves is dashed; the AI reading uses the chart as set here.',
    'Các sách thống nhất gần hết cách an sao; đây là những chỗ còn khác nhau. Mặc định theo Thái Thứ Lang, như Lyso và phần lớn lá số Việt Nam. Sao bị đổi chỗ so với mặc định có viền nét đứt; luận giải AI dùng đúng lá số đang chọn ở đây.')
  $('tv-ai').textContent = L('Full reading by AI', 'Luận giải chi tiết bằng AI')
  $('tv-ai-intro').textContent = L('A reading written by a language model from this chart: an overview, character, love and family, career and wealth, and the decade and year viewed. It takes a few seconds to a minute and is kept in your account (signed in; 5 AI readings a day in all).',
    'Bài luận giải do mô hình ngôn ngữ viết từ lá số này: tổng quan, tính cách, tình cảm và gia đạo, công danh tài lộc, đại vận và năm xem. Mất vài giây đến một phút, được lưu trong tài khoản (cần đăng nhập; tổng cộng 5 lượt luận giải AI mỗi ngày).')
  $('tv-need').textContent = L('Enter the date and time of birth to set up the chart.', 'Nhập ngày và giờ sinh để lập lá số.')
  $('tv-legend').textContent = L('Brightness: M miếu (strongest), V vượng, Đ đắc, B bình, H hãm (weakest). Colours: the star’s element (metal, wood, water, fire, earth). L. marks the annual stars of the year viewed; each palace’s foot gives the year of its tiểu hạn, its Tràng Sinh stage and its month in the year viewed; the number top right is the age its ten-year period (đại hạn) starts.',
    'Độ sáng: M miếu, V vượng, Đ đắc, B bình, H hãm. Màu chữ theo ngũ hành của sao: Kim, Mộc, Thủy, Hỏa, Thổ. Sao có chữ L. là sao lưu của năm xem; chân mỗi cung ghi năm tiểu hạn, vòng Tràng Sinh và tháng lưu của năm xem; số ở góc trên bên phải là tuổi bắt đầu đại hạn.')

  /** PDF, made here and downloaded (lich/pdf.ts): the chart as the page shows it, the legend, then the AI reading. */
  const pdfBtn = $<HTMLButtonElement>('tv-pdf')
  pdfBtn.onclick = async () => {
    const p = params()
    if (!p) return
    pdfBtn.disabled = true
    try {
      const shownAi = ai.shown()
      const doc = await Doc.make(L(`Atlas Calendar · calendar.antrosphere.space — placed by the Vietnamese books’ rules; Tử Vi has no scientific basis.${shownAi ? ' The AI reading can be wrong.' : ''}`,
        `Atlas Calendar · calendar.antrosphere.space — an sao theo sách Việt; Tử Vi không có cơ sở khoa học.${shownAi ? ' Phần luận giải AI có thể sai.' : ''}`))
      doc.header('Atlas Calendar', L('Tử Vi chart', 'Lá số Tử Vi') + (p.name ? ` · ${p.name}` : ''), '')
      doc.add({ image: snapshot(box, 2.4) })
      doc.add({ note: $('tv-legend').textContent ?? '' })
      if (shownAi) { doc.page(); domItems($('tv-ai-out')).forEach((it) => doc.add(it)) }
      await doc.save(['La so Tu Vi', p.name].filter(Boolean).join(' - '))
    } finally { pdfBtn.disabled = false }
  }
  redraw()

  return {
    people(list: Person[]) {
      people = list
      from.replaceChildren(new Option(L('Choose someone…', 'Chọn một người…'), ''), ...list.map((b, i) => new Option(`${b.name || L('The date above', 'Ngày vừa nhập ở trên')} · ${b.date.split('-').reverse().join('/')}${b.time ? ' ' + b.time : ''}`, String(i))))
      $('tv-from-f').hidden = !list.length
    },
  }
}
