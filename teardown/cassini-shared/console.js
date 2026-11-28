// The Cassini-Huygens console at 1600 x 900, in Vietnamese (the Voyager pages' layout): header; 01 the clock, the
// phase and a diagram (the orbit insertion as a sketch of Saturn's rings and the path, or Huygens' altitude against
// time); 02 the readouts with a curve; 03 the subsystem card; 04 sequence; 05 subsystems; 06 views; 07 display; the
// timeline along the bottom; labels with leaders; the pointer. update(s) redraws every live part from the frame's state.
import {HUY, HUY_LAND_MODEL, HUY_TAB, huygensAt, SOI, soiAt} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['hga', 'bus', 'eng', 'rtg', 'sci', 'mag', 'probe']; // not 'huy': that key is the Huygens sequence's button
export const PART_LABEL = {hga: 'ĂNG-TEN', bus: 'THÂN + BÌNH', eng: 'ĐỘNG CƠ', rtg: 'PIN RTG', sci: 'KHOA HỌC', mag: 'TỪ KẾ', probe: 'HUYGENS'};
export const VIEWS = ['hero', 'wide', 'under', 'top'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', under: 'TỪ DƯỚI', top: 'TỪ TRÊN'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['soi', 'huy'];
export const SEQ_LABEL = {soi: 'VÀO QUỸ ĐẠO', huy: 'HUYGENS → TITAN'};

export const CARD = {
  all: {t: 'Cassini–Huygens', d: 'Tàu lớn nhất từng bay tới hành tinh ngoài: quỹ đạo Sao Thổ 13 năm, mang theo tàu đổ bộ Huygens của ESA xuống Titan.', s: [['6,8 m', 'CHIỀU CAO'], ['5.712 kg', 'LÚC PHÓNG'], ['3.132 kg', 'NHIÊN LIỆU']]},
  hga: {t: 'Ăng-ten chảo 4 m', d: 'Chảo Cassegrain cố định, dùng chung cho liên lạc, radar xuyên mây Titan và nhận tín hiệu Huygens. Quay ra trước làm khiên chắn bụi vành đai.', s: [['4 m', 'ĐƯỜNG KÍNH'], ['X · Ka · S · Ku', 'BĂNG TẦN'], ['−200…125°C', 'CHỊU NHIỆT']]},
  bus: {t: 'Thân 12 khoang + 2 bình', d: 'Mười hai khoang điện tử trên cùng; dưới là module đẩy với hai bình lớn: NTO (chất oxy hoá) và MMH (nhiên liệu), mỗi bình 1,39 m³.', s: [['1,39 m³', 'MỖI BÌNH'], ['1.868 kg', 'NTO LÚC PHÓNG'], ['1.132 kg', 'MMH LÚC PHÓNG']]},
  eng: {t: 'Hai động cơ 445 N', d: 'Động cơ chính ME-A làm cả 183 lần đốt; ME-B dự phòng chưa từng nổ máy. Nắp che kiểu mui xe nôi gập ra trước mỗi lần đốt để bảo vệ lòng vòi.', s: [['445 N', 'LỰC ĐẨY'], ['308 s', 'XUNG RIÊNG'], ['183', 'LẦN ĐỐT']]},
  rtg: {t: '3 pin hạt nhân GPHS-RTG', d: 'Mỗi pin 18 khối GPHS chứa 10,9 kg PuO₂. Nhiệt phân rã qua cặp nhiệt điện thành điện, không có bộ phận chuyển động.', s: [['885 W', 'LÚC PHÓNG'], ['633 W', 'NĂM 2017'], ['18 khối', 'MỖI PIN']]},
  sci: {t: 'Bệ cảm biến từ xa', d: 'Máy ảnh góc hẹp và rộng (ISS), phổ kế VIMS, CIRS, UVIS gắn cố định: muốn chụp, cả con tàu phải quay. Bên cạnh là bệ hạt và trường.', s: [['12', 'THIẾT BỊ'], ['453.048', 'ẢNH'], ['cố định', 'KHÔNG BỆ QUAY']]},
  mag: {t: 'Cần từ kế 11 m', d: 'Giàn Astromast sợi thuỷ tinh tam giác đẩy cảm biến xa nhiễu từ của tàu: FGM ở giữa, V/SHM ở đầu. Bung ngày 16/08/1999. Ba ăng-ten RPWS 10 m nghe sóng plasma.', s: [['11 m', 'CẦN'], ['5,5 + 11 m', 'CẢM BIẾN'], ['3 × 10 m', 'RPWS']]},
  probe: {t: 'Huygens (ESA)', d: 'Khiên nhiệt 2,7 m, nắp sau và module xuống 1,3 m có 36 cánh xoay. Lò xo đẩy ra 0,33 m/s, xoay 7,5 vòng/phút, rồi 20 ngày tới Titan.', s: [['318 kg', 'KHỐI LƯỢNG'], ['2,7 m', 'KHIÊN NHIỆT'], ['2 h 28', 'DƯỚI DÙ']]},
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
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const hms = (s) => {
  const a = Math.max(0, Math.round(s));
  const h = Math.floor(a / 3600);
  const m = Math.floor((a % 3600) / 60);
  const ss = a % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
};

// the two sequences' clock ranges, for the bottom timeline
export const SOI_RANGE = [-15, 190];
export const HUY_RANGE = [-400, HUY.lose + 300];
// the Huygens axis is in log time after separation is past: x = log10(s + 400)
const hx = (s) => (Math.log10(Math.max(1, s - HUY_RANGE[0])) - Math.log10(1)) / Math.log10(HUY_RANGE[1] - HUY_RANGE[0]);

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
  add(`<svg style="position:absolute;left:22px;top:22px" width="48" height="44" viewBox="0 0 48 44"><path d="M8 10q16-8 32 0" stroke="#fff" stroke-width="2.4" fill="none"/><rect x="18" y="13" width="12" height="18" rx="1.5" fill="#fff"/><path d="M24 31v6" stroke="#fff" stroke-width="2"/><path d="M18 22H5M30 22h13" stroke="#fff" stroke-width="1.4"/><circle cx="9" cy="33" r="5" fill="none" stroke="#fff" stroke-width="2"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:80px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">CAS</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">CASSINI–HUYGENS <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · ESA · ASI · PHÓNG 15/10/1997 · QUỸ ĐẠO SAO THỔ 2004–2017</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1376px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">6,8 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">CAO<br>5.712 KG<br>LÚC PHÓNG</div>`);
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
  add(`<div style="position:absolute;left:42px;top:228px;width:254px;height:1px;background:${C.line}"></div>`);
  const dia = add(`<svg style="position:absolute;left:42px;top:234px" width="254" height="190"></svg>`);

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
  btn.soi = add(`<div class="bt" style="left:1330px;top:384px;width:100px;height:24px;border:none;background:transparent">${SEQ_LABEL.soi}</div>`);
  btn.huy = add(`<div class="bt" style="left:1430px;top:384px;width:124px;height:24px;border:none;background:transparent">${SEQ_LABEL.huy}</div>`);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU NASA / JPL / ESA · LEBRETON 2005 (NATURE) · KHÍ QUYỂN TITAN THEO HASI</div>`);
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

  // ------------------------------------------------------------ diagram 01: SOI sketch (not to scale)
  const SK = {cx: 74, cy: 104, R: 30};
  // the path: a hyperbola-like arc passing the planet on its near side; parameter u 0..1 over SOI_RANGE
  const pathPt = (u) => {
    const a = -2.4 + u * 3.6; // angle around the planet, rad
    const r = SK.R * (1.55 + 1.6 * (a + 0.2) ** 2);
    return [SK.cx + Math.cos(a) * r, SK.cy - Math.sin(a) * r * 0.62];
  };
  const uOfMin = (m) => (m - SOI_RANGE[0]) / (SOI_RANGE[1] - SOI_RANGE[0]);
  let soiBase = '';
  {
    soiBase += `<ellipse cx="${SK.cx}" cy="${SK.cy}" rx="${SK.R * 2.3}" ry="${SK.R * 0.42}" fill="none" stroke="${C.faint}" stroke-width="6"/>`;
    soiBase += `<ellipse cx="${SK.cx}" cy="${SK.cy}" rx="${SK.R * 2.62}" ry="${SK.R * 0.48}" fill="none" stroke="${C.faint}" stroke-width="1" stroke-dasharray="2 2"/>`;
    soiBase += `<circle cx="${SK.cx}" cy="${SK.cy}" r="${SK.R}" fill="#e7d3a8"/>`;
    soiBase += `<path d="M${SK.cx - SK.R * 2.3} ${SK.cy} A${SK.R * 2.3} ${SK.R * 0.42} 0 0 0 ${SK.cx + SK.R * 2.3} ${SK.cy}" fill="none" stroke="#d9dde1" stroke-width="6"/>`;
    let d = '';
    for (let i = 0; i <= 80; i++) {
      const [x, y] = pathPt(i / 80);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    soiBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1" stroke-dasharray="3 2"/>`;
    let b = '';
    for (let i = 0; i <= 40; i++) {
      const [x, y] = pathPt(uOfMin(SOI.burn0 + ((SOI.burn1 - SOI.burn0) * i) / 40));
      b += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    soiBase += `<path d="${b}" fill="none" stroke="${C.or}" stroke-width="3" opacity=".35"/>`;
    const mark = (m, txt, dx, dy) => {
      const [x, y] = pathPt(uOfMin(m));
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="${C.ink}"/><text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${txt}</text>`;
    };
    soiBase += mark(SOI.ring, 'XUYÊN VÀNH 00:47', 6, -4);
    soiBase += mark(SOI.burn0, 'ĐỐT 01:12', 6, 8);
    soiBase += mark(SOI.perikrone, 'GẦN NHẤT 02:39', 6, 10);
    soiBase += mark(SOI.burn1, 'TẮT 02:48', 6, 4);
    soiBase += `<text x="0" y="186" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">SƠ ĐỒ, KHÔNG THEO TỈ LỆ · GIỜ TẠI SAO THỔ (UTC)</text>`;
  }
  // ------------------------------------------------------------ diagram 01: Huygens altitude (sqrt) against log time
  const HD = {x0: 26, x1: 250, y0: 168, y1: 8};
  const hpx = (s) => HD.x0 + hx(s) * (HD.x1 - HD.x0);
  const hpy = (h) => HD.y0 - Math.sqrt(Math.max(0, h) / 1.27e6) * (HD.y0 - HD.y1);
  let huyBase = '';
  {
    for (const km of [10, 50, 155, 500, 1270]) huyBase += `<line x1="${HD.x0}" x2="${HD.x1}" y1="${hpy(km * 1000).toFixed(1)}" y2="${hpy(km * 1000).toFixed(1)}" stroke="${C.line}" stroke-width="1"/><text x="0" y="${(hpy(km * 1000) + 3).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${km}</text>`;
    huyBase += `<line x1="${HD.x0}" x2="${HD.x1}" y1="${HD.y0}" y2="${HD.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    let d = `M${hpx(-400).toFixed(1)} ${hpy(1.27e6).toFixed(1)}`;
    HUY_TAB.forEach((r, i) => {
      if (i % 4) return;
      const sr = r[0] > 0 ? (r[0] * HUY.land) / HUY_LAND_MODEL : r[0];
      d += `L${hpx(sr).toFixed(1)} ${hpy(r[1]).toFixed(1)}`;
    });
    huyBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>`;
    const ev = (s, txt, row) => `<line x1="${hpx(s).toFixed(1)}" x2="${hpx(s).toFixed(1)}" y1="${HD.y1}" y2="${HD.y0}" stroke="${C.faint}" stroke-width="1" stroke-dasharray="1 2"/><text x="${(hpx(s) + 2).toFixed(1)}" y="${HD.y0 - 6 - row * 9}" font-size="6.4" fill="${C.mute}" font-family="JetBrains Mono">${txt}</text>`;
    huyBase += ev(-268, 'VÀO', 0) + ev(0, 'DÙ', 1) + ev(HUY.swap, 'ĐỔI DÙ', 0) + ev(HUY.land, 'CHẠM ĐẤT', 1);
    huyBase += `<text x="0" y="186" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">ĐỘ CAO (KM, THANG √) · THỜI GIAN THANG LOG · MÔ HÌNH</text>`;
  }

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  let dvBase = '';
  {
    const px = (m) => PC.x0 + ((m - SOI.burn0) / (SOI.burn1 - SOI.burn0)) * (PC.x1 - PC.x0);
    const py = (dv) => PC.y0 - (dv / 650) * (PC.y0 - PC.y1);
    dvBase += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [200, 400, 600]) dvBase += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v)}" y2="${py(v)}" stroke="${C.line}"/><text x="0" y="${py(v) + 3}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${v}</text>`;
    for (const [m, t] of [[72, '01:12'], [120, '02:00'], [168, '02:48']]) dvBase += `<text x="${px(m) - 10}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${t}</text>`;
    let d = '';
    for (let i = 0; i <= 48; i++) {
      const m = SOI.burn0 + ((SOI.burn1 - SOI.burn0) * i) / 48;
      d += `${i ? 'L' : 'M'}${px(m).toFixed(1)} ${py(soiAt(m).dv).toFixed(1)}`;
    }
    dvBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    dvBase = {base: dvBase, px, py};
  }
  let vBase;
  {
    const px = (s) => PC.x0 + hx(s) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.log10(Math.max(1, v)) / Math.log10(8000)) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [10, 100, 1000]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/><text x="0" y="${(py(v) + 3).toFixed(1)}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${v}</text>`;
    let d = '';
    let first = true;
    for (let s = -268; s <= HUY.land; s += s < 60 ? 2 : 60) {
      const x = huygensAt(s);
      d += `${first ? 'M' : 'L'}${px(s).toFixed(1)} ${py(x.v).toFixed(1)}`;
      first = false;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    vBase = {base: b, px, py};
  }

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
  const soiX = (m) => (m - SOI_RANGE[0]) / (SOI_RANGE[1] - SOI_RANGE[0]);
  const TICKS = {
    soi: tickSet([[SOI.shield, 'KHIÊN BỤI'], [SOI.ring, 'XUYÊN VÀNH'], [SOI.burn0, 'ĐỐT'], [SOI.capture, 'BỊ BẮT GIỮ'], [SOI.burn1, 'TẮT MÁY']], soiX),
    huy: tickSet([[-268, 'VÀO KHÍ QUYỂN'], [0, 'DÙ MỒI'], [HUY.shield, 'NHẢ KHIÊN'], [HUY.swap, 'ĐỔI DÙ'], [HUY.land, 'CHẠM ĐẤT'], [HUY.lose, 'HẾT TÍN HIỆU']], hx),
  };
  let tickMode = '';

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    soiX,
    hx,
    update(s) {
      const x = s.mission;
      const huyMode = s.seq === 'huy';
      // 01
      date.textContent = x.date;
      if (!huyMode) clock.textContent = `${x.clock} UTC TẠI SAO THỔ · TÍN HIỆU TỚI TRÁI ĐẤT SAU 84 PHÚT`;
      else clock.textContent = x.s < HUY.entry ? `${x.clock} UTC · T−${vn((HUY.entry - x.s) / 86400, 1)} NGÀY TỚI TITAN` : `${x.clock} UTC · ${x.s < 0 ? 'T0 − ' + hms(-x.s) : 'T0 + ' + hms(x.s)}`;
      phase.textContent = x.phase;
      if (!huyMode) {
        const [cx, cy] = pathPt(Math.min(1, Math.max(0, uOfMin(x.min))));
        dia.innerHTML = soiBase + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      } else {
        const sx = hpx(Math.max(HUY_RANGE[0], x.s));
        const sy = hpy(x.s < HUY.entry ? 1.27e6 : x.h);
        dia.innerHTML = huyBase + `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      }
      // 02
      let rows;
      if (!huyMode) {
        tag02.innerHTML = 'ĐỘNG CƠ ME-A<span class="tag">KHỐI LƯỢNG: MÔ HÌNH</span>';
        rows = [
          ['THỜI GIAN ĐỐT', x.burnMin / 96, `${vn(x.burnMin, 1)} / 96 phút`],
          ['ΔV ĐÃ HÃM', x.dv / 626, `${vn(x.dv, 0)} m/s`],
          ['KHỐI LƯỢNG', x.m / SOI.m0, `${vn(x.m, 0)} kg`],
          ['NTO CÒN', x.fillNTO, `${vn(x.nto, 0)} kg`],
          ['MMH CÒN', x.fillMMH, `${vn(x.mmh, 0)} kg`],
          ['GIA TỐC', x.accel / 0.13, x.accel ? `${vn(x.accel * 1000, 0)} mm/s²` : '—'],
        ];
        chartT.textContent = 'ΔV TÍCH LUỸ · M/S';
        const mm = Math.min(SOI.burn1, Math.max(SOI.burn0, x.min));
        const mx = dvBase.px(mm);
        const my = dvBase.py(x.dv);
        chart.innerHTML = dvBase.base + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      } else {
        const pre = x.s < HUY.entry;
        tag02.innerHTML = 'HUYGENS<span class="tag">KHÍ QUYỂN + RƠI: MÔ HÌNH</span>';
        const chute = x.s < 0 ? (pre ? 'CHƯA' : 'CHƯA · KHIÊN NHIỆT') : x.s < HUY.main ? 'DÙ MỒI 2,59 M' : x.s < HUY.swap ? 'DÙ CHÍNH 8,30 M' : x.landed ? 'ĐÃ CHẠM ĐẤT' : 'DÙ ỔN ĐỊNH 3,03 M';
        rows = [
          ['ĐỘ CAO', pre ? 1 : Math.sqrt(x.h / 1.27e6), pre ? '—' : x.h >= 10000 ? `${vn(x.h / 1000, 0)} km` : x.h >= 1000 ? `${vn(x.h / 1000, 1)} km` : `${vn(x.h, 0)} m`],
          ['VẬN TỐC', pre ? 0 : Math.log10(Math.max(1, x.v)) / Math.log10(6100), pre ? '—' : x.v >= 1000 ? `${vn(x.v / 1000, 2)} km/s` : `${vn(x.v, 1)} m/s`],
          ['GIA TỐC HÃM', x.decel / (12.5 * 9.80665), pre ? '—' : `${vn(x.decel / 9.80665, x.decel > 9.8 ? 1 : 2)} g`],
          ['NHIỆT KHIÊN', x.heat, pre || x.s > 0 ? '—' : `${vn(x.heat * 100, 0)} % ĐỈNH`],
          ['DÙ', x.s < 0 ? 0 : x.landed ? 1 : x.s < HUY.swap ? 0.66 : 0.33, chute],
          ['TỚI MẶT ĐẤT', pre ? 1 : Math.max(0, x.toLand) / (HUY.land + 268), x.landed ? `+${hms(x.s - HUY.land)}` : pre ? '—' : hms(x.toLand)],
        ];
        chartT.textContent = 'VẬN TỐC RƠI · M/S (THANG LOG)';
        const sc = Math.min(HUY.land, Math.max(-268, x.s));
        const mx = vBase.px(sc);
        const my = vBase.py(Math.max(1, x.v));
        chart.innerHTML = vBase.base + (pre ? '' : `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${C.or}"/>`);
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
      // buttons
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
      const k = huyMode ? hx(Math.max(HUY_RANGE[0], Math.min(HUY_RANGE[1], x.s))) : soiX(Math.max(SOI_RANGE[0], Math.min(SOI_RANGE[1], x.min)));
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = huyMode ? `25/12/2004 TÁCH KHỎI CASSINI → 14/01/2005 TITAN · ${x.date} ${x.clock}` : `01/07/2004 · ${x.clock} UTC TẠI SAO THỔ`;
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
