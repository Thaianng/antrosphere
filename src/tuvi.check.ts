// Run: node src/tuvi.check.ts — the Tử Vi engine against three charts from lyso.vn, star by star. Transcribed by hand from
// the images: per palace its name, Tràng Sinh stage, decade, stars with their brightness letter where Lyso prints one
// (M miếu, V vượng, Đ đắc, B bình, H hãm), the tiểu hạn year, the lưu month and the annual (lưu, "L.") stars of the year viewed.
import { DECK, SPREADS, draw as drawTarot, tarotFacts, tarotRequest } from './tarot.ts'
import { askRequest, cleanQuestion, MAX_QUESTION } from './ask.ts'
import { hexagrams, hexName, maiHoa, maiHoaMoment, tossCoins, coinLine, focus, theDung, ichingFacts, ichingRequest, type Line } from './iching.ts'
import { HEX_TEXT } from './iching-text.ts'
import { couple, cungPhi, duNien, cleanCouple, coupleFacts, coupleRequest, signName } from './couple.ts'
import { lifePath, plain, nameNumbers, personalYear, personalMonth, numerology, numerologyTraces, PATH, cleanNumerology, numerologyFacts, numerologyRequest } from './numerology.ts'
import { dailyNote, cleanDaily, dailyFacts, dailyRequest } from './daily.ts'
import { cardOfDay, drawnName } from './tarot.ts'
import { pushEndpoint, sendPush } from '../worker/push.ts'
import { almanac, hourBranchNow, birthBranch, meet, SPIRITS, hourSpan } from './almanac.ts'
import assert from 'node:assert'
import { tetYear, tetDay, outings, firstGuests, DIRECTION_BEARINGS } from './tet.ts'
import { PURPOSES, scanDays } from './pick-days.ts'
import { skyPosition, skyTrack } from './star-map-machine.ts'
import { altAz } from './tonight.ts'
import { tuvi, MAJOR, toVietnamTime, fromRange, HOUR_RANGES, palaceRelations, type Gender } from './tuvi.ts'
import { basic, TEXTS } from './tuvi-basic.ts'
import { CHI, toLunar, fromLunar } from './lunar.ts'
import { tuviChart, tuviFacts, cleanChoices } from './tuvi-reading.ts'
import { cleanReading } from '../worker/index.ts'
import { patterns } from './tuvi-patterns.ts'
import { saoChieuMenh, tamTai, kimLau, hoangOc } from './tuvi-han.ts'
import { GOLDEN, snapshot } from '../scripts/tuvi-golden.ts'
import golden from './tuvi.golden.json' with { type: 'json' }

type Fixture = { name: string; birth: [number, number, number, number, Gender]; view: number; menh: string; than: string; cuc: string; menhChu: string; thanChu: string
  napAm: string; amDuong: string; menhCuc: string; thanCu: string; tuan: string; triet: string
  palaces: Record<string, [palace: string, stage: string, decade: number, stars: string, year: string, month: number, annual: string]> }
const FIXTURES: Fixture[] = [
  {
    name: 'Mai Anh Ngọc (SGOVCP7Z) · 17/10/1995 12:30 nữ · 24/8 nhuận Ất Hợi', birth: [1995, 10, 17, 12, 'female'], view: 2024,
    menh: 'Mão', than: 'Mão', cuc: 'Thổ Ngũ Cục', menhChu: 'Văn Khúc', thanChu: 'Thiên Cơ', tuan: 'Thân Dậu', triet: 'Ngọ Mùi',
    napAm: 'Sơn Đầu Hỏa', amDuong: 'Âm Dương thuận lý', menhCuc: 'Mệnh sinh Cục', thanCu: 'Mệnh',
    palaces: {
      Tỵ: ['Phúc Đức', 'Tuyệt', 25, 'Tử Vi M, Thất Sát V, Hóa Khoa Đ, Thiên Mã Đ, Thanh Long, Địa Không Đ, Địa Kiếp Đ, Thiên Hư H, Tuế Phá', 'Mùi', 11, ''],
      Ngọ: ['Điền Trạch', 'Thai', 35, 'Thiên Trù, LN Văn Tinh, Long Đức, Tiểu Hao H', 'Ngọ', 12, 'Tang Môn'],
      Mùi: ['Quan Lộc', 'Dưỡng', 45, 'Hoa Cái, Thiên Khốc Đ, Bạch Hổ H, Tướng Quân', 'Tỵ', 1, ''],
      Thân: ['Nô Bộc', 'Trường Sinh', 55, 'Thiên Việt, Đường Phù, Phong Cáo, Thiên Phúc, Thiên Đức, Thiên Y, Phúc Đức, Tấu Thư, Thiên Diêu H, Thiên Thương, Kiếp Sát', 'Thìn', 2, ''],
      Dậu: ['Thiên Di', 'Mộc Dục', 65, 'Liêm Trinh H, Phá Quân H, Phá Toái, Điếu Khách, Phi Liêm', 'Mão', 3, 'Hóa Lộc, Hóa Quyền'],
      Tuất: ['Tật Ách', 'Quan Đới', 75, 'Văn Khúc H, Tam Thai, Thiên Hỉ, Hỉ Thần, Quả Tú, Thiên Sứ, Địa Võng, Đẩu Quân, Lưu Hà, Trực Phù', 'Dần', 4, 'Thiên Hư'],
      Hợi: ['Tài Bạch', 'Lâm Quan', 85, 'Thiên Phủ Đ, Tả Phụ, Phượng Các, Quốc Ấn, Giải Thần, Thái Tuế, Bệnh Phù', 'Sửu', 5, ''],
      Tý: ['Tử Tức', 'Đế Vượng', 95, 'Thiên Đồng V, Thái Âm V, Thiên Khôi, Thiên Quý, Thai Phụ, Đào Hoa, Thiếu Dương, Hóa Kỵ H, Thiên Không, Đại Hao H', 'Tý', 6, 'Bạch Hổ'],
      Sửu: ['Phu Thê', 'Suy', 105, 'Vũ Khúc M, Tham Lang M, Tang Môn H, Phục Binh', 'Hợi', 7, 'Hóa Khoa, Đà La'],
      Dần: ['Huynh Đệ', 'Bệnh', 115, 'Thái Dương V, Cự Môn V, Ân Quang, Thiên Tài, Thiên Thọ, Địa Giải, Thiếu Âm, Đà La H, Cô Thần, Quan Phủ', 'Tuất', 8, 'Lộc Tồn, Thiên Mã, Thiên Khốc, Hóa Kỵ'],
      Mão: ['Mệnh', 'Tử', 5, 'Thiên Tướng H, Hữu Bật, Long Trì, Thiên Giải, Bác Sỹ, Lộc Tồn M, Hỏa Tinh Đ, Quan Phù', 'Dậu', 9, 'Kình Dương, Đẩu Quân'],
      Thìn: ['Phụ Mẫu', 'Mộ', 15, 'Thiên Cơ M, Thiên Lương M, Văn Xương Đ, Hóa Lộc V, Hóa Quyền Đ, Bát Tọa, Hồng Loan, Thiên Quan, Nguyệt Đức, Lực Sĩ, Kình Dương Đ, Linh Tinh Đ, Thiên Hình H, Thiên La, Tử Phù', 'Thân', 10, 'Thái Tuế'],
    },
  },
  {
    name: 'Trang Nhung · 24/7/1994 02:05 nữ · 16/6 Giáp Tuất', birth: [1994, 7, 24, 2, 'female'], view: 2024,
    menh: 'Ngọ', than: 'Thân', cuc: 'Thổ Ngũ Cục', menhChu: 'Phá Quân', thanChu: 'Văn Xương', tuan: 'Thân Dậu', triet: 'Thân Dậu',
    napAm: 'Sơn Đầu Hỏa', amDuong: 'Âm Dương thuận lý', menhCuc: 'Mệnh sinh Cục', thanCu: 'Phúc Đức',
    palaces: {
      Tỵ: ['Huynh Đệ', 'Lâm Quan', 15, 'Vũ Khúc H, Phá Quân H, Văn Khúc M, Hữu Bật, Hóa Quyền Đ, Hóa Khoa Đ, Hồng Loan, Thiên Trù, LN Văn Tinh, Long Đức, Đại Hao H', 'Dậu', 12, 'Hóa Quyền, Hóa Khoa'],
      Ngọ: ['Mệnh', 'Quan Đới', 5, 'Thái Dương M, Thiên Thọ, Thiên Y, Hóa Kỵ H, Thiên Diêu H, Đẩu Quân, Bạch Hổ H, Bệnh Phù', 'Thân', 1, 'Tang Môn, Hóa Kỵ'],
      Mùi: ['Phụ Mẫu', 'Mộc Dục', 115, 'Thiên Phủ Đ, Thiên Việt, Đường Phù, Thai Phụ, Thiên Quan, Thiên Đức, Phúc Đức, Hỉ Thần, Quả Tú', 'Mùi', 2, ''],
      Thân: ['Phúc Đức', 'Trường Sinh', 105, 'Thiên Cơ V, Thái Âm V, Thiên Mã H, Thiên Khốc H, Điếu Khách, Phi Liêm', 'Ngọ', 3, ''],
      Dậu: ['Điền Trạch', 'Dưỡng', 95, 'Tử Vi B, Tham Lang H, Văn Xương M, Tả Phụ, Thiên Phúc, Tấu Thư, Lưu Hà, Trực Phù', 'Tỵ', 4, ''],
      Tuất: ['Quan Lộc', 'Thai', 85, 'Cự Môn H, Quốc Ấn, Hoa Cái, Địa Không H, Địa Võng, Thái Tuế, Tướng Quân', 'Thìn', 5, 'Thiên Hư'],
      Hợi: ['Nô Bộc', 'Tuyệt', 75, 'Thiên Tướng Đ, Ân Quang, Thiên Hỉ, Thiếu Dương, Cô Thần, Thiên Thương, Thiên Không, Kiếp Sát, Tiểu Hao H', 'Mão', 6, ''],
      Tý: ['Thiên Di', 'Mộ', 65, 'Thiên Lương V, Tam Thai, Phượng Các, Địa Giải, Giải Thần, Thanh Long, Hỏa Tinh H, Địa Kiếp H, Tang Môn H', 'Dần', 7, 'Bạch Hổ, Đẩu Quân'],
      Sửu: ['Tật Ách', 'Tử', 55, 'Liêm Trinh Đ, Thất Sát Đ, Hóa Lộc V, Thiên Khôi, Thiên Giải, Thiếu Âm, Lực Sĩ, Đà La Đ, Thiên Sứ, Phá Toái', 'Sửu', 8, 'Đà La, Hóa Lộc'],
      Dần: ['Tài Bạch', 'Bệnh', 45, 'Lộc Tồn M, Bát Tọa, Long Trì, Bác Sỹ, Thiên Hình Đ, Quan Phù', 'Tý', 9, 'Lộc Tồn, Thiên Mã, Thiên Khốc'],
      Mão: ['Tử Tức', 'Suy', 35, 'Thiên Quý, Phong Cáo, Đào Hoa, Nguyệt Đức, Kình Dương H, Tử Phù, Quan Phủ', 'Hợi', 10, 'Kình Dương'],
      Thìn: ['Phu Thê', 'Đế Vượng', 25, 'Thiên Đồng H, Thiên Tài, Linh Tinh Đ, Thiên Hư H, Thiên La, Tuế Phá, Phục Binh', 'Tuất', 11, 'Thái Tuế'],
    },
  },
  {
    name: 'thuha22 · 28/6/1987 08:30 nam · 3/6 Đinh Mão', birth: [1987, 6, 28, 8, 'male'], view: 2026,
    menh: 'Mão', than: 'Hợi', cuc: 'Kim Tứ Cục', menhChu: 'Văn Khúc', thanChu: 'Thiên Đồng', tuan: 'Tuất Hợi', triet: 'Dần Mão',
    napAm: 'Lô Trung Hỏa', amDuong: 'Âm Dương thuận lý', menhCuc: 'Mệnh khắc Cục', thanCu: 'Tài Bạch',
    palaces: {
      Tỵ: ['Phúc Đức', 'Trường Sinh', 104, 'Liêm Trinh H, Tham Lang H, Hữu Bật, Thiên Mã Đ, Thiên Trù, Lực Sĩ, Đà La H, Hỏa Tinh Đ, Cô Thần, Phá Toái, Tang Môn H', 'Mùi', 3, 'Lộc Tồn, Hóa Kỵ, Đẩu Quân'],
      Ngọ: ['Điền Trạch', 'Dưỡng', 94, 'Cự Môn V, Văn Xương H, Lộc Tồn M, Thiên Hỉ, Phong Cáo, Thiên Tài, Thiên Y, Thiếu Âm, Bác Sỹ, Hóa Kỵ H, Thiên Diêu H', 'Thân', 4, 'Kình Dương, Thái Tuế, Hóa Khoa'],
      Mùi: ['Quan Lộc', 'Thai', 84, 'Thiên Tướng Đ, Ân Quang, Thiên Quý, Long Trì, Phượng Các, Giải Thần, Hoa Cái, Kình Dương Đ, Địa Không H, Quan Phù, Quan Phủ', 'Dậu', 5, ''],
      Thân: ['Nô Bộc', 'Tuyệt', 74, 'Thiên Đồng M, Thiên Lương V, Văn Khúc Đ, Hóa Quyền B, Nguyệt Đức, Thiên Thương, Kiếp Sát, Lưu Hà, Tử Phù, Phục Binh', 'Tuất', 6, 'Thiên Mã, Hóa Lộc, Tang Môn'],
      Dậu: ['Thiên Di', 'Mộ', 64, 'Vũ Khúc Đ, Thất Sát H, Tả Phụ, Thiên Việt, LN Văn Tinh, Thiên Hư Đ, Tuế Phá, Đại Hao Đ', 'Hợi', 7, ''],
      Tuất: ['Tật Ách', 'Tử', 54, 'Thái Dương H, Thai Phụ, Long Đức, Thiên Sứ, Địa Võng, Bệnh Phù', 'Tý', 8, ''],
      Hợi: ['Tài Bạch', 'Bệnh', 44, 'Thiên Khôi, Tam Thai, Đường Phù, Thiên Phúc, Hỉ Thần, Bạch Hổ H', 'Sửu', 9, ''],
      Tý: ['Tử Tức', 'Suy', 34, 'Thiên Cơ Đ, Hóa Khoa Đ, Hồng Loan, Địa Giải, Đào Hoa, Thiên Đức, Phúc Đức, Phi Liêm', 'Dần', 10, 'Hóa Quyền, Thiên Khốc, Thiên Hư'],
      Sửu: ['Phu Thê', 'Đế Vượng', 24, 'Tử Vi Đ, Phá Quân V, Thiên Giải, Tấu Thư, Quả Tú, Điếu Khách', 'Mão', 11, ''],
      Dần: ['Huynh Đệ', 'Lâm Quan', 14, 'Quốc Ấn, Thiên Thọ, Thiên Quan, Linh Tinh Đ, Thiên Hình Đ, Đẩu Quân, Trực Phù, Tướng Quân', 'Thìn', 12, 'Bạch Hổ'],
      Mão: ['Mệnh', 'Quan Đới', 4, 'Thiên Phủ B, Bát Tọa, Địa Kiếp H, Thiên Khốc Đ, Thái Tuế, Tiểu Hao Đ', 'Tỵ', 1, ''],
      Thìn: ['Phụ Mẫu', 'Mộc Dục', 114, 'Thái Âm H, Hóa Lộc V, Thiếu Dương, Thanh Long, Thiên La, Thiên Không', 'Ngọ', 2, 'Đà La'],
    },
  },
]

