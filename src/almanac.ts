// The day almanac of Vietnamese calendars (lịch vạn niên): whether a day is hoàng đạo or hắc đạo and which of the twelve
// spirits rules it, its good hours, its Trực (the twelve officers), the age it clashes with, Tam Nương and Nguyệt Kỵ days,
// and how a day meets a person's year of birth. Branches are indexed Tý 0 … Hợi 11, as CHI in lunar.ts.
import { jdFromDate, sunLongitude, toLunar, CHI } from './lunar.ts'

type T = [string, string]
/** The twelve spirits (thần) in their order; six are hoàng đạo (good). */
export const SPIRITS: { name: T; good: boolean }[] = [
  { name: ['Thanh Long', 'Green Dragon'], good: true }, { name: ['Minh Đường', 'Bright Hall'], good: true }, { name: ['Thiên Hình', 'Heavenly Punishment'], good: false },
  { name: ['Chu Tước', 'Vermilion Bird'], good: false }, { name: ['Kim Quỹ', 'Golden Coffer'], good: true }, { name: ['Kim Đường', 'Golden Hall'], good: true },
  { name: ['Bạch Hổ', 'White Tiger'], good: false }, { name: ['Ngọc Đường', 'Jade Hall'], good: true }, { name: ['Thiên Lao', 'Heavenly Prison'], good: false },
  { name: ['Huyền Vũ', 'Black Tortoise'], good: false }, { name: ['Tư Mệnh', 'Life Keeper'], good: true }, { name: ['Câu Trận', 'Hooked Array'], good: false },
]
/** Where Thanh Long starts, by the ruling branch: "Dần Thân gia Tý, Mão Dậu gia Dần, Thìn Tuất gia Thìn, Tỵ Hợi gia Ngọ, Tý Ngọ gia Thân, Sửu Mùi gia Tuất". */
const start = (b: number) => (((b - 2 + 12) % 6) * 2)
/** The spirit ruling a branch (a day's or an hour's) under a ruling branch (the month's or the day's). */
const spirit = (ruler: number, b: number) => (b - start(ruler) + 12) % 12

/** The twelve officers (Trực), with what each is traditionally good or bad for. */
export const TRUC: { name: T; rate: 'good' | 'mixed' | 'bad'; note: T }[] = [
  { name: ['Kiến', 'Establish'], rate: 'mixed', note: ['tốt cho xuất hành, gặp gỡ, nhậm chức; kỵ động thổ, đào đất', 'good for setting out, meetings, taking up a post; avoid breaking ground'] },
  { name: ['Trừ', 'Remove'], rate: 'good', note: ['tốt cho dọn dẹp, chữa bệnh, bỏ thói quen cũ; kỵ cưới hỏi, đi xa', 'good for clearing out, treatment, dropping old habits; avoid weddings, long trips'] },
  { name: ['Mãn', 'Full'], rate: 'good', note: ['tốt cho cầu tài, mở kho, tiệc tùng; kỵ kiện tụng, nhậm chức', 'good for seeking wealth, stocking up, gatherings; avoid lawsuits'] },
  { name: ['Bình', 'Balance'], rate: 'good', note: ['tốt cho việc thường ngày, sửa sang, giao thương', 'good for ordinary business, repairs, trade'] },
  { name: ['Định', 'Stable'], rate: 'good', note: ['tốt cho cưới hỏi, ký kết, nhập học, mua bán; kỵ kiện tụng, đi xa', 'good for weddings, signing, starting school, buying and selling; avoid lawsuits, long trips'] },
  { name: ['Chấp', 'Initiate'], rate: 'mixed', note: ['tốt cho xây dựng, trồng trọt, thuê người; kỵ xuất tiền, dọn nhà', 'good for building, planting, hiring; avoid paying out, moving house'] },
  { name: ['Phá', 'Destruction'], rate: 'bad', note: ['ngày xấu cho việc lớn; chỉ hợp phá dỡ, chữa bệnh', 'a bad day for big things; only for demolition or treatment'] },
  { name: ['Nguy', 'Danger'], rate: 'bad', note: ['nên thận trọng, tránh việc mạo hiểm, leo cao, đi thuyền', 'take care; avoid risks, heights, boats'] },
  { name: ['Thành', 'Success'], rate: 'good', note: ['tốt cho hầu hết mọi việc: khai trương, cưới hỏi, nhập học, dọn nhà; kỵ kiện tụng', 'good for most things: openings, weddings, starting school, moving; avoid lawsuits'] },
  { name: ['Thu', 'Receive'], rate: 'mixed', note: ['tốt cho thu tiền, thu hoạch, nhập kho; kỵ khai trương, an táng, đi xa', 'good for collecting money, harvest, storing; avoid openings, burials, long trips'] },
  { name: ['Khai', 'Open'], rate: 'good', note: ['tốt cho khai trương, nhập học, xuất hành, cưới hỏi; kỵ an táng, động thổ', 'good for openings, starting school, setting out, weddings; avoid burials, breaking ground'] },
  { name: ['Bế', 'Close'], rate: 'bad', note: ['ngày đóng lại, không hợp việc mới; chỉ hợp đắp đê, lấp hố, cất giữ', 'a closing day, not for new things; only for filling, damming, putting away'] },
]
/** The hour a branch covers, Tý 23:00–01:00 and so on. */
export const hourSpan = (b: number) => { const h = (b * 2 + 23) % 24; return `${String(h).padStart(2, '0')}–${String((h + 2) % 24).padStart(2, '0')}` }

