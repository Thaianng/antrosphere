// Tử Vi đẩu số: the natal chart (lá số) — the twelve palaces, Mệnh and Thân, the Cục, the 14 major stars and the usual
// minor ones, each placed on an earthly branch. Rules as the Vietnamese books give them (Thái Thứ Lang, Tân Biên), checked
// against charts from lyso.vn in tuvi.check.ts: placement, brightness, the annual (lưu) stars, tiểu hạn and lưu months.
// Branches are numbered Tý = 0 … Hợi = 11, stems Giáp = 0 … Quý = 9.
import { toLunar, CAN, CHI } from './lunar.ts'

export type Gender = 'male' | 'female'
/** Only where the books disagree; the first of each is the default (Thái Thứ Lang, as Lyso has it). `nhamKhoa`: Nhâm's
 *  Hóa Khoa on Tả Phụ or Thiên Phủ (a Lyso option); `canhKhoa`: Canh's Khoa and Kỵ, Thái Âm·Thiên Đồng ("Dương Vũ Âm Đồng"),
 *  Thiên Đồng·Thái Âm ("Dương Vũ Đồng Âm") or Thiên Phủ·Thiên Đồng (Trung Châu); `ty`: a birth from 23:00 is Tý of the
 *  next day ('next', as Lyso: lyso-golden-test-suite E02) or of that day ('same'); `leap`: a leap month counts as the month it repeats ('same') or the next ('next'). */
export interface TuViOptions {
  nhamKhoa?: 'Tả Phụ' | 'Thiên Phủ'; canhKhoa?: 'Thái Âm' | 'Thiên Đồng' | 'Thiên Phủ'; ty?: 'next' | 'same'; leap?: 'same' | 'next'
  /** the year the annual stars are for (now by default) */ view?: number
}
export type TuViChoices = Omit<TuViOptions, 'view'>
export const CHOICES = { nhamKhoa: ['Tả Phụ', 'Thiên Phủ'], canhKhoa: ['Thái Âm', 'Thiên Đồng', 'Thiên Phủ'], ty: ['next', 'same'], leap: ['same', 'next'] } as const
/** The day a birth counts as: from 23:00 the next day, unless `ty: 'same'`. */
export function tuviDay(y: number, mo: number, d: number, hh: number, o: TuViOptions = {}): [number, number, number] {
  if (o.ty === 'same' || hh < 23) return [y, mo, d]
  const t = new Date(Date.UTC(y, mo - 1, d + 1))
  return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]
}
/** A birth's clock time where it happened (`tz`: minutes east of UTC, the offset in force then, summer time included)
 *  as Vietnam time (UTC+7), which the chart is set up in: [date 'YYYY-MM-DD', time 'HH:MM']. */
export function toVietnamTime(date: string, time: string, tz: number): [string, string] {
  const [y, mo, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number)
  const t = new Date(Date.UTC(y, mo - 1, d, h, mi) + (420 - tz) * 60e3), p = (n: number) => String(n).padStart(2, '0')
  return [`${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}`, `${p(t.getUTCHours())}:${p(t.getUTCMinutes())}`]
}
/** The ranges a birth hour can be picked from when the minute isn't known, [from, to) in clock hours where the birth
 *  happened. Tý is split at midnight (00–01 the start of the date given, 23–24 its end): one choice would hold two days. */
export const HOUR_RANGES = [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23].map((a) => [a, a === 0 ? 1 : a === 23 ? 24 : a + 2] as [number, number])
/** A birth known to the range [from, to) of clock hours where it happened → the Vietnam time to set the chart from, when the
 *  whole range is one hour branch on one chart day; else the branches (and whether the days) its first and last minute
 *  fall in, Vietnam time. The branches change on odd hours and the days on whole ones, so the two ends tell. */