let bad = 0, unrated = 0
const eq = (what: string, got: unknown, want: unknown) => { if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log(`  ✗ ${what}: ${JSON.stringify(got)}, Lyso ${JSON.stringify(want)}`) } }
const sort = (s: string[]) => [...s].sort((a, b) => a.localeCompare(b, 'vi'))
const list = (s: string) => (s ? s.split(', ') : [])
for (const f of FIXTURES) {
  console.log(f.name)
  const c = tuvi(...f.birth, { view: f.view }), n0 = bad
  eq('Mệnh', CHI[c.menh], f.menh); eq('Thân', CHI[c.than], f.than); eq('Cục', c.cucName, f.cuc)
  eq('Mệnh chủ', c.menhChu, f.menhChu); eq('Thân chủ', c.thanChu, f.thanChu)
  eq('nạp âm', c.napAm, f.napAm); eq('âm dương', c.amDuong, f.amDuong); eq('Mệnh–Cục', c.menhCuc, f.menhCuc); eq('Thân cư', c.palaces[c.than].name, f.thanCu)
  eq('Tuần', c.tuan.map((b) => CHI[b]).join(' '), f.tuan); eq('Triệt', sort(c.triet.map((b) => CHI[b])).join(' '), sort(f.triet.split(' ')).join(' '))
  for (const p of c.palaces) {
    const B = CHI[p.branch], [name, stage, decade, stars, year, month, annual] = f.palaces[B]
    eq(`${B} cung`, [p.name, p.stage, p.decade, CHI[p.year], p.month], [name, stage, decade, year, month])
    const want = new Map(list(stars).map((s) => { const m = s.match(/^(.+?)(?: ([MVĐBH]))?$/)!; return [m[1], m[2]] }))
    const got = new Map(p.stars.map((s) => [s.name, s.bright]))
    const missing = [...want.keys()].filter((s) => !got.has(s)), extra = [...got.keys()].filter((s) => !want.has(s))
    if (missing.length || extra.length) { bad++; console.log(`  ✗ ${B}: thiếu ${missing.join(', ') || '–'} · thừa ${extra.join(', ') || '–'}`) }
    for (const [s, b] of want) if (got.has(s)) {
      if (got.get(s) === undefined && b) unrated++ // Lyso rates it, we don't (yet): counted, not failed
      else if (got.get(s) !== b) eq(`${B} ${s}`, got.get(s) ?? '–', b ?? '–')
    }
    eq(`${B} lưu`, sort(p.annual), sort(list(annual)))
  }
  const total = c.palaces.reduce((n, p) => n + p.stars.length + p.annual.length, 0)
  console.log(bad === n0 ? `  ✓ khớp cả ${total} sao (kèm độ sáng), tiểu hạn, lưu tháng` : '')
}
console.log(unrated ? `(${unrated} độ sáng Lyso có ghi mà ta để trống: Hóa Lộc/Quyền/Khoa)` : '')
assert.equal(bad, 0, `${bad} chỗ lệch với Lyso`)

// Any birth 1900–2099: 97 stars, each placed exactly once, 14 annual stars, twelve distinct
// tiểu hạn years and lưu months.
let seed = 7
const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed % n }
for (let i = 0; i < 5000; i++) {
  const y = 1900 + rnd(200), m = 1 + rnd(12), d = 1 + rnd(28), h = rnd(24), c = tuvi(y, m, d, h, rnd(2) ? 'male' : 'female', { view: 1950 + rnd(100), nhamKhoa: rnd(2) ? 'Thiên Phủ' : 'Tả Phụ', canhKhoa: (['Thái Âm', 'Thiên Đồng', 'Thiên Phủ'] as const)[rnd(3)], ty: rnd(2) ? 'same' : 'next', leap: rnd(2) ? 'next' : 'same' })
  const all = c.palaces.flatMap((p) => p.stars.map((s) => s.name)), where = `${y}-${m}-${d} ${h}h`
  assert.equal(all.length, 97, where)
  for (const s of MAJOR) assert.ok(all.includes(s), `${s} ${where}`)
  assert.equal(new Set(all).size, 97, where)
  assert.equal(c.palaces.flatMap((p) => p.annual).length, 14, where)
  assert.equal(new Set(c.palaces.map((p) => p.year)).size, 12, where); assert.equal(new Set(c.palaces.map((p) => p.month)).size, 12, where)
}
console.log('✓ 5000 lá số ngẫu nhiên: đủ sao, không trùng')

