import { drawnName, type Drawn } from '../src/tarot.ts'
import { face, BACK } from './tarot-art.ts'
import { tarotArt, releasePosition, TAROT_CAMERA, CARD_START, CARD_END } from './anatomy/tarot-art.ts'
import { iso } from './anatomy/iso.ts'
import { translation } from './anatomy/parts.ts'
import './anatomy/style.css'

type Context = { VI: boolean; L: (en: string, vi: string) => string }
type TarotMachine = {
  shuffle(): Promise<boolean>; deal(cards: Drawn, delivered: (index: number) => void): Promise<boolean>
  feed(count: number, total: number, delivered: () => void): Promise<boolean>
  restore(count: number, total: number): void; inspect(card: [number, boolean], index: number, total: number): void
  ready(): void; skipMotion(): void; setAction(action: { label: string; disabled: boolean }): void
}

/** One sequence drives the physical transfer and its handoff to the spread. Cancelling settles every pending animation. */
export function initTarotMachine({ VI, L }: Context, action: () => void): TarotMachine {
  const root = document.getElementById('tr-machine')!, [x, y] = releasePosition(TAROT_CAMERA)
  root.innerHTML = `<figure class="iso machine-figure tm-figure"><div class="iso-plate"><header class="machine-header"><h3>${L('Shuffle & deal', 'Xáo & đưa bài')}</h3></header><div class="tm-stage">${tarotArt(TAROT_CAMERA)}<button id="tm-release" class="tm-release" type="button" style="left:${x}%;top:${y}%"></button></div><div class="machine-bottom"><span id="tm-hint"></span><output id="tm-readout" data-readout></output></div></div><figcaption id="tm-card-name" class="tm-card-name"></figcaption></figure>`
  const el = <T extends Element>(id: string): T => root.querySelector<T>(`#${id}`)!
  const carriage = el<SVGGElement>('tm-carriage'), card = el<SVGGElement>('tm-card'), cardFace = el<SVGGElement>('tm-face'), readout = el<HTMLOutputElement>('tm-readout')
  const release = el<HTMLButtonElement>('tm-release'), caption = el<HTMLElement>('tm-card-name'), drive = el<SVGGElement>('tm-drive')
  const packets = [el<SVGGElement>('tm-packet-0'), el<SVGGElement>('tm-packet-1')], still = matchMedia('(prefers-reduced-motion: reduce)')
  let animations: Animation[] = [], position = CARD_START, sequence = 0, skipped = false
  const onscreen = (): boolean => { const bounds = root.getBoundingClientRect(); return bounds.bottom > 0 && bounds.top < innerHeight }
  const shift = (x: number): string => {
    const [a, b] = iso([x, 0, 0], TAROT_CAMERA), [c, d] = iso([0, 0, 0], TAROT_CAMERA)
    return `translate(${a - c}px, ${b - d}px)`
  }
  const move = (x: number): void => { position = x; carriage.setAttribute('transform', translation([x, 0, 0], TAROT_CAMERA)) }
  const animate = (element: SVGElement, frames: Keyframe[], duration: number): Promise<boolean> => {
    if (skipped || !onscreen() || document.hidden || still.matches) return Promise.resolve(true)
    return new Promise(resolve => {
      const animation = element.animate(frames, { duration, easing: 'cubic-bezier(.32,.72,0,1)' })
      animations = [...animations, animation]
      animation.onfinish = (): void => { animations = animations.filter(a => a !== animation); resolve(true) }
      animation.oncancel = (): void => { animations = animations.filter(a => a !== animation); resolve(false) }
    })
  }
  const stop = (): void => { sequence++; for (const animation of animations) animation.cancel(); animations = []; for (const packet of packets) packet.removeAttribute('transform') }
  const back = (): void => {
    cardFace.innerHTML = `<svg x="-21" y="-35" width="42" height="70">${BACK}</svg>`
    delete carriage.dataset.cardId; delete carriage.dataset.reversed
  }
  const restore = (count: number, total: number): void => {
    stop(); back(); card.style.opacity = '0'; card.removeAttribute('transform'); move(count ? CARD_END : CARD_START)
    root.dataset.phase = count ? 'dealt' : 'ready'; root.dataset.dealt = String(count)
    readout.textContent = count ? `${count}/${total} · ${L('cards dealt', 'lá đã đưa')}` : L('78 cards · ready', '78 lá · sẵn sàng')
    caption.textContent = count ? count === total ? L(`${count}/${total} cards on the table. Reveal them when you are ready.`, `${count}/${total} lá trên bàn. Lật khi bạn sẵn sàng.`) : L(`${count}/${total} cards on the table. Choose the next card.`, `${count}/${total} lá trên bàn. Chọn tiếp trong bộ bài.`) : L('78 cards. Your question. A moment to begin.', '78 lá bài. Một câu hỏi. Một khoảng lặng để bắt đầu.')
    el<SVGSVGElement>('tm-svg').setAttribute('aria-label', L(`Tarot shuffler, ${count} cards dealt`, `Máy xáo Tarot, đã đưa ${count} lá`))
  }
  const transfer = async (count: number, total: number, delivered: () => void): Promise<boolean> => {
    const current = sequence, duration = Math.max(180, 360 - total * 18)
    back(); card.style.opacity = '0'
    if (position !== CARD_START && !await animate(carriage, [{ transform: shift(position) }, { transform: shift(CARD_START) }], duration / 2)) return false
    if (current !== sequence) return false
    move(CARD_START); card.setAttribute('transform', translation([-52, 0, 0], TAROT_CAMERA)); card.style.opacity = '1'
    root.dataset.phase = 'dealing'; caption.textContent = L(`Transferring card ${count} of ${total}, face down.`, `Đang đưa lá ${count}/${total}, giữ úp.`)
    if (!await animate(card, [{ transform: shift(-52) }, { transform: shift(0) }], duration / 2) || current !== sequence) return false
    card.removeAttribute('transform')
    const outcomes = await Promise.all([animate(carriage, [{ transform: shift(CARD_START) }, { transform: shift(CARD_END) }], duration), animate(drive, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(180deg)' }], duration)])
    if (outcomes.includes(false) || current !== sequence) return false
    move(CARD_END)
    root.dataset.dealt = String(count); readout.textContent = `${count}/${total} · ${L('cards dealt', 'lá đã đưa')}`
    delivered(); card.style.opacity = '0'
    caption.textContent = L(`${count}/${total} cards on the table, face down.`, `${count}/${total} lá đã lên bàn, đang úp.`)
    return true
  }
  const settle = (): void => { for (const animation of [...animations]) animation.finish() }
  release.onclick = action
  new IntersectionObserver(entries => { if (!entries[entries.length - 1].isIntersecting && !onscreen()) settle() }, { rootMargin: '60px' }).observe(root)
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle() })
  still.addEventListener('change', () => { if (still.matches) settle() })
  restore(0, 0)
  return {
    restore,
    ready(): void { skipped = false; restore(0, 0) },
    skipMotion(): void { skipped = true; settle() },
    setAction({ label, disabled }): void { release.disabled = disabled; release.setAttribute('aria-label', label); release.title = label; el<HTMLElement>('tm-hint').textContent = label },
    async shuffle(): Promise<boolean> {
      restore(0, 0)
      const current = sequence
      root.dataset.phase = 'shuffling'; caption.textContent = L('Shuffling all 78 cards on your device.', 'Đang xáo đủ 78 lá ngay trên thiết bị của bạn.')
      const outcomes = await Promise.all(packets.map((packet, i) => animate(packet, [0, 1, -1, 1, -1, 0].map(t => ({ transform: shift(i ? t * 6 : -Math.abs(t) * 2) })), 720)))
      if (outcomes.includes(false) || current !== sequence) return false
      root.dataset.phase = 'shuffled'; caption.textContent = L('Shuffled. Ready to bring your cards to the table.', 'Đã xáo. Sẵn sàng đưa các lá lên bàn.')
      return true
    },
    async deal(cards: Drawn, delivered: (index: number) => void): Promise<boolean> {
      if (!cards.length) throw new RangeError('Cannot deal an empty Tarot spread.')
      for (let i = 0; i < cards.length; i++) if (!await transfer(i + 1, cards.length, () => delivered(i))) return false
      root.dataset.phase = 'dealt'
      return true
    },
    feed: transfer,
    inspect(drawn: [number, boolean], index: number, total: number): void {
      stop(); move(CARD_END); card.removeAttribute('transform'); card.style.opacity = '1'
      const [id, reversed] = drawn
      cardFace.innerHTML = `<g transform="rotate(${reversed ? 180 : 0})"><svg x="-21" y="-35" width="42" height="70">${face(id, VI).replaceAll('tc-bg', 'tm-card-bg').replaceAll('tc-glow', 'tm-card-glow')}</svg></g>`
      carriage.dataset.cardId = String(id); carriage.dataset.reversed = String(reversed)
      caption.textContent = `${index + 1}/${total} · ${drawnName(drawn, VI ? 'vi' : 'en')}`
      el<SVGSVGElement>('tm-svg').setAttribute('aria-label', L(`Tarot card: ${drawnName(drawn, 'en')}`, `Lá Tarot: ${drawnName(drawn, 'vi')}`))
      root.dataset.phase = 'reading'
    },
  }
}
