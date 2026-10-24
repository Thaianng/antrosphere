import type * as THREE from 'three'
import type { PlanetId } from './planet-environments'
import type { PlanetExperience } from './planet-experience'

const isPlanet = (id: string): id is PlanetId => ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(id)
type Context = { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; steps: number; onOpen(): void; reload(): void }

/** Only this small launcher is in the initial bundle; no environment data, CSS, noise or shader is imported until click. */
export function initPlanetExplorer({ renderer, language, steps, onOpen, reload }: Context): {
  select(id: string, radiusKm: number): void
  render(dt: number): boolean
  state(): ReturnType<PlanetExperience['state']> | null
} {
  const button = document.getElementById('info-environment') as HTMLButtonElement
  const status = document.getElementById('environment-status')!
  const label = language === 'vi' ? 'Khám phá môi trường' : 'Explore this environment'
  let selected: PlanetId | null = null, radius = 0, view: PlanetExperience | null = null, generation = 0
  const reportError = (planet: PlanetId, error: Error): void => {
    status.hidden = false; status.setAttribute('role', 'alert')
    status.textContent = language === 'vi' ? `Không mở được cảnh ${planet}: ${error.message}. Kiểm tra kết nối rồi chọn Tải lại Atlas để thử lại.` : `Could not open ${planet}: ${error.message}. Check the connection, then select Reload Atlas to try again.`
    // A failed Vite CSS preload is cached for this document; a deliberate reload retries the whole chunk together.
    button.textContent = language === 'vi' ? 'Tải lại Atlas' : 'Reload Atlas'
    button.onclick = reload
    console.error('Planet environment failed', { planet, error })
  }
  button.textContent = label
  button.onclick = async (): Promise<void> => {
    if (!selected || button.disabled || view) return
    const id = selected, request = ++generation
    button.disabled = true; button.setAttribute('aria-busy', 'true')
    status.hidden = false; status.textContent = language === 'vi' ? 'Đang tải cảnh môi trường…' : 'Loading the environment…'
    try {
      const { openPlanetExperience } = await import('./planet-experience')
      if (request !== generation) return
      view = openPlanetExperience({ renderer, id, language, steps, radiusKm: radius, onClose: () => { view = null; button.focus({ preventScroll: true }) } })
      onOpen()
      status.hidden = true
    } catch (error) {
      if (request === generation) {
        reportError(id, error instanceof Error ? error : new Error(String(error)))
      }
    } finally {
      if (request === generation) { button.disabled = false; button.removeAttribute('aria-busy') }
    }
  }
  return {
    select(id: string, radiusKm: number): void {
      generation++
      view?.dispose()
      selected = isPlanet(id) ? id : null
      radius = radiusKm
      button.hidden = !selected; button.dataset.planet = selected ?? ''
      button.disabled = false; button.removeAttribute('aria-busy'); status.hidden = true
    },
    render(dt: number): boolean {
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
  }
}
