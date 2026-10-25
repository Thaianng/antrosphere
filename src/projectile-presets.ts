import type { Text } from './planet-environments.ts'
import type { ImpactInput, ProjectileKind } from './impact-physics.ts'

export type ProjectilePreset = Readonly<{
  id: string; name: string; category: 'asteroid' | 'comet' | 'impactor'; kind: ProjectileKind
  massKg: number; densityKgM3: number; note: Text; source: string
}>
const sphereMass = (diameterMetres: number, density: number): number => Math.PI / 6 * diameterMetres ** 3 * density

/** Reference snapshots checked 2026-10-25. Historical sizes and assumed densities are explicit scenarios. */
export const PROJECTILE_PRESETS: readonly ProjectilePreset[] = [
  { id: 'bennu', name: '101955 Bennu', category: 'asteroid', kind: 'rock', massKg: 7.329e10, densityKgM3: 1190,
    note: ['OSIRIS-REx reference: mass 7.329 × 10¹⁰ kg and bulk density 1,190 kg/m³. A porous rubble-pile asteroid.', 'Tham chiếu OSIRIS-REx: khối lượng 7,329 × 10¹⁰ kg, mật độ toàn khối 1.190 kg/m³. Tiểu hành tinh đá vụn, có nhiều lỗ rỗng.'],
    source: 'https://arcnav.psi.edu/urn:nasa:pds:context:target:asteroid.101955_bennu' },
  { id: 'ryugu', name: '162173 Ryugu', category: 'asteroid', kind: 'rock', massKg: 4.5e11, densityKgM3: 1190,
    note: ['Hayabusa2 reference: estimated mass 4.50 × 10¹¹ kg; bulk density 1,190 kg/m³, including internal voids.', 'Tham chiếu Hayabusa2: khối lượng ước tính 4,50 × 10¹¹ kg; mật độ toàn khối 1.190 kg/m³, đã tính cả các khoảng rỗng.'],
    source: 'https://curation.isas.jaxa.jp/en/research/hayabusa2/' },
  { id: 'apophis', name: '99942 Apophis', category: 'asteroid', kind: 'rock', massKg: sphereMass(340, 3000), densityKgM3: 3000,
    note: ['Model: NASA mean diameter ~340 m, with an assumed density of 3,000 kg/m³ to estimate mass. This is a hypothetical experiment, not its predicted orbit.', 'Mô hình: đường kính trung bình ~340 m theo NASA; giả định mật độ 3.000 kg/m³ để tính khối lượng. Đây là thí nghiệm giả định, không phải quỹ đạo dự báo của Apophis.'],
    source: 'https://science.nasa.gov/solar-system/asteroids/apophis-facts/' },
  { id: 'itokawa', name: '25143 Itokawa', category: 'asteroid', kind: 'rock', massKg: 3.51e10, densityKgM3: 1900,
    note: ['Hayabusa reference: mass 3.51 × 10¹⁰ kg and bulk density ~1,900 kg/m³. The displayed diameter is a sphere of equivalent volume.', 'Tham chiếu Hayabusa: khối lượng 3,51 × 10¹⁰ kg, mật độ toàn khối ~1.900 kg/m³. Đường kính hiển thị thuộc quả cầu có thể tích tương đương.'],
    source: 'https://arcnav.psi.edu/urn:nasa:pds:context:target:asteroid.25143_itokawa' },
  { id: 'halley', name: '1P/Halley', category: 'comet', kind: 'comet', massKg: Math.PI / 6 * 15000 * 8000 * 8000 * 600, densityKgM3: 600,
    note: ['Model based on NASA’s ~15 × 8 km nucleus: assume an 8 km third axis and 600 kg/m³ density. Mass is inferred from this ellipsoid, not directly measured.', 'Mô hình từ nhân ~15 × 8 km theo NASA: giả định trục thứ ba 8 km và mật độ 600 kg/m³. Khối lượng suy từ khối ellipsoid này, không phải số đo trực tiếp.'],
    source: 'https://science.nasa.gov/solar-system/comets/1p-halley/' },
  { id: '67p', name: '67P/Churyumov–Gerasimenko', category: 'comet', kind: 'comet', massKg: 9.982e12, densityKgM3: 533,
    note: ['Rosetta reference: mass ~9.982 × 10¹² kg and bulk density 533 kg/m³. The displayed nucleus approximates its two-lobed silhouette; diameter is volume-equivalent.', 'Tham chiếu Rosetta: khối lượng ~9,982 × 10¹² kg, mật độ toàn khối 533 kg/m³. Hình hiển thị xấp xỉ nhân hai thùy; đường kính là giá trị tương đương thể tích.'],
    source: 'https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Inside_Rosetta_s_comet' },
  { id: 'chelyabinsk', name: 'Chelyabinsk · 2013', category: 'impactor', kind: 'rock', massKg: 1.2e7, densityKgM3: 3340,
    note: ['Estimated incoming body: ~12,000 metric tonnes and ~19 m; density ~3,340 kg/m³ inferred from those values. Atmospheric breakup is estimated separately; this is not a reconstruction of the historical event.', 'Vật thể trước khi vào khí quyển được ước tính ~12.000 tấn, ~19 m; suy ra mật độ ~3.340 kg/m³. Vỡ trong khí quyển được ước tính riêng; không tái dựng chính xác sự kiện lịch sử.'],
    source: 'https://doi.org/10.1017/S1743921316002982' },
  { id: 'tunguska', name: 'Tunguska · 1908', category: 'impactor', kind: 'rock', massKg: sphereMass(60, 3000), densityKgM3: 3000,
    note: ['Scenario: a 60 m rocky body with assumed density 3,000 kg/m³, within published 50–80 m size estimates. The historical airburst and composition remain model-dependent.', 'Kịch bản: vật thể đá 60 m, giả định mật độ 3.000 kg/m³, trong khoảng ước tính 50–80 m. Thành phần và vụ nổ trên không phụ thuộc mô hình; mô hình này chỉ ước tính khí quyển.'],
    source: 'https://ntrs.nasa.gov/citations/20190002844' },
  { id: 'meteor-crater', name: 'Meteor Crater / Canyon Diablo', category: 'impactor', kind: 'iron', massKg: sphereMass(50, 7800), densityKgM3: 7800,
    note: ['Scenario for the original Meteor Crater impactor: choose 50 m from NASA’s ~40–50 m estimate and assume iron-nickel density 7,800 kg/m³. Not a recovered fragment.', 'Kịch bản vật thể ban đầu tạo Meteor Crater: chọn 50 m trong khoảng ~40–50 m của NASA, giả định mật độ sắt–nickel 7.800 kg/m³. Đây không phải một mảnh thiên thạch nhặt được.'],
    source: 'https://www.nasa.gov/solar-system/asteroid-day-and-impact-craters/' },
  { id: 'chicxulub', name: 'Chicxulub', category: 'impactor', kind: 'rock', massKg: sphereMass(12000, 2600), densityKgM3: 2600,
    note: ['Scenario: a 12 km asteroid within LPI’s 10–15 km estimate, assuming 2,600 kg/m³ density. This does not recreate the original impact angle, atmosphere or extinction effects.', 'Kịch bản: tiểu hành tinh 12 km trong khoảng ước tính 10–15 km của LPI, giả định mật độ 2.600 kg/m³. Không tái dựng góc rơi, khí quyển hay tác động tuyệt chủng của sự kiện thật.'],
    source: 'https://www.lpi.usra.edu/features/chicxulub/' },
]

/** Reuse reference physical properties while preserving the user's hypothetical trajectory. */
export function applyProjectilePreset(input: ImpactInput, id: string): ImpactInput {
  const preset = PROJECTILE_PRESETS.find(preset => preset.id === id)
  if (!preset) throw new RangeError('Unknown projectile preset.')
  return { ...input, projectileId: preset.id, kind: preset.kind, massKg: preset.massKg, densityKgM3: preset.densityKgM3 }
}
