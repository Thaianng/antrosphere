import type * as THREE from 'three'
import { missionForBody, missionDestinationForBody } from './spacecraft-missions'
import type { openSpacecraftExperience } from './spacecraft-experience'

export function initSpacecraftExplorer({ renderer, language, loadSpacecraft, onOpen }: { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; loadSpacecraft(url: string): Promise<THREE.Group>; onOpen(): void }) {
  const button = document.getElementById('info-missions') as HTMLButtonElement, status = document.getElementById('environment-status')!
  let view: ReturnType<typeof openSpacecraftExperience> | null = null, generation = 0, selected: string | null = null, destination: string | undefined
  const close = () => { generation++; view?.dispose(); button.disabled = false; button.removeAttribute('aria-busy') }
  const open = async (initial: string | null = selected, initialDestination = destination, opener: HTMLElement = button): Promise<void> => {
    const mission = initial ? missionForBody(initial) : undefined
    if (!mission || view || button.disabled) return
    initial = mission.id
    if (!initialDestination || !mission.destinations.includes(initialDestination)) initialDestination = mission.destinations[0]
    const request = ++generation
    button.disabled = true; button.setAttribute('aria-busy', 'true')
    try {
      const { openSpacecraftExperience } = await import('./spacecraft-experience')
      if (request !== generation) return
      view = openSpacecraftExperience({ renderer, language, initial, initialDestination, loadSpacecraft, onClose: () => { view = null; opener.focus({ preventScroll: true }) } })
      onOpen(); status.hidden = true
    } catch (error) {
      if (request === generation) { status.hidden = false; status.setAttribute('role', 'alert'); status.textContent = language === 'vi' ? 'Chưa mở được bộ sưu tập 3D. Bạn tải lại trang để thử nhé.' : 'Could not open the 3D collection. Reload to retry.' }
      console.error('Spacecraft viewer failed', error)
    } finally { if (request === generation) { button.disabled = false; button.removeAttribute('aria-busy') } }
  }
  button.onclick = () => { void open() }
  return {
    open,
    select(id: string): void {
      close(); selected = missionForBody(id)?.id ?? null; destination = missionDestinationForBody(id)
      button.hidden = selected === null
      button.textContent = language === 'vi' ? 'Tàu & đài quan sát 3D' : 'Spacecraft & observatories in 3D'
    }, close,
    render(dt: number): boolean { if (!view) return false; view.render(dt); return true },
    state: () => view?.state() ?? null,
  }
}
