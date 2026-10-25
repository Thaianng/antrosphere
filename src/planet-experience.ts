import type * as THREE from 'three'
import type { EnvironmentTarget, Text } from './planet-environments'
import { resolveEnvironment } from './exoplanet-environments'
import { createPlanetScene, type PlanetScene } from './planet-scene'
import { WEATHER_EVENTS, type WeatherState } from './planet-weather-events'
import { initWeatherControls, type WeatherStore } from './planet-weather-controls'
import './planet-experience.css'

export type PlanetExperience = {
  render(dt: number): void
  state(): { id: string; level: string; frames: number; world: number; seed: number; hypothesis: boolean; weather: WeatherState | null }
  dispose(): void
}
type Context = { renderer: THREE.WebGLRenderer; target: EnvironmentTarget; language: 'en' | 'vi'; steps: number; pixelBudget: number; weather: WeatherStore; onClose(): void }

/** Opened exclusively by the Atlas button. No network data, timers or animation loops live outside this lifetime. */
export function openPlanetExperience({ renderer, target, language, steps, pixelBudget, weather, onClose }: Context): PlanetExperience {
  const { planet, scene: parameters, catalogue } = resolveEnvironment(target), vi = language === 'vi'
  const { id, radiusKm } = target
  const say = ([en, vn]: Text): string => vi ? vn : en
  const dialog = document.createElement('dialog')
  dialog.id = 'planet-experience'
  dialog.setAttribute('aria-labelledby', 'planet-title')
  dialog.setAttribute('aria-describedby', 'planet-reconstruction')
  dialog.innerHTML = `
    <div id="planet-look" class="planet-look" tabindex="0" role="group" aria-describedby="planet-controls-hint"></div>
    <header class="planet-header">
      <a class="planet-brand" href="#" id="planet-back">← ATLAS OF SPACE</a>
      <button id="planet-exit" class="planet-button" type="button" autofocus>${say(['Back to orbit', 'Về quỹ đạo'])} <span aria-hidden="true">×</span></button>
    </header>
    <div class="planet-heading"><h2 id="planet-title"></h2><p id="planet-evidence" hidden></p><p id="planet-subtitle"></p>
    </div>
    <section id="planet-report" class="planet-report" aria-labelledby="planet-report-title">
      <h3 id="planet-report-title">${say(['Field notes', 'Ghi chép môi trường'])}</h3>
      <div id="planet-levels" class="planet-levels" role="group"></div>
      <section id="planet-weather" aria-labelledby="planet-weather-title" hidden></section>
      <div class="planet-readings" aria-live="polite" aria-atomic="true">
        <div><span>${say(['PRESSURE', 'ÁP SUẤT'])}</span><strong id="planet-pressure"></strong></div>
        <div><span>${catalogue ? say(['CATALOGUE T', 'NHIỆT ĐỘ DANH MỤC']) : say(['TEMPERATURE', 'NHIỆT ĐỘ'])}</span><strong id="planet-temperature"></strong></div>
      </div>
      <p id="planet-reference" class="planet-reference"></p>
      <p id="planet-nature" class="planet-nature"></p>
      <dl class="planet-facts"><dt>${say(['Atmosphere', 'Khí quyển'])}</dt><dd id="planet-composition"></dd><dt>${say(['Winds', 'Gió'])}</dt><dd id="planet-wind"></dd></dl>
      <dl id="planet-catalogue" class="planet-facts" hidden></dl>
      <details class="planet-science"><summary>${say(['About this environment · NASA', 'Về môi trường này · NASA'])}</summary>
        <p id="planet-phenomenon"></p>
        <p id="planet-level-description"></p>
        <p id="planet-reconstruction">${say(['Representative reconstruction, not a photograph or live weather. Reference conditions come from NASA; terrain, cloud shapes, visibility and motion are illustrative, not a calibrated fluid simulation.', 'Cảnh tái dựng đại diện, không phải ảnh chụp hay thời tiết trực tiếp. Điều kiện tham chiếu lấy từ NASA; địa hình, hình mây, tầm nhìn và chuyển động là minh họa, không phải mô hình chất lưu đã hiệu chuẩn.'])}</p>
        <nav id="planet-sources" aria-label="NASA"></nav>
      </details>
    </section>
    <footer class="planet-controls">
      <p id="planet-controls-hint">${say(['Drag to look · arrow keys when the scene is focused', 'Kéo để nhìn · phím mũi tên khi chọn cảnh'])}</p>
      <div><button id="planet-reset" class="planet-button" type="button">${say(['Reset view', 'Góc nhìn đầu'])}</button>
      <button id="planet-info-toggle" class="planet-button" type="button" aria-controls="planet-report">${say(['Conditions', 'Điều kiện'])}</button>
      <button id="planet-pause" class="planet-button" type="button" aria-pressed="false"></button></div>
      <p class="planet-caption">${say(['NASA reference conditions · illustrative scene', 'Điều kiện tham chiếu NASA · cảnh minh họa'])}</p>
    </footer>`
  const element = <T extends HTMLElement>(key: string): T => {
    const found = dialog.querySelector<T>(`#${key}`)
    if (!found) throw new Error(`Planet environment is missing its required #${key} element.`)
    return found
  }
  for (const [key, value] of [
    ['planet-title', planet.name], ['planet-subtitle', planet.title], ['planet-nature', planet.nature],
    ['planet-composition', planet.composition], ['planet-wind', planet.wind], ['planet-phenomenon', planet.phenomenon],
  ] as const) element(key).textContent = say(value)
  element('planet-title').title = say(planet.name)
  const evidence = element('planet-evidence')
  evidence.hidden = catalogue === null
  evidence.textContent = say(['Hypothetical scene · weather and surface unverified', 'Cảnh theo giả thuyết · thời tiết và bề mặt chưa xác nhận'])
  if (catalogue) {
    const facts = element('planet-catalogue')
    facts.hidden = false
    for (const [label, value, unit] of [
      [say(['Catalogue radius', 'Bán kính danh mục']), catalogue.radiusEarth, 'R⊕'],
      [say(['Catalogue mass / minimum mass', 'Khối lượng / giới hạn dưới trong danh mục']), catalogue.massEarth, 'M⊕'],
      [say(['Host-star temperature', 'Nhiệt độ sao chủ']), catalogue.starKelvin, 'K'],
    ] as const) {
      const term = document.createElement('dt'), detail = document.createElement('dd')
      term.textContent = label
      detail.textContent = value === null ? say(['Not determined', 'Chưa xác định']) : `${value.toLocaleString(vi ? 'vi-VN' : 'en-US', { maximumFractionDigits: 2 })} ${unit}`
      facts.append(term, detail)
    }
    element('planet-reconstruction').textContent = say(['An illustrative hypothesis, not a photographed surface or verified weather. NASA catalogue parameters can include model-derived values. Unknown pressure, composition and winds are not assigned measurements; the scene does not establish oceans, ice, lava or life.', 'Cảnh theo giả thuyết minh họa, không phải ảnh bề mặt hay thời tiết được xác nhận. Tham số danh mục NASA có thể gồm giá trị suy từ mô hình. Áp suất, thành phần khí và gió chưa biết không được gán số đo; cảnh không xác nhận đại dương, băng, dung nham hay sự sống.'])
    dialog.querySelector<HTMLElement>('.planet-caption')!.textContent = say(['NASA catalogue · hypothetical illustration', 'Danh mục NASA · cảnh theo giả thuyết'])
  }
  const levelGroup = element('planet-levels'), sources = element('planet-sources')
  levelGroup.setAttribute('aria-label', say(['Atmospheric level', 'Tầng môi trường']))
  sources.replaceChildren(...planet.sources.map(source => {
    const anchor = document.createElement('a')
    anchor.textContent = source.title; anchor.href = source.url; anchor.target = '_blank'; anchor.rel = 'noopener'
    return anchor
  }))
  let scene: PlanetScene
  const events = new AbortController(), reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const choices = target.exoplanet === null ? WEATHER_EVENTS.get(id) : undefined
  const weatherControls = choices ? initWeatherControls({ root: element('planet-weather'), choices, store: weather, language, initialPaused: reduced.matches, signal: events.signal }) : null
  const clouds = [4, 5, 6, 7].includes(planet.world)
  const initialYaw = clouds ? 0.24 : 0
  const initialPitch = clouds ? 0.8 : planet.world === 11 ? 0 : planet.world === 2 ? 0.08 : 0.12
  let activeLevel = 0, yaw = initialYaw, pitch = initialPitch, paused = weatherControls ? weatherControls.state().paused : reduced.matches, disposed = false
  const locale = vi ? 'vi-VN' : 'en-US'
  const setLevel = (index: number): void => {
    const level = planet.levels[index]
    if (!level) throw new RangeError(`Planet ${id} has no environment level ${index}.`)
    activeLevel = index; scene.setLevel(index)
    const pressure = element('planet-pressure'), sign = level.pressureBound === 'upper' ? '< ' : '≈ '
    pressure.dataset.bound = level.pressureBar === null ? 'unknown' : level.pressureBound
    if (level.pressureBar === null) pressure.textContent = say(['Not determined', 'Chưa xác định'])
    else if (level.pressureBar < 1e-9) {
      const [coefficient, exponent] = level.pressureBar.toExponential().split('e'), power = document.createElement('sup')
      power.textContent = exponent
      pressure.replaceChildren(`${sign}${coefficient} × 10`, power, ' bar')
    } else {
      const millibar = level.pressureBar < 0.01, value = level.pressureBar * (millibar ? 1000 : 1)
      pressure.textContent = `${sign}${value.toLocaleString(locale, { maximumFractionDigits: 5 })} ${millibar ? 'mbar' : 'bar'}`
    }
    const temperature = element('planet-temperature')
    temperature.dataset.bound = level.kelvin === null ? 'unknown' : 'value'
    temperature.textContent = level.kelvin === null ? say(['Not determined', 'Chưa xác định'])
      : catalogue ? `≈ ${Math.round(level.kelvin).toLocaleString(locale)} K` : `≈ ${Math.round(level.kelvin - 273.15).toLocaleString(locale)}°C`
    element('planet-reference').textContent = say(level.reference)
    element('planet-level-description').textContent = say(level.description)
    for (const [i, button] of [...levelGroup.querySelectorAll('button')].entries()) button.setAttribute('aria-pressed', String(i === index))
  }
  for (const [index, level] of planet.levels.entries()) {
    const button = document.createElement('button')
    button.id = `planet-level-${level.id}`; button.type = 'button'; button.textContent = say(level.name)
    button.addEventListener('click', () => setLevel(index), { signal: events.signal })
    levelGroup.append(button)
  }
  const pauseButton = element<HTMLButtonElement>('planet-pause')
  const look = element('planet-look'), resetButton = element('planet-reset'), exitButton = element('planet-exit'), backButton = element('planet-back')
  const report = element('planet-report'), infoToggle = element('planet-info-toggle')
  report.hidden = matchMedia('(max-width: 820px)').matches
  infoToggle.setAttribute('aria-expanded', String(!report.hidden))
  infoToggle.addEventListener('click', () => { report.hidden = !report.hidden; infoToggle.setAttribute('aria-expanded', String(!report.hidden)) }, { signal: events.signal })
  const showPause = (): void => {
    scene.setPaused(paused)
    weatherControls?.setPaused(paused)
    pauseButton.setAttribute('aria-pressed', String(paused))
    pauseButton.textContent = paused ? say(['Resume motion', 'Chạy chuyển động']) : say(['Pause motion', 'Dừng chuyển động'])
  }
  pauseButton.addEventListener('click', () => { paused = !paused; showPause() }, { signal: events.signal })
  reduced.addEventListener('change', () => { paused = reduced.matches; showPause() }, { signal: events.signal })
  const applyLook = (): void => { pitch = Math.min(0.85, Math.max(-0.8, pitch)); scene.setLook(yaw, pitch) }
  look.setAttribute('aria-label', say(['Look around the environment with drag or arrow keys', 'Nhìn quanh môi trường bằng kéo hoặc phím mũi tên']))
  let pointer: { id: number; x: number; y: number } | null = null
  look.addEventListener('pointerdown', e => { pointer = { id: e.pointerId, x: e.clientX, y: e.clientY }; look.setPointerCapture(e.pointerId); look.focus({ preventScroll: true }) }, { signal: events.signal })
  look.addEventListener('pointermove', e => {
    if (!pointer || pointer.id !== e.pointerId) return
    yaw -= (e.clientX - pointer.x) * 0.004; pitch -= (e.clientY - pointer.y) * 0.004
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY }; applyLook()
  }, { signal: events.signal })
  look.addEventListener('lostpointercapture', () => { pointer = null }, { signal: events.signal })
  look.addEventListener('pointerup', e => { look.releasePointerCapture(e.pointerId); pointer = null }, { signal: events.signal })
  look.addEventListener('keydown', e => {
    const offset: Record<string, readonly [number, number]> = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -0.06], ArrowDown: [0, 0.06] }
    const delta = offset[e.key]
    if (delta) { e.preventDefault(); yaw += delta[0]; pitch += delta[1]; applyLook() }
  }, { signal: events.signal })
  dialog.addEventListener('keydown', e => e.stopPropagation(), { signal: events.signal })
  resetButton.addEventListener('click', () => { yaw = initialYaw; pitch = initialPitch; applyLook() }, { signal: events.signal })
  const dispose = (): void => {
    if (disposed) return
    disposed = true
    events.abort(); scene.dispose()
    if (dialog.open) dialog.close()
    dialog.remove(); document.body.classList.remove('planet-exploring'); onClose()
  }
  exitButton.addEventListener('click', dispose, { signal: events.signal })
  backButton.addEventListener('click', e => { e.preventDefault(); dispose() }, { signal: events.signal })
  dialog.addEventListener('cancel', e => { e.preventDefault(); dispose() }, { signal: events.signal })
  dialog.addEventListener('close', dispose, { signal: events.signal })
  try { scene = createPlanetScene(renderer, parameters, steps, radiusKm, pixelBudget) }
  catch (error) { events.abort(); dialog.remove(); throw error }
  try {
    setLevel(0); showPause(); applyLook()
    document.body.append(dialog); dialog.showModal(); document.body.classList.add('planet-exploring')
  }
  catch (error) { dispose(); throw error }
  return {
    render: (dt: number): void => { scene.setWeather(weatherControls?.render() ?? null); scene.render(dt) },
    state: () => ({ id, level: planet.levels[activeLevel].id, frames: scene.frames(), world: parameters.world, seed: parameters.seed, hypothesis: catalogue !== null, weather: weatherControls?.state() ?? null }), dispose,
  }
}
