// I Ching (Kinh Dịch): ask a question (or not), cast a hexagram by tossing three coins six times or by the present moment
// (Mai Hoa), and see the primary hexagram build up line by line from the bottom, then the one it changes into and the
// nuclear one, with the texts to read. The AI reading and follow-up questions come from lich/ai.ts, as for tarot.
import { hexagrams, hexName, maiHoa, maiHoaMoment, tossCoins, lineName, focus, theDung, TRIGRAMS, MAX_ICHING_QUESTION, type Line, type Hexagram } from '../src/iching.ts'
import { HEX_TEXT, ALL_MOVING } from '../src/iching-text.ts'
import { CHI } from '../src/lunar.ts'
import { aiReadings } from './ai.ts'
import { shareButton } from './share.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
type Method = 'coins' | 'time'
type Cast = { method: Method; question: string; lines: Line[]; moment?: [number, number, number, number] }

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
/** A cash coin (round, square hole): the inscribed side counts 2, the plain side 3. */
const COIN = (inscribed: boolean) => `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="#3a2c12" stroke="${GOLD}" stroke-width="2.4"/><circle cx="30" cy="30" r="21" fill="none" stroke="rgba(232,194,122,0.45)" stroke-width="1"/><rect x="23" y="23" width="14" height="14" fill="#060a16" stroke="${GOLD}" stroke-width="1.6"/>`
  + (inscribed ? [[30, 14], [30, 46], [14, 30], [46, 30]].map(([x, y]) => `<path d="M${x - 3.5} ${y - 3}h7M${x} ${y - 4}v8M${x - 3.5} ${y + 3}h7" stroke="${GOLD}" stroke-width="1.5" stroke-linecap="round"/>`).join('') : `<circle cx="30" cy="30" r="12.5" fill="none" stroke="${GOLD}" stroke-width="1.2"/>`) + '</svg>'

