import { MAJOR, palaceRelations, type TuVi } from '../src/tuvi.ts'
import { CHI } from '../src/lunar.ts'
import { PALACE_CENTRES, tuviArt, TUVI_CAMERA as P } from './anatomy/tuvi-art.ts'
import { nearestAngle, polar, screenPosition } from './anatomy/instrument.ts'
import { line } from './anatomy/parts.ts'
import { initMachineMotion } from './anatomy/motion.ts'
import './instruments.css'

type Context = { L: (en: string, vi: string) => string }

/** The ring and traditional chart share the same selected branch and the same placed stars. */
export function initTuViMachine({ L }: Context, pick: (branch: number) => void): { update(chart: TuVi, branch: number): void; clear(): void } {
  const root = document.getElementById('tv-machine')!, [x, y] = screenPosition([0, 0, 16], P, 560)
  const buttons = PALACE_CENTRES.map(([x, y], b) => {
    const [left, top] = screenPosition([x, y, 8], P, 560)
    return `<button id="vm-pick-${b}" class="vm-slot" type="button" style="left:${left}%;top:${top}%"></button>`
  }).join('')
  root.innerHTML = `<div class="hero-instrument"><figure class="iso machine-figure instrument-figure vm-figure"><div class="iso-plate"><header class="machine-header"><h3>${L('Twelve palaces · one chart', 'Mệnh bàn · mười hai cung')}</h3><span id="vm-chart-date" class="machine-number"></span></header><div class="instrument-stage">${tuviArt(P)}${buttons}<button id="vm-next" class="instrument-crown" type="button" style="left:${x}%;top:${y}%" aria-label="${L('Inspect the next palace', 'Khám phá cung tiếp theo')}"></button></div><div class="machine-bottom"><span>${L('Select a cartridge or turn the crown', 'Chọn một cung hoặc nhấn núm giữa')}</span><output id="vm-readout" data-readout></output></div></div><figcaption>${L('Pins inside each window are the placed stars: warm for major stars, blue for annual stars. Links show the selected palace’s trine and opposition.', 'Chấm trong mỗi ô là các sao được an: vàng là chính tinh, xanh là sao lưu. Đường nối thể hiện tam hợp và xung chiếu của cung đang chọn.')}</figcaption></figure><div class="hero-instrument-reading"><label class="field"><span>${L('Explore a palace', 'Khám phá một cung')}</span><select id="vm-palace-select"></select></label><div id="vm-detail"></div><p id="vm-status" class="instrument-sr" role="status"></p></div></div>`
  const motion = initMachineMotion(root), select = root.querySelector<HTMLSelectElement>('#vm-palace-select')!, selector = root.querySelector<SVGGElement>('#vm-selector')!
  let currentChart: TuVi | null = null, currentBranch = -1, angle = 0
  const nameOf = (c: TuVi, b: number): string => c.palaces[b].name === 'Phu Thê' ? c.gender === 'female' ? 'Phu Quân' : 'Thê Thiếp' : c.palaces[b].name
  select.onchange = () => pick(Number(select.value))
  PALACE_CENTRES.forEach((_, b) => { root.querySelector<HTMLButtonElement>(`#vm-pick-${b}`)!.onclick = () => pick(b) })
  root.querySelector<HTMLButtonElement>('#vm-next')!.onclick = () => pick((currentBranch + 1) % 12)
  const paragraph = (label: string, value: string): HTMLParagraphElement => {
    const p = document.createElement('p'), b = document.createElement('b'); b.textContent = label; p.append(b, document.createTextNode(` · ${value}`)); return p
  }
  return {
    clear(): void { motion.stop(); currentChart = null; currentBranch = -1; root.hidden = true },
    update(c, b): void {
      if (c === currentChart && b === currentBranch) return
      root.hidden = false; motion.stop()
      const relations = palaceRelations(b)
      if (c !== currentChart) {
        select.replaceChildren(...c.palaces.map((_, i) => new Option(`${nameOf(c, i)} · ${CHI[i]}${i === c.menh ? L(' · Mệnh', ' · Mệnh') : ''}${i === c.than ? ' · Thân' : ''}`, String(i))))
        for (const [i, palace] of c.palaces.entries()) {
          const slot = root.querySelector<HTMLButtonElement>(`#vm-pick-${i}`)!, pins = root.querySelector<SVGGElement>(`#vm-stars-${i}`)!
          slot.setAttribute('aria-label', `${nameOf(c, i)} (${CHI[i]}), ${palace.stars.length} ${L('natal stars', 'sao gốc')}, ${palace.annual.length} ${L('annual stars', 'sao lưu')}`)
          slot.dataset.branch = String(i)
          root.querySelector(`#vm-branch-${i}`)!.textContent = CHI[i]
          const placed = [...palace.stars.map(star => ({ name: star.name, major: MAJOR.includes(star.name), annual: false })), ...palace.annual.map(name => ({ name: `L.${name}`, major: false, annual: true }))]
          const rowGap = 9 / Math.max(1, Math.ceil(placed.length / 8) - 1)
          pins.replaceChildren(...placed.map((star, at) => {
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
            circle.setAttribute('cx', String(-12.25 + at % 8 * 3.5)); circle.setAttribute('cy', String(1 + Math.floor(at / 8) * rowGap)); circle.setAttribute('r', star.major ? '.95' : '.7')
            circle.dataset.star = star.name; circle.classList.toggle('major', star.major); circle.classList.toggle('annual', star.annual); return circle
          }))
          pins.dataset.count = String(placed.length)
        }
        root.querySelector('#vm-cuc')!.textContent = c.cucName
        root.querySelector('#vm-chart-date')!.textContent = String(c.view)
      }
      for (let i = 0; i < 12; i++) {
        const palace = root.querySelector(`#vm-palace-${i}`)!, button = root.querySelector(`#vm-pick-${i}`)!
        palace.classList.toggle('vm-selected', i === b); palace.classList.toggle('vm-trine', relations.trine.includes(i)); palace.classList.toggle('vm-opposite', i === relations.opposite)
        button.setAttribute('aria-pressed', String(i === b))
      }
      const point = (i: number): [number, number, number] => { const [x, y] = polar(80, Math.PI / 2 + i * Math.PI / 6); return [x, y, 3] }
      root.querySelector('#vm-links')!.innerHTML = `<g class="vm-trine-link">${line([point(b), point(relations.trine[0]), point(relations.trine[1]), point(b)], P, 'lit')}</g><g class="vm-opposite-link">${line([point(b), point(relations.opposite)], P, 'hi')}</g>`
      const target = nearestAngle(angle, b * 30), from = angle
      angle = target; selector.style.transform = `rotate(${target}deg)`
      void motion.animate(selector, [{ transform: `rotate(${from}deg)` }, { transform: `rotate(${target}deg)` }], 540)
      select.value = String(b); currentChart = c; currentBranch = b
      root.dataset.branch = String(b); root.dataset.menh = String(c.menh); root.dataset.than = String(c.than)
      root.querySelector('#vm-centre-name')!.textContent = nameOf(c, b)
      root.querySelector('#vm-readout')!.textContent = `${nameOf(c, b)} · ${CHI[b]}`
      const palace = c.palaces[b], majors = palace.stars.filter(star => MAJOR.includes(star.name)), detail = root.querySelector('#vm-detail')!
      const title = document.createElement('h3'); title.textContent = `${nameOf(c, b)} · ${CHI[b]}${b === c.than ? ' · Thân' : ''}`
      const stars = document.createElement('ul'); stars.className = 'vm-star-list'
      for (const star of palace.stars) {
        const li = document.createElement('li'); li.textContent = `${star.name}${star.bright ? ` (${star.bright})` : ''}`; li.classList.toggle('major', MAJOR.includes(star.name)); stars.append(li)
      }
      detail.replaceChildren(title, paragraph(L('Major stars', 'Chính tinh'), majors.map(star => star.name + (star.bright ? ` (${star.bright})` : '')).join(', ') || L('No major star', 'Vô chính diệu')),
        paragraph(L('Trine', 'Tam hợp'), relations.trine.map(i => `${nameOf(c, i)} (${CHI[i]})`).join(' · ')), paragraph(L('Opposition', 'Xung chiếu'), `${nameOf(c, relations.opposite)} (${CHI[relations.opposite]})`), paragraph('Nhị hợp', `${nameOf(c, relations.pair)} (${CHI[relations.pair]})`),
        paragraph(L('Decade · stage', 'Đại hạn · vòng Tràng Sinh'), `${palace.decade}–${palace.decade + 9} · ${palace.stage}`), stars, paragraph(L(`Annual stars ${c.view}`, `Sao lưu ${c.view}`), palace.annual.join(', ')))
      root.querySelector('#vm-status')!.textContent = `${nameOf(c, b)} (${CHI[b]}), ${palace.stars.length} ${L('stars', 'sao')}.`
      root.querySelector('#vm-svg')!.setAttribute('aria-label', L(`Twelve-palace chart instrument, selected ${nameOf(c, b)} (${CHI[b]})`, `Mệnh bàn mười hai cung, đang chọn ${nameOf(c, b)} (${CHI[b]})`))
    },
  }
}
