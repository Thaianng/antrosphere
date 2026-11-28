// The V-2 console at 1600 x 900, in Vietnamese (the Voyager/Cassini layout): header; 01 the X-time clock, the phase and
// the trajectory drawn to true scale (320 km across, 88 km up: the arc is that flat); 02 the readouts with a curve;
// 03 the part card; 04 sequence; 05 parts; 06 views; 07 display; the timeline; labels with leaders; the pointer.
import {MARKS, P, SIM, stateAt, T_CUT, T_IMPACT, T_LIFT} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['war', 'gyro', 'alc', 'lox', 'pump', 'eng', 'vane'];
export const PART_LABEL = {war: 'ĐẦU ĐẠN', gyro: 'ĐIỀU KHIỂN', alc: 'BÌNH CỒN', lox: 'BÌNH OXY', pump: 'TUA-BIN BƠM', eng: 'BUỒNG ĐỐT', vane: 'CÁNH LÁI'};
export const VIEWS = ['hero', 'wide', 'tail', 'chase'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', tail: 'ĐUÔI', chase: 'BAY THEO'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['fire', 'arc'];
export const SEQ_LABEL = {fire: 'PHÓNG', arc: 'ĐƯỜNG BAY 320 KM'};
export const FIRE_RANGE = [-70, 75];
export const ARC_RANGE = [0, Math.ceil(T_IMPACT)];

const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
export const CARD = {
  all: {t: 'V-2 (Aggregat 4)', d: 'Tên lửa đạn đạo tầm xa đầu tiên, cũng là vật đầu tiên do con người làm ra bay lên quá 100 km. Một động cơ cồn và oxy lỏng đốt 65 giây, rồi bay tự do 4 phút rưỡi tới mục tiêu cách 320 km.', s: [['14,0 m', 'CHIỀU CAO'], ['12,8 t', 'LÚC PHÓNG'], ['25 t', 'LỰC ĐẨY']]},
  war: {t: 'Đầu đạn', d: 'Vỏ thép mũi nhọn chứa khoảng 738 kg amatol, ngòi nổ ở chóp. Khi rơi, vỏ nóng lên vì ma sát không khí; thuốc nổ phải là loại chịu nhiệt.', s: [['~1 t', 'CẢ ĐẦU ĐẠN'], ['738 kg', 'AMATOL'], ['2,0 m', 'DÀI']]},
  gyro: {t: 'Khoang điều khiển', d: 'Hai con quay: Horizont giữ góc nghiêng theo chương trình, Vertikant giữ hướng và chống lăn. Bộ trộn tín hiệu (Mischgerät) lái các cánh; máy thu vô tuyến ra lệnh tắt máy.', s: [['2', 'CON QUAY'], ['4', 'CỬA KHOANG'], ['1,4 m', 'DÀI']]},
  alc: {t: 'Bình cồn (B-Stoff)', d: 'Cồn 75 % pha 25 % nước, để ngọn lửa bớt nóng. Bình nằm trên; ống dẫn cồn chạy xuyên qua giữa bình oxy lỏng bên dưới. Cồn còn chảy quanh vỏ buồng đốt để làm mát trước khi được đốt.', s: [[`${vn(P.alc)} kg`, 'CỒN'], ['75 %', 'ETHANOL'], ['giữa', 'XUYÊN BÌNH OXY']]},
  lox: {t: 'Bình oxy lỏng (A-Stoff)', d: 'Oxy lỏng ở −183 °C. Bình bọc bông thuỷ tinh nhưng vẫn bay hơi, nên được nạp cuối cùng, 30 phút trước giờ phóng; vỏ ngoài phủ một lớp băng trắng.', s: [[`${vn(P.lox)} kg`, 'OXY LỎNG'], ['−183 °C', 'NHIỆT ĐỘ'], ['1,24 : 1', 'OXY : CỒN']]},
  pump: {t: 'Tua-bin bơm', d: 'Hơi nước nóng từ hydro peroxit (T-Stoff) phân huỷ bởi natri pemanganat (Z-Stoff) quay tua-bin; một trục chung kéo hai bơm ly tâm, đẩy 130 kg nhiên liệu mỗi giây (72 kg oxy + 58 kg cồn).', s: [['580', 'MÃ LỰC'], [vn(P.rpm), 'VÒNG/PHÚT'], ['130 kg/s', 'LƯU LƯỢNG']]},
  eng: {t: 'Buồng đốt 18 cốc phun', d: 'Không phun thẳng vào một buồng lớn được, nên kỹ sư ghép 18 buồng đốt nhỏ ("cốc") trên nóc: 6 vòng trong, 12 vòng ngoài. Mỗi cốc có một đầu phun oxy bằng đồng 120 lỗ. Thành buồng làm mát bằng chính dòng cồn và màng cồn phun dọc vách.', s: [['25 t', 'LỰC ĐẨY'], ['~15 bar', 'ÁP SUẤT'], ['~2.700 °C', 'NHIỆT ĐỘ']]},
  vane: {t: 'Cánh lái', d: 'Bốn cánh graphit đặt ngay trong luồng khí phụt ra lái tên lửa khi còn chậm; bốn bánh lái gió trên đuôi đi cùng. Mỗi cặp cánh lửa + bánh lái gió quay cùng nhau nhờ xích. Graphit cháy mòn dần trong lửa nhưng đủ cho 65 giây.', s: [['4 + 4', 'CÁNH'], ['graphit', 'VẬT LIỆU'], ['3,56 m', 'SẢI ĐUÔI']]},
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
.call b{display:flex;align-items:center;gap:6px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1px;color:${C.ink}}
.call b i{display:block;width:6px;height:6px;background:${C.or}}
.call span{display:block;font:600 8.6px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};margin-top:2px}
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
  const m = Math.floor(a / 60);
  const x = a - m * 60;
  return `${String(m).padStart(2, '0')}:${x.toFixed(1).padStart(4, '0').replace('.', ',')}`;
};
export const xClock = (t) => `X ${t < 0 ? '−' : '+'} ${mmss(t)}`;