/** The branch of the solar-term month in force by the end of a day (Dần from Lập xuân, 315°): the Trực moves with the
 *  terms, so the day a term begins repeats the day before's Trực. */
const termMonthBranch = (jd: number) => (Math.floor(((sunLongitude(jd + 0.5 - 7 / 24) + 45) % 360) / 30) + 2) % 12

export type Almanac = {
  dayBranch: number
  /** the day's ruling spirit (by the lunar month, as Vietnamese calendars reckon it) */
  spirit: number; good: boolean
  truc: number
  /** the six good hours, as branches, in the order of the day */
  goodHours: number[]
  /** the branch whose years clash with the day (lục xung) */
  clash: number
  tamNuong: boolean; nguyetKy: boolean
}
/** The almanac of a civil day in Vietnam. */
export function almanac(y: number, m: number, d: number): Almanac {
  const jd = jdFromDate(d, m, y), l = toLunar(d, m, y), dayBranch = (jd + 1) % 12, monthBranch = (l.month + 1) % 12
  const sp = spirit(monthBranch, dayBranch)
  return {
    dayBranch, spirit: sp, good: SPIRITS[sp].good, truc: (dayBranch - termMonthBranch(jd) + 12) % 12,
    goodHours: Array.from({ length: 12 }, (_, h) => h).filter((h) => SPIRITS[spirit(dayBranch, h)].good),
    clash: (dayBranch + 6) % 12, tamNuong: [3, 7, 13, 18, 22, 27].includes(l.day), nguyetKy: [5, 14, 23].includes(l.day),
  }
}
/** The branch of the hour now in Vietnam (Tý from 23:00). */
export const hourBranchNow = (now = new Date()) => Math.floor(((now.getUTCHours() + 7 + 1) % 24) / 2)
/** The branch of the lunar year someone was born in (before Tết it's still the old year). */
export function birthBranch(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return (toLunar(d, m, y).year + 8) % 12
}
/** How a day's branch meets a birth year's: clash (lục xung), the three harmony (tam hợp), the six harmony (lục hợp), or neither. */
export function meet(birth: number, day: number): 'clash' | 'trine' | 'pair' | 'same' | 'none' {
  if ((birth - day + 12) % 12 === 6) return 'clash'
  if (birth === day) return 'same'
  if ((birth + day) % 12 === 1) return 'pair'
  if (birth % 4 === day % 4) return 'trine'
  return 'none'
}
export const branchName = (b: number) => CHI[b]

