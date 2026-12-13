// The Chang'e 6 console at 1600 x 900, in Vietnamese (Luna 16's layout): header; 01 the clock (UTC and Vietnam), the
// phase and the steps with their sourced times; 02 the readouts with a chart; 03 the part card; 04 sequence; 05 parts;
// 06 views; 07 display; the timeline along the bottom; labels with leaders.
import {CHUTE, DRILL, RANGE, stateAt, T, V_ENTRY, hms, mmss, vn, ascentAt, descentAt, entryAt} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', red: '#c8102e'};
export const PARTS = ['lander', 'asc', 'ret', 'orb'];
export const PART_LABEL = {lander: 'HẠ CÁNH', asc: 'CẤT CÁNH', ret: 'KHOANG VỀ', orb: 'QUỸ ĐẠO'};
export const VIEWS = ['hero', 'wide', 'top', 'under'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['desc', 'work', 'lift', 'dock', 'home'];
export const SEQ_LABEL = {desc: 'HẠ CÁNH', work: 'LẤY MẪU', lift: 'CẤT CÁNH', dock: 'GHÉP NỐI', home: 'VỀ ĐẤT'};
export const RANGES = {desc: [T.pdi - 2, T.td + 12], work: [T.td + 1800, T.flag + 70], lift: [T.lift - 3, T.lift + 70], dock: [T.dock - 150, T.moved + 60], home: [T.sep - 4, T.land + 3]};
// the sample in grams as the work goes (the split core / scoops ≈ 325 / 1,610 g [D FACTS §1.8], each scoop equal: MODEL)
export const sampleG = (x) => (x.sealed ? 1935.3 : 325 * Math.min(1, x.cored / DRILL.depth) + (1610.3 / 8) * x.scoopN);

export const CARD = {
  all: {t: 'Hằng Nga 6, 2024', d: 'Tàu 4 phần của Trung Quốc: tàu quỹ đạo, khoang trở về, tầng hạ cánh, tầng cất cánh. Đáp xuống lòng chảo Apollo ở mặt sau Mặt Trăng, khoan và xúc đất, phóng lên ghép nối trên quỹ đạo, rồi mang mẫu về Nội Mông sau 53 ngày.', s: [['8.350 kg', 'KHI PHÓNG'], ['1.935,3 g', 'MẪU MANG VỀ'], ['53 ngày', 'CẢ CHUYẾN']]},
  lander: {t: 'Tầng hạ cánh', d: 'Thân tám cạnh bọc cách nhiệt vàng, bốn chân giảm chấn. Động cơ 7.500 N giảm dần lực đẩy khi xuống, lơ lửng ở 100 m cho laser quét. Mang máy khoan, cánh tay xúc 4 khớp, camera, radar dò đất, máy DORN của Pháp và xe nhỏ Kim Thiềm.', s: [['7.500 N', 'ĐỘNG CƠ'], ['1,1 m', 'KHOAN SÂU'], ['3,7 m', 'CÁNH TAY']]},
  asc: {t: 'Tầng cất cánh', d: 'Ngồi trên đỉnh tầng hạ cánh, mang hộp mẫu kín. Một động cơ 3.000 N đốt khoảng 6 phút đưa nó lên quỹ đạo 15 × 180 km. Mặt trên có 3 thanh chốt để càng kẹp của tàu quỹ đạo ôm lấy khi ghép nối.', s: [['~700 kg', 'KHI CẤT CÁNH'], ['3.000 N', 'ĐỘNG CƠ'], ['~6 ph', 'ĐỐT']]},
  ret: {t: 'Khoang trở về', d: 'Hình chuông nhỏ, tấm chắn nhiệt ở đáy. Nhận hộp mẫu qua cơ cấu cóc khi ghép nối, tách khỏi tàu quỹ đạo ở ~5.000 km. Vào khí quyển ở gần 11 km/s, nảy ra ngoài một lần để giảm nhiệt, rồi mở dù hãm và dù chính ~50 m².', s: [['~330 kg', 'KHỐI LƯỢNG'], ['~11 km/s', 'VÀO KHÍ QUYỂN'], ['26 ph', 'ĐẾN CHẠM ĐẤT']]},
  orb: {t: 'Tàu quỹ đạo', d: 'Phần nặng nhất: chở khoang trở về, động cơ 3.000 N đưa cả tàu vào quỹ đạo Mặt Trăng rồi đuổi theo tầng cất cánh. Bộ ghép nối có 3 càng kẹp hình chữ K và cơ cấu cóc chuyển mẫu. Cuối cùng đưa khoang trở về về gần Trái Đất.', s: [['~3,4 t', 'KHI PHÓNG'], ['3.000 N', 'ĐỘNG CƠ'], ['~190 km', 'QUỸ ĐẠO GHÉP']]},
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
.cap{position:absolute;left:330px;width:940px;top:712px;text-align:center;font:600 17px/1.4 Inter,system-ui,sans-serif;color:${C.ink};letter-spacing:-.1px}
.dark .cap{color:#f4f6f8;text-shadow:0 1px 4px rgba(0,0,0,.9)}
.note{position:absolute;left:330px;width:940px;top:132px;text-align:center;font:700 8.6px 'JetBrains Mono',monospace;letter-spacing:1.4px;color:#c9d0d6;text-shadow:0 1px 3px rgba(0,0,0,.9)}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const T8 = (x, y, s, fill = C.mute, size = 6.8, anchor = 'start', w = 400) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="JetBrains Mono" font-weight="${w}" text-anchor="${anchor}">${s}</text>`;
const km = (m, d = 1) => (m >= 10000 ? `${vn(m / 1000, d)} km` : `${vn(m)} m`);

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
  // the badge: the lander on its legs, the ascender on top, the arm out
  add(`<svg style="position:absolute;left:12px;top:20px" width="66" height="50" viewBox="0 0 66 50"><rect x="17" y="6" width="14" height="10" rx="2" fill="#fff"/><path d="M8 18 H40 L38 30 H10 Z" fill="#fff"/><path d="M12 30 L4 46 M36 30 L44 46 M1 46 L8 46 M40 46 L47 46 M24 30 L24 36" stroke="#fff" stroke-width="2.2"/><path d="M38 22 L52 14 L60 40" fill="none" stroke="#fff" stroke-width="2.2"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:86px;top:34px;color:#fff;font-size:15px;font-weight:700;letter-spacing:2.2px">CE-6</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Hằng Nga 6 <span style="color:${C.or};font-weight:400">/</span> Đất mặt sau Mặt Trăng</div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">TRUNG QUỐC · 03/05–25/06/2024 · 4 PHẦN · LẦN ĐẦU LẤY MẪU Ở MẶT SAU MẶT TRĂNG</div>`);
  add(`<div class="sm" style="position:absolute;left:1000px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1226px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1290px;top:36px;color:${C.or};font-size:35px;font-weight:700;letter-spacing:-.8px;line-height:1">1.935,3 g</div>`);
  add(`<div style="position:absolute;left:1478px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1490px;top:34px;line-height:14px;letter-spacing:2px">ĐẤT MẶT<br>SAU MẶT<br>TRĂNG</div>`);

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
    add(`<div style="position:absolute;left:146px;top:${y + 4}px;width:66px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:146px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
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
  panel(1313, 702, 258, 76, 'HIỂN THỊ', '07');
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.1px;font-size:8.2px">SỐ LIỆU: CNSA, TÂN HOA XÃ, NHÂN DÂN NHẬT BÁO, GCAT (MCDOWELL), LROC, CCL21 · TRÁI ĐẤT: NASA BLUE MARBLE THÁNG 6 · ĐƯỜNG BAY, TƯ THẾ, KÍCH THƯỚC CHI TIẾT, HỐ QUANH BÃI: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  const note = add(`<div class="note"></div>`);

  // ------------------------------------------------------------ labels, the caption, the pointer
  const callWrap = add(`<div style="position:absolute;inset:0"></div>`);
  const callSvg = el(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = el(`<div data-callouts style="position:absolute;inset:0"></div>`);
  callWrap.append(callSvg, callG);
  const cap = add(`<div class="cap"></div>`);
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

  // ------------------------------------------------------------ 01 steps
  const stepsDia = (list, now, foot) => {
    let h = '';
    const dy = list.length > 5 ? 22 : 25;
    list.forEach(([n, sub], i) => {
      const y = 10 + i * dy;
      const done = i < now;
      const on = i === now;
      h += `<circle cx="7" cy="${y}" r="${on ? 4.5 : 3.5}" fill="${on ? C.or : done ? C.ink : '#fff'}" stroke="${on ? C.or : C.mute}"/>`;
      if (i < list.length - 1) h += `<line x1="7" x2="7" y1="${y + 5}" y2="${y + dy - 5}" stroke="${done ? C.ink : C.faint}"/>`;
      h += T8(18, y + 2.5, n, on ? C.or : done ? C.ink : C.mute, 7.6) + T8(18, y + 12, sub, C.mute, 6.2);
    });
    foot.forEach((f, i) => (h += T8(0, 176 + i * 10, f)));
    return h;
  };
  const STEPS = {
    desc: [
      [['BẬT ĐỘNG CƠ Ở ~18 KM', '22:09 UTC · 7.500 N'], ['HÃM CHÍNH', '≈11 PHÚT · TỪ 1,7 KM/S'], ['XOAY THẲNG ĐỨNG', 'ĐIỀU CHỈNH NHANH Ở ~3 KM'], ['TIẾP CẬN', 'CAMERA TÌM CHỖ AN TOÀN'], ['LƠ LỬNG Ở 100 M', 'LASER QUÉT 3 CHIỀU'], ['HẠ CHẬM · TẮT MÁY', 'RƠI NHẸ MẤY MÉT CUỐI'], ['CHẠM ĐẤT', '22:23:16 UTC · 41,6° NAM 154,0° TÂY']],
      (x) => Math.min(6, Math.floor(x.desc.phase)),
      ['GIỜ, 18 KM, 100 M: TÂN HOA XÃ, NHÂN DÂN NHẬT BÁO', 'ĐƯỜNG CONG, LỰC ĐẨY, TƯ THẾ: MÔ HÌNH'],
    ],
    work: [
      [['NGÀY ĐẦU TRÊN MẶT TRĂNG', 'MẶT TRỜI CAO 37° · HƯỚNG ĐÔNG BẮC'], ['KHOAN', 'SÂU 1,1 M · RADAR DÒ ĐẤT'], ['XÚC 8 LẦN', 'MỖI LẦN ≤ 3 CM'], ['NIÊM PHONG HỘP MẪU', 'TỔNG 1.935,3 G'], ['KIM THIỀM CHỤP ẢNH', 'XE 5 KG TỰ LÁI'], ['MỞ CỜ', '11,3 G · SỢI ĐÁ BAZAN']],
      (x) => (x.t < T.drill0 ? 0 : x.t < T.scoop0 ? 1 : x.t < T.scoop1 ? 2 : x.t < T.jinchan ? 3 : x.t < T.flag ? 4 : 5),
      ['1,1 M, 8 LẦN, 1.935,3 G: CNSA, TÂN HOA XÃ', 'GIỜ TỪNG VIỆC, CHỖ XÚC: MÔ HÌNH'],
    ],
    lift: [
      [['49 GIỜ TRÊN MẶT TRĂNG', 'HỘP MẪU ĐÃ NIÊM PHONG'], ['ĐÁNH LỬA', '03/06 23:38:10 UTC · 3.000 N'], ['BAY THẲNG LÊN', 'RỒI NGHIÊNG DẦN'], ['VÀO QUỸ ĐẠO', '≈6 PHÚT · 15 × 180 KM'], ['CHỜ TÀU QUỸ ĐẠO', '3 NGÀY CHỈNH QUỸ ĐẠO']],
      (x) => (x.t < T.lift ? 0 : x.t < T.lift + 8 ? 1 : x.t < T.lift + 40 ? 2 : x.asc.burning ? 3 : 4),
      ['GIỜ CẤT CÁNH, 6 PHÚT: TÂN HOA XÃ', 'ĐƯỜNG CONG TĂNG TỐC, ~700 KG: MÔ HÌNH'],
    ],
    dock: [
      [['TÀU QUỸ ĐẠO ĐUỔI THEO', 'RADAR TỪ 100 KM ĐẾN 20 M'], ['ÔM KẸP', '06/06 06:48 UTC · 3 CÀNG · 21 S'], ['CHUYỂN HỘP MẪU', 'CƠ CẤU CÓC · 4 NHỊP'], ['XONG', '07:24 UTC'], ['THẢ TẦNG CẤT CÁNH', '07/06 · CÙNG KHOANG GHÉP NỐI']],
      (x) => (x.t < T.dock ? 0 : x.t < T.dock + T.claws ? 1 : x.t < T.moved ? 2 : x.t < T.drop ? 3 : 4),
      ['GIỜ, 3 CÀNG, 21 S, 4 NHỊP: CNS, IFENG', 'KHOẢNG CÁCH THEO GIỜ, TỐC ĐỘ TRÔI: MÔ HÌNH'],
    ],
    home: [
      [['TÁCH KHOANG TRỞ VỀ', '25/06 05:22 UTC · ~5.000 KM'], ['VÀO KHÍ QUYỂN LẦN 1', '05:41 · 120 KM · ~10,7 KM/S'], ['NẢY RA NGOÀI', 'LÊN ~130 KM (MÔ HÌNH)'], ['VÀO LẦN 2', '~7 KM/S'], ['MỞ DÙ', 'DÙ HÃM 2 M² → DÙ CHÍNH ~50 M²'], ['CHẠM ĐẤT', '06:07 UTC · TỨ TỬ VƯƠNG, NỘI MÔNG']],
      (x) => (x.t < T.entry - 60 ? 0 : x.t < T.entry + 200 ? 1 : x.t < T.entry + 640 ? 2 : x.t < CHUTE.drogue ? 3 : x.t < T.land - 1 ? 4 : 5),
      ['GIỜ, 5.000 KM, 2 M², 50 M²: NHÂN DÂN NHẬT BÁO', 'ĐƯỜNG CONG NẢY: MÔ HÌNH THEO CCL21 (CE-5)'],
    ],
  };

  // ------------------------------------------------------------ 02 charts (clock on x)
  const PC = {x0: 26, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v, fill = false) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s), PC.y0 + 12, t, C.mute, 7.5, 'middle');
    let d = '';
    for (let i = 0; i <= 240; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 240;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    if (fill) b += `<path d="${d}L${PC.x1} ${PC.y0}L${PC.x0} ${PC.y0}Z" fill="${C.ink}" opacity=".06"/>`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R, f};
  };
  const CH = {
    desc: chartOf(RANGES.desc, (c) => descentAt(c).h / 1000, 18, [3, 18], [[T.pdi, '22:09'], [T.pdi + 660, '3 KM'], [T.td, '22:23']], (v) => vn(v), true),
    work: chartOf(RANGES.work, (c) => sampleG(stateAt(c)), 2000, [325, 1935.3], [[T.drill0, 'KHOAN'], [T.scoop0, 'XÚC'], [T.seal, 'KÍN']], (v) => vn(v), true),
    lift: chartOf(RANGES.lift, (c) => ascentAt(c - T.lift).h / 1000, 1.6, [1], [[T.lift, '23:38:10'], [T.lift + 60, '+60 S']], (v) => vn(v), true),
    dock: chartOf([T.dock - 150, T.dock + 30], (c) => stateAt(c).range, 20, [5, 15], [[T.dock - 150, '−2,5 PH'], [T.dock, '06:48']], (v) => vn(v), true),
    home: chartOf([T.entry - 20, T.land], (c) => entryAt(c - T.entry).h / 1000, 135, [62, 132], [[T.entry, '05:41'], [T.entry + 400, 'NẢY'], [T.land, '06:07']], (v) => vn(v), true),
  };
  const CHT = {desc: 'ĐỘ CAO · KM (ĐƯỜNG CONG MÔ HÌNH)', work: 'MẪU ĐÃ LẤY · GAM (CHIA THEO MÔ HÌNH)', lift: 'ĐỘ CAO · KM (MÔ HÌNH)', dock: 'KHOẢNG CÁCH ĐẾN TẦNG CẤT CÁNH · M (MÔ HÌNH)', home: 'ĐỘ CAO · KM · CÚ NẢY (MÔ HÌNH THEO CE-5)'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(${x > TL.x + TL.w - 60 ? -100 : x < TL.x + 40 ? 0 : -50}%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
    const TICKS = {
    desc: tickSet([[T.pdi, 'BẬT MÁY 22:09'], [T.pdi + 785, 'LƠ LỬNG 100 M'], [T.td, 'CHẠM 22:23']], RANGES.desc),
    work: tickSet([[T.drill0, 'KHOAN'], [T.scoop0, 'XÚC 8 LẦN'], [T.seal, 'NIÊM PHONG'], [T.flag, 'CỜ']], RANGES.work),
    lift: tickSet([[T.lift, 'ĐÁNH LỬA 23:38:10'], [T.lift + 60, '+60 S']], RANGES.lift),
    dock: tickSet([[T.dock, 'KẸP 06:48'], [T.moved, 'MẪU SANG 07:24']], RANGES.dock),
    home: tickSet([[T.sep, 'TÁCH 05:22'], [T.entry, 'KHÍ QUYỂN 05:41'], [T.land, 'CHẠM ĐẤT 06:07']], RANGES.home),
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
      clock.textContent = `${x.clock} UTC · GIỜ VIỆT NAM ${hms(x.t + 7 * 3600).slice(0, 5)}`;
      const [list, nowF, footN] = STEPS[seq];
      const now = nowF(x);
      phase.textContent = list[now][0];
      let rows;
      if (seq === 'desc') {
        const d = x.desc;
        rows = [
          ['ĐỘ CAO', d.h / 18000, km(d.h, 2)],
          ['TỐC ĐỘ NGANG', d.vh / 1714, `${vn(d.vh)} m/s`],
          ['TỐC ĐỘ RƠI', Math.min(1, -d.vv / 32), `${vn(-d.vv, 1)} m/s`],
          ['CÒN CÁCH BÃI', d.x / RANGE, km(d.x)],
          ['LỰC ĐẨY', d.thrust / 7500, d.thrust > 0 ? `${vn(Math.round(d.thrust / 50) * 50)} N` : x.landed ? 'TẮT' : 'TẮT · RƠI NHẸ'],
          ['KHỐI LƯỢNG', d.m / 3670, `${vn(d.m)} kg`],
        ];
      } else if (seq === 'work') {
        const g = sampleG(x);
        rows = [
          ['ĐỘ SÂU KHOAN', x.depth / DRILL.depth, `${vn(x.depth * 100)} cm`],
          ['LẦN XÚC', x.scoopN / 8, `${x.scoopN}/8`],
          ['MẪU', g / 1935.3, x.sealed ? '1.935,3 g' : `≈${vn(g)} g`],
          ['HỘP MẪU', x.sealed ? 1 : 0, x.sealed ? 'ĐÃ NIÊM PHONG' : 'ĐANG MỞ'],
          ['KIM THIỀM', x.jinchan, x.jinchan > 0.99 ? 'ĐÃ CHỤP ẢNH' : x.jinchan > 0 ? 'ĐANG CHẠY' : 'GẮN TRÊN TÀU'],
          ['MẶT TRỜI', 0.4, 'CAO 37–46°'],
        ];
      } else if (seq === 'lift') {
        const a = x.asc;
        rows = [
          ['ĐỘ CAO', Math.min(1, a.h / 15000), km(a.h)],
          ['TỐC ĐỘ', a.v / 1817, `${vn(a.v)} m/s`],
          ['ĐỘNG CƠ', a.burning && x.t >= T.lift ? 1 : 0, x.t < T.lift ? 'CHỜ' : a.burning ? 'ĐANG ĐỐT' : 'ĐÃ TẮT'],
          ['THỜI GIAN ĐỐT', Math.min(1, Math.max(0, x.t - T.lift) / T.burn), `${vn(Math.min(T.burn, Math.max(0, x.t - T.lift)))} s`],
          ['KHỐI LƯỢNG', a.m / 700, `${vn(a.m)} kg`],
          ['QUỸ ĐẠO ĐÍCH', 0.5, '15 × 180 km'],
        ];
      } else if (seq === 'dock') {
        rows = [
          ['KHOẢNG CÁCH', Math.min(1, x.range / 50), x.range >= 10 ? `${vn(x.range)} m` : `${vn(x.range, 1)} m`],
          ['CÀNG KẸP', x.claws, x.claws >= 1 ? 'ĐÃ KHÓA' : x.claws > 0 ? 'ĐANG ÔM' : 'MỞ'],
          ['HỘP MẪU', x.transfer, x.transfer >= 1 ? 'TRONG KHOANG VỀ' : `NHỊP ${Math.floor(x.transfer * 4 + 1e-6)}/4`],
          ['QUỸ ĐẠO', 0.5, '≈190 km'],
          ['TỐC ĐỘ BAY', 0.8, '≈1,6 km/s'],
          ['TẦNG CẤT CÁNH', x.dropped ? 0 : 1, x.dropped ? 'ĐÃ THẢ' : 'ĐANG GHÉP'],
        ];
      } else {
        const e = x.ent;
        const sep = x.t < T.entry - 60;
        rows = sep
          ? [
              ['CÁCH MẶT ĐẤT', 0.9, '≈5.000 km'],
              ['KHOANG', 1, '≈330 kg'],
              ['MẪU', 1, '1.935,3 g'],
              ['ĐẾN KHÍ QUYỂN', Math.max(0, (T.entry - x.t) / 1140), mmss(Math.max(0, T.entry - x.t))],
              ['TÀU QUỸ ĐẠO', 0.6, 'RẼ RA'],
              ['DÙ', 0, 'CHƯA MỞ'],
            ]
          : [
              ['ĐỘ CAO', Math.min(1, e.h / 132000), km(e.h)],
              ['TỐC ĐỘ', e.v / V_ENTRY, e.v > 1000 ? `${vn(e.v / 1000, 2)} km/s` : `${vn(e.v)} m/s`],
              ['GIA TỐC HÃM', Math.min(1, e.g / 5), `${vn(e.g, 1)} g`],
              ['DÙ', x.main > 0 ? 1 : x.drogue > 0 ? 0.4 : 0, x.main > 0 ? 'DÙ CHÍNH ~50 M²' : x.drogue > 0 ? 'DÙ HÃM 2 M²' : 'CHƯA MỞ'],
              ['ĐẾN CHẠM ĐẤT', Math.max(0, (T.land - x.t) / 1560), mmss(Math.max(0, T.land - x.t))],
              ['ĐIỂM ĐÁP', 1, '42,3°B 111,4°Đ'],
            ];
      }
      dia.innerHTML = stepsDia(list, now, footN);
      tag02.innerHTML = {desc: 'HẠ CÁNH<span class="tag">MÔ HÌNH</span>', work: 'LẤY MẪU<span class="tag">02–03/06</span>', lift: 'CẤT CÁNH<span class="tag">03/06</span>', dock: 'GHÉP NỐI<span class="tag">06/06</span>', home: 'VỀ ĐẤT<span class="tag">MÔ HÌNH</span>'}[seq];
      const ck = seq;
      const c = CH[ck];
      const val = c.f(Math.max(c.R[0], Math.min(c.R[1], x.t)));
      const px = c.px(Math.max(c.R[0], Math.min(c.R[1], x.t)));
      tlTime.textContent = {
        desc: '01/06/2024 · BẬT MÁY 22:09 UTC Ở ~18 KM · LƠ LỬNG 100 M · CHẠM ĐẤT 22:23:16 UTC · LÒNG CHẢO APOLLO, MẶT SAU MẶT TRĂNG',
        work: '02–03/06/2024 · KHOAN 1,1 M · XÚC 8 LẦN · NIÊM PHONG 1.935,3 G · KIM THIỀM CHỤP ẢNH · CỜ SỢI ĐÁ BAZAN',
        lift: '03/06/2024 · CẤT CÁNH 23:38:10 UTC · LẦN ĐẦU TỪ MẶT SAU MẶT TRĂNG · ĐỐT ≈6 PHÚT LÊN QUỸ ĐẠO',
        dock: '06/06/2024 · KẸP 06:48 UTC · 3 CÀNG, 21 GIÂY · HỘP MẪU SANG KHOANG TRỞ VỀ LÚC 07:24 UTC',
        home: '25/06/2024 · TÁCH 05:22 · KHÍ QUYỂN 05:41 · NẢY MỘT LẦN · CHẠM ĐẤT 06:07 UTC · TỨ TỬ VƯƠNG, NỘI MÔNG',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 66).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[ck];
      chart.innerHTML = c.base + `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(val).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      {
        const cd = CARD[s.focus || 'all'];
        cardT.textContent = cd.t;
        cardD.textContent = cd.d;
        cardS.forEach((o, i) => {
          o.v.textContent = cd.s[i][0];
          o.n.textContent = cd.s[i][1];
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
      const k = xOf(seq, x.t);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      cap.textContent = s.caption?.text ?? '';
      cap.style.opacity = String(s.caption?.o ?? 0);
      note.textContent = !s.dark
        ? ''
        : s.display?.section && (seq === 'work' || seq === 'dock')
          ? seq === 'dock'
            ? 'CẮT DỌC QUA TẦNG CẤT CÁNH VÀ KHOANG TRỞ VỀ · CƠ CẤU CÓC: MINH HỌA'
            : 'CẮT DỌC QUA TRỤC MŨI KHOAN · KHỐI ĐẤT: MINH HỌA'
          : seq === 'dock'
            ? 'QUỸ ĐẠO MẶT TRĂNG ~190 KM · KHOẢNG CÁCH, TƯ THẾ, HƯỚNG MẶT TRỜI: MÔ HÌNH'
            : seq === 'home'
              ? 'LỚP PLASMA, MÀU DÙ: MINH HỌA · ĐƯỜNG BAY, GÓC VÀO: MÔ HÌNH'
              : 'MẶT SAU MẶT TRĂNG: TRÁI ĐẤT Ở DƯỚI ĐƯỜNG CHÂN TRỜI · ĐƯỜNG HẠ CÁNH, CHÙM LASER: MÔ HÌNH / MINH HỌA';
      let lh = '';
      let ch = '';
      for (const c2 of s.callouts) {
        if (c2.o < 0.02 || !c2.at) continue;
        const [ax, ay] = c2.at;
        const [lx, ly] = c2.label;
        const right = lx > ax;
        const exx = right ? lx - 6 : lx + c2.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${exx.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c2.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c2.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c2.o.toFixed(2)}"><b><i></i>${c2.name}</b><span>${c2.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
