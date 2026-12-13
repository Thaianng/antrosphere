// The Orion console at 1600 x 900, in Vietnamese (the Chang'e 6 layout): header; 01 the clock (UTC and Vietnam), the
// phase and the steps with their sourced times; 02 the readouts with a chart; 03 the part card; 04 sequence; 05 parts;
// 06 views; 07 display; the timeline along the bottom; labels with leaders.
import {ascentAt, earthDist, entryAt, hms, MAXD, mmss, orbitAt, stateAt, T, vn} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', red: '#c8102e'};
export const PARTS = ['cm', 'sm', 'las', 'icps'];
export const PART_LABEL = {cm: 'KHOANG', sm: 'DỊCH VỤ', las: 'THÁP', icps: 'TẦNG TRÊN'};
export const VIEWS = ['hero', 'wide', 'top', 'under'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['launch', 'tli', 'moon', 'home'];
export const SEQ_LABEL = {launch: 'PHÓNG', tli: 'RỜI QUỸ ĐẠO', moon: 'MẶT TRĂNG', home: 'VỀ ĐẤT'};
export const RANGES = {launch: [0, 560], tli: [1000, T.oSep + 200], moon: [T.opf - 3600, T.maxd + 3600], home: [T.sep - 10, T.splash + 400]};
const V_EI = 10990;

export const CARD = {
  all: {t: 'Orion, 2022', d: 'Tàu chở người mới của NASA, chuyến đầu bay không người. Khoang chỉ huy của Mỹ ngồi trên mô-đun dịch vụ do châu Âu làm. Bay 25,5 ngày: qua mặt sau Mặt Trăng ở độ cao 130 km, ra xa 432.210 km, rồi về Trái Đất bằng cú vào khí quyển kiểu "nảy".', s: [['32,6 t', 'KHI PHÓNG'], ['432.210', 'KM XA NHẤT'], ['25,5 ngày', 'CẢ CHUYẾN']]},
  cm: {t: 'Khoang chỉ huy', d: 'Hình nón Ø 5 m, chỗ cho 4 người. Đáy là tấm chắn nhiệt Avcoat ghép từ 186 khối, lưng phủ ~1.300 tấm ốp bạc. 12 động cơ nhỏ giữ tư thế khi vào khí quyển, 11 dù để hạ thủy, 5 túi khí giữ khoang đứng thẳng trên biển.', s: [['Ø 5,02 m', 'ĐƯỜNG KÍNH'], ['9,35 t', 'KHI PHÓNG'], ['4 người', 'TỪ ARTEMIS II']]},
  sm: {t: 'Mô-đun dịch vụ', d: 'Phần châu Âu (ESA, Airbus) cấp điện, nước, khí thở và lực đẩy; adapter của Mỹ nối nó với khoang. Động cơ chính OMS-E từng bay trên tàu con thoi, thêm 8 động cơ phụ, 24 động cơ RCS và 4 cánh pin mặt trời.', s: [['33', 'ĐỘNG CƠ'], ['19 m', 'SẢI CÁNH'], ['11 kW', 'ĐIỆN']]},
  las: {t: 'Tháp thoát hiểm', d: 'Cao 15,24 m, kèm vỏ che khoang. Khi có sự cố, động cơ thoát hiểm kéo khoang ra xa tên lửa trong vài giây. Chuyến này động cơ thoát hiểm và động cơ lái là đồ giả; chỉ động cơ tách tháp được đốt, ở phút thứ 3.', s: [['15,24 m', 'CAO'], ['7,6 t', 'KHỐI LƯỢNG'], ['178 kN', 'ĐỘNG CƠ TÁCH']]},
  icps: {t: 'Tầng trên ICPS', d: 'Tầng trên của tên lửa SLS, cải từ tầng hai Delta IV: một động cơ RL10B-2 đốt hydro và oxy lỏng. Đốt ~18 phút đẩy Orion ra khỏi quỹ đạo Trái Đất, rồi tách ra; vòng nối phía trên thả 10 vệ tinh nhỏ.', s: [['Ø 5,1 m', 'ĐƯỜNG KÍNH'], ['110 kN', 'RL10B-2'], ['~18 ph', 'ĐỐT TLI']]},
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
  // the badge: the crew module on the service module, two of the four wings out
  add(`<svg style="position:absolute;left:10px;top:18px" width="66" height="54" viewBox="0 0 66 54"><path d="M27 4 H39 L47 22 H19 Z" fill="#fff"/><rect x="21" y="24" width="24" height="14" rx="1.5" fill="#fff"/><path d="M30 38 L28 46 H38 L36 38 Z" fill="#fff"/><path d="M21 30 L3 40 M45 30 L63 40" stroke="#fff" stroke-width="5"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:80px;top:34px;color:#fff;font-size:15px;font-weight:700;letter-spacing:2.2px">ORION</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Orion <span style="color:${C.or};font-weight:400">/</span> Artemis I, vòng quanh Mặt Trăng</div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · ESA · 16/11–11/12/2022 · KHÔNG NGƯỜI LÁI · BAY THỬ TRƯỚC KHI CHỞ PHI HÀNH GIA</div>`);
  add(`<div class="sm" style="position:absolute;left:970px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1196px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1262px;top:38px;color:${C.or};font-size:30px;font-weight:700;letter-spacing:-.8px;line-height:1">432.210 km</div>`);
  add(`<div style="position:absolute;left:1478px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1490px;top:34px;line-height:14px;letter-spacing:2px">XA TRÁI ĐẤT<br>NHẤT CHO<br>TÀU CHỞ NGƯỜI</div>`);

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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.1px;font-size:8.2px">SỐ LIỆU: NASA (PRESS KIT, BLOG ARTEMIS I), ESA, AAS (VÀO KHÍ QUYỂN) · TRÁI ĐẤT: NASA BLUE MARBLE THÁNG 12, ĐÈN ĐÊM BLACK MARBLE · MẶT TRĂNG: NASA LRO · ĐƯỜNG BAY, TƯ THẾ: MÔ HÌNH</div>`);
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
    launch: [
      [['PHÓNG 06:47:44 UTC', 'BỆ 39B · KENNEDY · BAN ĐÊM'], ['TÁCH 2 TÊN LỬA ĐẨY', 'T+2:12'], ['BỎ 3 TẤM VỎ', 'T+3:11'], ['BỎ THÁP THOÁT HIỂM', 'T+3:16 · ~90 KM'], ['TẮT TẦNG LÕI', 'T+8:03 · ~157 KM'], ['TÁCH TẦNG LÕI', 'T+8:15']],
      (x) => (x.t < T.srb ? 0 : x.t < T.saj ? 1 : x.t < T.las ? 2 : x.t < T.meco ? 3 : x.t < T.coreSep ? 4 : 5),
      ['GIỜ CÁC MỐC: NASA PRESS KIT, BLOG ARTEMIS I', 'ĐỘ CAO, TỐC ĐỘ GIỮA CÁC MỐC: MÔ HÌNH'],
    ],
    tli: [
      [['MỞ CÁNH PIN', 'T+18:09 · ~12 PHÚT'], ['NÂNG QUỸ ĐẠO', 'T+52:56 · 185 × 1.805 KM'], ['ĐỐT TLI', 'T+1:29 · ~18 PHÚT · RL10'], ['10,1 KM/S', 'ĐỦ ĐỂ TỚI MẶT TRĂNG'], ['TÁCH KHỎI ICPS', 'T+1:57:36'], ['THẢ 10 VỆ TINH NHỎ', 'TỪ VÒNG NỐI CỦA ICPS']],
      (x) => (x.t < T.prm ? 0 : x.t < T.tli ? 1 : x.t < T.tli + T.tliDur ? 2 : x.t < T.oSep ? 3 : x.t < T.oSep + 3600 ? 4 : 5),
      ['GIỜ, 7,82 → 10,10 KM/S: NASA PRESS KIT', 'QUỸ ĐẠO GIỮA CÁC MỐC, BÓNG TRÁI ĐẤT: MÔ HÌNH'],
    ],
    moon: [
      [['ĐỐT OMS-E', '21/11 12:44 UTC · 2,5 PHÚT'], ['GẦN MẶT TRĂNG NHẤT', '12:57 · 130 KM · 2,28 KM/S'], ['VÀO QUỸ ĐẠO XA (DRO)', '25/11 21:52 UTC'], ['XA TRÁI ĐẤT NHẤT', '28/11 21:06 · 432.210 KM'], ['RỜI QUỸ ĐẠO XA', '01/12'], ['BAY QUA LẦN 2', '05/12 · ~128 KM']],
      (x) => (x.t < T.ca ? 0 : x.t < T.dro ? 1 : x.t < T.maxd - 60 ? 2 : 3),
      ['GIỜ, 130 KM, 432.210 KM: NASA', 'VỊ TRÍ, TƯ THẾ, HƯỚNG CHỤP: MÔ HÌNH'],
    ],
    home: [
      [['TÁCH MÔ-ĐUN DỊCH VỤ', '11/12 17:00:10 UTC'], ['VÀO KHÍ QUYỂN', '17:20:14 · 121,9 KM · 10,99 KM/S'], ['NẢY LÊN 87,6 KM', 'RỒI LAO XUỐNG LẦN 2'], ['BỎ NẮP · 2 DÙ HÃM', 'Ở 6,8 KM'], ['3 DÙ CHÍNH', 'Ở 1,9 KM · Ø 35 M'], ['HẠ THỦY ~17:40 UTC', '7,6 M/S · NGOÀI KHƠI BAJA']],
      (x) => (x.t < T.ei ? 0 : x.t < T.ei + 300 ? 1 : x.t < T.fbc ? 2 : x.t < T.main ? 3 : x.t < T.splash ? 4 : 5),
      ['GIỜ, ĐỘ CAO, TỐC ĐỘ: NASA, AAS (SỐ LIỆU BAY)', 'ĐƯỜNG CONG GIỮA CÁC ĐIỂM: MÔ HÌNH'],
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
    launch: chartOf(RANGES.launch, (c) => ascentAt(c).h / 1000, 180, [90, 157], [[T.las, 'THÁP'], [T.meco, 'TẮT LÕI']], (v) => vn(v), true),
    tli: chartOf(RANGES.tli, (c) => orbitAt(c).v / 1000, 11, [7.82, 10.1], [[T.wings, 'CÁNH'], [T.tli, 'TLI'], [T.oSep, 'TÁCH']], (v) => vn(v, 1), true),
    moon: chartOf([T.oSep, T.ei], (c) => earthDist(c) / 1e6, 460, [384, 432], [[T.ca, '21/11'], [T.maxd, '28/11'], [T.rpf, '05/12']], (v) => vn(v), true),
    home: chartOf([T.ei - 20, T.splash], (c) => entryAt(c - T.ei).h / 1000, 130, [60.4, 87.6], [[T.ei, '17:20'], [T.ei + 400, 'NẢY'], [T.splash, '17:40']], (v) => vn(v, 1), true),
  };
  const CHT = {launch: 'ĐỘ CAO · KM (MÔ HÌNH QUA CÁC MỐC)', tli: 'TỐC ĐỘ · KM/S (MÔ HÌNH)', moon: 'CÁCH TRÁI ĐẤT · NGHÌN KM (MÔ HÌNH)', home: 'ĐỘ CAO · KM · CÚ NẢY (SỐ LIỆU BAY, AAS)'};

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
    launch: tickSet([[T.srb, 'TÊN LỬA ĐẨY'], [T.las, 'BỎ THÁP 3:16'], [T.meco, 'TẮT LÕI 8:03']], RANGES.launch),
    tli: tickSet([[T.wings, 'MỞ CÁNH'], [T.prm, 'NÂNG QUỸ ĐẠO'], [T.tli, 'TLI 1:29'], [T.oSep, 'TÁCH 1:57']], RANGES.tli),
    moon: tickSet([[T.opf, 'OMS-E 21/11'], [T.dro, 'DRO 25/11'], [T.maxd, 'XA NHẤT 28/11']], RANGES.moon),
    home: tickSet([[T.sep, 'TÁCH 17:00'], [T.ei, 'KHÍ QUYỂN 17:20'], [T.main, 'DÙ CHÍNH'], [T.splash, 'HẠ THỦY 17:40']], RANGES.home),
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
      const g = s.geom ?? {};
      ui.classList.toggle('dark', !!s.dark);
      hdr.style.opacity = s.dark ? '1' : '0';
      foot.style.opacity = s.dark ? '1' : '0';
      date.textContent = x.date;
      clock.textContent = `${x.clock} UTC · GIỜ VIỆT NAM ${hms(x.t + 7 * 3600).slice(0, 5)}`;
      const [list, nowF, footN] = STEPS[seq];
      const now = nowF(x);
      phase.textContent = list[now][0];
      let rows;
      if (seq === 'launch') {
        const a = x.asc;
        rows = [
          ['ĐỘ CAO', a.h / 160000, km(a.h)],
          ['TỐC ĐỘ', a.v / 7800, `${vn(a.v / 1000, 2)} km/s`],
          ['TẦNG LÕI', x.coreOff ? 0 : 1, x.coreSep ? 'ĐÃ TÁCH' : x.coreOff ? 'ĐÃ TẮT' : 'ĐANG ĐỐT'],
          ['3 TẤM VỎ', x.t < T.saj ? 1 : 0, x.t < T.saj ? 'ĐANG ÔM' : 'ĐÃ BỎ'],
          ['THÁP THOÁT HIỂM', x.t < T.las ? 1 : 0, x.t < T.las ? 'TRÊN ĐẦU' : 'ĐÃ BAY ĐI'],
          ['ORION', x.t < T.saj ? 1 : x.t < T.las ? 0.96 : 0.73, x.t < T.saj ? '32.650 kg' : x.t < T.las ? '31.350 kg' : '23.750 kg'],
        ];
      } else if (seq === 'tli') {
        const o = x.orb;
        rows = [
          ['ĐỘ CAO', Math.min(1, o.h / 3000000), km(o.h, 0)],
          ['TỐC ĐỘ', o.v / 10100, `${vn(o.v / 1000, 2)} km/s`],
          ['CÁNH PIN', x.wings, x.wings >= 1 ? 'ĐÃ MỞ HẾT' : x.wings > 0 ? `ĐANG MỞ ${Math.round(x.wings * 100)}%` : 'GẬP'],
          ['RL10B-2', x.tliBurn ? 1 : 0, x.tliBurn ? 'ĐANG ĐỐT' : x.t < T.tli ? 'CHỜ' : 'ĐÃ TẮT'],
          ['ÁNH SÁNG', g.dark ? 0 : 1, g.dark ? 'BÓNG TỐI' : 'NẮNG'],
          ['ICPS', x.oSep ? 0 : 1, x.oSep ? `ĐÃ TÁCH · ${vn(x.oSepDist)} m` : 'ĐANG NỐI'],
        ];
      } else if (seq === 'moon') {
        if (g.deep) {
          rows = [
            ['CÁCH TRÁI ĐẤT', 1, `${vn(MAXD / 1000)} km`],
            ['CÁCH MẶT TRĂNG', g.deep.dMoon / 1e8, `≈${vn(Math.round(g.deep.dMoon / 1e6) * 1000)} km`],
            ['NGÀY BAY', 0.5, `${Math.floor(x.t / 86400)} ngày ${Math.floor((x.t % 86400) / 3600)} giờ`],
            ['GÓC TRĂNG–ĐẤT', 0.3, `≈${vn(g.deep.angle, 1)}°`],
            ['QUỸ ĐẠO', 0.6, 'DRO'],
            ['CÁNH PIN', 1, '11 kW'],
          ];
        } else {
          const f = x.flyby;
          rows = [
            ['CÁCH MẶT TRĂNG', Math.min(1, f.h / 2000000), km(f.h, 0)],
            ['TỐC ĐỘ', 0.6, `${vn(f.v / 1000, 2)} km/s`],
            ['OMS-E', x.oms ? 1 : 0, x.oms ? `ĐỐT · ${vn(Math.min(T.opfDur, x.t - T.opf))} s` : x.t < T.opf ? 'CHỜ' : 'ĐÃ TẮT'],
            ['CÁCH TRÁI ĐẤT', x.earthD / MAXD, `≈${vn(Math.round(x.earthD / 1e6) * 1000)} km`],
            ['TRÁI ĐẤT', 0, 'BỊ CHE KHUẤT'],
            ['NGÀY BAY', 0.2, `${Math.floor(x.t / 86400)} ngày ${Math.floor((x.t % 86400) / 3600)} giờ`],
          ];
        }
      } else {
        const e = x.ent;
        const sep = x.t < T.ei - 60;
        rows = sep
          ? [
              ['CÁCH MẶT ĐẤT', 0.9, '≈5.500 km'],
              ['ĐẾN KHÍ QUYỂN', Math.max(0, (T.ei - x.t) / 1204), mmss(Math.max(0, T.ei - x.t))],
              ['MÔ-ĐUN DỊCH VỤ', x.cmSep ? 0 : 1, x.cmSep ? 'ĐÃ TÁCH' : 'ĐANG NỐI'],
              ['KHOANG CHỈ HUY', 1, 'BAY RIÊNG'],
              ['VĨ ĐỘ ĐIỂM VÀO', 1, '25,83° NAM'],
              ['DÙ', 0, 'CHƯA MỞ'],
            ]
          : [
              ['ĐỘ CAO', Math.min(1, e.h / 122000), km(e.h)],
              ['TỐC ĐỘ', e.v / V_EI, e.v > 1000 ? `${vn(e.v / 1000, 2)} km/s` : `${vn(e.v, e.v < 20 ? 1 : 0)} m/s`],
              ['GIA TỐC HÃM', Math.min(1, e.g / 5), `${vn(e.g, 1)} g`],
              ['DÒNG NHIỆT (MH)', Math.min(1, x.heat / 100), `${vn(x.heat)} W/cm²`],
              ['DÙ', x.main > 0 ? 1 : x.drogue > 0 ? 0.4 : 0, x.main > 0 ? '3 DÙ CHÍNH Ø 35 M' : x.drogue > 0 ? '2 DÙ HÃM Ø 7 M' : 'CHƯA MỞ'],
              ['ĐẾN HẠ THỦY', Math.max(0, (T.splash - x.t) / 1205), x.splashed ? 'ĐÃ HẠ THỦY' : mmss(Math.max(0, T.splash - x.t))],
            ];
      }
      dia.innerHTML = stepsDia(list, now, footN);
      tag02.innerHTML = {launch: 'PHÓNG<span class="tag">16/11</span>', tli: 'RỜI QUỸ ĐẠO<span class="tag">16/11</span>', moon: 'MẶT TRĂNG<span class="tag">21–28/11</span>', home: 'VỀ ĐẤT<span class="tag">11/12</span>'}[seq];
      const c = CH[seq];
      const val = c.f(Math.max(c.R[0], Math.min(c.R[1], x.t)));
      const px = c.px(Math.max(c.R[0], Math.min(c.R[1], x.t)));
      tlTime.textContent = {
        launch: '16/11/2022 · PHÓNG 06:47:44 UTC TỪ BỆ 39B · BỎ VỎ T+3:11 · BỎ THÁP T+3:16 · TẮT TẦNG LÕI T+8:03',
        tli: '16/11/2022 · MỞ CÁNH T+18:09 · TLI T+1:29 ĐỐT ~18 PHÚT · TÁCH ICPS T+1:57:36',
        moon: '21/11 BAY QUA MẶT SAU, 130 KM · 25/11 VÀO DRO · 28/11 XA NHẤT 432.210 KM',
        home: '11/12/2022 · TÁCH 17:00 · KHÍ QUYỂN 17:20:14 · NẢY 87,6 KM · HẠ THỦY ~17:40 UTC NGOÀI KHƠI BAJA CALIFORNIA',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 66).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[seq];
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
        : seq === 'launch'
          ? 'BAN ĐÊM: ÁNH TRĂNG VỚI PHƠI SÁNG DÀI, LUỒNG LỬA: MINH HỌA · ĐÈN THÀNH PHỐ: NASA BLACK MARBLE'
          : seq === 'tli'
            ? g.dark
              ? 'TRONG BÓNG TRÁI ĐẤT: ÁNH TRĂNG VỚI PHƠI SÁNG DÀI, LỬA RL10: MINH HỌA'
              : 'VỊ TRÍ TRÊN QUỸ ĐẠO, TƯ THẾ, KHOẢNG CÁCH TÁCH: MÔ HÌNH'
            : seq === 'moon'
              ? g.deep
                ? 'MẶT TRĂNG, TRÁI ĐẤT, MẶT TRỜI: HƯỚNG TÍNH THEO 28/11 · VỊ TRÍ CAMERA: MÔ HÌNH'
                : 'MẶT SAU MẶT TRĂNG: ẢNH NASA LRO + HỐ MÔ HÌNH · HƯỚNG MẶT TRỜI TÍNH THEO 21/11'
              : 'LỚP PLASMA, SÓNG BIỂN: MINH HỌA · ĐƯỜNG BAY: MÔ HÌNH THEO SỐ LIỆU BAY';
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
