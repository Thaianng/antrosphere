// Upcoming sky events: eclipses (listed), meteor showers (annual) and planet / Moon events (computed from the
// same ephemeris the 3D view uses, so "Show in 3D" lands exactly on the moment).
import { PLANET_EL, planetPos, moonGeo, toJD, fromJD, OBLIQ, DEG } from './astro.ts'
import { LANG } from './i18n.ts'
import { toLunar, termsBetween, TERMS } from './lunar.ts'

const VI = LANG === 'vi'
/** English or Vietnamese copy. */
const L = (en: string, vi: string) => (VI ? vi : en)

export type EventKind = 'solar' | 'lunar' | 'meteor' | 'planet' | 'moon' | 'nova' | 'bh' | 'sun' | 'whatif' | 'calendar'
export interface SkyEvent {
  jd: number; kind: EventKind; title: string; where: string; note: string
  focus: string // body to fly to
  with?: string // conjunctions: the other planet, shown together through a narrow "telescope" view from Earth
  lat?: number; lon?: number // solar eclipses: point of greatest eclipse
  group?: string; when?: string // undated items: list heading and date text
  curve?: [number, number][] // novae / supernovae: light curve as seen from Earth, [days, magnitude]
  future?: number; span?: number // the Sun's future: years from now, and how much to show around the Sun (AU)
  scenario?: 'tde' | 'collapse' | 'merger' // what-if simulations run in the 3D view
  allDay?: boolean // a whole day (lunar festivals): shown without a time
}

const jdOf = (iso: string) => toJD(Date.parse(iso))
type V = number[]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const angle = (a: V, b: V) => Math.acos(Math.min(1, Math.max(-1, dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b))))) / DEG
const gmst = (jd: number) => (((280.46061837 + 360.98564736629 * (jd - 2451545)) % 360) + 360) % 360
/** Geographic point under a geocentric ecliptic direction. */
function subPoint(p: V, jd: number): [number, number] {
  const c = Math.cos(OBLIQ), s = Math.sin(OBLIQ), y = p[1] * c - p[2] * s, z = p[1] * s + p[2] * c
  const lon = ((((Math.atan2(y, p[0]) / DEG - gmst(jd)) % 360) + 540) % 360) - 180
  return [Math.atan2(z, Math.hypot(p[0], y)) / DEG, lon]
}
const REGIONS: [string, string, number, number][] = [
  ['North America', 'Bắc Mỹ', 40, -100], ['South America', 'Nam Mỹ', -15, -60], ['Europe', 'châu Âu', 50, 12], ['Africa', 'châu Phi', 5, 20], ['the Middle East', 'Trung Đông', 27, 45],
  ['South Asia', 'Nam Á', 22, 79], ['East Asia', 'Đông Á', 35, 115], ['Southeast Asia', 'Đông Nam Á', 12, 106], ['Australia', 'Úc', -25, 134],
]
/** Regions where a body overhead at (lat, lon) stands more than ~15° above the horizon. */
function regionsFacing(lat: number, lon: number) {
  const sep = (la: number, lo: number) => angle([Math.cos(la * DEG) * Math.cos(lo * DEG), Math.cos(la * DEG) * Math.sin(lo * DEG), Math.sin(la * DEG)], [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG)])
  const names = REGIONS.filter(([, , la, lo]) => sep(la, lo) < 75).map(([en, vi]) => L(en, vi))
  return names.length > 1 ? names.slice(0, -1).join(', ') + L(' and ', ' và ') + names[names.length - 1] : names[0] ?? L('the night side of Earth', 'phía đêm của Trái Đất')
}

