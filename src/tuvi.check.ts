// Run: node src/tuvi.check.ts — the Tử Vi engine against three charts from lyso.vn (tuvi-an-sao-reference-pack), star by
// star. Transcribed by hand from the images: natal stars only (the "L." annual stars left out), brightness left out.
import assert from 'node:assert'
import { tuvi, type Gender } from './tuvi.ts'
import { CHI } from './lunar.ts'

type Fixture = { name: string; birth: [number, number, number, number, Gender]; menh: string; than: string; cuc: string; menhChu: string; thanChu: string
  tuan: string; triet: string; palaces: Record<string, [palace: string, stage: string, decade: number, stars: string]> }
const FIXTURES: Fixture[] = [
  {
    name: 'Mai Anh Ngọc (SGOVCP7Z) · 17/10/1995 12:30 nữ · 24/8 nhuận Ất Hợi', birth: [1995, 10, 17, 12, 'female'],
    menh: 'Mão', than: 'Mão', cuc: 'Thổ Ngũ Cục', menhChu: 'Văn Khúc', thanChu: 'Thiên Cơ', tuan: 'Thân Dậu', triet: 'Ngọ Mùi',
    palaces: {
      Tỵ: ['Phúc Đức', 'Tuyệt', 25, 'Tử Vi, Thất Sát, Hóa Khoa, Thiên Mã, Thanh Long, Địa Không, Địa Kiếp, Thiên Hư, Tuế Phá'],
      Ngọ: ['Điền Trạch', 'Thai', 35, 'Thiên Trù, LN Văn Tinh, Long Đức, Tiểu Hao'],
      Mùi: ['Quan Lộc', 'Dưỡng', 45, 'Hoa Cái, Thiên Khốc, Bạch Hổ, Tướng Quân'],
      Thân: ['Nô Bộc', 'Trường Sinh', 55, 'Thiên Việt, Đường Phù, Phong Cáo, Thiên Phúc, Thiên Đức, Thiên Y, Phúc Đức, Tấu Thư, Thiên Diêu, Thiên Thương, Kiếp Sát'],
      Dậu: ['Thiên Di', 'Mộc Dục', 65, 'Liêm Trinh, Phá Quân, Phá Toái, Điếu Khách, Phi Liêm'],
      Tuất: ['Tật Ách', 'Quan Đới', 75, 'Văn Khúc, Tam Thai, Thiên Hỉ, Hỉ Thần, Quả Tú, Thiên Sứ, Địa Võng, Đẩu Quân, Lưu Hà, Trực Phù'],
      Hợi: ['Tài Bạch', 'Lâm Quan', 85, 'Thiên Phủ, Tả Phụ, Phượng Các, Quốc Ấn, Giải Thần, Thái Tuế, Bệnh Phù'],
      Tý: ['Tử Tức', 'Đế Vượng', 95, 'Thiên Đồng, Thái Âm, Thiên Khôi, Thiên Quý, Thai Phụ, Đào Hoa, Thiếu Dương, Hóa Kỵ, Thiên Không, Đại Hao'],
      Sửu: ['Phu Thê', 'Suy', 105, 'Vũ Khúc, Tham Lang, Tang Môn, Phục Binh'],
      Dần: ['Huynh Đệ', 'Bệnh', 115, 'Thái Dương, Cự Môn, Ân Quang, Thiên Tài, Thiên Thọ, Địa Giải, Thiếu Âm, Đà La, Cô Thần, Quan Phủ'],
      Mão: ['Mệnh', 'Tử', 5, 'Thiên Tướng, Hữu Bật, Long Trì, Thiên Giải, Bác Sỹ, Lộc Tồn, Hỏa Tinh, Quan Phù'],
      Thìn: ['Phụ Mẫu', 'Mộ', 15, 'Thiên Cơ, Thiên Lương, Văn Xương, Hóa Lộc, Hóa Quyền, Bát Tọa, Hồng Loan, Thiên Quan, Nguyệt Đức, Lực Sĩ, Kình Dương, Linh Tinh, Thiên Hình, Thiên La, Tử Phù'],
    },
  },
  {
    name: 'Trang Nhung · 24/7/1994 02:05 nữ · 16/6 Giáp Tuất', birth: [1994, 7, 24, 2, 'female'],
    menh: 'Ngọ', than: 'Thân', cuc: 'Thổ Ngũ Cục', menhChu: 'Phá Quân', thanChu: 'Văn Xương', tuan: 'Thân Dậu', triet: 'Thân Dậu',
    palaces: {
      Tỵ: ['Huynh Đệ', 'Lâm Quan', 15, 'Vũ Khúc, Phá Quân, Văn Khúc, Hữu Bật, Hóa Quyền, Hóa Khoa, Hồng Loan, Thiên Trù, LN Văn Tinh, Long Đức, Đại Hao'],
      Ngọ: ['Mệnh', 'Quan Đới', 5, 'Thái Dương, Thiên Thọ, Thiên Y, Hóa Kỵ, Thiên Diêu, Đẩu Quân, Bạch Hổ, Bệnh Phù'],
      Mùi: ['Phụ Mẫu', 'Mộc Dục', 115, 'Thiên Phủ, Thiên Việt, Đường Phù, Thai Phụ, Thiên Quan, Thiên Đức, Phúc Đức, Hỉ Thần, Quả Tú'],
      Thân: ['Phúc Đức', 'Trường Sinh', 105, 'Thiên Cơ, Thái Âm, Thiên Mã, Thiên Khốc, Điếu Khách, Phi Liêm'],
      Dậu: ['Điền Trạch', 'Dưỡng', 95, 'Tử Vi, Tham Lang, Văn Xương, Tả Phụ, Thiên Phúc, Tấu Thư, Lưu Hà, Trực Phù'],
      Tuất: ['Quan Lộc', 'Thai', 85, 'Cự Môn, Quốc Ấn, Hoa Cái, Địa Không, Địa Võng, Thái Tuế, Tướng Quân'],
      Hợi: ['Nô Bộc', 'Tuyệt', 75, 'Thiên Tướng, Ân Quang, Thiên Hỉ, Thiếu Dương, Cô Thần, Thiên Thương, Thiên Không, Kiếp Sát, Tiểu Hao'],
      Tý: ['Thiên Di', 'Mộ', 65, 'Thiên Lương, Tam Thai, Phượng Các, Địa Giải, Giải Thần, Thanh Long, Hỏa Tinh, Địa Kiếp, Tang Môn'],
      Sửu: ['Tật Ách', 'Tử', 55, 'Liêm Trinh, Thất Sát, Hóa Lộc, Thiên Khôi, Thiên Giải, Thiếu Âm, Lực Sĩ, Đà La, Thiên Sứ, Phá Toái'],
      Dần: ['Tài Bạch', 'Bệnh', 45, 'Lộc Tồn, Bát Tọa, Long Trì, Bác Sỹ, Thiên Hình, Quan Phù'],
      Mão: ['Tử Tức', 'Suy', 35, 'Thiên Quý, Phong Cáo, Đào Hoa, Nguyệt Đức, Kình Dương, Tử Phù, Quan Phủ'],
      Thìn: ['Phu Thê', 'Đế Vượng', 25, 'Thiên Đồng, Thiên Tài, Linh Tinh, Thiên Hư, Thiên La, Tuế Phá, Phục Binh'],
    },
  },
  {
    name: 'thuha22 · 28/6/1987 08:30 nam · 3/6 Đinh Mão', birth: [1987, 6, 28, 8, 'male'],
    menh: 'Mão', than: 'Hợi', cuc: 'Kim Tứ Cục', menhChu: 'Văn Khúc', thanChu: 'Thiên Đồng', tuan: 'Tuất Hợi', triet: 'Dần Mão',
    palaces: {
      Tỵ: ['Phúc Đức', 'Trường Sinh', 104, 'Liêm Trinh, Tham Lang, Hữu Bật, Thiên Mã, Thiên Trù, Lực Sĩ, Đà La, Hỏa Tinh, Cô Thần, Phá Toái, Tang Môn'],
      Ngọ: ['Điền Trạch', 'Dưỡng', 94, 'Cự Môn, Văn Xương, Lộc Tồn, Thiên Hỉ, Phong Cáo, Thiên Tài, Thiên Y, Thiếu Âm, Bác Sỹ, Hóa Kỵ, Thiên Diêu'],
      Mùi: ['Quan Lộc', 'Thai', 84, 'Thiên Tướng, Ân Quang, Thiên Quý, Long Trì, Phượng Các, Giải Thần, Hoa Cái, Kình Dương, Địa Không, Quan Phù, Quan Phủ'],
      Thân: ['Nô Bộc', 'Tuyệt', 74, 'Thiên Đồng, Thiên Lương, Văn Khúc, Hóa Quyền, Nguyệt Đức, Thiên Thương, Kiếp Sát, Lưu Hà, Tử Phù, Phục Binh'],
      Dậu: ['Thiên Di', 'Mộ', 64, 'Vũ Khúc, Thất Sát, Tả Phụ, Thiên Việt, LN Văn Tinh, Thiên Hư, Tuế Phá, Đại Hao'],
      Tuất: ['Tật Ách', 'Tử', 54, 'Thái Dương, Thai Phụ, Long Đức, Thiên Sứ, Địa Võng, Bệnh Phù'],
      Hợi: ['Tài Bạch', 'Bệnh', 44, 'Thiên Khôi, Tam Thai, Đường Phù, Thiên Phúc, Hỉ Thần, Bạch Hổ'],
      Tý: ['Tử Tức', 'Suy', 34, 'Thiên Cơ, Hóa Khoa, Hồng Loan, Địa Giải, Đào Hoa, Thiên Đức, Phúc Đức, Phi Liêm'],
      Sửu: ['Phu Thê', 'Đế Vượng', 24, 'Tử Vi, Phá Quân, Thiên Giải, Tấu Thư, Quả Tú, Điếu Khách'],
      Dần: ['Huynh Đệ', 'Lâm Quan', 14, 'Quốc Ấn, Thiên Thọ, Thiên Quan, Linh Tinh, Thiên Hình, Đẩu Quân, Trực Phù, Tướng Quân'],
      Mão: ['Mệnh', 'Quan Đới', 4, 'Thiên Phủ, Bát Tọa, Địa Kiếp, Thiên Khốc, Thái Tuế, Tiểu Hao'],
      Thìn: ['Phụ Mẫu', 'Mộc Dục', 114, 'Thái Âm, Hóa Lộc, Thiếu Dương, Thanh Long, Thiên La, Thiên Không'],
    },
  },
]