export function fromRange(date: string, from: number, to: number, tz: number, o: TuViOptions = {}) {
  const p = (n: number) => String(n).padStart(2, '0'), first = toVietnamTime(date, `${p(from)}:00`, tz), last = toVietnamTime(date, `${p(to - 1)}:59`, tz)
  const at = ([d, t]: [string, string]) => { const [y, m, dd] = d.split('-').map(Number), hh = +t.slice(0, 2); return { day: tuviDay(y, m, dd, hh, o).join('-'), chi: Math.floor((hh + 1) / 2) % 12 } }
  const a = at(first), b = at(last)
  return a.chi === b.chi && a.day === b.day ? { ok: true as const, date: first[0], time: first[1], chi: a.chi }
    : { ok: false as const, chi: [a.chi, b.chi], vn: [first[1], last[1]], days: a.day !== b.day }
}
/** Lộc, Quyền, Khoa, Kỵ of a stem, with the options' readings of Nhâm and Canh. */
function tuHoa(stem: number, o: TuViOptions) {
  const r = [...TU_HOA[stem]]
  if (stem === 8 && o.nhamKhoa === 'Thiên Phủ') r[2] = 'Thiên Phủ'
  if (stem === 6 && o.canhKhoa === 'Thiên Đồng') [r[2], r[3]] = ['Thiên Đồng', 'Thái Âm']
  if (stem === 6 && o.canhKhoa === 'Thiên Phủ') r[2] = 'Thiên Phủ'
  return r
}

const m12 = (n: number) => ((n % 12) + 12) % 12
/** Which of the four triads (tam hợp) a branch is in: 0 Thân Tý Thìn, 1 Tỵ Dậu Sửu, 2 Dần Ngọ Tuất, 3 Hợi Mão Mùi. */
const triad = (b: number) => b % 4

export const PALACES = ['Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc', 'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ']

/** Tam phương tứ chính and nhị hợp of one palace, indexed by branch with Tý first. */
export function palaceRelations(branch: number): { trine: [number, number]; opposite: number; pair: number } {
  if (!Number.isInteger(branch) || branch < 0 || branch > 11) throw new RangeError(`A palace branch must be an integer from 0 to 11; received ${branch}.`)
  return { trine: [(branch + 4) % 12, (branch + 8) % 12], opposite: (branch + 6) % 12, pair: (25 - branch) % 12 }
}
const NAP_AM = ['Hải Trung Kim', 'Lô Trung Hỏa', 'Đại Lâm Mộc', 'Lộ Bàng Thổ', 'Kiếm Phong Kim', 'Sơn Đầu Hỏa', 'Giản Hạ Thủy', 'Thành Đầu Thổ',
  'Bạch Lạp Kim', 'Dương Liễu Mộc', 'Tuyền Trung Thủy', 'Ốc Thượng Thổ', 'Tích Lịch Hỏa', 'Tùng Bách Mộc', 'Trường Lưu Thủy', 'Sa Trung Kim',
  'Sơn Hạ Hỏa', 'Bình Địa Mộc', 'Bích Thượng Thổ', 'Kim Bạch Kim', 'Phúc Đăng Hỏa', 'Thiên Hà Thủy', 'Đại Trạch Thổ', 'Thoa Xuyến Kim',
  'Tang Đố Mộc', 'Đại Khê Thủy', 'Sa Trung Thổ', 'Thiên Thượng Hỏa', 'Thạch Lựu Mộc', 'Đại Hải Thủy']
/** Nạp âm of a stem-branch pair (the pair's place in the sixty-cycle, two to a name). */
export const napAm = (s: number, b: number) => NAP_AM[Math.floor(((6 * s - 5 * b) % 60 + 60) % 60 / 2)]
const CUC: Record<string, [number, string]> = { Thủy: [2, 'Thủy Nhị Cục'], Mộc: [3, 'Mộc Tam Cục'], Kim: [4, 'Kim Tứ Cục'], Thổ: [5, 'Thổ Ngũ Cục'], Hỏa: [6, 'Hỏa Lục Cục'] }

/** Lộc, Quyền, Khoa, Kỵ by the year's stem (Tân Biên §8.23). */
const TU_HOA = [['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'], ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'], ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'], ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'], ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'], ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'], ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],
  ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang']]
