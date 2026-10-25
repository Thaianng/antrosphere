import type * as THREE from 'three'
import type { InteriorExperience } from './body-interior-experience'
import type { InteriorId } from './body-interiors'

export function initInteriorExplorer({ renderer, language, onOpen }: { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; onOpen(): void }) {
  const button = document.getElementById('info-interior') as HTMLButtonElement
  const status = document.getElementById('environment-status')!
  let selected: InteriorId | null = null, view: InteriorExperience | null = null, generation = 0
  button.textContent = language === 'vi' ? 'Xem cấu trúc bên trong' : 'Explore the interior'
  button.onclick = async (): Promise<void> => {
    if (!selected || view || button.disabled) return
    const id = selected, request = ++generation
    button.disabled = true; button.setAttribute('aria-busy', 'true')
    try {
      const { openInteriorExperience } = await import('./body-interior-experience')
      if (request !== generation) return
      view = openInteriorExperience({ renderer, id, language, onClose: () => { view = null; button.focus({ preventScroll: true }) } })
      onOpen(); status.hidden = true
    } catch (error) {
      if (request === generation) { status.hidden = false; status.setAttribute('role', 'alert'); status.textContent = language === 'vi' ? 'Không tải được mặt cắt. Kiểm tra kết nối và tải lại trang.' : 'Could not load the cutaway. Check your connection and reload.' }
      console.error('Interior failed', error)
    } finally { if (request === generation) { button.disabled = false; button.removeAttribute('aria-busy') } }
  }
  return {
    select(id: string): void {
      generation++; view?.dispose(); selected = id === 'sun' || id === 'uranus' || id === 'neptune' ? id : null
      button.hidden = selected === null; button.disabled = false; button.removeAttribute('aria-busy'); button.dataset.body = selected ?? ''
    },
    render(dt: number): boolean {
      if (!view) return false
      try { view.render(dt); return true }
      catch (error) { view.dispose(); status.hidden = false; status.setAttribute('role', 'alert'); status.textContent = language === 'vi' ? 'Không vẽ được mặt cắt. Tải lại trang để thử lại.' : 'Could not render the cutaway. Reload to retry.'; console.error('Interior rendering failed', error); return false }
    },
    close(): void { generation++; view?.dispose(); button.disabled = false; button.removeAttribute('aria-busy') }, state: () => view?.state() ?? null,
  }
}
