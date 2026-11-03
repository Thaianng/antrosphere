// Tarot: prepare, shuffle, deal face down, reveal, then read. The machine and the spread share each transfer.
import { AI_CALLS_PER_DAY } from '../src/ai-quota.ts'
import { DECK, SPREADS, cleanTarot, shuffle, drawnName, MAX_TAROT_QUESTION, type Drawn, type Spread } from '../src/tarot.ts'
import { aiReadings } from './ai.ts'
import { face, BACK } from './tarot-art.ts'
import { shareButton } from './share.ts'
import { initTarotMachine } from './tarot-machine.ts'
import { initTarotTable } from './tarot-table.ts'
import './tarot.css'

type Ctx = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
type State = { spread: Spread; question: string; cards: Drawn }
type Phase = 'ready' | 'shuffling' | 'dealing' | 'picking' | 'revealing' | 'opening' | 'read'

/** Icons for the tarot reading's four parts: overview, the cards, what to watch, advice. */
const TAROT_ICONS = ['<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', '<rect x="4" y="4" width="10" height="15" rx="1.5"/><path d="M17 7l3 1-3.5 12.5-6-1.6"/>',
  '<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17h.01"/>', '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>']

export function initTarot(ctx: Ctx) {
  const { VI, L, LOCALE } = ctx, k = VI ? 1 : 0
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const table = $('tr-table'), q = $<HTMLTextAreaElement>('tr-q'), drawBtn = $<HTMLButtonElement>('tr-draw')
  const motion = $<HTMLInputElement>('tr-motion'), skip = $<HTMLButtonElement>('tr-skip')
  motion.checked = localStorage.getItem('tarot-motion') !== 'none'
  const spreadBtns = [...document.querySelectorAll<HTMLButtonElement>('#tr-spreads button')]
  const fan = $('tr-fan'), pickBox = $('tr-pick'), status = $('tr-pick-status'), undo = $<HTMLButtonElement>('tr-undo')
  const modeBtns = [...document.querySelectorAll<HTMLButtonElement>('#tr-modes button')]
  let state: State | null = null, spread: Spread = 'three', mode: 'quick' | 'pick' = 'quick'
  /** Picking by hand: the deck shuffled (each card's side already set) and the places in it picked so far, in order. */
  let deck: Drawn = [], picked: number[] = []
  let phase: Phase = 'ready', revealed: number[] = [], dealt = 0, question = '', session = 0, revealTimers: number[] = []
  let motionSkipped = !motion.checked, skipFocus = false
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const machine = document.documentElement.dataset.area === 'explore' ? initTarotMachine(ctx, () => drawBtn.click()) : null

  const spreadTable = initTarotTable(ctx, i => selectCard(i))
  if (motionSkipped) { machine?.skipMotion(); spreadTable.skipMotion() }
  const render = (st: State): void => spreadTable.layout(st.spread, st.cards, revealed)
  const save = (): void => localStorage.setItem('tarot-draw', JSON.stringify({ ...state, revealed }))
  const update = (next: Phase): void => {
    phase = next
    const n = SPREADS[spread].pos.length, busy = phase === 'shuffling' || phase === 'dealing' || phase === 'opening'
    $('tarot').dataset.phase = phase
    $('tr-workspace').setAttribute('aria-busy', String(busy))
    const step = phase === 'ready' ? 0 : phase === 'shuffling' || phase === 'dealing' || phase === 'picking' ? 1 : phase === 'read' ? 3 : 2
    for (const [i, li] of [...$('tr-steps').children].entries()) {
      li.classList.toggle('current', i === step); li.classList.toggle('done', i < step)
      if (i === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current')
    }
    const messages: Record<Phase, string> = {
      ready: L('Choose a spread, then shuffle to begin.', 'Chọn cách trải bài, rồi xáo để bắt đầu.'),
      shuffling: L('Shuffling all 78 cards…', 'Đang xáo bộ 78 lá…'),
      dealing: L(`Bringing your cards to the table: ${dealt}/${n}.`, `Đang đưa bài lên bàn: ${dealt}/${n} lá.`),
      picking: L(`Choose card ${dealt + 1}/${n}: ${SPREADS[spread].pos[dealt]?.[0]}.`, `Chọn lá ${dealt + 1}/${n}: ${SPREADS[spread].pos[dealt]?.[1]}.`),
      revealing: L('Your cards are ready. Reveal one, or reveal them all.', 'Các lá đã sẵn sàng. Lật từng lá, hoặc lật tất cả.'),
      opening: L('Revealing your spread…', 'Đang lật trải bài…'),
      read: L('Your spread is complete. Read each position, then explore with AI.', 'Trải bài đã mở đủ. Đọc từng vị trí, rồi tìm hiểu thêm với AI.'),
    }
    $('tr-status').textContent = messages[phase]
    $('tr-spread-title').textContent = SPREADS[spread].name[k]
    $('tr-progress').textContent = phase === 'revealing' || phase === 'opening' || phase === 'read'
      ? L(`${revealed.length}/${n} revealed`, `${revealed.length}/${n} lá đã lật`) : L(`${dealt}/${n} dealt`, `${dealt}/${n} lá đã rút`)
    $('tr-table-hint').textContent = phase === 'ready' ? L('Each outline is a position in your spread.', 'Mỗi ô là một vị trí trong trải bài.') : phase === 'picking' || phase === 'dealing' || phase === 'shuffling'
      ? L('The cards stay face down until the spread is complete.', 'Các lá giữ úp cho đến khi rút đủ.') : L('Select a card to reveal it or return to its meaning.', 'Chạm vào lá bài để lật hoặc xem lại ý nghĩa.')
    drawBtn.textContent = phase === 'ready' ? mode === 'pick' ? L('Shuffle to choose', 'Xáo để tự chọn') : L(`Shuffle & draw ${n}`, `Xáo & rút ${n} lá`)
      : phase === 'read' ? L('New spread', 'Trải bài mới') : phase === 'revealing' ? L('Reveal all', 'Lật tất cả') : phase === 'picking' ? L('Choose from the deck', 'Chọn lá trong bộ bài') : L('In progress…', 'Đang thực hiện…')
    drawBtn.disabled = !['ready', 'revealing', 'read'].includes(phase)
    drawBtn.hidden = phase === 'picking'
    $('tr-reset').hidden = phase === 'ready' || phase === 'read'
    skip.hidden = !busy || motionSkipped || still()
    motion.disabled = phase !== 'ready'
    q.readOnly = phase !== 'ready'
    for (const b of [...spreadBtns, ...modeBtns]) b.disabled = phase !== 'ready'
    for (const [i, b] of [...fan.children].entries()) (b as HTMLButtonElement).disabled = phase !== 'picking' || picked.includes(i)
    for (const b of table.querySelectorAll<HTMLButtonElement>('button')) b.disabled = phase !== 'revealing' && phase !== 'read'
    undo.disabled = busy; undo.hidden = !picked.length || phase !== 'picking'
    $('tr-read').hidden = !revealed.length
    $('tr-share').hidden = phase !== 'read'
    $('tr-ai-cta').hidden = phase !== 'read' || ai.shown()
    machine?.setAction({ label: drawBtn.textContent, disabled: drawBtn.disabled })
  }
  const selectCard = (i: number): void => {
    if (!state || (phase !== 'revealing' && phase !== 'read')) return
    machine?.inspect(state.cards[i], i, state.cards.length)
    if (revealed.includes(i)) { spreadTable.highlight(i); return }
    revealCard(i)
  }
  const revealCard = (i: number): void => {
    if (!state || revealed.includes(i)) return
    revealed = [...revealed, i]; spreadTable.reveal(i); save()
    update(revealed.length === state.cards.length ? 'read' : phase)
  }
  const revealAll = (): void => {
    for (const timer of revealTimers) clearTimeout(timer)
    revealTimers = []
    update('opening')
    const remaining = state!.cards.map((_, i) => i).filter(i => !revealed.includes(i))
    if (motionSkipped || still()) {
      for (const i of remaining) revealCard(i)
      const last = remaining.at(-1)
      if (last !== undefined) machine?.inspect(state!.cards[last], last, state!.cards.length)
      return
    }
    revealTimers = remaining.map((i, order) => window.setTimeout(() => {
      revealCard(i)
      if (order === remaining.length - 1) { revealTimers = []; machine?.inspect(state!.cards[i], i, state!.cards.length) }
    }, order * 65))
  }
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
  /** Saved readings reopen as a completed spread; a fresh draw waits for the reader's reveal. */
  const reopen = (b: State): void => {
    reset(); setSpread(b.spread)
    state = { spread: b.spread, question: b.question, cards: b.cards }
    question = state.question; q.value = question; dealt = state.cards.length; revealed = state.cards.map((_, i) => i)
    render(state); save(); ai.sync(request()); machine?.restore(dealt, dealt); machine?.inspect(state.cards[dealt - 1], dealt - 1, dealt)
    update('read'); $('tr-read').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' })
  }
  const complete = (cards: Drawn): void => {
    state = { spread, question, cards }
    save(); ai.sync(request()); update('revealing')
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

  const reset = (): void => {
    session++; for (const timer of revealTimers) clearTimeout(timer); revealTimers = []
    machine?.ready(); spreadTable.resetMotion(); motionSkipped = !motion.checked; skipFocus = false
    if (motionSkipped) { machine?.skipMotion(); spreadTable.skipMotion() }
    state = null; revealed = []; picked = []; deck = []; dealt = 0; question = ''
    pickBox.hidden = true; fan.replaceChildren(); localStorage.removeItem('tarot-draw')
    render({ spread, question: '', cards: [] }); update('ready')
  }
  const pickStatus = (): void => {
    const pos = SPREADS[spread].pos
    status.textContent = L(`Choose card ${picked.length + 1}/${pos.length}: ${pos[picked.length][0]}`, `Chọn lá ${picked.length + 1}/${pos.length}: ${pos[picked.length][1]}`)
  }
  const startPick = (): void => {
    fan.replaceChildren(...deck.map((_, i) => {
      const b = document.createElement('button')
      b.type = 'button'; b.className = 'fcard'; b.innerHTML = BACK; b.tabIndex = i ? -1 : 0; b.id = `tr-pick-${i}`
      b.setAttribute('aria-label', L(`Face-down card ${i + 1} of ${deck.length}`, `Lá úp thứ ${i + 1}/${deck.length}`))
      b.onclick = () => take(i, b)
      return b
    }))
    pickBox.hidden = false; pickStatus(); update('picking')
    fan.scrollLeft = (fan.scrollWidth - fan.clientWidth) / 2
    pickBox.scrollIntoView({ behavior: motionSkipped || still() ? 'auto' : 'smooth', block: 'nearest' })
  }
  const take = async (i: number, b: HTMLButtonElement): Promise<void> => {
    if (phase !== 'picking' || picked.includes(i)) return
    const current = session, keyboard = b.matches(':focus-visible'), from = b.getBoundingClientRect()
    let landed: Promise<void> = Promise.resolve()
    picked = [...picked, i]; b.classList.add('taken'); b.tabIndex = -1; update('dealing')
    const arrive = (): void => {
      dealt = picked.length; render({ spread, question, cards: picked.map(j => deck[j]) })
      landed = spreadTable.arrive(dealt - 1, machine ? $('tm-card').getBoundingClientRect() : from)
    }
    if (machine) { if (!await machine.feed(picked.length, SPREADS[spread].pos.length, arrive)) return } else arrive()
    await landed
    if (current !== session) return
    if (picked.length === SPREADS[spread].pos.length) {
      pickBox.hidden = true; complete(picked.map(j => deck[j]))
      if (keyboard || skipFocus) { skipFocus = false; drawBtn.focus({ preventScroll: true }) }
    } else {
      pickStatus(); update('picking')
      const next = [...fan.querySelectorAll<HTMLButtonElement>('button')].find((c, j) => j > i && !c.disabled) ?? fan.querySelector<HTMLButtonElement>('button:not(:disabled)')!
      for (const c of fan.children) (c as HTMLElement).tabIndex = -1
      next.tabIndex = 0
      if (keyboard || skipFocus) { skipFocus = false; next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }
    }
  }
  undo.onclick = (): void => {
    const i = picked.at(-1)!
    picked = picked.slice(0, -1); dealt = picked.length
    const b = fan.children[i] as HTMLButtonElement; b.classList.remove('taken')
    for (const c of fan.children) (c as HTMLElement).tabIndex = -1
    b.tabIndex = 0
    render({ spread, question, cards: picked.map(j => deck[j]) }); machine?.restore(dealt, SPREADS[spread].pos.length); pickStatus(); update('picking')
    b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  fan.onkeydown = (e): void => {
    const cards = [...fan.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')], at = cards.indexOf(document.activeElement as HTMLButtonElement)
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: cards.length - 1 }[e.key]
    if (to === undefined || at < 0) return
    e.preventDefault()
    for (const c of fan.children) (c as HTMLElement).tabIndex = -1
    const c = cards[Math.max(0, Math.min(cards.length - 1, to))]
    c.tabIndex = 0; c.focus(); c.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  const setSpread = (s: Spread): void => {
    spread = s
    for (const b of spreadBtns) b.setAttribute('aria-pressed', String(b.dataset.spread === s))
    if (phase === 'ready') { render({ spread, question: '', cards: [] }); update('ready') }
  }
  const setMode = (m: 'quick' | 'pick'): void => {
    mode = m
    for (const b of modeBtns) b.setAttribute('aria-pressed', String(b.dataset.mode === m))
    localStorage.setItem('tarot-mode', m); update(phase)
  }
  drawBtn.onclick = async (): Promise<void> => {
    if (phase === 'read') { reset(); q.focus({ preventScroll: true }); return }
    if (phase === 'revealing') { revealAll(); return }
    if (phase !== 'ready') return
    const current = ++session, keyboard = document.activeElement?.matches(':focus-visible') === true
    deck = shuffle(); picked = []; revealed = []; dealt = 0; question = q.value.trim().slice(0, MAX_TAROT_QUESTION)
    update('shuffling')
    if (machine && !await machine.shuffle()) return
    if (current !== session) return
    if (mode === 'pick') {
      startPick()
      if (keyboard || skipFocus) { skipFocus = false; const first = fan.children[0] as HTMLButtonElement; first.focus({ preventScroll: true }); first.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }
      return
    }
    const cards = deck.slice(0, SPREADS[spread].pos.length)
    let landed: Promise<void> = Promise.resolve()
    update('dealing')
    const arrive = (i: number): void => {
      dealt = i + 1; render({ spread, question, cards: cards.slice(0, dealt) })
      landed = spreadTable.arrive(i, machine ? $('tm-card').getBoundingClientRect() : null); update('dealing')
    }
    if (machine) { if (!await machine.deal(cards, arrive)) return } else for (let i = 0; i < cards.length; i++) arrive(i)
    await landed
    if (current !== session) return
    complete(cards)
    if (keyboard || skipFocus) { skipFocus = false; drawBtn.focus({ preventScroll: true }) }
  }
  motion.onchange = (): void => {
    localStorage.setItem('tarot-motion', motion.checked ? 'full' : 'none'); motionSkipped = !motion.checked
    if (motionSkipped) { machine?.skipMotion(); spreadTable.skipMotion() }
    else { machine?.ready(); spreadTable.resetMotion() }
  }
  skip.onclick = (): void => {
    skipFocus = skip.matches(':focus-visible'); motion.checked = false; motionSkipped = true
    localStorage.setItem('tarot-motion', 'none'); machine?.skipMotion(); spreadTable.skipMotion()
    if (phase === 'opening') {
      revealAll()
      if (skipFocus) { skipFocus = false; drawBtn.focus({ preventScroll: true }) }
    } else update(phase)
  }
  $('tr-reset').onclick = reset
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
  $('tr-ai-intro').textContent = L(`A reading of this spread and your question, written by a language model: an overview, what the cards say, what to watch and advice. Kept in your account (sign in; ${AI_CALLS_PER_DAY} free AI calls per day shared by all features, including follow-up questions; resets at 00:00 Vietnam time).`,
    `Bài luận giải trải bài này theo câu hỏi của bạn, do mô hình ngôn ngữ viết: tổng quan, các lá nói gì, điều cần lưu ý và lời khuyên. Được lưu trong tài khoản (cần đăng nhập; ${AI_CALLS_PER_DAY} lượt AI miễn phí mỗi ngày dùng chung mọi chức năng, kể cả hỏi thêm; cấp lại lúc 00:00 giờ Việt Nam).`)

  const steps = [['Prepare', 'Chuẩn bị'], ['Shuffle & draw', 'Xáo & rút'], ['Reveal', 'Lật bài'], ['Read', 'Đọc trải bài']]
  for (const [i, li] of [...$('tr-steps').children].entries()) li.textContent = L(steps[i][0], steps[i][1])
  $('tr-steps').setAttribute('aria-label', L('Your Tarot reading, in four steps', 'Bốn bước trải bài Tarot'))
  $('tr-reset').textContent = L('Start over', 'Bắt đầu lại')
  $('tr-motion-label').textContent = L('Show animation', 'Xem chuyển động')
  skip.textContent = L('Skip animation', 'Bỏ qua chuyển động')
  $('tr-pick-hint').textContent = L('Swipe along the deck, or use the arrow keys. Every card is face down.', 'Vuốt ngang bộ bài, hoặc dùng phím mũi tên. Tất cả các lá đều úp.')
  setSpread(spread); setMode(localStorage.getItem('tarot-mode') === 'pick' ? 'pick' : 'quick')
  const stored = JSON.parse(localStorage.getItem('tarot-draw') ?? 'null') as (State & { revealed?: number[] }) | null
  if (stored) {
    const cleaned = cleanTarot(stored, new Date())
    if (!cleaned) throw new TypeError('The saved Tarot spread has invalid cards, spread or question. Clear the tarot-draw entry in browser storage to start again.')
    // Draws saved before the reveal step were already face up.
    const opened = stored.revealed === undefined ? cleaned.cards.map((_, i) => i) : stored.revealed
    if (!Array.isArray(opened) || opened.some(i => !Number.isInteger(i) || i < 0 || i >= cleaned.cards.length) || new Set(opened).size !== opened.length) throw new TypeError('The saved Tarot spread has invalid revealed positions. Clear the tarot-draw entry in browser storage to start again.')
    setSpread(cleaned.spread); state = { spread: cleaned.spread, question: cleaned.question, cards: cleaned.cards }
    question = state.question; q.value = question; dealt = state.cards.length; revealed = opened
    render(state); machine?.restore(dealt, dealt)
    const last = revealed.at(-1)
    if (last !== undefined) machine?.inspect(state.cards[last], last, dealt)
    ai.sync(request()); update(revealed.length === dealt ? 'read' : 'revealing')
  }
}
