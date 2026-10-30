type Text = readonly [string, string]
type Visual = { label: Text; note: Text; source: string; latitude: number; longitude: number; altitude: number; imageUV?: readonly [number, number]; map?: string }
export const TEXTURE_CREDIT = 'Solar System Scope / INOVE · CC BY 4.0'
export const TEXTURE_SOURCE = 'https://www.solarsystemscope.com/textures/'

/** Voyager / New Horizons coverage is incomplete; inspection points toward imaged terrain.
 * These are studio-lit map inspections, not a claim about the current illuminated hemisphere. */
const PARTIAL_MOON_VIEWS: Readonly<Record<string, Visual>> = Object.fromEntries(([
  ['miranda', -35, 100, 'https://science.nasa.gov/uranus/moons/miranda/'],
  ['ariel', -35, -20, 'https://science.nasa.gov/uranus/moons/ariel/'],
  ['umbriel', -55, 0, 'https://science.nasa.gov/uranus/moons/umbriel/'],
  ['titania', -45, -130, 'https://science.nasa.gov/uranus/moons/titania/'],
  ['oberon', -45, -135, 'https://science.nasa.gov/uranus/moons/oberon/'],
  ['triton', -35, -120, 'https://science.nasa.gov/neptune/moons/triton/'],
  ['charon', 30, 120, 'https://science.nasa.gov/dwarf-planets/pluto/moons/charon/'],
] as const).map(([id, latitude, longitude, source]) => [id, {
  label: ['See the imaged terrain', 'Xem phần bề mặt đã được chụp'] as Text,
  latitude, longitude, altitude: 2.5, source,
  note: ['Inspection lighting reveals the imaged part of this partial mosaic. Smooth blank areas lack source coverage; fine material shading is illustrative.', 'Ánh sáng quan sát làm rõ phần đã được chụp trên ảnh ghép chưa phủ kín. Vùng trơn thiếu dữ liệu ảnh; chi tiết vật liệu nhỏ là minh họa.'] as Text,
}]))

/** Landmark coordinates match the static source maps; weather is illustrative, not live imagery. */
export const PLANET_VISUALS: Readonly<Record<string, Visual>> = {
  ...PARTIAL_MOON_VIEWS,
  mercury: { label: ['See Caloris Basin', 'Xem bồn địa Caloris'], latitude: 31.4, longitude: 160.3, altitude: .65, map: '4k_mercury.webp', source: 'https://science.nasa.gov/resource/mercurys-caloris-basin/', note: ['Processed MESSENGER-derived map of Caloris. Colors and fine source-map texture are illustrative; measured NASA terrain detail loads at closer range.', 'Bản đồ Caloris đã qua xử lý từ dữ liệu MESSENGER. Màu sắc và chi tiết nhỏ trên ảnh nguồn là minh họa; địa hình đo đạc của NASA tải khi quan sát gần hơn.'] },
  venus: { label: ['See the cloud decks', 'Xem các dải mây'], latitude: -15, longitude: 0, altitude: 1.7, map: '4k_venus_atmosphere.webp', source: 'https://www.esa.int/Science_Exploration/Space_Science/Chasing_clouds_on_Venus', note: ['Cloud-top illustration; cloud markings are enhanced. This view does not reveal the ground through the atmosphere.', 'Minh họa đỉnh mây, có tăng độ rõ các vệt mây. Góc nhìn này không xuyên khí quyển để thấy mặt đất.'] },
  earth: { label: ['See continents and clouds', 'Xem lục địa và mây'], latitude: 15, longitude: 105, altitude: .7, source: 'https://visibleearth.nasa.gov/collection/1484/blue-marble', note: ['Seasonal Blue Marble imagery and a separate cloud layer; surface tiles load when you zoom closer.', 'Ảnh Blue Marble theo mùa và lớp mây riêng; ảnh địa hình chi tiết tải khi tiến gần hơn.'] },
  moon: { label: ['See lunar maria and highlands', 'Xem biển và cao nguyên Mặt Trăng'], latitude: 0, longitude: 0, altitude: .7, source: 'https://trek.nasa.gov/moon/', note: ['Cinematic closeups use a 4K LRO mosaic; NASA terrain tiles add measured relief closer to the surface. Fine shading detail is illustrative, not a measurement of local geology.', 'Góc cận ở Cinematic dùng ảnh ghép LRO 4K; các ô địa hình NASA bổ sung độ cao đo đạc khi quan sát gần bề mặt. Chi tiết đổ bóng nhỏ là minh họa, không phải phép đo địa chất tại chỗ.'] },
  mars: { label: ['See Olympus Mons', 'Xem núi Olympus Mons'], latitude: 18.65, longitude: -133.8, altitude: .9, map: '4k_mars.webp', source: 'https://science.nasa.gov/mars/facts/', note: ['Olympus Mons in a processed global map; fine source-map texture is illustrative. NASA terrain tiles add measured detail closer to the surface.', 'Olympus Mons trên bản đồ toàn cầu đã qua xử lý; chi tiết nhỏ trên ảnh nguồn là minh họa. Các ô địa hình NASA bổ sung chi tiết đo đạc khi quan sát gần bề mặt.'] },
  jupiter: { label: ['See the Great Red Spot', 'Xem Vết Đỏ Lớn'], latitude: -19.62, longitude: -48.24, altitude: .65, imageUV: [.366, .609], map: '4k_jupiter.webp', source: 'https://science.nasa.gov/asset/hubble/observations-of-jupiter-over-time/', note: ['The storm follows its position in the source map and the illustrative jet flow. Its longitude is not a live observation.', 'Vị trí bão theo ảnh nguồn và dòng khí minh họa. Kinh độ này không phải quan trắc trực tiếp theo thời gian thực.'] },
  saturn: { label: ['See the north-polar hexagon', 'Xem lục giác ở cực bắc'], latitude: 86, longitude: 0, altitude: 1.0, map: '4k_saturn.webp', source: 'https://science.nasa.gov/mission/cassini/science/saturn/hexagon-in-motion/', note: ['North-polar jet and vortex are procedural illustrations over the cloud map; the rings remain separate geometry.', 'Dòng khí lục giác và xoáy cực bắc được minh họa trên bản đồ mây; vành đai là hình học riêng.'] },
  uranus: { label: ['See the sunlit polar region', 'Xem vùng cực hướng Mặt Trời'], latitude: 70, longitude: 0, altitude: 1.7, source: 'https://www.nasa.gov/solar-system/nasas-webb-scores-another-ringed-world-with-new-image-of-uranus/', note: ['Enhanced cloud map with an illustrative pale greenish-blue visible-light palette guided by Oxford’s 2024 reconstruction, not calibrated true color. Polar haze and faint bands have illustrative contrast; infrared images show more detail.', 'Bản đồ mây tăng tương phản với tông xanh lam pha lục nhạt minh họa cho ánh sáng khả kiến, tham khảo tái dựng Oxford năm 2024, không phải màu thực đã hiệu chuẩn. Mù cực và các dải mờ có độ tương phản minh họa; ảnh hồng ngoại cho thấy nhiều chi tiết hơn.'] },
  neptune: { label: ['See the Voyager-era dark spot', 'Xem Vết Tối thời Voyager'], latitude: -15.48, longitude: 16.92, altitude: .65, imageUV: [.547, .586], source: 'https://science.nasa.gov/missions/hubble/hubble-tracks-the-lifecycle-of-giant-storms-on-neptune/', note: ['Historical Voyager-era map with an illustrative pale greenish-blue visible-light palette, slightly bluer than Uranus, guided by Oxford’s 2024 reconstruction; not calibrated true color. The 1989 Great Dark Spot disappeared; this is not a map of today’s storms.', 'Bản đồ lịch sử thời Voyager với tông xanh lam pha lục nhạt minh họa cho ánh sáng khả kiến, hơi xanh lam hơn Sao Thiên Vương, tham khảo tái dựng Oxford năm 2024; không phải màu thực đã hiệu chuẩn. Vết Tối Lớn năm 1989 đã biến mất; đây không phải bản đồ các cơn bão hiện nay.'] },
}

