import { skyPosition, skyTrack } from '../src/star-map-machine.ts'
import type { Params } from './starmap.ts'
import { starMapArt, STAR_MAP_CAMERA as P, SKY_RADIUS } from './anatomy/star-map-art.ts'
import { nearestAngle, polar, screenPosition } from './anatomy/instrument.ts'
import { iso, pathOf } from './anatomy/iso.ts'
import { initMachineMotion } from './anatomy/motion.ts'
import './instruments.css'

type Context = { VI: boolean; L: (en: string, vi: string) => string }
type Clock = { date: string; time: string }
const BODIES: { id: string; name: [string, string] }[] = [
  { id: 'moon', name: ['Mặt Trăng', 'Moon'] }, { id: 'sun', name: ['Mặt Trời', 'Sun'] }, { id: 'mercury', name: ['Sao Thủy', 'Mercury'] }, { id: 'venus', name: ['Sao Kim', 'Venus'] }, { id: 'mars', name: ['Sao Hỏa', 'Mars'] }, { id: 'jupiter', name: ['Sao Mộc', 'Jupiter'] }, { id: 'saturn', name: ['Sao Thổ', 'Saturn'] },
]

/** A real poster crop is mounted in the sky plane. The azimuth carriage follows a circular track, never its chord. */
export function initStarMapMachine({ VI, L }: Context, clock: (value: Clock) => void): { update(params: Params, poster: HTMLCanvasElement): void; clear(): void } {
  const root = document.getElementById('sm-machine')!, [x, y] = screenPosition([-120, 120, 13], P, 610), k = VI ? 0 : 1
  root.innerHTML = `<figure class="iso machine-figure instrument-figure pm-figure"><div class="iso-plate"><header class="machine-header"><h3>${L('The sky, at your moment', 'Bàn thiên văn · bầu trời của bạn')}</h3><span id="pm-clock" class="machine-number"></span></header><div class="instrument-stage">${starMapArt(P, VI ? ['B', 'T', 'N', 'Đ'] : ['N', 'W', 'S', 'E'])}<button id="pm-crown" class="instrument-crown" type="button" style="left:${x}%;top:${y}%" aria-label="${L('Advance one hour', 'Tiến một giờ')}"></button></div><div class="machine-bottom"><span id="pm-hint"></span><output id="pm-readout" data-readout></output></div></div><figcaption>${L('North up, east left: the view when looking up. The sky plate is computed from the same star catalogue as your printable map.', 'Bắc ở trên, Đông bên trái như khi ngước nhìn trời. Mặt sao dùng cùng danh mục sao và phép tính với bản in của bạn.')}</figcaption></figure><div class="instrument-controls pm-controls"><label class="field"><span>${L('Sight a body', 'Ngắm một thiên thể')}</span><select id="pm-body"></select></label><label class="chk"><input id="pm-track" type="checkbox" checked />${L('Its 24-hour path', 'Đường đi trong 24 giờ')}</label></div><div class="pm-time"><button id="pm-prev" class="machine-button" type="button">${L('−1 hour', '−1 giờ')}</button><label class="field"><span id="pm-time-label"></span><input id="pm-time" type="range" min="0" max="1439" step="1" aria-describedby="pm-time-note" /></label><button id="pm-next" class="machine-button" type="button">${L('+1 hour', '+1 giờ')}</button></div><p id="pm-time-note" class="instrument-hint">${L('Scrub the clock to turn the sky. The date, poster and download update together.', 'Kéo giờ để xem bầu trời đổi. Ngày, giờ, bản in và ảnh tải về cùng cập nhật.')}</p><div id="pm-detail" class="pm-detail"></div><p id="pm-status" class="instrument-sr" role="status"></p>`
  const motion = initMachineMotion(root), body = root.querySelector<HTMLSelectElement>('#pm-body')!, track = root.querySelector<HTMLInputElement>('#pm-track')!, slider = root.querySelector<HTMLInputElement>('#pm-time')!
  const carriage = root.querySelector<SVGGElement>('#pm-carriage')!, target = root.querySelector<SVGGElement>('#pm-target')!
  body.replaceChildren(...BODIES.map(b => new Option(b.name[k], b.id)))
  const crop = document.createElement('canvas'); crop.width = crop.height = 800
  const cropContext = crop.getContext('2d')!
  let params: Params | null = null, bearing = 0, revision = 0
  const moment = (p: Params): number => new Date(`${p.date}T${p.time}:00Z`).getTime() - p.tz * 60e3
  const shift = (angle: number): string => {
    const [x, y] = polar(147, -angle * Math.PI / 180 - Math.PI / 2), [a, b] = iso([x, y + 147, 0], P), [c, d] = iso([0, 0, 0], P)
    return `translate(${a - c}px, ${b - d}px)`
  }
  const sight = (): void => {
    if (!params) return
    const p = params, position = skyPosition(body.value, p.lat, p.lon, moment(p), SKY_RADIUS), label = BODIES.find(b => b.id === body.value)!.name[k]
    motion.stop(); const current = ++revision
    const destination = nearestAngle(bearing, position.azimuth)
    const frames: Keyframe[] = Array.from({ length: 73 }, (_, i) => ({ transform: shift(bearing + (destination - bearing) * i / 72), offset: i / 72 }))
    bearing = destination; carriage.style.transform = shift(destination)
    root.dataset.body = body.value; root.dataset.altitude = String(position.altitude); root.dataset.azimuth = String(position.azimuth); root.dataset.phase = 'sighting'
    target.style.transform = `translate(${position.point[0]}px, ${position.point[1]}px)`; target.setAttribute('visibility', position.above ? 'visible' : 'hidden')
    const paths = track.checked ? skyTrack(body.value, p.lat, p.lon, moment(p), SKY_RADIUS) : []
    root.querySelector('#pm-tracks')!.innerHTML = paths.map(points => `<path class="pm-track-path" d="${pathOf(points, false)}"/>${[points[0], points.at(-1)!].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".65"/>`).join('')}`).join('')
    const detail = root.querySelector('#pm-detail')!, title = document.createElement('h3'), value = document.createElement('p'), note = document.createElement('p')
    title.textContent = label
    value.textContent = `${L('Altitude', 'Độ cao')} ${position.altitude.toFixed(1)}° · ${L('Azimuth', 'Phương vị')} ${position.azimuth.toFixed(1)}°`
    note.textContent = position.above ? L('Above the geometric horizon. Daylight and weather still affect what you can see.', 'Ở trên chân trời hình học. Ánh sáng ban ngày và thời tiết vẫn ảnh hưởng khả năng quan sát.') : L('Below the horizon at this moment. Move the clock to find it above the horizon.', 'Đang dưới chân trời. Đổi giờ để xem lúc thiên thể lên trên chân trời.')
    detail.replaceChildren(title, value, note)
    root.querySelector('#pm-hint')!.textContent = L('Carriage follows azimuth', 'Đầu ngắm chạy theo phương vị')
    root.querySelector('#pm-readout')!.textContent = `${label} · ${position.above ? L('above horizon', 'trên chân trời') : L('below horizon', 'dưới chân trời')}`
    root.querySelector('#pm-svg')!.setAttribute('aria-label', `${label}: ${position.altitude.toFixed(1)}°, ${position.azimuth.toFixed(1)}°`)
    void motion.animate(carriage, frames, 540).then(finished => { if (finished && current === revision) root.dataset.phase = 'read' })
    root.querySelector('#pm-status')!.textContent = `${label}, ${L('altitude', 'độ cao')} ${position.altitude.toFixed(1)}°, ${L('azimuth', 'phương vị')} ${position.azimuth.toFixed(1)}°.`
  }
  const advance = (minutes: number): void => {
    if (!params) return
    const next = new Date(new Date(`${params.date}T${params.time}:00Z`).getTime() + minutes * 60e3).toISOString()
    clock({ date: next.slice(0, 10), time: next.slice(11, 16) })
  }
  body.onchange = sight; track.onchange = sight
  root.querySelector<HTMLButtonElement>('#pm-prev')!.onclick = () => advance(-60)
  root.querySelector<HTMLButtonElement>('#pm-next')!.onclick = root.querySelector<HTMLButtonElement>('#pm-crown')!.onclick = () => advance(60)
  slider.oninput = () => { if (params) clock({ date: params.date, time: `${String(Math.floor(Number(slider.value) / 60)).padStart(2, '0')}:${String(Number(slider.value) % 60).padStart(2, '0')}` }) }
  return {
    clear(): void {
      motion.stop(); revision++; params = null; root.dataset.phase = 'empty'
      root.querySelector('#pm-sky')!.removeAttribute('href'); target.setAttribute('visibility', 'hidden'); root.querySelector('#pm-tracks')!.replaceChildren()
      root.querySelector('#pm-readout')!.textContent = '—'; root.querySelector('#pm-detail')!.textContent = L('Enter a valid date and time above.', 'Nhập ngày giờ hợp lệ ở bên trên.')
      root.querySelectorAll<HTMLInputElement | HTMLButtonElement | HTMLSelectElement>('input, button, select').forEach(control => { control.disabled = true })
    },
    update(p, poster): void {
      params = { ...p }; root.dataset.date = p.date; root.dataset.time = p.time; root.dataset.tz = String(p.tz); root.dataset.lat = String(p.lat); root.dataset.lon = String(p.lon); root.dataset.skyTheme = p.theme
      root.querySelectorAll<HTMLInputElement | HTMLButtonElement | HTMLSelectElement>('input, button, select').forEach(control => { control.disabled = false })
      const width = poster.width, radius = width * .455, cx = width / 2, cy = radius + 190 * width / 2480
      cropContext.clearRect(0, 0, 800, 800); cropContext.drawImage(poster, cx - radius, cy - radius, radius * 2, radius * 2, 0, 0, 800, 800)
      root.querySelector('#pm-sky')!.setAttribute('href', crop.toDataURL('image/png'))
      const [hour, minute] = p.time.split(':').map(Number); slider.value = String(hour * 60 + minute)
      root.querySelector('#pm-clock')!.textContent = p.time
      root.querySelector('#pm-time-label')!.textContent = `${p.date.split('-').reverse().join('/')} · ${p.time}`
      sight()
    },
  }
}
