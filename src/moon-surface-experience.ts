import { createMoonEruption } from './moon-eruption'
import * as THREE from 'three'
import { createMoonSurface, SOL_DAYS, SYNODIC_DAYS, type MoonSurface } from './moon-surface'
import { prepareSpacecraft, spacecraftEnvironment } from './spacecraft-materials'
import { rigRover } from './rover-rig'
import { addMarsDust } from './mars-dust'
import { createRoverTracks } from './rover-tracks'
import type { PlanetExperience } from './planet-experience'
import './planet-experience.css'

type Context = { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; onClose(): void; body?: 'moon' | 'mars' }

/** Standing on the Moon: drag to look around, scrub or fast-forward one lunar day (sunrise to sunrise, 29.5 Earth days).
 * body 'mars': on the floor of Jezero crater beside Perseverance (with its rebuilt SHERLOC calibration target), one sol.
 * Shares the planet-experience shell and styles; the scene is src/moon-surface.ts, the same one the channel's films use. */
export async function openMoonSurfaceExperience({ renderer, language, onClose, body = 'moon' }: Context): Promise<PlanetExperience> {
  const vi = language === 'vi', say = (en: string, vn: string): string => vi ? vn : en, mars = body === 'mars', PERIOD = mars ? SOL_DAYS : SYNODIC_DAYS
  const base = import.meta.env.BASE_URL
  const [surface, rover]: [MoonSurface, THREE.Object3D | null] = await Promise.all([
    createMoonSurface(renderer, { base, body, quality: renderer.capabilities.maxSamples >= 4 ? 'cinematic' : 'balanced' }),
    mars ? Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/DRACOLoader.js')])
      .then(([{ GLTFLoader }, { DRACOLoader }]) => new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(base + 'draco/')).loadAsync(base + 'models/perseverance.glb'))
      .then(g => g.scene) : Promise.resolve(null)])
  // Hours on the slider: Earth days on the Moon, sols on Mars (both counted from local sunrise).
  const text = mars ? {
    title: say('Beside Perseverance', 'Đứng cạnh Perseverance'), place: say('Jezero crater, 18°N 77°E · one sol lasts 24 h 40 min', 'Hố Jezero, 18° Bắc 77° Đông · một ngày Sao Hỏa dài 24 giờ 40 phút'),
    report: say('Martian sol', 'Ngày Sao Hỏa'), unit: say('sol', 'sol'), slider: say('Sols since local sunrise', 'Số sol kể từ bình minh'),
    marks: [[0.03, say('Sunrise', 'Bình minh')], [0.25, say('Noon', 'Giữa trưa')], [0.48, say('Sunset', 'Hoàng hôn')], [0.62, say('Dusk', 'Chạng vạng')]] as [number, string][],
    notes: [say('Fine dust hangs in the thin air: the sky is butterscotch by day, and the Sun gathers a blue glow as it sets.', 'Bụi mịn lơ lửng trong khí loãng: ban ngày trời màu bơ, lúc hoàng hôn quanh Mặt Trời lại có quầng xanh.'),
      say('On the rover’s front, the SHERLOC calibration target carries the first spacesuit materials sent to Mars: a helmet visor, Vectran, Ortho-Fabric and two kinds of Teflon. Over 1,645 sols they collected fine and ultrafine dust (NASA/JPL, 2026).', 'Trên mũi xe, bia chuẩn SHERLOC mang những miếng vật liệu bộ đồ vũ trụ đầu tiên tới Sao Hỏa: kính mũ, Vectran, Ortho-Fabric và hai loại Teflon. Qua 1.645 sol chúng giữ lại bụi mịn và siêu mịn (NASA/JPL, 2026).'),
      say('Illustrative crater floor (scanned ground texture and rocks, Poly Haven CC0) with the Sun on an equinox path; not a surveyed site. Rover: NASA/JPL-Caltech model. Sources: NASA NSSDCA Mars fact sheet; NASA PIA26520, PIA24033.', 'Đáy hố minh họa (texture đất và đá quét thật, Poly Haven CC0), Mặt Trời theo quỹ đạo ngày xuân phân; không phải điểm đã khảo sát. Xe: mô hình NASA/JPL-Caltech. Nguồn: NASA NSSDCA Mars fact sheet; NASA PIA26520, PIA24033.')],
  } : {
    title: say('On the Moon', 'Đứng trên Mặt Trăng'), place: say('5°S 80°W, near the western limb · one day lasts a month', '5° Nam, 80° Tây, gần rìa tây · một ngày dài cả tháng'),
    report: say('Lunar day', 'Ngày trên Mặt Trăng'), unit: say('d', 'ngày'), slider: say('Earth days since local sunrise', 'Số ngày Trái Đất kể từ bình minh'),
    marks: [[0.25, say('Sunrise', 'Bình minh')], [7.38, say('Noon', 'Giữa trưa')], [14.6, say('Sunset', 'Hoàng hôn')], [22.1, say('Midnight', 'Nửa đêm')]] as [number, string][],
    notes: [say('Sunrise to sunrise takes about 29.5 Earth days: nearly two weeks of sunlight, then nearly two weeks of night.', 'Từ bình minh tới bình minh mất khoảng 29,5 ngày Trái Đất: gần hai tuần nắng, rồi gần hai tuần đêm.'),
      say('Earth stays almost fixed low in the eastern sky and only changes phase — full when the Sun sets here. The night ground is lit by earthshine (brightened for the eye).', 'Trái Đất gần như đứng yên thấp ở trời đông, chỉ đổi pha — tròn đúng lúc Mặt Trời lặn ở đây. Mặt đất ban đêm sáng nhờ ánh Trái Đất (đã tăng sáng để dễ nhìn).'),
      say('Illustrative terrain with a realistic crater population and scanned rocks (Poly Haven, CC0); not a surveyed landing site. Source: NASA NSSDCA Moon fact sheet.', 'Địa hình minh họa với mật độ hố va chạm và đá quét 3D thật (Poly Haven, CC0); không phải một điểm hạ cánh đã khảo sát. Nguồn: NASA NSSDCA Moon fact sheet.')],
  }
  const dialog = document.createElement('dialog')
  dialog.id = 'planet-experience'; dialog.setAttribute('aria-labelledby', 'planet-title')
  dialog.innerHTML = `
    <div id="planet-look" class="planet-look" tabindex="0" role="group" aria-label="${say('Drag to look around', 'Kéo để nhìn quanh')}"></div>
    <header class="planet-header">
      <a class="planet-brand" href="#" id="planet-back">← ATLAS OF SPACE</a>
      <button id="planet-exit" class="planet-button" type="button" autofocus>${say('Back to orbit', 'Về quỹ đạo')} <span aria-hidden="true">×</span></button>
    </header>
    <div class="planet-heading"><h2 id="planet-title">${text.title}</h2>
      <p>${text.place}</p></div>
    <section class="planet-report" aria-labelledby="moon-report-title">
      <h3 id="moon-report-title">${text.report}</h3>
      <div class="planet-readings" aria-live="polite" aria-atomic="true">
        <div><span>${say('SINCE SUNRISE', 'TỪ LÚC MẶT TRỜI MỌC')}</span><strong id="moon-days"></strong></div>
        <div><span>${say('SUN ELEVATION', 'ĐỘ CAO MẶT TRỜI')}</span><strong id="moon-sun"></strong></div>
      </div>
      <label for="moon-time" class="planet-reference">${text.slider}</label>
      <input id="moon-time" type="range" min="0" max="${(PERIOD / (mars ? SOL_DAYS : 1)).toFixed(2)}" step="${mars ? 0.002 : 0.01}" value="${mars ? 0.3 : 0.3}" style="width:100%;min-height:44px;accent-color:var(--accent)">
      <div class="planet-levels" role="group" aria-label="${say('Jump to', 'Chuyển tới')}">
        ${text.marks.map(([d, name]) => `<button type="button" data-day="${d}">${name}</button>`).join('')}
        <button type="button" id="moon-play" aria-pressed="false">${say('Fast-forward', 'Tua nhanh')}</button>
        ${mars ? '' : `<button type="button" id="moon-fire" aria-pressed="false">${say('Ancient fire fountain', 'Cột lửa cổ đại')}</button>`}
      </div>
      <p class="planet-nature">${text.notes[0]}</p>
      <p class="planet-reference">${text.notes[1]}</p>
      <p class="planet-reference">${text.notes[2]}</p>
      ${mars ? '' : `<p class="planet-reference">${say('Fire fountain: an illustration of the eruptions that spread the orange glass beads Apollo 17 found, about 3.6 billion years old. Droplets fly true parabolas under lunar gravity; its size and look are not measured.', 'Cột lửa: minh họa những đợt phun đã rải các hạt thủy tinh cam mà Apollo 17 tìm thấy, khoảng 3,6 tỷ năm tuổi. Các giọt bay theo parabol đúng với lực hấp dẫn Mặt Trăng; kích thước và hình dáng không phải số đo.')}</p>`}
    </section>`
  document.body.append(dialog); document.body.classList.add('planet-exploring'); dialog.showModal()
  const $ = <T extends HTMLElement>(id: string): T => dialog.querySelector<T>(`#${id}`)!
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.04, 1e7)
  scene.background = new THREE.Color(0); scene.add(surface.root)
  if (rover) {
    // Parked a few metres ahead of the observer, its front (and the calibration target) turned toward them.
    prepareSpacecraft(rover, 'perseverance'); const env = spacecraftEnvironment(renderer)
    rover.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; for (const mat of [m.material].flat()) if (mat instanceof THREE.MeshStandardMaterial) { mat.envMap = env; mat.envMapIntensity = 0.3 } })
    // A few hundred sols of settled dust; the rocker-bogie settles all six wheels onto the crater floor.
    addMarsDust(rover); scene.add(rover)
    const rig = rigRover(rover), ground = (x: number, z: number): number => surface.heightAt(x, z)
    if (rig) {
      // It drove in over the last 14 m, sweeping in from the left, so its own wheel tracks curve into view up to where it is parked.
      const tracks = createRoverTracks(rover, ground, { sun: surface.sunDir }); scene.add(tracks.object)
      const park = new THREE.Vector2(-1.2, -5), yaw0 = 0.5, at = (s: number): [number, number, number] => {
        const f = -0.12, yaw = yaw0 + f * s // heading turns 0.12 rad per metre (a right-hand bend); integrate the arc back from the parking spot
        return [park.x + (Math.cos(yaw0) - Math.cos(yaw)) / f, park.y + (Math.sin(yaw) - Math.sin(yaw0)) / f, yaw]
      }
      for (let s = -14; s <= 0.001; s += 0.03) { const [x, z, yaw] = at(s); rig.drive(0.03, -0.13); rig.settle(ground, x, z, yaw); tracks.update() }
      rig.drive(0, 0)
    } else { rover.position.set(-1.2, surface.heightAt(-1.2, -5), -5); rover.rotation.y = 0.5 }
  }
  let days = 0.3, playing = false, yaw = 0, pitch = 8, exposure = 1, disposed = false
  // The fountain stands about 2 km off and is opened at night, when only its own light falls on the ground.
  const eruption = mars ? null : createMoonEruption({ resolutionHeight: innerHeight }), fireAt = new THREE.Vector3(800, 0, -1700)
  let fireSeconds = 0, fireOn = false
  if (eruption) {
    fireAt.y = surface.heightAt(fireAt.x, fireAt.z); eruption.object.position.copy(fireAt); eruption.object.rotation.y = Math.atan2(fireAt.x, fireAt.z) + Math.PI
    eruption.object.visible = false; scene.add(eruption.object)
  }
  const slider = $<HTMLInputElement>('moon-time'), play = $<HTMLButtonElement>('moon-play')
  const unit = mars ? SOL_DAYS : 1 // the slider and readout count sols on Mars
  const show = (): void => {
    surface.setTime(days); slider.value = String(days / unit)
    if (!playing) exposure = surface.exposure() // a jump in time should not fade in over seconds

    $('moon-days').textContent = `${(days / unit).toLocaleString(language, { maximumFractionDigits: mars ? 2 : 1, minimumFractionDigits: mars ? 2 : 1 })} ${text.unit}`
    $('moon-sun').textContent = `${surface.sunElevation().toLocaleString(language, { maximumFractionDigits: 0 })}°`
  }
  slider.oninput = () => { days = Number(slider.value) * unit; show() }
  dialog.querySelectorAll<HTMLButtonElement>('[data-day]').forEach(b => { b.onclick = () => { days = Number(b.dataset.day) * unit; show() } })
  play.onclick = () => { playing = !playing; play.setAttribute('aria-pressed', String(playing)) }
  const fire = dialog.querySelector<HTMLButtonElement>('#moon-fire')
  if (fire && eruption) fire.onclick = () => {
    fireOn = !fireOn; fire.setAttribute('aria-pressed', String(fireOn)); eruption.object.visible = fireOn
    if (fireOn) { fireSeconds = matchMedia('(prefers-reduced-motion: reduce)').matches ? 60 : 0; days = 16; playing = false; play.setAttribute('aria-pressed', 'false'); yaw = -Math.atan2(fireAt.x, -fireAt.z) * 180 / Math.PI; pitch = 16; eruption.setTime(fireSeconds); show() }
  }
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
    disposed = true; events.abort(); surface.dispose(); eruption?.dispose(); scene.clear()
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
      if (playing) { days = (days + dt * (mars ? 0.02 : 1.5)) % PERIOD; show() }
      if (fireOn && eruption && !matchMedia('(prefers-reduced-motion: reduce)').matches) { fireSeconds += dt; eruption.setTime(fireSeconds) }
      const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, eye = new THREE.Vector3(0, surface.heightAt(0, 1) + 1.6, 1)
      camera.position.copy(eye); camera.lookAt(eye.clone().add(new THREE.Vector3(-Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b))))
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); surface.update(camera)
      exposure += (surface.exposure() - exposure) * Math.min(1, dt * 2)
      renderer.toneMappingExposure = exposure; renderer.setRenderTarget(null); renderer.render(scene, camera); frames++
    },
    state: () => ({ id: mars ? 'mars' : 'moon', level: 'surface', frames, world: -1, seed: 0, hypothesis: false, weather: null }),
    dispose,
  }
}
