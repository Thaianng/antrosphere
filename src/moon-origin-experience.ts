import * as THREE from 'three'
import { createMoonImpact, type MoonImpact } from './moon-origin'
import type { PlanetExperience } from './planet-experience'
import './planet-experience.css'

type Context = { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; onClose(): void }

/** The Moon's origin: scrub the giant impact, baked with scripts/moon-impact-sim.py. Shares the planet-experience shell; the scene is src/moon-origin.ts, the same one the channel's films use. */
export async function openMoonOriginExperience({ renderer, language, onClose }: Context): Promise<PlanetExperience> {
  const vi = language === 'vi', say = (en: string, vn: string): string => vi ? vn : en
  const impact: MoonImpact = await createMoonImpact({ url: `${import.meta.env.BASE_URL}moon-origin/impact` })
  const dialog = document.createElement('dialog')
  dialog.id = 'planet-experience'; dialog.setAttribute('aria-labelledby', 'planet-title')
  dialog.innerHTML = `
    <div id="planet-look" class="planet-look" tabindex="0" role="group" aria-label="${say('Drag to turn the view', 'Kéo để xoay góc nhìn')}"></div>
    <header class="planet-header">
      <a class="planet-brand" href="#" id="planet-back">← ATLAS OF SPACE</a>
      <button id="planet-exit" class="planet-button" type="button" autofocus>${say('Back to orbit', 'Về quỹ đạo')} <span aria-hidden="true">×</span></button>
    </header>
    <div class="planet-heading"><h2 id="planet-title">${say('Origin of the Moon', 'Nguồn gốc Mặt Trăng')}</h2>
      <p>${say('A Mars-sized world strikes the young Earth', 'Một thiên thể cỡ Sao Hỏa đâm vào Trái Đất trẻ')}</p></div>
    <section class="planet-report" aria-labelledby="origin-report-title">
      <h3 id="origin-report-title">${say('Giant impact', 'Va chạm khổng lồ')}</h3>
      <div class="planet-readings" aria-live="off">
        <div><span>${say('SIMULATED TIME', 'THỜI GIAN MÔ PHỎNG')}</span><strong id="origin-time"></strong></div>
        <div><span>${say('DEBRIS IN ORBIT', 'MẢNH VỠ TRÊN QUỸ ĐẠO')}</span><strong id="origin-disk"></strong></div>
      </div>
      <label for="origin-slider" class="planet-reference">${say('Hours since the start', 'Số giờ từ lúc bắt đầu')}</label>
      <input id="origin-slider" type="range" min="0" max="${impact.duration.toFixed(2)}" step="0.01" value="0" style="width:100%;min-height:44px;accent-color:var(--accent)">
      <div class="planet-levels" role="group" aria-label="${say('Playback', 'Phát')}">
        <button type="button" id="origin-play" aria-pressed="true">${say('Play', 'Phát')}</button>
      </div>
      <p class="planet-nature">${say('Struck off-centre, the impactor is torn into a long arm. Its iron core falls into Earth, while rock moving fast and sideways enough stays in orbit.', 'Bị đâm lệch tâm, thiên thể ấy bị xé thành một cánh tay dài. Lõi sắt rơi vào Trái Đất, còn đá đủ nhanh và đủ ngang thì ở lại trên quỹ đạo.')}</p>
      <p class="planet-reference">${say('Illustration from a low-resolution hydrodynamic simulation run for this site (SPH, Tillotson equation of state, impact family of Canup 2004); not research output. Debris mass is counted by equivalent circular orbit outside the planet. The count is high early on because much of that material falls back; at 24 hours this run settled near 1.7 Moon masses. Glow follows particle energy and is only roughly a temperature. Surface texture and small filler particles in the sparse debris are added for the picture.', 'Minh họa từ một mô phỏng thủy động lực độ phân giải thấp chạy riêng cho trang này (SPH, phương trình trạng thái Tillotson, họ va chạm của Canup 2004); không phải kết quả nghiên cứu. Khối lượng mảnh vỡ tính theo quỹ đạo tròn tương đương ngoài hành tinh. Số đầu cao vì nhiều phần sẽ rơi lại; ở giờ thứ 24, lần chạy này còn khoảng 1,7 khối lượng Trăng. Độ sáng theo năng lượng hạt, chỉ gần đúng với nhiệt độ. Vân bề mặt và các hạt phụ nhỏ trong phần mảnh vỡ thưa được thêm cho hình đẹp.')}</p>
    </section>`
  document.body.append(dialog); document.body.classList.add('planet-exploring'); dialog.showModal()
  const $ = <T extends HTMLElement>(id: string): T => dialog.querySelector<T>(`#${id}`)!
  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.05, 400)
  const slider = $<HTMLInputElement>('origin-slider'), play = $<HTMLButtonElement>('origin-play')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let hours = reduced ? 3 : 0, playing = !reduced, yaw = 0.55, pitch = 0.75, distance = 15, disposed = false, frames = 0
  const focus = new THREE.Vector3(), target = new THREE.Vector3()
  const show = (): void => {
    impact.setTime(hours); slider.value = String(hours)
    const number = (v: number, digits: number): string => v.toLocaleString(language, { maximumFractionDigits: digits, minimumFractionDigits: digits })
    $('origin-time').textContent = `${number(hours, 1)} ${say('h', 'giờ')}`
    $('origin-disk').textContent = `${number(impact.diskMoons(), 1)} ${say('Moon masses', 'lần khối lượng Trăng')}`
    play.setAttribute('aria-pressed', String(playing))
  }
  slider.oninput = () => { hours = Number(slider.value); playing = false; show() }
  play.onclick = () => { playing = !playing; if (playing && hours >= impact.duration) hours = 0; show() }
  const look = $('planet-look'), events = new AbortController(), { signal } = events
  let drag: { x: number; y: number } | null = null
  look.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; look.setPointerCapture(e.pointerId) }, { signal })
  look.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag.x) * 0.006; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag.y) * 0.006, -1.4, 1.4); drag = { x: e.clientX, y: e.clientY } }, { signal })
  look.addEventListener('pointerup', () => { drag = null }, { signal })
  look.addEventListener('wheel', e => { e.preventDefault(); distance = THREE.MathUtils.clamp(distance * Math.exp(e.deltaY * 0.001), 3.5, 40) }, { signal, passive: false })
  look.addEventListener('keydown', e => {
    const k = { ArrowLeft: [0.08, 0], ArrowRight: [-0.08, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]
    if (k) { e.preventDefault(); yaw += k[0]; pitch = THREE.MathUtils.clamp(pitch + k[1], -1.4, 1.4) }
  }, { signal })
  const dispose = (): void => {
    if (disposed) return
    disposed = true; events.abort(); impact.dispose()
    dialog.close(); dialog.remove(); document.body.classList.remove('planet-exploring'); onClose()
  }
  $('planet-exit').onclick = dispose; $('planet-back').onclick = e => { e.preventDefault(); dispose() }
  dialog.addEventListener('cancel', e => { e.preventDefault(); dispose() }, { signal })
  show()
  return {
    render(dt: number): void {
      if (disposed) return
      if (playing) { hours = Math.min(impact.duration, hours + dt * 0.25); if (hours >= impact.duration) playing = false; show() }
      impact.centre(target); focus.lerp(target, Math.min(1, dt * 1.5))
      camera.position.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)).multiplyScalar(distance).add(focus)
      camera.lookAt(focus); camera.aspect = innerWidth / innerHeight
      // Keep the planet clear of the side panel on wide screens.
      if (innerWidth > 800) camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.17, 0, innerWidth, innerHeight); else camera.clearViewOffset()
      camera.updateProjectionMatrix()
      renderer.setRenderTarget(null); renderer.setClearColor(0x01020a, 1); renderer.clear(); impact.render(renderer, camera); frames++
    },
    state: () => ({ id: 'moon', level: 'origin', frames, world: -1, seed: 0, hypothesis: false, weather: null }),
    dispose,
  }
}
