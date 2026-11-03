// I Ching (Kinh Dịch): ask a question (or not), cast a hexagram by tossing three coins six times or by the present moment
// (Mai Hoa), and see the primary hexagram build up line by line from the bottom, then the one it changes into and the
// nuclear one, with the texts to read. The AI reading and follow-up questions come from lich/ai.ts, as for tarot.
import { AI_CALLS_PER_DAY } from '../src/ai-quota.ts'
import { hexagrams, hexName, maiHoa, maiHoaMoment, tossCoins, coinLine, cleanIChing, lineName, focus, theDung, TRIGRAMS, MAX_ICHING_QUESTION, type Coins, type Line, type Hexagram } from '../src/iching.ts'
import { HEX_TEXT, ALL_MOVING } from '../src/iching-text.ts'
import { CHI } from '../src/lunar.ts'
import { aiReadings } from './ai.ts'
import { shareButton } from './share.ts'
import { initIChingMachine } from './iching-machine.ts'
import './iching.css'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
type Method = 'coins' | 'time'
type Cast = { method: Method; question: string; lines: Line[]; moment?: [number, number, number, number]; throws?: Coins[] }
type Phase = 'ready' | 'casting' | 'tossing' | 'changing' | 'read'

const GOLD = '#e8c27a', WARM = '#ffb86b'
/** Icons for the reading's four parts: the answer or overview, the hexagram, what to watch, advice. */
const ICHING_ICONS = ['<circle cx="12" cy="12" r="9"/><path d="M12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9"/><circle cx="12" cy="7.5" r="1"/><circle cx="12" cy="16.5" r="1"/>', '<path d="M5 5h14M5 9.5h5.5M13.5 9.5H19M5 14h14M5 18.5h5.5M13.5 18.5H19"/>',
  '<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17h.01"/>', '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>']

/** A hexagram drawn from the bottom up: yang a whole bar, yin a broken one; moving lines marked ○ (old yang) or × (old yin).
 *  `lines` may be fewer than six while casting; `mark` shows the moving marks. */