/** what is happening at X-time t (the orange line in panel 01) */
export function phaseText(f) {
  const t = f.t;
  if (t < -10) return 'ĐÃ NẠP NHIÊN LIỆU · OXY LỎNG BAY HƠI QUA VAN XẢ · XE MEILLERWAGEN ĐÃ RÚT ĐI';
  if (t < P.tIgn) return 'NGÒI LỬA TRÊN QUE GỖ ĐÃ ĐẨY VÀO TRONG VÒI · SẴN SÀNG';
  if (t < P.tPre) return 'ZÜNDUNG: NGÒI ĐIỆN CHÁY, XOAY TRÒN TRONG BUỒNG ĐỐT';
  if (t < P.tMain) return 'VORSTUFE: NHIÊN LIỆU TỰ CHẢY VÀO BUỒNG, ~3 TẤN · NGƯỜI BẮN NHÌN NGỌN LỬA';
  if (!f.lifted) return 'HAUPTSTUFE: TUA-BIN BƠM QUAY LÊN, LỰC ĐẨY VỌT TỚI 25 TẤN';
  if (f.tl < P.vertical) return 'RỜI BỆ · BAY THẲNG ĐỨNG 4 GIÂY';
  if (f.mach < 1) return 'CON QUAY HORIZONT NGHIÊNG DẦN TÊN LỬA VỀ PHÍA MỤC TIÊU';
  if (f.endStage) return 'VORENDSTUFE: CÒN 8 TẤN TRONG VÀI GIÂY CUỐI ĐỂ TẮT MÁY ĐÚNG TỐC ĐỘ';
  if (t < T_CUT) return 'VƯỢT TỐC ĐỘ ÂM THANH · CÁNH GRAPHIT TRONG LỬA GIỮ HƯỚNG';
  if (t < T_CUT + 3) return 'BRENNSCHLUSS: LỆNH TẮT MÁY KHI ĐẠT VẬN TỐC ĐÃ ĐỊNH';
  if (f.vy > 0) return 'BAY TỰ DO THEO QUỸ ĐẠO ĐẠN ĐẠO, KHÔNG CÒN ĐIỀU KHIỂN';
  if (f.h > 30000) return 'QUA ĐỈNH · RƠI XUỐNG, CHƯA AI Ở MỤC TIÊU NGHE THẤY GÌ';
  if (!f.landed) return 'VÀO LẠI KHÍ QUYỂN · NHANH HƠN TIẾNG ĐỘNG CỦA CHÍNH NÓ';
  return 'CHẠM ĐẤT · TIẾNG RÍT TỚI SAU VỤ NỔ';
}