// by the year's stem
const LOC_TON = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0]
const KHOI_VIET = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [6, 2], [6, 2], [3, 5], [3, 5]] // Canh: as Tân (not yet checked against a chart)
const THIEN_QUAN = [7, 4, 5, 2, 3, 9, 11, 9, 10, 6]
const THIEN_PHUC = [9, 8, 0, 11, 3, 2, 6, 5, 6, 5]
// Đinh Thân, Canh Mão, Tân Thìn, as Lyso has them (thuha22, lyso-golden-test-suite D01, E02, T01); atlas-tuvi-spec 0.1.0
// takes one online copy's Đinh Thìn, Canh Thân, Tân Mão (its S03), which those five charts contradict
const LUU_HA = [9, 10, 7, 8, 5, 6, 3, 4, 11, 2]
const THIEN_TRU = [5, 6, 0, 5, 6, 8, 2, 6, 9, 10]
const VAN_TINH = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3]
const TRIET = [[8, 9], [6, 7], [4, 5], [2, 3], [0, 1]]
// by the year's triad (0 Thân Tý Thìn, 1 Tỵ Dậu Sửu, 2 Dần Ngọ Tuất, 3 Hợi Mão Mùi)
const HOA_LINH = [[2, 10], [3, 10], [1, 3], [9, 10]] // Hỏa, Linh at giờ Tý
const THIEN_MA = [2, 11, 8, 5], DAO_HOA = [9, 6, 3, 0], HOA_CAI = [4, 1, 10, 7], KIEP_SAT = [5, 2, 11, 8]

