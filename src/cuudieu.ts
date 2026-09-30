// Cửu Diệu, the nine "stars" the almanac says shine on one's life each year, are real: the Sun, the Moon, the five
// naked-eye planets, and the two points where the Moon's path crosses the Sun's (the lunar nodes, Rāhu and Ketu in the
// Indian astronomy the names came from), where eclipses happen. Here each is matched to its body, and tonight's sky is
// worked out for it: when it's up and where, and the constellation it stands in.
import { altAz, eclAltAz, runs, tonight } from './tonight.ts'
import { longitude } from './natal.ts'
import { toJD } from './astro.ts'
import { constellationAt } from './birth.ts'

type T = [string, string] // [vi, en]
export type DieuBody = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'rahu' | 'ketu'
export const DIEU_BODY: Record<string, { id: DieuBody; name: T; what: T }> = {
  'Thái Dương': { id: 'sun', name: ['Mặt Trời', 'the Sun'], what: ['ngôi sao của chúng ta', 'our star'] },
  'Thái Âm': { id: 'moon', name: ['Mặt Trăng', 'the Moon'], what: ['vệ tinh của Trái Đất', "Earth's moon"] },
  'Thủy Diệu': { id: 'mercury', name: ['Sao Thủy', 'Mercury'], what: ['hành tinh gần Mặt Trời nhất, chỉ thấy lúc chạng vạng', 'the planet nearest the Sun, seen only at twilight'] },
  'Thái Bạch': { id: 'venus', name: ['Sao Kim', 'Venus'], what: ['"sao Mai", "sao Hôm": vật sáng nhất trên trời sau Mặt Trời và Mặt Trăng', 'the morning and evening star, the brightest thing in the sky after the Sun and Moon'] },
  'Vân Hớn': { id: 'mars', name: ['Sao Hỏa', 'Mars'], what: ['hành tinh đỏ', 'the red planet'] },
  'Mộc Đức': { id: 'jupiter', name: ['Sao Mộc', 'Jupiter'], what: ['hành tinh lớn nhất, mỗi năm đi qua một chòm hoàng đạo', 'the largest planet, a constellation of the zodiac a year'] },
  'Thổ Tú': { id: 'saturn', name: ['Sao Thổ', 'Saturn'], what: ['hành tinh có vành đai, đi hết vòng trời trong 29 năm', 'the ringed planet, round the sky in 29 years'] },
  'La Hầu': { id: 'rahu', name: ['giao điểm lên của quỹ đạo Mặt Trăng', "the Moon's ascending node"], what: ['điểm Mặt Trăng đi lên cắt qua đường hoàng đạo; không phát sáng, nhật thực và nguyệt thực xảy ra quanh nó và điểm đối diện', "where the Moon's path crosses the Sun's going north; it gives no light, and eclipses happen near it and the point opposite"] },
  'Kế Đô': { id: 'ketu', name: ['giao điểm xuống của quỹ đạo Mặt Trăng', "the Moon's descending node"], what: ['điểm Mặt Trăng đi xuống cắt qua đường hoàng đạo; không phát sáng, nhật thực và nguyệt thực xảy ra quanh nó và điểm đối diện', "where the Moon's path crosses the Sun's going south; it gives no light, and eclipses happen near it and the point opposite"] },
}

export type DieuSky = {
  id: DieuBody; lon: number; constellation: [string, string] // [en, vi]
  /** above the horizon: tonight for the planets, the Moon and the nodes (whole-night hours); the day for the Sun */
  up: { from: number; to: number; best: number; alt: number; az: number } | null
  /** planets and the Moon: lost in the Sun's glare tonight */
  glare: boolean
}
/** Where one of the nine is tonight (from the evening of the day at ms) seen from lat, lon. */
export function dieuSky(name: string, lat: number, lon: number, ms: number): DieuSky | null {
  const d = DIEU_BODY[name]
  if (!d) return null
  const jd = toJD(ms), id = d.id
  const l = id === 'rahu' || id === 'ketu' ? (longitude('node', jd) + (id === 'ketu' ? 180 : 0)) % 360 : longitude(id, jd)
  const at = (t: number) => (id === 'rahu' || id === 'ketu' ? eclAltAz(l, lat, lon, t) : altAz(id, lat, lon, t))
  const base = { id, lon: l, constellation: constellationAt(l) }
  if (id === 'sun') { // the day: sunrise to sunset
    const r = runs((t) => at(t)[0] + 0.833, ms, ms + 36 * 3600e3)[0]
    return { ...base, up: r ? peak(r, at) : null, glare: false }
  }
  const T = tonight(lat, lon, ms)
  if (id === 'moon') return { ...base, up: T.moon, glare: !T.moon }
  if (id === 'rahu' || id === 'ketu') { // a point, not a light: when it's above the horizon during the night
    if (!T.night) return { ...base, up: null, glare: false }
    const r = runs((t) => at(t)[0], T.night[0], T.night[1]).sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0]
    return { ...base, up: r ? peak(r, at) : null, glare: false }
  }
  const p = T.planets.find((x) => x.id === id)
  return { ...base, up: p ?? null, glare: !p }
}
function peak([from, to]: [number, number], at: (t: number) => [number, number]) {
  let best = from, top = -90
  for (let t = from; t <= to; t += 5 * 60e3) { const a = at(t)[0]; if (a > top) { top = a; best = t } }
  const [alt, az] = at(best)
  return { from, to, best, alt, az }
}
/** A compass point for an azimuth (from north through east). */
export const compass = (az: number, lang: 'vi' | 'en') => (lang === 'vi' ? ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'] : ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'])[Math.round(az / 45) % 8]
