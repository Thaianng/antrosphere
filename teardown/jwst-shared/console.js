// The Webb console at 1600 x 900, in Vietnamese (Hubble's layout): header; 01 the clock, the phase and a diagram per
// sequence (deploy: the road from the Earth past the Moon's orbit to L2, to scale, and the deployment steps; shield: the
// five layers side-on with the sunlight under them and the heat leaving sideways; align: the 18 segments and the five
// alignment steps); 02 readouts with a chart (deploy: the distance from Horizons; shield: the temperature layer by
// layer; align: the share of light in the star's core, an illustration); 03 the part card; 04-07 buttons; the timeline;
// labels with leaders; the caption line; the star-image inset (align).
import {ALIGN, DEPLOY_END, EV, EVENTS, L2_KM, LAYER_C, LAYER_SRC, MOON_KM, trajAt} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', red: '#c8102e'};
export const PARTS = ['pm', 'sm', 'isim', 'shield', 'bus', 'array'];
export const PART_LABEL = {pm: 'GƯƠNG CHÍNH', sm: 'GƯƠNG PHỤ', isim: 'THIẾT BỊ', shield: 'TẤM CHẮN', bus: 'THÂN TÀU', array: 'PIN · ĂNG-TEN'};
export const VIEWS = ['hero', 'wide', 'front', 'below'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', front: 'TỪ PHÍA TRƯỚC', below: 'TỪ PHÍA NẮNG'};
export const DISPLAY = ['labels', 'heat', 'light', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', heat: 'NHIỆT', light: 'TIA SÁNG', orbit: 'XOAY'};
export const SEQS = ['deploy', 'shield', 'align'];
export const SEQ_LABEL = {deploy: 'BUNG CÁNH', shield: 'TẤM CHẮN NẮNG', align: 'CĂN GƯƠNG'};
export const RANGES = {deploy: [0, DEPLOY_END], shield: [0, 6], align: [0, 4.6]};

export const CARD = {
  all: {t: 'Kính James Webb', d: 'Phóng ngày 25/12/2021 trên tên lửa Ariane 5. Gương 6,5 m quá lớn cho chóp mũi tên lửa nên phải gấp lại, rồi tự mở ra trong hai tuần trên đường bay. Kính quay quanh điểm L2, cách Trái Đất 1,5 triệu km, nhìn ánh sáng hồng ngoại từ 0,6 tới 28,5 µm.', s: [['6,5 m', 'GƯƠNG CHÍNH'], ['21 × 14 m', 'TẤM CHẮN NẮNG'], ['≈6,2 tấn', 'KHI PHÓNG']]},
  pm: {t: 'Gương chính', d: '18 mảnh lục giác bằng beryllium, mỗi mảnh rộng 1,32 m, nặng 20 kg, phủ lớp vàng dày 100 nanomet: cả gương chỉ dùng khoảng 49 g vàng. Vàng phản xạ hồng ngoại rất tốt. Sau mỗi mảnh có 7 động cơ nhỏ: 6 để xoay, đẩy, 1 để chỉnh độ cong.', s: [['18', 'MẢNH GƯƠNG'], ['100 nm', 'LỚP VÀNG'], ['7', 'ĐỘNG CƠ MỖI MẢNH']]},
  sm: {t: 'Gương phụ', d: 'Gương lồi 0,74 m, cũng là beryllium mạ vàng, đặt trên ba thanh chống dài trước gương chính. Khi phóng, cả giá ba chân gập lên trên gương chính; ngày 5/1/2022 nó mở ra và khóa lại. Ánh sáng đi tiếp qua lỗ giữa gương chính vào khối quang học phía sau.', s: [['0,74 m', 'ĐƯỜNG KÍNH'], ['3', 'THANH CHỐNG'], ['131,4 m', 'TIÊU CỰ CẢ HỆ']]},
  isim: {t: 'Các thiết bị khoa học', d: 'Hộp bọc đen sau gương chính chứa bốn thiết bị: camera NIRCam (cũng dùng để căn gương), máy quang phổ NIRSpec với các cửa sập 100 × 200 µm, máy MIRI cho hồng ngoại xa và bộ dẫn đường FGS/NIRISS của Canada. MIRI được làm lạnh riêng xuống dưới 7 K.', s: [['4', 'THIẾT BỊ'], ['≈39 K', 'CẬN HỒNG NGOẠI'], ['< 7 K', 'MIRI']]},
  shield: {t: 'Tấm chắn nắng', d: 'Năm lớp Kapton phủ nhôm, rộng 21,2 × 14,2 m, cỡ một sân quần vợt. Lớp 1 dày 0,05 mm, các lớp khác 0,025 mm, mỏng hơn sợi tóc. Lớp 1 và 2 phủ thêm silic pha tạp ở mặt hướng nắng. Phía nắng khoảng 85 °C, phía kính khoảng −233 °C.', s: [['5', 'LỚP'], ['0,025 mm', 'MỎNG NHẤT'], ['107', 'CHỐT GIỮ']]},
  bus: {t: 'Thân tàu', d: 'Phía nóng, dưới tấm chắn: máy tính, bộ nhớ khoảng 65 GB, bánh đà giữ hướng, động cơ và nhiên liệu cho hơn 20 năm. Máy nén làm lạnh MIRI cũng đặt ở đây, ống dẫn chạy lên kính qua tháp. Cánh bù áp suất ánh sáng ở đuôi giúp bánh đà đỡ phải xả xung lượng.', s: [['≈65 GB', 'BỘ NHỚ'], ['> 20 năm', 'NHIÊN LIỆU'], ['178', 'CHỐT NHẢ KHÓA']]},
  array: {t: 'Pin và ăng-ten', d: 'Tấm pin mặt trời mở ra khoảng 30 phút sau khi phóng, luôn nhìn về Mặt Trời dưới tấm chắn. Chảo ăng-ten trên cần xoay gửi dữ liệu về mạng Deep Space Network: ít nhất 229 gigabit khoa học trong mỗi lần liên lạc 4 giờ.', s: [['30 phút', 'MỞ PIN SAU PHÓNG'], ['229 Gbit', 'MỖI LẦN 4 GIỜ'], ['10 giờ', 'LIÊN LẠC MỖI NGÀY']]},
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
.bt{position:absolute;height:21px;padding:0 6px;display:flex;align-items:center;justify-content:center;border:1px solid ${C.faint};border-radius:4px;background:#fff;font:700 9.4px 'JetBrains Mono',monospace;letter-spacing:1px;color:${C.ink};white-space:nowrap}
.call{position:absolute;white-space:nowrap}
.call b{display:flex;align-items:center;gap:6px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1px;color:${C.ink}}
.call b i{display:block;width:6px;height:6px;background:${C.or}}
.call span{display:block;font:600 8.6px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};margin-top:2px}
.dark .call b{color:#f4f6f8;text-shadow:0 1px 3px rgba(0,0,0,.85)}
.dark .call span{color:#c9d0d6;text-shadow:0 1px 3px rgba(0,0,0,.85)}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
.tag{display:inline-block;margin-left:6px;padding:0 4px;border:1px solid ${C.faint};border-radius:3px;font:700 7.4px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};vertical-align:1px}
.hdr{position:absolute;left:0;top:0;width:1600px;height:150px;background:linear-gradient(180deg,rgba(231,234,236,.97) 0,rgba(231,234,236,.9) 62%,rgba(231,234,236,0) 100%)}
.film .ctl{display:none!important}
.cap{position:absolute;left:330px;width:940px;top:690px;text-align:center;font:600 17px/1.4 Inter,system-ui,sans-serif;color:${C.ink};letter-spacing:-.1px}
.dark .cap{color:#f4f6f8;text-shadow:0 1px 4px rgba(0,0,0,.9)}
.note{position:absolute;left:800px;top:178px;transform:translateX(-50%);font:700 9px 'JetBrains Mono',monospace;letter-spacing:1.4px;color:#f4f6f8;text-shadow:0 1px 3px rgba(0,0,0,.9);white-space:nowrap}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const T8 = (x, y, s, fill = C.mute, size = 6.8, anchor = 'start') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="JetBrains Mono" text-anchor="${anchor}">${s}</text>`;
const STEPS = EVENTS.filter(([k]) => !['sep', 'mcc1', 'mcc2'].includes(k));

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
  const hdr = add(`<div class="hdr"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  // the badge: seven hexagons of the mirror over the kite of the sunshield
  {
    const hex = (cx, cy, r) => `<path d="${[0, 1, 2, 3, 4, 5].map((k) => `${k ? 'L' : 'M'}${(cx + r * Math.cos((k * Math.PI) / 3)).toFixed(1)} ${(cy + r * Math.sin((k * Math.PI) / 3)).toFixed(1)}`).join('')}Z" fill="#fff"/>`;
    let h = '<path d="M4 44 L22 37 L42 37 L60 44 L42 49 L22 49 Z" fill="none" stroke="#fff" stroke-width="2"/>';
    const r = 6.2;
    for (const [c, k] of [[0, -1], [0, 1], [-1, -0.5], [-1, 0.5], [1, -0.5], [1, 0.5], [0, -2]]) h += hex(32 + c * 1.5 * r * 1.06, 17 + k * Math.sqrt(3) * r * 1.06 + 4, r);
    add(`<svg style="position:absolute;left:12px;top:16px" width="64" height="56" viewBox="0 0 64 56">${h}</svg>`);
  }
  add(`<div class="mo" style="position:absolute;left:84px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">JWST</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Kính James Webb <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · ESA · CSA · PHÓNG 25/12/2021 · ARIANE 5 · QUANH ĐIỂM L2, CÁCH TRÁI ĐẤT 1,5 TRIỆU KM</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1300px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1362px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">6,5 m</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">GƯƠNG<br>18 MẢNH<br>MẠ VÀNG</div>`);

  // ------------------------------------------------------------ 01
  panel(28, 112, 282, 318, 'NHIỆM VỤ', '01');
  const date = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const clock = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:228px;width:254px;height:1px;background:${C.line}"></div>`);
  const dia = add(`<svg style="position:absolute;left:42px;top:234px" width="254" height="190"></svg>`);

  // ------------------------------------------------------------ 02
  panel(28, 444, 282, 296, 'SỐ ĐO', '02');
  const tag02 = add(`<div class="sm" style="position:absolute;left:104px;top:458px"></div>`);
  const bars = [0, 1, 2, 3, 4, 5].map((i) => {
    const y = 482 + i * 25;
    const n = add(`<div class="sm" style="position:absolute;left:42px;top:${y}px"></div>`);
    add(`<div style="position:absolute;left:150px;top:${y + 4}px;width:66px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:150px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {n, f, v};
  });
  add(`<div style="position:absolute;left:42px;top:634px;width:254px;height:1px;background:${C.line}"></div>`);
  const chartT = add(`<div class="sm" style="position:absolute;left:42px;top:642px"></div>`);
  const chart = add(`<svg style="position:absolute;left:42px;top:656px" width="254" height="76"></svg>`);

  // ------------------------------------------------------------ 03
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:9.8px;line-height:1.44;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:13px;font-weight:700;white-space:nowrap"></div>`);
    const n = add(`<div class="sm" style="position:absolute;left:${x}px;top:303px;font-size:7.4px;letter-spacing:.6px"></div>`);
    return {v, n};
  });

  // ------------------------------------------------------------ 04-07 buttons
  const btn = {};
  CTL = true;
  panel(1313, 346, 258, 78, 'CHUỖI', '04');
  add(`<div style="position:absolute;left:1327px;top:381px;width:230px;height:30px;border-radius:5px;background:#e9edf0"></div>`);
  {
    const ws = SEQS.map((k) => SEQ_LABEL[k].length * 5.4 + 8);
    const tot = ws.reduce((a, b) => a + b, 0);
    let x = 1329;
    SEQS.forEach((k, i) => {
      const w = (ws[i] / tot) * 226;
      btn[`seq:${k}`] = add(`<div class="bt" style="left:${x.toFixed(1)}px;top:384px;width:${w.toFixed(1)}px;height:24px;padding:0;border:none;background:transparent;font-size:7.8px;letter-spacing:.2px">${SEQ_LABEL[k]}</div>`);
      x += w;
    });
  }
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

  const foot = add(`<div style="position:absolute;left:0;top:868px;width:1600px;height:32px;background:rgba(231,234,236,.92)"></div>`);
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.2px;font-size:8.4px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: NASA, STSCI JDOX, PARRISH & STARR (IAC 2022), JPL HORIZONS · TRÁI ĐẤT: NASA BLUE MARBLE · ÁNH SÁNG PHÍA LẠNH, 3 LỚP GIỮA, CỠ THÂN TÀU: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels, the caption, the note, the star image, the pointer
  const callWrap = add(`<div style="position:absolute;inset:0"></div>`);
  const callSvg = el(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = el(`<div data-callouts style="position:absolute;inset:0"></div>`);
  callWrap.append(callSvg, callG);
  const cap = add(`<div class="cap"></div>`);
  const note = add(`<div class="note"></div>`);
  // the star image through the 18 segments (align): 18 spots -> stacked -> one star with six spikes
  const psfBox = add(`<div style="position:absolute;left:1000px;top:420px;width:270px;height:236px;border-radius:6px;background:rgba(10,12,16,.78);border:1px solid rgba(255,255,255,.14);opacity:0"></div>`);
  add(`<div class="sm" data-psf style="position:absolute;left:1014px;top:432px;color:#c9d0d6;opacity:0">ẢNH MỘT NGÔI SAO · MINH HỌA</div>`);
  const psfCv = add(`<canvas width="160" height="160" style="position:absolute;left:1014px;top:452px;width:160px;height:160px;opacity:0"></canvas>`);
  const psfTxt = add(`<div class="mo" style="position:absolute;left:1184px;top:462px;width:80px;font-size:9px;line-height:1.5;letter-spacing:.6px;color:#f4f6f8;white-space:normal;opacity:0"></div>`);
  const psfFoot = add(`<div class="sm" style="position:absolute;left:1014px;top:622px;color:#9aa4ad;font-size:7.6px;opacity:0">ẢNH THẬT: NIRCAM, TỪ THÁNG 2 TỚI 3/2022</div>`);
  const psfEls = [psfBox, psfCv, psfTxt, psfFoot, ...ui.querySelectorAll('[data-psf]')];
  const psfG = psfCv.getContext('2d');
  const psfImg = psfG.createImageData(160, 160);
  // the 18 spots' scattered places: the segment layout, mirrored and spread (MINH HỌA)
  const SPOTS = [];
  {
    const p = 1.327;
    const s = p / Math.sqrt(3);
    for (const c of [-2, -1, 0, 1, 2]) {
      const vs = c === 0 ? [-2, -1, 1, 2] : Math.abs(c) === 1 ? [-1.5, -0.5, 0.5, 1.5] : [-1, 0, 1];
      for (const k of vs) SPOTS.push([c * 1.5 * s, k * p, Math.sin(c * 7.1 + k * 3.3) * 0.5]);
    }
  }
  const drawPsf = (a) => {
    const g = psfImg.data;
    g.fill(0);
    for (let i = 3; i < g.length; i += 4) g[i] = 255;
    const spread = 22 * (1 - a.stackK);
    const sig = 3.2 - 1.9 * a.phaseK; // px: each segment's own blur, smaller as the phases line up (MINH HỌA)
    const acc = new Float32Array(160 * 160);
    for (const [u, v, j] of SPOTS) {
      const cx = 79.5 + (u + j * 0.6) * spread;
      const cy = 79.5 + (v + j * 0.4) * spread;
      for (let y = Math.max(0, Math.floor(cy - 14)); y < Math.min(160, cy + 14); y++)
        for (let x = Math.max(0, Math.floor(cx - 14)); x < Math.min(160, cx + 14); x++) {
          const r2 = (x - cx) ** 2 + (y - cy) ** 2;
          acc[y * 160 + x] += Math.exp(-r2 / (2 * sig * sig)) / (sig * sig);
        }
    }
    // the phased mirror: a sharp core and the six spikes of the hexagons (+ two faint ones from the upper strut)
    const pk = a.phaseK;
    if (pk > 0.01) {
      for (let y = 0; y < 160; y++)
        for (let x = 0; x < 160; x++) {
          const dx = x - 79.5;
          const dy = y - 79.5;
          const r = Math.hypot(dx, dy) + 0.5;
          let I = 0;
          for (let k = 0; k < 3; k++) {
            const an = (k * Math.PI) / 3 + Math.PI / 2;
            const along = Math.abs(dx * Math.cos(an) + dy * Math.sin(an));
            const across = Math.abs(-dx * Math.sin(an) + dy * Math.cos(an));
            I += Math.exp(-across * across / 0.8) * 2.5 / (1 + along * 0.18);
          }
          I += Math.exp(-dy * dy / 0.5) * 0.6 / (1 + Math.abs(dx) * 0.3);
          I += 24 * Math.exp(-r * r / 2.2);
          acc[y * 160 + x] = acc[y * 160 + x] * (1 - pk) + I * pk * 0.6;
        }
    }
    let mx = 0;
    for (const v of acc) mx = Math.max(mx, v);
    for (let i = 0; i < acc.length; i++) {
      const v = Math.min(255, Math.pow(acc[i] / mx, 0.32) * 255);
      g[i * 4] = v;
      g[i * 4 + 1] = v * 0.95;
      g[i * 4 + 2] = v * 0.82;
    }
    psfG.putImageData(psfImg, 0, 0);
  };
  let psfKey = '';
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

  // ------------------------------------------------------------ 01 diagrams
  // deploy: the road to L2 to scale (0 .. 1.5 million km), the Moon's orbit marked; the 17 steps as a grid
  const RD = {x0: 8, x1: 246, y: 20};
  const rx = (km) => RD.x0 + (km / L2_KM) * (RD.x1 - RD.x0);
  let roadBase = `<line x1="${RD.x0}" x2="${RD.x1}" y1="${RD.y}" y2="${RD.y}" stroke="${C.faint}" stroke-width="2"/>`;
  roadBase += `<circle cx="${RD.x0}" cy="${RD.y}" r="4.5" fill="${C.blue}"/>` + T8(RD.x0, RD.y + 16, 'TRÁI ĐẤT', C.blue, 6.4);
  roadBase += `<line x1="${rx(MOON_KM).toFixed(1)}" x2="${rx(MOON_KM).toFixed(1)}" y1="${RD.y - 6}" y2="${RD.y + 6}" stroke="${C.mute}"/>` + T8(rx(MOON_KM) - 4, RD.y + 16, 'MẶT TRĂNG', C.mute, 6.4, 'start');
  roadBase += `<circle cx="${RD.x1}" cy="${RD.y}" r="3" fill="none" stroke="${C.ink}"/>` + T8(RD.x1, RD.y + 16, 'L2 · 1,5 TRIỆU KM', C.ink, 6.4, 'end');
  const stepGrid = (day) => {
    let h = '';
    const cols = 2;
    STEPS.forEach(([k, a, b, s], i) => {
      const col = i < 9 ? 0 : 1;
      const row = i < 9 ? i : i - 9;
      const x = col * 128;
      const y = 44 + row * 13;
      const k01 = Math.min(1, Math.max(0, (day - a) / (b - a)));
      const done = day >= b;
      const on = k01 > 0 && !done;
      h += `<rect x="${x}" y="${y}" width="8" height="8" rx="1.5" fill="${done ? C.or : on ? '#f4b49e' : 'none'}" stroke="${done || on ? C.or : C.faint}"/>`;
      h += T8(x + 12, y + 7, s.replace('KÉO CĂNG ', 'CĂNG ').replace(' · TẤM CHẮN XONG', '').replace('CỦA TẤM CHẮN', '').replace(': ĐẨY KÍNH LÊN KHỎI THÂN TÀU', '').replace('CÁNH CÂN BẰNG ÁP SUẤT ÁNH SÁNG', 'CÁNH CÂN BẰNG').replace('CÁC TẤM CHẮN', '').replace(' KHÓA VÀO VỊ TRÍ', ' KHÓA').slice(0, 24), done ? C.ink : C.mute, 6.1);
      void cols;
    });
    return h;
  };
  const roadNow = (x) => {
    const px = rx(Math.min(L2_KM, x.km));
    return roadBase + `<circle cx="${px.toFixed(1)}" cy="${RD.y}" r="4.5" fill="${C.or}"/>` + T8(Math.min(200, px + 7), RD.y - 7, 'WEBB', C.or, 6.8) + stepGrid(x.day) + T8(0, 186, `${x.stepsDone} / ${x.steps} BƯỚC TRIỂN KHAI LỚN · 178 CHỐT NHẢ KHÓA`, C.ink, 6.4);
  };
  // shield: the five layers side-on (fanning toward the edges), the Sun's light from below, heat leaving sideways
  const SDg = {cx: 127, y5: 56, gap0: 9, gapE: 24, w: 116};
  const shieldNow = (x) => {
    let h = '';
    for (let i = 4; i >= 0; i--) {
      const k = 4 - i;
      const yc = SDg.y5 + k * SDg.gap0;
      const ye = SDg.y5 + k * (SDg.gap0 + SDg.gapE);
      const lit = x.layer >= i;
      const col = lit ? ['#e8531c', '#f08a2c', '#c9a44a', '#5f8fd0', '#2f62f0'][i] : C.faint;
      h += `<path d="M${SDg.cx - SDg.w} ${ye} Q${SDg.cx} ${yc - 2} ${SDg.cx + SDg.w} ${ye}" fill="none" stroke="${col}" stroke-width="${i === x.layer ? 2.4 : 1.4}"/>`;
      h += T8(SDg.cx + SDg.w + 2, ye + 3, `${i + 1}`, lit ? col : C.mute, 6.6, 'end');
      if (lit) h += T8(SDg.cx, yc - 3, `${vn(LAYER_C[i])} °C${LAYER_SRC[i] === 'M' ? '*' : ''}`, col, 6.6, 'middle');
      // the heat out of the gap below this layer, sideways
      if (i < 4 && x.s > 1.2) {
        const yg = SDg.y5 + (k + 0.5) * (SDg.gap0 + SDg.gapE) - 4;
        h += `<path d="M${SDg.cx - SDg.w + 18} ${yg} l-14 -2" stroke="${C.or}" stroke-width="1" marker-end="url(#ah)"/><path d="M${SDg.cx + SDg.w - 18} ${yg} l14 -2" stroke="${C.or}" stroke-width="1" marker-end="url(#ah)"/>`;
      }
    }
    // the sunlight from below
    for (let j = -3; j <= 3; j++) h += `<path d="M${SDg.cx + j * 26} 172 v-${x.s < 1 ? 14 + 30 * x.s : 44}" stroke="${C.gold}" stroke-width="1.4" marker-end="url(#as)"/>`;
    h = `<defs><marker id="ah" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="${C.or}"/></marker><marker id="as" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="${C.gold}"/></marker></defs>` + h;
    h += T8(0, 12, 'PHÍA KÍNH · LẠNH', C.blue, 6.6) + T8(254, 12, '* MÔ HÌNH', C.mute, 6.2, 'end');
    h += T8(0, 186, 'MẶT TRỜI Ở DƯỚI · KHOẢNG CÁCH GIỮA CÁC LỚP: VẼ PHÓNG ĐẠI', C.mute, 6.2);
    return h;
  };
  // align: the 18 hexagons, each nudged by its error (exaggerated), and the five steps
  const HX = [];
  {
    const p = 1.327;
    const s = p / Math.sqrt(3);
    for (const c of [-2, -1, 0, 1, 2]) {
      const vs = c === 0 ? [-2, -1, 1, 2] : Math.abs(c) === 1 ? [-1.5, -0.5, 0.5, 1.5] : [-1, 0, 1];
      for (const k of vs) HX.push([c * 1.5 * s, k * p, Math.sin(c * 4.7 + k * 9.1), Math.cos(c * 2.3 + k * 5.9)]);
    }
  }
  const alignNow = (a) => {
    let h = '';
    const k = 13.5;
    const r = (1.32 / Math.sqrt(3)) * k - 0.8;
    for (const [u, v, e1, e2] of HX) {
      const cx = 70 + u * k + e1 * 3 * a.tiltK;
      const cy = 74 + v * k + e2 * 3 * a.tiltK;
      const pts = [0, 1, 2, 3, 4, 5].map((j) => `${(cx + r * Math.cos((j * Math.PI) / 3)).toFixed(1)},${(cy + r * Math.sin((j * Math.PI) / 3)).toFixed(1)}`).join(' ');
      const tone = a.phaseK > 0.95 ? C.gold : `rgb(${200 + 30 * e1 | 0},${150 + 40 * e2 | 0},${70 + 30 * e1 | 0})`;
      h += `<polygon points="${pts}" fill="${tone}" opacity=".9" stroke="#fff" stroke-width=".8"/>`;
    }
    ALIGN.forEach(([d, s], i) => {
      const y = 26 + i * 26;
      const on = a.stage >= i;
      h += `<circle cx="160" cy="${y}" r="4" fill="${on ? C.or : 'none'}" stroke="${on ? C.or : C.faint}"/>` + T8(170, y - 2, d, on ? C.ink : C.mute, 6.2) + T8(170, y + 7, ['18 ẢNH RỜI', 'CHỒNG ẢNH', 'PHA THÔ', 'PHA TINH', 'XONG'][i], on ? C.or : C.mute, 6.2);
    });
    h += T8(0, 170, 'MỖI MẢNH CÓ 7 ĐỘNG CƠ · BƯỚC NHỎ CỠ 10 NANOMET', C.mute, 6.2);
    h += T8(0, 182, 'ĐỘ LỆCH TRÊN HÌNH: VẼ PHÓNG ĐẠI · NGÀY THÁNG: ƯỚC LƯỢNG', C.mute, 6.2);
    return h;
  };

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 26, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMin, yMax, yTicks, xTicks, fmt = (v) => v) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - ((Math.min(yMax, Math.max(yMin, v)) - yMin) / (yMax - yMin)) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.2);
    for (const [s, t] of xTicks) b += T8(px(s), PC.y0 + 12, t, C.mute, 7.2, 'middle');
    if (f) {
      let d = '';
      for (let i = 0; i <= 200; i++) {
        const s = R[0] + ((R[1] - R[0]) * i) / 200;
        d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
      }
      b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    }
    return {base: b, px, py, R};
  };
  const distCh = chartOf([0, DEPLOY_END], (d) => trajAt(d).km / 1e6, 0, 1.5, [0.5, 1.0, 1.5], [[0, '25/12'], [EV.wingP.b, '8/1'], [EV.mcc2.a, '24/1']], (v) => `${vn(v, 1)}`);
  distCh.base += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${distCh.py(MOON_KM / 1e6).toFixed(1)}" y2="${distCh.py(MOON_KM / 1e6).toFixed(1)}" stroke="${C.blue}" stroke-dasharray="3 2" stroke-width=".8"/>` + T8(PC.x1, distCh.py(MOON_KM / 1e6) - 3, 'MẶT TRĂNG', C.blue, 6.4, 'end');
  const heatCh = chartOf([0.6, 5.4], null, -250, 100, [-200, -100, 0, 100], [1, 2, 3, 4, 5].map((i) => [i, `LỚP ${i}`]), (v) => `${v}°`);
  {
    const pts = LAYER_C.map((t, i) => [heatCh.px(i + 1), heatCh.py(t)]);
    heatCh.base += `<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')}" fill="none" stroke="${C.ink}" stroke-width="1.1" stroke-dasharray="3 2"/>`;
    pts.forEach((p, i) => (heatCh.base += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="${LAYER_SRC[i] === 'S' ? C.ink : '#fff'}" stroke="${C.ink}"/>`));
  }
  const coreOf = (s) => {
    const st = Math.min(1, Math.max(0, (s - 0.3) / 1));
    const ph = Math.min(1, Math.max(0, (s - 1.8) / 1.6));
    return 0.04 + 0.3 * st * st * (3 - 2 * st) + 0.5 * ph * ph * (3 - 2 * ph);
  };
  const coreCh = chartOf([0, 4.6], coreOf, 0, 1, [0.5, 1], [[0, 'BƯỚC 1'], [2, 'BƯỚC 3'], [4, 'BƯỚC 5']], (v) => `${vn(v * 100)} %`);
  const CH = {deploy: distCh, shield: heatCh, align: coreCh};
  const CHT = {deploy: 'KHOẢNG CÁCH TỚI TRÁI ĐẤT · TRIỆU KM (JPL)', shield: 'NHIỆT ĐỘ TỪNG LỚP · ĐIỂM TRẮNG: MÔ HÌNH', align: 'ÁNH SÁNG DỒN VÀO LÕI ẢNH SAO · MINH HỌA'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(${x > TL.x + TL.w - 60 ? -100 : x < TL.x + 30 ? 0 : -50}%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  const TICKS = {
    deploy: tickSet([[0, 'PHÓNG 25/12'], [EV.palletF.a, 'TẤM CHẮN'], [EV.t5.b, 'CĂNG XONG 4/1'], [EV.wingP.b, 'MỞ XONG 8/1'], [EV.mcc2.a, 'L2 · 24/1']], RANGES.deploy),
    shield: tickSet([[0, 'NẮNG'], [1, 'LỚP 1'], [2, 'LỚP 2'], [3, 'LỚP 3'], [4, 'LỚP 4'], [5, 'LỚP 5']], RANGES.shield),
    align: tickSet([[0, '18 ẢNH'], [1, 'CHỒNG ẢNH'], [2, 'PHA THÔ'], [3, 'PHA TINH'], [4, 'XONG']], RANGES.align),
  };
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = RANGES[seq];
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    xOf,
    tOfX,
    update(s) {
      const x = s.mission;
      const seq = s.seq;
      ui.classList.toggle('dark', !!s.dark);
      hdr.style.opacity = s.dark ? '1' : '0';
      foot.style.opacity = s.dark ? '1' : '0';
      date.textContent = x.date;
      clock.textContent = x.clock;
      phase.textContent = x.phase;
      let rows;
      const chartMark = (v, sx) => {
        const c = CH[seq];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      let mark = '';
      if (seq === 'deploy') {
        dia.innerHTML = roadNow(x);
        tag02.innerHTML = 'ĐƯỜNG BAY<span class="tag">JPL HORIZONS</span>';
        rows = [
          ['CÁCH TRÁI ĐẤT', x.km / L2_KM, `${vn(Math.round(x.km / 100) * 100)} km`],
          ['VẬN TỐC', x.v / 8.2, `${vn(x.v, 2)} km/s`],
          ['SO VỚI MẶT TRĂNG', Math.min(1, x.km / MOON_KM / 4), `${vn(x.km / MOON_KM, 2)} ×`],
          ['BƯỚC TRIỂN KHAI', x.stepsDone / x.steps, `${x.stepsDone} / ${x.steps}`],
          ['ĐỘNG CƠ', x.burning ? 1 : 0, x.burning ? 'ĐANG ĐỐT' : 'TẮT'],
          ['CHỐT NHẢ KHÓA', 1, '178'],
        ];
        mark = chartMark(x.km / 1e6, x.day);
      } else if (seq === 'shield') {
        dia.innerHTML = shieldNow(x);
        tag02.innerHTML = 'NHIỆT ĐỘ<span class="tag">NASA · 3 LỚP GIỮA: MÔ HÌNH</span>';
        rows = [0, 1, 2, 3, 4].map((i) => [`LỚP ${i + 1}${i === 0 ? ' · PHÍA NẮNG' : i === 4 ? ' · PHÍA KÍNH' : ''}`, x.layer >= i ? (LAYER_C[i] + 250) / 350 : 0, x.layer >= i ? `${vn(LAYER_C[i])} °C${LAYER_SRC[i] === 'M' ? '*' : ''}` : '—']);
        rows.push(['NÓNG − LẠNH', x.layer >= 4 ? 1 : 0, x.layer >= 4 ? '≈318 °C' : '—']);
        mark = x.layer >= 0 ? chartMark(LAYER_C[x.layer], x.layer + 1) : '';
      } else {
        dia.innerHTML = alignNow(x);
        tag02.innerHTML = 'GƯƠNG<span class="tag">STSCI JDOX</span>';
        rows = [
          ['MẢNH GƯƠNG', 1, '18'],
          ['ĐỘNG CƠ MỖI MẢNH', 1, '7'],
          ['ĐƯỜNG KÍNH', 1, '6,5 m'],
          ['DIỆN TÍCH GOM', 25.4 / 27.2, '25,4 m²'],
          ['TIÊU CỰ', 1, '131,4 m · f/20'],
          ['BƯỚC', Math.min(1, x.stage / 4), `${Math.min(5, Math.floor(x.stage) + 1)} / 5`],
        ];
        mark = chartMark(coreOf(x.stage), x.stage);
      }
      tlTime.textContent = {
        deploy: 'NGÀY 0 = 25/12/2021 12:20 UTC · NGÀY THEO NHẬT KÝ NASA, GIỜ TRONG NGÀY: MÔ HÌNH',
        shield: 'NHIỆT ĐI TỪ LỚP NÀY SANG LỚP KIA RẤT ÍT: PHẦN LỚN THOÁT RA HAI BÊN',
        align: 'CĂN GƯƠNG BẰNG CAMERA NIRCAM · THÁNG 2 – 4/2022',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 66).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[seq];
      chart.innerHTML = CH[seq].base + mark;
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
        const b = btn[`seq:${k}`];
        b.style.background = on ? C.or : 'transparent';
        b.style.color = on ? '#fff' : '#7d8892';
        b.style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      if (tickMode !== seq) {
        tickMode = seq;
        ticks.innerHTML = TICKS[seq];
      }
      const k = xOf(seq, x.s);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      cap.textContent = s.caption?.text ?? '';
      cap.style.opacity = String(s.caption?.o ?? 0);
      note.textContent = s.note ?? '';
      {
        const on = s.psf ? s.psfO ?? 1 : 0;
        for (const e of psfEls) e.style.opacity = String(on);
        if (on > 0) {
          const key = `${s.psf.stackK.toFixed(2)}:${s.psf.phaseK.toFixed(2)}`;
          if (key !== psfKey) {
            psfKey = key;
            drawPsf(s.psf);
            psfTxt.innerHTML = s.psf.stackK < 0.5 ? '18 MẢNH<br>CHƯA CĂN<br><br>MỘT NGÔI SAO<br>THÀNH<br>18 CHẤM' : s.psf.phaseK < 0.6 ? '18 ẢNH<br>CHỒNG LÊN<br>MỘT CHỖ<br><br>CHƯA NÉT' : 'PHA KHỚP<br><br>MỘT ĐIỂM SÁNG<br>VÀ 6 TIA:<br>DẤU HIỆU<br>CỦA WEBB';
          }
        }
      }
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx2, ly] = c.label;
        const right = lx2 > ax;
        const exx = right ? lx2 - 6 : lx2 + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${exx.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx2.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