const BAC_SY = ['Bác Sỹ', 'Lực Sĩ', 'Thanh Long', 'Tiểu Hao', 'Tướng Quân', 'Tấu Thư', 'Phi Liêm', 'Hỉ Thần', 'Bệnh Phù', 'Đại Hao', 'Phục Binh', 'Quan Phủ']
const THAI_TUE = ['Thái Tuế', 'Thiếu Dương', 'Tang Môn', 'Thiếu Âm', 'Quan Phù', 'Tử Phù', 'Tuế Phá', 'Long Đức', 'Bạch Hổ', 'Phúc Đức', 'Điếu Khách', 'Trực Phù']
export const TRANG_SINH = ['Trường Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy', 'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng']
const MENH_CHU = ['Tham Lang', 'Cự Môn', 'Lộc Tồn', 'Văn Khúc', 'Liêm Trinh', 'Vũ Khúc', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh', 'Văn Khúc', 'Lộc Tồn', 'Cự Môn']
// by the year's branch, Tý and Ngọ both Hỏa Tinh as on Lyso (lyso-golden-test-suite B01, M05); some modern tables
// give Tý Linh Tinh (atlas-tuvi-spec 0.1.0, its open issue O-02)
const THAN_CHU = ['Hỏa Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ']
export const MAJOR = ['Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh', 'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương', 'Thất Sát', 'Phá Quân']

export type Brightness = 'M' | 'V' | 'Đ' | 'B' | 'H'
export interface Star { name: string; bright?: Brightness }
export interface Palace {
  branch: number; stem: number; name: string; stars: Star[]; stage: string; decade: number
  /** tiểu hạn: the year (its branch) this palace governs; the lưu month (1–12) of the year viewed; that year's annual stars */
  year: number; month: number; annual: string[]
}

/** Miếu, Vượng, Đắc, Bình, Hãm by branch, Tý first ('.' where no rating is known). The 14 major stars and the rest as the
 *  Vietnamese books have them (as in lasotuvi); Văn Xương/Khúc, Lộc Tồn and the Tứ Hóa as Lyso prints them, read off 16
 *  of its charts ('.' where none of them has the star there). */
const BRIGHT: Record<string, string> = {
  'Tử Vi': 'BĐMBVMMĐMBVB', 'Liêm Trinh': 'VĐVHMHVĐVHMH', 'Thiên Đồng': 'VHMĐHĐHHMHHĐ', 'Vũ Khúc': 'VMVĐMHVMVĐMH',
  'Thái Dương': 'HĐVVVMMĐHHHH', 'Thiên Cơ': 'ĐĐHMMVĐĐVMMH', 'Thiên Phủ': 'MĐMBVĐMĐMBVĐ', 'Thái Âm': 'VĐHHHHHĐVMMM',
  'Tham Lang': 'HMĐHVHHMĐHVH', 'Cự Môn': 'VHVMHHVHĐMHĐ', 'Thiên Tướng': 'VĐMHVĐVĐMHVĐ', 'Thiên Lương': 'VĐVVMHMĐVHMH',
  'Thất Sát': 'MĐMHHVMĐMHHV', 'Phá Quân': 'MVHHĐHMVHHĐH',
  'Kình Dương': 'HĐHHĐHHĐHHĐH', 'Đà La': 'HĐHHĐHHĐHHĐH', 'Địa Không': 'HHĐHHĐHHĐHHĐ', 'Địa Kiếp': 'HHĐHHĐHHĐHHĐ',
  'Hỏa Tinh': 'HHĐĐĐĐĐHHHHH', 'Linh Tinh': 'HHĐĐĐĐĐHHHHH', 'Văn Xương': 'ĐMHĐĐMHĐĐMHĐ', 'Văn Khúc': 'ĐMHĐĐMHVĐMHV',
  'Lộc Tồn': 'Đ.MM.ĐM.BB.Đ', 'Thiên Mã': 'HHĐHHĐHHHHHH',
  'Hóa Lộc': 'BVĐĐVĐBĐĐĐVĐ', 'Hóa Quyền': 'BVĐVĐĐĐĐBBVĐ', 'Hóa Khoa': 'ĐVĐĐVĐĐĐĐĐVĐ', 'Hóa Kỵ': 'HBHHBHHBHHBH',
  'Đại Hao': 'HHĐĐHHHHĐĐHH', 'Tiểu Hao': 'HHĐĐHHHHĐĐHH', 'Thiên Hình': 'HHĐĐHHHHĐĐHH', 'Thiên Diêu': 'HHĐĐHHHHHĐĐH',
  'Thiên Khốc': 'ĐĐHĐHHĐĐHĐHH', 'Thiên Hư': 'ĐĐHĐHHĐĐHĐHH', 'Tang Môn': 'HHĐĐHHHHĐĐHH', 'Bạch Hổ': 'HHĐĐHHHHĐĐHH',
}
const ELEMENTS = ['Kim', 'Thủy', 'Mộc', 'Hỏa', 'Thổ'] // each feeds the next (sinh) and overcomes the one after (khắc)
function relation(menh: string, cuc: string) {
  const a = ELEMENTS.indexOf(menh), c = ELEMENTS.indexOf(cuc)
  return a === c ? 'Mệnh Cục bình hòa' : (a + 1) % 5 === c ? 'Mệnh sinh Cục' : (c + 1) % 5 === a ? 'Cục sinh Mệnh' : (a + 2) % 5 === c ? 'Mệnh khắc Cục' : 'Cục khắc Mệnh'
}
export interface TuVi {
  lunar: { day: number; month: number; year: number; leap: boolean }
  yearStem: number; yearBranch: number; hour: number; gender: Gender
  /** Dương Nam / Âm Nữ go forward round the chart; Âm Nam / Dương Nữ backward */
  forward: boolean
  menh: number; than: number; napAm: string; cuc: number; cucName: string; menhChu: string; thanChu: string
  /** the year's yin/yang against the Mệnh palace's; the Mệnh's element (nạp âm) against the Cục's */
  amDuong: string; menhCuc: string
  tuan: number[]; triet: number[]; view: number
  /** by branch, Tý first */
  palaces: Palace[]
}

/** A birth (local Vietnamese time, UTC+7) → the chart. The hour's branch: 23:00–00:59 is Tý, 01:00–02:59 Sửu, … */
export function tuvi(y: number, mo: number, d: number, hh: number, gender: Gender, o: TuViOptions = {}): TuVi {
  ;[y, mo, d] = tuviDay(y, mo, d, hh, o)
  const l = toLunar(d, mo, y), h = Math.floor((hh + 1) / 2) % 12
  const month = l.leap && o.leap === 'next' ? l.month % 12 + 1 : l.month, day = l.day
  const ys = (l.year + 6) % 10, yb = (l.year + 8) % 12, yang = ys % 2 === 0
  const forward = yang === (gender === 'male'), dir = forward ? 1 : -1
  const at = new Map<number, string[]>(), put = (name: string, b: number) => { b = m12(b); at.set(b, [...(at.get(b) ?? []), name]) }

  const menh = m12(2 + month - 1 - h), than = m12(2 + month - 1 + h)
  const stemOf = (b: number) => ((ys % 5) * 2 + 2 + m12(b - 2)) % 10 // ngũ hổ độn: the stem of Dần follows the year's
  const na = napAm(stemOf(menh), menh), [cuc, cucName] = CUC[na.split(' ').pop()!]

  // Tử Vi: from the day and the Cục (the day topped up to a multiple of the Cục; an odd top-up steps back, an even one on)
  let k = 0
  while ((day + k) % cuc) k++
  const tv = m12(2 + (day + k) / cuc - 1 + (k % 2 ? -k : k))
  ;[[0, 'Tử Vi'], [-1, 'Thiên Cơ'], [-3, 'Thái Dương'], [-4, 'Vũ Khúc'], [-5, 'Thiên Đồng'], [-8, 'Liêm Trinh']].forEach(([n, s]) => put(s as string, tv + (n as number)))
  const tp = m12(4 - tv)
  ;[[0, 'Thiên Phủ'], [1, 'Thái Âm'], [2, 'Tham Lang'], [3, 'Cự Môn'], [4, 'Thiên Tướng'], [5, 'Thiên Lương'], [6, 'Thất Sát'], [10, 'Phá Quân']].forEach(([n, s]) => put(s as string, tp + (n as number)))

  // by the year's stem
  const loc = LOC_TON[ys]
  put('Lộc Tồn', loc); put('Kình Dương', loc + 1); put('Đà La', loc - 1)
  put('Quốc Ấn', loc + 8); put('Đường Phù', loc + 5)
  BAC_SY.forEach((s, i) => put(s, loc + dir * i))
  put('Thiên Khôi', KHOI_VIET[ys][0]); put('Thiên Việt', KHOI_VIET[ys][1])
  put('Thiên Quan', THIEN_QUAN[ys]); put('Thiên Phúc', THIEN_PHUC[ys]); put('Lưu Hà', LUU_HA[ys]); put('Thiên Trù', THIEN_TRU[ys]); put('LN Văn Tinh', VAN_TINH[ys])

  // by the year's branch
  THAI_TUE.forEach((s, i) => put(s, yb + i))
  const t = triad(yb)
  put('Thiên Mã', THIEN_MA[t]); put('Đào Hoa', DAO_HOA[t]); put('Hoa Cái', HOA_CAI[t]); put('Kiếp Sát', KIEP_SAT[t])
  put('Thiên Khốc', 6 - yb); put('Thiên Hư', 6 + yb)
  put('Long Trì', 4 + yb); put('Phượng Các', 10 - yb); put('Giải Thần', 10 - yb)
  put('Hồng Loan', 3 - yb); put('Thiên Hỉ', 9 - yb)
  put('Thiên Đức', 9 + yb); put('Nguyệt Đức', 5 + yb)
  put('Thiên Không', yb + 1)
  const g = Math.floor(m12(yb + 1) / 3) // Hợi Tý Sửu, Dần Mão Thìn, Tỵ Ngọ Mùi, Thân Dậu Tuất
  put('Cô Thần', [2, 5, 8, 11][g]); put('Quả Tú', [10, 1, 4, 7][g])
  put('Phá Toái', [5, 1, 9][yb % 3])
  put('Thiên Tài', menh + yb); put('Thiên Thọ', than + yb)

  // by month and hour
  const ta = 4 + month - 1, huu = 10 - (month - 1), xuong = 10 - h, khuc = 4 + h
  put('Tả Phụ', ta); put('Hữu Bật', huu); put('Văn Xương', xuong); put('Văn Khúc', khuc)
  put('Tam Thai', ta + day - 1); put('Bát Tọa', huu - (day - 1)); put('Ân Quang', xuong + day - 2); put('Thiên Quý', khuc - (day - 2))
  put('Thiên Hình', 9 + month - 1); put('Thiên Diêu', 1 + month - 1); put('Thiên Y', 1 + month - 1)
  put('Thiên Giải', 8 + month - 1); put('Địa Giải', 7 + month - 1)
  put('Thai Phụ', 6 + h); put('Phong Cáo', 2 + h)
  put('Địa Kiếp', 11 + h); put('Địa Không', 11 - h)
  put('Đẩu Quân', yb - (month - 1) + h)
  const [hoa, linh] = HOA_LINH[t]
  put('Hỏa Tinh', hoa + dir * h); put('Linh Tinh', linh - dir * h)
  put('Thiên La', 4); put('Địa Võng', 10)
  put('Thiên Thương', menh + 5); put('Thiên Sứ', menh + 7)

  // Tứ Hóa: on the star it transforms
  const star = (s: string) => [...at].find(([, v]) => v.includes(s))![0]
  const hoas = tuHoa(ys, o)
  const HOA = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']
  HOA.forEach((s, i) => put(s, star(hoas[i])))

  // the year viewed: its annual (lưu) stars, by its own stem and branch
  const view = o.view ?? new Date().getFullYear(), vs = (view + 6) % 10, vb = (view + 8) % 12
  const ann = new Map<number, string[]>(), putA = (name: string, b: number) => { b = m12(b); ann.set(b, [...(ann.get(b) ?? []), name]) }
  putA('Thái Tuế', vb); putA('Tang Môn', vb + 2); putA('Bạch Hổ', vb + 8); putA('Thiên Khốc', 6 - vb); putA('Thiên Hư', 6 + vb)
  putA('Lộc Tồn', LOC_TON[vs]); putA('Kình Dương', LOC_TON[vs] + 1); putA('Đà La', LOC_TON[vs] - 1); putA('Thiên Mã', THIEN_MA[triad(vb)])
  putA('Đẩu Quân', vb - (month - 1) + h)
  const vhoas = tuHoa(vs, o)
  HOA.forEach((s, i) => putA(s, star(vhoas[i])))
  // tiểu hạn: the birth year's palace by triad (Tuất, Mùi, Thìn, Sửu), then a year a palace, forward for men, back for women;
  // the lưu months: from the viewed year's palace back to the birth month, on to the birth hour, is month 1
  const tStart = [10, 7, 4, 1][t], tDir = gender === 'male' ? 1 : -1
  const month1 = tStart + tDir * (vb - yb) - (month - 1) + h

  // Tràng Sinh starts at Thân for Thủy and Thổ, Hợi for Mộc, Tỵ for Kim, Dần for Hỏa
  const start = ({ 2: 8, 3: 11, 4: 5, 5: 8, 6: 2 } as Record<number, number>)[cuc]
  const tuanStart = m12(yb - ys) // the branch that went with this decade's Giáp
  const palaces = CHI.map((_, b): Palace => {
    return {
      branch: b, stem: stemOf(b), name: PALACES[m12(b - menh)], stage: TRANG_SINH[m12((b - start) * dir)], decade: cuc + 10 * m12((b - menh) * dir),
      stars: (at.get(b) ?? []).map((name) => { const r = BRIGHT[name]?.[b]; return r && r !== '.' ? { name, bright: r as Brightness } : { name } }),
      year: m12(yb + (b - tStart) * tDir), month: m12(b - month1) + 1, annual: ann.get(b) ?? [],
    }
  })
  return {
    lunar: { day, month: l.month, year: l.year, leap: l.leap }, yearStem: ys, yearBranch: yb, hour: h, gender, forward,
    menh, than, napAm: napAm(ys, yb), cuc, cucName, menhChu: MENH_CHU[menh], thanChu: THAN_CHU[yb % 6],
    amDuong: yang === (menh % 2 === 0) ? 'Âm Dương thuận lý' : 'Âm Dương nghịch lý', menhCuc: relation(napAm(ys, yb).split(' ').pop()!, na.split(' ').pop()!),
    tuan: [m12(tuanStart - 2), m12(tuanStart - 1)], triet: TRIET[ys % 5], view, palaces,
  }
}
export const stemBranch = (s: number, b: number) => `${CAN[s]} ${CHI[b]}`
/** Each star's element (ngũ hành), for its colour; Tham Lang, Thiên Lương, Hóa Quyền and Hóa Khoa as Lyso colours them. */
export const ELEMENT: Record<string, string> = Object.fromEntries(Object.entries({
  Kim: 'Thai Phụ, Vũ Khúc, Đà La, Kình Dương, Tử Phù, Văn Xương, Thất Sát, Bạch Hổ, Hoa Cái, Tấu Thư, Trực Phù',
  Mộc: 'Đào Hoa, Tham Lang, Tang Môn, Ân Quang, Thiên Cơ, Hóa Lộc, Hóa Quyền, Hóa Khoa, Tướng Quân, Đường Phù, Tam Thai, Giải Thần',
  Thủy: 'Thiên Đồng, Thái Âm, Thiên Không, Hóa Kỵ, Cự Môn, Thiếu Âm, Thiên Tướng, Bác Sỹ, Long Trì, Hồng Loan, Bát Tọa, Thanh Long, Thiên Hư, Long Đức, Thiên Khốc, Thiên Diêu, Thiên Y, Phá Quân, Lưu Hà, Thiên Hỉ, Văn Khúc, Thiên Sứ',
  Hỏa: 'Đại Hao, Thiên Khôi, Thiếu Dương, Phục Binh, Thái Dương, Quan Phủ, Quan Phù, Thiên Giải, Hỏa Tinh, Lực Sĩ, Thiên Quan, Nguyệt Đức, Thiên Hình, Linh Tinh, Tuế Phá, Thiên Mã, Địa Kiếp, Địa Không, Tiểu Hao, LN Văn Tinh, Thiên Việt, Thiên Phúc, Kiếp Sát, Thiên Đức, Liêm Trinh, Phi Liêm, Điếu Khách, Phá Toái, Hỉ Thần, Đẩu Quân, Thái Tuế',
  Thổ: 'Thiên Quý, Cô Thần, Thiên Tài, Thiên Thọ, Địa Giải, Lộc Tồn, Hữu Bật, Thiên Lương, Thiên La, Tử Vi, Thiên Trù, Phúc Đức, Phong Cáo, Thiên Thương, Quả Tú, Địa Võng, Thiên Phủ, Quốc Ấn, Bệnh Phù, Phượng Các, Tả Phụ',
}).flatMap(([e, s]) => s.split(', ').map((n) => [n, e])))
/** The malefic (hung) stars: a chart lists them in the right-hand column, the rest on the left, as Lyso does. */
export const HUNG = new Set(('Đà La, Kình Dương, Tử Phù, Bạch Hổ, Hoa Cái, Tang Môn, Thiên Không, Hóa Kỵ, Thiên Hư, Thiên Khốc, Thiên Diêu, Lưu Hà, Thiên Sứ, Đại Hao, '
  + 'Phục Binh, Quan Phủ, Quan Phù, Hỏa Tinh, Thiên Hình, Linh Tinh, Tuế Phá, Địa Kiếp, Địa Không, Tiểu Hao, Kiếp Sát, Điếu Khách, Phá Toái, Thái Tuế, '
  + 'Cô Thần, Thiên La, Thiên Thương, Quả Tú, Địa Võng, Bệnh Phù, Đẩu Quân, Trực Phù, Phi Liêm').split(', '))
