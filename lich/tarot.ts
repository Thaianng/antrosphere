// Tarot: pick a spread, ask a question (or not), draw from a shuffled deck; the cards turn over one by one and each one's
// meaning at its position is listed below. The cards are drawn here (SVG, in the page's colours): the major arcana each a
// constellation of its own, the minor arcana their suit's sign laid out like playing-card pips, the court cards crowned.
// The AI reading and follow-up questions come from lich/ai.ts, as for the charts.
import { DECK, SPREADS, draw, drawnName, MAX_TAROT_QUESTION, type Drawn, type Spread } from '../src/tarot.ts'
import { aiReadings } from './ai.ts'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
type State = { spread: Spread; question: string; cards: Drawn }

const GOLD = '#e8c27a', INK = '#f3e6c8'
const SUIT_ICON = [
  '<path d="M12 2.5v19M12 7l3.2-2.6M12 11.5l-3.2-2.6M12 16l3.2-2.6"/><circle cx="12" cy="2.5" r="1.2"/>', // wands
  '<path d="M6 4h12l-1.3 6.2a4.8 4.8 0 0 1-9.4 0zM12 15v4.5M8.2 20.5h7.6"/>', // cups
  '<path d="M12 2l1.7 3.2v10h-3.4v-10zM7.2 15.2h9.6M12 15.2V21"/>', // swords
  `<circle cx="12" cy="12" r="9"/><path d="${[...Array(5)].map((_, i) => { const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5; return `${i ? 'L' : 'M'}${(12 + 6.5 * Math.cos(a)).toFixed(2)} ${(12 + 6.5 * Math.sin(a)).toFixed(2)}` }).join('')}Z"/>`, // pentacles
]
/** Pip positions for 1–10, x and y in −1…1. */
const PIPS: [number, number][][] = [
  [[0, 0]], [[0, -0.6], [0, 0.6]], [[0, -0.7], [0, 0], [0, 0.7]], [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]],
  [[-0.5, -0.55], [0.5, -0.55], [0, 0], [-0.5, 0.55], [0.5, 0.55]],
  [[-0.5, -0.7], [0.5, -0.7], [-0.5, 0], [0.5, 0], [-0.5, 0.7], [0.5, 0.7]],
  [[-0.5, -0.7], [0.5, -0.7], [0, -0.35], [-0.5, 0], [0.5, 0], [-0.5, 0.7], [0.5, 0.7]],
  [[-0.5, -0.7], [0.5, -0.7], [0, -0.35], [-0.5, 0], [0.5, 0], [0, 0.35], [-0.5, 0.7], [0.5, 0.7]],
  [[-0.5, -0.75], [0.5, -0.75], [-0.5, -0.25], [0.5, -0.25], [0, 0], [-0.5, 0.25], [0.5, 0.25], [-0.5, 0.75], [0.5, 0.75]],
  [[-0.5, -0.75], [0.5, -0.75], [0, -0.5], [-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25], [0, 0.5], [-0.5, 0.75], [0.5, 0.75]],
]
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
/** A small seeded random (mulberry32), so each major card keeps its constellation. */
const seeded = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32 }
const icon = (s: number, x: number, y: number, k: number) => `<g transform="translate(${x - 12 * k} ${y - 12 * k}) scale(${k})" fill="none" stroke="${GOLD}" stroke-width="${(1.5 / k).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${SUIT_ICON[s]}</g>`

