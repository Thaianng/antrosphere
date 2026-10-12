// Numerology (thần số học): a name and birth date give the life path, the birthday and name numbers, the birth chart on its
// 3 × 3 grid with its arrows, and the personal year and month; then an AI reading with follow-up questions (lich/ai.ts)
// and a picture to share. The form starts from the account's profile; it is kept on this device.
import { numerology, numerologyTraces, cleanNumerology, PATH, YEAR, NUM_WORD, MAX_NUMEROLOGY_QUESTION, type NumerologyIndex, type NumerologyTrace } from '../src/numerology.ts'
import { aiReadings } from './ai.ts'
import { shareButton } from './share.ts'
import { initNumerologyMachine } from './numerology-machine.ts'
import './numerology.css'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
/** Icons for the reading's four parts: the answer or overview, who you are, your year, advice. */
const NUM_ICONS = ['<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>']
const K = 'numerology'
const GRID = [[3, 6, 9], [2, 5, 8], [1, 4, 7]]
const INDEX_LABEL: Record<NumerologyIndex, [string, string]> = {
  lifePath: ['Số chủ đạo', 'Life path'], birthday: ['Ngày sinh', 'Birthday'], soul: ['Linh hồn', 'Soul'], personality: ['Nhân cách', 'Personality'], expression: ['Sứ mệnh', 'Expression'], year: ['Năm cá nhân', 'Personal year'], month: ['Tháng cá nhân', 'Personal month'], nextYear: ['Năm cá nhân kế tiếp', 'Next personal year'],
}