// The AI reading: a request comes back as the same chart; the facts hold what the reading must stand on
const rq = { kind: 'tuvi', lang: 'vi', name: 'thuha22', date: '1987-06-28', time: '08:30', gender: 'male', view: 2026 }, rc = cleanReading(rq)
assert(rc && 'kind' in rc.birth && rc.birth.kind === 'tuvi' && rc.birth.gender === 'male' && rc.birth.view === 2026, 'Tử Vi request accepted')
assert(!cleanReading({ ...rq, gender: 'x' }) && !cleanReading({ ...rq, time: '' }) && !cleanReading({ ...rq, view: 2026.5 }) && !cleanReading({ ...rq, date: '1850-01-01' }) && !cleanReading({ ...rq, lang: 'fr' }), 'Tử Vi request rejects')
const tf = tuviFacts(tuviChart(rc.birth as Parameters<typeof tuviChart>[0]))
for (const t of ['Tuổi Đinh Mão, Âm Nam', 'Mệnh (Mão): chính tinh: Thiên Phủ (bình)', 'Thân cư Tài Bạch', 'Hóa Kỵ ở Điền Trạch (Ngọ), cùng cung với Cự Môn (vượng)',
  'Địa Kiếp (hãm) ở Mệnh (Mão)', 'Đại hạn hiện tại (từ 34 đến 43 tuổi): Tử Tức (Tý)', 'Tiểu hạn năm 2026: Phụ Mẫu (Thìn)', 'Lưu Hóa Kỵ ở Phúc Đức (Tỵ)'])
  assert(tf.includes(t), `Tử Vi facts: ${t}`)
assert(!tf.includes('Tật Ách'), 'Tử Vi facts leave out Tật Ách')
assert(tuviFacts(tuviChart({ date: '1995-10-17', time: '12:30', gender: 'female', view: 2024 })).includes('Thân cư Mệnh'), 'Tử Vi facts: Thân cư Mệnh')
console.log('✓ luận giải AI: yêu cầu và dữ liệu gửi mô hình')

// The options where the books disagree: each moves what it should, and only what it names reaches the Worker
const at = (c: ReturnType<typeof tuvi>, s: string) => c.palaces.findIndex((p) => p.stars.some((x) => x.name === s))
const canh = (k?: 'Thái Âm' | 'Thiên Đồng' | 'Thiên Phủ') => tuvi(1990, 3, 15, 5, 'male', { view: 2026, canhKhoa: k })
assert(at(canh(), 'Hóa Khoa') === at(canh(), 'Thái Âm') && at(canh(), 'Hóa Kỵ') === at(canh(), 'Thiên Đồng'), 'Canh: Dương Vũ Âm Đồng')
assert(at(canh('Thiên Đồng'), 'Hóa Khoa') === at(canh(), 'Thiên Đồng') && at(canh('Thiên Đồng'), 'Hóa Kỵ') === at(canh(), 'Thái Âm'), 'Canh: Dương Vũ Đồng Âm')
assert(at(canh('Thiên Phủ'), 'Hóa Khoa') === at(canh(), 'Thiên Phủ') && at(canh('Thiên Phủ'), 'Hóa Kỵ') === at(canh(), 'Thiên Đồng'), 'Canh: Dương Vũ Phủ Đồng')
const late = tuvi(1987, 6, 28, 23, 'male', { view: 2026 }), early = tuvi(1987, 6, 29, 0, 'male', { view: 2026 })
assert(JSON.stringify(late.palaces) === JSON.stringify(early.palaces) && late.lunar.day === early.lunar.day, 'giờ Tý muộn tính sang ngày sau')
assert(tuvi(1987, 6, 28, 23, 'male', { view: 2026, ty: 'same' }).lunar.day === tuvi(1987, 6, 28, 12, 'male').lunar.day, 'giờ Tý muộn giữ ngày cũ')
assert(JSON.stringify(cleanChoices({ canhKhoa: 'Thiên Đồng', ty: 'next', leap: 'x', nhamKhoa: 1, evil: 'y' })) === '{"canhKhoa":"Thiên Đồng"}' && cleanChoices({ ty: 'next' }) === undefined && cleanChoices(null) === undefined, 'options cleaned')
const ro = cleanReading({ ...rq, opts: { ty: 'same' } })
assert(ro && 'kind' in ro.birth && ro.birth.kind === 'tuvi' && ro.birth.opts?.ty === 'same', 'options reach the Worker')
console.log('✓ tùy chọn an sao: Canh, Nhâm, giờ Tý, tháng nhuận')

// Lunar input: every civil day 1900–2099 comes back from its lunar date; days that don't exist are refused
for (let i = 0; i < 3000; i++) {
  const t = new Date(Date.UTC(1900, 0, 1) + Math.floor(Math.random() * 73000) * 864e5), [y, m, d] = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()], l = toLunar(d, m, y)
  assert.deepStrictEqual(fromLunar(l.day, l.month, l.year, l.leap), [y, m, d], `lunar ${l.day}/${l.month}${l.leap ? 'n' : ''}/${l.year}`)
}
assert.deepStrictEqual(fromLunar(25, 8, 1995, true), [1995, 10, 18]) // Mai Anh Ngọc's chart: 1995-10-17 is 24/8 nhuận
assert(fromLunar(1, 8, 1996, true) === null, 'no leap 8 in 1996')
assert([...Array(12)].some((_, i) => fromLunar(30, i + 1, 2026) === null), 'a 29-day month has no 30th')
console.log('✓ nhập âm lịch: 3000 ngày đổi qua lại khớp')

// Cách cục, on the Lyso charts (read off the images): thuha22 has Khôi at Hợi and Việt at Dậu, Không at Mùi and Kiếp in
// Mệnh (Mão), all in its tam phương tứ chính; Mai Anh Ngọc has Lộc Tồn in Mệnh, so Kình and Đà either side
const names = (b: [number, number, number, number, Gender]) => patterns(tuvi(...b, { view: 2026 })).map((p) => p.name).sort().join(', ')
assert.strictEqual(names([1987, 6, 28, 8, 'male']), 'Khôi Việt hội Mệnh, Không Kiếp hội Mệnh')
assert.strictEqual(names([1995, 10, 17, 12, 'female']), 'Kình Đà giáp Mệnh, Tả Hữu hội Mệnh')
assert(tuviFacts(tuvi(1987, 6, 28, 8, 'male', { view: 2026 })).includes('- Khôi Việt hội Mệnh: Thiên Khôi và Thiên Việt đều ở tam phương tứ chính của Mệnh.'), 'patterns in the facts')
// every pattern's palaces hold what it names, on random charts
for (let i = 0; i < 3000; i++) {
  const c = tuvi(1900 + Math.floor(Math.random() * 200), 1 + Math.floor(Math.random() * 12), 1 + Math.floor(Math.random() * 28), Math.floor(Math.random() * 24), Math.random() < 0.5 ? 'male' : 'female', { view: 2026 })
  const tp = [0, 4, 8, 6].map((k) => (c.menh + k) % 12)
  for (const p of patterns(c)) {
    assert(p.at.every((b) => b >= 0 && b < 12), `${p.name}: palaces`)
    if (p.name.endsWith('giáp Mệnh')) assert(p.at.every((b) => (b - c.menh + 12) % 12 === 1 || (c.menh - b + 12) % 12 === 1), `${p.name}: either side`)
    if (p.name.endsWith('hội Mệnh') || p.name.includes('triều viên')) assert(p.at.every((b) => tp.includes(b)), `${p.name}: in tam phương`)
  }
}
console.log('✓ cách cục: 2 lá số Lyso, 3000 lá số ngẫu nhiên')

// Sao chiếu mệnh and the age's taboos, against the almanac tables
assert.deepStrictEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 37].map((a) => saoChieuMenh(a, 'male')), ['La Hầu', 'Thổ Tú', 'Thủy Diệu', 'Thái Bạch', 'Thái Dương', 'Vân Hớn', 'Kế Đô', 'Thái Âm', 'Mộc Đức', 'La Hầu'])
assert.deepStrictEqual([10, 11, 12, 13, 14, 15, 16, 17, 18].map((a) => saoChieuMenh(a, 'female')), ['Kế Đô', 'Vân Hớn', 'Mộc Đức', 'Thái Âm', 'Thổ Tú', 'La Hầu', 'Thái Dương', 'Thái Bạch', 'Thủy Diệu'])
assert.deepStrictEqual([2, 3, 4, 5].map((v) => tamTai(0, v)), [1, 2, 3, 0]) // Tý: Dần Mão Thìn
assert(tamTai(3, 6) === 2 && tamTai(7, 5) === 1 && tamTai(6, 8) === 1 && tamTai(9, 1) === 3, 'tam tai') // Mão in Ngọ, Mùi in Tỵ, Ngọ in Thân, Dậu in Sửu
assert.deepStrictEqual([12, 15, 17, 19, 21, 24, 26, 28, 30].map((a) => !!kimLau(a)), Array(9).fill(true))
assert(!kimLau(20) && !kimLau(22) && kimLau(37) === 'Kim lâu thân', 'kim lâu')
assert.deepStrictEqual([30, 31, 32, 33, 34, 35, 36, 37, 40, 10].map((a) => hoangOc(a)![0]), ['Tam Địa Sát', 'Tứ Tấn Tài', 'Ngũ Thọ Tử', 'Lục Hoang Ốc', 'Nhất Cát', 'Nhì Nghi', 'Tam Địa Sát', 'Tứ Tấn Tài', 'Tứ Tấn Tài', 'Nhất Cát'])
console.log('✓ sao chiếu mệnh, tam tai, kim lâu, hoang ốc')

// lyso-golden-test-suite: 13 more Lyso charts (every stem, both genders, 00:30, 01:49 and 23:05 births), checked by eye
// against their images palace by palace, then kept here (scripts/tuvi-golden.ts) so any change shows
for (const [id, date, h, g, view] of GOLDEN) {
  const [y, m, d] = date.split('-').map(Number)
  assert.deepStrictEqual(snapshot(tuvi(y, m, d, h, g, { view })), (golden as Record<string, unknown>)[id], `golden ${id}`)
}
console.log(`✓ ${GOLDEN.length} lá số lyso-golden-test-suite`)

