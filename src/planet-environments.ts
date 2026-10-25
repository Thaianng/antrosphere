/** NASA reference conditions, not live weather. Scientific context: trao-doi/Atlas_Planet_Environments.md. */
export type PlanetId = 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto' | 'ceres'
export type Text = readonly [string, string]
export type ExoplanetReference = {
  radiusEarth: number | null
  massEarth: number | null
  equilibriumKelvin: number | null
  semiMajorAu: number | null
  starKelvin: number | null
  starRadiusSolar: number | null
}
export type EnvironmentTarget = { id: string; name: string; radiusKm: number; exoplanet: ExoplanetReference | null }
export type SceneParameters = { world: number; seed: number; kelvin: number | null; starKelvin: number | null; sunAngularRadius: number | null }
export type ResolvedEnvironment = { planet: PlanetEnvironment; scene: SceneParameters; catalogue: ExoplanetReference | null }
export type EnvironmentLevel = {
  id: string
  name: Text
  pressureBar: number | null
  pressureBound: 'value' | 'upper'
  kelvin: number | null
  reference: Text
  description: Text
}
export type PlanetEnvironment = {
  world: number
  name: Text
  title: Text
  composition: Text
  wind: Text
  nature: Text
  phenomenon: Text
  levels: readonly EnvironmentLevel[]
  sources: readonly { title: string; url: string }[]
}

