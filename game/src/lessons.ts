// What the player learns: notebook cards, and the plain-language verdict after each flight.
import { FUELS, type Mission } from './data.ts'
import type { Flight } from './sim.ts'

export interface Lesson { id: string; pts: number; title: string; text: string }
const L = (id: string, pts: number, title: string, text: string): Lesson => ({ id, pts, title, text })
export const LESSONS: Record<string, Lesson> = Object.fromEntries([
  L('air', 2, 'Không khí dồn hết ở dưới', 'Cứ lên khoảng 5,5 km, lượng không khí còn lại giảm một nửa. Ở 30 km chỉ còn khoảng 1,5% so với mặt đất. Vì vậy tên lửa chỉ phải vật lộn với gió trong một, hai phút đầu.'),
  L('orbit', 2, 'Bay quanh là rơi mãi không chạm đất', 'Bắn ngang đủ nhanh, viên đạn vẫn rơi, nhưng mặt đất cong xuống cũng nhanh đúng như thế. Ở độ cao 200 km, tốc độ đó là khoảng 7,8 km mỗi giây. Vệ tinh không cần động cơ để ở trên đó.'),
  L('ve', 1, 'Khí phụt càng nhanh, càng cần ít nhiên liệu', 'Tên lửa tiến lên nhờ ném khí ra sau. Nhiên liệu ném khí nhanh gấp đôi thì cùng một khối lượng, tốc độ đạt được cũng gấp đôi.'),
  L('test', 1, 'Ép mạnh thì khoẻ, quá tay thì nổ', 'Áp suất buồng đốt càng cao, động cơ càng hiệu quả, nhưng thành buồng càng nóng. Kỹ sư tìm đúng ngưỡng đó trên bệ thử, nơi nổ thì chỉ mất một động cơ.'),
  L('boom', 1, 'Chưa thử thì đừng bay', 'Một động cơ mới luôn có lỗi chưa ai thấy. Thử tĩnh trên bệ rẻ hơn rất nhiều so với mất cả quả tên lửa.'),
  L('nolift', 1, 'Lực đẩy phải thắng trọng lượng', 'Tên lửa chỉ nhấc lên khi lực đẩy lớn hơn trọng lượng của chính nó, kể cả nhiên liệu. Nặng quá thì thêm động cơ hoặc bớt nhiên liệu.'),
  L('short', 1, 'Đổ thêm nhiên liệu không phải lúc nào cũng xa hơn', 'Nhiên liệu cũng có trọng lượng, nên phần đổ thêm phải cõng cả chính nó. Muốn đi xa hơn hẳn thì đổi nhiên liệu có khí phụt nhanh hơn, hoặc chia tầng.'),
  L('stage', 1, 'Vứt bớt để nhẹ đi', 'Thùng cạn chỉ còn là cục nặng. Bỏ nó lại, phần còn lại nhẹ hẳn và tăng tốc tiếp dễ hơn nhiều. Đó là lý do tên lửa có nhiều tầng.'),
  L('wind', 1, 'Trong gió mạnh, đừng xoay ngang', 'Lao nhanh trong không khí dày mà quay thân chéo với luồng gió, lực ép sẽ bẻ gãy tên lửa. Phải nghiêng từ từ, để thân luôn hướng theo đường bay.'),
  L('fast', 1, 'Nhanh quá sớm cũng hỏng', 'Áp lực gió tăng theo bình phương tốc độ. Tên lửa thật thường giảm ga khi đi qua đoạn gió ép mạnh nhất, ở khoảng 10 đến 15 km.'),
  L('sideways', 1, 'Lên cao chưa phải là lên quỹ đạo', 'Bay thẳng lên vài trăm km thì rồi cũng rơi thẳng xuống. Phần lớn nhiên liệu của một chuyến lên quỹ đạo dùng để bay ngang cho đủ nhanh.'),
  L('solid', 1, 'Thuốc súng đã cháy thì không tắt được', 'Nhiên liệu rắn cháy một mạch tới hết. Nhiên liệu lỏng có van nên tắt và bật lại được, nhờ vậy mới chỉnh được quỹ đạo.'),
  L('m1', 3, 'Chạm vũ trụ', 'Mốc 100 km là ranh giới nhiều nơi dùng để gọi là vũ trụ. Ở đó bầu trời ban ngày vẫn đen, vì không còn đủ không khí để tán xạ ánh sáng.'),
  L('m2', 4, 'Vệ tinh đầu tiên của bạn', 'Vệ tinh đi hết một vòng Trái Đất trong khoảng 88 phút, và cứ thế rơi vòng quanh mà không cần đốt thêm nhiên liệu.')
].map(x => [x.id, x]))

