import { DIRECTION_BEARINGS, type Outing } from '../src/tet.ts'

type Context = { VI: boolean; L: (en: string, vi: string) => string }

/** Show the two almanac bearings with north fixed at the top. */
export function outingCompass(day: Outing, { VI, L }: Context): SVGSVGElement {
  const compass = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const hy = DIRECTION_BEARINGS[day.hyDirection], tai = DIRECTION_BEARINGS[day.taiDirection], k = VI ? 0 : 1
  compass.id = `outing-compass-${day.y}-${day.m}-${day.d}`; compass.classList.add('outing-compass')
  compass.setAttribute('viewBox', '0 0 144 144'); compass.setAttribute('role', 'img')
  compass.setAttribute('aria-label', L(`North up. Joy: ${day.hy[1]} (${hy}°). Wealth: ${day.tai[1]} (${tai}°).`, `Bắc ở trên. Hỷ Thần: ${day.hy[k]} (${hy}°). Tài Thần: ${day.tai[k]} (${tai}°).`))
  compass.innerHTML = `<circle class="compass-ring" cx="72" cy="72" r="47"/><path class="compass-grid" d="M72 25v94M25 72h94"/><g class="compass-hy" data-bearing="${hy}" transform="translate(72 72) rotate(${hy})"><path d="M0 6v-44"/><path d="M-5-35L0-46l5 11z"/></g><g class="compass-tai" data-bearing="${tai}" transform="translate(72 72) rotate(${tai})"><path d="M0 6v-30"/><path d="M-5-27L0-38l5 11z"/></g><circle class="compass-centre" cx="72" cy="72" r="3"/>`
  const labels: readonly [string, number, number][] = [[L('N', 'B'), 72, 15], [L('E', 'Đ'), 131, 76], [L('S', 'N'), 72, 137], [L('W', 'T'), 13, 76]]
  for (const [label, x, y] of labels) {
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    text.setAttribute('x', String(x)); text.setAttribute('y', String(y)); text.textContent = label; compass.append(text)
  }
  return compass
}
