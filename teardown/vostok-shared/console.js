// The Vostok 1 console at 1600 x 900, in Vietnamese (the R-7 layout): header; 01 the T clock with Moscow and Hà Nội time,
// the phase, and a diagram (the climb to orbit to true scale over the curved Earth; on the way home the altitude through
// the retro-burn, the split, the 10 g peak, the ejection and the landings); 02 the readouts with a chart; 03 the part
// card; 04 sequence; 05 parts; 06 views; 07 display; the timeline; labels with leaders; the pointer.
import {clockAt, HOME, MARKS, ORBIT, P, SIM, stateAt, T_END} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['sa', 'pa', 'blocke', 'core', 'eng', 'side', 'pad'];
export const PART_LABEL = {sa: 'KHOANG CẦU', pa: 'KHOANG MÁY', blocke: 'TẦNG 3', core: 'KHỐI LÕI', eng: 'RD-108', side: 'KHỐI BÊN', pad: 'BỆ PHÓNG'};
export const VIEWS = ['hero', 'wide', 'tail', 'chase'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', tail: 'ĐUÔI', chase: 'BAY THEO'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['fire', 'arc', 'home'];
export const SEQ_LABEL = {fire: 'PHÓNG', arc: 'QUỸ ĐẠO', home: 'VỀ TRÁI ĐẤT'};
export const FIRE_RANGE = [-22, 30];
export const ARC_RANGE = [0, T_END];
export const HOME_RANGE = [P.tRetro - 20, P.tLandYG + 20];
export const RANGES = {fire: FIRE_RANGE, arc: ARC_RANGE, home: HOME_RANGE};

const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
export const CARD = {
  all: {t: 'Vostok-K · Vostok 1', d: 'Tên lửa R-7 thêm tầng thứ ba (Blok E) để đưa con tàu 4,7 tấn chở Gagarin lên quỹ đạo. Bay một vòng Trái Đất trong 106 phút; trên đường về Gagarin bung ra khỏi tàu ở độ cao 7 km và nhảy dù xuống riêng.', s: [['38,4 m', 'CHIỀU CAO'], ['287 t', 'LÚC PHÓNG'], ['3 tầng', '+ CON TÀU']]},
  sa: {t: 'Khoang cầu (khoang hạ cánh)', d: 'Quả cầu nhôm 2,2 m bọc lớp chịu nhiệt amiăng-nhựa dày 3–18 cm, dày nhất ở phía lao vào khí quyển. Gagarin nằm trên ghế phóng đặt trên ray, đầu hướng ra cửa 1 m; dưới chân là ô nhìn Vzor để canh đường chân trời.', s: [['2,46 t', 'KHỐI LƯỢNG'], ['2,3 m', 'ĐƯỜNG KÍNH'], ['3', 'CỬA 1 M']]},
  pa: {t: 'Khoang thiết bị', d: 'Hai mặt nón úp đáy vào nhau, chứa khí nitơ khô. Ở mũi là động cơ hãm TDU-1 duy nhất, không có dự phòng. Quanh vai là các bình khí nén cho 16 vòi xoay tàu; bốn đai thép khoá nổ ghì khoang cầu xuống.', s: [['2,27 t', 'KHỐI LƯỢNG'], ['15,8 kN', 'TDU-1'], ['40 s', 'ĐỐT HÃM']]},
  blocke: {t: 'Tầng 3 Blok E', d: 'Hai bình hình xuyến: oxy lỏng ở trên, dầu hoả ở dưới, động cơ RD-0109 nằm gọn trong lỗ giữa bình dầu. Tầng này châm lửa khi khối lõi còn đang đẩy, ngay trong giàn ống hở; luồng lửa hắt vào tấm chắn nhiệt rồi đẩy hai tầng rời nhau.', s: [['7,8 t', 'KHI ĐẦY'], ['54,5 kN', 'LỰC ĐẨY'], ['~376 s', 'THỜI GIAN ĐỐT']]},
  core: {t: 'Khối lõi (Blok A)', d: 'Như R-7 của Sputnik, thêm khoang máy và giàn đỡ tầng 3 ở đỉnh. Ở giây 156 bộ nguồn ăng-ten điều khiển vô tuyến RUP hỏng: hệ dự phòng tắt máy trễ 0,46 giây, tàu nhanh hơn 22 m/s và vào quỹ đạo cao hơn dự tính.', s: [['100,8 t', 'KHI ĐẦY'], ['0,46 s', 'TẮT TRỄ'], ['~300 s', 'ĐỐT']]},
  eng: {t: 'Động cơ lõi RD-108 (8D75)', d: 'Bốn buồng chính cố định và bốn buồng lái xoay ±45°. Khi buồng chính tắt, bốn buồng lái còn cháy thêm vài giây để giữ hướng trong lúc tầng 3 châm lửa.', s: [['95,9 t', 'LỰC ĐẨY (CK)'], ['309 s', 'ISP CHÂN KHÔNG'], ['8', 'BUỒNG ĐỐT']]},
  side: {t: 'Khối bên + RD-107 (8D74)', d: 'Bốn khối giống nhau, mỗi khối 43,25 tấn. Ở giây 119 cả bốn cùng tách, mũi văng ra như cánh hoa: “chữ thập Korolev”. Gagarin thấy rung nhẹ rồi lực ép giảm hẳn.', s: [['43,25 t', 'MỖI KHỐI'], ['101,5 t', 'LỰC ĐẨY (CK)'], ['119 s', 'TÁCH']]},
  pad: {t: 'Bệ phóng số 1, Baikonur', d: 'Chính bệ đã phóng Sputnik năm 1957, nay gọi là “bệ Gagarin”. Tên lửa treo trên bốn giàn đỡ Tulpan ôm mũi các khối bên, phía dưới là hố lửa sâu 45 m. Gagarin lên thang máy tới cửa tàu lúc khoảng 7 giờ sáng.', s: [['45 m', 'HỐ LỬA'], ['4', 'GIÀN ĐỠ'], ['09:07', 'GIỜ MOSKVA']]},
};

const CSS = `
#app{font-family:Inter,system-ui,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;inset:0;pointer-events:none}
.mo{font-family:'JetBrains Mono',ui-monospace,monospace}
.cp{position:absolute;background:${C.panel};border:1px solid ${C.line};border-radius:6px;box-shadow:0 2px 10px rgba(40,60,80,.07)}
.ph{position:absolute;display:flex;align-items:center;gap:9px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1.6px}
.ph i{display:block;width:3px;height:13px;background:${C.or}}
.pn{position:absolute;font:500 9.5px 'JetBrains Mono',monospace;color:${C.mute};letter-spacing:1px}
.sm{font:600 9px 'JetBrains Mono',monospace;letter-spacing:1.3px;color:${C.mute};text-transform:uppercase;white-space:nowrap}
.bt{position:absolute;height:21px;padding:0 8px;display:flex;align-items:center;justify-content:center;border:1px solid ${C.faint};border-radius:4px;background:#fff;font:700 9.4px 'JetBrains Mono',monospace;letter-spacing:1px;color:${C.ink};white-space:nowrap}
.call{position:absolute;white-space:nowrap}
.call b{display:flex;align-items:center;gap:6px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1px;color:#f4f6f8;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 8px rgba(0,0,0,.7)}
.call b i{display:block;width:6px;height:6px;background:${C.or}}
.call span{display:block;font:600 8.6px 'JetBrains Mono',monospace;letter-spacing:.8px;color:#dde3e8;margin-top:2px;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 8px rgba(0,0,0,.7)}
.hd{color:#eef2f5!important;text-shadow:0 1px 4px rgba(0,0,0,.8)}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
.tag{display:inline-block;margin-left:6px;padding:0 4px;border:1px solid ${C.faint};border-radius:3px;font:700 7.4px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};vertical-align:1px}

.film .ctl{display:none!important}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const mmss = (s) => {
  const a = Math.abs(s);
  if (a >= 3600) {
    const h = Math.floor(a / 3600);
    const m = Math.floor((a - h * 3600) / 60);
    const x = Math.floor(a - h * 3600 - m * 60);
    return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`;
  }
  const m = Math.floor(a / 60);
  const x = a - m * 60;
  return `${String(m).padStart(2, '0')}:${x.toFixed(1).padStart(4, '0').replace('.', ',')}`;
};
export const xClock = (t) => `T ${t < 0 ? '−' : '+'} ${mmss(t)}`;