// Births abroad: clock time and its UTC offset → Vietnam time (atlas-targeted-checks TZ-01…05, worked out with zoneinfo)
for (const [date, time, tz, want] of [['2004-12-28', '21:09', 420, '2004-12-28 21:09'], ['2004-12-28', '00:30', 540, '2004-12-27 22:30'], ['2004-12-28', '21:09', -480, '2004-12-29 12:09'],
  ['2004-01-15', '12:00', -300, '2004-01-16 00:00'], ['2004-07-15', '12:00', -240, '2004-07-15 23:00'], ['2024-02-29', '23:30', 330, '2024-03-01 01:00']] as const)
  assert.strictEqual(toVietnamTime(date, time, tz).join(' '), want, `${date} ${time} UTC${tz / 60}`)
console.log('✓ giờ sinh ở nước ngoài đổi về giờ Việt Nam')

// Follow-up questions: the conversation the model is given, and what a question may be
{
  const tv = { kind: 'tuvi' as const, name: 'x', date: '1987-06-28', time: '08:30', gender: 'male' as const, view: 2026 }
  const b = askRequest(tv, 'vi', 'BÀI', [['q1', 'a1'], ['q2', 'a2']], 'q3', 'm')
  assert.deepStrictEqual(b.messages.map((m) => m.role), ['system', 'user', 'assistant', 'user', 'assistant', 'user', 'assistant', 'user'])
  assert.deepStrictEqual(b.messages.slice(2).map((m) => m.content), ['BÀI', 'q1', 'a1', 'q2', 'a2', 'q3'])
  assert.ok(b.messages[1].content.includes('Cung Mệnh') && b.messages[0].content.includes('Tử Vi'))
  const n = askRequest({ name: 'x', date: '1990-05-01', time: '10:00', tz: 420, place: 'HN', lat: 21, lon: 105.8 }, 'en', 'R', [], 'q', 'm')
  assert.ok(n.messages[1].content.includes('Placements:') && n.messages[0].content.includes('astrology') && n.messages.length === 4)
  const long = askRequest(tv, 'vi', 'BÀI', Array.from({ length: 12 }, (_, i) => [`q${i}`, `a${i}`] as [string, string]), 'qn', 'm').messages
  assert.ok(long.length === 3 + 20 + 1 && long[3].content === 'q2', 'the latest ten earlier questions')
  assert.strictEqual(cleanQuestion('  hỏi\u0000 gì\n\n\n\nđó  '), 'hỏi gì\n\nđó')
  for (const q of ['', '   ', 'x'.repeat(MAX_QUESTION + 1), 42, null]) assert.strictEqual(cleanQuestion(q), null)
  assert.strictEqual(cleanQuestion('x'.repeat(MAX_QUESTION)), 'x'.repeat(MAX_QUESTION))
}
console.log('✓ hỏi đáp: lịch sử hội thoại, câu hỏi hợp lệ')

// Tarot: the deck, the draw, what the Worker accepts, and the facts and rules the model gets
{
  assert.strictEqual(DECK.length, 78)
  assert.strictEqual(new Set(DECK.map((c) => c.name[0])).size, 78); assert.strictEqual(new Set(DECK.map((c) => c.name[1])).size, 78)
  assert.ok(DECK.every((c, i) => c.id === i && c.up.every(Boolean) && c.rev.every(Boolean)))
  for (const s of Object.keys(SPREADS) as (keyof typeof SPREADS)[]) for (let i = 0; i < 200; i++) {
    const d = drawTarot(s)
    assert.ok(d.length === SPREADS[s].pos.length && new Set(d.map((c) => c[0])).size === d.length)
  }
  const seen = new Set<number>(); for (let i = 0; i < 3000; i++) seen.add(drawTarot('one')[0][0])
  assert.strictEqual(seen.size, 78, 'every card can come up')
  const t = { kind: 'tarot', lang: 'vi', spread: 'three', cards: [[0, false], [36, true], [77, false]], question: 'Công việc của tôi?' }
  const ok = cleanReading(t)
  assert.ok(ok && 'kind' in ok.birth && ok.birth.kind === 'tarot' && ok.birth.cards.length === 3 && /^\d{4}-\d\d-\d\d$/.test(ok.birth.date))
  for (const bad of [{ spread: 'x' }, { cards: [[0, false], [0, true], [1, false]] }, { cards: [[0, false], [1, false]] }, { cards: [[0, false], [1, false], [78, false]] }, { cards: [[0, 'no'], [1, false], [2, false]] }, { question: 'x'.repeat(301) }])
    assert.strictEqual(cleanReading({ ...t, ...bad }), null, JSON.stringify(bad))
  const f = tarotFacts(ok.birth as never, 'vi')
  assert.ok(f.includes('Kẻ Khờ, xuôi') && f.includes('Át Cốc (ngược), ngược') && f.includes('Vua Tiền, xuôi') && f.includes('«Công việc của tôi?»') && f.includes('Lá ngược: 1/3'))
  const a = askRequest(ok.birth, 'vi', 'R', [], 'q', 'm')
  assert.ok(a.messages[1].content.startsWith('Trải bài:') && !a.messages[0].content.includes('lá số này') && a.messages[0].content.includes('tarot'))
  assert.ok(tarotRequest(ok.birth as never, 'en', 'm').messages[1].content.includes('The Fool'))
  // with a question the reading opens by answering it; without one, an overview
  assert.ok(tarotRequest(ok.birth as never, 'vi', 'm').messages[0].content.includes('## ') && tarotRequest(ok.birth as never, 'vi', 'm').messages[0].content.includes('theo thứ tự: Trả lời câu hỏi của bạn;'))
  assert.ok(tarotRequest({ ...ok.birth, question: '' } as never, 'vi', 'm').messages[0].content.includes('theo thứ tự: Tổng quan;'))
}
console.log('✓ tarot: 78 lá, rút bài, kiểm tra yêu cầu, dữ kiện cho AI')

// I Ching: King Wen order, the texts, the three hexagrams of a cast, Mai Hoa by the time, the coins, what the Worker accepts
{
  const seen = new Set<number>()
  for (let b = 0; b < 64; b++) seen.add(hexagrams(Array.from({ length: 6 }, (_, i) => ((b >> i) & 1 ? 7 : 8)) as Line[]).primary.num)
  assert.equal(seen.size, 64)
  assert.equal(HEX_TEXT.length, 64)
  assert.ok(HEX_TEXT.every((h) => h[4].length === 6 && h[5].length === 6 && h.every((x) => (Array.isArray(x) ? x.every((t) => t.length > 10) : x.length > 1))))
  // Truân: Water over Thunder (yang at the bottom and the fifth line); its nuclear hexagram is Bác, 23
  const tr = hexagrams([7, 8, 8, 8, 7, 8])
  assert.equal(tr.primary.num, 3); assert.equal(hexName(tr.primary, 'vi'), 'Thủy Lôi Truân'); assert.equal(tr.nuclear.num, 23); assert.equal(tr.changed, null)
  assert.equal(hexagrams([7, 7, 7, 7, 7, 7]).primary.num, 1); assert.equal(hexName(hexagrams([8, 8, 8, 8, 8, 8]).primary, 'vi'), 'Thuần Khôn')
  assert.equal(hexagrams([7, 8, 7, 8, 7, 8]).primary.num, 63); assert.equal(hexagrams([8, 7, 8, 7, 8, 7]).primary.num, 64)
  assert.equal(hexagrams([9, 9, 9, 9, 9, 9]).changed!.num, 2)
  // Mai Hoa: year Ngọ (7), month 8, day 8, hour Ngọ (7): 23 → Cấn above, 30 → Khảm below, moving line 6: Mông, changing into Sư
  const mh = maiHoa([7, 8, 8, 7]), h = hexagrams(mh)
  assert.deepEqual(mh, [8, 7, 8, 8, 8, 9]); assert.equal(h.primary.num, 4); assert.equal(h.changed!.num, 7)
  assert.ok(theDung(mh, 'vi')!.startsWith('Thể: Khảm (Thủy); Dụng: Cấn (Thổ); Dụng khắc Thể'))
  // the hour of Tý starts the next day: 23:30 in Vietnam is the next lunar day, hour 1
  const l = toLunar(30, 9, 2026), at = maiHoaMoment(new Date('2026-09-29T16:30:00Z'))
  assert.deepEqual(at, [7, l.month, l.day, 1]); assert.equal(maiHoaMoment(new Date('2026-09-29T05:00:00Z'))[3], 7)
  // the coins: 6 and 9 one time in eight, 7 and 8 three in eight
  const n = [0, 0, 0, 0]; for (let i = 0; i < 80000; i++) n[coinLine(tossCoins()) - 6]++
  assert.ok(Math.abs(n[0] / 80000 - 0.125) < 0.01 && Math.abs(n[1] / 80000 - 0.375) < 0.01 && Math.abs(n[3] / 80000 - 0.125) < 0.01)
  // what to read: two moving lines, the upper leads; five, the one still line of the changed hexagram
  assert.ok(focus([9, 7, 6, 8, 7, 8], 'vi').includes('hào trên (Lục Tam)'))
  assert.ok(focus([9, 9, 9, 6, 7, 9], 'vi').startsWith('Năm hào động') && focus([9, 9, 9, 6, 7, 9], 'vi').includes('Cửu Ngũ'))
  // the Worker: a time cast must be what its moment gives; the coins any six lines
  assert.ok(cleanReading({ kind: 'iching', lang: 'vi', method: 'time', lines: mh, moment: [7, 8, 8, 7], question: 'Có nên đổi việc?' }))
  assert.equal(cleanReading({ kind: 'iching', lang: 'vi', method: 'time', lines: [7, 7, 8, 8, 8, 9], moment: [7, 8, 8, 7] }), null)
  assert.equal(cleanReading({ kind: 'iching', lang: 'vi', method: 'coins', lines: [7, 7, 5, 8, 8, 9] }), null)
  const ok = cleanReading({ kind: 'iching', lang: 'vi', method: 'coins', lines: [9, 8, 8, 8, 7, 8], question: 'Anh ấy có quay lại không?' })!
  assert.ok(ok && 'kind' in ok.birth && ok.birth.kind === 'iching')
  const f = ichingFacts(ok.birth as never, 'vi')
  assert.ok(f.includes('quẻ 3 Thủy Lôi Truân') && f.includes('Sơ Cửu – ĐỘNG') && f.includes('Quẻ biến') && f.includes('«Anh ấy có quay lại không?»'))
  assert.ok(ichingRequest(ok.birth as never, 'vi', 'm').messages[0].content.includes('theo thứ tự: Trả lời câu hỏi của bạn;'))
  const a = askRequest(ok.birth, 'vi', 'R', [], 'q', 'm')
  assert.ok(a.messages[1].content.startsWith('Quẻ đã lập:') && a.messages[0].content.includes('Kinh Dịch') && a.messages[0].content.includes('lập một quẻ mới'))
}
console.log('✓ Kinh Dịch: 64 quẻ, gieo xu, Mai Hoa theo giờ, quẻ biến và quẻ hỗ, kiểm tra yêu cầu, dữ kiện cho AI')