export function initNumerology(ctx: Ctx) {
  const { VI, L, LOCALE } = ctx, k = VI ? 0 : 1
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const name = $<HTMLInputElement>('nu-name'), date = $<HTMLInputElement>('nu-date'), q = $<HTMLTextAreaElement>('nu-q'), err = $('nu-err'), result = $('nu-result')
  let shown: { name: string; date: string; question: string; today: string } | null = null
  let traces: NumerologyTrace[] = [], playback = 0
  const index = $<HTMLSelectElement>('nu-index'), replay = $<HTMLButtonElement>('nu-replay')
  const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }

  const machine = initNumerologyMachine(ctx, () => { if (shown) void play(); else $<HTMLButtonElement>('nu-go').click() })
  const selected = (): NumerologyTrace => {
    const trace = traces.find(trace => trace.index === index.value)
    if (!trace) throw new RangeError(`No numerology calculation exists for index "${index.value}".`)
    return trace
  }
  const play = async (): Promise<void> => {
    const current = ++playback, hadFocus = document.activeElement === replay
    replay.disabled = true
    $('nu-status').textContent = L('Showing the calculation.', 'Đang biểu diễn cách tính.')
    if (await machine.play(selected()) && current === playback) {
      replay.disabled = false
      if (hadFocus && document.activeElement === document.body) replay.focus({ preventScroll: true })
      $('nu-status').textContent = `${INDEX_LABEL[selected().index][k]}: ${selected().steps.at(-1)!.total}.`
    }
  }
  const explain = (): void => {
    const trace = selected(), value = trace.steps.at(-1)!.total, nameIndex = ['soul', 'personality', 'expression'].includes(trace.index)
    const title = el('h3', '', `${INDEX_LABEL[trace.index][k]} · ${trace.index === 'lifePath' && value === 22 ? '22/4' : value}`)
    const source = el('p', 'nu-source', nameIndex ? trace.tokens.map(token => token.label).join('') || L('No letters in this group.', 'Không có ký tự thuộc nhóm này.') : trace.index === 'month' ? L(`Personal year ${trace.tokens[0].value} + month ${trace.tokens[1].value}`, `Năm cá nhân ${trace.tokens[0].value} + tháng ${trace.tokens[1].value}`) : trace.index === 'year' || trace.index === 'nextYear' ? L(`Birth day/month ${shown!.date.slice(5).split('-').reverse().join('/')} + year ${Number(shown!.today.slice(0, 4)) + (trace.index === 'nextYear' ? 1 : 0)}`, `Ngày/tháng sinh ${shown!.date.slice(5).split('-').reverse().join('/')} + năm ${Number(shown!.today.slice(0, 4)) + (trace.index === 'nextYear' ? 1 : 0)}`) : trace.index === 'birthday' ? L(`Birth day: ${shown!.date.slice(8)}`, `Ngày sinh: ${shown!.date.slice(8)}`) : shown!.date.split('-').reverse().join('/'))
    const equations = el('ol', 'nu-equations')
    trace.steps.forEach((step, i) => {
      const row = el('li'); row.id = `nu-step-${i}`; row.dataset.total = String(step.total)
      row.append(document.createTextNode(`${step.terms.join(' + ') || '0'} = `), el('b', '', String(step.total))); equations.append(row)
    })
    const rule = el('p', '', trace.keep.length ? L(`Add the digits again until one digit remains, keeping ${trace.keep.join(', ')}.`, `Cộng tiếp các chữ số đến khi còn một chữ số; giữ nguyên ${trace.keep.join(', ')}.`) : L('Add the digits again until one digit remains. This cycle runs from 1 to 9.', 'Cộng tiếp các chữ số đến khi còn một chữ số. Chu kỳ này dùng số từ 1 đến 9.'))
    const children: HTMLElement[] = [title, source]
    if (nameIndex && trace.tokens.length) {
      const mapping = el('details', 'nu-mapping'), summary = el('summary', '', L('Letter values', 'Xem quy đổi chữ cái'))
      mapping.append(summary, el('p', '', trace.tokens.map(token => `${token.label}=${token.value}`).join(' · ')), el('p', '', L('Remove diacritics; Đ becomes D. A–I = 1–9, then repeat. Y counts as a vowel.', 'Bỏ dấu, Đ thành D. A–I = 1–9 rồi lặp lại. Y được tính là nguyên âm.')))
      children.push(mapping)
    }
    children.push(equations, rule)
    $('nu-trace').replaceChildren(...children); $('nu-trace').hidden = false
    playback++; replay.disabled = false; machine.restore(trace)
    $('nu-status').textContent = `${INDEX_LABEL[trace.index][k]}: ${value}.`
  }
  index.onchange = explain
  replay.onclick = () => { void play() }

  const render = (nm: string, dt: string, when: string) => {
    const n = numerology(nm, dt, when), p = PATH[n.lifePath]
    traces = numerologyTraces(nm, dt, when)
    index.replaceChildren(...traces.map(trace => new Option(`${INDEX_LABEL[trace.index][k]} · ${trace.index === 'lifePath' && trace.steps.at(-1)!.total === 22 ? '22/4' : trace.steps.at(-1)!.total}`, trace.index)))
    $('nu-index-field').hidden = replay.hidden = false
    $('nu-machine-intro').textContent = L('Choose a number to see its source and every reduction.', 'Chọn một chỉ số để xem dữ liệu gốc và từng bước rút gọn.')
    explain()
    // the life path, large
    const lp = el('div', 'nu-path'), big = el('b', 'nu-big', n.lifePath === 22 ? '22/4' : String(n.lifePath)), txt = el('div')
    txt.append(el('small', '', L('Life path', 'Số chủ đạo')), el('h3', '', p.key[k]), el('p', '', p.gift[k]), el('p', 'nu-watch', `${L('Watch', 'Lưu ý')}: ${p.watch[k]}`))
    lp.append(big, txt)
    // the other numbers
    const nums = el('ul', 'nu-nums'), cell = (label: string, v: number) => { const li = el('li'); li.append(el('b', '', String(v)), el('small', '', label), el('span', '', NUM_WORD[v][k])); return li }
    nums.append(cell(L('Birthday', 'Ngày sinh'), n.birthday), ...(n.names ? [cell(L('Soul', 'Linh hồn'), n.names.soul), cell(L('Personality', 'Nhân cách'), n.names.personality), cell(L('Expression', 'Sứ mệnh'), n.names.expression)] : []))
    // the birth chart and its arrows
    const chart = el('div', 'nu-chart'), grid = el('div', 'nu-grid')
    grid.setAttribute('role', 'img')
    grid.setAttribute('aria-label', L('Birth chart', 'Biểu đồ ngày sinh') + ': ' + GRID.flat().map((d) => `${d} ×${n.chart[d]}`).join(', '))
    grid.append(...GRID.flat().map((d) => el('span', n.chart[d] ? '' : 'none', n.chart[d] ? String(d).repeat(n.chart[d]) : String(d))))
    const arrows = el('ul', 'cp-asp')
    arrows.append(...(n.arrows.length ? n.arrows.map((a) => el('li', a.full ? 'good' : 'hard', `${a.name[k]} (${a.full ? L('full', 'đủ') : L('empty', 'trống')})`)) : [el('li', '', L('No full or empty lines.', 'Không có mũi tên đủ hay trống.'))]))
    const side = el('div')
    side.append(el('h4', '', L('Arrows', 'Mũi tên')), arrows, el('p', 'note keep', L(`Missing: ${[1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !n.chart[d]).join(', ') || 'none'}.`, `Số thiếu: ${[1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !n.chart[d]).join(', ') || 'không'}.`)))
    chart.append(grid, side)
    // the year
    const yr = el('ul', 'cp-asp cp-plain')
    yr.append(el('li', '', `${L(`Personal year ${n.y}`, `Năm cá nhân ${n.y}`)}: ${n.year}. ${YEAR[n.year][k]}`), el('li', '', `${L(`Personal month (${n.m})`, `Tháng cá nhân (${n.m})`)}: ${n.month}. ${YEAR[n.month][k]}`),
      el('li', '', `${L(`Next year (${n.y + 1})`, `Năm sau (${n.y + 1})`)}: ${n.nextYear}. ${YEAR[n.nextYear][k]}`))
    $('nu-summary').replaceChildren(lp, nums); $('nu-summary').hidden = false
    $('nu-table').replaceChildren(el('h3', '', L('Birth chart', 'Biểu đồ ngày sinh')), chart, el('h3', '', L('Your year', 'Năm của bạn')), yr)
    result.hidden = false
  }

  const save = () => { try { localStorage.setItem(K, JSON.stringify({ name: name.value, date: date.value, question: q.value })) } catch { /* not kept */ } }
  const request = () => shown && { kind: 'numerology', name: shown.name, date: shown.date, time: '', question: shown.question }
  const ai = aiReadings({
    ctx, out: 'nu-ai-out', cta: 'nu-ai-cta', btn: 'nu-ai', saved: 'nu-ai-saved', kind: 'numerology', icons: NUM_ICONS, request,
    key: (b) => JSON.stringify([b.name, b.date, b.question]),
    label: (b) => `${b.name} · ${b.date.split('-').reverse().join('/')} · ${b.question ? `«${b.question.length > 40 ? b.question.slice(0, 40) + '…' : b.question}»` : L('general reading', 'xem chung')}${b.today ? ` · ${new Date(`${b.today}T00:00:00Z`).toLocaleDateString(LOCALE)}` : ''}`,
    open: (b) => { name.value = b.name; date.value = b.date; q.value = b.question ?? ''; save(); shown = { name: b.name, date: b.date, question: b.question ?? '', today: today() }; render(b.name, b.date, shown.today) },
    examples: [['What kind of work suits me?', 'Công việc nào hợp với tôi?'], ['What should I focus on this year?', 'Năm nay tôi nên tập trung vào điều gì?'], ['How can I work on my empty arrows?', 'Làm sao rèn các mũi tên trống của tôi?']],
    note: ['Written by a language model from your numbers and question, so it can be wrong. Numerology is for reflection, not for telling the future. Kept in your account.', 'Do mô hình ngôn ngữ viết từ các chỉ số và câu hỏi của bạn, nên có thể sai. Thần số học để suy ngẫm, không phải để đoán trước tương lai. Đã lưu trong tài khoản của bạn.'],
  })

  $('nu-share').append(shareButton(L, () => {
    if (!shown) return null
    const n = numerology(shown.name, shown.date, shown.today), p = PATH[n.lifePath]
    return {
      kicker: L('Numerology', 'Thần số học'), title: shown.question || shown.name, sub: `${L('Life path', 'Số chủ đạo')} ${n.lifePath === 22 ? '22/4' : n.lifePath} · ${p.key[k]}`,
      art: [{ svg: `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="none" stroke="#e8c27a" stroke-width="3"/><circle cx="100" cy="100" r="80" fill="none" stroke="rgba(232,194,122,0.4)" stroke-width="1.5"/><text x="100" y="${n.lifePath === 22 ? 118 : 128}" text-anchor="middle" fill="#e8c27a" font-size="${n.lifePath === 22 ? 58 : 84}" font-family="Space Grotesk, sans-serif">${n.lifePath === 22 ? '22/4' : n.lifePath}</text></svg>`, ratio: 1, max: 320 }],
      lines: [{ head: p.key[k], text: p.gift[k] }, ...(n.names ? [{ head: `${L('Soul', 'Linh hồn')} ${n.names.soul} · ${L('Personality', 'Nhân cách')} ${n.names.personality} · ${L('Expression', 'Sứ mệnh')} ${n.names.expression}` }] : []),
        ...n.arrows.slice(0, 3).map((a) => ({ head: a.name[k], tone: a.full ? 'good' as const : 'hard' as const })), { head: `${L(`Personal year ${n.y}`, `Năm cá nhân ${n.y}`)}: ${n.year}`, text: YEAR[n.year][k] }],
    }
  }, () => 'than-so-hoc'))

  $<HTMLButtonElement>('nu-go').onclick = () => {
    const nm = name.value.trim().slice(0, 60), dt = date.value
    const birth = cleanNumerology({ name: nm, date: dt, question: q.value.trim().slice(0, MAX_NUMEROLOGY_QUESTION) }, new Date())
    name.removeAttribute('aria-invalid'); date.removeAttribute('aria-invalid')
    if (!birth) { err.textContent = L('Enter your full name and a valid birth date (1900–2099).', 'Nhập họ tên đầy đủ và ngày sinh hợp lệ (1900–2099).'); err.hidden = false; const invalid = nm ? date : name; invalid.setAttribute('aria-invalid', 'true'); invalid.focus(); return }
    err.hidden = true; save()
    shown = { name: birth.name, date: birth.date, question: birth.question, today: birth.today }
    render(shown.name, shown.date, shown.today); ai.sync(request())
    $('nu-summary').scrollIntoView({ behavior: 'auto', block: 'start' })
    void play()
  }

  // words
  $('t-nu').textContent = L('Numerology', 'Thần số học')
  $('t-nu-note').textContent = L('Numbers from your birth date and name, after Pythagoras as numerology is practised in Vietnam: your life path, birthday and name numbers, the birth chart with its arrows, and the rhythm of your personal year. For reflecting on yourself; it has no scientific basis.',
    'Các con số từ ngày sinh và họ tên, theo trường phái Pythagoras phổ biến ở Việt Nam: số chủ đạo, số ngày sinh, chỉ số tên, biểu đồ ngày sinh với các mũi tên, và nhịp năm cá nhân. Để hiểu mình hơn; thần số học không có cơ sở khoa học.')
  $('l-nu-name').textContent = L('Full name (as on your birth certificate)', 'Họ tên đầy đủ (theo giấy khai sinh)')
  $('l-nu-date').textContent = L('Date of birth', 'Ngày sinh (dương lịch)')
  $('l-nu-q').textContent = L(`Your question (optional, up to ${MAX_NUMEROLOGY_QUESTION} characters)`, `Câu hỏi của bạn (không bắt buộc, tối đa ${MAX_NUMEROLOGY_QUESTION} ký tự)`)
  q.placeholder = L('e.g. Is this a good year to change jobs?', 'Ví dụ: Năm nay có hợp để đổi việc không?')
  $('nu-go').textContent = L('See my numbers', 'Xem thần số học')
  $('l-nu-index').textContent = L('Explain a number', 'Xem cách tính chỉ số')
  replay.textContent = L('Replay calculation', 'Xem lại cách tính')
  $('nu-machine-intro').textContent = L('Enter your name and birth date above. The calculator will show how each number is added and reduced.', 'Nhập họ tên và ngày sinh bên trên. Máy sẽ cho thấy cách cộng và rút gọn từng chỉ số.')
  $('nu-ai').textContent = L('Reading by AI', 'Luận giải bằng AI')
  $('nu-ai-intro').textContent = L('A reading of your numbers and your question, written by a language model: the answer or overview, who you are, your year and advice. Kept in your account (signed in; 5 AI readings a day in all), and you can ask follow-up questions.',
    'Bài luận các chỉ số theo câu hỏi của bạn, do mô hình ngôn ngữ viết: trả lời câu hỏi, con người bạn, năm nay của bạn và lời khuyên. Được lưu trong tài khoản (cần đăng nhập; tổng cộng 5 lượt luận giải AI mỗi ngày), và bạn có thể hỏi thêm.')

  // the account's profile fills an empty form
  addEventListener('profile', (e) => {
    const p = (e as CustomEvent<{ name: string; date: string }>).detail
    if (!date.value) { name.value = p.name; date.value = p.date }
  })
  try {
    const s = JSON.parse(localStorage.getItem(K) ?? 'null') as { name: string; date: string; question: string } | null
    if (s) { name.value = s.name ?? ''; date.value = s.date ?? ''; q.value = s.question ?? '' }
    else date.value = localStorage.getItem('me-birth') ?? ''
  } catch { /* nothing kept */ }
}
