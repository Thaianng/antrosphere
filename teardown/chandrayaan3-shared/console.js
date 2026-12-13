// The Chandrayaan-3 console at 1600 x 900, in Vietnamese (Chang'e 6's layout): header; 01 the clock (UTC, India, Vietnam),
// the phase and the steps with their sourced times; 02 the readouts with a chart; 03 the part card; 04 sequence; 05 parts;
// 06 views; 07 display; the timeline along the bottom; labels with leaders.
import {RANGE, stateAt, T, hms, vn, descentAt, traverseAt, chasteT, TRAVERSE} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', red: '#c8102e'};
export const PARTS = ['lander', 'rover', 'pm'];
export const PART_LABEL = {lander: 'VIKRAM', rover: 'PRAGYAN', pm: 'MÔ-ĐUN ĐẨY'};
export const VIEWS = ['hero', 'wide', 'top', 'under'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['sep', 'desc', 'ramp', 'drive', 'hop'];
export const SEQ_LABEL = {sep: 'TÁCH', desc: 'HẠ CÁNH', ramp: 'RA XE', drive: 'XE CHẠY', hop: 'NHẢY'};
export const RANGES = {sep: [T.sep - 6, T.sep + 70], desc: [T.pdi - 2, T.td + 30], ramp: [T.ramp - 20, T.rambha + 700], drive: [T.drive0, T.park + 3600], hop: [T.fold - 60, T.sunset + 7200]};

export const CARD = {
  all: {t: 'Chandrayaan-3, 2023', d: 'Tàu của Ấn Độ gồm mô-đun đẩy, tàu đổ bộ Vikram và xe tự hành Pragyan. Hạ cánh ở 69,37° Nam, gần cực nam Mặt Trăng hơn mọi tàu trước đó. Làm việc trọn một ngày Mặt Trăng (14 ngày Trái Đất): đo nhiệt đất, địa chấn, tìm ra lưu huỳnh.', s: [['3.900 kg', 'KHI PHÓNG'], ['69,37° N', 'VĨ ĐỘ ĐÁP'], ['~103 m', 'XE ĐÃ ĐI']]},
  lander: {t: 'Tàu đổ bộ Vikram', d: 'Hộp vuông 2 m bọc cách nhiệt vàng, tấm pin nghiêng ở các mặt bên. Bốn động cơ 800 N điều chỉnh được lực đẩy; bản này bỏ động cơ giữa, gia cố chân, thêm laser đo tốc độ sau lần rơi năm 2019. Mang ChaSTE, ILSA, RAMBHA và gương laser của NASA.', s: [['1.750 kg', 'CẢ XE'], ['4 × 800 N', 'ĐỘNG CƠ'], ['≤ 2 m/s', 'CHẠM ĐẤT']]},
  rover: {t: 'Xe tự hành Pragyan', d: 'Xe 6 bánh có hệ treo rocker-bogie, mỗi bánh một động cơ. Tấm pin dựng đứng vì Mặt Trời chỉ cao 8–19°. Hai camera dẫn đường; LIBS bắn laser vào đất để đọc thành phần, APXS hạ sát đất đo tia X. Chỉ liên lạc qua Vikram.', s: [['26 kg', 'KHỐI LƯỢNG'], ['1 cm/s', 'TỐC ĐỘ'], ['50 W', 'ĐIỆN']]},
  pm: {t: 'Mô-đun đẩy', d: 'Chiếc "xe kéo": nâng quỹ đạo 5 lần quanh Trái Đất, đốt 1.835 giây để vào quỹ đạo Mặt Trăng rồi thả Vikram. Mang máy SHAPE nhìn về Trái Đất như nhìn một hành tinh lạ. Phần nhiên liệu dư đưa nó quay về quỹ đạo Trái Đất.', s: [['2.145 kg', 'KHI PHÓNG'], ['1.696 kg', 'NHIÊN LIỆU'], ['758 W', 'ĐIỆN']]},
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
  // the badge: Vikram's box on 4 legs, the rover ramp down one side
  add(`<svg style="position:absolute;left:12px;top:20px" width="66" height="50" viewBox="0 0 66 50"><path d="M20 6 Q26 1 32 6 Z" fill="#fff"/><rect x="12" y="7" width="28" height="18" rx="2" fill="#fff"/><path d="M14 25 L5 44 M38 25 L47 44 M1 44 L9 44 M43 44 L51 44" stroke="#fff" stroke-width="2.2"/><path d="M40 24 L60 40" stroke="#fff" stroke-width="2.6"/><rect x="51" y="34" width="9" height="5" rx="1" fill="#fff" transform="rotate(38 55 36)"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:86px;top:34px;color:#fff;font-size:15px;font-weight:700;letter-spacing:2.2px">CH-3</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Chandrayaan-3 <span style="color:${C.or};font-weight:400">/</span> Gần cực nam Mặt Trăng</div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">ẤN ĐỘ (ISRO) · 14/07–04/09/2023 · MÔ-ĐUN ĐẨY + VIKRAM + PRAGYAN · STATIO SHIV SHAKTI</div>`);
  add(`<div class="sm" style="position:absolute;left:1000px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1226px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1290px;top:36px;color:${C.or};font-size:35px;font-weight:700;letter-spacing:-.8px;line-height:1">69,37°</div>`);
  add(`<div style="position:absolute;left:1478px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1490px;top:34px;line-height:14px;letter-spacing:2px">VĨ ĐỘ<br>NAM, GẦN<br>CỰC NHẤT</div>`);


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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.1px;font-size:8.2px">SỐ LIỆU: ISRO (BROCHURE LVM3-M4, TRANG NHIỆM VỤ, BÀI BÁO GNC), GCAT (MCDOWELL), LROC, NRSC · TRÁI ĐẤT: NASA BLUE MARBLE THÁNG 8 · ĐƯỜNG HẠ CÁNH, ĐƯỜNG XE, KÍCH THƯỚC CHI TIẾT: MÔ HÌNH</div>`);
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
    sep: [
      [['QUỸ ĐẠO ~153 × 163 KM', '16/08 · GẦN TRÒN, QUA HAI CỰC'], ['TÁCH', '17/08 07:45 UTC'], ['VIKRAM BAY MỘT MÌNH', 'HẠ QUỸ ĐẠO XUỐNG 25 × 134 KM']],
      (x) => (x.t < T.sep ? 0 : x.t < T.sep + 20 ? 1 : 2),
      ['GIỜ, QUỸ ĐẠO: ISRO, GCAT', 'TỐC ĐỘ RỜI XA, HƯỚNG MẶT TRỜI: MÔ HÌNH'],
    ],
    desc: [
      [['BẮT ĐẦU HẠ', '12:14:59 UTC · 30 KM · 1,68 KM/S'], ['HÃM THÔ', 'NẰM NGHIÊNG · 690 S → 7,4 KM'], ['GIỮ TƯ THẾ 10 S', 'ĐO ĐỘ CAO, ĐỊNH VỊ'], ['HÃM TINH', 'DỰNG ĐỨNG · ĐẾN 800 M'], ['TẮT 2 ĐỘNG CƠ', 'XUỐNG 150 M · LƠ LỬNG'], ['CHỌN CHỖ ĐÁP', 'XUỐNG 60 M · 10 M'], ['CHẠM ĐẤT', '12:33 UTC · 69,37° NAM 32,32° ĐÔNG']],
      (x) => Math.min(6, Math.floor(x.desc.phase)),
      ['MỐC 30 KM, 690 S, 800 M, 150 M: ISRO, BÀI BÁO GNC', 'ĐƯỜNG CONG GIỮA CÁC MỐC: MÔ HÌNH'],
    ],
    ramp: [
      [['DỐC MỞ RA', 'ĐÊM 23 → 24/08'], ['PRAGYAN LĂN XUỐNG', 'DỐC 2 ĐOẠN'], ['DỰNG TẤM PIN', 'ĐÓN MẶT TRỜI THẤP'], ['ChaSTE CẮM QUE ĐO', '24/08 · SÂU 10 CM'], ['ILSA · RAMBHA', '24/08 · ĐỊA CHẤN, PLASMA']],
      (x) => (x.ramp < 0.99 ? 0 : x.roverS < 2.3 ? 1 : x.t < T.chaste ? 2 : x.t < T.ilsa ? 3 : 4),
      ['NGÀY TỪNG VIỆC, 10 CM: ISRO', 'GIỜ TRONG NGÀY: MÔ HÌNH'],
    ],
    drive: [
      [['NGÀY ĐẦU', '~8 M'], ['GẶP HỐ 4 M', '27/08 · CÁCH 3 M · LÙI LẠI'], ['LIBS: CÓ LƯU HUỲNH', '28/08'], ['ĐỖ LẠI', '02/09 · ĐÃ ĐI ~103 M']],
      (x) => (x.t < T.crater - 3 * 3600 ? 0 : x.t < T.libs - 3600 ? 1 : x.t < T.park - 6 * 3600 ? 2 : 3),
      ['8 M, HỐ 4 M, LƯU HUỲNH, 103 M: ISRO', 'ĐƯỜNG XE, GIỜ TỪNG CHẶNG: MÔ HÌNH'],
    ],
    hop: [
      [['THU DỐC, ChaSTE, ILSA', '03/09'], ['NHẢY', 'LÊN ~40 CM · SANG 30–40 CM'], ['MỞ LẠI Ở CHỖ MỚI', 'ĐO TIẾP'], ['NGỦ', '04/09 02:30 UTC · MẶT TRỜI CAO 2,4°'], ['MẶT TRỜI LẶN', 'ĐÊM −120 °C · KHÔNG THỨC DẬY']],
      (x) => (x.t < T.hop - 5 ? 0 : x.t < T.hop + 10 ? 1 : x.t < T.sleep ? 2 : x.t < T.sunset - 600 ? 3 : 4),
      ['40 CM, 30–40 CM, GIỜ NGỦ: ISRO', 'THỜI LƯỢNG CÚ NHẢY, HƯỚNG NHẢY: MÔ HÌNH'],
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
    sep: chartOf(RANGES.sep, (c) => stateAt(c).sepDist, 6, [2, 4], [[T.sep, '07:45'], [T.sep + 60, '+60 S']], (v) => vn(v), true),
    desc: chartOf(RANGES.desc, (c) => descentAt(c).h / 1000, 30, [7.4, 30], [[T.pdi, '12:15'], [T.pdi + 690, '7,4 KM'], [T.td, '12:33']], (v) => vn(v, v % 1 ? 1 : 0), true),
    ramp: chartOf([0, 160], (z) => chasteT(z), 72, [-10, 70], [[0, '0'], [80, '80 MM'], [160, '160 MM']], (v) => vn(v), false),
    drive: chartOf(RANGES.drive, (c) => traverseAt(c), 110, [8, 103], [[T.drive0, '24/08'], [T.crater, '27/08'], [T.park, '31/08']], (v) => vn(v), true),
    hop: chartOf([T.hop - 2, T.hop + 7], (c) => stateAt(c).hopUp * 100, 45, [40], [[T.hop, 'BẬT MÁY'], [T.hop + 5, '+5 S']], (v) => vn(v), true),
  };
  const CHT = {sep: 'KHOẢNG CÁCH VIKRAM – MÔ-ĐUN ĐẨY · M (MÔ HÌNH)', desc: 'ĐỘ CAO · KM (MỐC ISRO, ĐƯỜNG CONG MÔ HÌNH)', ramp: 'NHIỆT ĐỘ THEO ĐỘ SÂU · °C (MÔ HÌNH TỪ ĐỒ THỊ 27/08)', drive: 'QUÃNG ĐƯỜNG XE ĐÃ ĐI · M', hop: 'ĐỘ CAO CÚ NHẢY · CM (MÔ HÌNH 5 S)'};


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
    sep: tickSet([[T.sep, 'TÁCH 07:45 UTC']], RANGES.sep),
    desc: tickSet([[T.pdi, 'BẮT ĐẦU 12:15'], [T.pdi + 690, 'HẾT HÃM THÔ'], [T.pdi + 875, '800 M'], [T.td, 'CHẠM 12:33']], RANGES.desc),
    ramp: tickSet([[T.ramp, 'DỐC MỞ'], [T.roll, 'XE LĂN'], [T.chaste, 'ChaSTE'], [T.ilsa, 'ILSA']], RANGES.ramp),
    drive: tickSet([[T.day1, '8 M'], [T.crater, 'HỐ 4 M'], [T.libs, 'LƯU HUỲNH'], [T.park, '~103 M']], RANGES.drive),
    hop: tickSet([[T.hop, 'NHẢY 03/09'], [T.sleep, 'NGỦ 04/09'], [T.sunset, 'LẶN']], RANGES.hop),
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
      clock.textContent = `${x.clock} UTC · ẤN ĐỘ ${hms(x.t + 5.5 * 3600).slice(0, 5)} · VIỆT NAM ${hms(x.t + 7 * 3600).slice(0, 5)}`;
      const [list, nowF, footN] = STEPS[seq];
      const now = nowF(x);
      phase.textContent = list[now][0];
      let rows;
      const sunEl = `${vn(x.sky.sunEl, 1)}°`;
      if (seq === 'sep') {
        rows = [
          ['QUỸ ĐẠO', 0.5, '≈153 × 163 km'],
          ['TỐC ĐỘ BAY', 0.8, '≈1,6 km/s'],
          ['VIKRAM', 1, '1.750 kg'],
          ['MÔ-ĐUN ĐẨY', 1, '2.145 kg lúc phóng'],
          ['ĐÃ TÁCH', x.separated ? 1 : 0, x.separated ? 'RỒI' : 'CHƯA'],
          ['CÁCH NHAU', Math.min(1, x.sepDist / 5.6), `${vn(x.sepDist, 1)} m`],
        ];
      } else if (seq === 'desc') {
        const d = x.desc;
        rows = [
          ['ĐỘ CAO', d.h / 30000, km(d.h, d.h >= 10000 ? 1 : 0)],
          ['TỐC ĐỘ NGANG', d.vh / 1680, `${vn(d.vh)} m/s`],
          ['TỐC ĐỘ RƠI', Math.min(1, -d.vv / 65), `${vn(Math.max(0, -d.vv), 1)} m/s`],
          ['CÒN CÁCH BÃI', d.x / RANGE, km(d.x)],
          ['ĐỘNG CƠ', d.thrust / 3120, d.engines ? `${d.engines} × · ${vn(Math.round(d.thrust / 10) * 10)} N` : x.landed ? 'TẮT' : 'CHƯA BẬT'],
          ['NGHIÊNG', d.pitch / 1.57, `${vn((d.pitch * 180) / Math.PI)}°`],
        ];
      } else if (seq === 'ramp') {
        rows = [
          ['DỐC', x.ramp, x.ramp > 0.99 ? 'ĐÃ HẠ' : x.ramp > 0 ? 'ĐANG MỞ' : 'GẬP'],
          ['PRAGYAN', Math.min(1, x.roverS / 2.33), x.roverS >= 2.33 ? 'TRÊN ĐẤT' : x.roverS > 0.5 ? 'TRÊN DỐC' : 'TRONG KHOANG'],
          ['TẤM PIN XE', x.roverPanel, x.roverPanel > 0.99 ? 'ĐÃ DỰNG' : 'GẬP'],
          ['QUE ChaSTE', x.probe / 0.1, `${vn(x.probe * 100, 1)} cm`],
          ['ILSA', x.ilsa, x.ilsa > 0.99 ? 'TRÊN ĐẤT' : 'TRÊN TÀU'],
          ['MẶT TRỜI', x.sky.sunEl / 20, `CAO ${sunEl}`],
        ];
      } else if (seq === 'drive') {
        rows = [
          ['ĐÃ ĐI', Math.min(1, x.traverse / TRAVERSE), `${vn(x.traverse, 1)} m`],
          ['TỐC ĐỘ', x.roverMoving ? 1 : 0, x.roverMoving ? '1 cm/s' : 'DỪNG'],
          ['LIBS', x.t >= T.libs ? 1 : 0, x.t >= T.libs ? 'CÓ LƯU HUỲNH' : 'CHƯA ĐO'],
          ['APXS', x.apxs, x.apxs > 0.5 ? 'ĐANG ĐO' : 'GẬP'],
          ['MẶT TRỜI', x.sky.sunEl / 20, `CAO ${sunEl}`],
          ['TRÁI ĐẤT', x.sky.earthEl / 20, `CAO ${vn(x.sky.earthEl)}° · TÂY BẮC`],
        ];
      } else {
        rows = [
          ['ĐỘ CAO NHẢY', x.hopUp / 0.4, `${vn(x.hopUp * 100)} cm`],
          ['ĐÃ DỜI', x.hopX / 0.35, `${vn(x.hopX * 100)} cm`],
          ['ĐỘNG CƠ', x.hopping ? 1 : 0, x.hopping ? 'ĐANG ĐẨY' : 'TẮT'],
          ['VIKRAM', x.asleep ? 0 : 1, x.asleep ? 'ĐANG NGỦ' : 'THỨC'],
          ['MẶT TRỜI', Math.max(0, x.sky.sunEl) / 20, x.sky.sunEl > 0 ? `CAO ${sunEl}` : 'ĐÃ LẶN'],
          ['ĐÊM', x.night ? 1 : 0, x.night ? '≈ −120 °C' : 'CHƯA'],
        ];
      }
      dia.innerHTML = stepsDia(list, now, footN);
      tag02.innerHTML = {sep: 'TÁCH<span class="tag">17/08</span>', desc: 'HẠ CÁNH<span class="tag">MÔ HÌNH</span>', ramp: 'RA XE<span class="tag">23–24/08</span>', drive: 'XE CHẠY<span class="tag">24/08–02/09</span>', hop: 'NHẢY · NGỦ<span class="tag">03–04/09</span>'}[seq];
      const ck = seq;
      const c = CH[ck];
      const xv = seq === 'ramp' ? 80 : x.t;
      const val = c.f(Math.max(c.R[0], Math.min(c.R[1], xv)));
      const px = c.px(Math.max(c.R[0], Math.min(c.R[1], xv)));
      tlTime.textContent = {
        sep: '17/08/2023 · 07:45 UTC · VIKRAM TÁCH KHỎI MÔ-ĐUN ĐẨY Ở QUỸ ĐẠO ~153 × 163 KM QUANH MẶT TRĂNG',
        desc: '23/08/2023 · 12:14:59 UTC TỪ 30 KM · HÃM THÔ 690 S · 800 M · 150 M · CHẠM ĐẤT 12:33 UTC (18:03 GIỜ ẤN ĐỘ)',
        ramp: '23–24/08/2023 · DỐC 2 ĐOẠN · PRAGYAN LĂN XUỐNG · ChaSTE SÂU 10 CM · ILSA · RAMBHA',
        drive: '24/08–02/09/2023 · 1 CM/S · HỐ 4 M NGÀY 27/08 · LƯU HUỲNH NGÀY 28/08 · TỔNG ~103 M',
        hop: '03/09/2023 NHẢY 40 CM · 04/09 02:30 UTC NGỦ · MẶT TRỜI LẶN ~16 UTC · KHÔNG THỨC DẬY NỮA',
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
        : s.display?.section && seq === 'ramp'
          ? 'CẮT DỌC QUA QUE ChaSTE · KHỐI ĐẤT, MÀU NHIỆT: MINH HỌA / MÔ HÌNH'
          : seq === 'sep'
            ? 'QUỸ ĐẠO MẶT TRĂNG ~155 KM · TỐC ĐỘ RỜI XA, HƯỚNG MẶT TRỜI: MÔ HÌNH'
            : 'GẦN CỰC NAM: MẶT TRỜI THẤP, BÓNG DÀI · ĐƯỜNG HẠ CÁNH, ĐƯỜNG XE, LUỒNG BỤI: MÔ HÌNH / MINH HỌA';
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
