import type * as THREE from 'three'
import { missionForBody, missionDestinationForBody } from './spacecraft-missions'
import type { openSpacecraftExperience } from './spacecraft-experience'

export function initSpacecraftExplorer({ renderer, language, loadSpacecraft, onOpen }: { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; loadSpacecraft(url: string): Promise<THREE.Group>; onOpen(): void }) {
  const button = document.getElementById('info-missions') as HTMLButtonElement, status = document.getElementById('environment-status')!
  let view: ReturnType<typeof openSpacecraftExperience> | null = null, generation = 0, selected: string | null = null, destination: string | undefined
  const close = () => { generation++; view?.dispose(); button.disabled = false; button.removeAttribute('aria-busy') }
  button.onclick = async () => {
    if (!selected || view || button.disabled) return
    const initial = selected, request = ++generation
    button.disabled = true; button.setAttribute('aria-busy', 'true')
    try {
      const { openSpacecraftExperience } = await import('./spacecraft-experience')
      if (request !== generation) return
      view = openSpacecraftExperience({ renderer, language, initial, initialDestination: destination, loadSpacecraft, onClose: () => { view = null; button.focus({ preventScroll: true }) } })
      onOpen(); status.hidden = true
    } catch (error) {
      if (request === generation) { status.hidden = false; status.setAttribute('role', 'alert'); status.textContent = language === 'vi' ? 'Chưa mở được các tàu thăm dò. Bạn tải lại trang để thử nhé.' : 'Could not open the spacecraft. Reload to retry.' }
      console.error('Spacecraft viewer failed', error)
    } finally { if (request === generation) { button.disabled = false; button.removeAttribute('aria-busy') } }
  }
  return {
    select(id: string): void {
      close(); selected = missionForBody(id)?.id ?? null; destination = missionDestinationForBody(id)
      button.hidden = selected === null
      button.textContent = language === 'vi' ? 'Khám phá tàu vũ trụ 3D' : 'Explore spacecraft in 3D'
    }, close,
    render(dt: number): boolean { if (!view) return false; view.render(dt); return true },
    state: () => view?.state() ?? null,
  }
}