export function createConsole(app, opts = {}) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  if (opts.film) ui.classList.add('film');
  let CTL = false; // controls: hidden in the film (nobody can press them in a video)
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
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:24px;top:18px" width="40" height="52" viewBox="0 0 40 52"><path d="M20 3c5 6 6 12 6 18v19h-12V21c0-6 1-12 6-18z" fill="#fff"/><path d="M14 32l-7 9v5l7-4zM26 32l7 9v5l-7-4z" fill="#fff"/><path d="M17 44h6l-1 5h-4z" fill="#fff" opacity=".8"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:74px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">A-4</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÊN LỬA</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">V-2 (A-4) <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">ĐỨC · PEENEMÜNDE · BAY THÀNH CÔNG ĐẦU TIÊN 03/10/1942 · TÊN LỬA ĐẠN ĐẠO ĐẦU TIÊN</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1376px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">14 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">CAO<br>12,8 TẤN<br>LÚC PHÓNG</div>`);
  {
    let h = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) h += `<path d="M${c * 25.5 + 4} ${r * 25.5}v8M${c * 25.5} ${r * 25.5 + 4}h8" stroke="${C.or}" stroke-width="1.1" opacity=".6"/>`;
    add(`<svg style="position:absolute;left:808px;top:80px" width="300" height="64">${h}</svg>`);
  }

  // ------------------------------------------------------------ 01 clock, phase, trajectory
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
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.6px;line-height:1.5;color:#4b555e"></div>`);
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
  btn.fire = add(`<div class="bt" style="left:1330px;top:384px;width:84px;height:24px;border:none;background:transparent">${SEQ_LABEL.fire}</div>`);
  btn.arc = add(`<div class="bt" style="left:1414px;top:384px;width:140px;height:24px;border:none;background:transparent">${SEQ_LABEL.arc}</div>`);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: SỔ TAY A-4 · NEUFELD 1995 · SUTTON 2006 · QUỸ ĐẠO: MÔ HÌNH ĐIỂM KHỐI, TÊN LỬA 320 KM</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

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

  // ------------------------------------------------------------ 01 diagram: the trajectory to true scale
  const TD = {x0: 8, x1: 246, y0: 150};
  const kx = (TD.x1 - TD.x0) / 330000; // px per metre, both axes (true scale)
  const tdx = (x) => TD.x0 + x * kx;
  const tdy = (h) => TD.y0 - h * kx;
  let arcBase = '';
  {
    arcBase += `<line x1="${TD.x0}" x2="${TD.x1}" y1="${TD.y0}" y2="${TD.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const km of [100]) arcBase += `<line x1="${TD.x0}" x2="${TD.x1}" y1="${tdy(km * 1000).toFixed(1)}" y2="${tdy(km * 1000).toFixed(1)}" stroke="${C.line}" stroke-dasharray="2 2"/><text x="${TD.x1 - 34}" y="${(tdy(km * 1000) - 3).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">100 KM</text>`;
    let d = '';
    SIM.rows.forEach((r, i) => {
      if (i % 10) return;
      d += `${d ? 'L' : 'M'}${tdx(r[1]).toFixed(1)} ${tdy(r[2]).toFixed(1)}`;
    });
    arcBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1" stroke-dasharray="3 2"/>`;
    let b = '';
    SIM.rows.forEach((r) => {
      if (r[0] > T_CUT) return;
      b += `${b ? 'L' : 'M'}${tdx(r[1]).toFixed(1)} ${tdy(r[2]).toFixed(1)}`;
    });
    arcBase += `<path d="${b}" fill="none" stroke="${C.or}" stroke-width="3" opacity=".45"/>`;
    const mark = (x, h, txt, dx, dy) => `<circle cx="${tdx(x).toFixed(1)}" cy="${tdy(h).toFixed(1)}" r="2" fill="${C.ink}"/><text x="${(tdx(x) + dx).toFixed(1)}" y="${(tdy(h) + dy).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${txt}</text>`;
    arcBase += mark(MARKS.cut.x, MARKS.cut.h, `TẮT MÁY ${vn(MARKS.cut.h / 1000, 0)} KM`, 4, -6);
    arcBase += mark(MARKS.apogee.x, MARKS.apogee.h, `ĐỈNH ${vn(MARKS.apogee.h / 1000, 0)} KM`, -24, -6);
    arcBase += mark(MARKS.impact.x, 0, `${vn(MARKS.impact.x / 1000, 0)} KM`, -24, 12);
    arcBase += `<text x="${TD.x0}" y="${TD.y0 + 12}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">BỆ PHÓNG</text>`;
    arcBase += `<text x="0" y="178" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">ĐÚNG TỈ LỆ: CAO VÀ XA CÙNG THƯỚC · MÔ HÌNH</text>`;
  }

  // ------------------------------------------------------------ 02 charts: speed through the burn; altitude through the flight
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const vChart = (() => {
    const px = (t) => PC.x0 + ((t - 0) / 75) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (v / 1800) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [500, 1000, 1500]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/><text x="0" y="${(py(v) + 3).toFixed(1)}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${v}</text>`;
    for (const t of [0, 30, 60]) b += `<text x="${(px(t) - 6).toFixed(1)}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${t} s</text>`;
    // the speed of sound at the rocket's height, for reference
    let d = '';
    let m = '';
    for (let t = 0; t <= 75; t += 0.5) {
      const f = stateAt(t);
      d += `${d ? 'L' : 'M'}${px(t).toFixed(1)} ${py(f.v).toFixed(1)}`;
      m += `${m ? 'L' : 'M'}${px(t).toFixed(1)} ${py(f.mach > 0.01 ? f.v / f.mach : 340).toFixed(1)}`;
    }
    b += `<path d="${m}" fill="none" stroke="${C.mute}" stroke-width=".8" stroke-dasharray="2 2"/>`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py};
  })();
  const hChart = (() => {
    const px = (t) => PC.x0 + (t / ARC_RANGE[1]) * (PC.x1 - PC.x0);
    const py = (h) => PC.y0 - (h / 100000) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const h of [25, 50, 75]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(h * 1000).toFixed(1)}" y2="${py(h * 1000).toFixed(1)}" stroke="${C.line}"/><text x="0" y="${(py(h * 1000) + 3).toFixed(1)}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${h}</text>`;
    for (const t of [0, 120, 240]) b += `<text x="${(px(t) - 6).toFixed(1)}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${t} s</text>`;
    let d = '';
    SIM.rows.forEach((r, i) => {
      if (i % 10) return;
      d += `${d ? 'L' : 'M'}${px(r[0]).toFixed(1)} ${py(r[2]).toFixed(1)}`;
    });
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py};
  })();

  // ------------------------------------------------------------ timeline ticks per sequence
  const tickSet = (list, xOf) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + xOf(v) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  const fireX = (t) => (t - FIRE_RANGE[0]) / (FIRE_RANGE[1] - FIRE_RANGE[0]);
  const arcX = (t) => (t - ARC_RANGE[0]) / (ARC_RANGE[1] - ARC_RANGE[0]);
  const TICKS = {
    fire: tickSet([[P.tIgn, 'ĐÁNH LỬA'], [T_LIFT, 'RỜI BỆ'], [MARKS.sonic.t, 'VƯỢT ÂM'], [T_CUT, 'TẮT MÁY']], fireX),
    arc: tickSet([[T_LIFT, 'RỜI BỆ'], [T_CUT, 'TẮT MÁY'], [MARKS.apogee.t, 'ĐỈNH'], [MARKS.impact.t, 'CHẠM ĐẤT']], arcX),
  };
  let tickMode = '';

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    fireX,
    arcX,
    update(s) {
      const f = s.mission;
      const arc = s.seq === 'arc';
      // 01
      date.textContent = xClock(f.t);
      clock.textContent = f.lifted ? `X = LÚC RỜI BỆ · ĐÃ BAY ${vn(Math.max(0, f.tl), 0)} S` : 'X = LÚC RỜI BỆ · ĐẾM NGƯỢC';
      phase.textContent = phaseText(f);
      dia.innerHTML = arcBase + `<circle cx="${tdx(f.x).toFixed(1)}" cy="${tdy(f.h).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      // 02
      tag02.innerHTML = 'TÊN LỬA<span class="tag">QUỸ ĐẠO: MÔ HÌNH</span>';
      const rows = [
        ['LỰC ĐẨY', f.thrust / 300000, f.thrust > 100 ? `${vn(f.thrust / 9806.65, 1)} tấn` : '—'],
        ['VẬN TỐC', f.v / 1700, f.v < 1 ? '0 m/s' : `${vn(f.v, 0)} m/s · M${vn(f.mach, 1)}`],
        ['ĐỘ CAO', f.h / 100000, f.h < 1000 ? `${vn(f.h, 0)} m` : `${vn(f.h / 1000, 1)} km`],
        ['GIA TỐC', f.acc / (7 * 9.80665), f.lifted ? `${vn(f.acc / 9.80665, 1)} g` : '1,0 g'],
        ['CỒN CÒN', f.fillAlc, `${vn(f.alcKg, 0)} kg`],
        ['OXY LỎNG CÒN', f.fillLox, `${vn(f.loxKg, 0)} kg`],
      ];
      if (!arc) {
        chartT.textContent = 'VẬN TỐC · M/S (NÉT ĐỨT: TỐC ĐỘ ÂM THANH)';
        const tt = Math.min(75, Math.max(0, f.t));
        const mx = vChart.px(tt);
        const my = vChart.py(f.v);
        chart.innerHTML = vChart.base + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      } else {
        chartT.textContent = 'ĐỘ CAO · KM';
        const mx = hChart.px(Math.max(0, f.t));
        const my = hChart.py(f.h);
        chart.innerHTML = hChart.base + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${C.or}"/>`;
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
        const on = s.seq === k;
        btn[k].style.background = on ? C.or : 'transparent';
        btn[k].style.color = on ? '#fff' : '#7d8892';
        btn[k].style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      // 08
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      if (tickMode !== s.seq) {
        tickMode = s.seq;
        ticks.innerHTML = TICKS[s.seq];
      }
      const k = arc ? arcX(Math.max(ARC_RANGE[0], Math.min(ARC_RANGE[1], f.t))) : fireX(Math.max(FIRE_RANGE[0], Math.min(FIRE_RANGE[1], f.t)));
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = arc ? `CẢ CHUYẾN BAY · ${xClock(f.t)} · ĐÃ ĐI ${vn(f.x / 1000, 0)} KM` : `CHUẨN BỊ → ĐÁNH LỬA → TẮT MÁY · ${xClock(f.t)}`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      // labels
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const ex = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