/** what is happening at T (the orange line in panel 01) */
export function phaseText(f) {
  const t = f.t;
  if (!f.home) {
    if (t < P.tCmd) return 'GAGARIN ĐÃ TRONG TÀU TỪ 7 GIỜ 10 · OXY LỎNG BỐC HƠI QUA VAN XẢ';
    if (t < P.tPre) return 'LỆNH PHÓNG: NGÒI LỬA CHÁY CÙNG LÚC TRONG CẢ 32 BUỒNG ĐỐT';
    if (t < P.tInter) return 'TẦNG SƠ BỘ: NHIÊN LIỆU TỰ CHẢY · 32 NGỌN ĐUỐC NHỎ';
    if (t < 0) return 'TẦNG TRUNG GIAN: TUA-BIN BỐN KHỐI BÊN QUAY LÊN';
    if (t < 2) return '“ПОЕХАЛИ!” (LÊN ĐƯỜNG NÀO!) · RỜI BỆ LÚC 09:06:59,7';
    if (t < 7) return 'GIÀN ĐỠ NGẢ RA NHƯ CÁNH HOA TULIP';
    if (t < 50) return 'NGHIÊNG DẦN VỀ HƯỚNG ĐÔNG BẮC · GIA TỐC TĂNG DẦN';
    if (t < 80) return 'VƯỢT TỐC ĐỘ ÂM THANH · ÁP SUẤT ĐỘNG LỚN NHẤT · MẠCH GAGARIN 150';
    if (t < P.tSep) return 'KHỐI BÊN SẮP CẠN · GIẢM CÒN 73 % TRƯỚC KHI TÁCH';
    if (t < P.tSep + 8) return 'TÁCH KHỐI Ở GIÂY 119: “CHỮ THẬP KOROLEV”';
    if (t < P.tFair) return 'KHỐI LÕI ĐỐT MỘT MÌNH · CHỤP MŨI CÒN CHE TÀU';
    if (t < P.tRup) return 'CHỤP MŨI BẬT RA · GAGARIN NHÌN THẤY TRÁI ĐẤT QUA Ô VZOR';
    if (t < 175) return 'GIÂY 156: HỎNG BỘ NGUỒN ĂNG-TEN ĐIỀU KHIỂN VÔ TUYẾN · HỆ DỰ PHÒNG TIẾP QUẢN';
    if (t < P.tCut) return 'KHỐI LÕI ĐỐT TIẾP · TÀU ĐANG Ở NGOÀI KHÍ QUYỂN';
    if (t < P.tEIgn) return 'TẮT MÁY LÕI TRỄ 0,46 GIÂY: NHANH HƠN 22 M/S · BUỒNG LÁI CHÁY TIẾP';
    if (t < P.tCoreSep + 2) return 'TẦNG 3 CHÂM LỬA NGAY TRONG GIÀN ỐNG · LUỒNG LỬA ĐẨY KHỐI LÕI RA';
    if (t < 600) return 'BLOK E ĐỐT MỘT MÌNH · 54,5 KN ĐẨY 12 TẤN';
    if (t < P.tECut) return 'SẮP ĐỦ TỐC ĐỘ VÀO QUỸ ĐẠO';
    if (t < P.tScSep) return 'TẮT MÁY TẦNG 3 TRỄ 2,4 GIÂY · 10 GIÂY BAY TỰ DO';
    return `TÀU TÁCH KHỎI TẦNG 3 · QUỸ ĐẠO 181 × 327 KM THAY VÌ 230 KM · 89,3 PHÚT MỘT VÒNG`;
  }
  if (t < P.tRetro) return 'TÀU QUAY ĐỘNG CƠ VỀ PHÍA TRƯỚC · NGOÀI KHƠI TÂY PHI';
  if (t < P.tRetro + P.retroDur) return 'ĐỐT HÃM TDU-1 · 40 GIÂY · MỘT VAN KHÔNG ĐÓNG KÍN, HỤT 4 M/S';
  if (t < P.tRetro + P.retroDur + 6) return 'LỆNH TÁCH KHOANG KHÔNG ĐẾN · HAI KHOANG VẪN DÍNH NHAU';
  if (t < P.tSplit) return 'TÀU XOAY 30°/GIÂY SUỐT 10 PHÚT · GAGARIN BÁO “VН”: MỌI THỨ BÌNH THƯỜNG';
  if (t < P.tSplit + 12) return '10:35 TRÊN ĐỊA TRUNG HẢI: CẢM BIẾN NHIỆT KÍCH TÁCH · CỘT CÁP VẪN NỐI';
  if (f.h > 45000) return 'LAO VÀO KHÍ QUYỂN · LỬA ĐỎ THẪM NGOÀI CỬA SỔ, VỎ CHÁY LÁCH TÁCH';
  if (f.h > 20000) return 'GIA TỐC TỚI ~10 g · MẮT GAGARIN MỜ XÁM 2–3 GIÂY';
  if (f.ejectT < 0) return 'KHOANG CẦU RƠI QUA TẦNG BÌNH LƯU';
  if (f.ejectT < 6) return '7 KM: NẮP CỬA BẬT RA, 2 GIÂY SAU GHẾ PHÓNG BẮN GAGARIN RA NGOÀI';
  if (f.t < (f.tMainYG ?? 1e12)) return 'GAGARIN RỜI GHẾ, RƠI DƯỚI DÙ ỔN ĐỊNH';
  return 'HAI DÙ CÙNG BUNG · GIÓ ĐẨY XA SÔNG VOLGA · ĐÁP 10:53 GẦN SMELOVKA';
}

