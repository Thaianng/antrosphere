type Text = readonly [string, string]
type Visual = { label: Text; note: Text; source: string; latitude: number; longitude: number; altitude: number; imageUV?: readonly [number, number]; map?: string }
export const TEXTURE_CREDIT = 'Solar System Scope / INOVE · CC BY 4.0'
export const TEXTURE_SOURCE = 'https://www.solarsystemscope.com/textures/'

/** Landmark coordinates match the static source maps; weather is illustrative, not live imagery. */
export const PLANET_VISUALS: Readonly<Record<string, Visual>> = {
  mercury: { label: ['See Caloris Basin', 'Xem bồn địa Caloris'], latitude: 31.4, longitude: 160.3, altitude: .65, map: '4k_mercury.webp', source: 'https://science.nasa.gov/resource/mercurys-caloris-basin/', note: ['Impact basin in the MESSENGER map. Colours and inspection lighting help reveal its structure.', 'Bồn địa va chạm trên bản đồ MESSENGER. Màu sắc và ánh sáng quan sát giúp thấy cấu trúc.'] },
  venus: { label: ['See the cloud decks', 'Xem các dải mây'], latitude: -15, longitude: 0, altitude: 1.7, map: '4k_venus_atmosphere.webp', source: 'https://www.esa.int/Science_Exploration/Space_Science/Chasing_clouds_on_Venus', note: ['Cloud-top illustration; cloud markings are enhanced. This view does not reveal the ground through the atmosphere.', 'Minh họa đỉnh mây, có tăng độ rõ các vệt mây. Góc nhìn này không xuyên khí quyển để thấy mặt đất.'] },
  earth: { label: ['See continents and clouds', 'Xem lục địa và mây'], latitude: 15, longitude: 105, altitude: .7, source: 'https://visibleearth.nasa.gov/collection/1484/blue-marble', note: ['Seasonal Blue Marble imagery and a separate cloud layer; surface tiles load when you zoom closer.', 'Ảnh Blue Marble theo mùa và lớp mây riêng; ảnh địa hình chi tiết tải khi tiến gần hơn.'] },
  mars: { label: ['See Olympus Mons', 'Xem núi Olympus Mons'], latitude: 18.65, longitude: -133.8, altitude: .9, map: '4k_mars.webp', source: 'https://science.nasa.gov/mars/facts/', note: ['The Olympus Mons region in the global map; NASA terrain imagery adds detail at closer range.', 'Vùng Olympus Mons trên bản đồ toàn cầu; ảnh địa hình NASA bổ sung chi tiết khi quan sát gần hơn.'] },
  jupiter: { label: ['See the Great Red Spot', 'Xem Vết Đỏ Lớn'], latitude: -19.62, longitude: -48.24, altitude: .65, imageUV: [.366, .609], map: '4k_jupiter.webp', source: 'https://science.nasa.gov/asset/hubble/observations-of-jupiter-over-time/', note: ['The storm follows its position in the source map and the illustrative jet flow. Its longitude is not a live observation.', 'Vị trí bão theo ảnh nguồn và dòng khí minh họa. Kinh độ này không phải quan trắc trực tiếp theo thời gian thực.'] },
  saturn: { label: ['See the north-polar hexagon', 'Xem lục giác ở cực bắc'], latitude: 86, longitude: 0, altitude: 1.0, map: '4k_saturn.webp', source: 'https://science.nasa.gov/mission/cassini/science/saturn/hexagon-in-motion/', note: ['North-polar jet and vortex are procedural illustrations over the cloud map; the rings remain separate geometry.', 'Dòng khí lục giác và xoáy cực bắc được minh họa trên bản đồ mây; vành đai là hình học riêng.'] },
  uranus: { label: ['See the sunlit polar region', 'Xem vùng cực hướng Mặt Trời'], latitude: 70, longitude: 0, altitude: 1.7, source: 'https://www.nasa.gov/solar-system/nasas-webb-scores-another-ringed-world-with-new-image-of-uranus/', note: ['A subtle polar hood and faint bands. Their contrast is illustrative; infrared images reveal features that are less distinct in visible light.', 'Mũ cực và các dải mây mờ có độ tương phản minh họa; ảnh hồng ngoại cho thấy những nét khó thấy hơn trong ánh sáng khả kiến.'] },
  neptune: { label: ['See the Voyager-era dark spot', 'Xem Vết Tối thời Voyager'], latitude: -15.48, longitude: 16.92, altitude: .65, imageUV: [.547, .586], source: 'https://science.nasa.gov/missions/hubble/hubble-tracks-the-lifecycle-of-giant-storms-on-neptune/', note: ['Historical Voyager-era map. The 1989 Great Dark Spot disappeared; this is not a map of today’s storms.', 'Bản đồ thời Voyager. Vết Tối Lớn năm 1989 đã biến mất; đây không phải bản đồ các cơn bão hiện nay.'] },
}

/** Image rows start at north; SphereGeometry UV v starts at south with Texture.flipY=true. */
export function imageVortex(u: number, row: number, ru: number, rv: number, spin: number): [number, number, number, number, number] {
  return [u, 1 - row, ru, rv, spin]
}

export type DetailTextureProfile = { file: string; width: number; height: number; fallbacks: readonly string[] }
/** Genuine source resolution. Keep weaker devices on 4K and retain one bounded error fallback. */
export function detailTextureProfile(id: string, quality: string, saveData: boolean, maxTextureSize: number): DetailTextureProfile | null {
  const base = PLANET_VISUALS[id]?.map
  if (quality !== 'cinematic' || saveData || !(maxTextureSize >= 4096) || !base) return null
  return id === 'mercury' && maxTextureSize >= 8192
    ? { file: '8k_mercury.webp', width: 8192, height: 4096, fallbacks: [base] }
    : { file: base, width: 4096, height: 2048, fallbacks: [] }
}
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