export interface Verdict { win: boolean; head: string; why: string; fix: string; lessons: string[] }
const km = (m: number) => m >= 1e5 ? Math.round(m / 1000).toLocaleString('vi-VN') : (m / 1000).toFixed(1).replace('.', ',')
export function verdict(f: Flight, m: Mission): Verdict {
  const has = (k: string) => f.events.some(e => e.k === k), ev = (k: string) => f.events.find(e => e.k === k), extra = has('sep') ? ['stage'] : [], solid = f.r.stages.some((s, i) => FUELS[s.fuel].solid && i <= f.st)
  const v = (win: boolean, head: string, why: string, fix: string, ls: string[]): Verdict => ({ win, head, why, fix, lessons: [...ls, ...extra] })
  if (has('boom')) { const s = f.r.stages[ev('boom')!.i ?? 0]; return v(false, 'Nổ động cơ', `Động cơ ${FUELS[s.fuel].short.toLowerCase()} chưa từng chạy thử. Nó vỡ chỉ sau vài giây.`, 'Đưa động cơ ra bệ thử trước khi lắp.', ['boom']) }
  if (has('noLift')) return v(false, 'Không nhấc nổi', `Tên lửa nặng ${(f.r.mass / 1000).toFixed(1).replace('.', ',')} tấn, lực đẩy chỉ nâng được ${(f.r.mass / 1000 * f.r.stages[0].twr).toFixed(1).replace('.', ',')} tấn.`, 'Thêm động cơ ở tầng một, hoặc bớt nhiên liệu.', ['nolift'])
  if (m.id === 1 && has('space')) return v(true, 'Đã chạm vũ trụ', `Hộp đo lên tới ${km(f.maxH)} km, rồi rơi trở lại. Lên cao thì được, ở lại trên đó lại là chuyện khác.`, '', ['m1'])
  if (m.id === 2 && f.orbitAt >= 0) { const e = f.elements(); return v(true, 'Vào quỹ đạo', `Vệ tinh bay giữa ${km(e.peri)} và ${Number.isFinite(e.apo) ? km(e.apo) : 'rất nhiều'} km, nhanh khoảng ${(f.samples[f.samples.length - 1].vi / 1000).toFixed(1).replace('.', ',')} km mỗi giây.`, '', ['m2']) }
  const br = ev('break')
  if (br && !has('space')) return br.v === 1 ? v(false, 'Gãy vì gió', `Thân tên lửa quay chéo với luồng gió khi đang bay ${Math.round(f.samples[f.samples.length - 1].vs)} m/s.`, 'Nghiêng ít hơn và chậm hơn khi còn ở dưới 40 km.', ['wind']) : v(false, 'Vỡ vì lao quá nhanh', 'Áp lực gió vượt sức chịu của thân.', 'Giảm số động cơ, hoặc mang thêm nhiên liệu cho nặng hơn lúc đầu.', ['fast'])
  const twrLow = f.r.stages.some((s, i) => i > 0 && s.twr < 0.75), dvLack = f.r.dv < m.need * 0.98
  if (m.id === 2 && f.maxH > 1e5) return v(false, 'Đủ cao, chưa đủ nhanh', `Lên tới ${km(f.maxH)} km nhưng tốc độ ngang cao nhất mới ${(f.maxV / 1000).toFixed(1).replace('.', ',')} km/s. Cần khoảng 7,8.`, dvLack ? `Sức bay mới có ${(f.r.dv / 1000).toFixed(1).replace('.', ',')} km/s, cần khoảng ${(m.need / 1000).toFixed(1).replace('.', ',')}.` : 'Nghiêng sang ngang sớm hơn, và để dành nhiên liệu cho lúc đã lên cao.', solid ? ['sideways', 'solid'] : ['sideways'])
  if (br) return v(false, 'Vỡ khi rơi trở lại', `Cao nhất ${km(f.maxH)} km.`, 'Cần thêm sức bay.', ['short'])
  return v(false, 'Chưa đủ cao', `Cao nhất ${km(f.maxH)} km. ${dvLack ? `Sức bay có ${(f.r.dv / 1000).toFixed(1).replace('.', ',')} km/s.` : 'Sức bay đủ, nhưng phí nhiều vào việc chống trọng lực.'}`, twrLow ? 'Tầng trên quá yếu so với trọng lượng: thêm động cơ cho nó.' : 'Đổi sang nhiên liệu có khí phụt nhanh hơn, hoặc thêm tầng.', ['short'])
}
