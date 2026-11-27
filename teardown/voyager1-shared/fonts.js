// The build inlines only the Latin subsets of Inter and JetBrains Mono; Vietnamese needs its own subset (ạ, ế, ư, ơ,
// đ...). Same family names with a unicode-range, so the browser picks the right file per glyph.
import inter from '@fontsource-variable/inter/files/inter-vietnamese-wght-normal.woff2';
import m400 from '@fontsource/jetbrains-mono/files/jetbrains-mono-vietnamese-400-normal.woff2';
import m600 from '@fontsource/jetbrains-mono/files/jetbrains-mono-vietnamese-600-normal.woff2';
import m700 from '@fontsource/jetbrains-mono/files/jetbrains-mono-vietnamese-700-normal.woff2';

const RANGE = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB';
const face = (family, weight, b64) => `@font-face{font-family:'${family}';font-weight:${weight};font-style:normal;font-display:block;unicode-range:${RANGE};src:url(data:font/woff2;base64,${b64}) format('woff2');}`;

export function installFonts() {
  const s = document.createElement('style');
  s.textContent = [face('Inter', '100 900', inter), face('JetBrains Mono', 400, m400), face('JetBrains Mono', 600, m600), face('JetBrains Mono', 700, m700)].join('\n');
  document.head.appendChild(s);
  const probe = 'Tàu thăm dò ĐĨA VÀNG ướt ợ';
  return Promise.all([
    document.fonts.load(`400 16px "Inter"`, probe),
    document.fonts.load(`700 16px "Inter"`, probe),
    document.fonts.load(`400 16px "JetBrains Mono"`, probe),
    document.fonts.load(`600 16px "JetBrains Mono"`, probe),
    document.fonts.load(`700 16px "JetBrains Mono"`, probe),
  ]).catch(() => {});
}