export const ENVIRONMENTS: Readonly<Record<PlanetId, PlanetEnvironment>> = {
  pluto: {
    world: 13, name: ['Pluto', 'Diêm Vương tinh'], title: ['Nitrogen ice beneath a tenuous sky', 'Băng nitơ dưới bầu trời rất loãng'],
    composition: ['Mostly N₂, with CH₄ and CO; a tenuous, changing atmosphere', 'Chủ yếu N₂, thêm CH₄ và CO; khí quyển rất loãng và biến đổi'],
    wind: ['Circulation is inferred; no wind-speed measurement is assigned to this scene', 'Có suy luận về hoàn lưu; cảnh không gán một vận tốc gió đã đo'],
    nature: ['Dwarf planet · volatile ices over water-ice bedrock', 'Hành tinh lùn · băng dễ thăng hoa trên nền băng nước'],
    phenomenon: ['Nitrogen-ice plains, water-ice mountains and a thin blue haze observed by New Horizons. No liquid-water sea or Earth-like snowstorm is shown.', 'New Horizons quan sát đồng bằng băng nitơ, núi băng nước và haze xanh mỏng. Cảnh không có biển nước lỏng hay bão tuyết kiểu Trái Đất.'],
    levels: [{ id: 'surface', name: ['Icy surface', 'Bề mặt băng'], pressureBar: 0.000013, pressureBound: 'value', kelvin: 38,
      reference: ['NASA fact-sheet reference: ~13 microbar; 38 K is within its 24–38 K surface range', 'Mốc fact sheet NASA: ~13 microbar; 38 K nằm trong dải mặt đất 24–38 K của nguồn'],
      description: ['Pressure varies with volatile ice and season. The icy terrain is procedural, not a mapped New Horizons landing site.', 'Áp suất đổi theo băng dễ thăng hoa và mùa. Địa hình băng là minh họa thủ tục, không phải một địa điểm hạ cánh được New Horizons lập bản đồ.'] }],
    sources: [{ title: 'NASA · Pluto', url: 'https://science.nasa.gov/dwarf-planets/pluto/facts/' }, { title: 'NASA · Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html' }],
  },
  ceres: {
    world: 12, name: ['Ceres', 'Ceres'], title: ['Dark craters and bright salts', 'Hố va chạm tối và những vệt muối sáng'],
    composition: ['Very tenuous atmosphere; evidence of water vapour', 'Khí quyển rất loãng; có bằng chứng về hơi nước'],
    wind: ['No atmospheric storm or measured surface wind is assigned', 'Không gán bão khí quyển hay vận tốc gió mặt đất đã đo'],
    nature: ['Dwarf planet · rock, ice and salt deposits', 'Hành tinh lùn · đá, băng và trầm tích muối'],
    phenomenon: ['Dawn found cratered terrain and bright salt deposits. Subsurface brines are not a liquid ocean exposed on the surface.', 'Dawn phát hiện địa hình nhiều hố va chạm và trầm tích muối sáng. Nước muối dưới mặt đất không phải đại dương lỏng lộ thiên.'],
    levels: [{ id: 'surface', name: ['Cratered surface', 'Bề mặt hố va chạm'], pressureBar: null, pressureBound: 'value', kelvin: null,
      reference: ['No single pressure or local temperature is specified by the cited overview', 'Nguồn tổng quan trích dẫn không xác định một áp suất hay nhiệt độ địa phương cho cảnh này'],
      description: ['An illustrative crater field with reflective salt patches; no fabricated pressure or temperature reading.', 'Trường hố va chạm và các mảng muối phản xạ được minh họa; không tự tạo số đo áp suất hoặc nhiệt độ.'] }],
    sources: [{ title: 'NASA · Ceres', url: 'https://science.nasa.gov/dwarf-planets/ceres/facts/' }, { title: 'NASA · Dawn', url: 'https://science.nasa.gov/mission/dawn/' }],
  },
  mercury: {
    world: 0, name: ['Mercury', 'Sao Thủy'], title: ['A world without air', 'Một thế giới gần như chân không'],
    composition: ['A tenuous exosphere: O, Na, H, He, K', 'Ngoại quyển rất loãng: O, Na, H, He, K'],
    wind: ['No atmospheric weather', 'Không có thời tiết khí quyển'],
    nature: ['Rocky planet · cratered ground', 'Hành tinh đá · bề mặt nhiều hố va chạm'],
    phenomenon: ['Hard sunlight and sharp shadows. No clouds, rain or wind-blown dust; an exosphere is not a weather-making atmosphere.', 'Ánh nắng trực tiếp và rìa bóng rõ. Không mây, mưa hay bụi bị gió thổi; ngoại quyển không tạo thời tiết như khí quyển.'],
    levels: [{ id: 'surface', name: ['Daylit ground', 'Mặt đất ban ngày'], pressureBar: 5e-15, pressureBound: 'upper', kelvin: 703,
      reference: ['Exosphere upper limit · daytime high', 'Giới hạn ngoại quyển · nhiệt độ cao ban ngày'],
      description: ['Daytime can reach 430°C; night can fall to −180°C. This is an illustrative cratered landscape, not a surveyed landing site.', 'Ban ngày có thể đạt 430°C; đêm xuống −180°C. Đây là địa hình hố va chạm minh họa, không phải một địa điểm hạ cánh đã đo.'] }],
    sources: [{ title: 'NASA · Mercury', url: 'https://science.nasa.gov/mercury/facts/' }, { title: 'NASA · Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html' }],
  },
  venus: {
    world: 1, name: ['Venus', 'Sao Kim'], title: ['Under an ocean of atmosphere', 'Dưới một đại dương khí quyển'],
    composition: ['96.5% CO₂ · 3.5% N₂ near the ground', '96,5% CO₂ · 3,5% N₂ gần mặt đất'],
    wind: ['Ground: 0.3–1 m/s · cloud tops: up to 360 km/h', 'Mặt đất: 0,3–1 m/s · đỉnh mây: tới 360 km/h'],
    nature: ['Rocky planet · dense carbon dioxide', 'Hành tinh đá · carbon dioxide đậm đặc'],
    phenomenon: ['Sulfuric acid droplets form the clouds. Falling acid evaporates before reaching the ground; surface winds are slow despite the enormous pressure.', 'Giọt axit sulfuric tạo thành mây. Axit rơi xuống bốc hơi trước khi tới đất; gió mặt đất chậm dù áp suất rất lớn.'],
    levels: [
      { id: 'surface', name: ['Surface · 92 bar', 'Mặt đất · 92 bar'], pressureBar: 92, pressureBound: 'value', kelvin: 737,
        reference: ['Surface averages · NASA NSSDCA', 'Trung bình mặt đất · NASA NSSDCA'],
        description: ['Hot rock under diffuse, warm light. No acid rain reaches this landscape. The cloud deck lies far above.', 'Đá nóng dưới ánh sáng tán xạ ấm. Mưa axit không tới được cảnh mặt đất này. Tầng mây nằm cao phía trên.'] },
      { id: 'clouds', name: ['Acid clouds · ~50 km', 'Mây axit · ~50 km'], pressureBar: 1, pressureBound: 'value', kelvin: 323,
        reference: ['Approximate: ~1 bar, 30–70°C around 50 km', 'Gần đúng: ~1 bar, 30–70°C quanh 50 km'],
        description: ['Inside the lower sulfuric-acid cloud deck. 50°C is a representative value within NASA’s 30–70°C range, not a local measurement.', 'Trong tầng mây axit sulfuric phía dưới. 50°C là giá trị đại diện trong khoảng 30–70°C NASA nêu, không phải phép đo tại một vị trí.'] },
    ],
    sources: [{ title: 'NASA · Venus', url: 'https://science.nasa.gov/venus/venus-facts/' }, { title: 'NASA · Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html' }, { title: 'NASA · Acid rain', url: 'https://www.nasa.gov/image-article/going-extremes/' }],
  },
  earth: {
    world: 2, name: ['Earth', 'Trái Đất'], title: ['Where water shapes the sky', 'Nơi nước tạo nên bầu trời'],
    composition: ['Dry air: 78.08% N₂ · 20.95% O₂', 'Khí khô: 78,08% N₂ · 20,95% O₂'],
    wind: ['Weather varies with place and season', 'Thời tiết thay đổi theo nơi và mùa'],
    nature: ['Rocky planet · liquid-water oceans', 'Hành tinh đá · đại dương nước lỏng'],
    phenomenon: ['Sunlit water, blue sky and water clouds. Convection makes cloud towers; the darker undersides show how sunlight is scattered and absorbed.', 'Nước phản chiếu nắng, trời xanh và mây nước. Đối lưu tạo tháp mây; đáy mây tối cho thấy ánh sáng bị tán xạ và hấp thụ.'],
    levels: [{ id: 'surface', name: ['Ocean and clouds', 'Đại dương và mây'], pressureBar: 1.014, pressureBound: 'value', kelvin: 288,
      reference: ['Surface reference · global mean temperature', 'Mốc mặt đất · nhiệt độ trung bình toàn cầu'],
      description: ['A representative ocean and cloud field. The reference temperature is a global average, not this scene’s weather; about 71% of Earth is covered by water.', 'Một cảnh đại dương và trường mây đại diện. Nhiệt độ tham chiếu là trung bình toàn cầu, không phải thời tiết cảnh này; nước phủ khoảng 71% Trái Đất.'] }],
    sources: [{ title: 'NASA · Earth', url: 'https://science.nasa.gov/earth/facts/' }, { title: 'NASA · Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html' }],
  },
  mars: {
    world: 3, name: ['Mars', 'Sao Hỏa'], title: ['A thin sky, full of dust', 'Bầu trời loãng, đầy bụi mịn'],
    composition: ['95.1% CO₂ · 2.59% N₂ · 1.94% Ar', '95,1% CO₂ · 2,59% N₂ · 1,94% Ar'],
    wind: ['Dust storms: 17–30 m/s at Viking sites', 'Bão bụi: 17–30 m/s tại các trạm Viking'],
    nature: ['Rocky planet · cold, dusty desert', 'Hành tinh đá · hoang mạc lạnh và bụi'],
    phenomenon: ['Fine dust dims the Sun and veils distant terrain. The thin air carries far less force than Earth’s air at the same wind speed; it does not throw large rocks around.', 'Bụi mịn làm mờ Mặt Trời và che địa hình xa. Cùng vận tốc, khí loãng tạo lực yếu hơn nhiều so với trên Trái Đất; nó không hất tung đá lớn.'],
    levels: [{ id: 'surface', name: ['Dusty surface', 'Mặt đất trong bụi'], pressureBar: 0.00636, pressureBound: 'value', kelvin: 214,
      reference: ['Mean-radius reference · varies with season and height', 'Mốc bán kính trung bình · đổi theo mùa và địa hình'],
      description: ['A representative local dust event. 6.36 mbar is a reference pressure; storms are not permanent or everywhere at once.', 'Một đợt bụi địa phương đại diện. 6,36 mbar là áp suất tham chiếu; bão không kéo dài vĩnh viễn hay xảy ra khắp nơi cùng lúc.'] }],
    sources: [{ title: 'NASA · Mars', url: 'https://science.nasa.gov/mars/facts/' }, { title: 'NASA · Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html' }, { title: 'NASA · Dust storms', url: 'https://science.nasa.gov/earth/earth-observatory/dusty-differences-between-mars-and-earth-149926/' }, { title: 'NASA · Dust devils', url: 'https://www.jpl.nasa.gov/news/nasas-perseverance-captures-dust-filled-martian-whirlwind/' }],
  },
  jupiter: {
    world: 4, name: ['Jupiter', 'Sao Mộc'], title: ['Clouds all the way down', 'Đi sâu vào những tầng mây'],
    composition: ['Mostly H₂ and He · ammonia and water clouds', 'Chủ yếu H₂ và He · mây ammonia và nước'],
    wind: ['Up to 150 m/s at low latitudes', 'Tới 150 m/s ở vĩ độ thấp'],
    nature: ['Gas giant · no solid landing surface', 'Khí khổng lồ · không có mặt đất rắn để hạ cánh'],
    phenomenon: ['Cloud belts shear past one another and convection builds towers between them. Deeper clouds contain water and ammonium hydrosulfide; pressure and temperature rise far below.', 'Dải mây trượt qua nhau, đối lưu tạo tháp mây ở giữa. Các tầng sâu hơn chứa nước và ammonium hydrosulfide; áp suất và nhiệt độ tăng khi đi sâu.'],
    levels: [
      { id: 'upper', name: ['Upper air · 0.1 bar', 'Tầng cao · 0,1 bar'], pressureBar: 0.1, pressureBound: 'value', kelvin: 112,
        reference: ['NASA temperature at the 0.1-bar level', 'Nhiệt độ NASA tại mốc 0,1 bar'],
        description: ['Above the main visible cloud field. Billows and vortices are illustrative, not a reconstruction of the Great Red Spot at a particular date.', 'Phía trên trường mây chính. Khối mây và xoáy là minh họa, không tái dựng Vết Đỏ Lớn vào một ngày cụ thể.'] },
      { id: 'onebar', name: ['Into the clouds · 1 bar', 'Vào trong mây · 1 bar'], pressureBar: 1, pressureBound: 'value', kelvin: 165,
        reference: ['NASA temperature at the 1-bar level', 'Nhiệt độ NASA tại mốc 1 bar'],
        description: ['One bar is a level in the atmosphere, not ground. The planet continues into increasingly hot, compressed fluids far beneath these clouds.', 'Một bar là một tầng khí quyển, không phải mặt đất. Phía dưới còn những vùng chất lưu ngày càng nóng và bị nén mạnh.'] },
    ],
    sources: [{ title: 'NASA · Jupiter', url: 'https://science.nasa.gov/jupiter/jupiter-facts/' }, { title: 'NASA · Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html' }, { title: 'NASA/JPL · Lightning', url: 'https://www.jpl.nasa.gov/news/shallow-lightning-and-mushballs-reveal-ammonia-to-nasas-juno-scientists/' }],
  },
  saturn: {
    world: 5, name: ['Saturn', 'Sao Thổ'], title: ['Golden haze, racing winds', 'Màn sương vàng, dòng gió nhanh'],
    composition: ['Mostly H₂ and He · ammonia-ice cloud layers', 'Chủ yếu H₂ và He · các tầng mây băng ammonia'],
    wind: ['Equatorial upper winds can reach 500 m/s', 'Gió tầng cao xích đạo có thể đạt 500 m/s'],
    nature: ['Gas giant · no solid landing surface', 'Khí khổng lồ · không có mặt đất rắn để hạ cánh'],
    phenomenon: ['Pale bands, fast jets and storms beneath a soft haze. The north-pole hexagon is a wave in a jet stream; it is not a solid six-sided wall.', 'Dải mây nhạt, dòng tia nhanh và bão dưới màn haze. Lục giác cực Bắc là sóng trong dòng tia, không phải bức tường rắn sáu cạnh.'],
    levels: [
      { id: 'upper', name: ['Upper air · 0.1 bar', 'Tầng cao · 0,1 bar'], pressureBar: 0.1, pressureBound: 'value', kelvin: 84,
        reference: ['NASA temperature at the 0.1-bar level', 'Nhiệt độ NASA tại mốc 0,1 bar'],
        description: ['Muted ochre and cream cloud bands. This is a representative cloud scene, not a view inside the polar hexagon.', 'Dải mây kem và vàng đất dịu. Đây là cảnh mây đại diện, không phải góc nhìn bên trong lục giác cực.'] },
      { id: 'onebar', name: ['Into the clouds · 1 bar', 'Vào trong mây · 1 bar'], pressureBar: 1, pressureBound: 'value', kelvin: 134,
        reference: ['NASA temperature at the 1-bar level', 'Nhiệt độ NASA tại mốc 1 bar'],
        description: ['Inside the upper atmosphere, with no ground beneath. The deep interior is much hotter and more compressed than this one-bar reference.', 'Trong khí quyển phía trên, không có mặt đất bên dưới. Nội thất sâu nóng và bị nén mạnh hơn nhiều so với mốc một bar này.'] },
    ],
    sources: [{ title: 'NASA · Saturn', url: 'https://science.nasa.gov/saturn/facts/' }, { title: 'NASA · Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html' }],
  },
  uranus: {
    world: 6, name: ['Uranus', 'Sao Thiên Vương'], title: ['Outer atmosphere · not the deep interior', 'Khí quyển ngoài · phía trên các lớp sâu'],
    composition: ['H₂ and He · methane absorbs red light', 'H₂ và He · methane hấp thụ ánh sáng đỏ'],
    wind: ['Observed winds up to ~900 km/h', 'Gió quan sát được tới ~900 km/h'],
    nature: ['Ice giant · fluids, not an icy floor', 'Băng khổng lồ · chất lưu, không phải sàn băng'],
    phenomenon: ['Thick haze softens the blue-green cloud field. Discrete bright clouds and changing bands show that the apparently quiet planet still has weather.', 'Haze dày làm dịu trường mây lục lam. Mây sáng riêng lẻ và dải mây thay đổi cho thấy hành tinh trông yên ả vẫn có thời tiết.'],
    levels: [
      { id: 'upper', name: ['Upper air · 0.1 bar', 'Tầng cao · 0,1 bar'], pressureBar: 0.1, pressureBound: 'value', kelvin: 53,
        reference: ['NASA temperature at the 0.1-bar level', 'Nhiệt độ NASA tại mốc 0,1 bar'],
        description: ['Pale cyan haze, low-contrast bands and sparse bright clouds. The minimum of 49 K reported elsewhere is not the temperature of this reference level.', 'Haze lục lam nhạt, dải ít tương phản và mây sáng thưa. Cực tiểu 49 K ở nơi khác không phải nhiệt độ của mốc tham chiếu này.'] },
      { id: 'onebar', name: ['Into the haze · 1 bar', 'Vào trong haze · 1 bar'], pressureBar: 1, pressureBound: 'value', kelvin: 76,
        reference: ['NASA temperature at the 1-bar level', 'Nhiệt độ NASA tại mốc 1 bar'],
        description: ['The atmosphere continues below. “Ice giant” describes the materials in the interior, not a solid surface made of ordinary ice.', 'Khí quyển còn tiếp tục phía dưới. “Băng khổng lồ” chỉ nhóm vật chất trong nội thất, không phải bề mặt rắn bằng băng thông thường.'] },
    ],
    sources: [{ title: 'NASA · Uranus', url: 'https://science.nasa.gov/uranus/facts/' }, { title: 'NASA · Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html' }, { title: 'NASA · Haze and colour', url: 'https://science.nasa.gov/solar-system/why-uranus-and-neptune-are-different-colors/' }],
  },
  neptune: {
    world: 7, name: ['Neptune', 'Sao Hải Vương'], title: ['Outer atmosphere · winds above the deep fluids', 'Khí quyển ngoài · gió phía trên chất lưu sâu'],
    composition: ['Mostly H₂ and He · bright methane-ice clouds', 'Chủ yếu H₂ và He · mây băng methane sáng'],
    wind: ['Fastest planetary winds · over 2,000 km/h', 'Gió hành tinh nhanh nhất · hơn 2.000 km/h'],
    nature: ['Ice giant · no solid landing surface', 'Băng khổng lồ · không có mặt đất rắn để hạ cánh'],
    phenomenon: ['Bright clouds streak above darker, changing vortices. Natural colour is a muted blue-green; the familiar deep-blue Voyager portraits were enhanced.', 'Mây sáng kéo thành vệt phía trên các xoáy tối biến đổi. Màu tự nhiên là lam pha lục dịu; ảnh Voyager xanh đậm quen thuộc đã được tăng màu.'],
    levels: [
      { id: 'upper', name: ['Upper air · 0.1 bar', 'Tầng cao · 0,1 bar'], pressureBar: 0.1, pressureBound: 'value', kelvin: 55,
        reference: ['NASA temperature at the 0.1-bar level', 'Nhiệt độ NASA tại mốc 0,1 bar'],
        description: ['A fast-moving representative cloud field. The 1989 Great Dark Spot disappeared; the illustrated vortex is not its present location.', 'Trường mây đại diện chuyển động nhanh. Vết Tối Lớn năm 1989 đã biến mất; xoáy minh họa không phải vị trí hiện tại của nó.'] },
      { id: 'onebar', name: ['Into the clouds · 1 bar', 'Vào trong mây · 1 bar'], pressureBar: 1, pressureBound: 'value', kelvin: 72,
        reference: ['NASA temperature at the 1-bar level', 'Nhiệt độ NASA tại mốc 1 bar'],
        description: ['Clouds surround the observer. Deeper down the gas merges into dense, hot fluids; there is no rocky horizon or confirmed diamond rain in this view.', 'Mây bao quanh người quan sát. Sâu hơn khí chuyển vào chất lưu nóng, đặc; cảnh này không có chân trời đá hay mưa kim cương được coi là đã xác nhận.'] },
    ],
    sources: [{ title: 'NASA · Neptune', url: 'https://science.nasa.gov/neptune/neptune-facts/' }, { title: 'NASA · Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html' }],
  },
}