// The day almanac: 2000-01-01 is a Mậu Ngọ day; a Tý day's good hours are Tý, Sửu, Mão, Ngọ, Thân, Dậu; in the first lunar
// month Thanh Long rules the Tý days; the Trực is Kiến when the day's branch is the term month's, and repeats once at each
// of the twelve terms that begin a month
{
  assert.equal(almanac(2000, 1, 1).dayBranch, 6)
  let ty: ReturnType<typeof almanac> | null = null, repeats = 0, prev = -1, kien = 0
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 864e5) {
    const d = new Date(t), a = almanac(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()), l = toLunar(d.getUTCDate(), d.getUTCMonth() + 1, d.getUTCFullYear())
    if (a.dayBranch === 0 && l.month === 1 && !l.leap) ty = a
    if (a.truc === prev) repeats++
    if (a.truc === 0) kien++
    prev = a.truc
  }
  assert.ok(ty && SPIRITS[ty.spirit].name[0] === 'Thanh Long' && ty.good)
  assert.deepEqual(ty!.goodHours, [0, 1, 3, 6, 8, 9])
  assert.equal(repeats, 12); assert.ok(kien >= 29 && kien <= 32)
  // Lập xuân 2026 falls on 4 February; the next Dần day in that month is Kiến
  const lx = [...Array(15)].map((_, i) => almanac(2026, 2, 4 + i)).find((a) => a.dayBranch === 2)!
  assert.equal(lx.truc, 0)
  assert.equal(hourBranchNow(new Date('2026-09-29T16:30:00Z')), 0); assert.equal(hourBranchNow(new Date('2026-09-29T05:00:00Z')), 6)
  assert.equal(hourSpan(0), '23–01'); assert.equal(hourSpan(6), '11–13')
  assert.equal(birthBranch('1990-01-15'), 5); assert.equal(birthBranch('1990-03-01'), 6) // before Tết 1990: still Kỷ Tỵ
  assert.equal(meet(6, 0), 'clash'); assert.equal(meet(6, 10), 'trine'); assert.equal(meet(6, 7), 'pair'); assert.equal(meet(6, 6), 'same'); assert.equal(meet(6, 1), 'none')
}
console.log('✓ lịch vạn niên: hoàng đạo, giờ tốt, trực, tuổi xung hợp')

// Two people: cung phi of 1990 (man Khảm, woman Cấn) and 1985 (man Càn, woman Ly); from Khảm the eight wandering years in
// the tables' order; nạp âm, stems and branches of two ages; the checks on a request and the facts
{
  assert.equal(cungPhi(1990, 'male').vi, 'Khảm'); assert.equal(cungPhi(1990, 'female').vi, 'Cấn')
  assert.equal(cungPhi(1985, 'male').vi, 'Càn'); assert.equal(cungPhi(1985, 'female').vi, 'Ly')
  const k = cungPhi(1990, 'male').bits, du = (t: string) => duNien(k, ['Khảm', 'Khôn', 'Chấn', 'Tốn', 'Càn', 'Đoài', 'Cấn', 'Ly'].map((n, i) => [n, [2, 0, 1, 6, 7, 3, 4, 5][i]] as const).find(([n]) => n === t)![1]).vi
  assert.deepEqual(['Tốn', 'Cấn', 'Ly', 'Càn', 'Đoài', 'Chấn', 'Khôn', 'Khảm'].map(du), ['Sinh Khí', 'Ngũ Quỷ', 'Diên Niên', 'Lục Sát', 'Họa Hại', 'Thiên Y', 'Tuyệt Mệnh', 'Phục Vị'])
  const P = (date: string, gender: 'male' | 'female' | '' = '', time = '') => ({ name: 'X', date, time, gender })
  const r = couple(P('1984-06-01', 'male'), P('1990-06-01', 'female'))
  const v = Object.fromEntries(r.criteria.map((c) => [c.key, c]))
  assert.ok(v.menh.detail[0].startsWith('Hải Trung Kim và Lộ Bàng Thổ') && v.menh.verdict === 'good')
  assert.equal(v.can.verdict, 'hard'); assert.equal(v.chi.verdict, 'hard'); assert.ok(v.chi.detail[0].includes('lục xung'))
  assert.equal(v.cung.detail[0], 'nam cung Đoài, nữ cung Cấn: Diên Niên (cát)') // 1984: man Đoài
  assert.equal(couple(P('1984-06-01'), P('1989-06-01')).criteria[1].verdict, 'good') // Giáp–Kỷ
  assert.equal(couple(P('1990-01-15'), P('1990-06-01')).criteria[2].detail[0], 'Tỵ và Ngọ: không xung không hợp') // before Tết: Kỷ Tỵ
  assert.ok(!couple(P('1990-06-01'), P('1991-06-01')).criteria.some((c) => c.key === 'cung'))
  assert.ok(r.cross.every((x) => x.a !== 'moon' && x.b !== 'moon') && couple(P('1990-06-01', '', '08:00'), P('1991-06-01', '', '20:00')).cross.length > 0)
  // Ngọ and Mão: the same group of tứ hành xung, not an opposite pair; Tý and Ngọ: the opposite pair
  assert.ok(couple(P('1990-06-01'), P('1987-06-01')).criteria[2].detail[0].endsWith('cùng nhóm tứ hành xung Tý Ngọ Mão Dậu nhưng không phải cặp lục xung'))
  assert.ok(v.chi.detail[0].includes('cặp đối nhau trong nhóm tứ hành xung'))
  // a woman born in Nhâm Thân (1992) is 35 by tuổi mụ in Bính Ngọ (2026): Kim lâu lục súc; neither is in Tam Tai
  const y26 = couple(P('1990-06-01', 'male'), { ...P('1992-02-20', 'female'), name: 'Lan' }, 2026).years[0]
  assert.deepEqual([y26.name, y26.kimLau, y26.tamTai], ['Bính Ngọ', [{ name: 'Lan', age: 35, kim: 'Kim lâu lục súc' }], []])
  assert.deepEqual(couple(P('1990-06-01'), P('1984-06-01'), 2022).years.map((w) => w.tamTai.map((x) => x.n)), [[1], [2]]) // Giáp Tý: Tam Tai in Dần, Mão, Thìn years (2022–24)
  const ok = cleanCouple({ a: P('1990-06-01', 'male'), b: { ...P('1992-02-03', 'female', '07:30'), name: ' Lan ' }, question: 'Có nên cưới?' }, new Date('2026-09-29T03:00:00Z'))!
  assert.ok(ok && ok.b.name === 'Lan' && ok.name === 'X & Lan')
  assert.equal(cleanCouple({ a: P('1990-13-01'), b: P('1990-06-01') }), null); assert.equal(cleanCouple({ a: P('1990-06-01', 'x' as 'male'), b: P('1990-06-01') }), null)
  assert.equal(cleanCouple({ a: P('1990-06-01'), b: P('1990-06-01'), question: 'x'.repeat(301) }), null)
  assert.equal((cleanReading({ lang: 'vi', kind: 'couple', a: P('1990-06-01'), b: P('1991-06-01') })!.birth as { kind: string }).kind, 'couple')
  const f = coupleFacts(ok, 'vi')
  assert.ok(f.includes('Có nên cưới?') && f.includes('không rõ giờ sinh') && f.includes('Cung phi (Bát trạch)') && f.includes('Năm 2026 (Bính Ngọ): Lan tuổi mụ 36 không phạm Kim Lâu; Lan gặp Tam Tai (năm thứ 2/3)')) // born before Tết 1992: Tân Mùi
  const q = coupleRequest(ok, 'vi', 'm').messages[0].content
  assert.ok(q.includes('Trả lời câu hỏi của bạn; Điểm hợp nhau') && q.includes('tứ hành xung') && q.includes('cúng giải') && q.includes('111'))
  const a = askRequest(ok, 'vi', 'R', [], 'q', 'm')
  assert.ok(a.messages[1].content.startsWith('Hai người:') && a.messages[0].content.includes('cặp đôi') && a.temperature === 0.8)
  // with times and genders: each one's Phu Thê and Mệnh (1990-06-01 08:00, a man: Mệnh in Dần with Tử Vi and Thiên Phủ,
  // so Phu Thê in Tý holds Phá Quân); with a place too, the Ascendant and the 7th house; without, neither
  const deep = couple({ ...P('1990-06-01', 'male', '08:00'), lat: 21.03, lon: 105.85, place: 'Hà Nội' }, { ...P('1992-03-20', 'female', '14:30'), name: 'Lan' })
  assert.ok(deep.tuvi!.people[0].phuThe.startsWith('Phu Thê (Tý): chính tinh: Phá Quân (miếu)') && deep.tuvi!.people[0].menh.startsWith('Mệnh (Dần): chính tinh: Tử Vi (miếu), Thiên Phủ (miếu)'))
  assert.equal(deep.houses.length, 1); assert.equal(signName(deep.houses[0].asc, 'vi'), 'Cự Giải')
  assert.equal(couple(P('1990-06-01', 'male', '08:00'), P('1992-03-20', '', '14:30')).tuvi, null)
  const fx = coupleFacts({ date: '2026-09-29', question: '', a: P('1990-06-01'), b: P('1991-06-01') }, 'vi')
  assert.ok(fx.includes('Tử Vi: chưa xét') && !fx.includes('Các nhà'))
  assert.equal(cleanCouple({ a: { ...P('1990-06-01'), place: 'Hà Nội', lat: 91, lon: 0 }, b: P('1990-06-01') }), null)
  assert.equal(cleanCouple({ a: { ...P('1990-06-01'), place: 'Hà Nội', lat: 21, lon: 105 }, b: P('1990-06-01') })!.a.lat, 21)
}
console.log('✓ hợp đôi: cung phi, du niên, nạp âm, can chi, góc chiếu, kiểm tra yêu cầu, dữ kiện cho AI')

