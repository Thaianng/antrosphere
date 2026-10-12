import { DECK, SPREADS, drawnName, type Drawn, type Spread } from '../src/tarot.ts'
import { face, BACK } from './tarot-art.ts'

type Context = { VI: boolean; L: (en: string, vi: string) => string }
type TarotTable = { layout(spread: Spread, cards: Drawn, revealed: number[]): void; arrive(index: number, from: DOMRect | null): Promise<void>; reveal(index: number): void; highlight(index: number): void; skipMotion(): void; resetMotion(): void }

/** The spread receives face-down cards; only a deliberate reveal exposes their names and meanings. */
export function initTarotTable({ VI, L }: Context, select: (index: number) => void): TarotTable {
  const table = document.getElementById('tr-table')!, list = document.getElementById('tr-list')!, k = VI ? 1 : 0
  const still = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches
  let spread: Spread = 'three', cards: Drawn = [], arrivals: Animation[] = [], skipped = false
  const reveal = (index: number): void => {
    const card = table.querySelector<HTMLButtonElement>(`#tr-card-${index}`)!, [id, rev] = cards[index]
    card.classList.add('up')
    card.setAttribute('aria-label', `${index + 1}. ${SPREADS[spread].pos[index][k]}: ${drawnName([id, rev], VI ? 'vi' : 'en')}`)
    card.setAttribute('aria-expanded', 'true')
    ;(list.children[index] as HTMLElement).hidden = false
  }
  return {
    layout(selected: Spread, drawn: Drawn, revealed: number[]): void {
      spread = selected; cards = drawn
      const pos = SPREADS[spread].pos
      table.dataset.spread = spread
      table.replaceChildren(...pos.map((p, i) => {
        const slot = document.createElement('div'), cap = document.createElement('span')
        slot.className = `slot s${i + 1}`; slot.style.gridArea = `c${i + 1}`
        cap.className = 'cap'; cap.textContent = p[k]
        if (!cards[i]) {
          const hole = document.createElement('div')
          hole.className = 'tcard hole'; hole.setAttribute('aria-hidden', 'true'); hole.innerHTML = `<span class="num">${i + 1}</span>`
          slot.append(hole, cap)
          return slot
        }
        const [id, rev] = cards[i], card = document.createElement('button')
        card.id = `tr-card-${i}`; card.type = 'button'; card.className = `tcard${rev ? ' rev' : ''}`
        card.dataset.cardId = String(id); card.dataset.reversed = String(rev)
        card.setAttribute('aria-label', `${i + 1}. ${p[k]}: ${L('Reveal this card', 'Lật lá bài này')}`)
        card.setAttribute('aria-controls', `tr-meaning-${i}`); card.setAttribute('aria-expanded', 'false')
        card.innerHTML = `<span class="in"><span class="back">${BACK}</span><span class="face">${face(id, VI).replaceAll('tc-bg', `tr-bg-${i}`).replaceAll('tc-glow', `tr-glow-${i}`)}<span class="shine"></span></span></span><span class="num" aria-hidden="true">${i + 1}</span>`
        card.onclick = () => select(i)
        card.onpointermove = (e): void => {
          if (e.pointerType !== 'mouse' || skipped || still() || !card.classList.contains('up')) return
          const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height
          card.classList.add('tilt')
          card.style.setProperty('--rx', `${((0.5 - y) * 10).toFixed(1)}deg`); card.style.setProperty('--ry', `${((x - 0.5) * 10).toFixed(1)}deg`)
          card.style.setProperty('--sx', `${100 - x * 100}%`); card.style.setProperty('--sy', `${y * 100}%`)
        }
        card.onpointerleave = (): void => { card.classList.remove('tilt'); card.style.removeProperty('--rx'); card.style.removeProperty('--ry') }
        slot.append(card, cap)
        return slot
      }))
      list.replaceChildren(...cards.map(([id, rev], i) => {
        const li = document.createElement('li'), h = document.createElement('h4'), p = document.createElement('p'), small = document.createElement('small')
        li.id = `tr-meaning-${i}`; li.hidden = true
        small.textContent = `${i + 1}. ${pos[i][k]}`; h.append(small, drawnName([id, rev], VI ? 'vi' : 'en'))
        p.textContent = (rev ? DECK[id].rev : DECK[id].up)[k]; li.append(h, p)
        return li
      }))
      for (const i of revealed) reveal(i)
    },
    arrive(index: number, from: DOMRect | null): Promise<void> {
      const card = table.querySelector<HTMLButtonElement>(`#tr-card-${index}`)!
      if (skipped || !from || still()) return Promise.resolve()
      const to = card.getBoundingClientRect()
      const animation = card.animate([{ translate: `${from.left + from.width / 2 - to.left - to.width / 2}px ${from.top + from.height / 2 - to.top - to.height / 2}px`, scale: String(from.width / to.width) }, { translate: '0 0', scale: '1' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' })
      arrivals = [...arrivals, animation]
      return new Promise(resolve => {
        const finish = (): void => { arrivals = arrivals.filter(a => a !== animation); resolve() }
        animation.onfinish = finish; animation.oncancel = finish
      })
    },
    skipMotion(): void { skipped = true; table.dataset.motion = 'none'; for (const animation of [...arrivals]) animation.finish() },
    resetMotion(): void { skipped = false; delete table.dataset.motion; for (const animation of [...arrivals]) animation.finish() },
    reveal,
    highlight(index: number): void {
      for (const li of list.children) li.classList.toggle('lit', li === list.children[index])
      list.children[index].scrollIntoView({ behavior: skipped || still() ? 'auto' : 'smooth', block: 'nearest' })
    },
  }
}
