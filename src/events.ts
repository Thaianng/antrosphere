// Upcoming sky events: eclipses (listed), meteor showers (annual) and planet / Moon events (computed from the
// same ephemeris the 3D view uses, so "Show in 3D" lands exactly on the moment).
import { PLANET_EL, planetPos, moonGeo, toJD, fromJD, OBLIQ, DEG } from './astro.ts'
import { LANG } from './i18n.ts'

const VI = LANG === 'vi'
/** English or Vietnamese copy. */
const L = (en: string, vi: string) => (VI ? vi : en)

export type EventKind = 'solar' | 'lunar' | 'meteor' | 'planet' | 'moon'
export interface SkyEvent {
  jd: number; kind: EventKind; title: string; where: string; note: string
  focus: string // body to fly to
  with?: string // conjunctions: the other planet, shown together through a narrow "telescope" view from Earth
  lat?: number; lon?: number // solar eclipses: point of greatest eclipse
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
  return ev.filter((e) => e.jd >= from - 0.5).sort((a, b) => a.jd - b.jd)
}
