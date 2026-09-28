// Tarot: pick a spread, ask a question (or not), draw from a shuffled deck; the cards turn over one by one and each one's
// meaning at its position is listed below. The cards themselves are drawn in lich/tarot-art.ts.
// The AI reading and follow-up questions come from lich/ai.ts, as for the charts.
import { DECK, SPREADS, draw, drawnName, MAX_TAROT_QUESTION, type Drawn, type Spread } from '../src/tarot.ts'
import { aiReadings } from './ai.ts'
import { face, BACK } from './tarot-art.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
type State = { spread: Spread; question: string; cards: Drawn }

/** Icons for the tarot reading's four parts: overview, the cards, what to watch, advice. */
const TAROT_ICONS = ['<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', '<rect x="4" y="4" width="10" height="15" rx="1.5"/><path d="M17 7l3 1-3.5 12.5-6-1.6"/>',
  '<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17h.01"/>', '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>']

export function initTarot(ctx: Ctx) {
  const { VI, L, LOCALE } = ctx, k = VI ? 1 : 0
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const table = $('tr-table'), list = $('tr-list'), q = $<HTMLTextAreaElement>('tr-q'), drawBtn = $<HTMLButtonElement>('tr-draw')
  const spreadBtns = [...document.querySelectorAll<HTMLButtonElement>('#tr-spreads button')]
  let state: State | null = null, spread: Spread = 'three'
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  /** A few sparks flying off a card as it comes up. */
  const sparks = (slot: HTMLElement) => {
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('i'), a = (i / 12) * 2 * Math.PI + Math.random() * 0.5, d = 40 + Math.random() * 50
      s.className = 'spark'
      s.style.cssText = `--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d - 20).toFixed(0)}px;--t:${(0.7 + Math.random() * 0.5).toFixed(2)}s`
      s.onanimationend = () => s.remove()
      slot.append(s)
    }
  }
  const setSpread = (s: Spread) => { spread = s; for (const b of spreadBtns) b.setAttribute('aria-pressed', String(b.dataset.spread === s)) }
  /** Lay the draw out; `turn` turns the cards over one by one, else they're shown face up at once. */
  const render = (st: State, turn: boolean) => {
    const pos = SPREADS[st.spread].pos
    table.dataset.spread = st.spread
    table.replaceChildren(...st.cards.map(([id, rev], i) => {
      const slot = document.createElement('div'), card = document.createElement('button'), cap = document.createElement('span')
      slot.className = `slot s${i + 1}`; slot.style.gridArea = `c${i + 1}`
      card.type = 'button'; card.className = `tcard${rev ? ' rev' : ''}`
      card.setAttribute('aria-label', `${i + 1}. ${pos[i][k]}: ${drawnName([id, rev], VI ? 'vi' : 'en')}`)
      card.innerHTML = `<span class="in"><span class="back">${BACK}</span><span class="face">${face(id, VI)}<span class="shine"></span></span></span><span class="num" aria-hidden="true">${i + 1}</span>`
      card.onclick = () => { const li = list.children[i] as HTMLElement; li.classList.remove('lit'); void li.offsetWidth; li.classList.add('lit'); li.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' }) }
      // the card leans toward a mouse over it, and the sheen follows
      card.onpointermove = (e) => {
        if (e.pointerType !== 'mouse' || still() || !card.classList.contains('up')) return
        const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height
        card.classList.add('tilt')
        card.style.setProperty('--rx', `${((0.5 - y) * 14).toFixed(1)}deg`); card.style.setProperty('--ry', `${((x - 0.5) * 14).toFixed(1)}deg`)
        card.style.setProperty('--sx', `${(100 - x * 100).toFixed(0)}%`); card.style.setProperty('--sy', `${(y * 100).toFixed(0)}%`)
      }
      card.onpointerleave = () => { card.classList.remove('tilt'); for (const v of ['--rx', '--ry']) card.style.removeProperty(v) }
      cap.className = 'cap'; cap.textContent = pos[i][k]
      slot.append(card, cap)
      if (turn && !still()) setTimeout(() => { card.classList.add('up'); setTimeout(() => sparks(slot), 330) }, 450 + i * 280)
      else card.classList.add('up')
      return slot
    }))
    list.replaceChildren(...st.cards.map(([id, rev], i) => {
      const li = document.createElement('li'), h = document.createElement('h4'), p = document.createElement('p'), small = document.createElement('small')
      small.textContent = pos[i][k]; h.append(small, drawnName([id, rev], VI ? 'vi' : 'en'))
      p.textContent = (rev ? DECK[id].rev : DECK[id].up)[k]
      li.append(h, p)
      return li
    }))
    table.hidden = list.hidden = false; $('tr-read').hidden = false
  }
  const save = () => { try { localStorage.setItem('tarot-draw', JSON.stringify(state)) } catch { /* not kept */ } }
  const request = () => state && { kind: 'tarot', name: 'Tarot', date: '', time: '', question: state.question, spread: state.spread, cards: state.cards }
  const ai = aiReadings({
    ctx, out: 'tr-ai-out', cta: 'tr-ai-cta', btn: 'tr-ai', saved: 'tr-ai-saved', kind: 'tarot', icons: TAROT_ICONS, request,
    key: (b) => JSON.stringify([b.spread, b.cards, b.question]),
    label: (b) => `${SPREADS[b.spread as Spread]?.name[k] ?? 'Tarot'} · ${b.question ? `«${b.question.length > 40 ? b.question.slice(0, 40) + '…' : b.question}»` : L('general reading', 'đọc chung')}${b.date ? ` · ${new Date(`${b.date}T${b.time || '00:00'}:00Z`).toLocaleDateString(LOCALE)}` : ''}`,
    open: (b) => {
      state = { spread: b.spread, question: b.question ?? '', cards: b.cards }; setSpread(b.spread); q.value = state.question; save()
      render(state, false); $('tr-read').scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
    examples: [['How do these cards fit together?', 'Các lá này liên kết với nhau thế nào?'], ['What should I focus on first?', 'Tôi nên tập trung vào điều gì trước?'], ['What small step can I take this week?', 'Tuần này tôi có thể làm một bước nhỏ nào?']],
    note: ['Written by a language model from the cards drawn and your question, so it can be wrong. Tarot is for reflection, not for telling the future. Kept in your account.', 'Do mô hình ngôn ngữ viết từ các lá đã rút và câu hỏi của bạn, nên có thể sai. Tarot để suy ngẫm, không phải để đoán trước tương lai. Đã lưu trong tài khoản của bạn.'],
  })
  drawBtn.onclick = () => {
    state = { spread, question: q.value.trim().slice(0, MAX_TAROT_QUESTION), cards: draw(spread) }
    save(); ai.sync(request()); render(state, true)
    table.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' })
  }
  for (const b of spreadBtns) b.onclick = () => setSpread(b.dataset.spread as Spread)

  // words
  $('t-tr').textContent = 'Tarot'
  $('t-tr-note').textContent = L('Think of a question, or leave it open, pick a spread and draw. The deck of 78 is shuffled on your device (each card may come up reversed). Tarot is a way to reflect on a situation, not a way to know the future; it has no scientific basis.',
    'Nghĩ về một câu hỏi (hoặc để trống), chọn cách trải bài rồi rút. Bộ 78 lá được xáo ngay trên máy bạn, mỗi lá có thể ra xuôi hoặc ngược. Tarot là cách để suy ngẫm về một tình huống, không phải để biết trước tương lai; nó không có cơ sở khoa học.')
  $('l-tr-q').textContent = L(`Your question (optional, up to ${MAX_TAROT_QUESTION} characters)`, `Câu hỏi của bạn (không bắt buộc, tối đa ${MAX_TAROT_QUESTION} ký tự)`)
  q.placeholder = L('e.g. How should I approach my work right now?', 'Ví dụ: Tôi nên nhìn nhận công việc hiện tại thế nào?')
  $('tr-q-hint').textContent = L('Open questions ("how", "what") work better than yes-or-no ones.', 'Câu hỏi mở ("thế nào", "điều gì") hợp với tarot hơn câu hỏi có/không.')
  $('l-tr-spread').textContent = L('Spread', 'Cách trải bài')
  for (const b of spreadBtns) { const s = SPREADS[b.dataset.spread as Spread]; b.textContent = `${s.name[k]} · ${s.pos.length}` }
  drawBtn.textContent = L('Shuffle and draw', 'Xáo và rút bài')
  $('t-tr-list').textContent = L('The cards, position by position', 'Ý nghĩa từng lá theo vị trí')
  $('tr-ai').textContent = L('Reading by AI', 'Luận giải bằng AI')
  $('tr-ai-intro').textContent = L('A reading of this spread and your question, written by a language model: an overview, what the cards say, what to watch and advice. Kept in your account (signed in; 5 AI readings a day in all), and you can ask follow-up questions.',
    'Bài luận giải trải bài này theo câu hỏi của bạn, do mô hình ngôn ngữ viết: tổng quan, các lá nói gì, điều cần lưu ý và lời khuyên. Được lưu trong tài khoản (cần đăng nhập; tổng cộng 5 lượt luận giải AI mỗi ngày), và bạn có thể hỏi thêm.')

  setSpread(spread)
  try {
    const s = JSON.parse(localStorage.getItem('tarot-draw') ?? 'null') as State | null
    if (s && s.spread in SPREADS && Array.isArray(s.cards) && s.cards.length === SPREADS[s.spread].pos.length && s.cards.every(([id]) => DECK[id])) { state = s; setSpread(s.spread); q.value = s.question; render(s, false) }
  } catch { /* nothing kept */ }
}