// Numerology, worked by hand: 1990-06-01 adds to 26, life path 8; 1978-12-01 to 29, 11; 1980-01-03 to 22; 1991-01-07 to 28,
// 10. "Nguyễn Văn An" is NGUYENVANAN: vowels 17 → 8, consonants 31 → 4, all 48 → 3. The personal year for 1990-06-01 in
// 2026: 0+6+0+1 + 2+0+2+6 = 17 → 8, and September's month 8 + 9 → 8. Its chart has 1 ×2, 6, 9 ×2: the 2-5-8 and 3-5-7
// lines are empty (hypersensitivity, scepticism), none full
{
  assert.deepEqual(['1990-06-01', '1978-12-01', '1980-01-03', '1991-01-07', '1999-11-29'].map(lifePath), [8, 11, 22, 10, 5])
  assert.equal(plain('Nguyễn Văn Đạt'), 'NGUYENVANDAT'); assert.deepEqual(nameNumbers('Nguyễn Văn An'), { soul: 8, personality: 4, expression: 3 })
  assert.equal(personalYear('1990-06-01', 2026), 8); assert.equal(personalMonth('1990-06-01', 2026, 9), 8)
  const nu = numerology('An', '1990-06-01', '2026-09-29')
  assert.deepEqual(numerologyTraces('Nguyễn Văn An', '1990-06-01', '2026-09-29').find(t => t.index === 'soul')!.steps, [{ terms: [3, 7, 5, 1, 1], total: 17 }, { terms: [1, 7], total: 8 }])
  assert.deepEqual(numerologyTraces('B', '1980-01-03', '2026-09-29').find(t => t.index === 'lifePath')!.steps, [{ terms: [1, 9, 8, 0, 0, 1, 0, 3], total: 22 }])
  for (const name of ['Nguyễn Văn An', 'Đặng Thúy Vy', 'B', 'AEIOUY', '李', 'W'.repeat(60)]) {
    for (const date of ['1990-06-01', '1978-12-01', '1980-01-03', '1991-01-07', '2000-02-29', '2099-12-31']) {
      const model = numerology(name, date, '2026-10-12')
      const values = { lifePath: model.lifePath, birthday: model.birthday, ...model.names, year: model.year, month: model.month, nextYear: model.nextYear }
      for (const trace of numerologyTraces(name, date, '2026-10-12')) {
        assert.equal(trace.steps.at(-1)!.total, values[trace.index], `${name}, ${date}: ${trace.index}`)
        assert.ok(trace.steps.every(step => step.terms.reduce((a, b) => a + b, 0) === step.total))
      }
    }
  }
  assert.deepEqual(nu.chart.slice(1), [2, 0, 0, 0, 0, 1, 0, 0, 2]); assert.deepEqual(nu.arrows.map((a) => [a.name[0], a.full]), [['Mũi tên Nhạy cảm', false], ['Mũi tên Hoài nghi', false]])
  assert.ok([...Array(400)].every((_, i) => { const d = new Date(Date.UTC(1950, 0, 1) + i * 31 * 864e5).toISOString().slice(0, 10); return PATH[lifePath(d)] }))
  const ok = cleanNumerology({ name: ' Lan ', date: '1992-02-29', question: 'Năm nay có nên đổi việc?' }, new Date('2026-09-29T20:00:00Z'))!
  assert.ok(ok.name === 'Lan' && ok.today === '2026-09-30') // already the 30th in Vietnam
  assert.equal(cleanNumerology({ name: 'A', date: '1990-02-30' }), null); assert.equal(cleanNumerology({ name: '', date: '1990-02-03' }), null)
  assert.equal((cleanReading({ lang: 'vi', kind: 'numerology', name: 'A', date: '1990-06-01' })!.birth as { kind: string }).kind, 'numerology')
  const f = numerologyFacts(ok, 'vi')
  assert.ok(f.includes('Số chủ đạo: 7') && f.includes('Năm cá nhân 2026') && f.includes('Năm nay có nên đổi việc?'))
  const q = numerologyRequest(ok, 'vi', 'm').messages[0].content
  assert.ok(q.includes('## ') && q.includes('Trả lời câu hỏi của bạn; Con người bạn') && q.includes('đổi tên') && q.includes('111'))
  const a = askRequest(ok, 'vi', 'R', [], 'q', 'm')
  assert.ok(a.messages[1].content.startsWith('Các chỉ số thần số học:') && a.messages[0].content.includes('thần số học') && a.temperature === 0.8)
}
console.log('✓ thần số học: số chủ đạo, chỉ số tên, biểu đồ và mũi tên, năm cá nhân, kiểm tra yêu cầu, dữ kiện cho AI')

