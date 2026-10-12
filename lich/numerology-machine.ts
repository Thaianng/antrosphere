import type { NumerologyTrace } from '../src/numerology.ts'
import { calculatorPosition, COUNTER_TRAVEL, numerologyArt, NUMEROLOGY_CAMERA } from './anatomy/numerology-art.ts'
import { iso } from './anatomy/iso.ts'
import './anatomy/style.css'

type Context = { L: (en: string, vi: string) => string }
type NumerologyMachine = { restore(trace: NumerologyTrace): void; play(trace: NumerologyTrace): Promise<boolean> }

/** The fixed counters show the initial sum and final result; the travelling counter follows each real reduction. */
export function initNumerologyMachine({ L }: Context, action: () => void): NumerologyMachine {
  const root = document.getElementById('nu-machine')!, [x, y] = calculatorPosition(NUMEROLOGY_CAMERA)
  root.innerHTML = `<figure class="iso machine-figure nm-figure"><div class="iso-plate"><header class="machine-header"><h3>${L('Add & reduce', 'Cộng & rút gọn')}</h3></header><div class="nm-stage">${numerologyArt(NUMEROLOGY_CAMERA)}<button id="nm-release" class="nm-release" type="button" style="left:${x}%;top:${y}%" aria-label="${L('Calculate my numbers', 'Tính các chỉ số')}"></button></div><div class="machine-bottom"><span id="nm-hint">${L('Enter your name and birth date', 'Nhập họ tên và ngày sinh')}</span><output id="nm-readout" data-readout>—</output></div></div><figcaption id="nm-caption">${L('The left counter holds the sum; the carriage reduces it; the right counter holds the result.', 'Ô bên trái giữ tổng; bộ đếm trượt rút gọn; ô bên phải giữ kết quả.')}</figcaption></figure>`
  const el = <T extends Element>(id: string): T => root.querySelector<T>(`#${id}`)!
  const carriage = el<SVGGElement>('nm-carriage'), release = el<HTMLButtonElement>('nm-release'), readout = el<HTMLOutputElement>('nm-readout')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let sequence = 0, animation: Animation | null = null
  const onscreen = (): boolean => { const r = root.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight }
  const shift = (distance: number): string => {
    const [a, b] = iso([distance, 0, 0], NUMEROLOGY_CAMERA), [c, d] = iso([0, 0, 0], NUMEROLOGY_CAMERA)
    return `translate(${a - c}px, ${b - d}px)`
  }
  const stop = (): void => { sequence++; animation?.cancel(); animation = null }
  const setNumber = (id: string, value: number): void => {
    if (!Number.isInteger(value) || value < 0 || value > 999) throw new RangeError(`The numerology counter requires an integer from 0 to 999; received ${value}.`)
    String(value).padStart(3, '0').split('').forEach((digit, i) => { el<SVGTextElement>(`${id}-${i}`).textContent = digit })
    root.dataset[id.slice(3)] = String(value)
  }
  const setTrace = (trace: NumerologyTrace): void => {
    root.dataset.index = trace.index
    release.setAttribute('aria-label', L('Replay this calculation', 'Xem lại cách tính'))
    el<HTMLElement>('nm-hint').textContent = L('Press the crown to replay', 'Nhấn núm để xem lại')
    setNumber('nm-sum', trace.steps[0].total)
  }
  const complete = (trace: NumerologyTrace): void => {
    const value = trace.steps.at(-1)!.total
    setNumber('nm-current', value); setNumber('nm-result', value)
    carriage.style.transform = shift(COUNTER_TRAVEL)
    readout.textContent = trace.steps.map(step => step.total).join(' → ')
    root.dataset.phase = 'read'; release.disabled = false
    el<SVGSVGElement>('nm-svg').setAttribute('aria-label', L(`Reduction calculator: ${readout.textContent}`, `Máy rút gọn: ${readout.textContent}`))
  }
  const travel = (from: number, to: number): Promise<boolean> => {
    if (still.matches || document.hidden || !onscreen()) return Promise.resolve(true)
    return new Promise(resolve => {
      const current = carriage.animate([{ transform: shift(from) }, { transform: shift(to) }], { duration: 440, easing: 'cubic-bezier(.32,.72,0,1)' })
      animation = current
      current.onfinish = (): void => { if (animation === current) animation = null; resolve(true) }
      current.oncancel = (): void => { if (animation === current) animation = null; resolve(false) }
    })
  }
  const settle = (): void => { animation?.finish() }
  release.onclick = action
  new IntersectionObserver(entries => { if (!entries.at(-1)!.isIntersecting && !onscreen()) settle() }).observe(root)
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle() })
  still.addEventListener('change', () => { if (still.matches) settle() })
  root.dataset.phase = 'ready'
  return {
    restore(trace): void { stop(); setTrace(trace); complete(trace) },
    async play(trace): Promise<boolean> {
      const hadFocus = document.activeElement === release
      stop(); setTrace(trace)
      const current = sequence
      root.dataset.phase = 'calculating'; release.disabled = true
      carriage.style.transform = shift(0)
      for (let i = 0; i < 3; i++) el<SVGTextElement>(`nm-result-${i}`).textContent = '–'
      delete root.dataset.result
      for (const [i, step] of trace.steps.entries()) {
        setNumber('nm-current', step.total)
        readout.textContent = `${step.terms.join(' + ') || '0'} = ${step.total}`
        const from = i / trace.steps.length * COUNTER_TRAVEL, to = (i + 1) / trace.steps.length * COUNTER_TRAVEL
        if (!await travel(from, to) || current !== sequence) return false
        carriage.style.transform = shift(to)
      }
      complete(trace)
      if (hadFocus && document.activeElement === document.body) release.focus({ preventScroll: true })
      return true
    },
  }
}