// Solar eclipses: greatest eclipse (UT) and where it falls, from this app's ephemeris (checked against NASA's catalogue).
const SOLAR: [string, string, number, number, string, string][] = [
  ['2027-02-06T16:00Z', 'Annular solar eclipse', -31.4, -49.0, 'Ring-of-fire path through Chile, Argentina and Uruguay, then across the Atlantic to Côte d’Ivoire, Ghana, Togo, Benin and Nigeria. Partial over most of South America and West Africa.', 'The ring lasts up to 7 min 51 s.'],
  ['2027-08-02T10:07Z', 'Total solar eclipse', 25.6, 32.7, 'Totality crosses southern Spain, Gibraltar, Morocco, Algeria, Tunisia, Libya, Egypt (Luxor), Saudi Arabia, Yemen and Somalia. Partial over Europe, Africa, the Middle East and South Asia.', 'Up to 6 min 23 s of totality near Luxor: the longest on land between 1991 and 2114.'],
  ['2028-01-26T15:08Z', 'Annular solar eclipse', 2.7, -52.1, 'Ring-of-fire path through Ecuador, Peru and northern Brazil, Suriname and French Guiana, then across the Atlantic to Portugal and Spain at sunset. Partial over the Americas, western Europe and West Africa.', 'The ring lasts over 10 minutes at its longest.'],
  ['2028-07-22T02:56Z', 'Total solar eclipse', -15.3, 126.1, 'Totality crosses Western Australia, the Northern Territory, Queensland and New South Wales (right over Sydney), then New Zealand’s South Island. Partial over Australia, New Zealand, Indonesia and parts of Southeast Asia.', 'Up to 5 min 10 s of totality.'],
  ['2029-01-14T17:12Z', 'Partial solar eclipse', 63.7, -114.4, 'Partial only: most of the United States, Canada, Mexico and Central America.', 'Deepest in northern Canada, where the Moon covers 87% of the Sun’s width.'],
  ['2029-06-12T04:06Z', 'Partial solar eclipse', 66.8, -66.5, 'Partial only: the Arctic, northern Canada, Alaska, Scandinavia and northern Asia.', 'A shallow eclipse seen close to the midnight Sun.'],
  ['2029-07-11T15:37Z', 'Partial solar eclipse', -64.3, -86.1, 'Partial only: southern Chile and Argentina.', 'A small bite out of the Sun at low altitude.'],
  ['2029-12-05T15:03Z', 'Partial solar eclipse', -67.6, 135.6, 'Partial only: southern Chile, Argentina and Antarctica.', 'Deepest over Antarctica.'],
  ['2030-06-01T06:28Z', 'Annular solar eclipse', 56.4, 79.3, 'Ring-of-fire path through Algeria, Tunisia, Libya, Greece, Turkey, Russia, northern China and Hokkaido (Japan). Partial over Europe, North Africa and most of Asia.', 'The ring lasts up to 5 min 21 s.'],
  ['2030-11-25T06:51Z', 'Total solar eclipse', -43.5, 70.4, 'Totality crosses Namibia, Botswana, South Africa and Lesotho, then the Indian Ocean to southeastern Australia. Partial over southern Africa, the Indian Ocean and Australia.', 'Up to 3 min 44 s of totality.'],
]
// Lunar eclipses (umbral magnitude < 0 = penumbral). Visibility is computed: wherever the Moon is up.
const LUNAR: [string, number, number][] = [
  ['2027-02-20T23:13Z', -0.05, 0.96], ['2027-08-17T07:14Z', -0.51, 0.58], ['2028-01-12T04:13Z', 0.07, 1.07],
  ['2028-07-06T18:20Z', 0.39, 1.45], ['2028-12-31T16:52Z', 1.25, 2.3], ['2029-06-26T03:23Z', 1.86, 2.86],
  ['2029-12-20T22:42Z', 1.13, 2.24], ['2030-06-15T18:33Z', 0.52, 1.48], ['2030-12-09T22:28Z', -0.15, 0.98],
]
export const ECLIPSES = { SOLAR, LUNAR } // for the self-check
// Vietnamese copy for SOLAR, same order: where, note.
const SOLAR_VI: [string, string][] = [
  ['Dải "vòng lửa" đi qua Chile, Argentina và Uruguay, rồi vượt Đại Tây Dương tới Bờ Biển Ngà, Ghana, Togo, Benin và Nigeria. Thấy nhật thực một phần ở phần lớn Nam Mỹ và Tây Phi.', 'Vòng lửa kéo dài tới 7 phút 51 giây.'],
  ['Dải nhật thực toàn phần đi qua miền nam Tây Ban Nha, Gibraltar, Maroc, Algeria, Tunisia, Libya, Ai Cập (Luxor), Ả Rập Xê Út, Yemen và Somalia. Thấy một phần ở châu Âu, châu Phi, Trung Đông và Nam Á.', 'Toàn phần tới 6 phút 23 giây gần Luxor: dài nhất trên đất liền trong giai đoạn 1991–2114.'],
  ['Dải "vòng lửa" đi qua Ecuador, Peru, bắc Brazil, Suriname và Guyane thuộc Pháp, rồi vượt Đại Tây Dương tới Bồ Đào Nha và Tây Ban Nha lúc hoàng hôn. Thấy một phần ở châu Mỹ, Tây Âu và Tây Phi.', 'Vòng lửa kéo dài hơn 10 phút ở điểm lâu nhất.'],
  ['Dải toàn phần đi qua Tây Úc, Lãnh thổ Bắc Úc, Queensland và New South Wales (ngay trên Sydney), rồi đảo Nam của New Zealand. Thấy một phần ở Úc, New Zealand, Indonesia và một phần Đông Nam Á.', 'Toàn phần tới 5 phút 10 giây.'],
  ['Chỉ một phần: phần lớn Hoa Kỳ, Canada, Mexico và Trung Mỹ.', 'Sâu nhất ở bắc Canada, nơi Mặt Trăng che 87% đường kính Mặt Trời.'],
  ['Chỉ một phần: Bắc Cực, bắc Canada, Alaska, bán đảo Scandinavia và bắc châu Á.', 'Nhật thực nông, diễn ra gần lúc "mặt trời nửa đêm".'],
  ['Chỉ một phần: nam Chile và Argentina.', 'Mặt Trời chỉ bị khuyết một chút, ở độ cao thấp.'],
  ['Chỉ một phần: nam Chile, Argentina và Nam Cực.', 'Sâu nhất trên Nam Cực.'],
  ['Dải "vòng lửa" đi qua Algeria, Tunisia, Libya, Hy Lạp, Thổ Nhĩ Kỳ, Nga, bắc Trung Quốc và Hokkaido (Nhật Bản). Thấy một phần ở châu Âu, Bắc Phi và phần lớn châu Á.', 'Vòng lửa kéo dài tới 5 phút 21 giây.'],
  ['Dải toàn phần đi qua Namibia, Botswana, Nam Phi và Lesotho, rồi Ấn Độ Dương tới đông nam nước Úc. Thấy một phần ở miền nam châu Phi, Ấn Độ Dương và Úc.', 'Toàn phần tới 3 phút 44 giây.'],
]
const SOLAR_TITLE_VI: Record<string, string> = { 'Annular solar eclipse': 'Nhật thực hình khuyên', 'Total solar eclipse': 'Nhật thực toàn phần', 'Partial solar eclipse': 'Nhật thực một phần' }

// Annual meteor showers: name, peak month/day (UTC), ZHR, radiant, who sees it best, when to look.
const SHOWERS: [string, number, number, number, string, string, string][] = VI ? [
  ['Quadrantids', 1, 3, 110, 'chòm Mục Phu', 'Bắc bán cầu', 'trước bình minh'],
  ['Lyrids', 4, 22, 18, 'chòm Thiên Cầm', 'Bắc bán cầu', 'trước bình minh'],
  ['Eta Aquariids', 5, 6, 50, 'chòm Bảo Bình', 'Nam bán cầu và vùng nhiệt đới', 'trước bình minh'],
  ['Perseids', 8, 12, 100, 'chòm Anh Tiên', 'Bắc bán cầu', 'sau nửa đêm'],
  ['Orionids', 10, 21, 20, 'chòm Lạp Hộ', 'Toàn cầu', 'sau nửa đêm'],
  ['Leonids', 11, 17, 15, 'chòm Sư Tử', 'Toàn cầu', 'trước bình minh'],
  ['Geminids', 12, 14, 150, 'chòm Song Tử', 'Toàn cầu, rõ nhất ở Bắc bán cầu', 'từ giữa buổi tối'],
] : [
  ['Quadrantids', 1, 3, 110, 'Boötes', 'Northern Hemisphere', 'before dawn'],
  ['Lyrids', 4, 22, 18, 'Lyra', 'Northern Hemisphere', 'before dawn'],
  ['Eta Aquariids', 5, 6, 50, 'Aquarius', 'Southern Hemisphere and the tropics', 'before dawn'],
  ['Perseids', 8, 12, 100, 'Perseus', 'Northern Hemisphere', 'after midnight'],
  ['Orionids', 10, 21, 20, 'Orion', 'Worldwide', 'after midnight'],
  ['Leonids', 11, 17, 15, 'Leo', 'Worldwide', 'before dawn'],
  ['Geminids', 12, 14, 150, 'Gemini', 'Worldwide, best in the north', 'from mid-evening'],
]