/** Image rows start at north; SphereGeometry UV v starts at south with Texture.flipY=true. */
export function imageVortex(u: number, row: number, ru: number, rv: number, spin: number): [number, number, number, number, number] {
  return [u, 1 - row, ru, rv, spin]
}

export type DetailTextureProfile = { file: string; width: number; height: number; fallbacks: readonly string[] }
const SOURCE_8K: Readonly<Record<string, string>> = { mercury: '8k_mercury.webp', mars: '8k_mars.webp' }

/** Genuine source resolution only. Earth keeps its seasonal pipeline; 2K previews/base maps stay resident. */
export function detailTextureProfile(id: string, quality: string, saveData: boolean, maxTextureSize: number): DetailTextureProfile | null {
  const base = PLANET_VISUALS[id]?.map
  if (quality !== 'cinematic' || saveData || !(maxTextureSize >= 4096) || !base) return null
  return maxTextureSize >= 8192 && SOURCE_8K[id]
    ? { file: SOURCE_8K[id], width: 8192, height: 4096, fallbacks: [base] }
    : { file: base, width: 4096, height: 2048, fallbacks: [] }
}

/** Compatibility for callers that only need a single URL; profiles also supply bounded error fallback. */
export function detailTexture(id: string, quality: string, saveData: boolean, maxTextureSize: number): string | null {
  return detailTextureProfile(id, quality, saveData, maxTextureSize)?.file ?? null
}

/** Mirror windAt in the shader, including the same band midpoints and smooth jet edges. */
export function visualSite(id: string, body: { radius: number; weather?: { bands: readonly (readonly [number, number])[]; edge: number } }, days: number, sunPole: number) {
  const detail = PLANET_VISUALS[id]
  let latitude = detail.latitude, longitude = detail.longitude
  if (detail.imageUV && body.weather) {
    const [u, row] = detail.imageUV, { bands, edge } = body.weather
    latitude = 90 - row * 180
    const velocity = (i: number): number => bands[i][1] * 86400 / (2 * Math.PI * body.radius * 1000 * Math.max(.1, Math.cos((bands[i][0] + (bands[i + 1]?.[0] ?? 90)) / 2 * Math.PI / 180)))
    let speed = velocity(0)
    for (let i = 1; i < bands.length; i++) { const f = Math.max(0, Math.min(1, (latitude - bands[i][0] + edge) / (2 * edge))); speed += (velocity(i) - speed) * f * f * (3 - 2 * f) }
    longitude = ((u + speed * days) * 360 % 360 + 360) % 360 - 180
  }
  if (id === 'uranus') latitude *= sunPole < 0 ? -1 : 1
  return { latitude, longitude }
}
