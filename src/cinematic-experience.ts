import type * as THREE from 'three'
import type { GraphicsProfile } from './graphics-quality'
import { createImpactScene, type ImpactScene } from './cinematic-scene'
import { advanceImpact, IMPACT_DURATION, sampleImpact, type ImpactPhase } from './cinematic-impact'
import './cinematic.css'
import { initImpactLab } from './impact-lab-controls'

type Context = { renderer: THREE.WebGLRenderer; graphics: GraphicsProfile; language: 'en' | 'vi'; initialTarget?: string; onClose(): void }
export type CinematicExperience = ReturnType<typeof openCinematicExperience>

export function openCinematicExperience({ renderer, graphics, language, initialTarget, onClose }: Context) {
  const say = (en: string, vi: string): string => language === 'vi' ? vi : en
  const dialog = document.createElement('dialog')
  dialog.id = 'cinematic-experience'; dialog.setAttribute('aria-labelledby', 'cinematic-title')
  dialog.setAttribute('aria-describedby', 'cinematic-notice')
  dialog.innerHTML = `
    <div id="cinematic-look" tabindex="0" role="group" aria-label="${say('Orbit the planets with drag or arrow keys; pinch to zoom', 'Kéo hoặc dùng phím mũi tên để xoay quanh hành tinh; chụm để thu phóng')}"></div>
    <header class="cinematic-header">
      <span class="cinematic-brand"><svg aria-hidden="true"><use href="#i-orbit"/></svg> ANTROSPHERE <b>/ IMPACT</b></span>
      <div class="cinematic-modes" role="group" aria-label="${say('Experience mode', 'Chế độ khám phá')}"><button id="cinematic-lab-mode" aria-pressed="false">${say('Laboratory', 'Thí nghiệm')}</button><button id="cinematic-film-mode" aria-pressed="true">${say('Illustrated scene', 'Cảnh minh họa')}</button></div>
      <div class="cinematic-header-actions"><button id="cinematic-clean" class="cinematic-button" aria-expanded="true" aria-controls="cinematic-chrome">${say('Hide controls', 'Ẩn bảng')}</button>
      <button id="cinematic-exit" class="cinematic-button" autofocus>${say('Back to Atlas', 'Về Atlas')} <span aria-hidden="true">×</span></button></div>
    </header>
    <div id="cinematic-chrome">
      <div class="cinematic-heading"><p class="cinematic-eyebrow">${say('A WORLD IN THE MAKING', 'KHI MỘT THẾ GIỚI THÀNH HÌNH')}</p>
        <h2 id="cinematic-title">${say('Worlds collide.', 'Khi thế giới va chạm.')}</h2>
        <p>${say('Rock. Fire. The beginning of something new.', 'Đá. Lửa. Khởi đầu của một thế giới mới.')}</p>
      </div>
      <section id="impact-lab-root" hidden aria-label="${say('Impact experiment', 'Thí nghiệm va chạm')}"></section>
      <footer class="cinematic-console">
        <div class="cinematic-toolbar">
          <div class="cinematic-palettes" role="group" aria-label="${say('Planet material', 'Vật liệu hành tinh')}">
            <button data-impact-palette="molten" aria-pressed="true"><i class="palette-molten"></i>${say('Molten', 'Dung nham')}</button>
            <button data-impact-palette="ocean" aria-pressed="false"><i class="palette-ocean"></i>${say('Ocean', 'Đại dương')}</button>
            <button data-impact-palette="ice" aria-pressed="false"><i class="palette-ice"></i>${say('Ice', 'Băng')}</button>
          </div>
          <div id="impact-views" class="impact-views" role="group" aria-label="${say('Camera view and scale', 'Góc nhìn và tỉ lệ')}" hidden>
            <button id="impact-overview" type="button">${say('Overview', 'Toàn cảnh')}</button><button id="impact-focus" type="button">${say('Impact site', 'Điểm rơi')}</button><button id="impact-inspect" type="button">${say('Projectile', 'Vật thể')}</button><button id="impact-scale-toggle" type="button" aria-pressed="true">${say('True scale', 'Tỉ lệ thật')}</button>
          </div>
          <button id="cinematic-reset" class="cinematic-button">${say('Reset camera', 'Góc nhìn đầu')}</button>
        </div>
        <div id="impact-telemetry" hidden>
          <div class="impact-physical-time"><span id="impact-clock-label">${say('PHYSICAL TIME', 'THỜI GIAN VẬT LÝ')}</span><output id="impact-physical-clock" aria-live="off" aria-labelledby="impact-clock-label"></output><span id="impact-time-reference"></span></div>
          <dl class="impact-live"><div><dt>${say('Speed now', 'Tốc độ hiện tại')}</dt><dd id="impact-live-speed"></dd></div><div><dt>${say('Solid mass remaining', 'Khối lượng rắn còn lại')}</dt><dd id="impact-live-mass"></dd></div><div><dt>${say('Transferred energy', 'Năng lượng đã truyền')}</dt><dd id="impact-live-energy"></dd></div></dl>
        </div>
        <div class="cinematic-transport">
          <button id="cinematic-play" class="cinematic-play" aria-pressed="false"></button>
          <div class="cinematic-timeline"><label for="cinematic-time" class="cinematic-sr">${say('Impact timeline, 60 illustrative seconds', 'Diễn biến va chạm, 60 giây minh họa')}</label>
            <div class="cinematic-time-row"><span id="cinematic-phase" role="status" aria-live="polite"></span><output id="cinematic-clock" for="cinematic-time"></output></div>
            <input id="cinematic-time" type="range" min="0" max="60" value="24" step="0.1" />
          </div>
          <button id="cinematic-replay" class="cinematic-button" aria-label="${say('Replay from the beginning', 'Phát lại từ đầu')}"><svg aria-hidden="true"><use href="#i-rew"/></svg><span>${say('Replay', 'Phát lại')}</span></button>
        </div>
        <nav class="cinematic-chapters" aria-label="${say('Impact stages', 'Các giai đoạn va chạm')}">
          <button data-impact-time="0">01 <span>${say('Approach', 'Tiếp cận')}</span></button>
          <button data-impact-time="18">02 <span>${say('Contact', 'Tiếp xúc')}</span></button>
          <button data-impact-time="26">03 <span>${say('Ejection', 'Văng vật chất')}</span></button>
          <button data-impact-time="50">04 <span>${say('Aftermath', 'Tàn dư')}</span></button>
        </nav>
        <div class="cinematic-notes"><span>${say('Drag to orbit · scroll or pinch to zoom', 'Kéo để xoay · cuộn hoặc chụm để thu phóng')}</span>
          <span id="cinematic-notice">${say('Artistic illustration · not a calibrated impact simulation', 'Minh họa nghệ thuật · không phải mô phỏng va chạm đã hiệu chuẩn')}</span></div>
      </footer>
    </div>`
  const element = <T extends HTMLElement = HTMLElement>(id: string): T => {
    const found = dialog.querySelector<T>(`#${id}`)
    if (!found) throw new Error(`Cinematic is missing #${id}.`)
    return found
  }
  const events = new AbortController(), signal = events.signal
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const playback = { seconds: 24, paused: true }
  const timeline = element<HTMLInputElement>('cinematic-time'), play = element<HTMLButtonElement>('cinematic-play')
  const phase = element('cinematic-phase'), clock = element('cinematic-clock'), chrome = element('cinematic-chrome'), clean = element('cinematic-clean')
  const phases: Record<ImpactPhase, string> = {
    approach: say('Approach', 'Tiếp cận'), contact: say('First contact', 'Tiếp xúc đầu tiên'),
    ejection: say('Molten material & ejecta', 'Vật chất nóng chảy & mảnh vỡ'), aftermath: say('A glowing aftermath', 'Tàn dư còn rực nóng'),
  }
  let layoutObserver: ResizeObserver | null = null
  let scene: ImpactScene, disposed = false, currentPhase: string | null = null, labMode = false, trueScale = true
  const display = (): void => {
    const frame = labMode ? scene.sample(playback.seconds) : sampleImpact(playback.seconds)
    if (frame.phase !== currentPhase) {
      currentPhase = frame.phase
      const labPhases: Record<string, string> = {
        approach: say('Gravitational approach', 'Tiếp cận dưới trọng lực'), entry: say('Atmospheric entry · drag and ablation', 'Vào khí quyển · lực cản và mất vật liệu'),
        breakup: say('Fragment cloud · deceleration', 'Đám mảnh vỡ · giảm tốc'), contact: say('Energy transfer at contact', 'Truyền năng lượng lúc tiếp xúc'),
        ejection: scene.surface() === 'atmosphere' ? say('Hot gas and fine dust plume', 'Luồng khí nóng và bụi mịn') : scene.surface() === 'water' ? say('Water and vapor plume', 'Luồng nước và hơi') : say('Excavation and ballistic ejecta', 'Đào hố và vật liệu văng ra'),
        aftermath: say('Cooling and disturbance', 'Nguội dần và vùng xáo trộn'),
      }
      phase.textContent = labMode && scene.outcome()?.regime === 'outside-model' ? say('Global aftermath is outside this model', 'Chưa tính hậu quả va chạm toàn cầu') : labMode ? labPhases[frame.phase] : phases[frame.phase as ImpactPhase]
      if (labMode) dialog.querySelector('[data-impact-time="26"] span')!.textContent = scene.surface() === 'atmosphere' ? say('Gas plume', 'Luồng khí') : scene.surface() === 'water' ? say('Water plume', 'Luồng nước') : say('Ejecta', 'Văng vật chất')
      for (const [i, button] of [...dialog.querySelectorAll<HTMLButtonElement>('[data-impact-time]')].entries()) {
        if (['approach', 'entry', 'breakup'].includes(frame.phase) ? i === 0 : i === ['approach', 'contact', 'ejection', 'aftermath'].indexOf(frame.phase)) button.setAttribute('aria-current', 'step')
        else button.removeAttribute('aria-current')
      }
    }
    if (labMode) {
      const live = scene.sample(playback.seconds), outcome = scene.outcome()!
      const write = (id: string, value: string): void => { const node = element(id); if (node.textContent !== value) node.textContent = value }
      write('impact-physical-clock', `${live.physicalSeconds >= 0 ? '+' : '−'}${Math.abs(live.physicalSeconds).toPrecision(4)} s`)
      write('impact-time-reference', outcome.regime === 'atmospheric-entry' || outcome.regime === 'airburst' ? say('from peak deposition · variable playback speed', 'từ lúc truyền năng lượng mạnh nhất · tốc độ xem thay đổi') : say('from contact · variable playback speed', 'từ lúc tiếp xúc · tốc độ xem thay đổi'))
      write('impact-live-speed', `${live.speedKmS.toFixed(2)} km/s`)
      write('impact-live-mass', `${live.massKg.toExponential(2)} kg · ${(live.massFraction * 100).toFixed(1)}%`)
      write('impact-live-energy', `${(live.depositedEnergyJ + live.targetEnergyJ).toExponential(2)} J`)
    }
    timeline.value = String(Math.round(playback.seconds * 10) / 10)
    timeline.setAttribute('aria-valuetext', `${Math.round(playback.seconds)} / 60 · ${phase.textContent}`)
    timeline.style.setProperty('--progress', `${playback.seconds / IMPACT_DURATION * 100}%`)
    const wholeSeconds = Math.floor(playback.seconds)
    clock.textContent = `${Math.floor(wholeSeconds / 60).toString().padStart(2, '0')}:${String(wholeSeconds % 60).padStart(2, '0')} / 01:00`
    const pressed = String(!playback.paused)
    if (play.getAttribute('aria-pressed') !== pressed || !play.firstChild) {
      play.setAttribute('aria-pressed', pressed)
      play.setAttribute('aria-label', playback.paused ? say('Play impact', 'Chạy va chạm') : say('Pause impact', 'Dừng va chạm'))
      play.innerHTML = `<svg aria-hidden="true"><use href="#${playback.paused ? 'i-play' : 'i-pause'}"/></svg>`
    }
  }
  const togglePlay = (): void => { if (playback.seconds >= IMPACT_DURATION) playback.seconds = 0; playback.paused = !playback.paused; display() }
  play.addEventListener('click', togglePlay, { signal })
  timeline.addEventListener('input', () => { playback.seconds = timeline.valueAsNumber; playback.paused = true; display() }, { signal })
  element('cinematic-replay').addEventListener('click', () => { playback.seconds = 0; playback.paused = reduced.matches; display() }, { signal })
  element('cinematic-reset').addEventListener('click', () => scene.reset(), { signal })
  clean.addEventListener('click', () => {
    chrome.hidden = !chrome.hidden; clean.setAttribute('aria-expanded', String(!chrome.hidden))
    clean.textContent = chrome.hidden ? say('Show controls', 'Hiện bảng') : say('Hide controls', 'Ẩn bảng')
  }, { signal })
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-impact-palette]')) button.addEventListener('click', () => {
    const palette = button.dataset.impactPalette
    if (palette !== 'molten' && palette !== 'ocean' && palette !== 'ice') return
    scene.setPalette(palette)
    for (const sibling of dialog.querySelectorAll('[data-impact-palette]')) sibling.setAttribute('aria-pressed', String(sibling === button))
  }, { signal })
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-impact-time]')) button.addEventListener('click', () => { playback.seconds = Number(button.dataset.impactTime); playback.paused = true; display() }, { signal })
  reduced.addEventListener('change', () => { if (reduced.matches) { playback.paused = true; display() } }, { signal })
  dialog.addEventListener('keydown', e => {
    e.stopPropagation()
    if (e.code === 'Space' && e.target === element('cinematic-look')) { e.preventDefault(); togglePlay() }
    if (e.target !== element('cinematic-look')) return
    const offset: Record<string, [number, number]> = { ArrowLeft: [-.09, 0], ArrowRight: [.09, 0], ArrowUp: [0, -.07], ArrowDown: [0, .07] }
    if (offset[e.key]) { e.preventDefault(); scene.orbit(...offset[e.key]) }
  }, { signal })
  const dispose = (): void => {
    if (disposed) return
    disposed = true; events.abort(); layoutObserver?.disconnect(); scene.dispose()
    if (dialog.open) dialog.close()
    dialog.remove(); document.body.classList.remove('cinematic-open'); onClose()
  }
  element('cinematic-exit').addEventListener('click', dispose, { signal })
  dialog.addEventListener('cancel', e => { e.preventDefault(); dispose() }, { signal })
  dialog.addEventListener('close', dispose, { signal })
  try { scene = createImpactScene(renderer, element('cinematic-look'), graphics) }
  catch (error) { events.abort(); throw error }
  const lab = initImpactLab({ root: element('impact-lab-root'), language, signal, apply: (encounter, launch) => {
    playback.seconds = 0; playback.paused = !launch; currentPhase = null
    scene.setEncounter(encounter); scene.render(sampleImpact(0), 0); if (launch) scene.focusImpact(); display()
  } })
  element('impact-scale-toggle').addEventListener('click', () => {
    trueScale = !trueScale; scene.setPhysicalScale(trueScale)
    element('impact-scale-toggle').setAttribute('aria-pressed', String(trueScale))
    element('impact-scale-toggle').textContent = trueScale ? say('True scale', 'Tỉ lệ thật') : say('Enlarged', 'Phóng đại')
    scene.render(sampleImpact(playback.seconds), 0); scene.focusImpact(); display()
  }, { signal })
  element('impact-overview').addEventListener('click', scene.reset, { signal })
  element('impact-focus').addEventListener('click', scene.focusImpact, { signal })
  element('impact-inspect').addEventListener('click', () => { playback.seconds = 0; playback.paused = true; display(); scene.render(sampleImpact(0), 0); scene.focusProjectile() }, { signal })
  scene.setPickHandler(lab.setSite)
  const setLab = (target: string | null): void => {
    labMode = target !== null
    element('impact-lab-root').hidden = !labMode
    dialog.classList.toggle('impact-lab-open', labMode)
    element('cinematic-lab-mode').setAttribute('aria-pressed', String(labMode))
    element('cinematic-film-mode').setAttribute('aria-pressed', String(!labMode))
    element('impact-views').hidden = !labMode
    element('impact-telemetry').hidden = !labMode
    element('cinematic-reset').hidden = labMode
    dialog.querySelector<HTMLElement>('.cinematic-palettes')!.hidden = labMode
    element('cinematic-title').textContent = labMode ? say('Impact laboratory.', 'Thí nghiệm va chạm.') : say('Worlds collide.', 'Khi thế giới va chạm.')
    dialog.querySelector<HTMLElement>('.cinematic-eyebrow')!.textContent = labMode ? say('TRAJECTORY / ENERGY / CONTACT', 'QUỸ ĐẠO / NĂNG LƯỢNG / TIẾP XÚC') : say('A WORLD IN THE MAKING', 'KHI MỘT THẾ GIỚI THÀNH HÌNH')
    dialog.querySelector<HTMLElement>('.cinematic-heading > p:last-child')!.textContent = labMode ? say('Tap the planet to choose the impact site.', 'Bấm hành tinh để chọn điểm rơi.') : say('Rock. Fire. The beginning of something new.', 'Đá. Lửa. Khởi đầu của một thế giới mới.')
    element('cinematic-notice').textContent = labMode ? say('Coupled entry and energy transfer · reduced-order physics', 'Tính liên tục chuyển động và truyền năng lượng · mô hình xấp xỉ') : say('Artistic illustration · not a calibrated impact simulation', 'Minh họa nghệ thuật · không phải mô phỏng va chạm đã hiệu chuẩn')
    chrome.hidden = false; clean.setAttribute('aria-expanded', 'true'); clean.textContent = say('Hide controls', 'Ẩn bảng')
    if (target) lab.setTarget(target)
    else {
      dialog.querySelector('[data-impact-time="26"] span')!.textContent = say('Ejection', 'Văng vật chất')
      scene.setEncounter(null); scene.setPalette('molten'); playback.seconds = 24; playback.paused = true
      for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-impact-palette]')) button.setAttribute('aria-pressed', String(button.dataset.impactPalette === 'molten'))
      currentPhase = null; display()
    }
  }
  element('cinematic-lab-mode').addEventListener('click', () => { if (!labMode) setLab(lab.state().input.target) }, { signal })
  element('cinematic-film-mode').addEventListener('click', () => { if (labMode) setLab(null) }, { signal })
  try { document.body.append(dialog); dialog.showModal(); document.body.classList.add('cinematic-open'); display() }
  catch (error) { dispose(); throw error }
  layoutObserver = new ResizeObserver(() => {
    const height = dialog.querySelector('.cinematic-console')!.getBoundingClientRect().height
    const headerBottom = dialog.querySelector('.cinematic-header')!.getBoundingClientRect().bottom
    if (height) dialog.style.setProperty('--impact-console-height', `${height}px`)
    if (headerBottom) dialog.style.setProperty('--impact-header-bottom', `${headerBottom}px`)
  })
  layoutObserver.observe(dialog.querySelector('.cinematic-console')!)
  layoutObserver.observe(dialog.querySelector('.cinematic-header')!)
  if (initialTarget) setLab(initialTarget)
  return {
    render: (dt: number): void => {
      if (document.hidden) return
      playback.seconds = advanceImpact(playback, dt)
      if (playback.seconds >= IMPACT_DURATION) playback.paused = true
      display(); scene.render(sampleImpact(playback.seconds), dt)
      if (labMode) lab.showSurface(scene.surface(), scene.display())
    },
    state: () => ({ ...scene.state(), seconds: playback.seconds, paused: playback.paused, phase: labMode ? scene.sample(playback.seconds).phase : sampleImpact(playback.seconds).phase, mode: labMode ? 'lab' : 'cinematic' }),
    dispose, setLab,
  }
}