/** Nhị thập bát tú: the 28 lunar mansions, one a day in an unbroken cycle, each bound to a day of the week (Giác, a Mộc
 *  mansion, always on a Thursday). The cycle's place from five dates on xemlicham.com (1985-11-17 and 1990-07-22 Hư,
 *  2018-06-19 Thất, 2024-01-27 Vị, 2029-05-15 Chủy), which agree with each other and with the weekdays. Each is also a real
 *  asterism; `where` is the constellation (IAU) it lies in. */
export const MANSIONS: { name: string; full: string; where: [string, string] }[] = ([
  ['Giác', 'Giác Mộc Giao', 'Virgo', 'Xử Nữ'], ['Cang', 'Cang Kim Long', 'Virgo', 'Xử Nữ'], ['Đê', 'Đê Thổ Lạc', 'Libra', 'Thiên Bình'], ['Phòng', 'Phòng Nhật Thố', 'Scorpius', 'Bọ Cạp'],
  ['Tâm', 'Tâm Nguyệt Hồ', 'Scorpius', 'Bọ Cạp'], ['Vĩ', 'Vĩ Hỏa Hổ', 'Scorpius', 'Bọ Cạp'], ['Cơ', 'Cơ Thủy Báo', 'Sagittarius', 'Nhân Mã'], ['Đẩu', 'Đẩu Mộc Giải', 'Sagittarius', 'Nhân Mã'],
  ['Ngưu', 'Ngưu Kim Ngưu', 'Capricornus', 'Ma Kết'], ['Nữ', 'Nữ Thổ Bức', 'Aquarius', 'Bảo Bình'], ['Hư', 'Hư Nhật Thử', 'Aquarius', 'Bảo Bình'], ['Nguy', 'Nguy Nguyệt Yến', 'Aquarius and Pegasus', 'Bảo Bình và Phi Mã'],
  ['Thất', 'Thất Hỏa Trư', 'Pegasus', 'Phi Mã'], ['Bích', 'Bích Thủy Du', 'Pegasus and Andromeda', 'Phi Mã và Tiên Nữ'], ['Khuê', 'Khuê Mộc Lang', 'Andromeda and Pisces', 'Tiên Nữ và Song Ngư'], ['Lâu', 'Lâu Kim Cẩu', 'Aries', 'Bạch Dương'],
  ['Vị', 'Vị Thổ Trĩ', 'Aries', 'Bạch Dương'], ['Mão', 'Mão Nhật Kê', 'Taurus (the Pleiades)', 'Kim Ngưu (cụm Tua Rua)'], ['Tất', 'Tất Nguyệt Ô', 'Taurus (the Hyades)', 'Kim Ngưu (cụm Hyades)'], ['Chủy', 'Chủy Hỏa Hầu', 'Orion', 'Lạp Hộ'],
  ['Sâm', 'Sâm Thủy Viên', 'Orion', 'Lạp Hộ'], ['Tỉnh', 'Tỉnh Mộc Hãn', 'Gemini', 'Song Tử'], ['Quỷ', 'Quỷ Kim Dương', 'Cancer', 'Cự Giải'], ['Liễu', 'Liễu Thổ Chướng', 'Hydra', 'Trường Xà'],
  ['Tinh', 'Tinh Nhật Mã', 'Hydra', 'Trường Xà'], ['Trương', 'Trương Nguyệt Lộc', 'Hydra', 'Trường Xà'], ['Dực', 'Dực Hỏa Xà', 'Crater', 'Cự Tước'], ['Chẩn', 'Chẩn Thủy Dẫn', 'Corvus', 'Ô Nha'],
] as const).map(([name, full, en, vi]) => ({ name, full, where: [en, vi] }))
/** The mansion of a civil day. */
export const mansion = (y: number, m: number, d: number) => MANSIONS[((Date.UTC(y, m - 1, d) / 864e5 + 7) % 28 + 28) % 28]