export function createConsole(app, opts = {}) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  if (opts.film) ui.classList.add('film');
  let CTL = false;
  const add = (h) => {
    const n = el(h);
    if (CTL) n.classList.add('ctl');
    ui.appendChild(n);
    return n;
  };
  const panel = (x, y, w, h, title, n) => {
    add(`<div class="cp" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`);
    add(`<div class="ph" style="left:${x + 14}px;top:${y + 13}px"><i></i>${title}</div>`);
    add(`<div class="pn" style="right:${1600 - x - w + 14}px;top:${y + 15}px">${n}</div>`);
  };

  // ------------------------------------------------------------ header
  add(`<div style="position:absolute;left:0;top:0;width:1600px;height:150px;background:linear-gradient(rgba(5,9,16,.7),rgba(5,9,16,.35) 60%,rgba(5,9,16,0))"></div>`);
  add(`<div style="position:absolute;left:0;top:850px;width:1600px;height:50px;background:linear-gradient(rgba(5,9,16,0),rgba(5,9,16,.55))"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:22px;top:16px" width="44" height="56" viewBox="0 0 44 56"><circle cx="22" cy="14" r="9" fill="#fff"/><path d="M13 22h18l5 14H8z" fill="#fff"/><path d="M19 36h6l-1 6h-4z" fill="#fff" opacity=".85"/><path d="M8 26l-4 4M36 26l4 4" stroke="#fff" stroke-width="1.6"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:72px;top:34px;color:#fff;font-size:14px;font-weight:700;letter-spacing:2px">VOSTOK</div>`);
  add(`<div class="sm hd" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÊN LỬA</div>`);
  add(`<div class="hd" style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Vostok 1 · Gagarin <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#d3dbe2">LIÊN XÔ · BAIKONUR · 12/04/1961, 09:07 GIỜ MOSKVA (13:07 HÀ NỘI) · NGƯỜI ĐẦU TIÊN BAY VÀO VŨ TRỤ</div>`);
  add(`<div class="sm hd" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1376px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">38 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm hd" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">CAO<br>287 TẤN<br>LÚC PHÓNG</div>`);
  {
    let h = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) h += `<path d="M${c * 25.5 + 4} ${r * 25.5}v8M${c * 25.5} ${r * 25.5 + 4}h8" stroke="${C.or}" stroke-width="1.1" opacity=".6"/>`;
    add(`<svg style="position:absolute;left:808px;top:80px" width="300" height="64">${h}</svg>`);
  }

  // ------------------------------------------------------------ 01 clock, phase, diagram
  panel(28, 112, 282, 318, 'NHIỆM VỤ', '01');
  const date = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const clock = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:236px;width:254px;height:1px;background:${C.line}"></div>`);
  const dia = add(`<svg style="position:absolute;left:42px;top:242px" width="254" height="182"></svg>`);

  // ------------------------------------------------------------ 02 readouts
  panel(28, 444, 282, 296, 'SỐ ĐO', '02');
  const tag02 = add(`<div class="sm" style="position:absolute;left:104px;top:458px"></div>`);
  const bars = [0, 1, 2, 3, 4, 5].map((i) => {
    const y = 482 + i * 25;
    const n = add(`<div class="sm" style="position:absolute;left:42px;top:${y}px"></div>`);
    add(`<div style="position:absolute;left:136px;top:${y + 4}px;width:76px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:136px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {n, f, v};
  });
  add(`<div style="position:absolute;left:42px;top:634px;width:254px;height:1px;background:${C.line}"></div>`);
  const chartT = add(`<div class="sm" style="position:absolute;left:42px;top:642px"></div>`);
  const chart = add(`<svg style="position:absolute;left:42px;top:656px" width="254" height="76"></svg>`);

  // ------------------------------------------------------------ 03 card
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.4px;line-height:1.48;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:14px;font-weight:700;white-space:nowrap"></div>`);
    const n = add(`<div class="sm" style="position:absolute;left:${x}px;top:303px;font-size:8px;letter-spacing:.8px"></div>`);
    return {v, n};
  });

  // ------------------------------------------------------------ 04-07 buttons
  const btn = {};
  CTL = true;
  panel(1313, 346, 258, 78, 'CHUỖI', '04');
  add(`<div style="position:absolute;left:1327px;top:381px;width:230px;height:30px;border-radius:5px;background:#e9edf0"></div>`);
  btn.fire = add(`<div class="bt" style="left:1330px;top:384px;width:62px;height:24px;border:none;background:transparent">${SEQ_LABEL.fire}</div>`);
  btn.arc = add(`<div class="bt" style="left:1392px;top:384px;width:74px;height:24px;border:none;background:transparent">${SEQ_LABEL.arc}</div>`);
  btn.home = add(`<div class="bt" style="left:1466px;top:384px;width:88px;height:24px;border:none;background:transparent">${SEQ_LABEL.home}</div>`);
  const btnRow = (keys, labels, x0, y, wmax = 232) => {
    let x = x0;
    let yy = y;
    for (const k of keys) {
      const w = Math.round(labels[k].length * 7.0 + 18);
      if (x + w > x0 + wmax) {
        x = x0;
        yy += 30;
      }
      btn[k] = add(`<div class="bt" style="left:${x}px;top:${yy}px;width:${w}px;height:23px">${labels[k]}</div>`);
      x += w + 6;
    }
  };
  panel(1313, 436, 258, 136, 'XEM TỪNG PHẦN', '05');
  btnRow(PARTS, PART_LABEL, 1327, 472);
  panel(1313, 584, 258, 106, 'GÓC NHÌN', '06');
  btnRow(VIEWS, VIEW_LABEL, 1327, 620);
  panel(1313, 702, 258, 106, 'HIỂN THỊ', '07');
  btnRow(DISPLAY, DISPLAY_LABEL, 1327, 738);

  CTL = false;
  // ------------------------------------------------------------ 08 timeline
  panel(392, 752, 860, 108, 'DÒNG THỜI GIAN', '08');
  CTL = true;
  btn.play = add(`<div class="bt" style="left:407px;top:795px;width:44px;height:44px;border-radius:50%;border:none;background:${C.or};color:#fff;font-size:15px"></div>`);
  CTL = false;
  const TL = {x: 470, w: 630};
  add(`<div style="position:absolute;left:${TL.x}px;top:820px;width:${TL.w}px;height:3px;background:#e6eaee;border-radius:2px"></div>`);
  const tlFill = add(`<div style="position:absolute;left:${TL.x}px;top:820px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const ticks = add(`<div style="position:absolute;inset:0"></div>`);
  const tlKnob = add(`<div style="position:absolute;top:814px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.or};box-sizing:border-box;z-index:2"></div>`);
  const tlTime = add(`<div class="mo" style="position:absolute;left:468px;top:840px;font-size:9.6px;color:${C.mute};letter-spacing:.8px"></div>`);
  CTL = true;
  add(`<div class="sm" style="position:absolute;left:1120px;top:790px">TỐC ĐỘ</div>`);
  const SP = {x: 1122, w: 80};
  add(`<div style="position:absolute;left:${SP.x}px;top:823px;width:${SP.w}px;height:3px;background:#e6eaee;border-radius:2px"></div>`);
  const spFill = add(`<div style="position:absolute;left:${SP.x}px;top:823px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const spKnob = add(`<div style="position:absolute;top:817px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.or};box-sizing:border-box"></div>`);
  const spVal = add(`<div class="mo" style="position:absolute;left:1208px;top:818px;font-size:10px;font-weight:700"></div>`);
  CTL = false;

  // ------------------------------------------------------------ footer
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.6px;color:#c3ccd4">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: A. KOVAL (OSIKTAKAN) · A. ZAK (RUSSIANSPACEWEB) · YU. BATURIN 2021 (TÀI LIỆU GIẢI MẬT) · ĐƯỜNG BAY: MÔ HÌNH, KHỚP CÁC MỐC ĐÃ CÔNG BỐ</div>`);
  add(`<div class="sm hd" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels, the pointer
  const callSvg = add(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div data-callouts style="position:absolute;inset:0"></div>`);
  const ring = add(`<div class="ring"></div>`);
  const cur = add(`<div class="cur"><svg width="22" height="22" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);
  const centre = (n) => {
    const r = n.getBoundingClientRect();
    const a = app.getBoundingClientRect();
    const k = a.width / 1600 || 1;
    return [(r.left - a.left + r.width / 2) / k, (r.top - a.top + r.height / 2) / k];
  };
  const spots = Object.fromEntries(Object.entries(btn).map(([k, n]) => [k, centre(n)]));
  const pointer = (c) => {
    cur.style.display = c.x < 0 ? 'none' : 'block';
    cur.style.transform = `translate(${(c.x - 3).toFixed(2)}px, ${(c.y - 2).toFixed(2)}px) scale(${c.press ? 0.88 : 1})`;
    ring.style.left = `${c.ringX}px`;
    ring.style.top = `${c.ringY}px`;
    ring.style.opacity = String(c.ring * 0.85);
    ring.style.transform = `scale(${(0.35 + 0.9 * (1 - c.ring)).toFixed(3)})`;
  };
  const txt = (x, y, s, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.size ?? 6.8}" fill="${o.fill ?? C.mute}" font-family="JetBrains Mono"${o.bold ? ' font-weight="700"' : ''}${o.end ? ' text-anchor="end"' : ''}>${s}</text>`;

  // ------------------------------------------------------------ 01 diagram A: the climb to orbit, true scale, curved Earth
  const TD = {x0: 8, x1: 246, y0: 58};
  const kx = (TD.x1 - TD.x0) / 2950000;
  const RE = 6371000;
  const tdp = (x, h) => {
    const a = x / RE;
    return [TD.x0 + (RE + h) * Math.sin(a) * kx, TD.y0 - ((RE + h) * Math.cos(a) - RE) * kx];
  };
  let arcBase = '';
  {
    const line = (h, x1 = 3000000) => {
      let e = '';
      for (let x = 0; x <= x1; x += 30000) {
        const [px, py] = tdp(x, h);
        e += `${e ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      return e;
    };
    arcBase += `<path d="${line(0)}" fill="none" stroke="${C.ink}" stroke-width="1"/>`;
    arcBase += `<path d="${line(100000)}" fill="none" stroke="${C.line}" stroke-dasharray="2 2"/>`;
    const [gx, gy] = tdp(2950000, 100000);
    arcBase += txt(gx - 32, gy - 3, '100 KM');
    let b = '';
    let c = '';
    SIM.rows.forEach((r, i) => {
      if (i % 5) return;
      const [px, py] = tdp(r[1], r[2]);
      if (r[0] <= P.tECut) b += `${b ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
      else c += `${c ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
    });
    arcBase += `<path d="${b}" fill="none" stroke="${C.or}" stroke-width="3" opacity=".45"/>`;
    arcBase += `<path d="${c}" fill="none" stroke="${C.ink}" stroke-width="1" stroke-dasharray="3 2"/>`;
    const mark = (m, s, dx, dy) => {
      const [px, py] = tdp(m.x, m.h);
      return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="${C.ink}"/>` + txt(px + dx, py + dy, s);
    };
    arcBase += mark(MARKS.sep, `TÁCH KHỐI ${vn(MARKS.sep.h / 1000, 0)} KM`, 3, -5);
    arcBase += mark(MARKS.cut, `TẦNG 3 · ${vn(MARKS.cut.h / 1000, 0)} KM`, -6, -7);
    arcBase += mark(MARKS.ecut, `VÀO QUỸ ĐẠO ${vn(MARKS.ecut.h / 1000, 0)} KM`, -86, -6);
    arcBase += txt(TD.x0, TD.y0 + 12, 'BAIKONUR');
    arcBase += txt(0, 164, `QUỸ ĐẠO 181 × 327 KM · 89,3 PHÚT · NGHIÊNG 64,95°`, {fill: C.ink, bold: true});
    arcBase += txt(0, 177, `ĐÚNG TỈ LỆ, CẢ ĐỘ CONG · MÔ HÌNH ${vn(ORBIT.per, 0)} × ${vn(ORBIT.apo, 0)} KM`);
  }
  // ------------------------------------------------------------ 01 diagram B: the way home, altitude over time
  const HD = {x0: 22, x1: 250, y0: 140, y1: 8};
  const hx = (t) => HD.x0 + ((t - HOME_RANGE[0]) / (HOME_RANGE[1] - HOME_RANGE[0])) * (HD.x1 - HD.x0);
  const hy = (h) => HD.y0 - (h / 260000) * (HD.y0 - HD.y1);
  let homeBase = '';
  {
    homeBase += `<line x1="${HD.x0}" x2="${HD.x1}" y1="${HD.y0}" y2="${HD.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [100, 200]) homeBase += `<line x1="${HD.x0}" x2="${HD.x1}" y1="${hy(v * 1000).toFixed(1)}" y2="${hy(v * 1000).toFixed(1)}" stroke="${C.line}"/>` + txt(0, hy(v * 1000) + 3, `${v}`);
    homeBase += txt(0, HD.y0 + 3, '0');
    let d = '';
    for (let t = HOME_RANGE[0] + 20; t < HOME_RANGE[1] - 19; t += 6) {
      const s = stateAt(t);
      d += `${d ? 'L' : 'M'}${hx(t).toFixed(1)} ${hy(s.h).toFixed(1)}`;
    }
    homeBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    const mk = (t, h, s, dx, dy) => `<circle cx="${hx(t).toFixed(1)}" cy="${hy(h).toFixed(1)}" r="2" fill="${C.ink}"/>` + txt(hx(t) + dx, hy(h) + dy, s);
    homeBase += mk(P.tRetro, 255000, 'HÃM 10:25', 4, 10);
    homeBase += mk(P.tSplit, HOME.hSplit, `TÁCH ${vn(HOME.hSplit / 1000, 0)} KM`, 4, -4);
    homeBase += mk(HOME.tg, stateAt(HOME.tg).h, `${vn(HOME.gmax, 1)} g`, 4, -2);
    homeBase += mk(HOME.tEject, 7000, 'PHÓNG GHẾ 7 KM', -6, -9);
    homeBase += txt(HD.x1, HD.y0 + 12, 'ĐÁP 10:48 / 10:53', {end: true});
    homeBase += txt(0, 164, 'ĐỘ CAO (KM) TỪ LÚC HÃM TỚI LÚC ĐÁP', {fill: C.ink, bold: true});
    homeBase += txt(0, 177, 'MÔ HÌNH RƠI TỰ DO QUA KHÍ QUYỂN · 132 M/S HÃM');
  }

  // ------------------------------------------------------------ 02 charts: thrust on the pad; speed through the climb; g on the way down
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const fChart = (() => {
    const px = (t) => PC.x0 + ((t - FIRE_RANGE[0]) / (FIRE_RANGE[1] - FIRE_RANGE[0])) * (PC.x1 - PC.x0);
    const py = (F) => PC.y0 - (F / 450) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [100, 200, 300, 400]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v) + 3, `${v}`, {size: 7.5});
    for (const t of [-20, -10, 0, 10, 20]) b += txt(px(t) - 6, PC.y0 + 12, `${t}`, {size: 7.5});
    let d = '';
    let w = '';
    for (let t = FIRE_RANGE[0]; t <= FIRE_RANGE[1]; t += 0.25) {
      const f = stateAt(t);
      d += `${d ? 'L' : 'M'}${px(t).toFixed(1)} ${py(f.thrust / 9806.65).toFixed(1)}`;
      w += `${w ? 'L' : 'M'}${px(t).toFixed(1)} ${py(f.m / 1000).toFixed(1)}`;
    }
    b += `<path d="${w}" fill="none" stroke="${C.mute}" stroke-width=".8" stroke-dasharray="2 2"/>`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (f) => Math.min(FIRE_RANGE[1], Math.max(FIRE_RANGE[0], f.t)), y: (f) => f.thrust / 9806.65};
  })();
  const vChart = (() => {
    const px = (t) => PC.x0 + (t / ARC_RANGE[1]) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (v / 8200) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [2, 4, 6, 8]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v * 1000).toFixed(1)}" y2="${py(v * 1000).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v * 1000) + 3, `${v}`, {size: 7.5});
    for (const t of [0, 200, 400, 600]) b += txt(px(t) - 6, PC.y0 + 12, `${t} s`, {size: 7.5});
    let d = '';
    SIM.rows.forEach((r, i) => {
      if (i % 20) return;
      d += `${d ? 'L' : 'M'}${px(r[0]).toFixed(1)} ${py(r[4]).toFixed(1)}`;
    });
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (f) => Math.max(0, Math.min(ARC_RANGE[1], f.t)), y: (f) => f.vi};
  })();
  const gChart = (() => {
    const px = (t) => PC.x0 + ((t - HOME_RANGE[0]) / (HOME_RANGE[1] - HOME_RANGE[0])) * (PC.x1 - PC.x0);
    const py = (g) => PC.y0 - (g / 12) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [4, 8, 12]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v) + 3, `${v}`, {size: 7.5});
    b += txt(px(P.tRetro) - 6, PC.y0 + 12, '10:25', {size: 7.5}) + txt(px(P.tSplit) - 6, PC.y0 + 12, '10:35', {size: 7.5}) + txt(px(P.tLandSA) - 6, PC.y0 + 12, '10:48', {size: 7.5});
    let d = '';
    for (let t = HOME_RANGE[0] + 20; t < HOME_RANGE[1] - 19; t += 3) d += `${d ? 'L' : 'M'}${px(t).toFixed(1)} ${py(stateAt(t).acc).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (f) => Math.max(HOME_RANGE[0], Math.min(HOME_RANGE[1], f.t)), y: (f) => f.acc};
  })();
  const CHARTS = {fire: [fChart, 'LỰC ĐẨY · TẤN (NÉT ĐỨT: TRỌNG LƯỢNG)'], arc: [vChart, 'VẬN TỐC QUÁN TÍNH · KM/S'], home: [gChart, 'GIA TỐC GAGARIN CHỊU · g']};

  // ------------------------------------------------------------ timeline ticks per sequence (names only where they fit)
  const tickSet = (list, R) => {
    let h = '';
    const rowEnd = [-1e9, -1e9];
    for (const [v, n] of list) {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      const w = n.length * 5.2;
      const a = Math.min(Math.max(x - w / 2, TL.x - 6), TL.x + TL.w - w);
      const r = rowEnd.findIndex((end) => a > end + 6);
      if (r < 0) continue;
      rowEnd[r] = a + w;
      h += `<div class="sm" style="position:absolute;left:${a}px;top:${r ? 802 : 790}px;font-size:7.4px;letter-spacing:.5px">${n}</div>`;
    }
    return h;
  };
  const TICKS = {
    fire: tickSet([[P.tCmd, 'LỆNH PHÓNG'], [P.tInter, 'TRUNG GIAN'], [0, 'RỜI BỆ'], [P.tMain, 'TẦNG CHÍNH']], FIRE_RANGE),
    arc: tickSet([[MARKS.maxq.t, 'MAX Q'], [P.tSep, 'TÁCH KHỐI'], [P.tFair, 'CHỤP MŨI'], [P.tCut, 'TẦNG 3'], [P.tECut, 'TẮT MÁY'], [P.tScSep, 'TÁCH TÀU']], ARC_RANGE),
    home: tickSet([[P.tRetro, 'HÃM'], [P.tSplit, 'TÁCH KHOANG'], [HOME.tg, 'MAX G'], [HOME.tEject, 'PHÓNG GHẾ'], [P.tLandSA, 'KHOANG ĐÁP'], [P.tLandYG, 'GAGARIN ĐÁP']], HOME_RANGE),
  };
  let tickMode = '';
  const xOf = (seq, t) => {
    const R = RANGES[seq];
    return (Math.max(R[0], Math.min(R[1], t)) - R[0]) / (R[1] - R[0]);
  };

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    xOf,
    update(s) {
      const f = s.mission;
      const seq = s.seq;
      // 01
      date.textContent = xClock(f.t);
      clock.textContent = `MOSKVA ${clockAt(f.t, 3)} · HÀ NỘI ${clockAt(f.t, 7)}`;
      phase.textContent = phaseText(f);
      if (seq === 'home') {
        dia.innerHTML = homeBase + `<circle cx="${hx(f.t).toFixed(1)}" cy="${hy(f.h).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      } else {
        const [px, py] = tdp(f.x, f.h);
        dia.innerHTML = arcBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      }
      // 02
      tag02.innerHTML = seq === 'home' ? 'CON TÀU<span class="tag">ĐƯỜNG VỀ: MÔ HÌNH</span>' : 'TÊN LỬA<span class="tag">QUỸ ĐẠO: MÔ HÌNH</span>';
      let rows;
      if (seq === 'home') {
        const a = stateAt(f.t - 0.5).spin;
        const b = stateAt(f.t + 0.5).spin;
        const rate = Math.abs(b - a);
        rows = [
          ['LỰC HÃM', f.thrust / 16e3, f.thrust > 100 ? `${vn(f.thrust / 1000, 1)} kN` : '—'],
          ['VẬN TỐC', f.v / 7900, `${vn(f.v, 0)} m/s`],
          ['ĐỘ CAO', f.h / 260000, f.h < 1000 ? `${vn(f.h, 0)} m` : `${vn(f.h / 1000, 1)} km`],
          ['GIA TỐC', f.acc / 12, `${vn(f.acc, 1)} g`],
          ['KHỐI LƯỢNG', f.m / 4725, `${vn(f.m, 0)} kg`],
          ['XOAY', rate / 40, `${vn(rate, 0)} °/s`],
        ];
      } else {
        const st3 = f.t > P.tCut;
        rows = [
          ['LỰC ĐẨY', f.thrust / 4.9e6, f.thrust > 1000 ? `${vn(f.thrust / 9806.65, f.thrust < 1e5 ? 1 : 0)} tấn` : '—'],
          ['VẬN TỐC', f.v / 7900, f.v < 1 ? '0 m/s' : f.v < 3000 ? `${vn(f.v, 0)} m/s · M${vn(f.mach, 1)}` : `${vn(f.v, 0)} m/s`],
          ['ĐỘ CAO', f.h / 330000, f.h < 1000 ? `${vn(f.h, 0)} m` : `${vn(f.h / 1000, 1)} km`],
          ['GIA TỐC', f.acc / 6, f.lifted ? `${vn(f.acc, 1)} g` : '1,0 g'],
          ['KHỐI LƯỢNG', f.m / 287000, f.m < 20000 ? `${vn(f.m / 1000, 2)} tấn` : `${vn(f.m / 1000, 1)} tấn`],
          [st3 ? 'NHIÊN LIỆU T3' : 'DẦU HOẢ LÕI', st3 ? f.eKg / P.propE : f.fillCoreKer, st3 ? `${vn(f.eKg, 0)} kg` : `${vn(f.coreKerKg, 0)} kg`],
        ];
      }
      {
        const [ch, title] = CHARTS[seq];
        chartT.textContent = title;
        const mx = ch.px(ch.x(f));
        const my = ch.py(ch.y(f));
        chart.innerHTML = ch.base + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${Math.max(PC.y1, my).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      }
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 76).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      // 03
      {
        const c = CARD[s.focus || 'all'];
        cardT.textContent = c.t;
        cardD.textContent = c.d;
        cardS.forEach((o, i) => {
          o.v.textContent = c.s[i][0];
          o.n.textContent = c.s[i][1];
        });
      }
      const onBtn = (k, on) => {
        btn[k].style.background = on ? C.or : '#fff';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.or : C.faint;
      };
      for (const k of SEQS) {
        const on = seq === k;
        btn[k].style.background = on ? C.or : 'transparent';
        btn[k].style.color = on ? '#fff' : '#7d8892';
        btn[k].style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      // 08
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      if (tickMode !== seq) {
        tickMode = seq;
        ticks.innerHTML = TICKS[seq];
      }
      const k = xOf(seq, f.t);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = seq === 'arc' ? `RỜI BỆ → QUỸ ĐẠO · ${xClock(f.t)} · CÁCH BỆ ${vn(f.x / 1000, 0)} KM` : seq === 'home' ? `HÃM → TIẾP ĐẤT · ${xClock(f.t)} · MOSKVA ${clockAt(f.t, 3)}` : `LỆNH PHÓNG → RỜI BỆ · ${xClock(f.t)}`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      // labels
      let lh = '';
      let chh = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const ex = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        chh += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = chh;
      pointer(s.cursor);
    },
    pointer,
  };
}
