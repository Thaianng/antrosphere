// The year's star and the age's taboos as the almanacs give them: Cửu Diệu (the star "shining on" one's life this year),
// Tam tai, Kim lâu and Hoang ốc. Not part of Tử Vi đẩu số proper, but read alongside it; all by the lunar age (tuổi mụ,
// the year viewed minus the lunar birth year, plus one) and, for Cửu Diệu, gender.
import type { Gender } from './tuvi.ts'

export type Tone = 'good' | 'bad' | 'mixed'
/** Cửu Diệu by tuổi mụ mod 9 (1, 2, …, 8, 0): men from La Hầu at 10, women from Kế Đô. */
const DIEU: Record<Gender, string[]> = {
  male: ['Mộc Đức', 'La Hầu', 'Thổ Tú', 'Thủy Diệu', 'Thái Bạch', 'Thái Dương', 'Vân Hớn', 'Kế Đô', 'Thái Âm'],
  female: ['Thủy Diệu', 'Kế Đô', 'Vân Hớn', 'Mộc Đức', 'Thái Âm', 'Thổ Tú', 'La Hầu', 'Thái Dương', 'Thái Bạch'],
}
export const DIEU_TONE: Record<string, Tone> = { 'Thái Dương': 'good', 'Thái Âm': 'good', 'Mộc Đức': 'good', 'Thổ Tú': 'mixed', 'Thủy Diệu': 'mixed', 'Vân Hớn': 'mixed', 'La Hầu': 'bad', 'Kế Đô': 'bad', 'Thái Bạch': 'bad' }
export const saoChieuMenh = (age: number, g: Gender) => DIEU[g][age % 9]

/** Tam tai: three years in twelve, by the birth year's triad (Thân Tý Thìn → Dần Mão Thìn, …); 1, 2 or 3 if the year
 *  viewed is one, else 0. Branches Tý = 0. */
export function tamTai(birthBranch: number, viewBranch: number) {
  const start = [2, 11, 8, 5][birthBranch % 4] // Thân Tý Thìn: Dần; Tỵ Dậu Sửu: Hợi; Dần Ngọ Tuất: Thân; Hợi Mão Mùi: Tỵ
  const k = (viewBranch - start + 12) % 12
  return k < 3 ? k + 1 : 0
}
/** Kim lâu: tuổi mụ mod 9 of 1, 3, 6 or 8 (thân, thê, tử, lục súc); null otherwise. */
export const kimLau = (age: number) => ({ 1: 'Kim lâu thân', 3: 'Kim lâu thê', 6: 'Kim lâu tử', 8: 'Kim lâu lục súc' } as Record<number, string>)[age % 9] ?? null
/** Hoang ốc: six in turn, the tens counted first (10 Nhất Cát, 20 Nhì Nghi, …), then one a year; from age 10. */
export const HOANG_OC: [string, Tone][] = [['Nhất Cát', 'good'], ['Nhì Nghi', 'good'], ['Tam Địa Sát', 'bad'], ['Tứ Tấn Tài', 'good'], ['Ngũ Thọ Tử', 'bad'], ['Lục Hoang Ốc', 'bad']]
export const hoangOc = (age: number) => age < 10 ? null : HOANG_OC[(Math.floor(age / 10) - 1 + (age % 10)) % 6]