export function initIChing(ctx: Ctx) {
  const { VI, L, LOCALE } = ctx, lang = VI ? 'vi' : 'en', k = VI ? 0 : 1
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const q = $<HTMLTextAreaElement>('ic-q'), castBtn = $<HTMLButtonElement>('ic-cast'), toss = $('ic-toss'), coins = $('ic-coins'), throwBtn = $<HTMLButtonElement>('ic-throw')
  const tossStatus = $('ic-toss-status'), table = $('ic-table'), list = $('ic-list'), read = $('ic-read')
  const methodBtns = [...document.querySelectorAll<HTMLButtonElement>('#ic-methods button')]
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  let method: Method = 'coins', cast: Cast | null = null, casting: Line[] = []

  const hexTitle = (h: Hexagram) => `${h.num}. ${hexName(h, lang)}`
  const trig = (h: Hexagram) => L(`${TRIGRAMS[h.upper].img[1]} over ${TRIGRAMS[h.lower].img[1]}`, `${TRIGRAMS[h.upper].vi} trên ${TRIGRAMS[h.lower].vi} dưới`)
  const figure = (lines: (Line | 0)[], h: Hexagram | null, cap: string, mark: boolean, cls = '') => {
    const f = document.createElement('figure')
    f.className = `hex ${cls}`
    f.innerHTML = hexSvg(lines, mark, h ? `${cap}: ${hexTitle(h)}` : cap) + `<figcaption><small>${cap}</small>${h ? `<b>${hexTitle(h)}</b><span>${trig(h)}</span>` : ''}</figcaption>`
    return f
  }
  /** The hexagrams on the table: while casting, the primary with the lines so far; once cast, all three and the texts. */
  const render = (c: Cast | null, lines: Line[], fresh = false) => {
    table.hidden = false
    if (!c) { table.replaceChildren(figure(lines, null, L('Primary hexagram', 'Quẻ chủ'), true, 'building')); read.hidden = true; return }
    const { primary, changed, nuclear } = hexagrams(c.lines)
    const arrow = document.createElement('span')
    arrow.className = 'hex-arrow'; arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = '→'
    table.replaceChildren(figure(c.lines, primary, L('Primary hexagram', 'Quẻ chủ'), true, fresh ? 'fresh' : ''),
      ...(changed ? [arrow, figure(c.lines.map((l) => (l === 9 ? 8 : l === 6 ? 7 : l)) as Line[], changed, L('Changed', 'Quẻ biến'), false)] : []),
      figure(Array.from({ length: 6 }, (_, i) => ((nuclear.bits >> i) & 1 ? 7 : 8) as Line), nuclear, L('Nuclear', 'Quẻ hỗ'), false, 'nuclear'))
    // the texts: what to read first, the judgement, each moving line, the changed and nuclear hexagrams
    const item = (small: string, title: string, text: string, key = false) => {
      const li = document.createElement('li'), h = document.createElement('h4'), s = document.createElement('small'), p = document.createElement('p')
      if (key) li.className = 'key'
      s.textContent = small; h.append(s, title); p.textContent = text; li.append(h, p)
      return li
    }
    const judge = (n: number) => HEX_TEXT[n - 1][k ? 3 : 2], lineOf = (n: number, i: number) => HEX_TEXT[n - 1][k ? 5 : 4][i], mv = c.lines.flatMap((l, i) => (l === 6 || l === 9 ? [i] : []))
    const how = c.method === 'time' && c.moment ? [item(L('How it was cast', 'Cách lập'), L('Mai Hoa, by the time', 'Mai Hoa Dịch Số theo thời gian'), maiHoaText(c.moment) + (theDung(c.lines, lang) ? ` ${theDung(c.lines, lang)}` : ''))] : []
    list.replaceChildren(
      item(L('What to read', 'Cách đọc'), L('The key', 'Trọng tâm'), focus(c.lines, lang), true), ...how,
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

  const save = () => { try { localStorage.setItem('iching-cast', JSON.stringify(cast)) } catch { /* not kept */ } }
  const request = () => cast && { kind: 'iching', name: 'Kinh Dịch', date: '', time: '', question: cast.question, method: cast.method, lines: cast.lines, ...(cast.moment && { moment: cast.moment }) }
  const ai = aiReadings({
    ctx, out: 'ic-ai-out', cta: 'ic-ai-cta', btn: 'ic-ai', saved: 'ic-ai-saved', kind: 'iching', icons: ICHING_ICONS, request,
    key: (b) => JSON.stringify([b.method, b.lines, b.question, b.moment ?? null]),
    label: (b) => { const { primary } = hexagrams(b.lines); return `${hexTitle(primary)} · ${b.question ? `«${b.question.length > 40 ? b.question.slice(0, 40) + '…' : b.question}»` : L('general reading', 'xem chung')}${b.date ? ` · ${new Date(`${b.date}T${b.time || '00:00'}:00Z`).toLocaleDateString(LOCALE)}` : ''}` },
    open: (b) => {
      const c: Cast = { method: b.method, question: b.question ?? '', lines: b.lines, ...(b.moment && { moment: b.moment }) }
      cast = c; setMethod(b.method); q.value = c.question; save()
      toss.hidden = true; render(c, c.lines); read.scrollIntoView({ behavior: 'smooth', block: 'start' })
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
  const done = (c: Cast) => { cast = c; save(); ai.sync(request()); toss.hidden = true; render(c, c.lines, true) }

  // three coins, six throws; each throw adds a line from the bottom
  const showCoins = (vals: number[] | null) => {
    coins.replaceChildren(...[0, 1, 2].map((i) => {
      const c = document.createElement('span'), v = vals?.[i]
      c.className = `coin${vals && !still() ? ' spin' : ''}`; c.style.setProperty('--i', String(i))
      c.innerHTML = COIN(v === 2)
      return c
    }))
  }
  const lineWord = (l: Line) => ({ 6: L('old yin, moving', 'lão âm, hào động'), 7: L('young yang', 'thiếu dương'), 8: L('young yin', 'thiếu âm'), 9: L('old yang, moving', 'lão dương, hào động') })[l]
  const next = () => {
    const n = casting.length
    throwBtn.textContent = L(`Toss the coins (${n + 1} of 6)`, `Gieo xu (lần ${n + 1}/6)`)
    throwBtn.disabled = false
  }
  const startCoins = () => {
    casting = []; toss.hidden = false; showCoins(null); tossStatus.textContent = L('Hold your question in mind and toss six times; the lines build from the bottom up.', 'Giữ câu hỏi trong đầu và gieo sáu lần; các hào được lập từ dưới lên.')
    render(null, []); next(); throwBtn.focus({ preventScroll: true })
    toss.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' })
  }
  throwBtn.onclick = () => {
    if (casting.length >= 6) return
    const vals = tossCoins(), l = vals.reduce((a: number, b) => a + b, 0) as Line
    throwBtn.disabled = true; showCoins(vals)
    setTimeout(() => {
      casting.push(l)
      tossStatus.textContent = `${L('Throw', 'Lần')} ${casting.length}: ${vals.join(' + ')} = ${l}, ${lineWord(l)}.`
      if (casting.length < 6) { render(null, casting); next() }
      else { throwBtn.textContent = L('Done', 'Đã gieo đủ'); setTimeout(() => done({ method: 'coins', question: q.value.trim().slice(0, MAX_ICHING_QUESTION), lines: casting.slice() }), still() ? 0 : 700) }
    }, still() ? 0 : 950)
  }
  const castByTime = () => {
    const moment = maiHoaMoment(new Date())
    done({ method: 'time', question: q.value.trim().slice(0, MAX_ICHING_QUESTION), lines: maiHoa(moment), moment })
    table.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' })
  }

  const setMethod = (m: Method) => {
    if (m !== method && !toss.hidden) { toss.hidden = true; if (cast) render(cast, cast.lines); else table.hidden = true }
    method = m
    for (const b of methodBtns) b.setAttribute('aria-pressed', String(b.dataset.method === m))
    castBtn.textContent = m === 'coins' ? L('Start tossing', 'Bắt đầu gieo quẻ') : L('Cast by this moment', 'Lập quẻ theo giờ này')
    $('ic-method-note').textContent = m === 'coins' ? L('Three coins, six throws: heads 3, tails 2; 6 and 9 are moving lines.', 'Ba đồng xu, gieo sáu lần: mặt ngửa 3, mặt sấp 2; tổng 6 hoặc 9 là hào động.')
      : L('From the lunar year, month, day and hour right now (Vietnam time): one moving line.', 'Từ năm, tháng, ngày, giờ âm lịch lúc này (giờ Việt Nam): luôn có một hào động.')
    try { localStorage.setItem('iching-method', m) } catch { /* not kept */ }
  }
  castBtn.onclick = () => (method === 'coins' ? startCoins() : castByTime())
  for (const b of methodBtns) b.onclick = () => setMethod(b.dataset.method as Method)

  // words
  $('t-ic').textContent = L('I Ching', 'Kinh Dịch')
  $('t-ic-note').textContent = L('The Book of Changes, over two and a half thousand years old: think of a question, cast a hexagram by coins or by the time, and read the situation, the moving lines and where it heads. A way to reflect on a situation, not to know the future; it has no scientific basis.',
    'Kinh Dịch, sách về sự biến đổi có từ hơn hai nghìn năm trăm năm: nghĩ về một câu hỏi, lập quẻ bằng đồng xu hoặc theo thời gian, rồi xem tình thế, hào động và hướng đi. Là cách để suy ngẫm, không phải để biết trước tương lai; nó không có cơ sở khoa học.')
  $('l-ic-q').textContent = L(`Your question (optional, up to ${MAX_ICHING_QUESTION} characters)`, `Câu hỏi của bạn (không bắt buộc, tối đa ${MAX_ICHING_QUESTION} ký tự)`)
  q.placeholder = L('e.g. Is this the right time to change jobs?', 'Ví dụ: Đây có phải lúc nên đổi việc không?')
  $('ic-q-hint').textContent = L('One matter per cast; a clear, sincere question reads best.', 'Mỗi việc một quẻ; câu hỏi rõ ràng, thành tâm thì dễ luận hơn.')
  $('l-ic-method').textContent = L('How to cast', 'Cách lập quẻ')
  for (const b of methodBtns) b.textContent = b.dataset.method === 'coins' ? L('Three coins', 'Gieo đồng xu') : L('By the time (Mai Hoa)', 'Theo giờ (Mai Hoa)')
  $('t-ic-list').textContent = L('The hexagram, what to read', 'Lời quẻ, lời hào cần đọc')
  $('ic-ai').textContent = L('Reading by AI', 'Luận quẻ bằng AI')
  $('ic-ai-intro').textContent = L('A reading of this hexagram and your question, written by a language model: the answer or overview, what the hexagram says, what to watch and advice. Kept in your account (signed in; 5 AI readings a day in all), and you can ask follow-up questions.',
    'Bài luận quẻ theo câu hỏi của bạn, do mô hình ngôn ngữ viết: trả lời câu hỏi, quẻ nói gì, điều cần lưu ý và lời khuyên. Được lưu trong tài khoản (cần đăng nhập; tổng cộng 5 lượt luận giải AI mỗi ngày), và bạn có thể hỏi thêm.')

  try { setMethod(localStorage.getItem('iching-method') === 'time' ? 'time' : 'coins') } catch { setMethod('coins') }
  try {
    const s = JSON.parse(localStorage.getItem('iching-cast') ?? 'null') as Cast | null
    if (s && (s.method === 'coins' || s.method === 'time') && Array.isArray(s.lines) && s.lines.length === 6 && s.lines.every((l) => l >= 6 && l <= 9)) { cast = s; q.value = s.question ?? ''; render(s, s.lines) }
  } catch { /* nothing kept */ }
}
