// Fuels, atmosphere, missions. Figures are real-world class values (sources in game/README.md); anything simplified is marked.
export type FuelId = 'bp' | 'eth' | 'ker' | 'hyd'
export interface Engine { fSl: number; fVac: number; ve: number; mass: number }   // N, N, m/s (vacuum), kg
export interface Fuel {
  id: FuelId; name: string; short: string; density: number; tank: number   // kg/m³ (mixture); dry tank kg per kg propellant
  solid: boolean; cost: number; first: Engine; upper: Engine; like: string
  flame: [number, number, number]; pMax: number; note: string
}
const E = (slKn: number, vacKn: number, ve: number, mass: number): Engine => ({ fSl: slKn * 1e3, fVac: vacKn * 1e3, ve, mass })
export const FUELS: Record<FuelId, Fuel> = {
  bp: { id: 'bp', name: 'Thuốc súng', short: 'Thuốc súng', density: 1700, tank: 0.3, solid: true, cost: 0, first: E(60, 66, 880, 60), upper: E(20, 22, 900, 25), like: 'pháo thăng thiên',
    flame: [1, 0.55, 0.2], pMax: 22, note: 'Rẻ, châm là cháy, nhưng khí phụt ra chậm. Đã cháy thì không tắt được.' },
  eth: { id: 'eth', name: 'Cồn + oxy lỏng', short: 'Cồn', density: 1000, tank: 0.12, solid: false, cost: 2, first: E(265, 312, 2350, 950), upper: E(48, 50, 2550, 190), like: 'tên lửa đầu tiên chạm vũ trụ, thập niên 1940',
    flame: [1, 0.62, 0.3], pMax: 34, note: 'Cồn pha nước nên buồng đốt mát hơn, dễ làm. Khí phụt ra nhanh gấp hơn hai lần thuốc súng.' },
  ker: { id: 'ker', name: 'Dầu hoả + oxy lỏng', short: 'Dầu hoả', density: 1020, tank: 0.045, solid: false, cost: 4, first: E(845, 932, 3050, 560), upper: E(118, 120, 3350, 190), like: 'nhiều tên lửa hạng nặng ngày nay',
    flame: [1, 0.5, 0.15], pMax: 100, note: 'Đặc nên thùng nhỏ, lực đẩy rất lớn. Hợp nhất với tầng một.' },
  hyd: { id: 'hyd', name: 'Hydro + oxy lỏng', short: 'Hydro', density: 360, tank: 0.1, solid: false, cost: 6, first: E(960, 1180, 4250, 1800), upper: E(108, 110, 4420, 190), like: 'tầng trên của nhiều tên lửa bay xa',
    flame: [0.62, 0.74, 1], pMax: 130, note: 'Khí phụt ra nhanh nhất. Đổi lại hydro lỏng loãng và phải giữ ở −253 °C nên thùng rất to.' }
}
export const FUEL_IDS: FuelId[] = ['bp', 'eth', 'ker', 'hyd']

// --- Earth ---
export const MU = 3.986004418e14, RE = 6371000, G0 = 9.80665
export const SITE = { lat: 11.3918, lon: 109.0009 }
export const V_ROT = 465.1 * Math.cos(SITE.lat * Math.PI / 180)   // the ground's eastward speed at the pad, m/s
export const OMEGA = V_ROT / RE

// US Standard Atmosphere 1976 to 86 km, then log-linear table to 400 km
const HB = [0, 11000, 20000, 32000, 47000, 51000, 71000, 84852], TB = [288.15, 216.65, 216.65, 228.65, 270.65, 270.65, 214.65, 186.95], LB = [-0.0065, 0, 0.001, 0.0028, 0, -0.0028, -0.002]
const PB = [101325]; for (let i = 0; i < 7; i++) { const dh = HB[i + 1] - HB[i]; PB.push(LB[i] ? PB[i] * (TB[i + 1] / TB[i]) ** (-0.0341632 / LB[i]) : PB[i] * Math.exp(-0.0341632 * dh / TB[i])) }
const HI = [86, 100, 120, 150, 200, 300, 400], RI = [6.96e-6, 5.6e-7, 2.22e-8, 2.08e-9, 2.54e-10, 1.92e-11, 2.8e-12]
export function air(z: number): { rho: number; p: number; a: number } {
  if (z < 0) z = 0
  if (z < 86000) {
    const h = z * 6356766 / (6356766 + z); let i = 0; while (i < 6 && h > HB[i + 1]) i++
    const T = TB[i] + LB[i] * (h - HB[i]), p = LB[i] ? PB[i] * (T / TB[i]) ** (-0.0341632 / LB[i]) : PB[i] * Math.exp(-0.0341632 * (h - HB[i]) / TB[i])
    return { rho: p / (287.053 * T), p, a: Math.sqrt(1.4 * 287.053 * T) }
  }
  const k = z / 1000; if (k >= 600) return { rho: 0, p: 0, a: 280 }
  let i = 0; while (i < HI.length - 2 && k > HI[i + 1]) i++
  const f = (k - HI[i]) / (HI[i + 1] - HI[i]), rho = Math.exp(Math.log(RI[i]) + f * Math.log(RI[i + 1] / RI[i]))
  return { rho, p: rho * 287 * 200, a: 280 }
}
export const dragCd = (M: number) => M < 0.8 ? 0.28 : M < 1.1 ? 0.28 + (M - 0.8) / 0.3 * 0.27 : M < 3 ? 0.55 - (M - 1.1) / 1.9 * 0.25 : M < 6 ? 0.3 - (M - 3) / 3 * 0.08 : 0.22

// --- Missions ---
export interface Mission { id: number; title: string; ask: string; goal: string; payload: number; payloadName: string; padT: number; need: number; maxStages: number; ap: 'up' | 'orbit' }
export const MISSIONS: Mission[] = [
  { id: 1, title: 'Chạm vũ trụ', ask: 'Cần bao nhiêu sức để thoát khỏi lớp không khí?', goal: 'Đưa hộp đo 50 kg vượt mốc 100 km', payload: 50, payloadName: 'Hộp đo 50 kg', padT: 40, need: 2100, maxStages: 3, ap: 'up' },
  { id: 2, title: 'Lên quỹ đạo', ask: 'Vì sao vệ tinh không rơi xuống?', goal: 'Đưa vệ tinh 90 kg bay vòng quanh Trái Đất, chỗ thấp nhất trên 160 km', payload: 90, payloadName: 'Vệ tinh 90 kg', padT: 250, need: 9100, maxStages: 3, ap: 'orbit' }
]
