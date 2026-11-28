// The Friendship 7 console at 1600 x 900, in Vietnamese (the Freedom 7 layout): header; 01 the T clock with Florida and
// Hà Nội time, the phase, and the flight drawn to true scale round the whole Earth (the orbit 161-261 km up is a hair
// over the surface; the night half shaded); 02 the readouts with a chart; 03 the part card; 04 sequence; 05 parts;
// 06 views; 07 display; the timeline; labels.
import {clockAt, MARKS, P, PERIOD, SIM, stateAt, T_PACK} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['tower', 'capsule', 'retro', 'tank', 'booster', 'sustainer', 'pad'];
export const PART_LABEL = {tower: 'THÁP THOÁT HIỂM', capsule: 'KHOANG TÀU', retro: 'KHỐI HÃM', tank: 'BÌNH “BÓNG BAY”', booster: 'KHỐI ĐẨY RỜI', sustainer: 'MÁY DUY TRÌ', pad: 'BỆ LC-14'};
export const VIEWS = ['hero', 'wide', 'tail', 'chase'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', tail: 'ĐUÔI', chase: 'BAY THEO'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['fire', 'arc', 'orbit', 'home'];
export const SEQ_LABEL = {fire: 'PHÓNG', arc: 'BAY LÊN', orbit: '3 VÒNG', home: 'TRỞ VỀ'};
export const FIRE_RANGE = [-30, 20];
export const ARC_RANGE = [0, 345];
export const ORBIT_RANGE = [P.seco, P.tRetro];
export const HOME_RANGE = [P.tRetro - 10, P.tSplash + 10];
export const RANGES = {fire: FIRE_RANGE, arc: ARC_RANGE, orbit: ORBIT_RANGE, home: HOME_RANGE};

const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
export const CARD = {
  all: {t: 'Mercury-Atlas 6', d: 'Tên lửa đạn đạo Atlas sửa lại để chở người, trên đỉnh là con tàu Mercury Friendship 7 của John Glenn. Bay 3 vòng quanh Trái Đất trong 4 giờ 55 phút ở độ cao 161–261 km rồi đáp xuống Đại Tây Dương: người Mỹ đầu tiên lên quỹ đạo.', s: [['29,1 m', 'CHIỀU CAO'], ['≈119 t', 'LÚC PHÓNG'], ['3 vòng', '4 GIỜ 55 PHÚT']]},
  tower: {t: 'Tháp thoát hiểm', d: 'Giàn thép 3 chân, trên đỉnh là động cơ rắn 52.000 pound với ba miệng phun xiên. Nếu tên lửa hỏng, nó kéo khoang tàu ra xa. Trên Atlas, tháp còn ở lại thêm 20 giây sau khi bỏ khối đẩy; giây 153 chính động cơ này cháy để ném tháp đi.', s: [['5,17 m', 'CAO'], ['231 kN', 'LỰC ĐẨY'], ['T+153 s', 'BỎ THÁP']]},
  capsule: {t: 'Con tàu Mercury số 13', d: 'Cùng hình chuông như Freedom 7 nhưng có một cửa sổ lớn hình thang trước mặt phi hành gia. Glenn nằm ngửa, lưng quay về tấm chắn nhiệt. Trên quỹ đạo tàu bay đuôi trước, mũi chúc xuống 34°.', s: [['1.935 kg', 'LÚC PHÓNG'], ['1.355 kg', 'TRÊN QUỸ ĐẠO'], ['1', 'CỬA SỔ LỚN']]},
  retro: {t: 'Khối tên lửa hãm', d: 'Ba tên lửa hãm buộc vào tâm tấm chắn nhiệt cháy mòn (sợi thủy tinh tẩm nhựa). Tín hiệu “Segment 51” báo tấm chắn đã lỏng, nên mặt đất bảo Glenn giữ khối hãm khi trở về để ba đai thép ghì tấm chắn lại. Về sau mới biết chỉ là công tắc hỏng.', s: [['3 × 10 s', 'HÃM'], ['~137 m/s', 'GIẢM TỐC'], ['GIỮ LẠI', 'KHI VỀ']]},
  tank: {t: 'Bình “bóng bay”', d: 'Vỏ thép không gỉ chỉ dày 0,4–1,2 mm, đứng vững nhờ áp suất bên trong như quả bóng: xả hơi là bẹp. Oxy lỏng ở trên, dầu hỏa RP-1 ở dưới, ngăn bằng một vách cong lồi lên. Trên bệ, sương đóng trắng quanh bình oxy.', s: [['3,05 m', 'ĐƯỜNG KÍNH'], ['0,38 mm', 'VỎ MỎNG NHẤT'], ['≈110 t', 'NHIÊN LIỆU']]},
  booster: {t: 'Khối đẩy rời (“1½ tầng”)', d: 'Hai động cơ đẩy LR89 trong hai bầu ốp hai bên. Cả năm động cơ cháy ngay từ bệ; giây 129,6 hai động cơ đẩy tắt và cả khối 3,2 tấn trượt ra sau trên ray rồi rơi, bỏ lại thân bình và máy duy trì.', s: [['2 × 685 kN', 'MẶT ĐẤT'], ['3.193 kg', 'KHỐI RỜI'], ['129,6 s', 'TẮT']]},
  sustainer: {t: 'Máy duy trì + 2 máy chỉnh', d: 'Động cơ LR105 ở giữa đốt từ bệ tới tận quỹ đạo, 301 giây. Hai động cơ nhỏ LR101 hai bên sườn chỉnh hướng và tốc độ lần cuối. Mặt đất lái tên lửa bằng sóng vô tuyến.', s: [['363 kN', 'CHÂN KHÔNG'], ['301 s', 'ĐỐT'], ['2 × 4,4 kN', 'CHỈNH']]},
  pad: {t: 'Bệ phóng số 14, Cape Canaveral', d: 'Atlas đứng trên bệ bê tông cao 6,7 m ở đỉnh một con dốc; lửa đổ xuống hố bên dưới. Cột cáp cao 25,8 m; tháp dịch vụ đỏ cao 47 m đã lùi ra 90 m. Hầm điều khiển hình vòm cách 229 m. Lệnh phóng đã hoãn nhiều tuần.', s: [['09:47', 'GIỜ FLORIDA'], ['6,7 m', 'CAO BỆ'], ['LC-14', 'BỆ']]},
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
  if (t < -3) return 'GLENN ĐÃ NẰM TRONG TÀU HƠN 3 TIẾNG CHỜ GIỜ PHÓNG';
  if (t < 0) return 'NĂM ĐỘNG CƠ CÙNG CHÂM LỬA · GIÁ GIỮ GHÌ TÊN LỬA LẠI VÀI GIÂY';
  if (t < 3) return 'RỜI BỆ 09:47:39 · “GODSPEED, JOHN GLENN”';
  if (t < P.tRoll1) return 'XOAY 30° SANG HƯỚNG BAY CỦA QUỸ ĐẠO';
  if (t < 60) return 'NGHIÊNG DẦN VỀ HƯỚNG ĐÔNG-ĐÔNG BẮC, RA ĐẠI TÂY DƯƠNG';
  if (t < 100) return 'QUA VÙNG ÁP SUẤT ĐỘNG LỚN NHẤT';
  if (t < P.beco) return 'GIA TỐC TĂNG DẦN TỚI 6,7 g';
  if (t < P.tStage + 3) return 'GIÂY 129,6: TẮT 2 ĐỘNG CƠ ĐẨY · CẢ KHỐI ĐẨY TRƯỢT RA SAU, RƠI ĐI';
  if (t < P.tTower - 1) return 'CÒN MÁY DUY TRÌ + 2 MÁY CHỈNH · GIA TỐC TỤT XUỐNG 1,4 g';
  if (t < P.tTower + 3) return 'GIÂY 153: ĐỘNG CƠ THOÁT HIỂM CHÁY, NÉM THÁP ĐI · GLENN THẤY KHÓI';
  if (t < P.seco - 25) return 'MẶT ĐẤT LÁI TÊN LỬA BẰNG SÓNG VÔ TUYẾN';
  if (t < P.seco) return 'GIA TỐC LÊN 7,7 g KHI BÌNH GẦN CẠN';
  if (t < P.tSep + 2) return 'GIÂY 301: TẮT MÁY Ở 161 KM, 7.843 M/S · VÀO QUỸ ĐẠO';
  if (t < P.tTurnEnd) return 'TÀU TÁCH, TỰ QUAY ĐẦU: TẤM CHẮN NHIỆT RA PHÍA TRƯỚC';
  if (t < P.tRetro) {
    if (t > P.tSeg51 - 900) return 'TÍN HIỆU 51 BÁO TẤM CHẮN NHIỆT LỎNG · QUYẾT ĐỊNH GIỮ KHỐI HÃM';
    const rising = f.sunRising;
    if (rising && f.sunEl > -2 && f.sunEl < 12) return '“ĐOM ĐÓM”: HÀNG NGHÌN HẠT SÁNG BAY QUANH TÀU LÚC BÌNH MINH';
    if (!rising && f.sunEl > -3 && f.sunEl < 6) return 'HOÀNG HÔN TRÊN QUỸ ĐẠO · CỨ 88 PHÚT MỘT LẦN';
    if (f.sunEl < 0) return 'ĐÊM: 45 PHÚT TRONG BÓNG TRÁI ĐẤT';
    return `VÒNG ${Math.min(3, Math.floor(f.orbit) + 1)} / 3 · 88,5 PHÚT MỘT VÒNG`;
  }
  if (t < P.tRetro + P.retroDur) return 'TRÊN CALIFORNIA: BA TÊN LỬA HÃM CHÁY NỐI NHAU, CÁCH 5 GIÂY';
  if (t < T_PACK) return 'GIỮ KHỐI HÃM: BA ĐAI THÉP GHÌ TẤM CHẮN NHIỆT';
  if (f.burnT < 45) return 'KHỐI HÃM CHÁY VỠ · “MỘT QUẢ CẦU LỬA THẬT SỰ NGOÀI KIA”';
  if (f.h > 12000 && f.drogueT < 0) return 'GIA TỐC LÊN 7,7 g · MẤT LIÊN LẠC HƠN 4 PHÚT';
  if (f.drogueT < 0) return 'RƠI QUA TẦNG ĐỐI LƯU';
  if (f.mainT < 0) return '6,6 KM: DÙ PHỤ BUNG';
  if (f.mainT < 8) return '3 KM: NẮP ĂNG-TEN BẬT RA, KÉO DÙ CHÍNH 19 M';
  if (f.splashT < 0) return 'TẤM CHẮN NHIỆT HẠ XUỐNG, BUNG TÚI ĐỆM';
  return 'ĐÁP XUỐNG BIỂN 14:43 GIỜ FLORIDA · TÀU KHU TRỤC NOA VỚT SAU 17 PHÚT';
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
  add(`<div class="hd" style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Friendship 7 · Glenn <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#d3dbe2">MỸ · CAPE CANAVERAL · 20/02/1962, 09:47 GIỜ FLORIDA (21:47 HÀ NỘI) · NGƯỜI MỸ ĐẦU TIÊN BAY QUANH TRÁI ĐẤT</div>`);
  add(`<div class="sm hd" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1376px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">29 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm hd" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">CAO<br>≈119 TẤN<br>LÚC PHÓNG</div>`);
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
  SEQS.forEach((k, i) => (btn[k] = add(`<div class="bt" style="left:${1330 + i * 56}px;top:384px;width:56px;height:24px;padding:0;border:none;background:transparent">${SEQ_LABEL[k]}</div>`)));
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.6px;color:#c3ccd4">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: NASA, KẾT QUẢ CHUYẾN BAY MA-6 (1962) · NASA SP-45 · MCDONNELL SEDR 104 · ĐƯỜNG BAY: MÔ HÌNH, KHỚP CÁC MỐC ĐÃ CÔNG BỐ</div>`);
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

  // ------------------------------------------------------------ 01 diagram: the trajectory plane, the whole Earth to scale
  const ED = {cx: 127, cy: 76, r: 66};
  const RE = 6371000;
  const kd = ED.r / RE;
  // the angle round the disc: the inertial angle in the trajectory plane, 0 = the pad at the top, clockwise
  const edp = (th, h) => [ED.cx + (RE + h) * kd * Math.sin(th), ED.cy - (RE + h) * kd * Math.cos(th)];
  // where the Sun is in that plane: the angle with the highest Sun on the first orbit
  const SUN_TH = (() => {
    let best = [-99, 0];
    for (let t = P.seco; t < P.seco + PERIOD; t += 30) {
      const f = stateAt(t);
      if (f.sunEl > best[0]) best = [f.sunEl, f.th];
    }
    return best[1];
  })();
  let arcBase = '';
  {
    // the night half
    const a0 = SUN_TH + Math.PI / 2;
    const [x0, y0] = edp(a0, 0);
    const [x1, y1] = edp(a0 + Math.PI, 0);
    arcBase += `<circle cx="${ED.cx}" cy="${ED.cy}" r="${ED.r}" fill="#dfe8f0" stroke="${C.ink}" stroke-width="1"/>`;
    arcBase += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${ED.r} ${ED.r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="#3b4a5a" opacity=".35"/>`;
    const [sx, sy] = edp(SUN_TH, 2.2e6);
    arcBase += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3" fill="${C.gold}"/>` + txt(sx + 5, sy + 3, 'MẶT TRỜI', {fill: C.gold});
    let b = '';
    let c = '';
    let e = '';
    for (let t = 0; t <= P.tSplash; t += t < 400 ? 2 : t < P.tRetro - 100 ? 30 : 4) {
      const f = stateAt(t);
      const [px, py] = edp(f.th, f.h);
      const seg = `${px.toFixed(1)} ${py.toFixed(1)}`;
      if (t <= P.seco) b += `${b ? 'L' : 'M'}${seg}`;
      else if (t < P.tRetro) c += `${c ? 'L' : 'M'}${seg}`;
      else e += `${e ? 'L' : 'M'}${seg}`;
    }
    arcBase += `<path d="${c}" fill="none" stroke="${C.or}" stroke-width="1.1" opacity=".55"/>`;
    arcBase += `<path d="${b}" fill="none" stroke="${C.or}" stroke-width="2.6"/>`;
    arcBase += `<path d="${e}" fill="none" stroke="${C.ink}" stroke-width="1.4"/>`;
    const mark = (t, s3, dx, dy) => {
      const f = stateAt(t);
      const [px, py] = edp(f.th, f.h);
      return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="${C.ink}"/>` + txt(px + dx, py + dy, s3);
    };
    arcBase += mark(0, 'LC-14', -12, -5);
    arcBase += mark(P.seco, 'VÀO QUỸ ĐẠO', 5, -1);
    arcBase += mark(P.tRetro, 'HÃM', -22, 3);
    arcBase += mark(P.tSplash, 'BIỂN', -20, 10);
    arcBase += txt(0, 164, `QUỸ ĐẠO ${vn(MARKS.peri.h / 1000, 0)} × ${vn(MARKS.apo.h / 1000, 0)} KM · ${vn(PERIOD / 60, 1)} PHÚT MỘT VÒNG`, {fill: C.ink, bold: true});
    arcBase += txt(0, 177, 'ĐÚNG TỈ LỆ: QUỸ ĐẠO CHỈ CAO HƠN MẶT ĐẤT MỘT SỢI TÓC · MÔ HÌNH');
  }

  // ------------------------------------------------------------ 02 charts: thrust on the pad; speed through the climb; g on the way down
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const fChart = (() => {
    const px = (t) => PC.x0 + ((t - FIRE_RANGE[0]) / (FIRE_RANGE[1] - FIRE_RANGE[0])) * (PC.x1 - PC.x0);
    const py = (F) => PC.y0 - (F / 180) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [50, 100, 150]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v) + 3, `${v}`, {size: 7.5});
    for (const t of [-30, -20, -10, 0, 10]) b += txt(px(t) - 6, PC.y0 + 12, `${t}`, {size: 7.5});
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
    const py = (v) => PC.y0 - (v / 8000) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [2, 4, 6, 8]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v * 1000).toFixed(1)}" y2="${py(v * 1000).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v * 1000) + 3, `${v}`, {size: 7.5});
    for (const t of [0, 100, 200, 300]) b += txt(px(t) - 6, PC.y0 + 12, `${t} s`, {size: 7.5});
    let d = '';
    SIM.rows.forEach((r) => {
      if (r[0] > ARC_RANGE[1] || Math.round(r[0] * 10) % 20) return;
      d += `${d ? 'L' : 'M'}${px(r[0]).toFixed(1)} ${py(r[4]).toFixed(1)}`;
    });
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (f) => Math.max(0, Math.min(ARC_RANGE[1], f.t)), y: (f) => f.vi};
  })();
  const hChart = (() => {
    const px = (t) => PC.x0 + ((t - ORBIT_RANGE[0]) / (ORBIT_RANGE[1] - ORBIT_RANGE[0])) * (PC.x1 - PC.x0);
    const py = (h) => PC.y0 - ((h - 140) / 140) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [160, 200, 240, 280]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v) + 3, `${v}`, {size: 7.5});
    for (const k of [1, 2, 3]) b += txt(px(P.seco + (k - 0.5) * PERIOD) - 12, PC.y0 + 12, `VÒNG ${k}`, {size: 7.5});
    let d = '';
    for (let t = ORBIT_RANGE[0]; t <= ORBIT_RANGE[1]; t += 60) d += `${d ? 'L' : 'M'}${px(t).toFixed(1)} ${py(stateAt(t).h / 1000).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (f) => Math.max(ORBIT_RANGE[0], Math.min(ORBIT_RANGE[1], f.t)), y: (f) => f.h / 1000};
  })();
  const gChart = (() => {
    const px = (t) => PC.x0 + ((t - HOME_RANGE[0]) / (HOME_RANGE[1] - HOME_RANGE[0])) * (PC.x1 - PC.x0);
    const py = (g) => PC.y0 - (g / 9) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [3, 6, 9]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v) + 3, `${v}`, {size: 7.5});
    for (const [t, n] of [[P.tRetro, 'HÃM'], [MARKS.gmax.t, 'g MAX'], [P.tSplash, 'BIỂN']]) b += txt(px(t) - 8, PC.y0 + 12, n, {size: 7.5});
    let d = '';
    for (let t = HOME_RANGE[0] + 5; t < HOME_RANGE[1] - 5; t += 3) d += `${d ? 'L' : 'M'}${px(t).toFixed(1)} ${py(stateAt(t).acc).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (f) => Math.max(HOME_RANGE[0], Math.min(HOME_RANGE[1], f.t)), y: (f) => f.acc};
  })();
  const CHARTS = {fire: [fChart, 'LỰC ĐẨY · TẤN (NÉT ĐỨT: TRỌNG LƯỢNG)'], arc: [vChart, 'VẬN TỐC SO VỚI TÂM TRÁI ĐẤT · KM/S'], orbit: [hChart, 'ĐỘ CAO QUỸ ĐẠO · KM'], home: [gChart, 'GIA TỐC GLENN CHỊU · g']};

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
    fire: tickSet([[-3, 'CHÂM LỬA'], [0, 'RỜI BỆ'], [P.tRoll0, 'XOAY']], FIRE_RANGE),
    arc: tickSet([[MARKS.maxq.t, 'MAX Q'], [P.beco, 'BỎ KHỐI ĐẨY'], [P.tTower, 'BỎ THÁP'], [P.seco, 'VÀO QUỸ ĐẠO'], [P.tSep, 'TÁCH']], ARC_RANGE),
    orbit: tickSet([[2120, 'HOÀNG HÔN'], [4800, 'ĐOM ĐÓM'], [P.seco + PERIOD, 'VÒNG 2'], [P.seco + 2 * PERIOD, 'VÒNG 3'], [P.tSeg51, 'TÍN HIỆU 51']], ORBIT_RANGE),
    home: tickSet([[P.tRetro, 'HÃM'], [T_PACK, 'KHỐI HÃM CHÁY'], [MARKS.gmax.t, 'g MAX'], [MARKS.drogue.t, 'DÙ PHỤ'], [P.tMain, 'DÙ CHÍNH'], [P.tSplash, 'BIỂN']], HOME_RANGE),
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
        const [px, py] = edp(f.th, f.h);
        dia.innerHTML = arcBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      }
      // 02
      const capsule = f.sepT > 0;
      tag02.innerHTML = capsule ? 'CON TÀU<span class="tag">ĐƯỜNG BAY: MÔ HÌNH</span>' : 'TÊN LỬA<span class="tag">ĐƯỜNG BAY: MÔ HÌNH</span>';
      const rows = [
        [capsule ? 'LỰC HÃM' : 'LỰC ĐẨY', capsule ? f.thrust / 18.3e3 : f.thrust / 1.75e6, f.thrust > 100 ? (capsule ? `${vn(f.thrust / 1000, 1)} kN` : `${vn(f.thrust / 9806.65, 1)} tấn`) : '—'],
        ['VẬN TỐC', f.vi / 8000, f.v < 1 ? '0 m/s' : f.mach > 0.2 && f.h < 40000 ? `${vn(f.v, 0)} m/s · M${vn(f.mach, 1)}` : `${vn(f.vi, 0)} m/s`],
        ['ĐỘ CAO', f.h / 270000, f.h < 1000 ? `${vn(f.h, 0)} m` : `${vn(f.h / 1000, 1)} km`],
        ['GIA TỐC', f.acc / 8, f.lifted ? `${vn(f.acc, 1)} g` : '1,0 g'],
        ['VÒNG', f.orbit / 3, f.t < P.seco ? '—' : `${vn(Math.min(3, f.orbit), 2)} / 3`],
        [capsule ? 'KHỐI LƯỢNG' : 'NHIÊN LIỆU', capsule ? f.m / 1935 : f.fillLox, capsule ? `${vn(f.m, 0)} kg` : `${vn(f.fillLox * 100, 0)} %`],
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
      tlTime.textContent = seq === 'arc' ? `RỜI BỆ → QUỸ ĐẠO · ${xClock(f.t)}` : seq === 'orbit' ? `3 VÒNG QUANH TRÁI ĐẤT · ${xClock(f.t)} · FLORIDA ${clockAt(f.t, -5)}` : seq === 'home' ? `HÃM → ĐÁP XUỐNG BIỂN · ${xClock(f.t)} · FLORIDA ${clockAt(f.t, -5)}` : `CHÂM LỬA → RỜI BỆ · ${xClock(f.t)}`;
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
