// Voyager 1's mission profile: everything that differs from Voyager 2 (the hardware is the same). Import this first
// in an entry point; ../voyager-shared/mission.js reads it from globalThis.VOYAGER. Sources: FACTS.md beside this file.
import traj from './traj.json';

globalThis.VOYAGER = {
  id: 1,
  name: 'Voyager 1',
  badge: 'V1',
  launch: '1977-09-05T12:56:00Z',
  end: '2032-01-01T00:00:00Z',
  now: '2026-11-27T12:00:00Z',
  traj,
  events: [
    {at: '1977-09-05T12:56:00Z', key: 'launch', name: 'PHÓNG', long: 'Phóng từ Mũi Canaveral, Titan IIIE'},
    {at: '1979-03-05T12:05:00Z', key: 'jupiter', name: 'SAO MỘC', long: 'Bay sát Sao Mộc, cách tâm 348.890 km'},
    {at: '1980-11-12T23:46:00Z', key: 'saturn', name: 'SAO THỔ', long: 'Qua Sao Thổ (cách tâm 184.300 km) và Titan, ngoặt khỏi mặt phẳng hành tinh'},
    {at: '1990-02-14T04:48:00Z', key: 'pbd', name: 'CHẤM XANH MỜ', long: 'Ảnh Trái Đất từ 40 AU, rồi tắt máy ảnh'},
    {at: '2004-12-16T00:00:00Z', key: 'shock', name: 'SỐC KẾT THÚC', long: 'Gió Mặt Trời chậm hẳn lại'},
    {at: '2012-08-25T00:00:00Z', key: 'helio', name: 'LIÊN SAO', long: 'Vượt vỏ nhật quyển, vào không gian liên sao'},
    {key: 'lightday', name: '1 NGÀY ÁNH SÁNG', long: 'Tín hiệu đi mất trọn 24 giờ'},
  ],
  lightdaySearch: ['2025-06-01T00:00:00Z', '2027-12-01T00:00:00Z'],
  helioAU: 121.6,
  helioLabel: 52,
  // TC-6 marks, s after launch: spacecraft off the Centaur, its solid motor on and off, the module dropped (FDR6 Table 4-1)
  pm: {sc: 3705.2, ign: 3722.2, off: 3767.3, sep: 4445.0},
  rates: [
    ['1977-09-05T12:56:00Z', 7200],
    ['1978-09-01T00:00:00Z', 44800],
    ['1979-01-01T00:00:00Z', 115200],
    ['1979-04-15T00:00:00Z', 44800],
    ['1981-01-01T00:00:00Z', 7200],
    ['1990-03-01T00:00:00Z', 1400],
    ['2001-01-01T00:00:00Z', 160],
  ],
  instr: [
    {k: 'ISS', name: 'MÁY ẢNH', off: '1990-02-14T06:00:00Z'},
    {k: 'IRIS', name: 'HỒNG NGOẠI', off: '1998-06-03T00:00:00Z'},
    {k: 'PPS', name: 'QUANG KẾ', off: '1980-01-29T00:00:00Z'},
    {k: 'UVS', name: 'TỬ NGOẠI', off: '2016-04-19T00:00:00Z'},
    {k: 'PLS', name: 'PLASMA', off: '2007-02-01T00:00:00Z'},
    {k: 'CRS', name: 'TIA VŨ TRỤ', off: '2025-02-25T00:00:00Z'},
    {k: 'LECP', name: 'HẠT NĂNG LƯỢNG THẤP', off: '2026-04-17T00:00:00Z'},
    {k: 'MAG', name: 'TỪ KẾ', off: null},
    {k: 'PWS', name: 'SÓNG PLASMA', off: null},
    {k: 'PRA', name: 'VÔ TUYẾN HÀNH TINH', off: '2008-01-15T00:00:00Z'},
  ],
  // where the scan platform looks around each encounter: half-width in days, azimuth, elevation
  aim: [
    {key: 'jupiter', w: 40, az: 120, el: 30},
    {key: 'saturn', w: 30, az: 60, el: -10},
    {key: 'pbd', w: 3, az: 200, el: 55},
  ],
  after: {
    launch: 'TRÊN ĐƯỜNG TỚI SAO MỘC',
    jupiter: 'TRÊN ĐƯỜNG TỚI SAO THỔ',
    saturn: 'RỜI MẶT PHẲNG HÀNH TINH',
    pbd: 'BAY RA RÌA NHẬT QUYỂN',
    shock: 'TRONG VÙNG GIÓ MẶT TRỜI CHẬM',
    helio: 'TRONG KHÔNG GIAN LIÊN SAO',
    lightday: 'XA HƠN 1 NGÀY ÁNH SÁNG',
  },
  // the film's cruise clock: [seconds into HÀNH TRÌNH, event key | 'now']
  clock: [
    [2.6, 'jupiter'],
    [5.2, 'saturn'],
    [8.2, 'pbd'],
    [10.8, 'shock'],
    [13.6, 'helio'],
    [17.0, 'lightday'],
    [19.4, 'now'],
    [22, 'now'],
  ],
  tickHide: ['shock', 'lightday'],
  orbitNames: ['TĐ', 'MỘC', 'THỔ', '', 'HẢI V.'],
  header: {sub: 'TÀU THĂM DÒ XA NHẤT CỦA LOÀI NGƯỜI · NASA / JPL', big: '1977', small: 'MỘT<br>NGÀY<br>ÁNH SÁNG'},
  card: {
    all: {t: 'Voyager 1', d: 'Phóng 05/09/1977. Ba pin hạt nhân, một chảo ăng-ten, mười khoang máy. Vẫn đang gửi tín hiệu về từ ngoài nhật quyển.', s: [['721,9', 'KG KHÔ'], ['16', 'ĐỘNG CƠ'], ['11', 'THIẾT BỊ']]},
  },
};
