import { GROUND_OBSERVATORIES } from './ground-observatories'
import { SPACE_OBSERVATORIES } from './space-observatories'
import { PLANETARY_MISSIONS } from './planetary-missions'
import { BODIES } from './bodies'
import { MERCURY_MISSIONS } from './mercury-missions'

export type MissionText = readonly [string, string]
export type MissionKind = 'probe' | 'orbiter' | 'flyby' | 'lander' | 'rover' | 'aircraft' | 'observatory' | 'station' | 'optical' | 'radio' | 'detector' | 'instrument' | 'launcher'
export const MISSION_KINDS: readonly { id: MissionKind; name: MissionText }[] = [
  { id: 'probe', name: ['Probe', 'Thăm dò'] }, { id: 'orbiter', name: ['Orbiter', 'Quỹ đạo'] },
  { id: 'flyby', name: ['Flyby', 'Bay ngang'] }, { id: 'lander', name: ['Lander / probe', 'Đổ bộ / thả'] },
  { id: 'rover', name: ['Rover', 'Xe thám hiểm'] }, { id: 'aircraft', name: ['Aircraft', 'Thiết bị bay'] },
  { id: 'optical', name: ['Optical telescope', 'Kính quang học'] }, { id: 'radio', name: ['Radio telescope', 'Kính vô tuyến'] },
  { id: 'detector', name: ['Other detector', 'Đầu dò khác'] }, { id: 'instrument', name: ['Instrument', 'Thiết bị'] },
  { id: 'observatory', name: ['Observatory', 'Đài quan sát'] }, { id: 'station', name: ['Space station', 'Trạm vũ trụ'] },
  { id: 'launcher', name: ['Launch vehicle', 'Tên lửa đẩy'] },
]
export type SpacecraftMission = { status?: 'planned'; kind: MissionKind; id: string; name: string; destinations: readonly string[]; years: string; agency: string; model: string; credit: MissionText; summary: MissionText; details: readonly MissionText[]; source: string; rotation?: readonly [number, number, number]; setting?: 'ground' | 'space'; site?: MissionText; aliases?: readonly string[] }
export const MISSION_DESTINATIONS: readonly { id: string; name: MissionText; backdrop?: string; note?: MissionText }[] = [
  { id: 'sun', name: ['Sun', 'Mặt Trời'], backdrop: '2k_sun.webp' },
  { id: 'mercury', name: ['Mercury', 'Sao Thủy'], backdrop: '2k_mercury.webp' },
  { id: 'venus', name: ['Venus', 'Sao Kim'], backdrop: '2k_venus_atmosphere.webp' },
  { id: 'moon', name: ['Moon', 'Mặt Trăng'], backdrop: '2k_moon.webp' },
  { id: 'mars', name: ['Mars', 'Sao Hỏa'], backdrop: '2k_mars.webp' },
  { id: 'jupiter', name: ['Jupiter & moons', 'Sao Mộc & vệ tinh'], backdrop: '2k_jupiter.webp' },
  { id: 'titan', name: ['Titan', 'Titan'] },
  { id: 'saturn', name: ['Saturn & moons', 'Sao Thổ & vệ tinh'], backdrop: '2k_saturn.webp' },
  { id: 'uranus', name: ['Uranus', 'Sao Thiên Vương'], backdrop: '2k_uranus.webp', note: ['Only Voyager 2 has visited Uranus: a flyby in 1986. No spacecraft has orbited it.', 'Mới có Voyager 2 bay ngang Sao Thiên Vương năm 1986. Chưa có tàu vào quỹ đạo hành tinh này.'] },
  { id: 'neptune', name: ['Neptune & Triton', 'Sao Hải Vương & Triton'], backdrop: '2k_neptune.webp', note: ['Only Voyager 2 has visited Neptune and Triton: a flyby in 1989.', 'Mới có Voyager 2 bay ngang Sao Hải Vương và Triton năm 1989.'] },
  { id: 'pluto', name: ['Pluto & Kuiper belt', 'Sao Diêm Vương & vành đai Kuiper'], backdrop: 'moons/pluto.webp' },
  { id: 'small-bodies', name: ['Asteroids & comets', 'Tiểu hành tinh & sao chổi'] },
  { id: 'beyond', name: ['Deep space', 'Không gian sâu'] },
  { id: 'ground-observatories', name: ['Ground observatories', 'Đài mặt đất'] },
  { id: 'space-observatories', name: ['Space observatories', 'Kính vũ trụ'], backdrop: 'earth/06_2k.webp' },
  { id: 'earth', name: ['Earth & stations', 'Trái Đất & trạm'], backdrop: 'earth/06_2k.webp' },
]
const nasaCredit: MissionText = ['NASA 3D Resources · original spacecraft model', 'NASA 3D Resources · mô hình tàu gốc']
const reconstructed: MissionText = ['Illustrative reconstruction from agency spacecraft diagrams; not an engineering model', 'Dựng minh họa theo sơ đồ của cơ quan vũ trụ; không phải mô hình kỹ thuật']
// Existing trajectories stay in BODIES. Historical additions below are inspection exhibits only.
const catalogue: readonly [string, readonly string[], string, string, string][] = [
  ['iss', ['earth'], 'NASA / ESA / JAXA / CSA / Roscosmos', 'https://www.nasa.gov/international-space-station/', 'Trạm nghiên cứu có người ở trên quỹ đạo Trái Đất, gồm các mô-đun, giàn khung và hệ thống pin Mặt Trời lớn.'],
  ['hst', ['earth'], 'NASA / ESA', 'https://science.nasa.gov/mission/hubble/', 'Kính thiên văn nghiên cứu từ các hành tinh gần chúng ta tới những thiên hà xa xôi.'],
  ['chandra', ['earth'], 'NASA', 'https://science.nasa.gov/mission/chandra/', 'Đài quan sát tia X, nghiên cứu khí nóng, tàn dư sao và môi trường quanh lỗ đen.'],
  ['swift', ['earth'], 'NASA', 'https://science.nasa.gov/mission/swift/', 'Đài quan sát có thể nhanh chóng hướng về các vụ bùng phát tia gamma.'],
  ['fermi', ['earth'], 'NASA', 'https://science.nasa.gov/mission/fermi/', 'Đài quan sát bầu trời bằng tia gamma năng lượng cao.'],
  ['sdo', ['sun'], 'NASA', 'https://science.nasa.gov/mission/sdo/', 'Quan sát liên tục bề mặt, khí quyển và từ trường Mặt Trời từ quỹ đạo Trái Đất.'],
  ['hinode', ['sun'], 'JAXA / NASA / UK', 'https://science.nasa.gov/mission/hinode/', 'Ba kính thiên văn nghiên cứu quan hệ giữa từ trường và khí quyển Mặt Trời.'],
  ['iris', ['sun'], 'NASA', 'https://science.nasa.gov/mission/iris/', 'Kính thiên văn tử ngoại 20 cm nghiên cứu lớp sắc quyển và vùng chuyển tiếp của khí quyển Mặt Trời.'],
  ['solarorbiter', ['sun', 'venus'], 'ESA / NASA', 'https://www.esa.int/Science_Exploration/Space_Science/Solar_Orbiter/Solar_Orbiter_factsheet', 'Tấm chắn nhiệt đen bảo vệ các thiết bị nhìn qua những cửa nhỏ. Tàu nghiên cứu Mặt Trời và vùng cực từ quỹ đạo nghiêng.'],
  ['tess', ['earth'], 'NASA / MIT', 'https://science.nasa.gov/mission/tess/', 'Bốn camera tìm hành tinh ngoài Hệ Mặt Trời qua những lần chúng đi ngang sao mẹ.'],
  ['jwst', ['earth'], 'NASA / ESA / CSA', 'https://science.nasa.gov/mission/webb/', 'Kính thiên văn hồng ngoại với gương phân đoạn và tấm chắn nhiệt nhiều lớp.'],
  ['voyager1', ['beyond', 'jupiter', 'saturn'], 'NASA / JPL', 'https://science.nasa.gov/mission/voyager/voyager-1/', 'Tàu đã bay qua Sao Mộc, Sao Thổ và đi vào không gian liên sao. Chảo liên lạc, cần đo từ trường và máy phát điện đồng vị là những chi tiết đặc trưng.'],
  ['voyager2', ['beyond', 'jupiter', 'saturn', 'uranus', 'neptune'], 'NASA / JPL', 'https://science.nasa.gov/mission/voyager/voyager-2/', 'Tàu duy nhất đã ghé cả bốn hành tinh khí và băng khổng lồ, trước khi đi vào không gian liên sao.'],
  ['pioneer10', ['beyond', 'jupiter'], 'NASA', 'https://science.nasa.gov/mission/pioneer-10/', 'Tàu đầu tiên vượt vành đai tiểu hành tinh và bay ngang Sao Mộc.'],
  ['pioneer11', ['beyond', 'jupiter', 'saturn'], 'NASA', 'https://science.nasa.gov/mission/pioneer-11/', 'Tàu tiên phong thăm Sao Mộc và là tàu đầu tiên bay ngang Sao Thổ.'],
  ['newhorizons', ['pluto', 'jupiter', 'beyond'], 'NASA / JHUAPL / SwRI', 'https://science.nasa.gov/mission/new-horizons/', 'Khảo sát Sao Diêm Vương và Arrokoth trong vành đai Kuiper.'],
  ['parker', ['sun', 'venus'], 'NASA / JHUAPL', 'https://science.nasa.gov/mission/parker-solar-probe/', 'Tấm chắn nhiệt bảo vệ thiết bị khi tàu nghiên cứu vành nhật hoa. Tàu dùng các lần bay ngang Sao Kim để điều chỉnh quỹ đạo.'],
  ['juno', ['jupiter'], 'NASA / JPL', 'https://science.nasa.gov/mission/juno/', 'Ba cánh pin Mặt Trời đặc trưng cung cấp điện cho tàu nghiên cứu Sao Mộc.'],
  ['cassini', ['saturn', 'jupiter'], 'NASA / ESA / ASI', 'https://science.nasa.gov/mission/cassini/', 'Tàu đã nghiên cứu Sao Thổ, vành đai và các vệ tinh trong 13 năm trên quỹ đạo.'],
  ['galileo', ['jupiter', 'venus'], 'NASA / JPL', 'https://science.nasa.gov/mission/galileo/', 'Tàu đầu tiên vào quỹ đạo Sao Mộc, mang theo thiết bị thả vào khí quyển hành tinh.'],
  ['rosetta', ['small-bodies'], 'ESA', 'https://www.esa.int/Science_Exploration/Space_Science/Rosetta', 'Tàu đã đồng hành với sao chổi 67P và triển khai tàu đổ bộ Philae.'],
  ['mro', ['mars'], 'NASA / JPL', 'https://science.nasa.gov/mission/mars-reconnaissance-orbiter/', 'Quan sát bề mặt Sao Hỏa ở độ phân giải cao và hỗ trợ liên lạc với các tàu trên mặt đất.'],
  ['maven', ['mars'], 'NASA', 'https://science.nasa.gov/mission/maven/', 'Nghiên cứu khí quyển trên cao và quá trình Sao Hỏa mất khí ra không gian.'],
  ['odyssey', ['mars'], 'NASA / JPL', 'https://science.nasa.gov/mission/odyssey/', 'Lập bản đồ thành phần bề mặt, phát hiện băng nước và chuyển tiếp liên lạc ở Sao Hỏa.'],
  ['lro', ['moon'], 'NASA', 'https://science.nasa.gov/mission/lro/', 'Lập bản đồ địa hình Mặt Trăng, nghiên cứu các vùng cực và khảo sát địa điểm hạ cánh.'],
  ['dawn', ['small-bodies'], 'NASA / JPL', 'https://science.nasa.gov/mission/dawn/', 'Động cơ ion đưa tàu vào quỹ đạo quanh cả Vesta và Ceres.'],
  ['near', ['small-bodies'], 'NASA / APL', 'https://science.nasa.gov/mission/near/', 'Tàu đã nghiên cứu Eros từ quỹ đạo và kết thúc bằng lần đáp xuống bề mặt tiểu hành tinh.'],
  ['stardust', ['small-bodies'], 'NASA / JPL', 'https://science.nasa.gov/mission/stardust/', 'Thu bụi sao chổi Wild 2 bằng aerogel rồi đưa mẫu về Trái Đất.'],
  ['deepimpact', ['small-bodies'], 'NASA / JPL', 'https://science.nasa.gov/mission/deep-impact/', 'Tàu mẹ quan sát thiết bị va chạm được thả vào sao chổi Tempel 1.'],
  ['osirisrex', ['small-bodies'], 'NASA', 'https://science.nasa.gov/mission/osiris-rex/', 'Thu mẫu từ Bennu và đưa khoang mẫu về Trái Đất; tàu mẹ tiếp tục hành trình OSIRIS-APEX.'],
  ['ulysses', ['sun', 'jupiter'], 'ESA / NASA', 'https://science.nasa.gov/mission/ulysses/', 'Dùng lực hấp dẫn Sao Mộc để bay ra khỏi mặt phẳng các hành tinh và khảo sát hai cực Mặt Trời.'],
  ['keplertel', ['earth'], 'NASA', 'https://science.nasa.gov/mission/kepler/', 'Tìm hàng nghìn ngoại hành tinh bằng cách đo những thay đổi rất nhỏ trong độ sáng của sao.'],
  ['spitzer', ['earth'], 'NASA', 'https://science.nasa.gov/mission/spitzer/', 'Kính thiên văn hồng ngoại khảo sát bụi lạnh, các vùng tạo sao và ngoại hành tinh.'],
]
function missionKind(id: string): MissionKind {
  if (id === 'iss') return 'station'
  if (['hst', 'chandra', 'swift', 'fermi', 'sdo', 'hinode', 'iris', 'tess', 'jwst', 'keplertel', 'spitzer', 'soho', 'stereo-a', 'stereo-b', 'ace', 'wind'].includes(id)) return 'observatory'
  if (['voyager1', 'voyager2', 'pioneer10', 'pioneer11', 'newhorizons', 'mariner10'].includes(id)) return 'flyby'
  if (['apollo-lm'].includes(id)) return 'lander'
  if (['juno', 'cassini', 'galileo', 'mro', 'maven', 'odyssey', 'lro', 'messenger', 'dawn', 'near', 'magellan', 'venusexpress', 'akatsuki', 'ladee', 'clementine'].includes(id)) return 'orbiter'
  return 'probe'
}
const existing: SpacecraftMission[] = catalogue.flatMap(([id, destinations, agency, source, vn]) => {
  const body = BODIES.find(b => b.id === id)
  if (!body?.model) return []
  return [{ id, kind: missionKind(id), name: body.en ?? body.name, destinations, years: body.facts.find(([k]) => k === 'Launched')?.[1] ?? '', agency, model: body.model.url, credit: ['iris', 'solarorbiter'].includes(id) ? reconstructed : nasaCredit, summary: [body.desc.length > 25 ? body.desc : `${body.desc}. Observes: ${body.facts.find(([k]) => k === 'Observes')?.[1] ?? 'space'}.`, vn] as MissionText, details: [], source }]
})
function exhibit(id: string, name: string, destination: string, years: string, agency: string, summary: MissionText, source: string, illustration = false): SpacecraftMission {
  return { id, kind: missionKind(id), name, destinations: [destination], years, agency, model: `models/${id}.glb`, summary, source, credit: illustration ? reconstructed : nasaCredit, details: [] }
}
const additions: SpacecraftMission[] = [
  { ...exhibit('soho', 'SOHO', 'sun', '1995', 'ESA / NASA', ['Studies the Sun from the Sun–Earth L1 region, including its interior, corona and solar wind.', 'Quan sát cấu trúc bên trong, vành nhật hoa và gió Mặt Trời từ vùng điểm L1 Mặt Trời–Trái Đất.'], 'https://science.nasa.gov/mission/soho/'), details: [['LASCO coronagraphs block the bright solar disc to reveal the faint corona', 'Kính nhật hoa LASCO che đĩa Mặt Trời chói sáng để thấy vành nhật hoa mờ'], ['Contact was lost in June 1998; Arecibo radar helped locate it and control was restored months later', 'Mất liên lạc tháng 6/1998; radar Arecibo giúp định vị và tàu được khôi phục sau vài tháng']] },
  { ...exhibit('stereo-a', 'STEREO-A', 'sun', '2006', 'NASA', ['The STEREO spacecraft orbiting ahead of Earth. With its twin it imaged solar eruptions from two angles, revealing their 3D structure.', 'Tàu STEREO đi trước Trái Đất trên quỹ đạo. Cùng tàu song sinh, nó chụp phun trào Mặt Trời từ hai góc để dựng cấu trúc 3D.'], 'https://science.nasa.gov/mission/stereo/'), model: 'models/stereo.glb', details: [['Orbits the Sun slightly faster than Earth, drifting ahead of it', 'Quay quanh Mặt Trời nhanh hơn Trái Đất một chút nên dần đi trước'], ['Still operating', 'Vẫn đang hoạt động']] },
  { ...exhibit('stereo-b', 'STEREO-B', 'sun', '2006–2018', 'NASA', ['The STEREO spacecraft trailing behind Earth. Its second viewpoint, combined with STEREO-A, gave stereoscopic views of solar eruptions.', 'Tàu STEREO đi sau Trái Đất. Góc nhìn thứ hai của nó, kết hợp với STEREO-A, cho ảnh lập thể của các vụ phun trào.'], 'https://science.nasa.gov/mission/stereo/'), model: 'models/stereo.glb', credit: ['NASA · shared STEREO twin spacecraft model', 'NASA · mô hình chung của cặp tàu STEREO'], details: [['Contact was lost in October 2014; the mission ended in 2018 after recovery attempts', 'Mất liên lạc tháng 10/2014; nhiệm vụ kết thúc năm 2018 sau các nỗ lực khôi phục']] },
  { ...exhibit('genesis', 'Genesis', 'sun', '2001–2004', 'NASA / JPL', ['Collected solar-wind particles near Sun–Earth L1 on ultra-pure wafers, then returned them to Earth in a sample capsule.', 'Thu hạt gió Mặt Trời gần điểm L1 trên các tấm wafer siêu tinh khiết rồi đưa mẫu về Trái Đất bằng khoang mẫu.'], 'https://science.nasa.gov/mission/genesis/', true), details: [['Collected for about 27 months, 2001–2004', 'Thu mẫu khoảng 27 tháng, 2001–2004'], ['In September 2004 the parachute failed to open and the capsule hit the Utah desert; many samples were still recovered for study', 'Tháng 9/2004 dù không bung, khoang mẫu rơi xuống sa mạc Utah; nhiều mẫu vẫn được thu hồi để nghiên cứu']] },
  exhibit('ace', 'ACE', 'sun', '1997', 'NASA', ['Samples particles and magnetic fields in the solar wind near Sun–Earth L1.', 'Đo các hạt và từ trường trong gió Mặt Trời gần điểm L1 Mặt Trời–Trái Đất.'], 'https://science.nasa.gov/mission/ace/'),
  exhibit('wind', 'Wind', 'sun', '1994', 'NASA', ['A spinning observatory measuring the solar wind and its interaction with Earth’s environment.', 'Đài quan sát tự quay, đo gió Mặt Trời và tương tác của nó với môi trường quanh Trái Đất.'], 'https://science.nasa.gov/mission/wind/'),
  exhibit('magellan', 'Magellan', 'venus', '1989–1994', 'NASA / JPL', ['Radar pierced Venus’s opaque clouds to map most of its volcanic surface.', 'Radar xuyên qua lớp mây dày để lập bản đồ phần lớn bề mặt núi lửa của Sao Kim.'], 'https://science.nasa.gov/mission/magellan/'),
  exhibit('venusexpress', 'Venus Express', 'venus', '2005–2014', 'ESA', ['An orbiter studying Venus’s atmosphere, clouds and interaction with the solar wind.', 'Tàu quỹ đạo nghiên cứu khí quyển, mây và tương tác của Sao Kim với gió Mặt Trời.'], 'https://www.esa.int/Science_Exploration/Space_Science/Venus_Express/The_spacecraft', true),
  exhibit('akatsuki', 'Akatsuki', 'venus', '2010–2025', 'JAXA', ['A Venus weather observatory with five cameras, two solar wings and a flat high-gain antenna.', 'Đài quan sát thời tiết Sao Kim với năm camera, hai cánh pin và ăng-ten độ lợi cao dạng phẳng.'], 'https://akatsuki.isas.jaxa.jp/en/mission/spacecraft/', true),
  exhibit('apollo-lm', 'Apollo · Lunar Module', 'moon', '1969–1972', 'NASA', ['The two-stage lander carried astronauts between lunar orbit and the surface. Its descent stage remained on the Moon.', 'Tàu đổ bộ hai tầng đưa phi hành gia từ quỹ đạo xuống bề mặt rồi trở lại. Tầng hạ cánh ở lại Mặt Trăng.'], 'https://science.nasa.gov/moon/missions/'),
  exhibit('ladee', 'LADEE', 'moon', '2013–2014', 'NASA', ['Explored the Moon’s extremely thin exosphere and the dust environment above its surface.', 'Khảo sát ngoại quyển cực loãng và môi trường bụi phía trên bề mặt Mặt Trăng.'], 'https://science.nasa.gov/mission/ladee/'),
  exhibit('clementine', 'Clementine', 'moon', '1994', 'BMDO / NASA', ['Mapped the Moon in multiple wavelengths and measured its topography.', 'Lập bản đồ Mặt Trăng ở nhiều bước sóng và đo địa hình bề mặt.'], 'https://science.nasa.gov/mission/clementine/'),
]
const spacecraft: readonly SpacecraftMission[] = [
  ...existing,
  ...MERCURY_MISSIONS.map(m => ({ ...m, kind: missionKind(m.id), destinations: m.id === 'mariner10' ? ['mercury', 'venus'] : ['mercury'], rotation: m.id === 'bepicolombo' ? [-Math.PI / 2, 0, 0] as const : undefined })),
  ...additions,
  ...PLANETARY_MISSIONS,
  ...SPACE_OBSERVATORIES,
  ...GROUND_OBSERVATORIES,
]
export const SPACECRAFT_MISSIONS: readonly SpacecraftMission[] = spacecraft.map(m => m.kind === 'observatory' ? { ...m, destinations: [...new Set([...m.destinations.filter(d => d !== 'earth'), 'space-observatories'])] } : m)
const DEFAULTS: Record<string, string> = { sun: 'parker', mercury: 'messenger', venus: 'magellan', moon: 'lro', mars: 'mro', earth: 'iss', jupiter: 'juno', saturn: 'cassini', uranus: 'voyager2', neptune: 'voyager2', pluto: 'newhorizons', europa: 'galileo', io: 'galileo', ganymede: 'galileo', callisto: 'galileo', titan: 'huygens', enceladus: 'cassini', triton: 'voyager2', charon: 'newhorizons', ryugu: 'hayabusa2', ceres: 'dawn', vesta: 'dawn', bennu: 'osirisrex', eros: 'near', halley: 'giotto', '67p': 'rosetta' }
export function missionForBody(id: string): SpacecraftMission | undefined {
  return SPACECRAFT_MISSIONS.find(m => m.id === (DEFAULTS[id] ?? id))
}

export function missionDestinationForBody(id: string): string | undefined {
  const aliases: Record<string, string> = { europa: 'jupiter', io: 'jupiter', ganymede: 'jupiter', callisto: 'jupiter', titan: 'saturn', enceladus: 'saturn', triton: 'neptune', charon: 'pluto' }
  const destination = aliases[id] ?? id, mission = missionForBody(id)
  return mission?.destinations.includes(destination) ? destination : mission?.destinations[0]
}

const FLYBY_MISSIONS: Record<string, readonly string[]> = {
    venus: ['parker', 'solarorbiter', 'galileo', 'mariner10', 'juice'],
    jupiter: ['voyager1', 'voyager2', 'pioneer10', 'pioneer11', 'newhorizons', 'cassini', 'ulysses'],
    saturn: ['voyager1', 'voyager2', 'pioneer11'],
}
/** An orbiter of one planet may only have flown past another planet. */
export function missionKindAtDestination(mission: SpacecraftMission, destination: string): MissionKind {
  return FLYBY_MISSIONS[destination]?.includes(mission.id) ? 'flyby' : mission.kind
}
