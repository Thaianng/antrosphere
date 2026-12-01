// The Apollo 1 console at 1600 x 900, in Vietnamese (the teardown layout): header; 01 the clock, the phase and a
// diagram per sequence (the pad's heights to scale; the cabin seen from above with the fire's path; the three hatch
// layers; the old hatch against the new); 02 the readouts with a chart (the cabin pressure, its published points as
// dots); 03 the part card; 04 sequence; 05 parts; 06 views; 07 display; the timeline along the bottom; labels.
// Tone: three men died. The page shows the machine and the timeline plainly.
import {DATA, EV, LAYERS, mmss, P, pressureAt} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['shell', 'couch', 'mdc', 'ecu', 'hatch', 'sm'];
export const PART_LABEL = {shell: 'VỎ', couch: 'GHẾ NẰM', mdc: 'BẢNG ĐK', ecu: 'ECU', hatch: 'CỬA 3 LỚP', sm: 'MÔ-ĐUN SM'};
export const VIEWS = ['hero', 'wide', 'under', 'top'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', under: 'TỪ DƯỚI', top: 'TỪ TRÊN'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['pad', 'fire', 'rescue', 'after'];
export const SEQ_LABEL = {pad: 'BỆ LC-34', fire: 'VỤ CHÁY', rescue: 'MỞ CỬA', after: 'CỬA MỚI'};
export const RANGES = {pad: [-660, 0], fire: [-14, 30], rescue: [0, 360], after: [-1, 10]};

export const CARD = {
  all: {t: 'Apollo 1 (AS-204)', d: 'Ngày 27/1/1967, trong buổi thử “rút phích” trên bệ LC-34, lửa bùng lên trong khoang lái chứa 100 % oxy ở áp suất cao hơn bên ngoài. 15 giây sau vỏ khoang vỡ. Gus Grissom, Ed White và Roger Chaffee hy sinh.', s: [['1,15 bar', 'OXY TINH KHIẾT'], ['14,7 s', 'GỌI → VỠ KHOANG'], ['5:27', 'MỞ 3 LỚP CỬA']]},
  shell: {t: 'Vỏ chịu nhiệt', d: 'Ba tấm chắn nhiệt bằng tổ ong thép phủ vật liệu ablator, bọc quanh vỏ áp suất bằng nhôm, giữa là lớp bông cách nhiệt. Khoang Block I: chưa có ống nối, chưa có lớp màng phản quang.', s: [['3,23 m', 'CAO'], ['3,91 m', 'ĐƯỜNG KÍNH'], ['6,9 cm', 'ABLATOR DÀY NHẤT']]},
  couch: {t: 'Ba ghế nằm', d: 'Grissom (chỉ huy) ghế trái, White ghế giữa, Chaffee ghế phải. Lưng tựa vách sau, đầu hướng về cửa. Trong kế hoạch thoát hiểm, White là người mở cửa.', s: [['40 · 36 · 31', 'TUỔI'], ['5 giờ 31', 'TRONG KHOANG'], ['3', 'PHI HÀNH GIA']]},
  mdc: {t: 'Bảng điều khiển chính', d: 'Trải ngang khoang, ngay trên mặt phi hành đoàn. Dây điện chạy khắp vách, nhiều bó không có lớp chống cọ xát. Hội đồng điều tra đếm khoảng 1.300 vật liệu phi kim trong khoang.', s: [['≈1.300', 'VẬT LIỆU PHI KIM'], ['300', 'KHÔNG ĐẠT CHUẨN'], ['113', 'VIỆC KỸ THUẬT CHƯA XONG']]},
  ecu: {t: 'Nơi lửa có lẽ bắt đầu', d: 'Gần sàn, phía trước khoang thiết bị bên trái, giữa bộ điều hoà ECU và bảng oxy. Một bó dây bọc Teflon có thể đã bị mép cửa nhôm cọ rách. Không chứng minh được một nguồn duy nhất.', s: [['≈100 g', 'NYLON ĐỦ LÀM VỠ KHOANG'], ['33 kg', 'VẬT DỄ CHÁY ĐỂ HỞ'], ['4,4 kg', 'VELCRO']]},
  hatch: {t: 'Cửa ba lớp', d: 'Cửa trong chịu áp mở VÀO trong, 6 chốt: áp suất trong khoang ép chặt nó lại. Rồi cửa ngoài chịu nhiệt 22 chốt, rồi cửa của tấm che BPC. Lúc bình thường cũng mất ít nhất 90 giây để mở hết.', s: [['3', 'LỚP CỬA'], ['≥90 s', 'LÚC BÌNH THƯỜNG'], ['5:27', 'NGÀY 27/1']]},
  sm: {t: 'Mô-đun phục vụ Block I', d: 'Ống tổ ong nhôm dài 3,94 m chia 6 khoang: động cơ chính SPS, pin nhiên liệu, bộ tản nhiệt. Hôm thử, tên lửa Saturn IB bên dưới không nạp nhiên liệu.', s: [['3,94 m', 'DÀI'], ['91 kN', 'ĐỘNG CƠ SPS'], ['6', 'KHOANG']]},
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
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const T8 = (x, y, s, fill = C.mute, size = 6.8) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="JetBrains Mono">${s}</text>`;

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
  add(`<svg style="position:absolute;left:20px;top:16px" width="50" height="56" viewBox="0 0 50 56"><path d="M25 8 L40 40 L10 40 Z" fill="#fff"/><rect x="9" y="41" width="32" height="5" fill="#fff"/><path d="M25 8V2" stroke="#fff" stroke-width="2"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:76px;top:34px;color:#fff;font-size:15px;font-weight:700;letter-spacing:2px">AS-204</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Apollo 1 <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · KHOANG LÁI BLOCK I CM-012 · BỆ LC-34 · 27/01/1967</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1362px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">3,9 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">ĐƯỜNG KÍNH<br>KHOANG LÁI<br>3 NGƯỜI</div>`);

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
    add(`<div style="position:absolute;left:136px;top:${y + 4}px;width:76px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:136px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {n, f, v};
  });
  add(`<div style="position:absolute;left:42px;top:634px;width:254px;height:1px;background:${C.line}"></div>`);
  const chartT = add(`<div class="sm" style="position:absolute;left:42px;top:642px"></div>`);
  const chart = add(`<svg style="position:absolute;left:42px;top:656px" width="254" height="76"></svg>`);

  // ------------------------------------------------------------ 03
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.2px;line-height:1.46;color:#4b555e"></div>`);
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
  {
    const ws = SEQS.map((k) => SEQ_LABEL[k].length * 5.4 + 8);
    const tot = ws.reduce((a, b) => a + b, 0);
    let x = 1329;
    SEQS.forEach((k, i) => {
      const w = (ws[i] / tot) * 226;
      btn[`seq:${k}`] = add(`<div class="bt" style="left:${x.toFixed(1)}px;top:384px;width:${w.toFixed(1)}px;height:24px;padding:0;border:none;background:transparent;font-size:8.2px;letter-spacing:.3px">${SEQ_LABEL[k]}</div>`);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.6px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: BÁO CÁO HỘI ĐỒNG ĐIỀU TRA APOLLO 204 (NASA, 1967), BỘ HỒ SƠ BÁO CHÍ APOLLO 7 · ĐƯỜNG ÁP SUẤT GIỮA CÁC ĐIỂM ĐO, ĐÁM CHÁY: SƠ ĐỒ</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels, the pointer
  const callWrap = add(`<div style="position:absolute;inset:0"></div>`);
  const callSvg = el(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = el(`<div data-callouts style="position:absolute;inset:0"></div>`);
  callWrap.append(callSvg, callG);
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
  // pad: heights to scale (ground to the tower's top, 80 m in 160 px)
  const PDk = 160 / 80;
  const py0 = 170;
  const yh = (m) => (py0 - m * PDk).toFixed(1);
  let padBase = `<line x1="0" x2="254" y1="${py0}" y2="${py0}" stroke="${C.ink}"/>`;
  padBase += `<rect x="96" y="${yh(8.2)}" width="26" height="${(8.2 * PDk).toFixed(1)}" fill="#b9b6ae"/>`;
  padBase += `<rect x="104" y="${yh(66.2)}" width="10" height="${(58 * PDk).toFixed(1)}" fill="#e6e6e0" stroke="${C.ink}" stroke-width=".6"/>`;
  padBase += `<path d="M104 ${yh(66.2)} L109 ${yh(69.4)} L114 ${yh(66.2)} Z" fill="${C.or}"/>`;
  padBase += `<line x1="109" x2="109" y1="${yh(69.4)}" y2="${yh(79.5)}" stroke="${C.ink}" stroke-width="1.2"/>`;
  padBase += `<rect x="134" y="${yh(73.2)}" width="12" height="${(73.2 * PDk).toFixed(1)}" fill="none" stroke="#a8452e" stroke-width="1"/>`;
  padBase += `<line x1="116" x2="134" y1="${yh(67.1)}" y2="${yh(67.1)}" stroke="#a8452e" stroke-width="1.4"/>`;
  padBase += T8(150, +yh(73.2) + 3, 'THÁP 73 M') + T8(150, +yh(67.1) + 8, 'PHÒNG TRẮNG 67 M', C.or) + T8(10, +yh(66.2) + 3, 'KHOANG LÁI') + T8(10, +yh(30), 'SATURN IB') + T8(10, +yh(22) + 9, 'KHÔNG NHIÊN LIỆU');
  padBase += T8(0, 186, 'CAO THEO TỈ LỆ · VỊ TRÍ THÁP: MÔ HÌNH');
  // fire: the cabin from above (looking down the CM's long axis), hatch at the top, the crew's feet at the bottom
  const CX = 127;
  const CY = 84;
  const CR = 72;
  let cabBase = `<circle cx="${CX}" cy="${CY}" r="${CR}" fill="#f1f2f3" stroke="${C.ink}" stroke-width="1"/>`;
  cabBase += `<rect x="${CX - 18}" y="${CY - CR - 4}" width="36" height="8" fill="${C.ink}"/>` + T8(CX + 22, CY - CR + 4, 'CỬA');
  [[-1, 'TRÁI'], [0, 'GIỮA'], [1, 'PHẢI']].forEach(([i, n]) => {
    const x = CX + i * 34;
    cabBase += `<rect x="${x - 13}" y="${CY - 40}" width="26" height="82" rx="3" fill="#ddd6c8" stroke="#b4ab9a"/>`;
    cabBase += T8(x - 11, CY + 54, n, C.ink, 6.6);
  });
  cabBase += `<rect x="${CX - 50}" y="${CY + 58}" width="100" height="10" fill="#9aa1a7"/>` + T8(CX - 18, CY + 78, 'KHOANG DƯỚI', C.mute, 6.2);
  const OX = CX - 58;
  const OY = CY + 36;
  cabBase += `<rect x="${OX - 9}" y="${OY - 12}" width="16" height="22" fill="#6a7076"/>` + T8(OX - 16, OY + 24, 'ECU', C.ink, 6.6);
  cabBase += T8(0, 186, 'NHÌN TỪ TRÊN XUỐNG · VÙNG CHÁY: SƠ ĐỒ');
  const firePath = `M${OX} ${OY} C ${OX - 6} ${OY - 40}, ${CX - 64} ${CY - 50}, ${CX - 30} ${CY - 58} S ${CX + 30} ${CY - 50}, ${CX + 44} ${CY - 30}`;
  // rescue: the three layers, each bar filling as it comes off; the time under it
  const RES = {x: 10, w: 236};
  const resBase = T8(0, 186, 'THỨ TỰ: THẬT · TỪNG MỐC, TRỪ 5:27: MÔ HÌNH');
  // after: the two hatches side by side
  let aftBase = '';
  aftBase += T8(0, 20, 'BLOCK I · 3 LỚP · MỞ VÀO TRONG', C.ink, 7.2);
  aftBase += `<rect x="0" y="28" width="250" height="12" fill="#e6eaee"/><rect x="0" y="28" width="250" height="12" fill="${C.ink}" opacity=".8"/>` + T8(0, 52, '≥ 90 GIÂY, LÚC BÌNH THƯỜNG');
  aftBase += T8(0, 80, 'BLOCK II · 1 MẢNH · MỞ RA NGOÀI', C.ink, 7.2);
  aftBase += `<rect x="0" y="88" width="250" height="12" fill="#e6eaee"/>` + T8(0, 112, '7 GIÂY TỪ BÊN TRONG · 10 GIÂY TỪ BÊN NGOÀI');
  aftBase += T8(0, 140, 'BỆ PHÓNG: 60 % OXY + 40 % NITƠ', C.ink, 7.2) + T8(0, 152, 'TRONG KHÔNG GIAN: 100 % OXY Ở 5 PSI');
  aftBase += T8(0, 186, 'APOLLO 7 BAY 623 NGÀY SAU VỤ CHÁY');

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMin, yMax, yTicks, xTicks, fmt = (v) => v, step = false) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - ((Math.min(yMax, Math.max(yMin, v)) - yMin) / (yMax - yMin)) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s) - 10, PC.y0 + 12, t, C.mute, 7.5);
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 200;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py};
  };
  const nOpen = (s) => LAYERS.filter((L) => s >= L.at).length;
  const CH = {
    pad: chartOf(RANGES.pad, () => P.cabin, 10, 20, [12, 14, 16, 18], [[-600, '23:21'], [-300, '23:26'], [0, '23:31']]),
    fire: chartOf(RANGES.fire, pressureAt, 10, 40, [15, 20, 25, 30, 35], [[-10, '−10 S'], [0, 'GỌI'], [EV.rupture, 'VỠ'], [30, '+30']]),
    rescue: chartOf(RANGES.rescue, nOpen, 0, 3, [1, 2, 3], [[0, 'GỌI'], [180, '3 PH'], [EV.open, '5:27']]),
    after: chartOf(RANGES.after, (s) => {
      const u = Math.min(1, Math.max(0, s / 7));
      return 100 * u * u * (3 - 2 * u);
    }, 0, 100, [50, 100], [[0, '0'], [7, '7 S'], [10, '10']]),
  };
  // the outside pressure on the pad chart, the published points and the burst line on the fire chart
  CH.pad.base += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${CH.pad.py(P.outside).toFixed(1)}" y2="${CH.pad.py(P.outside).toFixed(1)}" stroke="${C.blue}" stroke-dasharray="3 2"/>` + T8(150, CH.pad.py(P.outside) + 10, 'BÊN NGOÀI 14,7', C.blue, 7);
  CH.pad.base += T8(150, CH.pad.py(P.cabin) - 4, 'KHOANG 16,7', C.ink, 7);
  CH.fire.base += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${CH.fire.py(P.burst).toFixed(1)}" y2="${CH.fire.py(P.burst).toFixed(1)}" stroke="${C.or}" stroke-dasharray="3 2" opacity=".7"/>`;
  for (const [s, p] of DATA) CH.fire.base += `<circle cx="${CH.fire.px(s).toFixed(1)}" cy="${CH.fire.py(p).toFixed(1)}" r="2.6" fill="#fff" stroke="${C.ink}" stroke-width="1"/>`;
  const CHT = {pad: 'ÁP SUẤT · PSIA (1 PSI = 6,9 KPA)', fire: 'ÁP SUẤT KHOANG · PSIA · ○ = SỐ ĐO, NÉT = MÔ HÌNH', rescue: 'SỐ LỚP CỬA ĐÃ MỞ', after: 'CỬA MỚI MỞ ĐƯỢC · %'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  const TICKS = {
    pad: tickSet([[-600, 'ĐẾM NGƯỢC DỪNG, T−10'], [0, 'CHÁY']], RANGES.pad),
    fire: tickSet([[EV.transient, 'ĐIỆN ÁP CHẬP CHỜN'], [0, '“CHÁY!”'], [EV.rupture, 'VỎ VỠ'], [EV.lost, 'MẤT TÍN HIỆU']], RANGES.fire),
    rescue: tickSet(LAYERS.map((L) => [L.at, L.k === 'inner' ? 'CỬA TRONG · 5:27' : L.k === 'outer' ? 'CỬA NGOÀI' : 'CỬA BPC']), RANGES.rescue),
    after: tickSet([[0, 'KÉO CẦN'], [7, 'MỞ HẾT']], RANGES.after),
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
      phase.textContent = x.phase;
      let rows;
      const chartMark = (v) => {
        const c = CH[seq];
        const px = c.px(Math.max(RANGES[seq][0], Math.min(RANGES[seq][1], x.s)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      let mark;
      if (seq === 'pad') {
        clock.textContent = `${x.clock} GMT · ${x.est} GIỜ FLORIDA`;
        dia.innerHTML = padBase;
        tag02.innerHTML = 'KHOANG LÁI<span class="tag">100 % OXY</span>';
        const h = x.inCabin / 3600;
        rows = [
          ['ÁP SUẤT', P.cabin / 30, '16,7 psia'],
          ['TÍNH RA', 0.55, '1,15 bar'],
          ['CAO HƠN NGOÀI', 2 / 13, '+2,0 psi'],
          ['OXY', 1, '100 %'],
          ['TRONG KHOANG', h / 6, `${Math.floor(h)} giờ ${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`],
          ['ĐẾM NGƯỢC', 0.4, 'T−10 PH (DỪNG)'],
        ];
        mark = chartMark(P.cabin);
      } else if (seq === 'fire') {
        clock.textContent = `${x.clock} GMT · ${x.s < 0 ? 'T−' + Math.abs(x.s).toFixed(1) : 'T+' + x.s.toFixed(1)} S`;
        const f = x.fire;
        let fp = '';
        if (f.k0 > 0.01) fp += `<circle cx="${OX}" cy="${OY}" r="${(4 + 6 * f.k0 * 4).toFixed(1)}" fill="${C.or}" opacity="${(0.35 + 0.3 * f.k0).toFixed(2)}"/>`;
        if (f.k1 > 0.01) fp += `<path d="${firePath}" fill="none" stroke="${C.or}" stroke-width="${(5 + 6 * f.k1).toFixed(1)}" stroke-linecap="round" opacity="${(0.5 * f.k1).toFixed(2)}" stroke-dasharray="${(260 * Math.min(1, f.k1)).toFixed(0)} 400"/>`;
        if (f.k2 > 0.01) fp += `<clipPath id="cc"><circle cx="${CX}" cy="${CY}" r="${CR - 2}"/></clipPath><rect clip-path="url(#cc)" x="${CX - CR}" y="${CY - CR}" width="${(2 * CR * f.sweep).toFixed(1)}" height="${2 * CR}" fill="${C.or}" opacity="${(0.4 * f.k2).toFixed(2)}"/>`;
        if (f.smoke > 0.01) fp += `<circle cx="${CX}" cy="${CY}" r="${CR - 1}" fill="#2a2a2a" opacity="${(0.45 * f.smoke).toFixed(2)}"/>`;
        if (x.s >= EV.rupture) fp += `<path d="M${CX - 52} ${CY + 52} l-8 8 m4 -12 l-10 4" stroke="${C.ink}" stroke-width="1.4"/>` + T8(CX - 98, CY + 70, 'VỠ (SÁT VÁCH SAU)', C.ink, 6.4);
        dia.innerHTML = cabBase + fp;
        tag02.innerHTML = 'ÁP SUẤT KHOANG<span class="tag">GIỮA CÁC ĐIỂM ĐO: MÔ HÌNH</span>';
        rows = [
          ['ÁP SUẤT', x.p / 32, `${vn(x.p, 1)} psia`],
          ['TÍNH RA', x.p / 32, `${vn(x.p * 0.06895, 2)} bar`],
          ['CHÊNH NGOÀI', Math.max(0, x.dp) / 15, `${x.dp >= 0 ? '+' : ''}${vn(x.dp, 1)} psi`],
          ['NGƯỠNG VỠ', Math.min(1, (x.p - P.outside) / (P.burst - P.outside)), '≈29 psia'],
          ['SAU TIẾNG GỌI', Math.max(0, x.s) / 30, x.s < 0 ? '—' : `${vn(x.s, 1)} s`],
          ['TÍN HIỆU', x.s < EV.lost ? 1 : 0, x.s < EV.lost ? 'CÒN' : 'MẤT'],
        ];
        mark = chartMark(x.p);
      } else if (seq === 'rescue') {
        clock.textContent = `${x.clock} GMT · SAU TIẾNG GỌI ${mmss(Math.max(0, x.s))}`;
        let h = '';
        LAYERS.forEach((L, i) => {
          const y = 14 + i * 50;
          const k = x.k[L.k];
          h += T8(RES.x, y, L.name, C.ink, 7.4) + `<rect x="${RES.x}" y="${y + 6}" width="${RES.w}" height="10" fill="#e6eaee"/><rect x="${RES.x}" y="${y + 6}" width="${(RES.w * k).toFixed(1)}" height="10" fill="${k > 0.99 ? C.ink : C.or}"/>`;
          h += T8(RES.x, y + 28, `${L.note} · ${mmss(L.at)}`, C.mute, 6.6);
        });
        dia.innerHTML = h + resBase;
        tag02.innerHTML = 'PHÒNG TRẮNG<span class="tag">MỐC TỪNG LỚP: MÔ HÌNH</span>';
        rows = [
          ['SAU TIẾNG GỌI', Math.min(1, x.s / EV.open), mmss(Math.max(0, x.s))],
          ['ĐÃ MỞ', x.n / 3, `${x.n} / 3 LỚP`],
          ['CỬA BPC', x.k.bpc, x.k.bpc > 0.99 ? 'ĐÃ CẠY' : 'BIẾN DẠNG'],
          ['CỬA NGOÀI', x.k.outer, x.k.outer > 0.99 ? 'ĐÃ NHẤC' : '22 CHỐT'],
          ['CỬA TRONG', x.k.inner, x.k.inner > 0.99 ? 'ĐÃ MỞ' : '6 CHỐT'],
          ['TẦM NHÌN', 0.05, 'GẦN NHƯ 0'],
        ];
        mark = chartMark(nOpen(x.s));
      } else {
        clock.textContent = 'CỬA BLOCK II · DÙNG TỪ APOLLO 7';
        const k = x.open;
        dia.innerHTML = aftBase + `<rect x="0" y="88" width="${(250 * (7 / 90) * Math.min(1, Math.max(0, (x.s + 0.01) / 7))).toFixed(1)}" height="12" fill="${C.or}"/>`;
        tag02.innerHTML = 'CỬA MỘT MẢNH<span class="tag">7 S: HỒ SƠ APOLLO 7</span>';
        rows = [
          ['ĐÃ MỞ', k, `${vn(100 * k, 0)} %`],
          ['THỜI GIAN', Math.max(0, Math.min(1, x.s / 7)), `${vn(Math.max(0, Math.min(7, x.s)), 1)} / 7 s`],
          ['CHIỀU MỞ', 1, 'RA NGOÀI'],
          ['SỐ LỚP', 1 / 3, '1'],
          ['KHÍ TRÊN BỆ', 0.6, '60 % O₂ · 40 % N₂'],
          ['DÂY ĐIỆN', 1, 'CÓ VỎ BỌC BẢO VỆ'],
        ];
        mark = chartMark(100 * k);
      }
      tlTime.textContent = {
        pad: '27/01/1967 · ĐẾM NGƯỢC DỪNG Ở T−10 PHÚT TỪ 23:20 GMT (18:20 GIỜ FLORIDA)',
        fire: '23:31:04,7 GMT · 18:31:04,7 GIỜ FLORIDA · TIẾNG GỌI ĐẦU TIÊN',
        rescue: '≈23:36:32 GMT · CẢ BA LỚP CỬA MỞ 5 PHÚT 27 GIÂY SAU TIẾNG GỌI',
        after: '11/10/1968 · APOLLO 7 BAY VỚI CỬA MỚI, TỪ CHÍNH BỆ LC-34',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 76).toFixed(1)}px`;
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
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const exx = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${exx.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
