import { DIRECTION_BEARINGS, type Outing } from '../src/tet.ts'
import { hourSpan, branchName } from '../src/almanac.ts'
import { outingArt } from './anatomy/outing-art.ts'
import { INSTRUMENT_CAMERA as P, nearestAngle, screenPosition } from './anatomy/instrument.ts'
import { initMachineMotion } from './anatomy/motion.ts'
import './instruments.css'

type Context = { VI: boolean; L: (en: string, vi: string) => string }

export function initOutingMachine(root: HTMLElement, days: Outing[], { VI, L }: Context): void {
  const [x, y] = screenPosition([-126, 62, 13], P, 420), k = VI ? 0 : 1
  root.innerHTML = `<div class="instrument-controls"><label class="field"><span>${L('First days of Tết', 'Ngày xuất hành')}</span><select id="om-day"></select></label></div><figure class="iso machine-figure instrument-figure"><div class="iso-plate"><header class="machine-header"><h3>${L('Setting-out compass', 'La bàn xuất hành')}</h3></header><div class="instrument-stage">${outingArt(P, VI ? ['B', 'Đ', 'N', 'T'] : ['N', 'E', 'S', 'W'])}<button id="om-next" class="instrument-crown" type="button" style="left:${x}%;top:${y}%" aria-label="${L('Next day of Tết', 'Xem mùng tiếp theo')}"></button></div><div class="machine-bottom"><span id="om-hint"></span><output id="om-readout" data-readout></output></div></div><figcaption>${L('North is at the top. This is an almanac diagram, not a phone compass.', 'Bắc ở phía trên. Đây là sơ đồ theo lịch vạn niên, không dùng cảm biến la bàn.')}</figcaption></figure><div id="om-directions" class="om-directions"></div><p id="om-hours" class="instrument-hint"></p><p id="om-status" class="instrument-sr" role="status"></p>`
  const select = root.querySelector<HTMLSelectElement>('#om-day')!, motion = initMachineMotion(root)
  select.replaceChildren(...days.map((day, i) => new Option(`${L('Day', 'Mùng')} ${i + 1} · ${day.d}/${day.m}/${day.y} · ${day.day}`, String(i))))
  let hy = 0, tai = 0
  const update = (): void => {
    const day = days[Number(select.value)]
    if (!day) throw new RangeError(`No Tết outing exists for index ${select.value}.`)
    motion.stop()
    const turn = (id: string, from: number, to: number): number => {
      const angle = nearestAngle(from, to), hand = root.querySelector<SVGGElement>(`#${id}`)!
      hand.style.transform = `rotate(${angle}deg)`; hand.dataset.bearing = String(to)
      void motion.animate(hand, [{ transform: `rotate(${from}deg)` }, { transform: `rotate(${angle}deg)` }], 540)
      return angle
    }
    hy = turn('om-hy', hy, DIRECTION_BEARINGS[day.hyDirection]); tai = turn('om-tai', tai, DIRECTION_BEARINGS[day.taiDirection])
    for (let i = 0; i < 12; i++) root.querySelector<SVGGElement>(`#om-hour-${i}`)!.dataset.good = String(day.hours.includes(i))
    root.dataset.day = `${day.y}-${String(day.m).padStart(2, '0')}-${String(day.d).padStart(2, '0')}`
    root.querySelector('#om-hint')!.textContent = L('Crown: next day', 'Núm: sang mùng tiếp theo')
    root.querySelector('#om-readout')!.textContent = day.day
    const directions = root.querySelector('#om-directions')!
    const readings: { id: string; name: string; direction: string; bearing: number }[] = [
      { id: 'hy', name: L('Joy · Hỷ Thần', 'Hỷ Thần'), direction: day.hy[k], bearing: DIRECTION_BEARINGS[day.hyDirection] },
      { id: 'tai', name: L('Wealth · Tài Thần', 'Tài Thần'), direction: day.tai[k], bearing: DIRECTION_BEARINGS[day.taiDirection] },
    ]
    directions.replaceChildren(...readings.map(({ id, name, direction, bearing }) => {
      const paragraph = document.createElement('p'); paragraph.id = `om-direction-${id}`; paragraph.className = `om-${id}`
      const label = document.createElement('b'); label.textContent = name
      paragraph.append(label, document.createTextNode(` · ${direction} (${bearing}°)`)); return paragraph
    }))
    root.querySelector('#om-hours')!.textContent = `${L('Good hours', 'Giờ tốt')}: ${day.hours.map(h => `${branchName(h)} ${hourSpan(h)}`).join(' · ')}`
    root.querySelector('#om-status')!.textContent = `${L('Day', 'Mùng')} ${Number(select.value) + 1}: ${day.hy[k]}, ${day.tai[k]}.`
    root.querySelector('#om-svg')!.setAttribute('aria-label', L(`Setting-out compass: joy ${day.hy[1]}, wealth ${day.tai[1]}`, `La bàn xuất hành: Hỷ Thần ${day.hy[0]}, Tài Thần ${day.tai[0]}`))
  }
  select.onchange = update
  root.querySelector<HTMLButtonElement>('#om-next')!.onclick = () => { select.value = String((Number(select.value) + 1) % days.length); update() }
  update()
}
