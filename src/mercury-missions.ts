type Text = readonly [string, string]
export type MercuryMissionId = 'mariner10' | 'messenger' | 'bepicolombo'
export type MercuryMission = { id: MercuryMissionId; name: string; years: string; agency: string; model: string; credit: Text; summary: Text; details: readonly Text[]; source: string }

export const MERCURY_MISSIONS: readonly MercuryMission[] = [
  {
    id: 'mariner10', name: 'Mariner 10', years: '1973–1975', agency: 'NASA / JPL', model: 'models/mariner10.glb',
    credit: ['Illustrative reconstruction from NASA’s spacecraft diagram', 'Dựng minh họa theo sơ đồ tàu của NASA'],
    summary: ['The first visitor. Three Mercury flybys revealed a heavily cratered world and its unexpected magnetic field.', 'Vị khách đầu tiên. Ba lần bay ngang hé lộ thế giới đầy hố va chạm và từ trường bất ngờ của Sao Thủy.'],
    details: [['First Mercury flyby · 29 March 1974', 'Lần đầu bay ngang Sao Thủy · 29/3/1974'], ['Two solar wings and a high-gain dish', 'Hai cánh pin Mặt Trời và ăng-ten chảo'], ['Gravity assist at Venus on the way to Mercury', 'Mượn lực hấp dẫn Sao Kim để tới Sao Thủy']],
    source: 'https://science.nasa.gov/mission/mariner-10/',
  },
  {
    id: 'messenger', name: 'MESSENGER', years: '2004–2015', agency: 'NASA / JHUAPL / CIW', model: 'models/messenger.glb',
    credit: ['NASA 3D Resources · spacecraft model', 'NASA 3D Resources · mô hình tàu'],
    summary: ['The first orbiter mapped the entire planet, studied its enormous iron core and found evidence of polar water ice.', 'Tàu đầu tiên vào quỹ đạo đã lập bản đồ toàn hành tinh, nghiên cứu lõi sắt khổng lồ và tìm bằng chứng băng nước ở hai cực.'],
    details: [['Mercury orbit · 2011–2015', 'Quỹ đạo Sao Thủy · 2011–2015'], ['Ceramic-fabric sunshade protects the instruments', 'Tấm chắn vải gốm bảo vệ các thiết bị'], ['Mission ended with surface impact · 30 April 2015', 'Kết thúc bằng va chạm xuống bề mặt · 30/4/2015']],
    source: 'https://science.nasa.gov/mission/messenger/',
  },
  {
    id: 'bepicolombo', name: 'BepiColombo', years: '2018 →', agency: 'ESA / JAXA', model: 'models/bepicolombo.glb',
    credit: ['ESA SPICE · cruise configuration, including the transfer module', 'ESA SPICE · cấu hình hành trình, gồm mô-đun chuyển tiếp'],
    summary: ['Two explorers with different jobs: MPO studies the planet; Mio studies its magnetic environment. This model shows the joined cruise stack.', 'Hai tàu với nhiệm vụ khác nhau: MPO nghiên cứu hành tinh, Mio nghiên cứu môi trường từ. Mô hình này thể hiện cấu hình ghép trong hành trình.'],
    details: [['MPO · Mercury Planetary Orbiter', 'MPO · tàu nghiên cứu hành tinh'], ['Mio · Mercury Magnetospheric Orbiter', 'Mio · tàu nghiên cứu từ quyển'], ['MTM transfer module separated · 3 September 2026', 'Mô-đun chuyển tiếp MTM đã tách · 3/9/2026']],
    source: 'https://www.esa.int/Science_Exploration/Space_Science/BepiColombo/Latest_updates_BepiColombo_s_arrival_at_Mercury',
  },
]