// The morning note: 30/9/2026 is 20/8 lunar, a Kim Đường day with Trực Khai; a saved birthday on 30/9 and a lunar one on
// 19/8 both show; the card is the same one "Your day" draws. Push: only the browsers' push services are accepted, and the
// VAPID token verifies with the public key
{
  const people = [{ name: 'Tôi', date: '1990-06-01', self: true }, { name: 'Mẹ', date: '1965-09-30' }, { name: 'Bố', date: (([y, m, d]) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)(fromLunar(20, 8, 1960)!) }] // born on 20/8 lunar
  const n = dailyNote(people, 'vi', new Date('2026-09-30T01:00:00Z'))
  assert.ok(n.title.startsWith('Hôm nay 30/9 · 20/8 âm lịch, năm Bính Ngọ'), n.title)
  assert.ok(n.body.startsWith('Ngày Hoàng đạo (Kim Đường), Trực Khai.') && n.body.includes('Sinh nhật Mẹ') && n.body.includes('Sinh nhật âm lịch Bố'), n.body)
  const [cid, crev] = cardOfDay('2026-9-30', '1990-06-01')
  assert.ok(n.body.includes(`Lá bài hôm nay: ${drawnName([cid, crev], 'vi')}`))
  assert.ok(dailyNote([], 'en', new Date('2026-09-30T01:00:00Z')).title.startsWith('Today 30/9'))
  assert.equal(pushEndpoint('https://fcm.googleapis.com/fcm/send/abc'), 'https://fcm.googleapis.com/fcm/send/abc')
  assert.ok(pushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/x') && pushEndpoint('https://web.push.apple.com/Q'))
  assert.equal(pushEndpoint('https://evil.example/fcm.googleapis.com'), null); assert.equal(pushEndpoint('http://fcm.googleapis.com/x'), null)
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const pub = Buffer.from(await crypto.subtle.exportKey('raw', kp.publicKey)).toString('base64url'), d = (await crypto.subtle.exportKey('jwk', kp.privateKey)).d!
  const real = globalThis.fetch
  let seen: { url: string; auth: string; ttl: string } | null = null
  globalThis.fetch = (async (u: string, i: RequestInit) => { const h = i.headers as Record<string, string>; seen = { url: u, auth: h.Authorization, ttl: h.TTL }; return new Response(null, { status: 201 }) }) as typeof fetch
  assert.equal(await sendPush('https://fcm.googleapis.com/fcm/send/abc', pub, d, 'https://calendar.antrosphere.space'), 201)
  globalThis.fetch = real
  const [, jwt, k] = seen!.auth.match(/^vapid t=([^,]+), k=(.+)$/)!, [h, c, sig] = jwt.split('.')
  assert.equal(k, pub); assert.equal(JSON.parse(Buffer.from(c, 'base64url').toString()).aud, 'https://fcm.googleapis.com')
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp.publicKey, Buffer.from(sig, 'base64url'), new TextEncoder().encode(`${h}.${c}`)))
}
console.log('✓ lời nhắc buổi sáng: nội dung, push service hợp lệ, chữ ký VAPID')
{ // AI đọc cho hôm nay: ngày theo giờ Việt Nam, ngày sinh hợp lệ, dữ kiện đủ
  const at = new Date('2026-09-29T18:00:00Z') // 1:00 sáng 30/9 giờ VN
  assert.equal(cleanDaily({ date: '1990-06-01' }, at)?.day, '2026-09-30')
  assert.equal(cleanDaily({}, at)?.date, ''); assert.equal(cleanDaily({ date: '1990-02-30' }, at), null); assert.equal(cleanDaily({ date: 5 }, at), null)
  const f = dailyFacts({ date: '1990-06-01', day: '2026-09-30' }, 'vi')
  const [id, rev] = cardOfDay('2026-9-30', '1990-06-01')
  for (const s of ['âm lịch 20/8', 'Kim Đường', 'Trực Khai', drawnName([id, rev], 'vi'), 'số chủ đạo 8', 'tuổi Canh Ngọ']) assert.ok(f.includes(s), s)
  assert.ok(dailyFacts({ date: '', day: '2026-09-30' }, 'en').includes('No birth date'))
  const q = dailyRequest(cleanDaily({ date: '' }, at)!, 'vi', 'm')
  assert.equal(q.messages.length, 2); assert.ok(q.messages[0].content.includes('Hôm nay của bạn'))
}
console.log('✓ AI đọc cho hôm nay: ngày VN, kiểm ngày sinh, dữ kiện')
{ // bản đồ sao: AC của lá số nằm trên chân trời phía Đông, MC trên kinh tuyến
  const { eclAltAz } = await import('./tonight.ts'), { chart } = await import('./natal.ts')
  for (const [ms, lat, lon] of [[Date.UTC(1990, 5, 1, 1), 21.03, 105.85], [Date.UTC(2026, 8, 29, 14), 10.82, 106.63], [Date.UTC(2000, 0, 1, 20), 51.5, -0.13]]) {
    const c = chart(ms, lat, lon), [aAlt, aAz] = eclAltAz(c.asc, lat, lon, ms), [mAlt, mAz] = eclAltAz(c.mc, lat, lon, ms)
    assert.ok(Math.abs(aAlt) < 0.05 && aAz > 0 && aAz < 180, `AC ${aAlt} ${aAz}`)
    assert.ok(mAlt > 0 && Math.abs(Math.sin(mAz * Math.PI / 180)) < 0.002, `MC ${mAlt} ${mAz}`)
  }
}
console.log('✓ bản đồ sao: AC trên chân trời phía Đông, MC trên kinh tuyến')
{ // nhật ký: ngày không quá hôm nay (giờ VN), tháng, nội dung, dữ kiện cho AI
  const { cleanDay, cleanMonth, cleanText, journalFacts, journalRequest, MAX_ENTRY } = await import('./journal.ts')
  const at = new Date('2026-09-29T18:00:00Z') // 1:00 sáng 30/9 giờ VN
  assert.equal(cleanDay('2026-09-30', at), '2026-09-30'); assert.equal(cleanDay('2026-10-01', at), null)
  assert.equal(cleanDay('2026-02-30', at), null); assert.equal(cleanDay('2026-9-3', at), null); assert.equal(cleanDay(5, at), null)
  assert.equal(cleanMonth('2026-09', at), '2026-09'); assert.equal(cleanMonth('2026-10', at), null); assert.equal(cleanMonth('2026-13', at), null)
  assert.equal(cleanText('  a\r\nb  '), 'a\nb'); assert.equal(cleanText('x'.repeat(3000))!.length, MAX_ENTRY); assert.equal(cleanText(''), ''); assert.equal(cleanText(null), null)
  const f = journalFacts('2026-09', [{ day: '2026-09-01', text: 'Mệt nhưng vui' }, { day: '2026-09-14', text: 'Đi dạo' }], 'vi')
  assert.ok(f.startsWith('Nhật ký tháng 9/2026 · 2 trang') && f.includes('Thứ Ba, 1/9') && f.includes('Đi dạo'), f)
  const q = journalRequest('2026-09', [], 'en', 'm')
  assert.ok(q.messages[0].content.includes('## Your month') && q.messages[0].content.includes('support line'))
}
console.log('✓ nhật ký: ngày, tháng, nội dung, dữ kiện cho AI')
{ // lời nhắc buổi sáng: nhắc nhật ký chỉ khi hôm qua chưa viết
  const at = new Date('2026-09-30T01:00:00Z')
  assert.ok(dailyNote([], 'vi', at, true).body.endsWith('tối nay ghi vài dòng nhé?')); assert.ok(!dailyNote([], 'vi', at).body.includes('nhật ký'))
}
console.log('✓ lời nhắc buổi sáng: nhắc viết nhật ký')
{ // vận hạn năm: tính bằng tay cho người sinh 1/6/1990 (Canh Ngọ), nam
  const { yearOf, cleanYear, yearFacts } = await import('./year.ts'), { askRequest } = await import('./ask.ts')
  const me = { name: 'An', date: '1990-06-01', time: '08:00', gender: 'male' as const, place: 'Hà Nội', lat: 21.03, lon: 105.85 }
  const Y = yearOf(me, 2027)
  assert.equal(Y.age, 38); assert.equal(Y.folk.dieu?.name, 'Thổ Tú'); assert.equal(Y.folk.hoangOc?.[0], 'Ngũ Thọ Tử'); assert.equal(Y.folk.kimLau, null); assert.equal(Y.folk.tamTai, 0); assert.equal(Y.folk.taiTue, null)
  assert.equal(Y.num.year, 9); assert.deepEqual(Y.num.months.slice(0, 3), [1, 2, 3])
  assert.deepEqual(Y.sky[0].stretches.map((s) => s.sign).filter((s, i, a) => a.indexOf(s) === i), [4, 5]) // Sao Mộc: Sư Tử → Xử Nữ
  assert.ok(Y.sky[1].stretches.every((s) => s.sign === 0)) // Sao Thổ: Bạch Dương cả năm
  assert.equal(yearOf(me, 2026).folk.taiTue, 'same'); assert.equal(yearOf(me, 2020).folk.taiTue, 'clash'); assert.equal(yearOf(me, 2028).folk.tamTai, 1)
  assert.ok(Y.tv && Y.dai >= 0 && Y.tieu >= 0)
  const at = new Date('2026-09-30T00:00:00Z')
  assert.equal(cleanYear({ ...me, view: 2029 }, at), null); assert.equal(cleanYear({ ...me, view: 2024 }, at), null); assert.equal(cleanYear({ ...me, view: 1989 }, at), null)
  const b = cleanYear({ ...me, view: 2027, question: 'Có nên đổi việc?' }, at)!
  const f = yearFacts(b, 'vi')
  for (const s of ['Đinh Mùi', 'tuổi mụ 38', 'Thổ Tú', 'Ngũ Thọ Tử', 'Đại vận', 'Tiểu hạn', 'Năm cá nhân 2027: 9', 'Sư Tử', 'nhà ']) assert.ok(f.includes(s), s)
  const kid = cleanYear({ name: 'Bé', date: '2022-03-01', time: '10:00', gender: 'female', view: 2026 }, at)!
  assert.ok(yearFacts(kid, 'en').includes('Tử Vi')) // before the first decade: no crash
  assert.ok(askRequest(b, 'vi', 'bài', [], 'tháng 3 thì sao?', 'm').messages[0].content.includes('vận hạn năm'))
}
console.log('✓ vận hạn năm: dân gian, Tử Vi, thần số học, Sao Mộc và Sao Thổ, kiểm tra yêu cầu, dữ kiện cho AI')
{ // Cửu Diệu là thiên thể thật: đủ 9 sao, và vị trí tối nay hợp lý
  const { DIEU_BODY, dieuSky } = await import('./cuudieu.ts'), { saoChieuMenh } = await import('./tuvi-han.ts')
  for (let a = 1; a <= 18; a++) for (const g of ['male', 'female'] as const) assert.ok(DIEU_BODY[saoChieuMenh(a, g)], saoChieuMenh(a, g))
  const ms = Date.parse('2026-09-30T11:00:00Z') // 18:00 ở Hà Nội
  const r = dieuSky('La Hầu', 21.03, 105.85, ms)!, k = dieuSky('Kế Đô', 21.03, 105.85, ms)!
  assert.ok(Math.abs(((k.lon - r.lon + 360) % 360) - 180) < 1e-9)
  assert.equal(dieuSky('Thổ Tú', 21.03, 105.85, ms)!.constellation[0], 'Pisces') // Sao Thổ cuối 2026 ở Song Ngư
  const sun = dieuSky('Thái Dương', 21.03, 105.85, Date.parse('2026-09-30T17:00:00Z'))!.up!
  assert.ok(new Date(sun.from).getUTCHours() === 22 || new Date(sun.from).getUTCHours() === 23) // mọc khoảng 5:45 sáng giờ VN
  assert.equal(dieuSky('không có', 0, 0, ms), null)
}
console.log('✓ Cửu Diệu: đủ 9 sao ứng với thiên thể thật, La Hầu và Kế Đô đối nhau, vị trí tối nay')
{ // Nhị thập bát tú: năm ngày mốc khớp nhau, và mỗi sao rơi đúng thứ trong tuần của nó (Giác thứ Năm, Hư Chủ nhật…)
  const { mansion, MANSIONS } = await import('./almanac.ts')
  for (const [d, s] of [['1985-11-17', 'Hư'], ['1990-07-22', 'Hư'], ['2018-06-19', 'Thất'], ['2024-01-27', 'Vị'], ['2029-05-15', 'Chủy']] as const) { const [y, m, dd] = d.split('-').map(Number); assert.equal(mansion(y, m, dd).name, s, d) }
  const WD = [4, 5, 6, 0, 1, 2, 3] // Mộc thứ Năm, Kim thứ Sáu, Thổ thứ Bảy, Nhật Chủ nhật, Nguyệt thứ Hai, Hỏa thứ Ba, Thủy thứ Tư
  for (let i = 0; i < 400; i++) { const t = new Date(Date.UTC(2026, 0, 1 + i)), mi = MANSIONS.indexOf(mansion(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())); assert.equal(t.getUTCDay(), WD[mi % 7]) }
}
console.log('✓ Nhị thập bát tú: khớp năm ngày mốc và thứ trong tuần của từng sao')
{ // tự kiểm chứng: dữ liệu ngẫu nhiên thì không thấy gì, cuối tuần vui hơn thật thì phép thử đối chứng thấy ngay
  const { moodTests } = await import('./mood.ts'), { cleanMood } = await import('./journal.ts')
  assert.equal(cleanMood(3), 3); assert.equal(cleanMood(null), null); assert.equal(cleanMood(6), undefined); assert.equal(cleanMood(2.5), undefined); assert.equal(cleanMood('3'), undefined)
  let s = 1; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const days = Array.from({ length: 180 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)))
  const flat = days.map((t) => ({ day: t.toISOString().slice(0, 10), mood: 1 + Math.floor(rnd() * 5) }))
  const t1 = moodTests(flat, '1990-06-01')
  assert.ok(t1.filter((t) => t.verdict === 'clear').length === 0, JSON.stringify(t1.map((t) => [t.key, t.p])))
  const weekend = days.map((t) => ({ day: t.toISOString().slice(0, 10), mood: [0, 6].includes(t.getUTCDay()) ? 4 + Math.round(rnd()) : 2 + Math.round(rnd()) }))
  const w = moodTests(weekend, '')[0]
  assert.equal(w.key, 'weekend'); assert.equal(w.verdict, 'clear'); assert.ok(w.diff > 1.5)
  assert.equal(moodTests(flat.slice(0, 10), '')[0].verdict, 'few')
  assert.equal(moodTests(flat, '').length, 4); assert.equal(t1.length, 5)
}
console.log('✓ tự kiểm chứng: điểm tâm trạng, ngẫu nhiên không ra kết quả giả, đối chứng cuối tuần thấy được')

