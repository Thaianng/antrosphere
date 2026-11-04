import type * as THREE from 'three'
import type { Body } from './bodies'
import type { EnvironmentTarget } from './planet-environments'
import type { PlanetExperience } from './planet-experience'
import { advanceWeather, sampleWeather, type WeatherPlayback, type WeatherState } from './planet-weather-events'

type Context = { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; steps: number; pixelBudget: number; onOpen(): void; reload(): void }

/** Only this small launcher is in the initial bundle; no environment data, CSS, noise or shader is imported until click. */
export function initPlanetExplorer({ renderer, language, steps, pixelBudget, onOpen, reload }: Context): {
  select(body: Body): void
  render(dt: number): boolean
  state(): ReturnType<PlanetExperience['state']> | null
  weather(id: string): WeatherState | null
  close(): void
} {
  const button = document.getElementById('info-environment') as HTMLButtonElement
  const tides = document.getElementById('info-tides') as HTMLButtonElement
  const status = document.getElementById('environment-status')!
  const label = language === 'vi' ? 'Khám phá môi trường' : 'Explore this environment'
  let selected: EnvironmentTarget | null = null, view: PlanetExperience | null = null, generation = 0, moon = false
  const weather = new Map<string, WeatherPlayback>()
  const showWeather = (): void => {
    const playback = selected ? weather.get(selected.id) : undefined
    status.hidden = !playback || playback.event.id === 'calm'
    if (playback) {
      status.setAttribute('role', 'status')
      status.textContent = language === 'vi' ? `Thời tiết minh họa: ${playback.event.name[1]}. Mở môi trường để điều khiển.` : `Illustrative weather: ${playback.event.name[0]}. Open the environment to control it.`
    }
  }
  const reportError = (planet: string, error: Error): void => {
    status.hidden = false; status.setAttribute('role', 'alert')
    status.textContent = language === 'vi' ? `Không mở được cảnh ${planet}: ${error.message}. Kiểm tra kết nối rồi chọn Tải lại Atlas để thử lại.` : `Could not open ${planet}: ${error.message}. Check the connection, then select Reload Atlas to try again.`
    // A failed Vite CSS preload is cached for this document; a deliberate reload retries the whole chunk together.
    button.textContent = language === 'vi' ? 'Tải lại Atlas' : 'Reload Atlas'
    button.onclick = reload
    console.error('Planet environment failed', { planet, error })
  }
  button.textContent = label
  // Body-specific scenes outside the planet-environment family (standing on the Moon, Earth's tides).
  const openSpecial = async (trigger: HTMLButtonElement, loading: string, id: string, open: (onClose: () => void) => Promise<PlanetExperience>): Promise<void> => {
    if (trigger.disabled || view) return
    const request = ++generation
    trigger.disabled = true; trigger.setAttribute('aria-busy', 'true')
    status.hidden = false; status.textContent = loading
    try {
      const opened = await open(() => { view = null; trigger.focus({ preventScroll: true }) })
      if (request !== generation) { opened.dispose(); return }
      view = opened; onOpen(); status.hidden = true
    } catch (error) { if (request === generation) reportError(id, error instanceof Error ? error : new Error(String(error))) }
    finally { if (request === generation) { trigger.disabled = false; trigger.removeAttribute('aria-busy') } }
  }
  // The second button: Earth's tides, standing beside Perseverance on Mars, or the giant impact that made the Moon.
  let special: 'tides' | 'jezero' | 'origin' = 'tides'
  tides.onclick = () => special === 'origin'
    ? openSpecial(tides, language === 'vi' ? 'Đang tải mô phỏng va chạm…' : 'Loading the impact simulation…', 'moon-origin',
      async onClose => (await import('./moon-origin-experience')).openMoonOriginExperience({ renderer, language, onClose }))
    : special === 'tides'
    ? openSpecial(tides, language === 'vi' ? 'Đang tải mô hình thủy triều…' : 'Loading the tide model…', 'tides',
      async onClose => (await import('./tide-experience')).openTideExperience({ renderer, language, onClose }))
    : openSpecial(tides, language === 'vi' ? 'Đang tải hố Jezero…' : 'Loading Jezero crater…', 'mars',
      async onClose => (await import('./moon-surface-experience')).openMoonSurfaceExperience({ renderer, language, onClose, body: 'mars' }))
  button.onclick = async (): Promise<void> => {
    if (moon) {
      return openSpecial(button, language === 'vi' ? 'Đang tải mặt đất Mặt Trăng…' : 'Loading the lunar surface…', 'moon',
        async onClose => (await import('./moon-surface-experience')).openMoonSurfaceExperience({ renderer, language, onClose }))
    }
    if (!selected || button.disabled || view) return
    const target = selected, request = ++generation
    button.disabled = true; button.setAttribute('aria-busy', 'true')
    status.hidden = false; status.textContent = language === 'vi' ? 'Đang tải cảnh môi trường…' : 'Loading the environment…'
    try {
      const { openPlanetExperience } = await import('./planet-experience')
      if (request !== generation) return
      view = openPlanetExperience({ renderer, target, language, steps, pixelBudget,
        weather: { read: () => weather.get(target.id) ?? null, write: playback => { weather.set(target.id, playback) } },
        onClose: () => { view = null; showWeather(); button.focus({ preventScroll: true }) } })
      onOpen()
      status.hidden = true
    } catch (error) {
      if (request === generation) {
        reportError(target.id, error instanceof Error ? error : new Error(String(error)))
      }
    } finally {
      if (request === generation) { button.disabled = false; button.removeAttribute('aria-busy') }
    }
  }
  return {
    select(body: Body): void {
      generation++
      view?.dispose()
      if (body.kind === 'exoplanet' && !body.exoplanet) throw new TypeError(`Exoplanet ${body.id} is missing its NASA catalogue reference.`)
      selected = ['planet', 'dwarf', 'exoplanet'].includes(body.kind) ? { id: body.id, name: body.name, radiusKm: body.radius, exoplanet: body.exoplanet ?? null } : null
      button.textContent = body.id === 'uranus' || body.id === 'neptune' ? language === 'vi' ? 'Khám phá khí quyển ngoài' : 'Explore the outer atmosphere' : label
      moon = body.id === 'moon'
      if (moon) button.textContent = language === 'vi' ? 'Đứng trên Mặt Trăng' : 'Stand on the Moon'
      special = body.id === 'mars' ? 'jezero' : body.id === 'moon' ? 'origin' : 'tides'
      tides.textContent = special === 'origin' ? language === 'vi' ? 'Xem Mặt Trăng ra đời' : 'Watch the Moon form' : special === 'jezero' ? language === 'vi' ? 'Đứng cạnh Perseverance' : 'Stand beside Perseverance' : language === 'vi' ? 'Xem thủy triều' : 'See the tides'
      tides.hidden = body.id !== 'earth' && body.id !== 'mars' && body.id !== 'moon'
      button.hidden = !selected && !moon; button.dataset.planet = selected?.id ?? (moon ? 'moon' : '')
      button.disabled = false; button.removeAttribute('aria-busy'); showWeather()
    },
    render(dt: number): boolean {
      if (!document.hidden) for (const [id, playback] of weather) weather.set(id, advanceWeather(playback, dt))
      if (!view) return false
      const current = view
      try { current.render(dt); return true }
      catch (error) {
        const id = current.state().id
        current.dispose()
        reportError(id, error instanceof Error ? error : new Error(String(error)))
        return false
      }
    },
    state: () => view?.state() ?? null,
    close: () => { generation++; view?.dispose(); button.disabled = false; button.removeAttribute('aria-busy') },
    weather: id => { const playback = weather.get(id); return playback ? sampleWeather(playback) : null },
  }
}
