import { VI, VI_UNITS } from './vi.ts'

function stored(): string | null { try { return localStorage.getItem('lang') } catch { return null } }
const nav = typeof navigator === 'undefined' ? undefined : navigator
export const LANG: 'en' | 'vi' = (stored() ?? (nav?.language.toLowerCase().startsWith('vi') ? 'vi' : 'en')) === 'vi' ? 'vi' : 'en'
export const LOCALE = LANG === 'vi' ? 'vi-VN' : 'en-US'
const VIETNAMESE = LANG === 'vi'

// Sentence templates with a variable part; the captured groups are translated recursively.
const PATTERNS: [RegExp, (...m: string[]) => string][] = [
  [/^Distance from (.+)$/, (x) => `Cách ${t(x)}`],
  [/^Eclipsed by (.+)$/, (x) => `Bị ${t(x)} che khuất`],
  [/^Loading (\d+)%$/, (x) => `Đang tải ${x}%`],
  [/^Moon of (.+)$/, (x) => `Vệ tinh của ${t(x)}`],
  [/^Planet of (.+)$/, (x) => `Hành tinh quay quanh ${t(x)}`],
  [/^(\d+) planets?$/, (x) => `${x} hành tinh`],
  [/^Live satellite · (\d+) min ago$/, (x) => `Ảnh vệ tinh trực tiếp · ${x} phút trước`],
  [/^Time moved to local morning at (.+) so the terrain is lit$/, (x) => `Đã chuyển thời gian sang buổi sáng tại ${x} để địa hình được chiếu sáng`],
  [/^(.+) · found (\d+)$/, (x, y) => `${t(x)} · phát hiện năm ${y}`],
  [/^(\d+) (?:known )?planets? · (.+)$/, (x, y) => `${x} hành tinh · ${tv(y)}`],
  [/^SDO image (.+)$/, (x) => `Ảnh SDO ${x}`],
  // Time-rate labels: "1 HOUR / S", "− 10,000 YR / S"
  [/^(− )?([\d,]+) (MIN|HOURS?|DAY|WEEK|MONTH|YEAR|YR|MYR) \/ S$/, (neg = '', n, u) =>
    `${neg}${n.replace(/,/g, '.')} ${({ MIN: 'PHÚT', HOUR: 'GIỜ', HOURS: 'GIỜ', DAY: 'NGÀY', WEEK: 'TUẦN', MONTH: 'THÁNG', YEAR: 'NĂM', YR: 'NĂM', MYR: 'TRIỆU NĂM' } as Record<string, string>)[u]} / GIÂY`],
]

/** UI text: exact dictionary hit, then templates, else the English original. */
export function t(s: string): string {
  if (!VIETNAMESE || !s) return s
  const hit = VI[s]
  if (hit !== undefined) return hit
  for (const [re, f] of PATTERNS) { const m = s.match(re); if (m) return f(...m.slice(1)) }
  return s
}

/** Data values like "58.65 d" or "4.6 billion yr": dictionary first, then unit words. */
export function tv(s: string): string {
  if (!VIETNAMESE) return s
  const hit = t(s)
  if (hit !== s) return viNum(hit)
  for (const [re, r] of VI_UNITS) s = s.replace(re, r)
  return viNum(s)
}
/** Vietnamese number style: 1,234.5 → 1.234,5 (separators only between digits, so "2030-01-01" or a full stop stay). */
export const viNum = (s: string) => s.replace(/\d+(?:[.,]\d+)+/g, (m) => m.replace(/[.,]/g, (c) => (c === ',' ? '.' : ',')))

/** Translate static markup once at startup: text nodes plus a few attributes. */
export function translateDOM(root: ParentNode) {
  if (!VIETNAMESE) return
  document.documentElement.lang = 'vi'
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const raw = n.nodeValue ?? '', s = raw.trim()
    if (s && VI[s] !== undefined) n.nodeValue = raw.replace(s, VI[s])
  }
  root.querySelectorAll('[placeholder],[title],[aria-label]').forEach((el) => {
    for (const a of ['placeholder', 'title', 'aria-label']) {
      const v = el.getAttribute(a)
      if (v && VI[v] !== undefined) el.setAttribute(a, VI[v])
    }
  })
}

export function setLang(l: 'en' | 'vi') {
  try { localStorage.setItem('lang', l) } catch {}
  location.reload()
}
