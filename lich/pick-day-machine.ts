import type { DayAssessment, DayGate } from '../src/pick-days.ts'
import { SPIRITS, TRUC } from '../src/almanac.ts'
import { pickDayArt } from './anatomy/pick-day-art.ts'
import { INSTRUMENT_CAMERA as P, screenPosition } from './anatomy/instrument.ts'
import { iso } from './anatomy/iso.ts'
import { initMachineMotion } from './anatomy/motion.ts'
import './instruments.css'

type Context = { VI: boolean; L: (en: string, vi: string) => string }
const GATE_NAMES: Record<DayGate['id'], [string, string]> = { spirit: ['Hoàng đạo', 'Auspicious day'], truc: ['Trực hợp việc', 'Suitable Trực'], taboo: ['Ngày kiêng kỵ', 'Day taboos'], month: ['Tháng âm lịch', 'Lunar month'], age: ['Tuổi của bạn', 'Your birth year'] }

export function initPickDayMachine({ VI, L }: Context, show: () => void): { update(day: DayAssessment, accepted: number, total: number): void } {
  const root = document.getElementById('pd-machine')!, [x, y] = screenPosition([-118, 71, 13], P, 420)
  root.innerHTML = `<figure class="iso machine-figure instrument-figure"><div class="iso-plate"><header class="machine-header"><h3>${L('Five checks · one date', 'Năm cửa kiểm tra · một ngày')}</h3></header><div class="instrument-stage">${pickDayArt(P)}<button id="dm-release" class="instrument-crown" type="button" style="left:${x}%;top:${y}%" aria-label="${L('View this date in the calendar', 'Xem ngày này trên lịch')}"></button></div><div class="machine-bottom"><span id="dm-hint"></span><output id="dm-readout" data-readout></output></div></div><figcaption id="dm-caption"></figcaption></figure><ol id="dm-checks" class="instrument-checks"></ol>`
  const motion = initMachineMotion(root), svg = root.querySelector<SVGSVGElement>('#dm-svg')!
  root.querySelector<HTMLButtonElement>('#dm-release')!.onclick = show
  return { update(day, accepted, total): void {
    motion.stop(); root.dataset.date = day.date; root.dataset.accepted = String(day.accepted)
    root.querySelector('#dm-date')!.textContent = day.date.split('-').reverse().join(' / ')
    root.querySelector('#dm-readout')!.textContent = `${accepted}/${total} ${L('dates fit', 'ngày phù hợp')}`
    root.querySelector('#dm-hint')!.textContent = L('Crown: view on calendar', 'Núm: xem trên lịch')
    root.querySelector('#dm-caption')!.textContent = day.accepted ? L('All applicable gates are open. This date fits the current filters.', 'Các cửa đang xét đều mở. Ngày này phù hợp bộ lọc hiện tại.') : L('A closed gate explains why this date was excluded.', 'Cửa đóng cho biết vì sao ngày này bị loại khỏi gợi ý.')
    const list = root.querySelector('#dm-checks')!
    list.replaceChildren(...day.gates.map((gate, i) => {
      const element = root.querySelector<SVGGElement>(`#dm-gate-${i}`)!, [a, b] = iso([0, gate.pass ? -32 : 0, 0], P), [c, d] = iso([0, 0, 0], P)
      const from = element.style.transform || 'translate(0px, 0px)', to = `translate(${a - c}px, ${b - d}px)`
      element.style.transform = to; element.dataset.state = !gate.applies ? 'skip' : gate.pass ? 'pass' : 'fail'
      void motion.animate(element, [{ transform: from }, { transform: to }], 360)
      const row = document.createElement('li'); row.id = `dm-check-${gate.id}`; row.dataset.state = element.dataset.state
      const title = document.createElement('b'); title.textContent = GATE_NAMES[gate.id][VI ? 0 : 1]
      const detail = document.createElement('span')
      detail.textContent = !gate.applies ? L('Not applied', 'Không xét') : gate.id === 'spirit' ? `${SPIRITS[day.a.spirit].name[VI ? 0 : 1]} · ${day.a.good ? L('fits', 'đạt') : L('excluded', 'loại')}` : gate.id === 'truc' ? `${TRUC[day.a.truc].name[0]} · ${gate.pass ? L('fits', 'đạt') : L('does not suit the purpose', 'không hợp việc')}` : gate.id === 'taboo' ? [day.a.tamNuong && 'Tam Nương', day.a.nguyetKy && 'Nguyệt Kỵ'].filter(Boolean).join(', ') || L('No day taboo', 'Không phạm') : gate.id === 'month' ? `${L('Month', 'Tháng')} ${day.l.month}${day.l.leap ? L(' leap', ' nhuận') : ''} · ${gate.pass ? L('fits', 'đạt') : L('excluded', 'loại')}` : gate.pass ? L('No clash with your year', 'Không xung tuổi') : L('Clashes with your year', 'Xung tuổi')
      row.append(title, detail); return row
    }))
    svg.setAttribute('aria-label', L(`Date filter machine, ${day.date}, ${day.accepted ? 'fits' : 'excluded'}`, `Máy lọc ngày ${day.date}, ${day.accepted ? 'phù hợp' : 'bị loại'}`))
  } }
}