const NAME: Record<string, string> = VI
  ? { mercury: 'Sao Thủy', venus: 'Sao Kim', mars: 'Sao Hỏa', jupiter: 'Sao Mộc', saturn: 'Sao Thổ', uranus: 'Sao Thiên Vương', neptune: 'Sao Hải Vương' }
  : { mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune' }
const sun = (jd: number) => planetPos(PLANET_EL.earth, jd).map((v) => -v) // geocentric Sun, AU
const geo = (id: string, jd: number) => { const e = planetPos(PLANET_EL.earth, jd), p = planetPos(PLANET_EL[id], jd); return [p[0] - e[0], p[1] - e[1], p[2] - e[2]] }
const elong = (id: string, jd: number) => angle(geo(id, jd), sun(jd))
/** East of the Sun = evening sky. */
const evening = (p: V, jd: number) => { const s = sun(jd); return ((Math.atan2(p[1], p[0]) - Math.atan2(s[1], s[0]) + 4 * Math.PI) % (2 * Math.PI)) < Math.PI }
const skyWhere = (p: V, jd: number) => (evening(p, jd) ? L('Worldwide · evening sky, low in the west after sunset', 'Toàn cầu · bầu trời chiều, thấp ở phía tây sau hoàng hôn') : L('Worldwide · morning sky, low in the east before sunrise', 'Toàn cầu · bầu trời sáng, thấp ở phía đông trước bình minh'))
const moonIllum = (jd: number) => (1 - Math.cos(angle(moonGeo(jd), sun(jd)) * DEG)) / 2

/** Local maxima of f on [t0, t1], sampled every `step` days and refined by ternary search. */
function maxima(f: (t: number) => number, t0: number, t1: number, step: number) {
  const out: number[] = []
  let a = f(t0), b = f(t0 + step)
  for (let t = t0 + step; t < t1; t += step) {
    const c = f(t + step)
    if (b >= a && b > c) {
      let lo = t - step, hi = t + step
      for (let k = 0; k < 30; k++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (f(m1) < f(m2)) lo = m1; else hi = m2 }
      out.push((lo + hi) / 2)
    }
    a = b; b = c
  }
  return out
}

/** [lunar day, month, English, Vietnamese, note en, note vi] */
const FEASTS: [number, number, string, string, string, string][] = [
  [1, 1, 'Tết, the Lunar New Year', 'Tết Nguyên Đán', 'Usually the second new Moon after the winter solstice, so it always falls between 21 January and 20 February.', 'Thường là lần trăng mới thứ hai sau Đông chí, nên luôn rơi vào khoảng 21/1 đến 20/2.'],
  [15, 1, 'First full moon of the year', 'Rằm tháng Giêng', 'The first full Moon of the lunar year (Tết Nguyên Tiêu).', 'Trăng rằm đầu tiên của năm âm lịch (Tết Nguyên Tiêu).'],
  [5, 5, 'Double Fifth festival', 'Tết Đoan Ngọ', 'Fifth day of the fifth month, close to the summer solstice.', 'Mùng 5 tháng 5, “Tết giết sâu bọ”, gần ngày Hạ chí.'],
  [15, 7, 'Vu Lan (Ghost Festival)', 'Lễ Vu Lan', 'The full Moon of the seventh month.', 'Rằm tháng Bảy, trăng tròn tháng thứ bảy.'],
  [15, 8, 'Mid-Autumn Festival', 'Tết Trung thu', 'The full Moon nearest the autumn equinox, the Harvest Moon: for a few nights it rises soon after sunset.', 'Trăng rằm gần Thu phân nhất: mấy đêm liền trăng mọc ngay sau hoàng hôn nên trông đặc biệt sáng và to.'],
  [23, 12, 'Kitchen Gods’ Day', 'Ông Công Ông Táo', 'A week before Tết, when the Kitchen Gods report to Heaven.', 'Một tuần trước Tết, ngày tiễn Táo Quân về trời.'],
]
const SOLSTICE = [
  L('The Sun crosses the celestial equator heading north: day and night about equal everywhere.', 'Mặt Trời đi qua xích đạo trời lên phía bắc: ngày và đêm dài gần bằng nhau ở mọi nơi.'),
  L('The Sun at its farthest north: the longest day in the northern hemisphere.', 'Mặt Trời lên xa nhất về phía bắc: ngày dài nhất ở Bắc bán cầu.'),
  L('The Sun crosses the celestial equator heading south: day and night about equal everywhere.', 'Mặt Trời đi qua xích đạo trời xuống phía nam: ngày và đêm dài gần bằng nhau ở mọi nơi.'),
  L('The Sun at its farthest south: the shortest day in the northern hemisphere.', 'Mặt Trời xuống xa nhất về phía nam: ngày ngắn nhất ở Bắc bán cầu.'),
]
/** Everything from `from` (JD) on: eclipses through 2030, meteor showers for a year, planets and Moon for two. */
export function upcomingEvents(from: number): SkyEvent[] {
  const ev: SkyEvent[] = [], to = from + 730
  SOLAR.forEach(([iso, title, lat, lon, where, note], i) => ev.push(VI
    ? { jd: jdOf(iso), kind: 'solar', title: SOLAR_TITLE_VI[title], where: SOLAR_VI[i][0], note: SOLAR_VI[i][1], focus: 'earth', lat, lon }
    : { jd: jdOf(iso), kind: 'solar', title, where, note, focus: 'earth', lat, lon }))
  for (const [iso, um, pm] of LUNAR) {
    const jd = jdOf(iso), [la, lo] = subPoint(moonGeo(jd), jd)
    const title = um >= 1 ? L('Total lunar eclipse', 'Nguyệt thực toàn phần') : um > 0 ? L('Partial lunar eclipse', 'Nguyệt thực một phần') : L('Penumbral lunar eclipse', 'Nguyệt thực nửa tối')
    const note = um >= 1 ? L('A “blood moon”: the Moon turns copper-red in Earth’s shadow.', '“Trăng máu”: Mặt Trăng chuyển màu đỏ đồng trong bóng Trái Đất.')
      : um > 0 ? L(`${Math.round(um * 100)}% of the Moon dips into Earth’s dark shadow.`, `${Math.round(um * 100)}% Mặt Trăng đi vào vùng bóng tối của Trái Đất.`)
      : L(`A subtle shading only (${Math.round(pm * 100)}% into the faint outer shadow).`, `Chỉ hơi sẫm đi (${Math.round(pm * 100)}% đi vào vùng bóng mờ bên ngoài).`)
    ev.push({ jd, kind: 'lunar', title, where: L(`Visible from ${regionsFacing(la, lo)}, wherever the Moon is up.`, `Thấy được từ ${regionsFacing(la, lo)}, ở bất cứ đâu Mặt Trăng đã mọc.`), note, focus: 'moon' })
  }
  const y0 = new Date(fromJD(from)).getUTCFullYear()
  for (let y = y0; y <= y0 + 1; y++) for (const [name, m, d, zhr, radiant, who, when] of SHOWERS) {
    const jd = toJD(Date.UTC(y, m - 1, d)), il = moonIllum(jd)
    if (jd < from || jd > from + 365) continue
    const pc = Math.round(il * 100)
    ev.push(VI ? {
      jd, kind: 'meteor', title: `Mưa sao băng ${name}`, where: `${who} · ngắm ${when}, tránh xa ánh đèn thành phố`,
      note: `Tới ~${zhr} sao băng mỗi giờ từ ${radiant}, ${il < 0.35 ? 'trời tối, không trăng' : il < 0.7 ? `trăng sáng ${pc}%` : `trăng sáng ${pc}% làm lu mờ các sao băng yếu`}.`, focus: 'earth',
    } : {
      jd, kind: 'meteor', title: `${name} meteor shower`, where: `${who} · look ${when}, away from city lights`,
      note: `Up to ~${zhr} meteors an hour from ${radiant}, with ${il < 0.35 ? 'dark skies' : il < 0.7 ? `a ${pc}% Moon` : `a bright ${pc}% Moon that hides fainter meteors`}.`, focus: 'earth',
    })
  }
  // Oppositions: the planet opposite the Sun, up all night and at its closest.
  for (const id of ['mars', 'jupiter', 'saturn', 'uranus', 'neptune']) for (const jd of maxima((t) => elong(id, t), from, to, 2)) {
    if (elong(id, jd) < 170) continue
    const km = Math.hypot(...geo(id, jd)) * 149.6
    const dist = km < 1000 ? `${Math.round(km)} ${L('million', 'triệu')} km` : `${(km / 1000).toFixed(2)} ${L('billion', 'tỷ')} km`, faint = id === 'uranus' || id === 'neptune'
    ev.push(VI
      ? { jd, kind: 'planet', title: `${NAME[id]} xung đối`, where: 'Toàn cầu · thấy suốt đêm, mọc lúc hoàng hôn', note: `Đối diện Mặt Trời và sáng nhất, cách ${dist}.${faint ? ' Cần ống nhòm hoặc kính thiên văn.' : ''}`, focus: id }
      : { jd, kind: 'planet', title: `${NAME[id]} at opposition`, where: 'Worldwide · up all night, rising at sunset', note: `Opposite the Sun and at its brightest, ${dist} away.${faint ? ' Binoculars or a telescope needed.' : ''}`, focus: id })
  }
  // Greatest elongations: the best evenings or mornings to catch Mercury and Venus.
  for (const id of ['mercury', 'venus']) for (const jd of maxima((t) => elong(id, t), from, to, 1)) {
    const p = geo(id, jd)
    const eve = evening(p, jd), deg = Math.round(elong(id, jd))
    ev.push(VI
      ? { jd, kind: 'planet', title: `${NAME[id]} ở ly giác cực đại phía ${eve ? 'đông' : 'tây'}`, where: skyWhere(p, jd), note: `Cách Mặt Trời ${deg}°: những ${eve ? 'buổi tối' : 'buổi sáng'} dễ ngắm nhất.`, focus: id }
      : { jd, kind: 'planet', title: `${NAME[id]} at greatest ${eve ? 'eastern' : 'western'} elongation`, where: skyWhere(p, jd), note: `${deg}° from the Sun: the best ${eve ? 'evenings' : 'mornings'} to spot it.`, focus: id })
  }
  // Conjunctions: two bright planets within 1.5° of each other, away from the Sun's glare.
  const bright = ['mercury', 'venus', 'mars', 'jupiter', 'saturn']
  for (let i = 0; i < bright.length; i++) for (let j = i + 1; j < bright.length; j++) {
    const [a, b] = [bright[i], bright[j]], sep = (t: number) => angle(geo(a, t), geo(b, t))
    for (const jd of maxima((t) => -sep(t), from, to, 0.5)) {
      const s = sep(jd)
      if (s > 1.5 || Math.min(elong(a, jd), elong(b, jd)) < 15) continue
      const deg = s < 0.5 ? s.toFixed(2) : s.toFixed(1)
      ev.push({ jd, kind: 'planet', title: L(`${NAME[a]} and ${NAME[b]} meet`, `${NAME[a]} gặp ${NAME[b]}`), where: skyWhere(geo(a, jd), jd), note: L(`Only ${deg}° apart${s < 1 ? ', less than two full Moons' : ''}.`, `Chỉ cách nhau ${deg.replace('.', ',')}°${s < 1 ? ', chưa tới hai lần đường kính trăng tròn' : ''}.`), focus: a, with: b })
    }
  }
  // Supermoons: full Moons closer than 360,000 km.
  for (const jd of maxima((t) => angle(moonGeo(t), sun(t)), from, to, 0.25)) {
    const km = Math.hypot(...moonGeo(jd))
    if (km < 360000) ev.push({ jd, kind: 'moon', title: L('Supermoon', 'Siêu trăng'), where: L('Worldwide · rises at sunset', 'Toàn cầu · mọc lúc hoàng hôn'), note: L(`A full Moon only ${Math.round(km).toLocaleString('en')} km away, up to 14% larger and 30% brighter than at its farthest.`, `Trăng tròn chỉ cách ${Math.round(km).toLocaleString('vi')} km, to hơn tới 14% và sáng hơn 30% so với lúc xa nhất.`), focus: 'moon' })
  }
  // Vietnamese calendar: the big lunar festivals (dated at noon in Vietnam, so every time zone shows the same day) and the
  // eight major solar terms, the equinoxes, solstices and the four "starts" of the seasons halfway between them.
  const t0 = fromJD(from)
  for (let d = 0; d < 366; d++) {
    const v = new Date(t0 + d * 864e5 + 7 * 3600e3), l = toLunar(v.getUTCDate(), v.getUTCMonth() + 1, v.getUTCFullYear())
    const f = !l.leap && FEASTS.find(([dd, mm]) => dd === l.day && mm === l.month)
    if (f) ev.push({ jd: toJD(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate(), 5)), kind: 'calendar', allDay: true, focus: 'moon',
      title: L(f[2], f[3]), where: L(`Vietnam · lunar ${l.day}/${l.month}`, `Việt Nam · ngày ${l.day}/${l.month} âm lịch`), note: L(f[4], f[5]) })
  }
  for (const [i, jd] of termsBetween(from, from + 366)) {
    if (i % 3) continue
    const lon = i * 15, [en, vi] = TERMS[i], sol = i % 6 === 0
    ev.push({ jd, kind: 'calendar', focus: 'earth', title: L(`${en} (${vi})`, vi), where: L(`Worldwide · the Sun at ${lon}° ecliptic longitude`, `Toàn cầu · Mặt Trời ở kinh độ hoàng đạo ${lon}°`),
      note: sol ? SOLSTICE[i / 6] : L(`A season starts in the traditional calendar, halfway between a solstice and an equinox.`, `Khởi đầu một mùa theo lịch cổ truyền, nằm giữa một điểm chí và một điểm phân.`) })
  }
  // beyond the two-year window, but too good to leave out
  ev.push({ jd: jdOf('2029-04-13T21:46:00Z'), kind: 'planet', focus: 'apophis', title: L('Asteroid Apophis skims past Earth', 'Tiểu hành tinh Apophis sượt qua Trái Đất'),
    where: L('Naked eye (magnitude ~3) from Europe, Africa and western Asia, crossing the evening sky in a few hours', 'Thấy bằng mắt thường (cấp ~3) từ châu Âu, châu Phi và Tây Á, băng qua bầu trời tối trong vài giờ'),
    note: L('A 340 m asteroid passes 31,600 km above the surface, closer than geostationary satellites. It will not hit us (ruled out for at least a century), but Earth’s pull will swing it onto a new, longer orbit. NASA’s OSIRIS-APEX probe arrives soon after to see how the pass shook it.',
      'Một tiểu hành tinh rộng 340 m bay qua ở độ cao 31.600 km, thấp hơn cả vệ tinh địa tĩnh. Nó sẽ không va vào Trái Đất (đã loại trừ ít nhất trong một thế kỷ), nhưng lực hút Trái Đất sẽ kéo nó sang một quỹ đạo mới, dài hơn. Tàu OSIRIS-APEX của NASA tới ngay sau đó để xem lần sượt qua đã làm nó rung chuyển ra sao.') })
  return ev.filter((e) => e.jd >= from - 0.5).sort((a, b) => a.jd - b.jd)
}

