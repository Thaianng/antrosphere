// Tarot: pick a spread, ask a question (or not), then either draw at once or pick the cards by hand from the shuffled deck
// laid out face down; the cards turn over one by one and each one's meaning at its position is listed below. The cards themselves are drawn in lich/tarot-art.ts.
// The AI reading and follow-up questions come from lich/ai.ts, as for the charts.
import { DECK, SPREADS, draw, shuffle, drawnName, MAX_TAROT_QUESTION, type Drawn, type Spread } from '../src/tarot.ts'
import { aiReadings } from './ai.ts'
import { face, BACK } from './tarot-art.ts'
import { shareButton } from './share.ts'
import { initTarotMachine } from './tarot-machine.ts'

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
  const fan = $('tr-fan'), pickBox = $('tr-pick'), status = $('tr-pick-status'), undo = $<HTMLButtonElement>('tr-undo')
  const modeBtns = [...document.querySelectorAll<HTMLButtonElement>('#tr-modes button')]
  let state: State | null = null, spread: Spread = 'three', mode: 'quick' | 'pick' = 'quick'
  /** Picking by hand: the deck shuffled (each card's side already set) and the places in it picked so far, in order. */
  let deck: Drawn = [], picked: number[] = []
  let finishPick = 0
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const machine = document.documentElement.dataset.area === 'explore' ? initTarotMachine(ctx, () => drawBtn.click()) : null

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
  /** Lay the draw out; `turn` turns the cards over one by one, else they're shown face up at once. A draw not yet
   *  complete (picking by hand) shows its cards face down and the places still to fill as outlines, and no list. */
  const render = (st: State, turn: boolean) => {
    const pos = SPREADS[st.spread].pos, done = st.cards.length === pos.length
    table.dataset.spread = st.spread
    table.replaceChildren(...pos.map((p, i) => {
      const slot = document.createElement('div'), card = document.createElement('button'), cap = document.createElement('span')
      slot.className = `slot s${i + 1}`; slot.style.gridArea = `c${i + 1}`
      cap.className = 'cap'; cap.textContent = p[k]
      if (!st.cards[i]) {
        const hole = document.createElement('div')
        hole.className = 'tcard hole'; hole.setAttribute('aria-hidden', 'true'); hole.innerHTML = `<span class="num">${i + 1}</span>`
        slot.append(hole, cap)
        return slot
      }
      const [id, rev] = st.cards[i]
      card.type = 'button'; card.className = `tcard${rev ? ' rev' : ''}`
      card.setAttribute('aria-label', `${i + 1}. ${pos[i][k]}: ${done ? drawnName([id, rev], VI ? 'vi' : 'en') : L('face down', 'lá úp')}`)
      card.innerHTML = `<span class="in"><span class="back">${BACK}</span><span class="face">${face(id, VI)}<span class="shine"></span></span></span><span class="num" aria-hidden="true">${i + 1}</span>`
      card.onclick = () => { if (!done) return; const li = list.children[i] as HTMLElement; li.classList.remove('lit'); void li.offsetWidth; li.classList.add('lit'); li.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' }) }
      // the card leans toward a mouse over it, and the sheen follows
      card.onpointermove = (e) => {
        if (e.pointerType !== 'mouse' || still() || !card.classList.contains('up')) return
        const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height
        card.classList.add('tilt')
        card.style.setProperty('--rx', `${((0.5 - y) * 14).toFixed(1)}deg`); card.style.setProperty('--ry', `${((x - 0.5) * 14).toFixed(1)}deg`)
        card.style.setProperty('--sx', `${(100 - x * 100).toFixed(0)}%`); card.style.setProperty('--sy', `${(y * 100).toFixed(0)}%`)
      }
      card.onpointerleave = () => { card.classList.remove('tilt'); for (const v of ['--rx', '--ry']) card.style.removeProperty(v) }
      slot.append(card, cap)
      if (!done) { /* face down until all are picked */ }
      else if (turn && !still()) setTimeout(() => { card.classList.add('up'); setTimeout(() => sparks(slot), 330) }, 450 + i * 280)
      else card.classList.add('up')
      return slot
    }))
    table.hidden = false
    if (!done) { $('tr-read').hidden = true; return }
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
    open: (b) => reopen({ spread: b.spread as Spread, question: b.question ?? '', cards: b.cards as Drawn }),
    examples: [['How do these cards fit together?', 'Các lá này liên kết với nhau thế nào?'], ['What should I focus on first?', 'Tôi nên tập trung vào điều gì trước?'], ['What small step can I take this week?', 'Tuần này tôi có thể làm một bước nhỏ nào?']],
    note: ['Written by a language model from the cards drawn and your question, so it can be wrong. Tarot is for reflection, not for telling the future. Kept in your account.', 'Do mô hình ngôn ngữ viết từ các lá đã rút và câu hỏi của bạn, nên có thể sai. Tarot để suy ngẫm, không phải để đoán trước tương lai. Đã lưu trong tài khoản của bạn.'],
  })
  $('tr-share').append(shareButton(L, () => {
    if (!state) return null
    const pos = SPREADS[state.spread].pos, few = state.cards.length <= 3
    return {
      kicker: `Tarot · ${SPREADS[state.spread].name[k]}`, title: state.question || L('My spread', 'Trải bài của tôi'),
      art: state.cards.map(([id, rev], i) => ({ svg: face(id, VI), ratio: 0.6, turn: rev, cap: state!.cards.length <= 5 ? pos[i][k] : undefined })),
      lines: state.cards.map(([id, rev], i) => ({ head: `${few ? '' : `${i + 1}. `}${pos[i][k]}: ${drawnName([id, rev], VI ? 'vi' : 'en')}`, text: few ? (rev ? DECK[id].rev : DECK[id].up)[k] : undefined })),
    }
  }, () => `tarot-${state?.spread ?? ''}`))
  /** A draw from before (a saved reading or the history) laid out again. */
  const reopen = (b: State) => {
    state = { spread: b.spread, question: b.question ?? '', cards: b.cards }; setSpread(b.spread); q.value = state.question; save(); ai.sync(request())
    render(state, false); $('tr-read').scrollIntoView({ behavior: 'smooth', block: 'start' })
    machine?.restore(state.cards)
  }
  /** A complete draw, however it was made: kept, read and turned over, and (signed in) added to the history. */
  const done = (cards: Drawn) => {
    state = { spread, question: q.value.trim().slice(0, MAX_TAROT_QUESTION), cards }
    save(); ai.sync(request()); render(state, true)
    machine?.deal(cards)
    api('tarot', 'POST', state).then((r) => { if (r?.ok) loadHist() })
  }

  // the history: the spreads drawn while signed in, newest first; one opens it again
  type Past = State & { id: number; created: number }
  const api = (path: string, method = 'GET', body?: unknown) => fetch(`/api/${path}`, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }).catch(() => null)
  const hist = document.createElement('details'), sum = document.createElement('summary'), hl = document.createElement('ul')
  hist.className = 'tr-hist'; hist.hidden = true; hl.className = 'tr-hist-list'; hist.append(sum, hl); $('tarot').append(hist)
  let past: Past[] = []
  const showHist = () => {
    hist.hidden = !past.length
    sum.textContent = `${L('Your past spreads', 'Lịch sử trải bài')} (${past.length}${past.length >= 50 ? '+' : ''})`
    hl.replaceChildren(...past.map((d) => {
      const li = document.createElement('li'), open = document.createElement('button'), del = document.createElement('button'), when = document.createElement('small'), what = document.createElement('b'), cards = document.createElement('span')
      open.type = del.type = 'button'
      when.textContent = new Date(d.created).toLocaleString(LOCALE, { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      what.textContent = `${SPREADS[d.spread]?.name[k] ?? 'Tarot'}${d.question ? ` · «${d.question.length > 60 ? d.question.slice(0, 60) + '…' : d.question}»` : ''}`
      cards.textContent = d.cards.map((c) => drawnName(c, VI ? 'vi' : 'en')).join(' · ')
      open.append(when, what, cards); open.onclick = () => reopen(d)
      del.className = 'x'; del.textContent = '×'; del.setAttribute('aria-label', L('Delete from the history', 'Xoá khỏi lịch sử'))
      del.onclick = async () => { if ((await api(`tarot/${d.id}`, 'DELETE'))?.ok) { past = past.filter((x) => x !== d); showHist() } }
      li.append(open, del)
      return li
    }))
  }
  const loadHist = async () => { const r = await api('tarot'); if (r?.ok) { past = (await r.json() as { draws: Past[] }).draws.filter((d) => d.spread in SPREADS); showHist() } }
  loadHist()

  // picking by hand
  const pickStatus = () => {
    const pos = SPREADS[spread].pos, n = picked.length
    render({ spread, question: '', cards: picked.map((i) => deck[i]) }, false)
    status.textContent = n < pos.length ? L(`Pick card ${n + 1} of ${pos.length}: ${pos[n][0]}`, `Chọn lá ${n + 1}/${pos.length}: ${pos[n][1]}`) : L('All picked. Turning them over…', 'Đã chọn đủ. Đang lật bài…')
    undo.hidden = !n || n === pos.length
  }
  /** The fan: an arc when all 78 fit across, else a strip to swipe along with enough of each card showing to tap. */
  const layoutFan = () => {
    const cards = [...fan.children] as HTMLElement[], fw = cards[0]?.offsetWidth, n = cards.length
    if (!fw || pickBox.hidden) return
    const fit = (fan.clientWidth - 32 - fw) / (n - 1), arc = fit >= 12 && !matchMedia('(pointer: coarse)').matches
    const step = arc ? Math.min(fit, fw * 0.6) : matchMedia('(pointer: coarse)').matches ? 34 : 26
    fan.style.setProperty('--step', `${step.toFixed(1)}px`); fan.classList.toggle('arc', arc)
    cards.forEach((c, i) => { const t = i / (n - 1) - 0.5; c.style.setProperty('--a', arc ? `${(t * 26).toFixed(2)}deg` : '0deg'); c.style.setProperty('--y', arc ? `${(t * t * 70).toFixed(1)}px` : '0px') })
    $('tr-pick-hint').textContent = arc ? '' : L('Swipe along the deck to see more cards.', 'Vuốt ngang bộ bài để xem thêm lá.')
  }
  const startPick = () => {
    clearTimeout(finishPick)
    deck = shuffle(); picked = []
    machine?.ready()
    fan.replaceChildren(...deck.map((_, i) => {
      const b = document.createElement('button')
      b.type = 'button'; b.className = 'fcard'; b.innerHTML = BACK; b.tabIndex = i ? -1 : 0; b.style.setProperty('--i', String(i))
      b.id = `tr-pick-${i}`
      b.setAttribute('aria-label', L(`Face-down card ${i + 1} of ${deck.length}`, `Lá úp thứ ${i + 1}/${deck.length}`))
      b.onclick = () => take(i, b)
      return b
    }))
    pickBox.hidden = false; fan.classList.remove('deal'); void fan.offsetWidth; fan.classList.add('deal')
    layoutFan(); fan.scrollLeft = (fan.scrollWidth - fan.clientWidth) / 2; pickStatus()
    table.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' })
  }
  const take = (i: number, b: HTMLButtonElement) => {
    const pos = SPREADS[spread].pos
    if (picked.length >= pos.length || picked.includes(i)) return
    const from = b.getBoundingClientRect()
    picked.push(i); b.classList.add('taken'); b.tabIndex = -1
    machine?.feed(deck[i], picked.length, pos.length)
    const next = ([...fan.children] as HTMLButtonElement[]).find((c, j) => j > i && !c.classList.contains('taken')) ?? ([...fan.children] as HTMLButtonElement[]).find((c) => !c.classList.contains('taken'))
    if (next) { next.tabIndex = 0; if (document.activeElement === b) next.focus({ preventScroll: true }) }
    pickStatus()
    // fly from the fan to its place (translate and scale are outside the card's own transform, so a crossing card works too)
    const card = table.querySelector<HTMLElement>(`.slot.s${picked.length} .tcard`)
    if (card && !still()) {
      const to = card.getBoundingClientRect()
      card.animate([{ translate: `${(from.left + from.width / 2 - to.left - to.width / 2).toFixed(0)}px ${(from.top + from.height / 2 - to.top - to.height / 2).toFixed(0)}px`, scale: String(b.offsetWidth / card.offsetWidth) }, { translate: '0 0', scale: '1' }], { duration: 520, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' })
    }
    if (picked.length === pos.length) finishPick = window.setTimeout(() => { pickBox.hidden = true; done(picked.map((j) => deck[j])) }, still() ? 0 : 750)
  }
  undo.onclick = () => {
    clearTimeout(finishPick)
    const i = picked.pop(), b = i === undefined ? null : fan.children[i] as HTMLButtonElement
    if (!b) return
    b.classList.remove('taken'); pickStatus()
    if (picked.length) machine?.feed(deck[picked[picked.length - 1]], picked.length, SPREADS[spread].pos.length)
    else machine?.ready()
  }
  // one stop in the tab order; the arrows move along the deck
  fan.onkeydown = (e) => {
    const cards = ([...fan.children] as HTMLButtonElement[]).filter((c) => !c.classList.contains('taken')), at = cards.indexOf(document.activeElement as HTMLButtonElement)
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: cards.length - 1 }[e.key]
    if (to === undefined || at < 0) return
    e.preventDefault()
    const c = cards[Math.max(0, Math.min(cards.length - 1, to))]
    for (const x of fan.children) (x as HTMLElement).tabIndex = -1
    c.tabIndex = 0; c.focus(); c.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  addEventListener('resize', layoutFan)
  /** Leave picking (a new spread or way of drawing): the last complete draw comes back, if any. */
  const stopPick = () => {
    clearTimeout(finishPick)
    if (pickBox.hidden) return
    pickBox.hidden = true; picked = []
    if (state) render(state, false); else table.hidden = true
    machine?.restore(state?.cards ?? [])
  }

  const setSpread = (s: Spread) => { if (s !== spread) stopPick(); spread = s; for (const b of spreadBtns) b.setAttribute('aria-pressed', String(b.dataset.spread === s)) }
  const setMode = (m: 'quick' | 'pick') => {
    if (m !== mode) stopPick()
    mode = m; for (const b of modeBtns) b.setAttribute('aria-pressed', String(b.dataset.mode === m))
    drawBtn.textContent = m === 'pick' ? L('Shuffle and lay out', 'Xáo và trải bài') : L('Shuffle and draw', 'Xáo và rút bài')
    try { localStorage.setItem('tarot-mode', m) } catch { /* not kept */ }
  }
  drawBtn.onclick = () => {
    if (mode === 'pick') return startPick()
    done(draw(spread))
    $('tr-machine').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'center' })
  }
  for (const b of spreadBtns) b.onclick = () => setSpread(b.dataset.spread as Spread)
  for (const b of modeBtns) b.onclick = () => setMode(b.dataset.mode as 'quick' | 'pick')

  // words
  $('t-tr').textContent = 'Tarot'
  $('t-tr-note').textContent = L('Think of a question, or leave it open, pick a spread and draw. The deck of 78 is shuffled on your device (each card may come up reversed). Tarot is a way to reflect on a situation, not a way to know the future; it has no scientific basis.',
    'Nghĩ về một câu hỏi (hoặc để trống), chọn cách trải bài rồi rút. Bộ 78 lá được xáo ngay trên máy bạn, mỗi lá có thể ra xuôi hoặc ngược. Tarot là cách để suy ngẫm về một tình huống, không phải để biết trước tương lai; nó không có cơ sở khoa học.')
  $('l-tr-q').textContent = L(`Your question (optional, up to ${MAX_TAROT_QUESTION} characters)`, `Câu hỏi của bạn (không bắt buộc, tối đa ${MAX_TAROT_QUESTION} ký tự)`)
  q.placeholder = L('e.g. How should I approach my work right now?', 'Ví dụ: Tôi nên nhìn nhận công việc hiện tại thế nào?')
  $('tr-q-hint').textContent = L('Open questions ("how", "what") work better than yes-or-no ones.', 'Câu hỏi mở ("thế nào", "điều gì") hợp với tarot hơn câu hỏi có/không.')
  $('l-tr-spread').textContent = L('Spread', 'Cách trải bài')
  for (const b of spreadBtns) { const s = SPREADS[b.dataset.spread as Spread]; b.textContent = `${s.name[k]} · ${s.pos.length}` }
  $('l-tr-mode').textContent = L('How to draw', 'Cách rút')
  for (const b of modeBtns) b.textContent = b.dataset.mode === 'pick' ? L('Pick by hand', 'Tự chọn lá') : L('Quick draw', 'Rút nhanh')
  undo.textContent = L('Put back the last card', 'Bỏ lá vừa chọn')
  $('t-tr-list').textContent = L('The cards, position by position', 'Ý nghĩa từng lá theo vị trí')
  $('tr-ai').textContent = L('Reading by AI', 'Luận giải bằng AI')
  $('tr-ai-intro').textContent = L('A reading of this spread and your question, written by a language model: an overview, what the cards say, what to watch and advice. Kept in your account (signed in; 5 AI readings a day in all), and you can ask follow-up questions.',
    'Bài luận giải trải bài này theo câu hỏi của bạn, do mô hình ngôn ngữ viết: tổng quan, các lá nói gì, điều cần lưu ý và lời khuyên. Được lưu trong tài khoản (cần đăng nhập; tổng cộng 5 lượt luận giải AI mỗi ngày), và bạn có thể hỏi thêm.')

  setSpread(spread)
  try { setMode(localStorage.getItem('tarot-mode') === 'pick' ? 'pick' : 'quick') } catch { setMode('quick') }
  try {
    const s = JSON.parse(localStorage.getItem('tarot-draw') ?? 'null') as State | null
    if (s && s.spread in SPREADS && Array.isArray(s.cards) && s.cards.length === SPREADS[s.spread].pos.length && s.cards.every(([id]) => DECK[id])) { state = s; setSpread(s.spread); q.value = s.question; render(s, false); machine?.restore(s.cards) }
  } catch { /* nothing kept */ }
}
