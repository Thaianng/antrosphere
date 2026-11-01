import * as THREE from 'three'
import { createTideGlobe, type TideGlobe } from './tides'
import type { PlanetExperience } from './planet-experience'
import './planet-experience.css'

type Context = { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; onClose(): void }

/** Earth's tides as a switchable diagram: the Moon's part, the Sun's part, and the angle between them (spring and neap tides).
 * Shares the planet-experience shell; the globe is src/tides.ts, the same one the channel's films use. */
export async function openTideExperience({ renderer, language, onClose }: Context): Promise<PlanetExperience> {
  const vi = language === 'vi', say = (en: string, vn: string): string => vi ? vn : en
  const globe: TideGlobe = await createTideGlobe({ base: import.meta.env.BASE_URL, month: new Date().getMonth() + 1 })
  const dialog = document.createElement('dialog')
  dialog.id = 'planet-experience'; dialog.setAttribute('aria-labelledby', 'planet-title')
  dialog.innerHTML = `
    <div id="planet-look" class="planet-look" tabindex="0" role="group" aria-label="${say('Drag to turn the view', 'Kéo để xoay góc nhìn')}"></div>
    <header class="planet-header">
      <a class="planet-brand" href="#" id="planet-back">← ATLAS OF SPACE</a>
      <button id="planet-exit" class="planet-button" type="button" autofocus>${say('Back to orbit', 'Về quỹ đạo')} <span aria-hidden="true">×</span></button>
    </header>
    <div class="planet-heading"><h2 id="planet-title">${say('Tides', 'Thủy triều')}</h2>
      <p>${say('Who pulls the oceans: the Moon, the Sun, or both', 'Ai kéo nước biển: Mặt Trăng, Mặt Trời hay cả hai')}</p></div>
    <section class="planet-report" aria-labelledby="tide-report-title">
      <h3 id="tide-report-title">${say('Tide-raising pull', 'Lực tạo triều')}</h3>
      <div class="planet-levels" role="group" aria-label="${say('Switch each pull', 'Bật tắt từng lực')}">
        <button type="button" id="tide-moon" aria-pressed="true">${say('Moon', 'Mặt Trăng')}</button><button type="button" id="tide-sun" aria-pressed="true">${say('Sun', 'Mặt Trời')}</button>
      </div>
      <label for="tide-angle" class="planet-reference">${say('Angle between Moon and Sun', 'Góc giữa Mặt Trăng và Mặt Trời')}: <strong id="tide-angle-value"></strong></label>
      <input id="tide-angle" type="range" min="0" max="180" step="1" value="55" style="width:100%;min-height:44px;accent-color:var(--accent)">
      <p class="planet-nature" id="tide-note" aria-live="polite"></p>
      <p class="planet-reference">${say('The Moon raises the larger tide; the Sun’s is a bit under half as strong. Water bulges on the side facing each body and on the far side. Lined up (new or full Moon) the bulges add: spring tides; at right angles they partly cancel: neap tides.', 'Mặt Trăng tạo triều lớn hơn; của Mặt Trời yếu hơn, chưa tới một nửa. Nước phồng ở phía hướng về mỗi thiên thể và cả phía đối diện. Khi thẳng hàng (trăng non, trăng tròn) hai phần cộng lại thành triều cường; khi vuông góc chúng bù trừ một phần thành triều kém.')}</p>
      <p class="planet-reference">${say('Illustration: the water shell and arrows are hugely exaggerated, distances are compressed, and real coasts change the height through their shape and depth. Sources: NASA Science “Tides”, NOAA.', 'Minh họa: lớp nước và mũi tên được phóng đại rất nhiều, khoảng cách bị nén, và ở bờ biển thật độ cao còn tùy hình dạng bờ và độ sâu. Nguồn: NASA Science “Tides”, NOAA.')}</p>
    </section>`
  document.body.append(dialog); document.body.classList.add('planet-exploring'); dialog.showModal()
  const $ = <T extends HTMLElement>(id: string): T => dialog.querySelector<T>(`#${id}`)!
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 400)
  scene.background = new THREE.Color(0); scene.add(globe.root)
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(0.273, 48, 24), new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 1 }))
  const sunLight = new THREE.DirectionalLight(0xffffff, 3); scene.add(moonMesh, sunLight)
  let moonOn = true, sunOn = true, angle = 55, yaw = 0.5, pitch = 0.45, distance = 6.5, spin = 0, clock = 0, disposed = false, frames = 0
  const moonW = { value: 1 }, sunW = { value: 1 }
  const moonDir = new THREE.Vector3(1, 0, 0), sunDir = new THREE.Vector3()
  const show = (): void => {
    sunDir.set(Math.cos(angle * Math.PI / 180), 0, Math.sin(angle * Math.PI / 180))
    globe.setBodies(moonDir, sunDir); moonMesh.position.copy(moonDir).multiplyScalar(3.1); sunLight.position.copy(sunDir)
    $('tide-angle-value').textContent = `${angle}°`
    $('tide-moon').setAttribute('aria-pressed', String(moonOn)); $('tide-sun').setAttribute('aria-pressed', String(sunOn))
    const lined = Math.abs(Math.cos(angle * Math.PI / 180)) > 0.87
    $('tide-note').textContent = !moonOn && !sunOn ? say('No pull switched on: no tide bulges.', 'Không bật lực nào: không có bầu nước.')
      : !moonOn ? say('Sun only: smaller bulges, but the tide does not disappear.', 'Chỉ còn Mặt Trời: bầu nước nhỏ hơn nhưng thủy triều không biến mất.')
        : !sunOn ? say('Moon only: the main tide-raiser.', 'Chỉ Mặt Trăng: tác nhân tạo triều chính.')
          : lined ? say('Lined up: spring tide, the bulges add.', 'Thẳng hàng: triều cường, hai bầu nước cộng lại.')
            : Math.abs(Math.cos(angle * Math.PI / 180)) < 0.26 ? say('At right angles: neap tide, the bulges partly cancel.', 'Vuông góc: triều kém, hai phần bù trừ nhau.') : say('In between: the bulges point between the two.', 'Ở giữa: bầu nước lệch về giữa hai hướng.')
  }
  $('tide-angle').oninput = e => { angle = Number((e.target as HTMLInputElement).value); show() }
  $('tide-moon').onclick = () => { moonOn = !moonOn; show() }
  $('tide-sun').onclick = () => { sunOn = !sunOn; show() }
  const look = $('planet-look'), events = new AbortController(), { signal } = events
  let drag: { x: number; y: number } | null = null
  look.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; look.setPointerCapture(e.pointerId) }, { signal })
  look.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag.x) * 0.006; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag.y) * 0.006, -1.4, 1.4); drag = { x: e.clientX, y: e.clientY } }, { signal })
  look.addEventListener('pointerup', () => { drag = null }, { signal })
  look.addEventListener('wheel', e => { e.preventDefault(); distance = THREE.MathUtils.clamp(distance * Math.exp(e.deltaY * 0.001), 2.2, 14) }, { signal, passive: false })
  look.addEventListener('keydown', e => {
    const k = { ArrowLeft: [0.08, 0], ArrowRight: [-0.08, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]
    if (k) { e.preventDefault(); yaw += k[0]; pitch = THREE.MathUtils.clamp(pitch + k[1], -1.4, 1.4) }
  }, { signal })
  const dispose = (): void => {
    if (disposed) return
    disposed = true; events.abort(); globe.dispose(); moonMesh.geometry.dispose(); (moonMesh.material as THREE.Material).dispose(); scene.clear()
    dialog.close(); dialog.remove(); document.body.classList.remove('planet-exploring'); onClose()
  }
  $('planet-exit').onclick = dispose; $('planet-back').onclick = e => { e.preventDefault(); dispose() }
  dialog.addEventListener('cancel', e => { e.preventDefault(); dispose() }, { signal })
  show()
  return {
    render(dt: number): void {
      if (disposed) return
      // Ease each switch so the bulges visibly shrink and turn rather than jump.
      moonW.value += ((moonOn ? 1 : 0) - moonW.value) * Math.min(1, dt * 3); sunW.value += ((sunOn ? 1 : 0) - sunW.value) * Math.min(1, dt * 3)
      globe.setWeights(moonW.value, sunW.value); globe.setArrowOpacity(0.9); globe.setShellOpacity(1)
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) spin += dt * 0.05
      clock += dt; globe.setSpin(spin, clock)
      camera.position.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)).multiplyScalar(distance)
      camera.lookAt(0, 0, 0); camera.aspect = innerWidth / innerHeight
      // Keep the globe clear of the side panel on wide screens.
      if (innerWidth > 800) camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.17, 0, innerWidth, innerHeight); else camera.clearViewOffset()
      camera.updateProjectionMatrix()
      renderer.setRenderTarget(null); renderer.render(scene, camera); frames++
    },
    state: () => ({ id: 'earth', level: 'tides', frames, world: -1, seed: 0, hypothesis: false, weather: null }),
    dispose,
  }
}
