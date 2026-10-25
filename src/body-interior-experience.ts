import type * as THREE from 'three'
import { BODY_INTERIORS, type InteriorId } from './body-interiors'
import { createInteriorScene } from './body-interior-scene'
import './body-interior.css'

export type InteriorExperience = ReturnType<typeof openInteriorExperience>
export function openInteriorExperience({ renderer, id, language, onClose }: { renderer: THREE.WebGLRenderer; id: InteriorId; language: 'en' | 'vi'; onClose(): void }) {
  const vi = language === 'vi', body = BODY_INTERIORS[id]
  const say = (en: string, vn: string): string => vi ? vn : en
  const text = (value: readonly [string, string]): string => value[vi ? 1 : 0]
  const dialog = document.createElement('dialog')
  dialog.id = 'body-interior'; dialog.setAttribute('aria-labelledby', 'interior-title'); dialog.setAttribute('aria-describedby', 'interior-caveat')
  dialog.innerHTML = `
    <div id="interior-look" tabindex="0" role="group" aria-label="${say('Drag or use arrow keys to orbit the cutaway', 'Kéo hoặc dùng phím mũi tên để xoay mặt cắt')}"></div>
    <header class="interior-header"><span>ANTROSPHERE / ${say('INSIDE A WORLD', 'BÊN TRONG MỘT THẾ GIỚI')}</span><button id="interior-exit" class="interior-button" autofocus>${say('Back to Atlas', 'Về Atlas')} ×</button></header>
    <div class="interior-heading"><p>${say('A THREE-DIMENSIONAL CUTAWAY', 'MẶT CẮT BA CHIỀU')}</p><h2 id="interior-title"></h2><p id="interior-summary"></p></div>
    <section class="interior-report" aria-label="${say('Interior layers', 'Các lớp bên trong')}">
      <div id="interior-layers" role="group" aria-label="${say('Select a layer', 'Chọn một lớp')}"></div>
      <h3 id="interior-layer-name"></h3><p id="interior-description"></p>
      <p id="interior-caveat"></p><a id="interior-source" target="_blank" rel="noopener">${say('Reference: NASA Science ↗', 'Tham khảo: NASA Science ↗')}</a>
    </section>
    <footer class="interior-footer"><button id="interior-reset" class="interior-button">${say('Reset camera', 'Góc nhìn đầu')}</button><button id="interior-pause" class="interior-button" aria-pressed="false">${say('Animate energy tracers', 'Chạy chuyển động minh họa')}</button><small>${say('Drag to orbit · pinch to zoom · layer sizes are schematic', 'Kéo để xoay · chụm để thu phóng · tỷ lệ lớp mang tính sơ đồ')}</small></footer>`
  const element = <T extends HTMLElement = HTMLElement>(key: string): T => {
    const found = dialog.querySelector<T>(`#${key}`)
    if (!found) throw new Error(`Interior view is missing ${key}.`)
    return found
  }
  const events = new AbortController(), signal = events.signal
  element('interior-title').textContent = text(body.name)
  element('interior-summary').textContent = text(body.summary)
  element('interior-caveat').textContent = text(body.caveat)
  element<HTMLAnchorElement>('interior-source').href = body.source
  let disposed = false, paused = true
  const scene = createInteriorScene(renderer, element('interior-look'), id)
  const showLayer = (index: number): void => {
    scene.select(index)
    element('interior-layer-name').textContent = index < 0 ? say('A layered interior', 'Cấu trúc nhiều lớp') : text(body.layers[index].name)
    element('interior-description').textContent = index < 0 ? text(body.summary) : text(body.layers[index].description)
    for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-interior-layer]')) button.setAttribute('aria-pressed', String(Number(button.dataset.interiorLayer) === index))
  }
  const layers = element('interior-layers')
  for (const [index, label] of [[-1, say('All layers', 'Toàn bộ')], ...body.layers.map((layer, index) => [index, text(layer.name)] as const)] as const) {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.interiorLayer = String(index); button.textContent = label
    button.addEventListener('click', () => showLayer(index), { signal }); layers.append(button)
  }
  const dispose = (): void => {
    if (disposed) return
    disposed = true; events.abort(); scene.dispose()
    if (dialog.open) dialog.close()
    dialog.remove(); document.body.classList.remove('interior-open'); onClose()
  }
  element('interior-exit').addEventListener('click', dispose, { signal })
  element('interior-reset').addEventListener('click', scene.reset, { signal })
  element('interior-pause').addEventListener('click', () => {
    paused = !paused; scene.setPaused(paused); element('interior-pause').setAttribute('aria-pressed', String(!paused))
    element('interior-pause').textContent = paused ? say('Animate energy tracers', 'Chạy chuyển động minh họa') : say('Pause motion', 'Dừng chuyển động')
  }, { signal })
  dialog.addEventListener('cancel', event => { event.preventDefault(); dispose() }, { signal })
  dialog.addEventListener('close', dispose, { signal })
  dialog.addEventListener('keydown', event => {
    event.stopPropagation()
    if (event.target !== element('interior-look')) return
    const direction: Record<string, [number, number]> = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.08], ArrowDown: [0, .08] }
    if (direction[event.key]) { event.preventDefault(); scene.orbit(...direction[event.key]) }
  }, { signal })
  try { document.body.append(dialog); dialog.showModal(); document.body.classList.add('interior-open'); showLayer(-1) }
  catch (error) { dispose(); throw error }
  return { render: scene.render, dispose, state: scene.state }
}
