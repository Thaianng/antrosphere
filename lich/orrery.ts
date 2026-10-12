import { calendarMoment, calendarMotion, type CalendarDay } from '../src/calendar-machine.ts'
import { TERMS } from '../src/lunar.ts'
import { calendarDate } from '../src/home.ts'
import { calendarArt, CALENDAR_CAMERA, EARTH_TRACK, MOON_TRACK, phaseDisc } from './anatomy/calendar-art.ts'
import { depthOf } from './anatomy/iso.ts'
import { translation } from './anatomy/parts.ts'
import './anatomy/style.css'

type Context = { VI: boolean; L: (en: string, vi: string) => string; LOCALE: string }
const DAY = 864e5

export function initCalendarMachine({ VI, L, LOCALE }: Context, select: (day: CalendarDay) => void): { show(day: CalendarDay): void } {
  const root = document.getElementById('calendar-machine') as HTMLDetailsElement
  root.open = matchMedia('(min-width: 861px)').matches
  root.innerHTML = `<summary id="cm-toggle">${L('Moon & solar terms', 'Trăng và tiết khí')}</summary><div id="cm-content" class="cm-content"><p class="cm-intro">${L('Explore the Moon and solar terms around your selected date. Play a month to preview how they change.', 'Quan sát Trăng và tiết khí quanh ngày đã chọn. Bấm “Xem chuyển động” để chạy minh họa một tháng.')}</p><figure class="iso machine-figure"><div class="iso-plate"><header class="machine-header"><span class="machine-number">FIG. 01 / LUNA</span><h2>${L('A month in motion', 'Một tháng chuyển động')}</h2></header>${calendarArt(CALENDAR_CAMERA)}<div class="machine-bottom"><span id="cm-hint">${L('Turn through the days', 'Đi qua từng ngày')}</span><output id="cm-readout" data-readout></output></div></div><div class="cm-controls"><button id="cm-prev" class="machine-button" type="button" aria-label="${L('Previous day', 'Ngày trước')}">‹</button><label class="cm-date"><span>${L('Date on the calendar', 'Ngày trên lịch')}</span><input id="cm-date" type="date" min="1800-01-01" max="2199-12-31"/></label><button id="cm-next" class="machine-button" type="button" aria-label="${L('Next day', 'Ngày tiếp theo')}">›</button><button id="cm-play" class="machine-button cm-play" type="button" aria-pressed="false">${L('Play a month', 'Xem chuyển động')}</button></div><label class="cm-scrub"><span>${L('Explore the days around your date', 'Khám phá các ngày quanh ngày đã chọn')}</span><input id="cm-scrub" type="range" min="-15" max="15" step="1" value="0"/></label><dl class="machine-readings"><div><dt>${L('Lunar date', 'Ngày âm')}</dt><dd id="cm-lunar"></dd></div><div><dt>${L('Moon illuminated', 'Trăng sáng')}</dt><dd id="cm-lit"></dd></div><div><dt>${L('Solar term', 'Tiết khí')}</dt><dd id="cm-term"></dd></div></dl><figcaption>${L('The real directions of the Sun, Earth and Moon drive this instrument. Bodies and distances are enlarged to show the mechanism. Choose a date to follow it on your calendar.', 'Hướng thật của Mặt Trời, Trái Đất và Mặt Trăng điều khiển mô hình. Kích thước và khoảng cách được phóng đại để dễ quan sát. Chọn ngày để xem cùng ngày đó trên lịch.')}</figcaption></figure></div>`
  const el = <T extends Element>(id: string): T => root.querySelector<T>(`#${id}`)!
  const date = el<HTMLInputElement>('cm-date'), scrub = el<HTMLInputElement>('cm-scrub'), play = el<HTMLButtonElement>('cm-play'), readout = el<HTMLOutputElement>('cm-readout')
  const earth = el<SVGGElement>('cm-earth'), moon = el<SVGGElement>('cm-moon'), globe = el<SVGGElement>('cm-globe'), bodies = el<SVGGElement>('cm-bodies'), systems = el<SVGGElement>('cm-systems'), sun = el<SVGGElement>('cm-sun')
  el<SVGSVGElement>('cm-svg').setAttribute('aria-label', L('Sun, Earth and Moon on a mechanical calendar', 'Mặt Trời, Trái Đất và Mặt Trăng trên bộ máy lịch thiên văn'))
  readout.setAttribute('aria-live', 'off')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const motionNote = document.createElement('p')
  motionNote.id = 'cm-motion-note'; motionNote.className = 'cm-intro note keep'; motionNote.hidden = !still.matches
  motionNote.textContent = L('Reduced motion is enabled on your device. Explore with the date, arrow buttons or slider.', 'Thiết bị đang bật giảm chuyển động. Bạn vẫn xem từng ngày bằng ô ngày, nút mũi tên hoặc thanh trượt.')
  root.querySelector('.cm-controls')!.after(motionNote)
  play.setAttribute('aria-describedby', motionNote.id)
  play.disabled = still.matches
  play.title = L('A motion preview; use the date controls when reduced motion is enabled', 'Minh họa chuyển động; dùng các nút chọn ngày khi đã bật giảm chuyển động')
  let selected = Date.now(), shown = selected, anchor = selected, frame = 0, last = 0, visible = false, touring = false, clock = 0
  const paint = (): void => {
    const m = calendarMotion(shown), e: [number, number, number] = [EARTH_TRACK * Math.cos(m.earth), EARTH_TRACK * Math.sin(m.earth), 0], p: [number, number, number] = [MOON_TRACK * Math.cos(m.moon), MOON_TRACK * Math.sin(m.moon), 0]
    earth.setAttribute('transform', translation(e, CALENDAR_CAMERA)); moon.setAttribute('transform', translation(p, CALENDAR_CAMERA))
    const front = depthOf(p, CALENDAR_CAMERA) > 0
    if (bodies.lastElementChild !== (front ? moon : globe)) bodies.append(front ? moon : globe)
    const near = depthOf(e, CALENDAR_CAMERA) > 0
    if (systems.lastElementChild !== (near ? earth : sun)) systems.append(near ? earth : sun)
    el<SVGPathElement>('cm-phase-disc').setAttribute('d', phaseDisc(m.phase.lit, m.phase.waxing))
    for (const segment of root.querySelectorAll<SVGGElement>('[data-term]')) segment.classList.toggle('active-term', +segment.dataset.term! === m.term)
    el<HTMLElement>('cm-lunar').textContent = `${m.lunar.day}/${m.lunar.month}${m.lunar.leap ? L(' leap', ' nhuận') : ''}`
    el<HTMLElement>('cm-lit').textContent = `${Math.round(m.phase.lit * 100)}% · ${m.phase.waxing ? L('waxing', 'tròn dần') : L('waning', 'khuyết dần')}`
    el<HTMLElement>('cm-term').textContent = TERMS[m.term][VI ? 1 : 0]
    const time = new Date(shown + 7 * 3600e3)
    readout.textContent = `${m.day.d}/${m.day.m}/${m.day.y} · ${String(time.getUTCHours()).padStart(2, '0')}:${String(time.getUTCMinutes()).padStart(2, '0')} ${L('VN', 'VN')}`
    el<HTMLElement>('cm-hint').textContent = touring ? L('Month preview · pause to choose', 'Chạy minh họa · dừng để chọn ngày') : L('Synced with your calendar', 'Cùng ngày trên lịch')
  }
  const run = (): void => { if (!frame && root.open && visible && touring && !still.matches) { last = 0; frame = requestAnimationFrame(tick) } }
  const tick = (now: number): void => {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 0
    last = now
    clock += dt; shown = selected + (1 - Math.cos(clock * Math.PI / 14)) * Math.min(29.530588853 * DAY, calendarMoment({ y: 2199, m: 12, d: 31 }) - selected) / 2
    paint()
    frame = root.open && visible && touring && !still.matches ? requestAnimationFrame(tick) : 0
  }
  const pause = (): void => { cancelAnimationFrame(frame); frame = 0; touring = false; shown = selected; play.setAttribute('aria-pressed', 'false'); play.textContent = L('Play a month', 'Xem chuyển động'); paint() }
  const startTour = (): void => { touring = true; clock = 0; play.setAttribute('aria-pressed', 'true'); play.textContent = L('Pause preview', 'Dừng minh họa'); run() }
  root.ontoggle = () => { if (!root.open) pause() }
  const choose = (ms: number): void => {
    pause()
    const d = new Date(ms + 7 * 3600e3)
    select({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() })
  }
  el<HTMLButtonElement>('cm-prev').onclick = () => choose(selected - DAY)
  el<HTMLButtonElement>('cm-next').onclick = () => choose(selected + DAY)
  date.required = true
  date.onchange = () => {
    if (!date.reportValidity()) return
    const day = calendarDate(date.value)
    if (!day) throw new RangeError(`Cannot select calendar date: ${date.value}`)
    anchor = calendarMoment(day); scrub.value = '0'; choose(anchor)
  }
  scrub.oninput = () => choose(anchor + +scrub.value * DAY)
  play.onclick = () => {
    if (touring) { pause(); return }
    startTour()
  }
  root.addEventListener('pointerdown', e => { if ((e.target as Element).closest('#cm-svg')) pause() })
  root.addEventListener('keydown', e => { if (e.key === 'Escape') pause() })
  still.addEventListener('change', () => { motionNote.hidden = !still.matches; play.disabled = still.matches || selected >= calendarMoment({ y: 2199, m: 12, d: 31 }); if (still.matches) pause(); paint() })
  new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting && !document.hidden; if (visible) run(); else { cancelAnimationFrame(frame); frame = 0 } }, { rootMargin: '60px' }).observe(root)
  document.addEventListener('visibilitychange', () => { visible = !document.hidden && root.getBoundingClientRect().bottom > 0 && root.getBoundingClientRect().top < innerHeight + 60; if (visible) run(); else { cancelAnimationFrame(frame); frame = 0 } })
  return { show(day: CalendarDay): void {
    const ms = calendarMoment(day)
    if (date.value && ms !== selected) pause()
    if (Math.abs(ms - anchor) > 15 * DAY) { anchor = ms; scrub.value = '0' }
    selected = ms
    if (!touring) shown = ms
    if (!date.value) { shown = ms; anchor = ms }
    date.value = `${day.y}-${String(day.m).padStart(2, '0')}-${String(day.d).padStart(2, '0')}`
    scrub.min = String(Math.max(-15, Math.ceil((calendarMoment({ y: 1800, m: 1, d: 1 }) - anchor) / DAY)))
    scrub.max = String(Math.min(15, Math.floor((calendarMoment({ y: 2199, m: 12, d: 31 }) - anchor) / DAY)))
    scrub.value = String(Math.round((ms - anchor) / DAY))
    el<HTMLButtonElement>('cm-prev').disabled = ms <= calendarMoment({ y: 1800, m: 1, d: 1 })
    el<HTMLButtonElement>('cm-next').disabled = ms >= calendarMoment({ y: 2199, m: 12, d: 31 })
    play.disabled = still.matches || ms >= calendarMoment({ y: 2199, m: 12, d: 31 })
    paint()
  } }
}
