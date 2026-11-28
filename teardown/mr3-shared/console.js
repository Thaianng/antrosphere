// The Freedom 7 console at 1600 x 900, in Vietnamese (the Vostok layout): header; 01 the T clock with Florida and Hà Nội
// time, the phase, and the whole flight drawn to true scale (487 km down range, 187 km up: the path is steep and short);
// 02 the readouts with a chart; 03 the part card; 04 sequence; 05 parts; 06 views; 07 display; the timeline; labels.
import {clockAt, MARKS, P, SIM, stateAt} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['tower', 'capsule', 'retro', 'inst', 'tank', 'eng', 'pad'];
export const PART_LABEL = {tower: 'THÁP THOÁT HIỂM', capsule: 'KHOANG TÀU', retro: 'KHỐI HÃM', inst: 'KHOANG ĐIỀU KHIỂN', tank: 'BÌNH NHIÊN LIỆU', eng: 'ĐỘNG CƠ A-7', pad: 'BỆ LC-5'};
export const VIEWS = ['hero', 'wide', 'tail', 'chase'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', tail: 'ĐUÔI', chase: 'BAY THEO'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['fire', 'arc', 'home'];
export const SEQ_LABEL = {fire: 'PHÓNG', arc: 'BAY LÊN', home: 'TRỞ VỀ'};
export const FIRE_RANGE = [-22, 30];
export const ARC_RANGE = [0, P.tApogee + 10];
export const HOME_RANGE = [P.tRetro - 10, P.tSplash + 10];
export const RANGES = {fire: FIRE_RANGE, arc: ARC_RANGE, home: HOME_RANGE};

const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
export const CARD = {
  all: {t: 'Mercury-Redstone 3', d: 'Tên lửa Redstone kéo dài, trên đỉnh là con tàu Mercury chở Alan Shepard. Không vào quỹ đạo: bay vọt lên 187 km rồi rơi xuống biển cách 487 km, cả chuyến 15 phút 22 giây, 23 ngày sau Gagarin.', s: [['25,3 m', 'CHIỀU CAO'], ['29,9 t', 'LÚC PHÓNG'], ['15:22', 'PHÚT BAY']]},
  tower: {t: 'Tháp thoát hiểm', d: 'Giàn thép 3 chân cao 5,2 m, trên đỉnh là động cơ rắn 52.000 pound với ba miệng phun xiên để luồng lửa né con tàu. Nếu tên lửa hỏng, nó kéo khoang tàu ra xa. Bay bình thường thì ngay khi tắt máy chính, chính động cơ này cháy để ném tháp đi.', s: [['5,17 m', 'CAO'], ['231 kN', 'LỰC ĐẨY'], ['~1 s', 'CHÁY']]},
  capsule: {t: 'Con tàu Mercury số 7', d: 'Hình chuông cao 2,9 m, đáy 1,89 m. Vỏ là những tấm hợp kim René 41 nhuộm đen, gấp nếp. Shepard nằm ngửa trên ghế đúc vừa khít người, lưng quay về tấm chắn nhiệt. Freedom 7 chỉ có hai ô cửa tròn và một kính tiềm vọng.', s: [['1.833 kg', 'LÚC PHÓNG'], ['1,7 m³', 'KHÔNG GIAN'], ['2', 'Ô CỬA TRÒN']]},
  retro: {t: 'Khối tên lửa hãm', d: 'Buộc vào tâm tấm chắn nhiệt bằng ba đai thép. Bên trong có ba tên lửa hãm, mỗi quả 1.000 pound cháy 10 giây, quả sau cách quả trước 5 giây, và ba tên lửa nhỏ đẩy tàu rời khỏi Redstone. Tấm chắn của Freedom 7 là khối beryllium hút nhiệt, không phải lớp cháy mòn.', s: [['3 × 10 s', 'HÃM'], ['4,45 kN', 'MỖI QUẢ'], ['~137 m/s', 'THIẾT KẾ']]},
  inst: {t: 'Khoang điều khiển + bộ nối', d: 'Khoang kín chứa hệ dẫn đường và hệ tự phát hiện sự cố: nếu tên lửa lệch hướng hay mất lực đẩy, nó tự kích tháp thoát hiểm. Trong bộ nối với con tàu có 340 pound chì làm vật dằn.', s: [['ASIS', 'TỰ PHÁT HIỆN'], ['154 kg', 'VẬT DẰN'], ['1 khối', 'KHÔNG TÁCH']]},
  tank: {t: 'Bình cồn + oxy lỏng', d: 'Cồn etylic 75 % ở bình trên, oxy lỏng ở bình dưới. So với tên lửa Redstone quân sự, thân được kéo dài thêm 1,8 m để đốt lâu hơn. Chỉ có một tầng, cạn nhiên liệu là tắt máy.', s: [['1,78 m', 'ĐƯỜNG KÍNH'], ['75 %', 'CỒN'], ['142 s', 'ĐỐT']]},
  eng: {t: 'Động cơ A-7', d: 'Một buồng đốt cố định. Tua-bin bơm quay bằng hơi nước sinh ra từ H₂O₂ đặc. Để lái, bốn cánh graphit cắm thẳng vào luồng lửa, cộng bốn bánh lái gió ở đầu cánh đuôi.', s: [['347 kN', 'LỰC ĐẨY'], ['215 s', 'ISP MẶT ĐẤT'], ['4 + 4', 'CÁNH LÁI']]},
  pad: {t: 'Bệ phóng số 5, Cape Canaveral', d: 'Một bệ bê tông nhỏ gần bờ biển. Tên lửa đứng trên giá thép thấp, bên dưới là tấm hắt lửa. Tháp dịch vụ màu đỏ đã lùi ra trên đường ray; xe “cherry picker” đỗ cạnh để cứu người qua cửa nếu cần. Shepard nằm trong tàu hơn 4 tiếng vì lệnh phóng bị hoãn nhiều lần.', s: [['09:34', 'GIỜ FLORIDA'], ['4 giờ', 'CHỜ TRONG TÀU'], ['LC-5', 'BỆ']]},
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
  if (t < -3) return 'SHEPARD ĐÃ NẰM TRONG TÀU HƠN 4 TIẾNG VÌ LỆNH PHÓNG BỊ HOÃN';
  if (t < 0) return 'ĐỘNG CƠ A-7 CHÂM LỬA · LỰC ĐẨY TĂNG DẦN';
  if (t < 3) return 'RỜI BỆ 09:34:13 · ĐỒNG HỒ TRONG TÀU BẮT ĐẦU CHẠY';
  if (t < P.tPitch0) return 'BAY THẲNG ĐỨNG';
  if (t < 60) return 'NGHIÊNG DẦN VỀ ĐÔNG NAM, RA BIỂN';
  if (t < 95) return 'ÁP SUẤT ĐỘNG LỚN NHẤT · RUNG MẠNH, SHEPARD KHÔNG ĐỌC NỔI ĐỒNG HỒ';
  if (t < P.cut) return 'GIA TỐC TĂNG DẦN TỚI 6 g KHI NHIÊN LIỆU CẠN';
  if (t < P.cut + 3) return 'TẮT MÁY GIÂY 142 · ĐỘNG CƠ THOÁT HIỂM CHÁY, NÉM THÁP ĐI';
  if (t < P.tSep + 2) return 'GIÂY 152: KẸP TÁCH NHẢ, BA TÊN LỬA NHỎ ĐẨY TÀU RỜI REDSTONE';
  if (t < P.tTurnEnd) return 'TÀU TỰ QUAY 180°: TẤM CHẮN NHIỆT RA PHÍA TRƯỚC';
  if (t < P.tRetroAtt) return 'SHEPARD TỰ LÁI: THỬ CHÚC, XOAY, LẮC · NHÌN QUA KÍNH TIỀM VỌNG';
  if (t < P.tRetro) return 'ĐỈNH ĐƯỜNG BAY 187,5 KM · KHÔNG TRỌNG LƯỢNG 5 PHÚT';
  if (t < P.tRetro + P.retroDur) return 'BA TÊN LỬA HÃM CHÁY NỐI NHAU, MỖI QUẢ CÁCH 5 GIÂY';
  if (t < P.tPack + 4) return 'BỎ KHỐI HÃM · ĐÈN BÁO KHÔNG SÁNG, SHEPARD BẤM TAY';
  if (f.h > 45000) return 'RƠI XUỐNG DỐC · TẤM BERYLLIUM HÚT NHIỆT';
  if (f.h > 15000 && f.drogueT < 0) return 'GIA TỐC LÊN 11 g · SHEPARD VẪN GỌI SỐ ĐO VỀ MẶT ĐẤT';
  if (f.drogueT < 0) return 'RƠI QUA TẦNG ĐỐI LƯU';
  if (f.mainT < 0) return '6,4 KM: DÙ PHỤ 1,8 M BUNG';
  if (f.mainT < 8) return '3 KM: NẮP ĂNG-TEN BẬT RA, KÉO DÙ CHÍNH 19 M';
  if (f.splashT < 0) return 'TẤM CHẮN NHIỆT HẠ XUỐNG 1,2 M, BUNG TÚI ĐỆM · HẠ 9 M/S';
  return 'ĐÁP XUỐNG BIỂN 09:49 CÁCH 487 KM · TRỰC THĂNG ĐÓN VỀ TÀU LAKE CHAMPLAIN';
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
  add(`<svg style="position:absolute;left:24px;top:14px" width="40" height="60" viewBox="0 0 40 60"><path d="M20 2v14" stroke="#fff" stroke-width="2"/><path d="M15 16h10l2 10H13z" fill="#fff"/><path d="M13 26h14l7 24H6z" fill="#fff"/><path d="M6 50h28v3H6z" fill="#fff" opacity=".8"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:66px;top:34px;color:#fff;font-size:12.5px;font-weight:700;letter-spacing:2px">MERCURY</div>`);
  add(`<div class="sm hd" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÊN LỬA</div>`);
  add(`<div class="hd" style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Freedom 7 · Shepard <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#d3dbe2">MỸ · CAPE CANAVERAL · 05/05/1961, 09:34 GIỜ FLORIDA (21:34 HÀ NỘI) · NGƯỜI MỸ ĐẦU TIÊN BAY VÀO VŨ TRỤ</div>`);
  add(`<div class="sm hd" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1376px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">25 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm hd" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">CAO<br>29,9 TẤN<br>LÚC PHÓNG</div>`);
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
  btn.fire = add(`<div class="bt" style="left:1330px;top:384px;width:70px;height:24px;border:none;background:transparent">${SEQ_LABEL.fire}</div>`);
  btn.arc = add(`<div class="bt" style="left:1400px;top:384px;width:76px;height:24px;border:none;background:transparent">${SEQ_LABEL.arc}</div>`);
  btn.home = add(`<div class="bt" style="left:1476px;top:384px;width:78px;height:24px;border:none;background:transparent">${SEQ_LABEL.home}</div>`);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.6px;color:#c3ccd4">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: NASA, KẾT QUẢ CHUYẾN BAY MR-3 (1961) · MCDONNELL SEDR 104 · ĐƯỜNG BAY: MÔ HÌNH, KHỚP CÁC MỐC ĐÃ CÔNG BỐ</div>`);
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

  // ------------------------------------------------------------ 01 diagram: the whole flight to true scale over the curved Earth
  const TD = {x0: 6, x1: 248, y0: 140};
  const kx = (TD.x1 - TD.x0) / 500000;
  const RE = 6371000;
  const tdp = (x, h) => {
    const a = x / RE;
    return [TD.x0 + (RE + h) * Math.sin(a) * kx, TD.y0 - ((RE + h) * Math.cos(a) - RE) * kx];
  };
  let arcBase = '';
  {
    const line = (hm) => {
      let e = '';
      for (let x = 0; x <= 500000; x += 10000) {
        const [px, py] = tdp(x, hm);
        e += `${e ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      return e;
    };
    arcBase += `<path d="${line(0)}" fill="none" stroke="${C.ink}" stroke-width="1"/>`;
    for (const hk of [100, 200]) {
      arcBase += `<path d="${line(hk * 1000)}" fill="none" stroke="${C.line}" stroke-dasharray="2 2"/>`;
      const [gx, gy] = tdp(500000, hk * 1000);
      arcBase += txt(gx - 30, gy - 3, `${hk} KM`);
    }
    let b = '';
    let c = '';
    for (let t = 0; t <= P.tSplash; t += 3) {
      const s2 = stateAt(t);
      const [px, py] = tdp(s2.x, s2.h);
      if (t <= P.cut) b += `${b ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
      else c += `${c ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    arcBase += `<path d="${c}" fill="none" stroke="${C.ink}" stroke-width="1" stroke-dasharray="3 2"/>`;
    arcBase += `<path d="${b}" fill="none" stroke="${C.or}" stroke-width="3" opacity=".55"/>`;
    const mark = (t, s3, dx, dy) => {
      const f = stateAt(t);
      const [px, py] = tdp(f.x, f.h);
      return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="${C.ink}"/>` + txt(px + dx, py + dy, s3);
    };
    arcBase += mark(P.cut, `TẮT MÁY ${vn(MARKS.cut.h / 1000, 0)} KM`, 4, 3);
    arcBase += mark(MARKS.apo.t, 'ĐỈNH 187,5 KM', -26, -6);
    arcBase += mark(P.tRetro + 10, 'HÃM', 5, -2);
    arcBase += mark(MARKS.gmax.t, `${vn(MARKS.gmax.g, 1)} g`, 5, 0);
    arcBase += mark(P.tSplash, 'BIỂN', -24, -4);
    arcBase += txt(TD.x0, TD.y0 + 12, 'LC-5');
    arcBase += txt(TD.x1, TD.y0 + 12, '487 KM', {end: true});
    arcBase += txt(0, 164, 'CAO 187,5 KM · XA 487 KM · 15 PHÚT 22 GIÂY', {fill: C.ink, bold: true});
    arcBase += txt(0, 177, 'ĐÚNG TỈ LỆ, CẢ ĐỘ CONG TRÁI ĐẤT · MÔ HÌNH');
  }

  // ------------------------------------------------------------ 02 charts: thrust on the pad; speed through the climb; g on the way down
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const fChart = (() => {
    const px = (t) => PC.x0 + ((t - FIRE_RANGE[0]) / (FIRE_RANGE[1] - FIRE_RANGE[0])) * (PC.x1 - PC.x0);
    const py = (F) => PC.y0 - (F / 45) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [10, 20, 30, 40]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v) + 3, `${v}`, {size: 7.5});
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
    const py = (v) => PC.y0 - (v / 2400) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [0.5, 1, 1.5, 2]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v * 1000).toFixed(1)}" y2="${py(v * 1000).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v * 1000) + 3, `${vn(v, 1)}`, {size: 7.5});
    for (const t of [0, 100, 200, 300]) b += txt(px(t) - 6, PC.y0 + 12, `${t} s`, {size: 7.5});
    let d = '';
    SIM.rows.forEach((r, i) => {
      if (i % 20 || r[0] > ARC_RANGE[1]) return;
      d += `${d ? 'L' : 'M'}${px(r[0]).toFixed(1)} ${py(r[3]).toFixed(1)}`;
    });
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (f) => Math.max(0, Math.min(ARC_RANGE[1], f.t)), y: (f) => f.v};
  })();
  const gChart = (() => {
    const px = (t) => PC.x0 + ((t - HOME_RANGE[0]) / (HOME_RANGE[1] - HOME_RANGE[0])) * (PC.x1 - PC.x0);
    const py = (g) => PC.y0 - (g / 12) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [4, 8, 12]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v) + 3, `${v}`, {size: 7.5});
    for (const t of [400, 600, 800]) b += txt(px(t) - 6, PC.y0 + 12, `${t} s`, {size: 7.5});
    let d = '';
    for (let t = HOME_RANGE[0] + 20; t < HOME_RANGE[1] - 19; t += 3) d += `${d ? 'L' : 'M'}${px(t).toFixed(1)} ${py(stateAt(t).acc).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (f) => Math.max(HOME_RANGE[0], Math.min(HOME_RANGE[1], f.t)), y: (f) => f.acc};
  })();
  const CHARTS = {fire: [fChart, 'LỰC ĐẨY · TẤN (NÉT ĐỨT: TRỌNG LƯỢNG)'], arc: [vChart, 'VẬN TỐC · KM/S'], home: [gChart, 'GIA TỐC SHEPARD CHỊU · g']};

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
    fire: tickSet([[-3, 'CHÂM LỬA'], [0, 'RỜI BỆ'], [P.tPitch0, 'NGHIÊNG']], FIRE_RANGE),
    arc: tickSet([[MARKS.maxq.t, 'MAX Q'], [P.cut, 'TẮT MÁY'], [P.tSep, 'TÁCH TÀU'], [P.tManual, 'TỰ LÁI'], [MARKS.apo.t, 'ĐỈNH']], ARC_RANGE),
    home: tickSet([[P.tRetro, 'HÃM'], [P.tPack, 'BỎ KHỐI HÃM'], [MARKS.gmax.t, '11 g'], [stateAt(0).tDrogue, 'DÙ PHỤ'], [P.tMain, 'DÙ CHÍNH'], [P.tSplash, 'BIỂN']], HOME_RANGE),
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
      clock.textContent = `FLORIDA ${clockAt(f.t, -5)} · HÀ NỘI ${clockAt(f.t, 7)}`;
      phase.textContent = phaseText(f);
      {
        const [px, py] = tdp(f.x, f.h);
        dia.innerHTML = arcBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      }
      // 02
      const capsule = f.sepT > 0;
      tag02.innerHTML = capsule ? 'CON TÀU<span class="tag">ĐƯỜNG BAY: MÔ HÌNH</span>' : 'TÊN LỬA<span class="tag">ĐƯỜNG BAY: MÔ HÌNH</span>';
      const rows = [
        [capsule ? 'LỰC HÃM' : 'LỰC ĐẨY', capsule ? f.thrust / 13.4e3 : f.thrust / 4.2e5, f.thrust > 100 ? (capsule ? `${vn(f.thrust / 1000, 1)} kN` : `${vn(f.thrust / 9806.65, 1)} tấn`) : '—'],
        ['VẬN TỐC', f.v / 2400, f.v < 1 ? '0 m/s' : f.mach > 0.2 && f.h < 40000 ? `${vn(f.v, 0)} m/s · M${vn(f.mach, 1)}` : `${vn(f.v, 0)} m/s`],
        ['ĐỘ CAO', f.h / 190000, f.h < 1000 ? `${vn(f.h, 0)} m` : `${vn(f.h / 1000, 1)} km`],
        ['GIA TỐC', f.acc / 11, f.lifted ? `${vn(f.acc, 1)} g` : '1,0 g'],
        ['CÁCH BỆ', f.x / 487000, `${vn(f.x / 1000, 0)} km`],
        [capsule ? 'KHỐI LƯỢNG' : 'NHIÊN LIỆU', capsule ? f.m / 1833 : f.fillLox, capsule ? `${vn(f.m, 0)} kg` : `${vn(f.fillLox * 100, 0)} %`],
      ];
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
      tlTime.textContent = seq === 'arc' ? `RỜI BỆ → ĐỈNH · ${xClock(f.t)} · CÁCH BỆ ${vn(f.x / 1000, 0)} KM` : seq === 'home' ? `HÃM → ĐÁP XUỐNG BIỂN · ${xClock(f.t)} · FLORIDA ${clockAt(f.t, -5)}` : `CHÂM LỬA → RỜI BỆ · ${xClock(f.t)}`;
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
