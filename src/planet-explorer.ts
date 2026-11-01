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
  button.onclick = async (): Promise<void> => {
    if (moon && !button.disabled && !view) {
      const request = ++generation
      button.disabled = true; button.setAttribute('aria-busy', 'true')
      status.hidden = false; status.textContent = language === 'vi' ? 'Đang tải mặt đất Mặt Trăng…' : 'Loading the lunar surface…'
      try {
        const { openMoonSurfaceExperience } = await import('./moon-surface-experience')
        if (request !== generation) return
        view = await openMoonSurfaceExperience({ renderer, language, onClose: () => { view = null; button.focus({ preventScroll: true }) } })
        onOpen(); status.hidden = true
      } catch (error) { if (request === generation) reportError('moon', error instanceof Error ? error : new Error(String(error))) }
      finally { if (request === generation) { button.disabled = false; button.removeAttribute('aria-busy') } }
      return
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