let bad = 0
const eq = (what: string, got: unknown, want: unknown) => { if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log(`  ✗ ${what}: ${JSON.stringify(got)}, Lyso ${JSON.stringify(want)}`) } }
const sort = (s: string[]) => [...s].sort((a, b) => a.localeCompare(b, 'vi'))
for (const f of FIXTURES) {
  console.log(f.name)
  const c = tuvi(...f.birth), n0 = bad
  eq('Mệnh', CHI[c.menh], f.menh); eq('Thân', CHI[c.than], f.than); eq('Cục', c.cucName, f.cuc)
  eq('Mệnh chủ', c.menhChu, f.menhChu); eq('Thân chủ', c.thanChu, f.thanChu)
  eq('Tuần', c.tuan.map((b) => CHI[b]).join(' '), f.tuan); eq('Triệt', sort(c.triet.map((b) => CHI[b])).join(' '), sort(f.triet.split(' ')).join(' '))
  for (const p of c.palaces) {
    const [name, stage, decade, stars] = f.palaces[CHI[p.branch]], want = sort(stars.split(', ')), got = sort(p.stars)
    eq(`${CHI[p.branch]} cung`, [p.name, p.stage, p.decade], [name, stage, decade])
    const missing = want.filter((s) => !got.includes(s)), extra = got.filter((s) => !want.includes(s))
    if (missing.length || extra.length) { bad++; console.log(`  ✗ ${CHI[p.branch]}: thiếu ${missing.join(', ') || '–'} · thừa ${extra.join(', ') || '–'}`) }
  }
  const total = c.palaces.reduce((n, p) => n + p.stars.length, 0)
  console.log(bad === n0 ? `  ✓ khớp cả ${total} sao` : '')
}
assert.equal(bad, 0, `${bad} chỗ lệch với Lyso`)
