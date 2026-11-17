/** Three brass coins sit beside the six actual lines, ordered from the bottom up. */
export function ichingArt(): string {
  const centres: [number, number, number][] = [[151, 159, -14], [236, 188, 12], [173, 257, 20]]
  const coins = centres.map(([x, y, angle], i) => `<g transform="translate(${x} ${y}) rotate(${angle})"><g id="im-coin-${i}" class="im-coin"><circle class="im-coin-shadow" cy="4" r="34"/><circle class="im-brass" r="33"/><circle class="im-coin-rim" r="28"/><path class="im-coin-wear" d="M-25 -8a26 26 0 0 1 18-17M13 22a26 26 0 0 0 10-12"/><rect class="im-coin-hole" x="-6" y="-6" width="12" height="12" rx="1"/><g id="im-face-${i}" class="im-face"></g></g></g>`).join('')
  const rows = Array.from({ length: 6 }, (_, i) => `<g transform="translate(395 ${277 - i * 31})"><circle class="im-line-guide" cx="-17" cy="6" r="1.5"/><g id="im-line-${i}" class="im-line" visibility="hidden"><rect width="63" height="12" rx="1"/><rect x="87" width="63" height="12" rx="1"/><g id="im-bridge-${i}"><rect x="62" width="26" height="12"/></g><circle class="im-moving im-moving-yang" cx="166" cy="6" r="4"/><path class="im-moving im-moving-yin" d="m162 2 8 8m0-8-8 8"/></g></g>`).join('')
  return `<svg id="im-svg" class="iso-svg" viewBox="0 0 640 400" role="img">
    <defs><linearGradient id="im-brass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f1dca8"/><stop offset=".45" stop-color="#b69a66"/><stop offset="1" stop-color="#80613a"/></linearGradient></defs>
    <circle class="im-table-ring" cx="194" cy="207" r="125"/>
    ${coins}${rows}
  </svg>`
}
