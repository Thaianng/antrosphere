import type * as THREE from 'three'
import { MERCURY_MISSIONS, type MercuryMissionId } from './mercury-missions'
import { createMercuryMissionScene } from './mercury-mission-scene'
import './mercury-missions.css'

export function openMercuryMissionExperience({ renderer, language, initial = 'messenger', loadSpacecraft, onClose }: { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; initial?: MercuryMissionId; loadSpacecraft(url: string): Promise<THREE.Group>; onClose(): void }) {
  const vi = language === 'vi', say = (en: string, vn: string) => vi ? vn : en
  const dialog = document.createElement('dialog'); dialog.id = 'mercury-missions'
  dialog.setAttribute('aria-labelledby', 'mission-title')
  dialog.innerHTML = `
    <div id="mission-look" tabindex="0" role="img"></div>
    <header class="mission-header"><span>${say('MERCURY / THE EXPLORERS', 'SAO THỦY / NHỮNG NHÀ THÁM HIỂM')}</span><button id="mission-exit">${say('Back to the atlas', 'Về bản đồ')} <span aria-hidden="true">↗</span></button></header>
    <nav id="mission-nav" aria-label="${say('Choose a spacecraft', 'Chọn tàu thăm dò')}"></nav>
    <section class="mission-report"><p class="mission-eyebrow" id="mission-era"></p><h2 id="mission-title"></h2><p id="mission-agency"></p><p id="mission-summary"></p><ul id="mission-details"></ul><p id="mission-credit"></p><a id="mission-source" target="_blank" rel="noopener">${say('Mission reference', 'Tìm hiểu sứ mệnh')} ↗</a></section>
    <div class="mission-loading"><p id="mission-status" role="status" aria-live="polite"></p><button id="mission-retry" hidden>${say('Try again', 'Thử lại')}</button></div>
    <footer class="mission-footer"><button id="mission-reset">${say('Reset view', 'Góc nhìn đầu')}</button><span>${say('Drag to orbit · scroll or pinch to zoom', 'Kéo để xoay · cuộn hoặc chụm để thu phóng')}</span><small>${say('Spacecraft model inspection · positions and sizes are not to scale', 'Quan sát mô hình tàu · vị trí và kích thước không theo tỷ lệ')}</small></footer>`
  const element = <T extends HTMLElement = HTMLElement>(id: string) => dialog.querySelector<T>(`#${id}`)!
  const events = new AbortController(), signal = events.signal
  let selected = initial, disposed = false
  const scene = createMercuryMissionScene(renderer, element('mission-look'), status => {
    element('mission-status').textContent = status === 'loading' ? say('Loading spacecraft…', 'Đang tải mô hình tàu…') : status === 'error' ? say('Could not load this model. Try again.', 'Chưa tải được mô hình này. Bạn thử lại nhé.') : ''
    element('mission-retry').hidden = status !== 'error'
    element('mission-look').setAttribute('aria-busy', String(status === 'loading'))
  }, loadSpacecraft)
  const choose = (id: MercuryMissionId) => {
    const mission = MERCURY_MISSIONS.find(m => m.id === id)!
    selected = id
    element('mission-title').textContent = mission.name; element('mission-era').textContent = mission.years
    element('mission-agency').textContent = mission.agency; element('mission-summary').textContent = mission.summary[vi ? 1 : 0]
    element('mission-credit').textContent = mission.credit[vi ? 1 : 0]
    element<HTMLAnchorElement>('mission-source').href = mission.source
    element('mission-details').replaceChildren(...mission.details.map(detail => { const li = document.createElement('li'); li.textContent = detail[vi ? 1 : 0]; return li }))
    element('mission-look').setAttribute('aria-label', `${mission.name} · ${say('interactive 3D model; use arrow keys to orbit', 'mô hình 3D; dùng phím mũi tên để xoay')}`)
    dialog.querySelectorAll<HTMLButtonElement>('[data-mercury-mission]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mercuryMission === id)))
    scene.select(mission)
  }
  for (const [i, mission] of MERCURY_MISSIONS.entries()) {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.mercuryMission = mission.id
    const number = document.createElement('small'); number.textContent = `0${i + 1}`
    const name = document.createElement('span'); name.textContent = mission.name
    button.append(number, name); button.addEventListener('click', () => choose(mission.id), { signal }); element('mission-nav').append(button)
  }
  const dispose = () => {
    if (disposed) return
    disposed = true; events.abort(); scene.dispose()
    if (dialog.open) dialog.close()
    dialog.remove(); document.body.classList.remove('mercury-missions-open'); onClose()
  }
  element('mission-exit').addEventListener('click', dispose, { signal })
  element('mission-reset').addEventListener('click', scene.reset, { signal })
  element('mission-retry').addEventListener('click', () => choose(selected), { signal })
  dialog.addEventListener('cancel', event => { event.preventDefault(); dispose() }, { signal })
  dialog.addEventListener('close', dispose, { signal })
  dialog.addEventListener('keydown', event => {
    event.stopPropagation()
    if (event.target !== element('mission-look')) return
    const directions: Record<string, [number, number]> = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }
    if (directions[event.key]) { event.preventDefault(); scene.orbit(...directions[event.key]) }
  }, { signal })
  try { document.body.append(dialog); dialog.showModal(); document.body.classList.add('mercury-missions-open'); choose(initial) }
  catch (error) { dispose(); throw error }
  return { render: scene.render, dispose, state: scene.state }
}
