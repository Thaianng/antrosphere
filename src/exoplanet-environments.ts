import { ENVIRONMENTS, type EnvironmentTarget, type ExoplanetReference, type PlanetEnvironment, type ResolvedEnvironment, type Text } from './planet-environments.ts'
import { EXOPLANET_OBSERVATIONS } from './exoplanet-observations.ts'

const ARCHIVE = 'https://exoplanetarchive.ipac.caltech.edu/'
const UNKNOWN: Text = ['Not determined', 'Chưa xác định']
type ExoplanetWorld = 4 | 6 | 8 | 9 | 10 | 11

/** A size/temperature-based illustration policy, not a determination of composition or climate. */
export function exoplanetWorld(reference: ExoplanetReference): ExoplanetWorld {
  const { radiusEarth: radius, equilibriumKelvin: temperature } = reference
  if (radius === null || temperature === null) return 11
  if (radius > 6) return 4
  if (radius > 2.2) return 6
  if (temperature >= 1500) return 8
  if (temperature < 180) return 9
  return 10
}

function planetSeed(name: string): number {
  let hash = 2166136261
  for (const character of name) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619)
  return hash >>> 0
}

/** Validate the selected catalogue record at the lazy feature boundary; missing scientific values remain null. */
export function resolveEnvironment(target: EnvironmentTarget): ResolvedEnvironment {
  if (!Number.isFinite(target.radiusKm) || target.radiusKm <= 0) throw new RangeError(`Invalid rendering radius for ${target.id}: ${target.radiusKm} km.`)
  if (target.exoplanet === null) {
    const entry = Object.entries(ENVIRONMENTS).find(([id]) => id === target.id)
    if (!entry) throw new RangeError(`No NASA environment is defined for Solar System object ${target.id}.`)
    const planet = entry[1]
    return { planet, catalogue: null, scene: { world: planet.world, seed: planet.world + 37, kelvin: planet.levels[0].kelvin, starKelvin: null, sunAngularRadius: null } }
  }
  if (!target.name.trim() || target.id !== `pl:${target.name}`) throw new TypeError(`Exoplanet identifier ${target.id} does not match catalogue name ${target.name}.`)
  const reference = target.exoplanet
  for (const field of ['radiusEarth', 'massEarth', 'equilibriumKelvin', 'semiMajorAu', 'starKelvin', 'starRadiusSolar'] as const) {
    const value = reference[field]
    if (value !== null && (!Number.isFinite(value) || value <= 0)) throw new RangeError(`Invalid NASA catalogue value for ${target.name}: ${field}=${value}; expected a positive number or null.`)
  }
  const observation = EXOPLANET_OBSERVATIONS.get(target.name)
  const world = observation ? observation.world : exoplanetWorld(reference)
  const titles: Record<ExoplanetWorld | 5 | 7, Text> = {
    4: ['A hypothetical giant cloudscape', 'Giả thuyết biển mây hành tinh khổng lồ'],
    6: ['A hypothetical Neptune-like atmosphere', 'Giả thuyết khí quyển kiểu Hải Vương'],
    5: ['A hypothetical warm giant atmosphere', 'Giả thuyết khí quyển hành tinh khí ấm'],
    7: ['A hypothetical blue stormscape', 'Giả thuyết biển mây bão xanh'],
    8: ['A hypothetical molten landscape', 'Giả thuyết bề mặt nóng chảy'],
    9: ['A hypothetical frozen landscape', 'Giả thuyết bề mặt đóng băng'],
    10: ['A hypothetical bare-rock landscape', 'Giả thuyết bề mặt đá trần'],
    11: ['An unclassified world', 'Thế giới chưa đủ dữ liệu để phân loại'],
  }
  const planet: PlanetEnvironment = {
    world, name: [target.name, target.name], title: titles[world], composition: observation ? observation.composition : UNKNOWN, wind: UNKNOWN,
    nature: ['Exoplanet · surface and weather are not established by this catalogue', 'Ngoại hành tinh · danh mục này chưa xác định bề mặt và thời tiết'],
    phenomenon: observation ? observation.phenomenon : ['This scene is one possible illustration suggested by the catalogue radius and temperature, not an observed surface. Size alone cannot establish an atmosphere, ocean, ice or lava. Wind motion is illustrative, not a measured speed.', 'Cảnh là một giả thuyết minh họa dựa trên bán kính và nhiệt độ trong danh mục, không phải bề mặt đã quan sát. Chỉ kích thước không xác nhận khí quyển, đại dương, băng hay dung nham. Chuyển động gió là minh họa, không phải vận tốc đã đo.'],
    levels: [{ id: 'hypothesis', name: ['Illustrative scenario', 'Cảnh theo giả thuyết'], pressureBar: null, pressureBound: 'value', kelvin: reference.equilibriumKelvin,
      reference: ['Catalogue equilibrium/effective temperature; not a surface or atmospheric-layer measurement', 'Nhiệt độ cân bằng/hiệu dụng trong danh mục; không phải số đo mặt đất hay một tầng khí quyển'],
      description: ['The composite catalogue can include model-derived values and different publications. Missing values remain unknown. No pressure, atmospheric percentages or ocean are inferred. When radius or temperature is absent, the view is a neutral, unclassified globe.', 'Danh mục tổng hợp có thể chứa giá trị suy từ mô hình và các công bố khác nhau. Giá trị thiếu giữ nguyên chưa xác định. Không suy ra áp suất, tỷ lệ khí hay đại dương. Nếu thiếu bán kính hoặc nhiệt độ, cảnh là quả cầu trung tính chưa phân loại.'] }],
    sources: [{ title: 'NASA · Planet record', url: `${ARCHIVE}overview/${encodeURIComponent(target.name)}` }, ...(observation ? [{ title: 'NASA · Atmospheric study', url: observation.source }] : []), { title: 'NASA · Parameter definitions', url: `${ARCHIVE}docs/API_TD_columns.html` }, { title: 'NASA · Planet types', url: 'https://science.nasa.gov/exoplanets/planet-types/' }],
  }
  return { planet, catalogue: reference, scene: { world, seed: planetSeed(target.name), kelvin: reference.equilibriumKelvin, starKelvin: reference.starKelvin,
    sunAngularRadius: reference.starRadiusSolar !== null && reference.semiMajorAu !== null ? Math.atan(0.00465047 * reference.starRadiusSolar / reference.semiMajorAu) : null } }
}
