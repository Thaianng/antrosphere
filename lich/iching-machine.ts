import { coinLine, type Coins, type Line } from '../src/iching.ts'
import { castingPosition, ichingArt, ICHING_CAMERA } from './anatomy/iching-art.ts'
import { iso } from './anatomy/iso.ts'
import './anatomy/style.css'

type Context = { L: (en: string, vi: string) => string }
type IChingMachine = {
  ready(): void; restore(lines: Line[], values: Coins | null): void; setAction(action: { label: string; disabled: boolean }): void
  toss(values: Coins, lines: Line[]): Promise<boolean>; insert(lines: Line[]): Promise<boolean>
  showPrimary(lines: Line[]): Promise<boolean>; showChanged(lines: Line[]): Promise<boolean>
}

/** The same coin values drive the faces, the sum and the line inserted into the rack. Cancellation settles each promise. */
export function initIChingMachine({ L }: Context, action: () => void): IChingMachine {
  const root = document.getElementById('ic-machine')!, [x, y] = castingPosition(ICHING_CAMERA)
  root.innerHTML = `<figure class="iso machine-figure im-figure"><div class="iso-plate"><header class="machine-header"><span class="machine-number">FIG. 03 / I CHING</span><h3>${L('Three coins · six lines', 'Ba đồng xu · sáu hào')}</h3></header><div class="im-stage">${ichingArt(ICHING_CAMERA)}<button id="im-release" class="im-release" type="button" style="left:${x}%;top:${y}%"></button></div><div class="machine-bottom"><span id="im-hint"></span><output id="im-readout" data-readout></output></div></div><figcaption id="im-caption"></figcaption></figure>`
  const el = <T extends Element>(id: string): T => root.querySelector<T>(`#${id}`)!
  const coins = [0, 1, 2].map(i => el<SVGGElement>(`im-coin-${i}`)), faces = [0, 1, 2].map(i => el<SVGGElement>(`im-face-${i}`))
  const rows = Array.from({ length: 6 }, (_, i) => el<SVGGElement>(`im-line-${i}`)), bridges = Array.from({ length: 6 }, (_, i) => el<SVGGElement>(`im-bridge-${i}`))
  const readout = el<HTMLOutputElement>('im-readout'), caption = el<HTMLElement>('im-caption'), release = el<HTMLButtonElement>('im-release')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let animations: Animation[] = [], sequence = 0
  const onscreen = (): boolean => { const r = root.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight }
  const stop = (): void => { sequence++; for (const animation of [...animations]) animation.cancel(); animations = [] }
  const animate = (element: SVGElement, frames: Keyframe[], duration: number): Promise<boolean> => {
    if (still.matches || document.hidden || !onscreen()) return Promise.resolve(true)
    return new Promise(resolve => {
      const animation = element.animate(frames, { duration, easing: 'cubic-bezier(.32,.72,0,1)' })
      animations = [...animations, animation]
      animation.onfinish = (): void => { animations = animations.filter(a => a !== animation); resolve(true) }
      animation.oncancel = (): void => { animations = animations.filter(a => a !== animation); resolve(false) }
    })
  }
  const shift = (x: number, z: number): string => {
    const [a, b] = iso([x, 0, z], ICHING_CAMERA), [c, d] = iso([0, 0, 0], ICHING_CAMERA)
    return `translate(${a - c}px, ${b - d}px)`
  }
  const renderLines = (lines: Line[]): void => {
    if (lines.length > 6) throw new RangeError(`An I Ching rack holds six lines; received ${lines.length}.`)
    rows.forEach((row, i) => {
      const value = lines[i]
      row.setAttribute('visibility', value ? 'visible' : 'hidden')
      row.classList.toggle('im-current', i === lines.length - 1)
      if (value) row.dataset.value = String(value); else delete row.dataset.value
      bridges[i].setAttribute('visibility', value === 7 || value === 9 ? 'visible' : 'hidden')
    })
    root.dataset.count = String(lines.length)
    el<SVGSVGElement>('im-svg').setAttribute('aria-label', L(`I Ching casting bench, ${lines.length} of six lines assembled`, `Bàn gieo Kinh Dịch, đã lập ${lines.length}/6 hào`))
  }
  const clearCoins = (): void => {
    faces.forEach(face => face.replaceChildren())
    for (const coin of coins) delete coin.dataset.value
  }
  const showCoins = (values: Coins): void => {
    values.forEach((value, i) => {
      coins[i].dataset.value = String(value)
      faces[i].innerHTML = value === 2 ? '<path class="im-stamp" d="M-6 -2h3v4h-3zM3 -2h3v4H3zM-2 -6h4v3h-4zM-2 3h4v3h-4z"/>' : '<circle class="iso-line" data-tone="hi" r="4.5"/>'
    })
  }
  const ready = (): void => {
    stop(); clearCoins(); renderLines([])
    root.dataset.phase = 'ready'; root.dataset.view = 'primary'
    readout.textContent = L('0/6 lines', '0/6 hào')
    caption.textContent = L('Three coin values make one line. Assemble six, from the bottom up.', 'Ba giá trị xu tạo một hào. Lập sáu hào, từ dưới lên.')
  }
  const insert = async (lines: Line[]): Promise<boolean> => {
    if (!lines.length) throw new RangeError('Cannot insert an I Ching line into an empty cast.')
    const current = sequence
    renderLines(lines); root.dataset.phase = 'assembling'
    if (!await animate(rows[lines.length - 1], [{ transform: shift(0, 12), opacity: 0 }, { transform: shift(0, 0), opacity: 1 }], 220) || current !== sequence) return false
    root.dataset.phase = lines.length === 6 ? 'read' : 'casting'
    return true
  }
  const changeTo = async (lines: Line[]): Promise<boolean> => {
    const current = sequence
    root.dataset.phase = 'changing'
    const outcomes = await Promise.all(bridges.map(async (bridge, i): Promise<boolean> => {
      const closed = lines[i] === 7 || lines[i] === 9, wasClosed = bridge.getAttribute('visibility') === 'visible'
      if (closed === wasClosed) return true
      bridge.setAttribute('visibility', 'visible')
      return animate(bridge, closed ? [{ transform: shift(0, 12), opacity: 0 }, { transform: shift(0, 0), opacity: 1 }] : [{ transform: shift(0, 0), opacity: 1 }, { transform: shift(0, 12), opacity: 0 }], 280)
    }))
    if (outcomes.includes(false) || current !== sequence) return false
    renderLines(lines); root.dataset.phase = 'read'
    return true
  }
  const settle = (): void => { for (const animation of [...animations]) animation.finish() }
  release.onclick = action
  new IntersectionObserver(entries => { if (!entries[entries.length - 1].isIntersecting && !onscreen()) settle() }).observe(root)
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle() })
  still.addEventListener('change', () => { if (still.matches) settle() })
  ready()
  return {
    ready,
    insert,
    setAction({ label, disabled }): void { release.disabled = disabled; release.setAttribute('aria-label', label); release.title = label; el<HTMLElement>('im-hint').textContent = label },
    restore(lines, values): void {
      ready(); renderLines(lines); root.dataset.phase = 'read'
      if (values) showCoins(values)
      readout.textContent = values ? `${values.join(' + ')} = ${coinLine(values)}` : L(`${lines.length}/6 lines`, `${lines.length}/6 hào`)
      caption.textContent = L('Primary hexagram assembled. Compare the moving lines with the changed hexagram.', 'Đã lập quẻ chủ. So sánh hào động với quẻ biến.')
    },
    async toss(values, lines): Promise<boolean> {
      if (lines.at(-1) !== coinLine(values)) throw new RangeError(`Coin values ${values.join('+')} do not match the inserted line ${lines.at(-1)}.`)
      const current = sequence
      root.dataset.phase = 'tossing'; root.dataset.view = 'primary'
      caption.textContent = L(`Casting line ${lines.length} of six.`, `Đang gieo hào ${lines.length}/6.`)
      showCoins(values)
      const outcomes = await Promise.all(coins.map((coin, i) => animate(coin, [{ transform: shift(0, 0) }, { transform: shift((i - 1) * 3, 22 + i * 4), offset: .42 }, { transform: shift(0, 0) }], 560 + i * 60)))
      if (outcomes.includes(false) || current !== sequence) return false
      readout.textContent = `${values.join(' + ')} = ${coinLine(values)}`
      caption.textContent = L(`Throw ${lines.length}/6: the three faces give ${coinLine(values)}.`, `Lần ${lines.length}/6: ba mặt xu cho tổng ${coinLine(values)}.`)
      return insert(lines)
    },
    async showPrimary(lines): Promise<boolean> {
      if (!await changeTo(lines)) return false
      root.dataset.view = 'primary'; caption.textContent = L('Primary hexagram: the six lines as cast.', 'Quẻ chủ: sáu hào đúng như lúc gieo.')
      return true
    },
    async showChanged(lines): Promise<boolean> {
      const changed = lines.map((value): Line => value === 6 ? 7 : value === 9 ? 8 : value)
      if (!await changeTo(changed)) return false
      root.dataset.view = 'changed'; caption.textContent = L('Only moving lines switch: old yin closes; old yang opens.', 'Chỉ hào động đổi: lão âm nối lại, lão dương tách ra.')
      return true
    },
  }
}
