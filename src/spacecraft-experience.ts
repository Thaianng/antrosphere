import type * as THREE from 'three'
import { SPACECRAFT_MISSIONS, MISSION_DESTINATIONS, MISSION_KINDS, missionKindAtDestination } from './spacecraft-missions'
import { createSpacecraftScene } from './spacecraft-scene'
import './spacecraft-missions.css'

export function openSpacecraftExperience({ renderer, language, initial = 'messenger', initialDestination, loadSpacecraft, onClose }: { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; initial?: string; initialDestination?: string; loadSpacecraft(url: string): Promise<THREE.Group>; onClose(): void }) {
  const vi = language === 'vi', say = (en: string, vn: string) => vi ? vn : en
  const dialog = document.createElement('dialog'); dialog.id = 'spacecraft-missions'
  dialog.setAttribute('aria-labelledby', 'mission-title')
  dialog.innerHTML = `
    <div id="mission-look" tabindex="0" role="img"></div>
    <header class="mission-header"><div><span>${say('ATLAS / THE EXPLORERS', 'ATLAS / NHỮNG NHÀ THÁM HIỂM')}</span><p>${say('Exploration collection', 'Bộ sưu tập khám phá')}</p></div><button id="mission-exit">${say('Back to the atlas', 'Về bản đồ')} <span aria-hidden="true">↗</span></button></header>
    <nav id="mission-nav" aria-label="${say('Choose a model', 'Chọn mô hình')}">
      <label>${say('Destination', 'Điểm đến')}<select id="mission-destination"></select></label>
      <label>${say('Object', 'Mô hình')}<select id="mission-picker"></select></label>
      <label>${say('Model type', 'Loại mô hình')}<select id="mission-type"></select></label>
      <div class="mission-steppers"><button id="mission-prev" aria-label="${say('Previous model', 'Mô hình trước')}">←</button><span id="mission-count"></span><button id="mission-next" aria-label="${say('Next model', 'Mô hình tiếp theo')}">→</button></div>
    </nav>
    <section class="mission-report"><p class="mission-eyebrow" id="mission-era"></p><h2 id="mission-title"></h2><p id="mission-agency"></p><p id="mission-destination-note"></p><p id="mission-summary"></p><ul id="mission-details"></ul><p id="mission-credit"></p><a id="mission-source" target="_blank" rel="noopener">${say('Reference', 'Nguồn tham khảo')} ↗</a></section>
    <div class="mission-loading"><p id="mission-status" role="status" aria-live="polite"></p><button id="mission-retry" hidden>${say('Try again', 'Thử lại')}</button></div>
    <footer class="mission-footer"><button id="mission-reset">${say('Reset view', 'Góc nhìn đầu')}</button><span>${say('Drag to orbit · scroll or pinch to zoom', 'Kéo để xoay · cuộn hoặc chụm để thu phóng')}</span><small>${say('Model inspection · studio lighting · positions and sizes not to scale', 'Quan sát mô hình · ánh sáng trưng bày · vị trí và kích thước không theo tỷ lệ')}</small></footer>`
  const element = <T extends HTMLElement = HTMLElement>(id: string) => dialog.querySelector<T>(`#${id}`)!
  const events = new AbortController(), signal = events.signal
  let selected = initial, disposed = false, destination = initialDestination ?? SPACECRAFT_MISSIONS.find(m => m.id === initial)!.destinations[0], kind = 'all'
  const scene = createSpacecraftScene(renderer, element('mission-look'), status => {
    element('mission-status').textContent = status === 'loading' ? say('Loading model…', 'Đang tải mô hình…') : status === 'error' ? say('Could not load this model. Try again.', 'Chưa tải được mô hình này. Bạn thử lại nhé.') : ''
    element('mission-retry').hidden = status !== 'error'
    element('mission-look').setAttribute('aria-busy', String(status === 'loading'))
  }, loadSpacecraft)
  const group = () => SPACECRAFT_MISSIONS.filter(m => m.destinations.includes(destination) && (kind === 'all' || missionKindAtDestination(m, destination) === kind))
  const choose = (id: string) => {
    const mission = SPACECRAFT_MISSIONS.find(m => m.id === id)!
    const note = MISSION_DESTINATIONS.find(d => d.id === destination)?.note
    element('mission-destination-note').hidden = !note; element('mission-destination-note').textContent = note?.[vi ? 1 : 0] ?? ''
    selected = id; element<HTMLSelectElement>('mission-picker').value = id
    element('mission-count').textContent = `${group().findIndex(m => m.id === id) + 1} / ${group().length}`
    element('mission-title').textContent = mission.name; element('mission-era').textContent = (mission.setting === 'ground' ? say('Ground · ', 'Mặt đất · ') : '') + mission.years
    element('mission-agency').textContent = mission.site?.[vi ? 1 : 0] ?? mission.agency; element('mission-summary').textContent = mission.summary[vi ? 1 : 0]
    element('mission-credit').textContent = mission.credit[vi ? 1 : 0]
    element<HTMLAnchorElement>('mission-source').href = mission.source
    element('mission-details').replaceChildren(...mission.details.map(detail => { const li = document.createElement('li'); li.textContent = detail[vi ? 1 : 0]; return li }))
    element('mission-details').hidden = mission.details.length === 0
    element('mission-look').setAttribute('aria-label', `${mission.name} · ${say('interactive 3D model; use arrow keys to orbit', 'mô hình 3D; dùng phím mũi tên để xoay')}`)
    scene.select(mission, destination)
  }
  const types = () => {
    const available = new Set(SPACECRAFT_MISSIONS.filter(m => m.destinations.includes(destination)).map(m => missionKindAtDestination(m, destination)))
    element<HTMLSelectElement>('mission-type').replaceChildren(new Option(say('All types', 'Tất cả'), 'all'), ...MISSION_KINDS.filter(k => available.has(k.id)).map(k => new Option(k.name[vi ? 1 : 0], k.id)))
    kind = 'all'
  }
  const options = () => {
    element<HTMLSelectElement>('mission-picker').replaceChildren(...group().map(m => new Option(m.name, m.id)))
    element<HTMLSelectElement>('mission-destination').value = destination
  }
  element<HTMLSelectElement>('mission-destination').replaceChildren(...MISSION_DESTINATIONS.map(d => new Option(d.name[vi ? 1 : 0], d.id)))
  element('mission-destination').addEventListener('change', () => { destination = element<HTMLSelectElement>('mission-destination').value; types(); options(); choose(group()[0].id) }, { signal })
  element('mission-type').addEventListener('change', () => { kind = element<HTMLSelectElement>('mission-type').value; options(); choose(group()[0].id) }, { signal })
  element('mission-picker').addEventListener('change', () => choose(element<HTMLSelectElement>('mission-picker').value), { signal })
  for (const [id, direction] of [['mission-prev', -1], ['mission-next', 1]] as const) element(id).addEventListener('click', () => {
    const missions = group(), index = missions.findIndex(m => m.id === selected)
    choose(missions[(index + direction + missions.length) % missions.length].id)
  }, { signal })
  const dispose = () => {
    if (disposed) return
    disposed = true; events.abort(); scene.dispose()
    if (dialog.open) dialog.close()
    dialog.remove(); document.body.classList.remove('spacecraft-missions-open'); onClose()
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
  try { document.body.append(dialog); dialog.showModal(); document.body.classList.add('spacecraft-missions-open'); types(); options(); choose(initial) }
  catch (error) { dispose(); throw error }
  return { render: scene.render, dispose, state: () => ({ ...scene.state(), destination, kind }) }
}
