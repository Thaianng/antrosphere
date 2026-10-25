import type { Text } from './planet-environments'

export type InteriorId = 'sun' | 'uranus' | 'neptune'
export type InteriorLayer = Readonly<{ id: string; name: Text; radius: number; color: number; description: Text }>
export type BodyInterior = Readonly<{ name: Text; summary: Text; caveat: Text; source: string; layers: readonly InteriorLayer[] }>
const iceCaveat: Text = ['Inferred interior model. Layer sizes and colors are illustrative; boundaries and composition are not directly mapped.', 'Cấu trúc suy từ mô hình. Kích thước và màu các lớp là minh họa; ranh giới và thành phần chưa được đo trực tiếp.']

export const BODY_INTERIORS: Readonly<Record<InteriorId, BodyInterior>> = {
  sun: {
    name: ['Sun', 'Mặt Trời'], summary: ['Hydrogen and helium plasma · energy from nuclear fusion', 'Plasma hydro và heli · năng lượng từ phản ứng nhiệt hạch'],
    caveat: ['Schematic interior, not a photograph. Colors and layer proportions illustrate the solar model; the thin photosphere is enlarged.', 'Mặt cắt theo mô hình, không phải ảnh chụp bên trong. Màu và tỷ lệ lớp mang tính minh họa; quang quyển mỏng được phóng đại.'],
    source: 'https://science.nasa.gov/sun/facts/',
    layers: [
      { id: 'core', name: ['Fusion core', 'Lõi nhiệt hạch'], radius: .2, color: 0xfff1b5, description: ['Hydrogen fuses into helium. The central temperature is about 15 million °C; this is where the Sun produces its energy.', 'Hydro hợp thành heli. Nhiệt độ trung tâm khoảng 15 triệu °C; đây là nơi Mặt Trời sinh năng lượng.'] },
      { id: 'radiative', name: ['Radiative zone', 'Vùng bức xạ'], radius: .7, color: 0xd96326, description: ['Radiation carries energy outward through dense plasma. Photons scatter repeatedly rather than travelling straight to the surface.', 'Bức xạ chuyển năng lượng ra ngoài qua plasma đậm đặc. Photon bị tán xạ nhiều lần, không đi thẳng ra bề mặt.'] },
      { id: 'convection', name: ['Convection zone', 'Vùng đối lưu'], radius: .97, color: 0x9f351c, description: ['Hot plasma rises and cooler plasma sinks. These circulating flows carry energy toward the photosphere.', 'Plasma nóng nổi lên, plasma nguội hơn chìm xuống. Dòng đối lưu chuyển năng lượng về phía quang quyển.'] },
      { id: 'photosphere', name: ['Photosphere', 'Quang quyển'], radius: 1, color: 0xf4bd5a, description: ['The visible light-emitting layer, about 5,500°C. It is plasma, not a solid crust.', 'Lớp phát ánh sáng nhìn thấy, khoảng 5.500°C. Đây là plasma, không phải vỏ rắn.'] },
    ],
  },
  uranus: {
    name: ['Uranus', 'Sao Thiên Vương'], summary: ['Ice giant · a hot, dense fluid interior under an atmosphere', 'Băng khổng lồ · chất lưu nóng, đặc bên dưới khí quyển'], caveat: iceCaveat,
    source: 'https://science.nasa.gov/uranus/facts/',
    layers: [
      { id: 'core', name: ['Rocky core · model', 'Lõi đá · theo mô hình'], radius: .2, color: 0xd89a60, description: ['A small rocky core is inferred beneath the volatile-rich interior; its exact size and structure remain uncertain.', 'Mô hình suy ra một lõi đá nhỏ bên dưới lớp chất lưu giàu chất bay hơi; kích thước và cấu trúc chính xác còn chưa rõ.'] },
      { id: 'fluid', name: ['Hot dense volatile-rich fluid', 'Chất lưu nóng, đặc giàu chất bay hơi'], radius: .84, color: 0x168c9f, description: ['Water, methane and ammonia at high temperature and pressure make up most of the planet’s mass in the NASA description. “Ices” names these materials, not ordinary frozen ground.', 'Nước, methane và ammonia ở nhiệt độ, áp suất cao tạo nên phần lớn khối lượng theo mô tả NASA. “Băng” chỉ nhóm vật chất này; bên trong nóng, không phải mặt đất băng giá.'] },
      { id: 'atmosphere', name: ['Hydrogen / helium atmosphere', 'Khí quyển hydro / heli'], radius: 1, color: 0xa6e3de, description: ['The outer atmosphere contains hydrogen, helium and methane. Methane absorbs red light. The existing cloud view explores only these outer atmospheric levels.', 'Khí quyển ngoài gồm hydro, heli và methane. Methane hấp thụ ánh sáng đỏ. Cảnh mây hiện có chỉ thể hiện các tầng khí quyển ngoài này.'] },
    ],
  },
  neptune: {
    name: ['Neptune', 'Sao Hải Vương'], summary: ['Ice giant · deep hot fluids, not a solid ice surface', 'Băng khổng lồ · chất lưu nóng ở sâu, không có mặt băng rắn'], caveat: iceCaveat,
    source: 'https://science.nasa.gov/neptune/neptune-facts/',
    layers: [
      { id: 'core', name: ['Rocky core · model', 'Lõi đá · theo mô hình'], radius: .22, color: 0xc79c72, description: ['A rocky core is part of the inferred interior structure, not an exposed landing surface.', 'Lõi đá thuộc cấu trúc suy ra từ mô hình, không phải mặt đất lộ ra để hạ cánh.'] },
      { id: 'fluid', name: ['Hot dense volatile-rich fluid', 'Chất lưu nóng, đặc giàu chất bay hơi'], radius: .82, color: 0x265ca2, description: ['Much of the interior is described as hot dense water-, ammonia- and methane-rich fluid. The states and boundaries depend on interior models.', 'Phần lớn vật chất bên trong được mô tả là chất lưu nóng, đặc giàu nước, ammonia và methane. Trạng thái và ranh giới phụ thuộc mô hình cấu trúc bên trong.'] },
      { id: 'atmosphere', name: ['Hydrogen / helium atmosphere', 'Khí quyển hydro / heli'], radius: 1, color: 0x88bfd4, description: ['Hydrogen, helium and methane form the outer atmosphere, with clouds and very strong winds above the deep fluid layers.', 'Hydro, heli và methane tạo khí quyển ngoài; mây và gió mạnh nằm phía trên các lớp chất lưu sâu.'] },
    ],
  },
}
