import { BACK } from '../tarot-art.ts'

export const CARD_START = 220
export const CARD_END = 465
export const CARD_Y = 200

/** The deck and selected card share a flat table, with no simulated machinery between them. */
export function tarotArt(): string {
  const packet = (id: number): string => `<g id="tm-packet-${id}"><svg x="-66" y="-110" width="132" height="220">${BACK}</svg></g>`
  return `<svg id="tm-svg" class="iso-svg" viewBox="0 0 640 400" role="img">
    <circle class="tm-table-ring" cx="220" cy="200" r="157"/><circle class="tm-table-ring" cx="220" cy="200" r="146"/>
    <g transform="translate(180 210) rotate(-18)">${packet(0)}</g>
    <g transform="translate(202 202) rotate(-9)"><svg x="-66" y="-110" width="132" height="220">${BACK}</svg></g>
    <g transform="translate(${CARD_START} ${CARD_Y})">${packet(1)}</g>
    <path class="tm-table-mark" d="M384 200h24m-5-4 5 4-5 4"/>
    <g id="tm-carriage"><g id="tm-card"><g id="tm-face"></g></g></g>
  </svg>`
}
