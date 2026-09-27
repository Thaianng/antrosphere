// The Vietnamese lunisolar calendar (Hồ Ngọc Đức's algorithm, UTC+7): a month starts on the day of the new Moon, month 11
// holds the winter solstice, and a year with 13 months repeats the first month that holds no major solar term.
// Plus the sexagenary (can chi) names and the 24 solar terms (tiết khí), one per 15° of the Sun's longitude.
const TZ = 7
const INT = Math.floor
const dr = Math.PI / 180

/** Julian day number of a Gregorian date (Julian calendar before 1582-10-15). */
export function jdFromDate(dd: number, mm: number, yy: number) {
  const a = INT((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3
  const jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045
  return jd < 2299161 ? dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083 : jd
}
/** New Moon number k (from 1900-01-01), as a Julian date (Meeus, reduced). */
function newMoon(k: number) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T
  let jd = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3
  jd += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr)
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3
  const Mp = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3
  const s = (x: number) => Math.sin(x * dr)
  const C = (0.1734 - 0.000393 * T) * s(M) + 0.0021 * s(2 * M) - 0.4068 * s(Mp) + 0.0161 * s(2 * Mp) - 0.0004 * s(3 * Mp) + 0.0104 * s(2 * F) - 0.0051 * s(M + Mp)
    - 0.0074 * s(M - Mp) + 0.0004 * s(2 * F + M) - 0.0004 * s(2 * F - M) - 0.0006 * s(2 * F + Mp) + 0.001 * s(2 * F - Mp) + 0.0005 * s(2 * Mp + M)
  const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2
  return jd + C - dt
}
/** The Sun's apparent longitude (degrees, equinox of date) at Julian date jd. */
export function sunLongitude(jd: number) {
  const T = (jd - 2451545) / 36525, T2 = T * T
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2
  const DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M) + (0.019993 - 0.000101 * T) * Math.sin(2 * dr * M) + 0.00029 * Math.sin(3 * dr * M)
  return (((L0 + DL) % 360) + 360) % 360
}
const newMoonDay = (k: number) => INT(newMoon(k) + 0.5 + TZ / 24)
const sunSector = (day: number) => INT(sunLongitude(day - 0.5 - TZ / 24) / 30) // major solar term (0–11) at the day's start
function month11(yy: number) {
  const k = INT((jdFromDate(31, 12, yy) - 2415021) / 29.530588853), nm = newMoonDay(k)
  return sunSector(nm) >= 9 ? newMoonDay(k - 1) : nm
}
function leapOffset(a11: number) {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5)
  let i = 1, arc = sunSector(newMoonDay(k + i)), last
  do { last = arc; i++; arc = sunSector(newMoonDay(k + i)) } while (arc !== last && i < 14)
  return i - 1
}
export interface LunarDate { day: number; month: number; year: number; leap: boolean; jd: number }
/** Lunar date of a civil day in Vietnam. */
export function toLunar(dd: number, mm: number, yy: number): LunarDate {
  const jd = jdFromDate(dd, mm, yy), k = INT((jd - 2415021.076998695) / 29.530588853)
  let start = newMoonDay(k + 1)
  if (start > jd) start = newMoonDay(k)
  let a11 = month11(yy), b11 = a11, year
  if (a11 >= start) { year = yy; a11 = month11(yy - 1) } else { year = yy + 1; b11 = month11(yy + 1) }
  const diff = INT((start - a11) / 29)
  let month = diff + 11, leap = false
  if (b11 - a11 > 365) { const lo = leapOffset(a11); if (diff >= lo) { month = diff + 10; leap = diff === lo } }
  if (month > 12) month -= 12
  if (month >= 11 && diff < 4) year -= 1
  return { day: jd - start + 1, month, year, leap, jd }
}

/** The civil day of a lunar date, as [year, month, day], or null if there is no such day (a 30th in a 29-day month, a
 *  leap month the year doesn't have). */
export function fromLunar(day: number, month: number, year: number, leap = false): [number, number, number] | null {
  const guess = jdFromDate(1, 2, year) + INT((month - 1) * 29.53) + day
  for (let jd = guess - 45; jd <= guess + 45; jd++) {
    const t = new Date((jd - 2440588) * 864e5), [y, m, d] = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()], l = toLunar(d, m, y)
    if (l.day === day && l.month === month && l.year === year && l.leap === leap) return [y, m, d]
  }
  return null
}
export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý']
export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi']
export const ANIMAL: [string, string][] = [['Rat', 'Chuột'], ['Buffalo', 'Trâu'], ['Tiger', 'Hổ'], ['Cat', 'Mèo'], ['Dragon', 'Rồng'], ['Snake', 'Rắn'],
  ['Horse', 'Ngựa'], ['Goat', 'Dê'], ['Monkey', 'Khỉ'], ['Rooster', 'Gà'], ['Dog', 'Chó'], ['Pig', 'Lợn']]
export const yearName = (y: number) => `${CAN[(y + 6) % 10]} ${CHI[(y + 8) % 12]}`
export const yearAnimal = (y: number) => ANIMAL[(y + 8) % 12]
export const monthName = (l: LunarDate) => `${CAN[(l.year * 12 + l.month + 3) % 10]} ${CHI[(l.month + 1) % 12]}`
export const dayName = (jd: number) => `${CAN[(jd + 9) % 10]} ${CHI[(jd + 1) % 12]}`

/** The 24 solar terms from the March equinox (0°), every 15° of solar longitude. */
export const TERMS: [string, string][] = [
  ['Spring equinox', 'Xuân phân'], ['Clear and bright', 'Thanh minh'], ['Grain rain', 'Cốc vũ'], ['Start of summer', 'Lập hạ'], ['Grain buds', 'Tiểu mãn'], ['Grain in ear', 'Mang chủng'],
  ['Summer solstice', 'Hạ chí'], ['Minor heat', 'Tiểu thử'], ['Major heat', 'Đại thử'], ['Start of autumn', 'Lập thu'], ['End of heat', 'Xử thử'], ['White dew', 'Bạch lộ'],
  ['Autumn equinox', 'Thu phân'], ['Cold dew', 'Hàn lộ'], ['Frost descent', 'Sương giáng'], ['Start of winter', 'Lập đông'], ['Minor snow', 'Tiểu tuyết'], ['Major snow', 'Đại tuyết'],
  ['Winter solstice', 'Đông chí'], ['Minor cold', 'Tiểu hàn'], ['Major cold', 'Đại hàn'], ['Start of spring', 'Lập xuân'], ['Rain water', 'Vũ thủy'], ['Awakening of insects', 'Kinh trập'],
]
/** The solar term in force at Julian date jd. */
export const termAt = (jd: number) => INT(sunLongitude(jd) / 15)
/** Solar terms that begin in [jd0, jd1): [term index, Julian date], each found to about a minute. */
export function termsBetween(jd0: number, jd1: number): [number, number][] {
  const out: [number, number][] = []
  for (let a = jd0; a < jd1; a += 1) {
    const i = termAt(a), j = termAt(a + 1)
    if (i === j) continue
    let lo = a, hi = a + 1
    while (hi - lo > 1 / 1440) { const m = (lo + hi) / 2; if (termAt(m) === i) lo = m; else hi = m }
    out.push([j, hi])
  }
  return out
}
