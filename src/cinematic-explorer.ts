import type * as THREE from 'three'
import type { GraphicsProfile } from './graphics-quality'
import type { CinematicExperience } from './cinematic-experience'

/** Keep the shaders, geometry and dialog out of a normal Atlas visit. */
export function initCinematicExplorer({ renderer, graphics, language, onOpen }: {
  renderer: THREE.WebGLRenderer; graphics: GraphicsProfile; language: 'en' | 'vi'; onOpen(): void
}) {
  const button = document.getElementById('btn-cinematic') as HTMLButtonElement
  const status = document.createElement('div')
  status.id = 'cinematic-status'; status.hidden = true; status.setAttribute('role', 'status'); document.body.append(status)
  let view: CinematicExperience | null = null, loading = false
  const fail = (): void => {
    status.hidden = false; status.setAttribute('role', 'alert')
    status.textContent = language === 'vi' ? 'Không mở được cảnh Cinematic. Kiểm tra kết nối và tải lại trang để thử lại.' : 'Could not open Cinematic. Check your connection and reload the page to try again.'
  }
  const open = async (): Promise<void> => {
    if (view || loading) return
    loading = true; button.disabled = true; button.setAttribute('aria-busy', 'true')
    status.hidden = false; status.setAttribute('role', 'status')
    status.textContent = language === 'vi' ? 'Đang dựng thế giới Cinematic…' : 'Preparing cinematic worlds…'
    try {
      const { openCinematicExperience } = await import('./cinematic-experience')
      view = openCinematicExperience({ renderer, graphics, language,
        onClose: () => { view = null; button.focus({ preventScroll: true }) } })
      onOpen(); status.hidden = true
    } catch (error) { fail(); console.error('Cinematic could not open', error) }
    finally { loading = false; button.disabled = false; button.removeAttribute('aria-busy') }
  }
  button.onclick = () => { void open() }
  return {
    open,
    render: (dt: number): boolean => {
      if (!view) return false
      try { view.render(dt); return true }
      catch (error) { view.dispose(); fail(); console.error('Cinematic rendering failed', error); return false }
    },
    state: () => view?.state() ?? null,
  }
}