function hexSvg(lines: (Line | 0)[], mark: boolean, label: string) {
  const bar = (l: Line | 0, i: number) => {
    const y = 104 - i * 18, cls = l ? '' : ' class="ghost"'
    if (!l) return `<rect x="10" y="${y}" width="80" height="9" rx="2" fill="none" stroke="rgba(232,194,122,0.25)" stroke-dasharray="3 3"${cls}/>`
    const on = l === 7 || l === 9, mv = mark && (l === 6 || l === 9)
    const body = on ? `<rect x="10" y="${y}" width="80" height="9" rx="2"/>` : `<rect x="10" y="${y}" width="35" height="9" rx="2"/><rect x="55" y="${y}" width="35" height="9" rx="2"/>`
    const m = mv ? (l === 9 ? `<circle cx="104" cy="${y + 4.5}" r="4.2" fill="none" stroke="${WARM}" stroke-width="1.6"/>` : `<path d="M100 ${y + 0.5}l8 8M108 ${y + 0.5}l-8 8" stroke="${WARM}" stroke-width="1.8" stroke-linecap="round"/>`) : ''
    return `<g class="ln" style="--i:${i}" fill="${mv ? WARM : GOLD}">${body}${m}</g>`
  }
  return `<svg viewBox="0 0 114 118" role="img" aria-label="${label}">${[0, 1, 2, 3, 4, 5].map((i) => bar(lines[i] ?? 0, i)).join('')}</svg>`
}
export function initIChing(ctx: Ctx) {
  const { VI, L, LOCALE } = ctx, lang = VI ? 'vi' : 'en', k = VI ? 0 : 1
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const q = $<HTMLTextAreaElement>('ic-q'), castBtn = $<HTMLButtonElement>('ic-cast')
  const table = $('ic-table'), list = $('ic-list'), read = $('ic-read'), root = $('iching')
  const methodBtns = [...document.querySelectorAll<HTMLButtonElement>('#ic-methods button')]
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  let method: Method = 'coins', cast: Cast | null = null, casting: Line[] = [], throws: Coins[] = []
  let phase: Phase = 'ready', question = '', session = 0, view: 'primary' | 'changed' = 'primary'
  const machine = document.documentElement.dataset.area === 'explore' ? initIChingMachine(ctx, () => castBtn.click()) : null
  $('ic-machine').hidden = $('ic-views').hidden = !machine
  root.dataset.machine = String(!!machine)
  const lineWord = (l: Line): string => ({ 6: L('old yin · moving', 'lão âm · hào động'), 7: L('young yang', 'thiếu dương'), 8: L('young yin', 'thiếu âm'), 9: L('old yang · moving', 'lão dương · hào động') })[l]
  const keyboardTrigger = (): HTMLButtonElement | null => {
    const active = document.activeElement
    return active instanceof HTMLButtonElement && active.matches(':focus-visible') ? active : null
  }
  const restoreFocus = (button: HTMLButtonElement | null): void => {
    if (button && document.activeElement === document.body) button.focus({ preventScroll: true })
  }

  const hexTitle = (h: Hexagram) => `${h.num}. ${hexName(h, lang)}`
  const trig = (h: Hexagram) => L(`${TRIGRAMS[h.upper].img[1]} over ${TRIGRAMS[h.lower].img[1]}`, `${TRIGRAMS[h.upper].vi} trên ${TRIGRAMS[h.lower].vi} dưới`)
  const figure = (lines: (Line | 0)[], h: Hexagram | null, cap: string, mark: boolean, cls: string): HTMLElement => {
    const f = document.createElement('figure')
    f.className = `hex ${cls}`
    if (h) f.dataset.hexagram = String(h.num)
    f.innerHTML = hexSvg(lines, mark, h ? `${cap}: ${hexTitle(h)}` : cap) + `<figcaption><small>${cap}</small>${h ? `<b>${hexTitle(h)}</b><span>${trig(h)}</span>` : ''}</figcaption>`
    return f
  }
  /** The hexagrams on the table: while casting, the primary with the lines so far; once cast, all three and the texts. */
  const render = (c: Cast | null, lines: Line[]): void => {
    $<HTMLDetailsElement>('ic-details').open = !c
    $('ic-time-calculation').hidden = c?.method !== 'time'
    $('ic-time-explanation').textContent = c?.method === 'time' && c.moment ? `${maiHoaText(c.moment)} ${theDung(c.lines, lang)}` : ''
    const ledgerLines = c ? c.lines : lines, ledgerThrows = c ? c.throws : throws
    $('ic-ledger').replaceChildren(...Array.from({ length: 6 }, (_, i) => {
      const li = document.createElement('li'), position = document.createElement('span'), value = document.createElement('b'), word = document.createElement('span'), l = ledgerLines[i], vals = ledgerThrows?.[i]
      li.id = `ic-line-${i}`; li.classList.toggle('moving', l === 6 || l === 9)
      position.textContent = L(`Line ${i + 1}`, `Hào ${i + 1}`)
      value.textContent = vals ? `${vals.join(' + ')} = ${l}` : l ? String(l) : '—'
      word.textContent = l ? lineWord(l) : L('Not cast', 'Chưa lập')
      li.append(position, value, word); return li
    }))
    if (!c) {
      table.replaceChildren(figure(lines, null, L('Primary hexagram', 'Quẻ chủ'), true, 'building'), figure([], null, L('Changed', 'Quẻ biến'), false, 'pending'), figure([], null, L('Nuclear', 'Quẻ hỗ'), false, 'pending'))
      read.hidden = true; return
    }
    const { primary, changed, nuclear } = hexagrams(c.lines)
    table.replaceChildren(figure(c.lines, primary, L('Primary hexagram', 'Quẻ chủ'), true, ''),
      figure(changed ? c.lines.map((l) => (l === 9 ? 8 : l === 6 ? 7 : l)) as Line[] : [], changed, L('Changed', 'Quẻ biến'), false, changed ? '' : 'pending'),
      figure(Array.from({ length: 6 }, (_, i) => ((nuclear.bits >> i) & 1 ? 7 : 8) as Line), nuclear, L('Nuclear', 'Quẻ hỗ'), false, 'nuclear'))
    // the texts: what to read first, the judgement, each moving line, the changed and nuclear hexagrams
    const item = (small: string, title: string, text: string, key = false) => {
      const li = document.createElement('li'), h = document.createElement('h4'), s = document.createElement('small'), p = document.createElement('p')
      if (key) li.className = 'key'
      s.textContent = small; h.append(s, title); p.textContent = text; li.append(h, p)
      return li
    }
    const judge = (n: number) => HEX_TEXT[n - 1][k ? 3 : 2], lineOf = (n: number, i: number) => HEX_TEXT[n - 1][k ? 5 : 4][i], mv = c.lines.flatMap((l, i) => (l === 6 || l === 9 ? [i] : []))
    list.replaceChildren(
      item(L('What to read', 'Cách đọc'), L('The key', 'Trọng tâm'), focus(c.lines, lang), true),
      item(L('Primary hexagram · the situation now', 'Quẻ chủ · tình thế hiện tại'), hexTitle(primary), judge(primary.num)),
      ...mv.map((i) => item(L('Moving line', 'Hào động'), `${lineName(i, c.lines[i] === 9, lang)} (${hexName(primary, lang)})`, lineOf(primary.num, i))),
      ...(mv.length === 6 && ALL_MOVING[primary.num] ? [item(L('All six moving', 'Cả sáu hào động'), hexName(primary, lang), ALL_MOVING[primary.num][k])] : []),
      ...(changed ? [item(L('Changed hexagram · where it heads', 'Quẻ biến · xu hướng'), hexTitle(changed), judge(changed.num))] : []),
      item(L('Nuclear hexagram · the hidden process', 'Quẻ hỗ · diễn biến ngầm'), hexTitle(nuclear), judge(nuclear.num)))
    read.hidden = false
  }
  const maiHoaText = ([y, m, d, h]: [number, number, number, number]) => {
    const s1 = y + m + d, s2 = s1 + h, up = TRIGRAMS[(s1 % 8 || 8) - 1], lo = TRIGRAMS[(s2 % 8 || 8) - 1]
    return L(`Year of ${CHI[y - 1]} (${y}), lunar month ${m}, day ${d}, hour of ${CHI[h - 1]} (${h}). Upper: ${y}+${m}+${d} = ${s1}, remainder by 8 = ${s1 % 8 || 8}, ${up.vi} (${up.img[1]}). Lower: ${s1}+${h} = ${s2}, remainder by 8 = ${s2 % 8 || 8}, ${lo.vi} (${lo.img[1]}). Moving line: ${s2} by 6 = ${s2 % 6 || 6}.`,
      `Năm ${CHI[y - 1]} (${y}), tháng ${m}, ngày ${d} âm lịch, giờ ${CHI[h - 1]} (${h}). Quẻ thượng: ${y}+${m}+${d} = ${s1}, chia 8 dư ${s1 % 8 || 8} là ${up.vi} (${up.img[0]}). Quẻ hạ: ${s1}+${h} = ${s2}, chia 8 dư ${s2 % 8 || 8} là ${lo.vi} (${lo.img[0]}). Hào động: ${s2} chia 6 dư ${s2 % 6 || 6}, hào thứ ${s2 % 6 || 6}.`)
  }

  const save = (): void => { localStorage.setItem('iching-cast', JSON.stringify(cast)) }
  const request = () => cast && { kind: 'iching', name: 'Kinh Dịch', date: '', time: '', question: cast.question, method: cast.method, lines: cast.lines, ...(cast.moment && { moment: cast.moment }) }
  const update = (next: Phase): void => {
    phase = next
    const busy = phase === 'tossing' || phase === 'changing', lines = cast ? cast.lines : casting
    root.dataset.phase = phase; $('ic-workspace').setAttribute('aria-busy', String(busy))
    q.readOnly = phase !== 'ready'
    for (const button of methodBtns) button.disabled = phase !== 'ready'
    castBtn.disabled = busy
    castBtn.textContent = phase === 'read' ? L('New hexagram', 'Quẻ mới') : busy ? L('In progress…', 'Đang thực hiện…') : method === 'coins'
      ? L(`Toss coins (${casting.length + 1}/6)`, `Gieo xu (lần ${casting.length + 1}/6)`) : L('Cast by this moment', 'Lập quẻ theo giờ này')
    $('ic-reset').hidden = phase === 'ready' || phase === 'read'
    $('ic-progress').textContent = L(`${lines.length}/6 lines`, `${lines.length}/6 hào`)
    $('ic-result-title').textContent = phase === 'read' || phase === 'changing' ? L('Your hexagrams', 'Các quẻ đã lập') : L('Assemble the hexagram', 'Lập quẻ từ dưới lên')
    const last = throws.at(-1), sum = last ? coinLine(last) : null
    const messages: Record<Phase, string> = {
      ready: method === 'coins' ? L('Each throw makes one line. Cast six times, from the bottom up.', 'Mỗi lần gieo lập một hào. Gieo sáu lần, từ dưới lên.') : L('Use the lunar date and hour of this moment in Vietnam.', 'Lập quẻ từ ngày và giờ âm lịch lúc này tại Việt Nam.'),
      casting: last && sum ? `${last.join(' + ')} = ${sum} · ${lineWord(sum)}. ${L('Cast the next line.', 'Gieo tiếp hào kế tiếp.')}` : L('Ready for the next line.', 'Sẵn sàng gieo hào tiếp theo.'),
      tossing: method === 'coins' ? L(`Casting line ${casting.length + 1}/6…`, `Đang gieo hào ${casting.length + 1}/6…`) : L('Assembling six lines from this moment…', 'Đang lập sáu hào từ thời điểm này…'),
      changing: L('Moving lines are switching between yin and yang…', 'Các hào động đang đổi âm và dương…'),
      read: L('Six lines complete. Compare the hexagrams, then read the key below.', 'Đủ sáu hào. So sánh các quẻ, rồi đọc phần trọng tâm bên dưới.'),
    }
    $('ic-status').textContent = messages[phase]
    const moving = lines.some(l => l === 6 || l === 9), primary = $<HTMLButtonElement>('ic-view-primary'), changed = $<HTMLButtonElement>('ic-view-changed')
    primary.disabled = phase !== 'read'; changed.disabled = phase !== 'read' || !moving
    $('ic-views').hidden = !machine || method !== 'coins' || (phase !== 'read' && phase !== 'changing')
    primary.setAttribute('aria-pressed', String(view === 'primary')); changed.setAttribute('aria-pressed', String(view === 'changed'))
    $('ic-table-hint').textContent = phase === 'read' || phase === 'changing'
      ? moving ? method === 'time' ? L('Moving line: ○ old yang, × old yin. Its change appears in the changed hexagram.', 'Hào động: ○ lão dương, × lão âm. Sự thay đổi đã thể hiện ở quẻ biến.') : L('Moving lines: ○ old yang, × old yin. Compare their change on the bench.', 'Hào động: ○ lão dương, × lão âm. Xem chúng đổi trên bàn gieo.') : L('No moving lines: this cast has no changed hexagram.', 'Không có hào động: quẻ này không có quẻ biến.')
      : L('The primary builds first. Changed and nuclear hexagrams appear after six lines.', 'Quẻ chủ được lập trước. Đủ sáu hào mới có quẻ biến và quẻ hỗ.')
    $('ic-ai-cta').hidden = phase !== 'read' || ai.shown()
    machine?.setAction({ label: castBtn.textContent, disabled: castBtn.disabled })
  }
  const ai = aiReadings({
    ctx, out: 'ic-ai-out', cta: 'ic-ai-cta', btn: 'ic-ai', saved: 'ic-ai-saved', kind: 'iching', icons: ICHING_ICONS, request,
    key: (b) => JSON.stringify([b.method, b.lines, b.question, b.moment ?? null]),
    label: (b) => { const { primary } = hexagrams(b.lines); return `${hexTitle(primary)} · ${b.question ? `«${b.question.length > 40 ? b.question.slice(0, 40) + '…' : b.question}»` : L('general reading', 'xem chung')}${b.date ? ` · ${new Date(`${b.date}T${b.time || '00:00'}:00Z`).toLocaleDateString(LOCALE)}` : ''}` },
    open: (b) => {
      const c: Cast = { method: b.method, question: b.question ?? '', lines: b.lines, ...(b.moment && { moment: b.moment }) }
      reopen(c); read.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' })
    },
    examples: [['What is the crux of this situation?', 'Mấu chốt của chuyện này là gì?'], ['Should I move now or wait?', 'Tôi nên hành động ngay hay chờ thêm?'], ['What does the changing line ask of me?', 'Hào động muốn tôi làm gì?']],
    note: ['Written by a language model from the hexagram cast and your question, so it can be wrong. The I Ching is for reflection, not for telling the future. Kept in your account.', 'Do mô hình ngôn ngữ viết từ quẻ đã lập và câu hỏi của bạn, nên có thể sai. Kinh Dịch để suy ngẫm, không phải để đoán trước tương lai. Đã lưu trong tài khoản của bạn.'],
  })
  $('ic-share').append(shareButton(L, () => {
    if (!cast) return null
    const { primary, changed, nuclear } = hexagrams(cast.lines), c = cast
    const fig = (lines: Line[], h: Hexagram, cap: string, mark: boolean) => ({ svg: hexSvg(lines, mark, cap), ratio: 114 / 118, cap: `${cap}: ${hexName(h, lang)}` })
    return {
      kicker: L('I Ching', 'Kinh Dịch'), title: c.question || hexTitle(primary), sub: c.question ? hexTitle(primary) : trig(primary),
      art: [fig(c.lines, primary, L('Primary', 'Quẻ chủ'), true), ...(changed ? [fig(c.lines.map((l) => (l === 9 ? 8 : l === 6 ? 7 : l)) as Line[], changed, L('Changed', 'Quẻ biến'), false)] : []),
        fig(Array.from({ length: 6 }, (_, i) => ((nuclear.bits >> i) & 1 ? 7 : 8) as Line), nuclear, L('Nuclear', 'Quẻ hỗ'), false)],
      lines: [{ head: hexTitle(primary), text: HEX_TEXT[primary.num - 1][k ? 3 : 2] }, ...(changed ? [{ head: `→ ${hexTitle(changed)}`, text: HEX_TEXT[changed.num - 1][k ? 3 : 2] }] : []), { head: L('The key', 'Trọng tâm'), text: focus(c.lines, lang) }],
    }
  }, () => 'kinh-dich'))
  const done = (c: Cast): void => { cast = c; save(); render(c, c.lines); ai.sync(request()); update('read') }
  const reset = (): void => {
    session++; machine?.ready(); cast = null; casting = []; throws = []; question = ''; view = 'primary'
    localStorage.removeItem('iching-cast'); ai.sync(null); render(null, []); update('ready')
  }
  const reopen = (c: Cast): void => {
    reset(); setMethod(c.method); question = c.question; q.value = question; casting = c.lines; throws = c.throws ?? []
    machine?.restore(c.lines, throws.at(-1) ?? null); done(c)
  }
  const castCoins = async (): Promise<void> => {
    const current = session, values = tossCoins(), lines = [...casting, coinLine(values)]
    update('tossing')
    if (machine && !await machine.toss(values, lines)) return
    if (current !== session) return
    casting = lines; throws = [...throws, values]; render(null, casting)
    if (casting.length === 6) done({ method: 'coins', question, lines: casting, throws })
    else update('casting')
  }
  const castByTime = (): void => {
    const moment = maiHoaMoment(new Date()), lines = maiHoa(moment)
    casting = lines; done({ method: 'time', question, lines, moment })
  }
  const setMethod = (m: Method): void => {
    method = m
    $('ic-machine').hidden = !machine || m === 'time'
    root.dataset.machine = String(!!machine && m === 'coins')
    $('ic-details-title').textContent = m === 'coins' ? L('Six throws, from the bottom up', 'Sáu lần gieo, từ dưới lên') : L('Six lines calculated from the moment', 'Sáu hào tính theo thời điểm')
    for (const b of methodBtns) b.setAttribute('aria-pressed', String(b.dataset.method === m))
    $('ic-method-note').textContent = m === 'coins' ? L('Inscribed face: 2. Plain face: 3. A sum of 6 or 9 gives a moving line.', 'Mặt chữ: 2. Mặt trơn: 3. Tổng 6 hoặc 9 là hào động.')
      : L('From the lunar year, month, day and hour right now (Vietnam time): one moving line.', 'Từ năm, tháng, ngày, giờ âm lịch lúc này (giờ Việt Nam): luôn có một hào động.')
    localStorage.setItem('iching-method', m); update(phase)
  }
  castBtn.onclick = async (): Promise<void> => {
    if (phase === 'read') { reset(); q.focus({ preventScroll: true }); return }
    if (phase !== 'ready' && phase !== 'casting') return
    if (phase === 'ready') { session++; question = q.value.trim().slice(0, MAX_ICHING_QUESTION) }
    const current = session, trigger = keyboardTrigger()
    if (method === 'coins') await castCoins(); else castByTime()
    if (current === session) restoreFocus(trigger)
  }
  $('ic-reset').onclick = (): void => {
    const trigger = keyboardTrigger(); reset()
    if (trigger) q.focus({ preventScroll: true })
  }
  for (const b of methodBtns) b.onclick = () => setMethod(b.dataset.method as Method)
  $('ic-view-primary').onclick = async (): Promise<void> => {
    if (!cast || phase !== 'read') return
    const current = session, trigger = keyboardTrigger(); update('changing')
    if (machine && !await machine.showPrimary(cast.lines)) return
    if (current !== session) return
    view = 'primary'; update('read'); restoreFocus(trigger)
  }
  $('ic-view-changed').onclick = async (): Promise<void> => {
    if (!cast || phase !== 'read') return
    const current = session, trigger = keyboardTrigger(); update('changing')
    if (machine && !await machine.showChanged(cast.lines)) return
    if (current !== session) return
    view = 'changed'; update('read'); restoreFocus(trigger)
  }

  // words
  $('t-ic').textContent = L('I Ching', 'Kinh Dịch')
  $('t-ic-note').textContent = L('The Book of Changes, over two and a half thousand years old: think of a question, cast a hexagram by coins or by the time, and read the situation, the moving lines and where it heads. A way to reflect on a situation, not to know the future; it has no scientific basis.',
    'Kinh Dịch, sách về sự biến đổi có từ hơn hai nghìn năm trăm năm: nghĩ về một câu hỏi, lập quẻ bằng đồng xu hoặc theo thời gian, rồi xem tình thế, hào động và hướng đi. Là cách để suy ngẫm, không phải để biết trước tương lai; nó không có cơ sở khoa học.')
  $('l-ic-q').textContent = L(`Your question (optional, up to ${MAX_ICHING_QUESTION} characters)`, `Câu hỏi của bạn (không bắt buộc, tối đa ${MAX_ICHING_QUESTION} ký tự)`)
  q.placeholder = L('e.g. Is this the right time to change jobs?', 'Ví dụ: Đây có phải lúc nên đổi việc không?')
  $('ic-q-hint').textContent = L('One matter per cast; a clear, sincere question reads best.', 'Mỗi việc một quẻ; câu hỏi rõ ràng, thành tâm thì dễ luận hơn.')
  $('l-ic-method').textContent = L('How to cast', 'Cách lập quẻ')
  $('ic-reset').textContent = L('Start over', 'Bắt đầu lại')
  $('ic-view-primary').textContent = L('Primary hexagram', 'Quẻ chủ')
  $('ic-view-changed').textContent = L('See changed hexagram', 'Xem quẻ biến')
  $('ic-views').setAttribute('aria-label', L('Hexagram on the casting bench', 'Quẻ trên bàn gieo'))
  $('ic-ledger').setAttribute('aria-label', L('Six lines, from the bottom up', 'Sáu hào, lập từ dưới lên'))
  $('ic-time-title').textContent = L('How the time-based hexagram is calculated', 'Xem cách tính quẻ theo giờ')
  for (const b of methodBtns) b.textContent = b.dataset.method === 'coins' ? L('Three coins', 'Gieo đồng xu') : L('By the time (Mai Hoa)', 'Theo giờ (Mai Hoa)')
  $('t-ic-list').textContent = L('The hexagram, what to read', 'Lời quẻ, lời hào cần đọc')
  $('ic-ai').textContent = L('Reading by AI', 'Luận quẻ bằng AI')
  $('ic-ai-intro').textContent = L(`A reading of this hexagram and your question, written by a language model: the answer or overview, what the hexagram says, what to watch and advice. Kept in your account (sign in; ${AI_CALLS_PER_DAY} free AI calls per day shared by all features, including follow-up questions; resets at 00:00 Vietnam time).`,
    `Bài luận quẻ theo câu hỏi của bạn, do mô hình ngôn ngữ viết: trả lời câu hỏi, quẻ nói gì, điều cần lưu ý và lời khuyên. Được lưu trong tài khoản (cần đăng nhập; ${AI_CALLS_PER_DAY} lượt AI miễn phí mỗi ngày dùng chung mọi chức năng, kể cả hỏi thêm; cấp lại lúc 00:00 giờ Việt Nam).`)

  setMethod(localStorage.getItem('iching-method') === 'time' ? 'time' : 'coins'); render(null, [])
  const stored = JSON.parse(localStorage.getItem('iching-cast') ?? 'null') as Cast | null
  if (stored !== null) {
    const cleaned = cleanIChing(stored, new Date())
    if (!cleaned) throw new TypeError('The saved I Ching cast has invalid lines, method, question or time. Clear the iching-cast entry in browser storage to start again.')
    if (stored.throws !== undefined && (cleaned.method !== 'coins' || !Array.isArray(stored.throws) || stored.throws.length !== 6 || stored.throws.some((values, i) => !Array.isArray(values) || values.length !== 3 || values.some(value => value !== 2 && value !== 3) || coinLine(values) !== cleaned.lines[i]))) throw new TypeError('The saved I Ching coin faces do not match the six lines. Clear the iching-cast entry in browser storage to start again.')
    reopen({ method: cleaned.method, question: cleaned.question, lines: cleaned.lines, ...(cleaned.moment && { moment: cleaned.moment }), ...(stored.throws && { throws: stored.throws }) })
  }
}
