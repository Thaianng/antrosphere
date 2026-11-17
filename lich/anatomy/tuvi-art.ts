import { polar } from './instrument.ts'

export const PALACE_CENTRES: [number, number][] = Array.from({ length: 12 }, (_, b) => polar(210, Math.PI / 2 + b * Math.PI / 6))

/** Twelve branches form a flat star dial; each node holds the chart's actual stars. */
export function tuviArt(): string {
  const palaces = PALACE_CENTRES.map(([x, y], b) => `<g id="vm-palace-${b}" class="vm-palace" transform="translate(${x} ${y})"><rect class="vm-node" x="-40" y="-28" width="80" height="56" rx="8"/><text id="vm-branch-${b}" class="instrument-digits" y="-8" font-size="13" text-anchor="middle"></text><g id="vm-stars-${b}" class="vm-star-pins" transform="scale(1.6)"></g></g>`).join('')
  const ticks = PALACE_CENTRES.map(([x, y]) => `<path class="vm-orbit" d="M${x * .78} ${y * .78}L${x * .84} ${y * .84}"/>`).join('')
  return `<svg id="vm-svg" class="iso-svg" viewBox="0 0 700 560" role="img"><g transform="translate(350 280)">
    <circle class="vm-orbit" r="247"/><circle class="vm-orbit" r="165"/>${ticks}
    <g id="vm-links"></g>${palaces}
    <circle class="vm-centre" r="78"/>
    <g id="vm-selector" class="vm-selector"><path d="M0 124 4 114-4 114Z"/></g>
    <text id="vm-cuc" class="instrument-digits" text-anchor="middle" y="-4" font-size="14"></text>
    <text id="vm-centre-name" class="instrument-digits" text-anchor="middle" y="22" font-size="12"></text>
  </g></svg>`
}