/** Exploding stars (T CrB, which may go any night, and the historic supernovae) and the Sun's own future. */
export function starEvents(): SkyEvent[] {
  const nova = (focus: string, title: string, when: string, where: string, note: string, curve: [number, number][], group = L('Historic supernovae', 'Siêu tân tinh trong lịch sử')): SkyEvent =>
    ({ jd: 0, kind: 'nova', title, when, where, note, focus, curve, group })
  const sunAt = (gyr: number, title: string, note: string, span: number): SkyEvent =>
    ({ jd: 0, kind: 'sun', title, when: L(`+${gyr} billion years`, `+${String(gyr).replace('.', ',')} tỷ năm`), where: L('The Solar System', 'Hệ Mặt Trời'), note, focus: 'sun', future: gyr * 1e9, span, group: L("The Sun's future", 'Tương lai Mặt Trời') })
  return [
    nova('tcrb', L('T Coronae Borealis erupts', 'Tân tinh T Coronae Borealis bùng nổ'), L('Expected any night (last: 1946)', 'Có thể bất cứ đêm nào (lần trước: 1946)'),
      L('Corona Borealis · naked eye, best from the Northern Hemisphere in the evening', 'Chòm Bắc Miện · thấy bằng mắt thường, rõ nhất từ Bắc bán cầu vào buổi tối'),
      L('A white dwarf feeding on a red giant blows off the gas it gathers about every 80 years (1866, 1946). For a few days it will shine like Polaris, then fade within a week. "Show in 3D" replays the 1946 outburst.',
        'Một sao lùn trắng hút khí từ sao khổng lồ đỏ bên cạnh, cứ khoảng 80 năm lại bùng nổ thổi bay lớp khí đó (1866, 1946). Trong vài ngày nó sẽ sáng ngang sao Bắc Cực rồi mờ đi trong khoảng một tuần. "Xem 3D" phát lại lần bùng nổ năm 1946.'),
      [[0, 10], [0.3, 2], [2, 3.5], [8, 6.5], [30, 9.5], [80, 10]], L('Any night now', 'Sắp xảy ra')),
    nova('sn1006', 'SN 1006', L('1 May 1006', '1/5/1006'), L('Lupus · recorded in Egypt, Iraq, China, Japan and Europe', 'Chòm Sài Lang · được ghi lại ở Ai Cập, Iraq, Trung Hoa, Nhật Bản và châu Âu'),
      L('The brightest star ever recorded, about magnitude −7.5: a quarter as bright as a half Moon, casting shadows at night. A white dwarf blown apart (type Ia).',
        'Ngôi sao sáng nhất từng được ghi chép, cấp sao khoảng −7,5: sáng bằng một phần tư trăng bán nguyệt, đủ đổ bóng ban đêm. Một sao lùn trắng bị nổ tung (loại Ia).'),
      [[0, 9], [18, -7.5], [60, -5], [200, -2], [450, 1.5], [1000, 6]]),
    nova('m1', 'SN 1054', L('4 July 1054', '4/7/1054'), L('Taurus · the "guest star" of Chinese and Japanese records', 'Chòm Kim Ngưu · "khách tinh" trong sử sách Trung Hoa và Nhật Bản'),
      L('Visible in daylight for 23 days and at night for 653. What is left is the Crab Nebula, with a neutron star spinning 30 times a second at its heart.',
        'Nhìn thấy giữa ban ngày suốt 23 ngày và ban đêm suốt 653 ngày. Tàn tích còn lại là Tinh vân Con Cua, với một sao neutron quay 30 vòng mỗi giây ở tâm.'),
      [[0, 9], [10, -6], [23, -4.5], [120, -1.5], [400, 3], [653, 6]]),
    nova('tycho', L("Tycho's supernova", 'Siêu tân tinh Tycho'), L('November 1572', 'Tháng 11/1572'), L('Cassiopeia', 'Chòm Thiên Hậu'),
      L('Tycho Brahe measured no parallax at all: the new star lay far beyond the Moon, proof that the heavens can change. Peak magnitude −4, like Venus.',
        'Tycho Brahe không đo được thị sai nào: ngôi sao mới nằm xa hơn Mặt Trăng rất nhiều, bằng chứng rằng bầu trời cũng thay đổi. Sáng nhất cấp −4, ngang Sao Kim.'),
      [[0, 9], [16, -4], [60, -1.5], [200, 2], [480, 6]]),
    nova('kepler', L("Kepler's supernova", 'Siêu tân tinh Kepler'), L('October 1604', 'Tháng 10/1604'), L('Ophiuchus', 'Chòm Xà Phu'),
      L('Studied by Johannes Kepler; the last supernova in our own galaxy seen with the naked eye. Peak magnitude −2.5.',
        'Được Johannes Kepler nghiên cứu; siêu tân tinh cuối cùng trong Ngân Hà nhìn thấy bằng mắt thường. Sáng nhất cấp −2,5.'),
      [[0, 10], [18, -2.5], [60, 0], [200, 3], [540, 6]]),
    nova('sn1987a', 'SN 1987A', L('24 February 1987', '24/2/1987'), L('Large Magellanic Cloud · Southern Hemisphere', 'Đám Mây Magellan Lớn · Nam bán cầu'),
      L('The nearest supernova seen since 1604. Neutrino detectors caught its core collapsing hours before the light arrived; it peaked at magnitude +2.9 three months later.',
        'Siêu tân tinh gần nhất quan sát được kể từ năm 1604. Máy dò neutrino bắt được lúc lõi sao co sập vài giờ trước khi ánh sáng tới; nó sáng nhất ở cấp +2,9 ba tháng sau đó.'),
      [[0, 12], [1, 4.5], [10, 4.3], [85, 2.9], [200, 4.5], [400, 6.5], [700, 9]]),
    ...tdes(),
    { jd: 0, kind: 'nova', focus: 'ngc4993', group: L('Gravitational waves', 'Sóng hấp dẫn'), title: L('GW170817: two neutron stars collide', 'GW170817: hai sao neutron va chạm'),
      when: L('17 August 2017, 12:41 UTC', '12:41 UTC ngày 17/8/2017'), where: L('NGC 4993, Hydra · 130 million ly · telescopes only (peak magnitude ~17)', 'NGC 4993, chòm Trường Xà · 130 triệu năm ánh sáng · chỉ thấy qua kính thiên văn (sáng nhất cấp ~17)'),
      curve: [[0, 22], [0.5, 17.3], [1, 17.5], [3, 18.8], [7, 20.5], [14, 22]],
      note: L('Two neutron stars, each a little heavier than the Sun and only ~20 km across, spiralled together for 100 seconds in LIGO and Virgo. 1.7 s after the merger a gamma-ray burst arrived, and 11 hours later telescopes found the kilonova: a glow powered by freshly made gold, platinum and other heavy elements, which faded and turned red within days. "Show in 3D" replays its light as seen from Earth.',
        'Hai sao neutron, mỗi sao nặng hơn Mặt Trời một chút nhưng chỉ rộng ~20 km, xoáy vào nhau suốt 100 giây trong máy dò LIGO và Virgo. 1,7 giây sau lúc hợp nhất, một chớp gamma tới nơi, và 11 giờ sau các kính thiên văn tìm thấy kilonova: vùng sáng do vàng, platin và các nguyên tố nặng vừa được tạo ra, mờ đi và đỏ dần chỉ trong vài ngày. "Xem 3D" phát lại ánh sáng của nó nhìn từ Trái Đất.') },
    { jd: 0, kind: 'bh', focus: 'gw150914', scenario: 'merger', group: L('Gravitational waves', 'Sóng hấp dẫn'), title: L('GW150914: two black holes merge', 'GW150914: hai hố đen hợp nhất'),
      when: L('Detected 14 September 2015, 09:50:45 UTC', 'Phát hiện 09:50:45 UTC ngày 14/9/2015'), where: L('Southern sky, only roughly located (~600 square degrees) · 1.3 billion ly', 'Bầu trời phía nam, chỉ xác định đại khái (~600 độ vuông) · 1,3 tỷ năm ánh sáng'),
      note: L('Black holes of 36 and 29 solar masses spiralled together and merged into one of 62; 3 solar masses became gravitational waves, for a moment outshining all the stars in the observable universe. LIGO caught the ripple 1.3 billion years later: the first gravitational waves ever detected (Nobel Prize 2017). "Show in 3D" re-enacts the last fifth of a second, slowed 50×, and plays the chirp.',
        'Hai hố đen nặng 36 và 29 lần Mặt Trời xoáy vào nhau và hợp thành một hố đen 62 lần; 3 khối lượng Mặt Trời biến thành sóng hấp dẫn, trong khoảnh khắc mạnh hơn ánh sáng của mọi ngôi sao trong vũ trụ quan sát được. LIGO bắt được gợn sóng này 1,3 tỷ năm sau: lần đầu tiên sóng hấp dẫn được phát hiện (Nobel 2017). "Xem 3D" tái hiện một phần năm giây cuối, chậm lại 50 lần, kèm tiếng "chirp".') },
    sunAt(1, L('The Sun 10% brighter', 'Mặt Trời sáng hơn 10%'), L('Slowly heating up, it starts to boil Earth’s oceans away within the next 1–1.5 billion years.', 'Mặt Trời nóng dần lên, bắt đầu làm đại dương Trái Đất bốc hơi trong khoảng 1–1,5 tỷ năm tới.'), 2),
    sunAt(5.4, L('Hydrogen runs out in the core', 'Lõi Mặt Trời cạn hydro'), L('The Sun leaves the main sequence and begins to swell.', 'Mặt Trời rời dãy chính và bắt đầu phình ra.'), 2),
    sunAt(7.597, L('Red giant swallows the inner planets', 'Sao khổng lồ đỏ nuốt các hành tinh trong'),
      L('256 times today’s size, with a radius of about 1.2 AU. Mercury and Venus are gone; Earth most likely too (its orbit widens as the Sun loses mass, but tides drag it in). Mars survives.',
        'Lớn gấp 256 lần hiện nay, bán kính khoảng 1,2 AU. Sao Thủy và Sao Kim bị nuốt; nhiều khả năng cả Trái Đất (quỹ đạo nở rộng khi Mặt Trời mất khối lượng, nhưng lực thủy triều kéo nó vào). Sao Hỏa sống sót.'), 6),
    sunAt(7.65, L('Helium flash', 'Chớp heli'), L('Helium ignites in the core; the Sun shrinks to about 11 times today’s size and burns helium for ~100 million years.', 'Heli bùng cháy trong lõi; Mặt Trời co lại còn khoảng 11 lần hiện nay và đốt heli trong ~100 triệu năm.'), 2),
    sunAt(7.722, L('A planetary nebula', 'Tinh vân hành tinh'), L('The Sun puffs off its outer layers as a glowing shell, like the Ring Nebula. The real glow lasts only tens of thousands of years (stretched here).', 'Mặt Trời thổi bay lớp vỏ ngoài thành một vỏ khí phát sáng, giống Tinh vân Chiếc Nhẫn. Thực tế nó chỉ sáng vài chục nghìn năm (ở đây được kéo dài để dễ xem).'), 90000),
    sunAt(7.8, L('White dwarf', 'Sao lùn trắng'), L('What remains is an Earth-sized ember of carbon and oxygen, cooling for trillions of years.', 'Còn lại một "hòn than" cỡ Trái Đất bằng carbon và oxy, nguội dần trong hàng nghìn tỷ năm.'), 3),
    { jd: 0, kind: 'sun', focus: 'sun', future: 1e15, span: 0, group: L("The Sun's future", 'Tương lai Mặt Trời'), when: L('+10¹⁵ years', '+10¹⁵ năm'), where: L('The Solar System', 'Hệ Mặt Trời'),
      title: L('Black dwarf', 'Sao lùn đen'),
      note: L('After ~150 billion years the white dwarf is too cool to glow visibly, and by 10¹⁵ years it is a dark, cold cinder about 10 degrees above absolute zero: a black dwarf. The universe is only 13.8 billion years old, so not a single black dwarf exists yet. (Planets may be long gone by then, pulled away by passing stars.)',
        'Sau khoảng 150 tỷ năm, sao lùn trắng đã quá nguội để phát ra ánh sáng nhìn thấy, và tới 10¹⁵ năm nó thành một khối than tối, lạnh, chỉ cao hơn độ không tuyệt đối khoảng 10 độ: một sao lùn đen. Vũ trụ mới 13,8 tỷ năm tuổi nên chưa có sao lùn đen nào tồn tại. (Lúc đó các hành tinh có lẽ đã bị những ngôi sao đi ngang qua kéo đi từ lâu.)') },
    ...whatIf(),
  ]
}

