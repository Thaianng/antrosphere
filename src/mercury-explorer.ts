import type * as THREE from 'three'
import type { MercuryMissionId } from './mercury-missions'
import type { openMercuryMissionExperience } from './mercury-mission-experience'

export function initMercuryExplorer({ renderer, language, loadSpacecraft, onOpen }: { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; loadSpacecraft(url: string): Promise<THREE.Group>; onOpen(): void }) {
  const button = document.getElementById('info-missions') as HTMLButtonElement, status = document.getElementById('environment-status')!
  let view: ReturnType<typeof openMercuryMissionExperience> | null = null, generation = 0, selected: MercuryMissionId | null = null
  const close = () => { generation++; view?.dispose(); button.disabled = false; button.removeAttribute('aria-busy') }
  button.onclick = async () => {
    if (!selected || view || button.disabled) return
    const initial = selected, request = ++generation
    button.disabled = true; button.setAttribute('aria-busy', 'true')
    try {
      const { openMercuryMissionExperience } = await import('./mercury-mission-experience')
      if (request !== generation) return
      view = openMercuryMissionExperience({ renderer, language, initial, loadSpacecraft, onClose: () => { view = null; button.focus({ preventScroll: true }) } })
      onOpen(); status.hidden = true
    } catch (error) {
      if (request === generation) { status.hidden = false; status.setAttribute('role', 'alert'); status.textContent = language === 'vi' ? 'Chưa mở được các tàu thăm dò. Bạn tải lại trang để thử nhé.' : 'Could not open the spacecraft. Reload to retry.' }
      console.error('Mercury mission viewer failed', error)
    } finally { if (request === generation) { button.disabled = false; button.removeAttribute('aria-busy') } }
  }
  return {
    select(id: string): void {
      close(); selected = id === 'mercury' ? 'messenger' : id === 'bepicolombo' || id === 'messenger' ? id : null
      button.hidden = selected === null
      button.textContent = language === 'vi' ? id === 'mercury' ? 'Tàu thăm dò Sao Thủy' : 'Xem mô hình tàu 3D' : id === 'mercury' ? 'Explore Mercury missions' : 'Explore the spacecraft in 3D'
    }, close,
    render(dt: number): boolean { if (!view) return false; view.render(dt); return true },
    state: () => view?.state() ?? null,
  }
}
