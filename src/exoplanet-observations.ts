import type { Text } from './planet-environments'

type Observation = { world: 4 | 5 | 6 | 7 | 8 | 10; composition: Text; phenomenon: Text; source: string }

/** Findings from linked NASA studies; none provides a pressure measurement for the illustrative viewpoint. */
export const EXOPLANET_OBSERVATIONS: ReadonlyMap<string, Observation> = new Map([
  ['55 Cnc e', {
    world: 8,
    composition: ['Webb evidence suggests a secondary atmosphere, possibly rich in CO or CO₂', 'Bằng chứng Webb gợi ý khí quyển thứ cấp, có thể giàu CO hoặc CO₂'],
    phenomenon: ['NASA’s 2024 Webb study supports atmospheric gases above a very hot rocky world, possibly replenished by a magma ocean. The lava pattern and motion are illustrative; pressure and gas fractions are not assigned.', 'Nghiên cứu Webb năm 2024 của NASA ủng hộ khí quyển trên một thế giới đá rất nóng, có thể được bổ sung bởi đại dương magma. Hình dạng và chuyển động dung nham là minh họa; không gán áp suất hay tỷ lệ khí.'],
    source: 'https://science.nasa.gov/missions/webb/nasas-webb-hints-at-possible-atmosphere-surrounding-rocky-exoplanet/',
  }],
  ['HD 189733 b', {
    world: 7,
    composition: ['Hazy atmosphere; silicate particles are a proposed explanation of its blue colour', 'Khí quyển có haze; hạt silicat là một giả thuyết giải thích màu xanh'],
    phenomenon: ['Hubble measured a blue colour, not an ocean. NASA discusses silicate clouds and possible sideways glass rain; the rain composition and cloud geometry are not directly photographed. The moving blue cloudscape is illustrative.', 'Hubble đo được màu xanh, không phải đại dương. NASA thảo luận mây silicat và khả năng mưa thủy tinh theo gió; thành phần mưa và hình học mây không được chụp trực tiếp. Trường mây xanh chuyển động là minh họa.'],
    source: 'https://science.nasa.gov/missions/hubble/nasas-hubble-finds-a-true-blue-planet/',
  }],
  ['WASP-39 b', {
    world: 5,
    composition: ['Webb detected CO₂, SO₂ and water vapour; these are detections, not bulk percentages', 'Webb phát hiện CO₂, SO₂ và hơi nước; đây là các phát hiện, không phải tỷ lệ thành phần toàn khí quyển'],
    phenomenon: ['Webb measured different conditions across the morning and evening boundaries of this hot gas giant. Clouds, lighting and circulation shown here illustrate a possible atmosphere rather than reproducing a resolved weather map.', 'Webb đo được điều kiện khác nhau giữa ranh giới sáng và tối của hành tinh khí nóng này. Mây, ánh sáng và hoàn lưu trong cảnh minh họa một khí quyển khả dĩ, không tái tạo bản đồ thời tiết đã phân giải.'],
    source: 'https://science.nasa.gov/missions/webb/nasas-webb-investigates-eternal-sunrises-sunsets-on-distant-world/',
  }],
  ['LHS 3844 b', {
    world: 10,
    composition: ['Spitzer observations favour little or no atmosphere', 'Quan sát Spitzer nghiêng về khí quyển rất ít hoặc không có'],
    phenomenon: ['NASA’s Spitzer study found very little day-to-night heat transport and a low infrared albedo consistent with dark basalt. This supports a bare-rock illustration, not a measured surface map or a pressure of exactly zero.', 'Nghiên cứu Spitzer của NASA thấy truyền nhiệt ngày–đêm rất yếu và phản xạ hồng ngoại thấp, phù hợp với bazan tối. Điều này hỗ trợ cảnh đá trần minh họa, không phải bản đồ bề mặt đã đo hay áp suất chính xác bằng không.'],
    source: 'https://science.nasa.gov/photojournal/rare-glimpse-of-the-surface-of-a-rocky-world-illustration/',
  }],
  ['K2-18 b', {
    world: 6,
    composition: ['Webb detected methane and carbon dioxide; the deep environment remains uncertain', 'Webb phát hiện methane và carbon dioxide; môi trường sâu vẫn chưa rõ'],
    phenomenon: ['An ocean beneath a hydrogen-rich atmosphere is a hypothesis, not direct evidence of a liquid surface. This scene therefore illustrates clouds rather than displaying an established ocean or claiming life.', 'Đại dương dưới khí quyển giàu hydro là giả thuyết, không phải bằng chứng trực tiếp về mặt nước lỏng. Cảnh minh họa mây, không hiển thị một đại dương đã xác nhận hay khẳng định sự sống.'],
    source: 'https://science.nasa.gov/blogs/webb/2024/06/05/reconnaissance-of-potentially-habitable-worlds-with-nasas-webb/',
  }],
])