/** Stars really seen being torn apart by black holes, all in other galaxies. The curves are rough optical magnitudes. */
function tdes(): SkyEvent[] {
  const group = L('Real stars torn apart by black holes', 'Hố đen xé sao có thật')
  const tde = (focus: string, title: string, when: string, where: string, note: string, curve: [number, number][]): SkyEvent => ({ jd: 0, kind: 'bh', title, when, where, focus, curve, group,
      note: note + L(' "Show in 3D" replays the light seen from Earth, then re-enacts the disruption at the black hole.', ' "Xem 3D" phát lại ánh sáng nhìn từ Trái Đất, rồi mô phỏng lại cảnh ngôi sao bị xé tại hố đen.') })
  return [
    tde('asassn14li', 'ASASSN-14li', L('November 2014', 'Tháng 11/2014'), L('Coma Berenices · 290 million ly · telescopes only (peak magnitude ~16)', 'Chòm Hậu Phát · 290 triệu năm ánh sáng · chỉ thấy qua kính thiên văn (sáng nhất cấp ~16)'),
      L('A star wandered too close to a black hole of about a million solar masses and was pulled into a stream of gas. For a few months the galaxy’s core outshone the rest of the galaxy, then faded over years as the debris was swallowed.',
        'Một ngôi sao đi quá gần hố đen nặng khoảng một triệu lần Mặt Trời và bị kéo thành một dòng khí. Trong vài tháng, lõi thiên hà sáng hơn cả phần còn lại của thiên hà, rồi mờ dần qua nhiều năm khi hố đen nuốt các mảnh vụn.'),
      [[0, 19.5], [15, 16.2], [60, 16.9], [150, 18.2], [400, 19.2], [800, 19.5]]),
    tde('at2019dsg', 'AT2019dsg', L('April 2019', 'Tháng 4/2019'), L('Delphinus · 750 million ly · telescopes only (peak magnitude ~17)', 'Chòm Hải Đồn · 750 triệu năm ánh sáng · chỉ thấy qua kính thiên văn (sáng nhất cấp ~17)'),
      L('A black hole of several million solar masses shredded a star. On 1 October 2019, about five months after the peak, the IceCube detector in Antarctica caught a high-energy neutrino from the same spot.',
        'Một hố đen nặng vài triệu lần Mặt Trời xé nát một ngôi sao. Ngày 1/10/2019, khoảng năm tháng sau đỉnh sáng, máy dò IceCube ở Nam Cực bắt được một hạt neutrino năng lượng cao đến từ đúng vị trí đó.'),
      [[0, 20], [30, 17.4], [100, 18.3], [175, 19], [400, 19.8], [700, 20]]),
    tde('swj1644', 'Swift J1644+57', L('28 March 2011', '28/3/2011'), L('Draco · light 3.9 billion years old · seen in X-rays and infrared', 'Chòm Thiên Long · ánh sáng đi mất 3,9 tỷ năm · thấy qua tia X và hồng ngoại'),
      L('The black hole tore a star apart and fired a jet at nearly light speed, aimed almost straight at Earth. Satellites first took it for a gamma-ray burst, but it kept flaring for months. The replay shows its infrared glow.',
        'Hố đen xé một ngôi sao rồi phóng ra tia vật chất gần bằng tốc độ ánh sáng, chĩa gần thẳng về Trái Đất. Ban đầu vệ tinh tưởng đó là chớp gamma, nhưng nó cứ bùng sáng hàng tháng trời. Phần phát lại cho thấy ánh sáng hồng ngoại của nó.'),
      [[0, 21], [3, 18.5], [15, 18.8], [50, 19.8], [200, 20.8], [500, 21]]),
  ]
}

