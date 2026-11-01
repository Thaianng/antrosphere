import * as THREE from 'three'
import { createMoonSurface, SYNODIC_DAYS, type MoonSurface } from './moon-surface'
import type { PlanetExperience } from './planet-experience'
import './planet-experience.css'

type Context = { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; onClose(): void }

/** Standing on the Moon: drag to look around, scrub or fast-forward one lunar day (sunrise to sunrise, 29.5 Earth days).
 * Shares the planet-experience shell and styles; the scene is src/moon-surface.ts, the same one the channel's films use. */
export async function openMoonSurfaceExperience({ renderer, language, onClose }: Context): Promise<PlanetExperience> {
  const vi = language === 'vi', say = (en: string, vn: string): string => vi ? vn : en
  const surface: MoonSurface = await createMoonSurface(renderer, { base: import.meta.env.BASE_URL, quality: renderer.capabilities.maxSamples >= 4 ? 'cinematic' : 'balanced' })
  const dialog = document.createElement('dialog')
  dialog.id = 'planet-experience'; dialog.setAttribute('aria-labelledby', 'planet-title')
  dialog.innerHTML = `
    <div id="planet-look" class="planet-look" tabindex="0" role="group" aria-label="${say('Drag to look around', 'Kéo để nhìn quanh')}"></div>
    <header class="planet-header">
      <a class="planet-brand" href="#" id="planet-back">← ATLAS OF SPACE</a>
      <button id="planet-exit" class="planet-button" type="button" autofocus>${say('Back to orbit', 'Về quỹ đạo')} <span aria-hidden="true">×</span></button>
    </header>
    <div class="planet-heading"><h2 id="planet-title">${say('On the Moon', 'Đứng trên Mặt Trăng')}</h2>
      <p>${say('5°S 80°W, near the western limb · one day lasts a month', '5° Nam, 80° Tây, gần rìa tây · một ngày dài cả tháng')}</p></div>
    <section class="planet-report" aria-labelledby="moon-report-title">
      <h3 id="moon-report-title">${say('Lunar day', 'Ngày trên Mặt Trăng')}</h3>
      <div class="planet-readings" aria-live="polite" aria-atomic="true">
        <div><span>${say('SINCE SUNRISE', 'TỪ LÚC MẶT TRỜI MỌC')}</span><strong id="moon-days"></strong></div>
        <div><span>${say('SUN ELEVATION', 'ĐỘ CAO MẶT TRỜI')}</span><strong id="moon-sun"></strong></div>
      </div>
      <label for="moon-time" class="planet-reference">${say('Earth days since local sunrise', 'Số ngày Trái Đất kể từ bình minh')}</label>
      <input id="moon-time" type="range" min="0" max="${SYNODIC_DAYS.toFixed(2)}" step="0.01" value="0.3" style="width:100%;min-height:44px;accent-color:var(--accent)">
      <div class="planet-levels" role="group" aria-label="${say('Jump to', 'Chuyển tới')}">
        <button type="button" data-day="0.25">${say('Sunrise', 'Bình minh')}</button><button type="button" data-day="7.38">${say('Noon', 'Giữa trưa')}</button>
        <button type="button" data-day="14.6">${say('Sunset', 'Hoàng hôn')}</button><button type="button" data-day="22.1">${say('Midnight', 'Nửa đêm')}</button>
        <button type="button" id="moon-play" aria-pressed="false">${say('Fast-forward', 'Tua nhanh')}</button>
      </div>
      <p class="planet-nature">${say('Sunrise to sunrise takes about 29.5 Earth days: nearly two weeks of sunlight, then nearly two weeks of night.', 'Từ bình minh tới bình minh mất khoảng 29,5 ngày Trái Đất: gần hai tuần nắng, rồi gần hai tuần đêm.')}</p>
      <p class="planet-reference">${say('Earth stays almost fixed low in the eastern sky and only changes phase — full when the Sun sets here. The night ground is lit by earthshine (brightened for the eye).', 'Trái Đất gần như đứng yên thấp ở trời đông, chỉ đổi pha — tròn đúng lúc Mặt Trời lặn ở đây. Mặt đất ban đêm sáng nhờ ánh Trái Đất (đã tăng sáng để dễ nhìn).')}</p>
      <p class="planet-reference">${say('Illustrative terrain with a realistic crater population and scanned rocks (Poly Haven, CC0); not a surveyed landing site. Source: NASA NSSDCA Moon fact sheet.', 'Địa hình minh họa với mật độ hố va chạm và đá quét 3D thật (Poly Haven, CC0); không phải một điểm hạ cánh đã khảo sát. Nguồn: NASA NSSDCA Moon fact sheet.')}</p>
    </section>`
  document.body.append(dialog); document.body.classList.add('planet-exploring'); dialog.showModal()
  const $ = <T extends HTMLElement>(id: string): T => dialog.querySelector<T>(`#${id}`)!
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.04, 1e7)
  scene.background = new THREE.Color(0); scene.add(surface.root)
  let days = 0.3, playing = false, yaw = 0, pitch = 8, exposure = 1, disposed = false
  const slider = $<HTMLInputElement>('moon-time'), play = $<HTMLButtonElement>('moon-play')
  const show = (): void => {
    surface.setTime(days); slider.value = String(days)
    if (!playing) exposure = surface.exposure() // a jump in time should not fade in over seconds

    $('moon-days').textContent = `${days.toLocaleString(language, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} ${say('d', 'ngày')}`
    $('moon-sun').textContent = `${surface.sunElevation().toLocaleString(language, { maximumFractionDigits: 0 })}°`
  }
  slider.oninput = () => { days = Number(slider.value); show() }
  dialog.querySelectorAll<HTMLButtonElement>('[data-day]').forEach(b => { b.onclick = () => { days = Number(b.dataset.day); show() } })
  play.onclick = () => { playing = !playing; play.setAttribute('aria-pressed', String(playing)) }
  const look = $('planet-look'), events = new AbortController(), { signal } = events
  let drag: { x: number; y: number } | null = null
  look.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; look.setPointerCapture(e.pointerId) }, { signal })
  look.addEventListener('pointermove', e => { if (!drag) return; yaw += (e.clientX - drag.x) * 0.15; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag.y) * 0.15, -30, 80); drag = { x: e.clientX, y: e.clientY } }, { signal })
  look.addEventListener('pointerup', () => { drag = null }, { signal })
  look.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] }[e.key]
    if (k) { e.preventDefault(); yaw += k[0]; pitch = THREE.MathUtils.clamp(pitch + k[1], -30, 80) }
  }, { signal })
  const shadows = renderer.shadowMap.enabled, toneExposure = renderer.toneMappingExposure
  renderer.shadowMap.enabled = true
  const dispose = (): void => {
    if (disposed) return
    disposed = true; events.abort(); surface.dispose(); scene.clear()
    renderer.shadowMap.enabled = shadows; renderer.toneMappingExposure = toneExposure
    dialog.close(); dialog.remove(); document.body.classList.remove('planet-exploring'); onClose()
  }
  $('planet-exit').onclick = dispose; $('planet-back').onclick = e => { e.preventDefault(); dispose() }
  dialog.addEventListener('cancel', e => { e.preventDefault(); dispose() }, { signal })
  show()
  let frames = 0
  return {
    render(dt: number): void {
      if (disposed) return
      if (playing) { days = (days + dt * 1.5) % SYNODIC_DAYS; show() }
      const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, eye = new THREE.Vector3(0, surface.heightAt(0, 1) + 1.6, 1)
      camera.position.copy(eye); camera.lookAt(eye.clone().add(new THREE.Vector3(-Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b))))
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); surface.update(camera)
      exposure += (surface.exposure() - exposure) * Math.min(1, dt * 2)
      renderer.toneMappingExposure = exposure; renderer.setRenderTarget(null); renderer.render(scene, camera); frames++
    },
    state: () => ({ id: 'moon', level: 'surface', frames, world: -1, seed: 0, hypothesis: false, weather: null }),
    dispose,
  }
}
