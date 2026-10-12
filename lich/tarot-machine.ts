import { drawnName, type Drawn } from '../src/tarot.ts'
import { face, BACK } from './tarot-art.ts'
import { tarotArt, releasePosition, TAROT_CAMERA, CARD_START, CARD_END } from './anatomy/tarot-art.ts'
import { translation } from './anatomy/parts.ts'
import './anatomy/style.css'

type Context = { VI: boolean; L: (en: string, vi: string) => string }
type TarotMachine = { deal(cards: Drawn): void; restore(cards: Drawn): void; feed(card: [number, boolean], count: number, total: number): void; ready(): void }

export function initTarotMachine({ VI, L }: Context, draw: () => void): TarotMachine {
  const root = document.getElementById('tr-machine')!, [x, y] = releasePosition(TAROT_CAMERA)
  root.innerHTML = `<figure class="iso machine-figure tm-figure"><div class="iso-plate"><header class="machine-header"><span class="machine-number">FIG. 02 / ARCANA</span><h3>${L('The card carriage', 'Cỗ máy đưa bài')}</h3></header><div class="tm-stage">${tarotArt(TAROT_CAMERA)}<button id="tm-release" class="tm-release" type="button" style="left:${x}%;top:${y}%" aria-label="${L('Press the crown to shuffle and draw', 'Bấm núm để xáo và rút bài')}" title="${L('Shuffle and draw', 'Xáo và rút bài')}"></button></div><div class="machine-bottom"><span>${L('Press the crown to draw', 'Bấm núm để rút bài')}</span><output id="tm-readout" data-readout aria-live="polite"></output></div></div><p id="tm-card-name" class="tm-card-name"></p><figcaption>${L('A shuffled deck. A travelling tray. Your own draw, one card at a time. The same cards continue into your spread and its reading below.', 'Một bộ bài đã xáo. Một khay trượt. Những lá bạn rút, lần lượt đi qua cỗ máy rồi vào trải bài và phần luận giải bên dưới.')}</figcaption></figure>`
  const el = <T extends Element>(id: string): T => root.querySelector<T>(`#${id}`)!
  const carriage = el<SVGGElement>('tm-carriage'), cardFace = el<SVGGElement>('tm-face'), readout = el<HTMLOutputElement>('tm-readout'), release = el<HTMLButtonElement>('tm-release'), cardName = el<HTMLElement>('tm-card-name')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let cards: Drawn = [], index = 0, clock = 0, frame = 0, last = 0, visible = false, moving = false, announced = 0, total = 0
  const place = (position: number): void => { carriage.setAttribute('transform', translation([position, 0, 0], TAROT_CAMERA)) }
  const picture = (card: [number, boolean]): void => {
    const [id, reversed] = card
    cardFace.innerHTML = `<g transform="rotate(${reversed ? 180 : 0})"><svg x="-21" y="-35" width="42" height="70">${face(id, VI).replaceAll('tc-bg', 'tm-card-bg').replaceAll('tc-glow', 'tm-card-glow')}</svg></g>`
    carriage.dataset.cardId = String(id); carriage.dataset.reversed = String(reversed)
    cardName.textContent = drawnName(card, VI ? 'vi' : 'en')
    el<SVGSVGElement>('tm-svg').setAttribute('aria-label', L(`Card carriage: ${drawnName(card, 'en')}`, `Cỗ máy đưa bài: ${drawnName(card, 'vi')}`))
  }
  const announce = (count: number): void => {
    announced = count
    readout.textContent = `${count}/${total} · ${L('cards dealt', 'lá đã đưa')}`
    cardName.textContent = cards[index] ? drawnName(cards[index], VI ? 'vi' : 'en') : ''
    root.dataset.phase = count === total ? 'done' : 'dealing'
    root.dataset.dealt = String(count)
  }
  const run = (): void => { if (!frame && visible && moving) { last = 0; frame = requestAnimationFrame(tick) } }
  const tick = (now: number): void => {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 0
    last = now; clock += dt
    const t = Math.min(1, clock / 0.8), eased = t * t * (3 - 2 * t)
    place(CARD_START + (CARD_END - CARD_START) * eased)
    if (t === 1 && announced < index + 1) announce(index + 1)
    if (clock >= 1.1) {
      if (index + 1 < cards.length) { index++; clock = 0; picture(cards[index]); place(CARD_START) }
      else moving = false
    }
    frame = visible && moving ? requestAnimationFrame(tick) : 0
  }
  const stop = (): void => { cancelAnimationFrame(frame); frame = 0; moving = false; for (const animation of carriage.getAnimations()) animation.cancel() }
  const restore = (drawn: Drawn): void => {
    stop(); cards = drawn.map(([id, reversed]): [number, boolean] => [id, reversed]); total = cards.length; index = Math.max(0, total - 1)
    if (total) { picture(cards[index]); place(CARD_END); announce(total) }
    else {
      cardFace.innerHTML = `<svg x="-21" y="-35" width="42" height="70">${BACK}</svg>`
      delete carriage.dataset.cardId; delete carriage.dataset.reversed
      place(CARD_START); readout.textContent = L('78 cards · ready', '78 lá · sẵn sàng'); cardName.textContent = L('Make room for your question.', 'Dành một khoảng lặng cho câu hỏi của bạn.')
      root.dataset.phase = 'ready'; root.dataset.dealt = '0'
      el<SVGSVGElement>('tm-svg').setAttribute('aria-label', L('A mechanical Tarot card feeder, ready to draw', 'Cỗ máy Tarot, sẵn sàng rút bài'))
    }
  }
  release.onclick = draw
  new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting && !document.hidden; if (visible) run(); else { cancelAnimationFrame(frame); frame = 0 } }, { rootMargin: '60px' }).observe(root)
  document.addEventListener('visibilitychange', () => { visible = !document.hidden && root.getBoundingClientRect().bottom > 0 && root.getBoundingClientRect().top < innerHeight + 60; if (visible) run(); else { cancelAnimationFrame(frame); frame = 0 } })
  still.addEventListener('change', () => { if (still.matches && moving) restore(cards) })
  restore([])
  return {
    restore,
    ready(): void { restore([]) },
    deal(drawn: Drawn): void {
      if (!drawn.length) throw new RangeError('Cannot deal an empty Tarot draw.')
      if (still.matches) { restore(drawn); return }
      stop(); cards = drawn.map(([id, reversed]): [number, boolean] => [id, reversed]); total = cards.length; index = 0; clock = 0; announced = 0; moving = true
      picture(cards[0]); place(CARD_START); announce(0); run()
    },
    feed(card: [number, boolean], count: number, wanted: number): void {
      stop(); cards = [[card[0], card[1]]]; index = 0; total = wanted; clock = 0; announced = count - 1; place(CARD_END)
      readout.textContent = `${count}/${wanted} · ${L('cards chosen', 'lá đã chọn')}`; cardName.textContent = L('Face down until every card is chosen', 'Lá úp cho đến khi chọn đủ')
      cardFace.innerHTML = `<svg x="-21" y="-35" width="42" height="70">${BACK}</svg>`
      delete carriage.dataset.cardId; delete carriage.dataset.reversed
      el<SVGSVGElement>('tm-svg').setAttribute('aria-label', L(`A face-down card, ${count} of ${wanted} chosen`, `Một lá úp, đã chọn ${count}/${wanted} lá`))
      if (visible && !still.matches) carriage.animate([{ transform: translation([CARD_START, 0, 0], TAROT_CAMERA) }, { transform: translation([CARD_END, 0, 0], TAROT_CAMERA) }], { duration: 650, easing: 'cubic-bezier(.32,.72,0,1)' })
      root.dataset.phase = 'picking'; root.dataset.dealt = String(count)
    },
  }
}