/** Simulations of things that could happen but have not: clearly labelled, never dated. */
function whatIf(): SkyEvent[] {
  const group = L('Simulations (not real events)', 'Mô phỏng giả định (không phải sự kiện thật)'), when = L('Simulation', 'Mô phỏng')
  return [
    { jd: 0, kind: 'whatif', group, when, focus: 'sgra', scenario: 'tde', title: L('A black hole tears a star apart', 'Hố đen xé toạc một ngôi sao'),
      where: L('Sagittarius A*, the centre of the Milky Way', 'Sagittarius A*, tâm Ngân Hà'),
      note: L('A Sun-like star strays within 70 million km of the 4-million-solar-mass black hole. Tides stretch it into a stream; about half flies off, the rest swings back months later and lights up as a flare that fades over years. Such "tidal disruption events" are seen in other galaxies every few weeks; in ours, perhaps once in 10,000 years. Gas is followed particle by particle with an approximate relativistic potential; time is compressed.',
        'Một ngôi sao như Mặt Trời đi lạc vào trong vòng 70 triệu km quanh hố đen nặng 4 triệu lần Mặt Trời. Lực triều kéo nó thành một dòng khí; khoảng một nửa văng đi, phần còn lại quay về sau vài tháng và bùng sáng rồi mờ dần trong nhiều năm. Những "sự kiện phá vỡ thủy triều" như vậy được thấy ở các thiên hà khác vài tuần một lần; ở Ngân Hà có lẽ 10.000 năm mới có một lần. Khí được mô phỏng từng hạt với thế hấp dẫn tương đối tính gần đúng; thời gian được nén lại.') },
    { jd: 0, kind: 'whatif', group, when, focus: 'star:betelgeuse', curve: [[0, 0.5], [1, -9], [10, -10.9], [100, -10], [120, -6.5], [400, -3.5], [1000, 2.5]],
      title: L('If Betelgeuse exploded tonight', 'Nếu Betelgeuse nổ tối nay'), where: L('Orion · visible from everywhere on Earth', 'Chòm Lạp Hộ · thấy được từ khắp Trái Đất'),
      note: L('The red supergiant in Orion’s shoulder will go supernova within the next 100,000 years. From 500–650 light-years away it would shine at about magnitude −11, nearly as bright as a half Moon, visible by day for months and fading from view after a few years. Too far to harm us.',
        'Sao siêu khổng lồ đỏ ở vai chòm Lạp Hộ sẽ nổ thành siêu tân tinh trong vòng 100.000 năm tới. Từ khoảng cách 500–650 năm ánh sáng, nó sẽ sáng cỡ cấp −11, gần bằng trăng bán nguyệt, thấy được cả ban ngày trong nhiều tháng và biến mất khỏi tầm mắt sau vài năm. Quá xa để gây hại cho chúng ta.') },
    { jd: 0, kind: 'whatif', group, when, focus: 'etacar', scenario: 'collapse', title: L('Eta Carinae collapses into a black hole', 'Eta Carinae sụp đổ thành hố đen'),
      where: L('Carina · Southern Hemisphere', 'Chòm Thuyền Để · Nam bán cầu'),
      note: L('About 100 times the Sun’s mass, Eta Carinae is one of the likeliest stars nearby to end as a black hole. Its core caves in, the star blows apart in a supernova, and a black hole of a few tens of solar masses is left at the centre. Stars this heavy may also collapse with barely any explosion; here it explodes. Time is compressed.',
        'Nặng khoảng 100 lần Mặt Trời, Eta Carinae là một trong những ngôi sao gần ta có khả năng cao nhất sẽ kết thúc thành hố đen. Lõi sao sụp đổ, ngôi sao nổ tung thành siêu tân tinh, và ở tâm còn lại một hố đen nặng vài chục lần Mặt Trời. Những sao nặng như vậy cũng có thể sụp đổ gần như không nổ; ở đây là kịch bản có nổ. Thời gian được nén lại.') },
  ]
}
