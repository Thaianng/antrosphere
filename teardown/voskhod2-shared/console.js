// The Voskhod 2 console at 1600 x 900, in Vietnamese (Apollo-Soyuz's layout): header; 01 the clock, the phase and a
// diagram per sequence (the steps with their sourced times; outside, the ground track from the orbit model); 02 the
// readouts with a chart; 03 the part card; 04 sequence; 05 parts; 06 views; 07 display; the timeline along the bottom;
// labels with leaders.
import {A, LAND, PLAN, RE, stateAt, SUIT, T, TETHER, hms, mmss, vn, ground} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', red: '#c8102e', o2: '#4f8fe0', n2: '#9aa5ae'};
export const PARTS = ['sa', 'airlock', 'suit', 'retro', 'pa'];
export const PART_LABEL = {sa: 'KHOANG HẠ CÁNH', airlock: 'BUỒNG KHÍ', suit: 'BỘ ĐỒ', retro: 'HÃM DỰ PHÒNG', pa: 'KHOANG MÁY'};
export const VIEWS = ['hero', 'wide', 'top', 'under'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['deploy', 'eva', 'back', 'jett', 'home'];
export const SEQ_LABEL = {deploy: 'BUNG RA', eva: 'RA NGOÀI', back: 'TRỞ VÀO', jett: 'THÁO BỎ', home: 'VỀ ĐẤT'};
export const RANGES = {deploy: [T.inflate0 - 40, T.inflate1 + 40], eva: [T.enter - 40, T.back + 2], back: [T.back + 2, T.innerOpen + 40], jett: [T.jett - 3, T.jett + 40], home: [T.retroPlan - 12, T.retro + T.retroDur + 10]};

export const CARD = {
  all: {t: 'Voskhod-2, 1965', d: 'Tàu Vostok một chỗ được cải thành tàu hai người: bỏ ghế phóng, hai ghế xoay ngang, thêm buồng khí bơm hơi Volga ở cửa và một động cơ hãm dự phòng trên đỉnh. Ngày 18/3/1965, Alexei Leonov là người đầu tiên ra ngoài con tàu trong vũ trụ.', s: [['5.682 kg', 'KHI PHÓNG'], ['12:09', 'BÊN NGOÀI'], ['26 h 02', 'CHUYẾN BAY']]},
  sa: {t: 'Khoang hạ cánh', d: 'Quả cầu đường kính 2,3 m của Vostok. Ghế phóng bị bỏ để đủ chỗ cho hai người mặc đồ Berkut, hai ghế xoay 90° so với bảng điều khiển. Cửa chuyển đường kính 0,65 m mở vào buồng khí, nắp mở vào trong và chiếm gần một phần ba thể tích khoang.', s: [['2,3 m', 'ĐƯỜNG KÍNH'], ['2', 'NGƯỜI'], ['0,65 m', 'CỬA CHUYỂN']]},
  airlock: {t: 'Buồng khí Volga', d: 'Ống vải hai lớp, cứng lên nhờ 36 ống hơi chia 3 nhóm (hai nhóm là đủ) bơm đến 0,65 atm. Khi phóng gấp lại chỉ dài 0,74 m. Vòng trên có cửa ngoài 0,7 m, tay vịn, đèn, máy quay. Sau chuyến đi bộ, cả buồng khí bị tháo bỏ, chỉ vành gắn ở lại.', s: [['2,5 m', 'DÀI'], ['1,0 m', 'LÒNG ỐNG'], ['250 kg', 'KHỐI LƯỢNG']]},
  suit: {t: 'Bộ đồ Berkut', d: 'Bộ đồ áp suất có lớp phủ trắng, bình dưỡng khí KP-55 đeo trên lưng, sợi dây 5,35 m mang cáp thép, điện thoại và đo đạc. Áp suất 0,40 atm; trong chân không bộ đồ phồng cứng, Leonov phải xả xuống 0,27 atm mới chui vào lại được.', s: [['0,40 atm', 'BÌNH THƯỜNG'], ['0,27 atm', 'SAU KHI XẢ'], ['5,35 m', 'DÂY NỐI']]},
  retro: {t: 'Động cơ hãm dự phòng', d: 'Phương án dự phòng cho động cơ hãm chính TDU-1: một động cơ nhiên liệu rắn 143–145 kg đặt trên đỉnh khoang hạ cánh. Ngày 19/3 nó không phải dùng: TDU-1 vẫn đốt bình thường, chỉ chậm 46 giây vì hai phi hành gia phải tự định hướng tàu rồi về ghế.', s: [['143 kg', 'KHỐI LƯỢNG'], ['0,6 m', 'DÀI'], ['0', 'LẦN DÙNG']]},
  pa: {t: 'Khoang máy', d: 'Khoang của Vostok: động cơ hãm TDU-1 15,83 kN, bình khí nén, pin, các động cơ tư thế. Ngày 19/3 cáp nối nó với khoang hạ cánh không đứt: hai khoang kéo nhau xuống tới độ cao khoảng 100 km, đến khi nhiệt làm cáp cháy đứt.', s: [['15,83 kN', 'TDU-1'], ['46 s', 'CHẬM'], ['≈100 km', 'CÁP ĐỨT']]},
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
const llText = (g) => (g ? `${vn(Math.abs(g.lat), 1)}°${g.lat >= 0 ? 'B' : 'N'} ${vn(Math.abs(g.lon), 1)}°${g.lon >= 0 ? 'Đ' : 'T'}` : '');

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
  // the badge: the sphere, the airlock tube and a figure on a line
  add(`<svg style="position:absolute;left:12px;top:22px" width="66" height="46" viewBox="0 0 66 46"><circle cx="16" cy="28" r="12" fill="#fff"/><path d="M22 18 L38 8 L43 16 L27 26 Z" fill="#fff"/><path d="M41 11 Q50 4 56 14" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="57" cy="16" r="3.2" fill="#fff"/><path d="M57 19 L57 28 M53 23 L61 23 M57 28 L54 34 M57 28 L60 34" stroke="#fff" stroke-width="2"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:84px;top:34px;color:#fff;font-size:16px;font-weight:700;letter-spacing:2.6px">3KD</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Voskhod-2 <span style="color:${C.or};font-weight:400">/</span> Leonov</div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">LIÊN XÔ · 18–19/03/1965 · BELYAEV · LEONOV · CHUYẾN ĐI BỘ ĐẦU TIÊN NGOÀI KHÔNG GIAN</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1372px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">12:09</div>`);
  add(`<div style="position:absolute;left:1498px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1510px;top:34px;line-height:14px;letter-spacing:2px">PHÚT<br>BÊN<br>NGOÀI</div>`);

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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.2px;font-size:8.4px">SỐ LIỆU: GCTC 2025, SIDDIQI (NASA SP-4408), HALL & SHAYLER, RUSSIANSPACEWEB · TRÁI ĐẤT: NASA BLUE MARBLE THÁNG 3 · QUỸ ĐẠO, TƯ THẾ TÀU, ĐƯỜNG ĐI CỦA LEONOV: MÔ HÌNH</div>`);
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

  // ------------------------------------------------------------ 01 diagrams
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
    deploy: [[['GẤP TRÊN CỬA KHI PHÓNG', 'DÀI 0,74 M · DƯỚI CHÓP MŨI TÊN LỬA'], ['BƠM 36 ỐNG HƠI', '3 NHÓM · 0,65 ATM'], ['ỐNG DÀI 2,5 M', 'XONG SAU 7 PHÚT'], ['SẴN SÀNG', 'BELYAEV ĐIỀU KHIỂN TỪ TRONG KHOANG']], (x) => (x.airlock <= 0 ? 0 : x.airlock < 0.5 ? 1 : x.airlock < 1 ? 2 : 3), ['7 PHÚT, 0,65 ATM: HALL & SHAYLER, RSW', 'GIỜ BƠM TRONG VÒNG 1: KHÔNG RÕ (MÔ HÌNH)']],
    eva: [[['VÀO BUỒNG KHÍ', 'BÌNH KP-55 TRÊN LƯNG · CỬA TRONG ĐÓNG'], ['XẢ HẾT KHÍ', 'XONG 08:28:13 UTC'], ['MỞ CỬA NGOÀI', '08:32:54'], ['RA NGOÀI', '08:34:51 · TRÊN BIỂN ĐEN'], ['5 LẦN RA XA', 'DÂY 5,35 M · LẦN ĐẦU ≈1 M'], ['XẢ ÁP BỘ ĐỒ', '0,40 → 0,27 ATM'], ['VÀO LẠI BẰNG ĐẦU', '08:47:00 · SAU 12 PH 09 S']], (x) => (x.t < T.innerShut ? 0 : x.t < T.dep1 ? 1 : x.t < T.hatchOpen ? 2 : x.t < T.out + 15 ? 3 : x.t < T.bleed0 ? 4 : x.t < T.back ? 5 : 6), ['GIỜ: GCTC 2025, SIDDIQI · GIỜ VÀO, NHỊP 5 LẦN: MÔ HÌNH']],
    back: [[['VÀO BẰNG ĐẦU', '08:47:00 · NGƯỢC QUY TRÌNH'], ['GẬP NGƯỜI QUAY ĐẦU', 'ỐNG RỘNG 1,0 M'], ['ĐÓNG CỬA NGOÀI', '08:48:34'], ['BƠM KHÍ TRỞ LẠI', '08:51:54 · 23 PH 41 S CHÂN KHÔNG'], ['VÀO KHOANG BẰNG CHÂN', 'THÂN NHIỆT +1,8 °C · MẠCH 143']], (x) => (x.t < T.back + 25 ? 0 : x.t < T.hatchShut - 10 ? 1 : x.t < T.rep0 ? 2 : x.t < T.innerOpen - 30 ? 3 : 4), ['GIỜ: BÁO CÁO 1965 QUA RU.WIKIPEDIA, GCTC']],
    jett: [[['THÁO BUỒNG KHÍ', 'GIỜ: KHÔNG CÔNG BỐ'], ['TÀU BẮT ĐẦU QUAY', '1 VÒNG / 20–22 S'], ['OXY TRONG KHOANG TĂNG', '920 MM HG SAU ≈7 GIỜ'], ['CẢM BIẾN MẶT TRỜI HỎNG', 'NGHI DO LÚC THÁO BUỒNG KHÍ']], (x) => (x.jett <= 0 ? 0 : 1), ['TỐC ĐỘ QUAY: BIÊN BẢN ỦY BAN NHÀ NƯỚC', 'HƯỚNG TRỤC QUAY, TỐC ĐỘ BUỒNG KHÍ: MÔ HÌNH']],
    home: [[['VÒNG 17: TỰ ĐỘNG HỎNG', 'CẢM BIẾN HƯỚNG MẶT TRỜI'], ['ĐỊNH HƯỚNG BẰNG TAY', 'BELYAEV NHÌN QUA CỬA SỔ VZOR'], ['VỀ GHẾ: CHẬM 46 S', 'TRỌNG TÂM PHẢI ĐÚNG'], ['TDU-1 ĐỐT', '≈08:36:30 UTC · VÒNG 18'], ['CÁP CHƯA ĐỨT', 'HAI KHOANG KÉO NHAU TỚI ≈100 KM'], ['CHẠM ĐẤT 09:02:17', '59°34′ B 55°30′ Đ · RỪNG PERM']], (x) => (x.t < T.retroPlan - 6 ? 1 : x.t < T.retro ? 2 : x.t < T.retro + T.retroDur ? 3 : 4), ['GIỜ: RSW, SIDDIQI · THỜI GIAN ĐỐT ≈40 S: ƯỚC TÍNH']],
  };
  // the ground track under the EVA (orbit model), equirectangular 20..165 E, 15..70 N, with named places
  const TRK = {lon0: 18, lon1: 165, lat0: 12, lat1: 72, w: 254, h: 150};
  const tx = (lon) => ((lon - TRK.lon0) / (TRK.lon1 - TRK.lon0)) * TRK.w;
  const ty = (lat) => 16 + ((TRK.lat1 - lat) / (TRK.lat1 - TRK.lat0)) * TRK.h;
  const trackPts = [];
  for (let t = T.dep1; t <= T.rep0 + 120; t += 20) {
    const g = ground(t);
    trackPts.push([t, tx(g.lon), ty(g.lat)]);
  }
  const PLACES = [[31.2, 30.0, 'AI CẬP'], [34.0, 43.2, 'BIỂN ĐEN'], [59.5, 58.0, 'URAL'], [87.0, 63.0, 'YENISEI'], [118.0, 64.5, 'YAKUTIA']];
  const trackDia = (x) => {
    let h = '';
    for (const lon of [30, 60, 90, 120, 150]) h += `<line x1="${tx(lon).toFixed(1)}" x2="${tx(lon).toFixed(1)}" y1="16" y2="${16 + TRK.h}" stroke="${C.line}"/>` + T8(tx(lon), 176, `${lon}°Đ`, C.mute, 6.2, 'middle');
    for (const lat of [20, 40, 60]) h += `<line x1="0" x2="${TRK.w}" y1="${ty(lat).toFixed(1)}" y2="${ty(lat).toFixed(1)}" stroke="${C.line}"/>` + T8(TRK.w, ty(lat) - 2, `${lat}°B`, C.mute, 6.2, 'end');
    let d = '';
    let dOut = '';
    for (const [t, px, py] of trackPts) {
      d += `${d ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
      if (t >= T.out && t <= T.back) dOut += `${dOut ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    h += `<path d="${d}" fill="none" stroke="${C.mute}" stroke-width="1" stroke-dasharray="3 2"/>`;
    h += `<path d="${dOut}" fill="none" stroke="${C.or}" stroke-width="2"/>`;
    for (const [lon, lat, n] of PLACES) h += `<circle cx="${tx(lon).toFixed(1)}" cy="${ty(lat).toFixed(1)}" r="1.6" fill="${C.ink}"/>` + T8(tx(lon) + 3, ty(lat) + 9, n, C.ink, 6.4, 'start', 700);
    const g = x.ground;
    h += `<circle cx="${tx(g.lon).toFixed(1)}" cy="${ty(g.lat).toFixed(1)}" r="4.2" fill="${C.or}" stroke="#fff" stroke-width="1.2"/>`;
    h += T8(0, 9, 'ĐƯỜNG BAY BÊN DƯỚI · CAM = LÚC LEONOV Ở NGOÀI', C.ink, 6.6, 'start', 700);
    h += T8(0, 186, 'QUỸ ĐẠO 173 × 498 KM: MÔ HÌNH, KHỚP CÁC ĐIỂM TƯ LIỆU NÊU', C.mute, 6.0);
    return h;
  };

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 26, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v, fill = false) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s), PC.y0 + 12, t, C.mute, 7.5, 'middle');
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 200;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    if (fill) b += `<path d="${d}L${PC.x1} ${PC.y0}L${PC.x0} ${PC.y0}Z" fill="${C.ink}" opacity=".06"/>`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  const CH = {
    deploy: chartOf(RANGES.deploy, (c) => stateAt(c).len, 2.6, [0.74, 2.5], [[T.inflate0, 'BƠM'], [T.inflate1, '+7 PH']], (v) => vn(v, 1), true),
    pAir: chartOf([T.enter - 40, T.out], (c) => stateAt(c).pAir, 800, [760], [[T.dep0, 'XẢ'], [T.dep1, '08:28'], [T.hatchOpen, 'MỞ CỬA']], (v) => `${v}`, true),
    eva: chartOf([T.out - 20, T.back + 2], (c) => stateAt(c).reach, 6, [1, TETHER], [[T.out, '08:34:51'], [T.back, '08:47:00']], (v) => vn(v, v < 2 ? 0 : 2), true),
    back: chartOf(RANGES.back, (c) => stateAt(c).pAir, 800, [760], [[T.hatchShut, 'ĐÓNG'], [T.rep0, '08:51:54']], (v) => `${v}`, true),
    jett: chartOf(RANGES.jett, (c) => Math.max(0, c - T.jett) * 0.32, 14, [5, 10], [[T.jett, 'THÁO'], [T.jett + 21, '+21 S']], (v) => `${v}`, false),
    home: chartOf(RANGES.home, (c) => stateAt(c).dv, 130, [50, 100], [[T.retroPlan, 'KẾ HOẠCH'], [T.retro, '+46 S']], (v) => `${v}`, true),
  };
  const CHT = {deploy: 'ĐỘ DÀI BUỒNG KHÍ · M', pAir: 'ÁP BUỒNG KHÍ · MM HG (MÔ HÌNH)', eva: 'LEONOV CÁCH CỬA · M (MÔ HÌNH)', back: 'ÁP SUẤT BUỒNG KHÍ · MM HG', jett: 'BUỒNG KHÍ RỜI XA · M (MÔ HÌNH)', home: 'ĐÃ HÃM · M/S (ƯỚC TÍNH)'};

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
    deploy: tickSet([[T.inflate0, 'BƠM'], [T.inflate1, 'ĐỦ 2,5 M']], RANGES.deploy),
    eva: tickSet([[T.dep1, 'HẾT KHÍ 08:28:13'], [T.hatchOpen, 'MỞ CỬA'], [T.out, 'RA 08:34:51'], [T.back, 'VÀO 08:47:00']], RANGES.eva),
    back: tickSet([[T.hatchShut, 'ĐÓNG CỬA 08:48:34'], [T.rep0, 'BƠM KHÍ 08:51:54']], RANGES.back),
    jett: tickSet([[T.jett, 'THÁO BỎ'], [T.jett + 21, '1 VÒNG']], RANGES.jett),
    home: tickSet([[T.retroPlan, 'KẾ HOẠCH 08:35:44'], [T.retro, 'ĐỐT ≈08:36:30'], [T.retro + T.retroDur, 'TẮT']], RANGES.home),
  };
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = RANGES[seq];
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);
  const speedOf = (alt) => Math.sqrt(398600.4418e9 * (2 / (RE + alt) - 1 / A));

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
      const g = x.ground;
      const where = llText(g);
      const alt = `${vn(g.alt / 1000)} km`;
      const v = `${vn(speedOf(g.alt) / 1000, 2)} km/s`;
      clock.textContent = `${x.clock} UTC · GIỜ MATXCƠVA ${hms(x.t + 3 * 3600).slice(0, 5)}`;
      const [list, nowF, footN] = STEPS[seq];
      const now = nowF(x);
      phase.textContent = list[now][0];
      let rows;
      let ck = seq;
      if (seq === 'deploy') {
        rows = [
          ['ĐỘ DÀI', (x.len - 0.74) / 1.76, `${vn(x.len, 2)} m`],
          ['ỐNG HƠI', x.airlock, `${Math.round(36 * Math.min(1, x.airlock * 1.4))} / 36`],
          ['ÁP ỐNG HƠI', x.airlock, `${vn(0.65 * x.airlock, 2)} atm`],
          ['ĐỘ CAO', g.alt / 500e3, alt],
          ['TỐC ĐỘ', 0.8, v],
          ['VỊ TRÍ', 0.5, where],
        ];
      } else if (seq === 'eva') {
        ck = x.t < T.out ? 'pAir' : 'eva';
        rows = [
          ['ÁP BUỒNG KHÍ', x.pAir / 760, `${vn(x.pAir)} mm Hg`],
          ['ÁP BỘ ĐỒ', x.suit / 0.4, `${vn(x.suit, 2)} atm`],
          ['CÁCH CỬA', x.t < T.out ? 0 : x.reach / TETHER, x.t < T.out ? '—' : `${vn(x.reach, 1)} m`],
          ['BÊN NGOÀI', x.outside / 729, mmss(x.outside)],
          ['ĐỘ CAO', g.alt / 500e3, alt],
          ['VỊ TRÍ', 0.5, where],
        ];
      } else if (seq === 'back') {
        rows = [
          ['ÁP BUỒNG KHÍ', x.pAir / 760, `${vn(x.pAir)} mm Hg`],
          ['ÁP BỘ ĐỒ', x.suit / 0.4, `${vn(x.suit, 2)} atm`],
          ['TRONG CHÂN KHÔNG', x.vac / 1421, mmss(x.vac)],
          ['THÂN NHIỆT', 0.9, '+1,8 °C · ≈38 °C'],
          ['MẠCH', 0.95, '143 / PHÚT'],
          ['VỊ TRÍ', 0.5, where],
        ];
      } else if (seq === 'jett') {
        rows = [
          ['BUỒNG KHÍ CÁCH', Math.min(1, (x.jett * 0.32) / 14), `${vn(x.jett * 0.32, 1)} m`],
          ['TÀU QUAY', x.jett > 0 ? 0.8 : 0, x.jett > 0 ? '≈17 °/s' : '0'],
          ['MỘT VÒNG', x.jett > 0 ? 0.6 : 0, x.jett > 0 ? '20–22 s' : '—'],
          ['ĐỘ CAO', g.alt / 500e3, alt],
          ['TỐC ĐỘ', 0.8, v],
          ['VỊ TRÍ', 0.5, where],
        ];
      } else {
        rows = [
          ['TDU-1', x.burn, x.burn ? 'ĐANG ĐỐT' : x.t < T.retro ? 'CHỜ' : 'ĐÃ TẮT'],
          ['ĐÃ HÃM (ƯỚC)', x.dv / 117, `${vn(x.dv)} m/s`],
          ['CHẬM', Math.min(1, Math.max(0, x.t - T.retroPlan) / 46), `${vn(Math.min(46, Math.max(0, x.t - T.retroPlan)))} s`],
          ['ĐIỂM ĐÁP', 1, `${vn(LAND.lat, 2)}°B ${vn(LAND.lon, 2)}°Đ`],
          ['LỆCH', 0.9, '≈870 km'],
          ['VỊ TRÍ (MÔ HÌNH)', 0.5, where],
        ];
      }
      if (seq === 'eva' && x.t >= T.out) dia.innerHTML = trackDia(x);
      else dia.innerHTML = stepsDia(list, now, footN);
      tag02.innerHTML = {deploy: 'BUỒNG KHÍ<span class="tag">VÒNG 1</span>', eva: 'RA NGOÀI<span class="tag">VÒNG 2</span>', back: 'TRỞ VÀO<span class="tag">CHÂN KHÔNG</span>', jett: 'THÁO BỎ<span class="tag">MÔ HÌNH GIỜ</span>', home: 'HÃM<span class="tag">VÒNG 18</span>'}[seq];
      const chartMark = (val, sx) => {
        const c = CH[ck];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(val).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      const val = {deploy: x.len, pAir: x.pAir, eva: x.reach, back: x.pAir, jett: x.jett * 0.32, home: x.dv}[ck];
      tlTime.textContent = {
        deploy: '18/03/1965 · PHÓNG 07:00:00 UTC TỪ BAIKONUR · QUỸ ĐẠO 173 × 498 KM, 64,8° · BUỒNG KHÍ BƠM TRONG VÒNG 1',
        eva: '18/03/1965 · HẾT KHÍ 08:28:13 · CỬA MỞ 08:32:54 · RA 08:34:51 · VÀO 08:47:00 UTC · CẢ CHUYẾN DƯỚI NẮNG',
        back: '18/03/1965 · CỬA NGOÀI ĐÓNG 08:48:34 · BƠM KHÍ 08:51:54 · 23 PHÚT 41 GIÂY TRONG CHÂN KHÔNG',
        jett: '18/03/1965 · THÁO BUỒNG KHÍ SAU CHUYẾN ĐI BỘ (GIỜ KHÔNG CÔNG BỐ) · TÀU QUAY 1 VÒNG / 20–22 S',
        home: '19/03/1965 · HÃM ≈08:36:30 UTC (CHẬM 46 S) · CHẠM ĐẤT 09:02:17 · RỪNG TAIGA VÙNG PERM · CÁCH ĐIỂM DỰ KIẾN ≈870 KM',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 66).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[ck];
      chart.innerHTML = CH[ck].base + chartMark(val, x.t);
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
      const k = xOf(seq, x.t);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      cap.textContent = s.caption?.text ?? '';
      cap.style.opacity = String(s.caption?.o ?? 0);
      note.textContent = s.dark && s.display?.section ? 'CẮT DỌC QUA TRỤC CỬA · VỎ VẢI BUỒNG KHÍ ẨN' : s.dark && (seq === 'eva' || seq === 'back') ? 'ĐỘ PHỒNG BỘ ĐỒ, ĐƯỜNG ĐI CỦA LEONOV, TƯ THẾ TÀU: MINH HỌA / MÔ HÌNH' : '';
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