/** A card's face, 120 × 200. */
function face(id: number, VI: boolean) {
  const c = DECK[id], k = VI ? 1 : 0, name = c.name[k]
  let art = '', top = ''
  if (c.major) {
    top = ROMAN[c.num]
    const r = seeded(id * 7919 + 17), n = 5 + (id % 4), pts: [number, number][] = []
    while (pts.length < n) { const a = r() * 2 * Math.PI, d = 8 + r() * 30, p: [number, number] = [60 + d * Math.cos(a), 98 + d * Math.sin(a) * 1.25]; if (pts.every(([x, y]) => Math.hypot(x - p[0], y - p[1]) > 14)) pts.push(p) }
    pts.sort((a, b) => Math.atan2(a[1] - 98, a[0] - 60) - Math.atan2(b[1] - 98, b[0] - 60))
    art = `<circle cx="60" cy="98" r="44" fill="rgba(255,184,107,0.07)" stroke="rgba(232,194,122,0.35)" stroke-width="0.6"/>`
      + `<path d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')}${id % 3 ? '' : 'Z'}" fill="none" stroke="rgba(232,194,122,0.55)" stroke-width="0.8"/>`
      + pts.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.3 + (i % 3) * 0.7).toFixed(1)}" fill="${INK}"/>`).join('')
  } else if (c.num <= 10) {
    top = c.num === 1 ? 'A' : String(c.num)
    const k2 = c.num === 1 ? 1.9 : c.num <= 3 ? 1 : 0.78
    art = PIPS[c.num - 1].map(([x, y]) => icon(c.suit, 60 + x * 30, 98 + y * 48, k2)).join('')
  } else {
    const court = c.num - 11 // page, knight, queen, king
    top = VI ? ['TĐ', 'HS', 'HH', 'V'][court] : ['P', 'Kn', 'Q', 'K'][court]
    const pts = court + 1, w = 16 + court * 6, x0 = 60 - w / 2
    const crown = `M${x0} 70${[...Array(pts)].map((_, i) => ` L${(x0 + (w * (i + 0.5)) / pts).toFixed(1)} 58 L${(x0 + (w * (i + 1)) / pts).toFixed(1)} 70`).join('')} Z`
    art = `<path d="${crown}" fill="rgba(232,194,122,0.18)" stroke="${GOLD}" stroke-width="1.2" stroke-linejoin="round"/>` + icon(c.suit, 60, 108, 1.7)
  }
  const long = name.length > 15
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><rect x="1" y="1" width="118" height="198" rx="9" fill="#0b1326" stroke="${GOLD}" stroke-width="1.4"/>`
    + `<rect x="6" y="6" width="108" height="188" rx="6" fill="none" stroke="rgba(232,194,122,0.35)" stroke-width="0.7"/>`
    + `<text x="60" y="24" text-anchor="middle" fill="${GOLD}" font-size="12" font-family="IBM Plex Mono, monospace" letter-spacing="1">${esc(top)}</text>`
    + art
    + `<text x="60" y="180" text-anchor="middle" fill="${INK}" font-size="${long ? 8.4 : 9.5}" font-family="Space Grotesk, sans-serif"${name.length > 18 ? ' textLength="104" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(name)}</text></svg>`
}
/** The back, the same for every card. */
const BACK = (() => {
  const r = seeded(4242), stars = [...Array(26)].map(() => `<circle cx="${(12 + r() * 96).toFixed(1)}" cy="${(12 + r() * 176).toFixed(1)}" r="${(0.4 + r() * 0.9).toFixed(1)}" fill="${INK}" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join('')
  const star = [...Array(16)].map((_, i) => { const a = (i * Math.PI) / 8, d = i % 2 ? 9 : 26; return `${i ? 'L' : 'M'}${(60 + d * Math.cos(a)).toFixed(1)} ${(100 + d * Math.sin(a)).toFixed(1)}` }).join('') + 'Z'
  return `<svg viewBox="0 0 120 200" aria-hidden="true"><rect x="1" y="1" width="118" height="198" rx="9" fill="#101a36" stroke="${GOLD}" stroke-width="1.4"/><rect x="6" y="6" width="108" height="188" rx="6" fill="none" stroke="rgba(232,194,122,0.35)" stroke-width="0.7"/>${stars}<circle cx="60" cy="100" r="34" fill="none" stroke="rgba(232,194,122,0.45)" stroke-width="0.8"/><path d="${star}" fill="rgba(232,194,122,0.22)" stroke="${GOLD}" stroke-width="0.9" stroke-linejoin="round"/></svg>`
})()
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
      card.innerHTML = `<span class="in"><span class="back">${BACK}</span><span class="face">${face(id, VI)}</span></span><span class="num" aria-hidden="true">${i + 1}</span>`
      card.onclick = () => { const li = list.children[i] as HTMLElement; li.classList.remove('lit'); void li.offsetWidth; li.classList.add('lit'); li.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' }) }
      cap.className = 'cap'; cap.textContent = pos[i][k]
      slot.append(card, cap)
      if (turn && !still()) setTimeout(() => card.classList.add('up'), 450 + i * 280)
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
