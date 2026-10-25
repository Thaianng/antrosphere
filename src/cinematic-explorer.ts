import type * as THREE from 'three'
import type { GraphicsProfile } from './graphics-quality'
import type { CinematicExperience } from './cinematic-experience'

/** Keep the shaders, geometry and dialog out of a normal Atlas visit. */
export function initCinematicExplorer({ renderer, graphics, language, onOpen }: {
  renderer: THREE.WebGLRenderer; graphics: GraphicsProfile; language: 'en' | 'vi'; onOpen(): void
}) {
  const button = document.getElementById('btn-impact') as HTMLButtonElement
  const status = document.createElement('div')
  status.id = 'cinematic-status'; status.hidden = true; status.setAttribute('role', 'status'); document.body.append(status)
  let view: CinematicExperience | null = null, loading = false, generation = 0
  const fail = (): void => {
    status.hidden = false; status.setAttribute('role', 'alert')
    status.textContent = language === 'vi' ? 'Không mở được trình va chạm. Kiểm tra kết nối và tải lại trang để thử lại.' : 'Could not open the impact explorer. Check your connection and reload the page to try again.'
  }
  const open = async (initialTarget?: string): Promise<void> => {
    if (view) { if (initialTarget) view.setLab(initialTarget); return }
    if (loading) return
    const request = ++generation
    loading = true; button.disabled = true; button.setAttribute('aria-busy', 'true')
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : button
    status.hidden = false; status.setAttribute('role', 'status')
    status.textContent = language === 'vi' ? 'Đang dựng cảnh va chạm…' : 'Preparing the impact scene…'
    try {
      const { openCinematicExperience } = await import('./cinematic-experience')
      if (request !== generation) return
      view = openCinematicExperience({ renderer, graphics, language, initialTarget,
        onClose: () => {
          view = null
          const visible = previousFocus.isConnected && previousFocus.getClientRects().length > 0 && getComputedStyle(previousFocus).visibility === 'visible'
          const target = visible ? previousFocus : document.getElementById('btn-cinematic')!
          target.focus({ preventScroll: true })
        } })
      onOpen(); status.hidden = true
    } catch (error) { if (request === generation) { view?.dispose(); fail(); console.error('Cinematic could not open', error) } }
    finally { if (request === generation) { loading = false; button.disabled = false; button.removeAttribute('aria-busy') } }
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
    close: () => { generation++; loading = false; view?.dispose(); button.disabled = false; button.removeAttribute('aria-busy'); status.hidden = true },
    openLab: async (target: string): Promise<void> => { await open(target) },
  }
}