// Tết: the dates (17/2/2026, 6/2/2027, 26/1/2028), which Tết shows when, the directions by the day's stem, the first guests
{
  assert.deepEqual(tetDay(2026), [2026, 2, 17]); assert.deepEqual(tetDay(2027), [2027, 2, 6]); assert.deepEqual(tetDay(2028), [2028, 1, 26])
  assert.equal(tetYear(2026, 10, 1), 2027); assert.equal(tetYear(2027, 2, 20), 2027); assert.equal(tetYear(2027, 2, 21), 2028) // until the full moon of month 1
  const o = outings(2027)
  assert.deepEqual(o.map((x) => x.day), ['Bính Thìn', 'Đinh Tỵ', 'Mậu Ngọ'])
  assert.deepEqual(o.map((x) => x.hy[0]), ['Tây Nam', 'Nam', 'Đông Nam']); assert.deepEqual(o.map((x) => x.tai[0]), ['Đông', 'Đông', 'Bắc'])
  assert.deepEqual(o.map(x => DIRECTION_BEARINGS[x.hyDirection]), [225, 180, 135]); assert.deepEqual(o.map(x => DIRECTION_BEARINGS[x.taiDirection]), [90, 90, 0])
  const g = firstGuests(1990, 2027, 1957, 2011) // Canh Ngọ (Lộ Bàng Thổ) hosting in Đinh Mùi
  assert.ok(g.length > 0 && g.every((x) => x.score >= 3))
  assert.ok(!g.some((x) => [0, 1].includes((x.year + 8) % 12)), 'no Tý (clashes with Ngọ) or Sửu (clashes with Mùi)')
  assert.equal(g[0].name, 'Giáp Tuất') // tam hợp, Sơn Đầu Hỏa feeding Thổ
}
console.log('✓ Tết: ngày Tết, hướng xuất hành theo can ngày, tuổi xông đất không xung gia chủ hay năm mới')

// The instruments retain rejected dates and real coordinates instead of inventing probabilities or visible bodies.
{
  for (const purpose of PURPOSES) {
    const days = scanDays('2026-06-01', 180, purpose, '1990-01-15'), accepted = days.filter(day => day.accepted)
    assert.equal(days[0].date, '2026-06-02'); assert.equal(days.at(-1)!.date, '2026-11-28')
    assert.ok(accepted.length > 0 && accepted.length < days.length)
    assert.ok(accepted.every(day => day.a.good && purpose.truc.includes(day.a.truc) && !purpose.avoid.includes(day.a.truc) && day.relation !== 'clash'))
    if (purpose.strict) assert.ok(accepted.every(day => !day.a.tamNuong && !day.a.nguyetKy))
    if (purpose.ghost) assert.ok(accepted.every(day => day.l.month !== 7 || day.l.leap))
  }
  assert.deepEqual(palaceRelations(0), { trine: [4, 8], opposite: 6, pair: 1 })
  for (let branch = 0; branch < 12; branch++) {
    const relation = palaceRelations(branch)
    assert.equal(palaceRelations(relation.opposite).opposite, branch); assert.equal(palaceRelations(relation.pair).pair, branch)
    assert.ok(relation.trine.every(other => palaceRelations(other).trine.includes(branch)))
  }
  assert.throws(() => palaceRelations(12), RangeError)
  for (const body of ['sun', 'moon', 'venus', 'jupiter']) for (const hour of [0, 6, 12, 18]) {
    const moment = Date.UTC(2026, 9, 12, hour), p = skyPosition(body, 21.035, 105.848, moment, 121), [alt, az] = altAz(body, 21.035, 105.848, moment)
    assert.equal(p.azimuth, az); assert.equal(p.altitude, body === 'moon' ? alt - .95 * Math.cos(alt * Math.PI / 180) : alt)
    assert.ok(Math.abs(Math.hypot(...p.point) - 121 * Math.tan((90 - p.altitude) * Math.PI / 360)) < 1e-8)
    assert.ok(skyTrack(body, 21.035, 105.848, moment, 121).flat().every(point => Math.hypot(...point) <= 121 + 1e-8))
  }
}
console.log('✓ cơ cấu máy: bộ lọc ngày, quan hệ 12 cung, phương vị xuất hành và đường đi thiên thể')

// T2: a birth known to a range of hours sets up a chart only when the whole range is one hour branch on one chart day
{
  const ok = fromRange('2003-03-14', 9, 11, 420)
  assert.ok(ok.ok && ok.time === '09:00' && CHI[ok.chi] === 'Tỵ', '9–11 at UTC+7 is Tỵ')
  const no = fromRange('2003-03-14', 9, 11, 480)
  assert.ok(!no.ok && no.chi.map((b) => CHI[b]).join() === 'Thìn,Tỵ' && !no.days, '9–11 at UTC+8 is 8–10 in Vietnam: Thìn and Tỵ')
  const late = fromRange('2003-03-14', 23, 24, 420), early = fromRange('2003-03-14', 0, 1, 420)
  assert.ok(late.ok && early.ok && CHI[late.chi] === 'Tý' && CHI[early.chi] === 'Tý')
  const lc = tuvi(...late.date.split('-').map(Number) as [number, number, number], 23, 'male'), ec = tuvi(2003, 3, 14, 0, 'male')
  assert.ok(lc.lunar.day !== ec.lunar.day, 'the two halves of Tý are two different charts (23:00 counts as the next day)')
  const day = fromRange('2003-03-14', 23, 24, 360) // UTC+6: 00:00–00:59 the next day in Vietnam, one branch and one day
  assert.ok(day.ok && day.date === '2003-03-15')
  assert.equal(HOUR_RANGES.length, 13)
  for (const [a, b] of HOUR_RANGES) assert.ok(fromRange('2000-06-01', a, b, 420).ok, `${a}–${b} at UTC+7 is one branch`)
}
console.log('✓ Tử Vi: khoảng giờ sinh (một giờ chi, một ngày; tách giờ Tý; quy đổi múi giờ)')

// T3: the basic overview (texts t3-v1), on the sample charts of the design (A4)
{
  const b1 = basic(tuvi(2003, 3, 14, 9, 'male'))
  assert.equal(b1.head, 'Mệnh ở cung Tuất · Dương Liễu Mộc · Thủy Nhị Cục')
  assert.deepEqual(b1.points.map((p) => p.part), ['menh', 'than', 'menhcuc'])
  assert.equal(b1.points[0].why, 'Thái Âm (Miếu) ở cung Mệnh (Tuất).')
  assert.ok(b1.points[0].text.includes('Thái Âm sáng ở Mệnh') && b1.points[1].text.includes('Thân cư Phu Thê'))
  assert.ok(b1.points[2].text.startsWith('Cục (Thủy) sinh mệnh (Mộc);'), 'Cục sinh Mệnh, the elements filled in')
  const b2 = basic(tuvi(2001, 11, 20, 3, 'male'))
  assert.ok(b2.points[0].why === 'Thiên Đồng (Hãm) ở cung Mệnh (Dậu).' && b2.points[0].text.includes('Thiên Đồng hãm') && b2.points[1].why === 'Thân cư Quan Lộc.' && b2.points[2].text.startsWith('Cục (Hỏa) khắc mệnh (Kim);'))
  // two major stars in Mệnh: the pair's one text (not the two single ones pieced together); without it the point is left out
  const b3 = basic(tuvi(2002, 6, 1, 9, 'female'))
  assert.deepEqual(b3.points.map((p) => p.part), ['menh', 'than', 'menhcuc'])
  assert.ok(b3.points[0].text.startsWith('Trong cách đọc Tử Vi, cặp Liêm Trinh và Thiên Tướng ở Mệnh'))
  assert.equal(b3.points[0].why, 'Liêm Trinh (Vượng) và Thiên Tướng (Vượng) ở cung Mệnh (Tý).')
  const { 'Liêm Trinh + Thiên Tướng': _, ...noPair } = TEXTS
  assert.deepEqual(basic(tuvi(2002, 6, 1, 9, 'female'), noPair).points.map((p) => p.part), ['than', 'menhcuc'])
  const b4 = basic(tuvi(2002, 6, 2, 9, 'female'))
  assert.equal(b4.points[0].why, 'Mệnh vô chính diệu ở cung Tý; cung đối diện (Ngọ) có Thiên Đồng (Hãm) và Thái Âm (Hãm).')
  assert.ok(b4.points[0].text.startsWith('Cung Mệnh của bạn không có chính tinh'))
  assert.equal(basic(tuvi(2003, 3, 14, 9, 'male'), {}).points.length, 0)
  // every chart: no braces left, and a text for Thân, for Mệnh–Cục and for a lone major star in Mệnh (a pair has none yet)
  let seed = 7; const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed % n }
  for (let i = 0; i < 3000; i++) {
    const c = tuvi(1900 + rnd(200), 1 + rnd(12), 1 + rnd(28), rnd(24), rnd(2) ? 'male' : 'female'), b = basic(c), maj = c.palaces[c.menh].stars.filter((s) => MAJOR.includes(s.name)).length
    assert.ok(b.points.every((p) => !p.text.includes('{')), 'placeholders filled')
    assert.deepEqual(b.points.map((p) => p.part), ['menh', 'than', 'menhcuc'], `${maj} major stars in Mệnh`)
  }
}
// the 24 pairs of major stars that can share Mệnh: a text for each, keyed in MAJOR's order
{
  const seen = new Set<string>()
  for (let y = 1900; y < 2100; y += 3) for (let mo = 1; mo <= 12; mo++) for (let h = 0; h < 24; h += 2) {
    const c = tuvi(y, mo, 15, h, 'male'), s = c.palaces[c.menh].stars.filter((x) => MAJOR.includes(x.name)).map((x) => x.name).sort((a, b) => MAJOR.indexOf(a) - MAJOR.indexOf(b))
    if (s.length === 2) seen.add(s.join(' + '))
  }
  assert.equal(seen.size, 24, 'twenty-four pairs occur')
  assert.deepEqual([...seen].filter((k) => !TEXTS[k]), [], 'every pair has a text')
  assert.deepEqual(Object.keys(TEXTS).filter((k) => k.includes(' + ') && !seen.has(k)), [], 'no text for a pair that never occurs')
}
console.log('✓ Tử Vi: tổng quan cơ bản (văn mẫu t3-v2: bốn hồ sơ mẫu, đủ 24 cặp chính tinh, ba ý cho mọi lá số trong 3000 lá số)')
