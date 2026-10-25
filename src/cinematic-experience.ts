import type * as THREE from 'three'
import type { GraphicsProfile } from './graphics-quality'
import { createImpactScene, type ImpactScene } from './cinematic-scene'
import { advanceImpact, IMPACT_DURATION, sampleImpact, type ImpactPhase } from './cinematic-impact'
import './cinematic.css'

type Context = { renderer: THREE.WebGLRenderer; graphics: GraphicsProfile; language: 'en' | 'vi'; onClose(): void }
export type CinematicExperience = ReturnType<typeof openCinematicExperience>

export function openCinematicExperience({ renderer, graphics, language, onClose }: Context) {
  const say = (en: string, vi: string): string => language === 'vi' ? vi : en
  const dialog = document.createElement('dialog')
  dialog.id = 'cinematic-experience'; dialog.setAttribute('aria-labelledby', 'cinematic-title')
  dialog.setAttribute('aria-describedby', 'cinematic-notice')
  dialog.innerHTML = `
    <div id="cinematic-look" tabindex="0" role="group" aria-label="${say('Orbit the planets with drag or arrow keys; pinch to zoom', 'Kéo hoặc dùng phím mũi tên để xoay quanh hành tinh; chụm để thu phóng')}"></div>
    <header class="cinematic-header">
      <span class="cinematic-brand"><svg aria-hidden="true"><use href="#i-orbit"/></svg> ANTROSPHERE <b>/ CINEMATIC</b></span>
      <div><button id="cinematic-clean" class="cinematic-button" aria-expanded="true" aria-controls="cinematic-chrome">${say('Hide controls', 'Ẩn bảng')}</button>
      <button id="cinematic-exit" class="cinematic-button" autofocus>${say('Back to Atlas', 'Về Atlas')} <span aria-hidden="true">×</span></button></div>
    </header>
    <div id="cinematic-chrome">
      <div class="cinematic-heading"><p class="cinematic-eyebrow">${say('A WORLD IN THE MAKING', 'KHI MỘT THẾ GIỚI THÀNH HÌNH')}</p>
        <h2 id="cinematic-title">${say('Worlds collide.', 'Khi thế giới va chạm.')}</h2>
        <p>${say('Rock. Fire. The beginning of something new.', 'Đá. Lửa. Khởi đầu của một thế giới mới.')}</p>
      </div>
      <footer class="cinematic-console">
        <div class="cinematic-toolbar">
          <div class="cinematic-palettes" role="group" aria-label="${say('Planet material', 'Vật liệu hành tinh')}">
            <button data-impact-palette="molten" aria-pressed="true"><i class="palette-molten"></i>${say('Molten', 'Dung nham')}</button>
            <button data-impact-palette="ocean" aria-pressed="false"><i class="palette-ocean"></i>${say('Ocean', 'Đại dương')}</button>
            <button data-impact-palette="ice" aria-pressed="false"><i class="palette-ice"></i>${say('Ice', 'Băng')}</button>
          </div>
          <button id="cinematic-reset" class="cinematic-button">${say('Reset camera', 'Góc nhìn đầu')}</button>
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
  let scene: ImpactScene, disposed = false, currentPhase: ImpactPhase | null = null
  const display = (): void => {
    const frame = sampleImpact(playback.seconds)
    if (frame.phase !== currentPhase) {
      currentPhase = frame.phase; phase.textContent = phases[frame.phase]
      for (const [i, button] of [...dialog.querySelectorAll<HTMLButtonElement>('[data-impact-time]')].entries()) {
        if (i === ['approach', 'contact', 'ejection', 'aftermath'].indexOf(frame.phase)) button.setAttribute('aria-current', 'step')
        else button.removeAttribute('aria-current')
      }
    }
    timeline.value = String(Math.round(playback.seconds * 10) / 10)
    timeline.setAttribute('aria-valuetext', `${Math.round(playback.seconds)} / 60 · ${phases[frame.phase]}`)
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
    if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); togglePlay() }
    if (e.target !== element('cinematic-look')) return
    const offset: Record<string, [number, number]> = { ArrowLeft: [-.09, 0], ArrowRight: [.09, 0], ArrowUp: [0, -.07], ArrowDown: [0, .07] }
    if (offset[e.key]) { e.preventDefault(); scene.orbit(...offset[e.key]) }
  }, { signal })
  const dispose = (): void => {
    if (disposed) return
    disposed = true; events.abort(); scene.dispose()
    if (dialog.open) dialog.close()
    dialog.remove(); document.body.classList.remove('cinematic-open'); onClose()
  }
  element('cinematic-exit').addEventListener('click', dispose, { signal })
  dialog.addEventListener('cancel', e => { e.preventDefault(); dispose() }, { signal })
  dialog.addEventListener('close', dispose, { signal })
  try { scene = createImpactScene(renderer, element('cinematic-look'), graphics) }
  catch (error) { events.abort(); throw error }
  try { document.body.append(dialog); dialog.showModal(); document.body.classList.add('cinematic-open'); display() }
  catch (error) { dispose(); throw error }
  return {
    render: (dt: number): void => {
      if (document.hidden) return
      playback.seconds = advanceImpact(playback, dt)
      if (playback.seconds >= IMPACT_DURATION) playback.paused = true
      display(); scene.render(sampleImpact(playback.seconds), dt)
    },
    state: () => ({ ...scene.state(), seconds: playback.seconds, paused: playback.paused, phase: sampleImpact(playback.seconds).phase }),
    dispose,
  }
}
