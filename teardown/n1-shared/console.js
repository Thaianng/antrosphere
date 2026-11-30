// The N1 console, 1600 x 900, Vietnamese, the Saturn V page's grammar: the 7L badge and the title; 01 the flight (the
// clock, UTC / Moscow / Hà Nội, what is happening) and the KORD board: the 30 Block A engines as two rings of numbered
// dots, lit while they burn, grey when shut on plan, red rings where KORD shut them, a red cross where one failed;
// 02 flight data and the four flights' altitude curves on one chart, each ending where it ended; 03 the part card;
// 04 the four flights; 05 parts; 06 views; 07 display; the flight timeline along the bottom; labels with leaders.
// update(s) redraws every live part from the frame's state. The header turns dark for the night launches.
import {engAz} from '../../scripts/crafts/n1.mjs';
import {EVENTS, FLIGHTS, ORDER, SIM, T_FAIL} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', red: '#c8321e', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['blockA', 'engines', 'blockB', 'blockV', 'l3', 'lk'];
export const PART_LABEL = {blockA: 'KHỐI A', engines: '30 ĐỘNG CƠ', blockB: 'KHỐI B', blockV: 'KHỐI V', l3: 'BỘ L3', lk: 'TÀU LK'};
export const VIEWS = ['hero', 'side', 'base', 'top'];
export const VIEW_LABEL = {hero: 'TOÀN CẢNH', side: 'NẰM NGANG', base: 'ĐÁY', top: 'ĐẦU MŨI'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ORDER;
export const FL_COL = {'3L': '#8a6f3c', '5L': '#6b4fa0', '6L': '#2f6fa3', '7L': '#e3562a'};

export const CARD = {
  all: {t: 'N1-L3 · tên lửa lên Mặt Trăng của Liên Xô', d: 'Cao 105,3 m, nặng ≈2.750 t, ba tầng hình nón chồng lên nhau. Bốn lần phóng 1969–1972, cả bốn hỏng trong lúc tầng một còn cháy; lâu nhất 107 giây.', s: [['105,3 m', 'CAO'], ['≈2.750 t', 'LÚC RỜI BỆ'], ['4 / 4', 'LẦN HỎNG']]},
  blockA: {t: 'Khối A · tầng 1', d: 'Một vỏ nón chịu lực treo hai quả cầu nhiên liệu: dầu hoả 10,5 m ở trên, oxy lỏng 12,8 m ở dưới. 12 đường ống chạy ngoài vỏ từ quả cầu trên xuống động cơ.', s: [['30,1 m', 'CAO'], ['16,9 m', 'ĐÁY (3L–6L)'], ['≈1.750 t', 'THUỐC']]},
  engines: {t: '30 động cơ NK-15 và KORD', d: '24 chiếc vòng ngoài, 6 chiếc ở giữa, không chiếc nào xoay được: muốn lái thì tăng giảm lực đẩy hai máy đối diện. Hệ KORD canh từng máy và tắt máy hỏng cùng máy đối diện.', s: [['45,8 MN', 'LỰC ĐẨY'], ['1.526 kN', 'MỖI MÁY'], ['15,7 t/s', 'NUỐT THUỐC']]},
  blockB: {t: 'Khối B · tầng 2', d: 'Tám NK-15V treo trong giàn mắt cáo: tầng 2 châm lửa khi vẫn còn ngồi trên tầng 1, khí thoát qua các ô giàn. Quả cầu oxy 8,4 m, quả cầu dầu 6,66 m.', s: [['20,5 m', 'CAO'], ['14,0 MN', '8 MÁY'], ['≈108 s', 'ĐỐT']]},
  blockV: {t: 'Khối V · tầng 3', d: 'Bốn động cơ, lần này xoay được để lái. Đốt ≈370 giây để đưa bộ L3 nặng ≈90 t lên quỹ đạo chờ 220 km.', s: [['11,5 m', 'CAO'], ['1,61 MN', '4 MÁY'], ['≈370 s', 'ĐỐT']]},
  l3: {t: 'Bộ L3 dưới chụp mũi 5,92 m', d: 'Từ dưới lên: Blok G đẩy về phía Mặt Trăng, Blok D hãm vào quỹ đạo và bắt đầu hạ cánh, tàu đổ bộ LK, tàu quỹ đạo LOK. Tháp thoát hiểm trên đỉnh kéo khoang về của LOK ra khi có sự cố.', s: [['43,2 m', 'CAO'], ['≈91,5 t', 'LÊN QUỸ ĐẠO'], ['2 NGƯỜI', 'TỔ BAY']]},
  lk: {t: 'Tàu đổ bộ LK · một người', d: 'Cao 5,2 m, nặng 5,56 t. Một động cơ dùng cho cả hạ cánh lẫn cất cánh, thêm một máy dự phòng hai buồng đốt. Không có ống nối với LOK: phi hành gia phải đi bộ ngoài không gian để sang tàu.', s: [['5,2 m', 'CAO'], ['5,56 t', 'KHỐI LƯỢNG'], ['3 LẦN', 'BAY THỬ']]},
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
.dark .call b{color:#eef1f3}.dark .call span{color:#a9b3bc}
.hd{position:absolute;left:0;top:0;width:1600px;height:100px;background:linear-gradient(180deg,rgba(10,14,20,.92) 0%,rgba(10,14,20,.7) 70%,rgba(10,14,20,0) 100%);opacity:0}
.film .ctl{display:none!important}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
/** the timeline: each flight from T-3 to its end */
export const TL_RANGE = (fl) => [-3, FLIGHTS[fl].end];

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

  // ------------------------------------------------------------ header (dark band for the night flights)
  const hd = add(`<div class="hd"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:24px;top:14px" width="30" height="62" viewBox="0 0 30 62"><path d="M15 0l1.4 6v4h-2.8V6z M12.4 10h5.2l1 13h-7.2z M11 23h8l3.2 15h-14.4z M7.6 38h14.8l5.6 20H2z" fill="#fff"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:64px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:1.6px">N1-L3</div>`);
  const hTxt = [
    add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÊN LỬA</div>`),
    add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">N1 · LK <span style="color:${C.or};font-weight:400">/</span></div>`),
  ];
  const sub = add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c"></div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1372px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">4/4</div>`);
  add(`<div style="position:absolute;left:1470px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  const hSm = add(`<div class="sm" style="position:absolute;left:1484px;top:34px;line-height:14px;letter-spacing:2px">LẦN PHÓNG<br>LẦN HỎNG<br>1969–1972</div>`);

  // ------------------------------------------------------------ 01 the flight + the KORD board
  panel(28, 112, 282, 346, 'CHUYẾN BAY · KORD', '01');
  const clock = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const utc = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:226px;width:254px;height:1px;background:${C.line}"></div>`);
  const kord = add(`<svg style="position:absolute;left:42px;top:232px" width="254" height="218"></svg>`);
  // the board: looking up at the base, No. 1 at the right going anticlockwise (azimuths from the builder)
  const KC = {x: 96, y: 104, rOut: 78, rIn: 30};
  const kxy = (n) => {
    const r = n <= 24 ? KC.rOut : KC.rIn;
    const a = (engAz(n) * Math.PI) / 180;
    return [KC.x + Math.cos(a) * r, KC.y - Math.sin(a) * r];
  };
  const kordBase =
    `<circle cx="${KC.x}" cy="${KC.y}" r="${KC.rOut + 14}" fill="#f1f3f5" stroke="${C.line}"/>` +
    [0, 90, 180, 270].map((a) => {
      const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
      return `<line x1="${KC.x + c * (KC.rOut + 14)}" y1="${KC.y - s * (KC.rOut + 14)}" x2="${KC.x + c * (KC.rOut + 22)}" y2="${KC.y - s * (KC.rOut + 22)}" stroke="${C.mute}" stroke-width="2.5"/>`;
    }).join('') +
    `<text x="${KC.x}" y="${KC.y + 4}" text-anchor="middle" font-size="7" fill="${C.mute}" font-family="JetBrains Mono">NHÌN TỪ DƯỚI</text>` +
    `<text x="196" y="18" font-size="7.2" fill="${C.mute}" font-family="JetBrains Mono" font-weight="700">KORD</text>`;
  const legend = [['#f0a030', 'ĐANG CHÁY'], ['#c3c9ce', 'TẮT THEO KẾ HOẠCH'], [C.red, 'KORD TẮT'], [C.red, 'HỎNG / NỔ']];
  const legendSvg = legend.map(([c, n], i) => {
    const y = 34 + i * 16;
    const mark = i === 2 ? `<circle cx="200" cy="${y}" r="4" fill="#fff" stroke="${c}" stroke-width="1.8"/>` : i === 3 ? `<path d="M196 ${y - 4}l8 8M204 ${y - 4}l-8 8" stroke="${c}" stroke-width="2"/>` : `<circle cx="200" cy="${y}" r="4" fill="${c}"/>`;
    return `${mark}<text x="208" y="${y + 3}" font-size="6.6" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`;
  }).join('');
  const kordCount = add(`<div class="mo" style="position:absolute;left:238px;top:376px;font-size:22px;font-weight:700;text-align:right;width:56px"></div>`);
  add(`<div class="sm" style="position:absolute;left:236px;top:404px;width:58px;text-align:right;font-size:7.6px">/30 MÁY</div>`);

  // ------------------------------------------------------------ 02 flight data + the four flights
  panel(28, 470, 282, 270, 'SỐ LIỆU BAY · MÔ HÌNH', '02');
  const ROWS = ['ĐỘ CAO', 'VẬN TỐC', 'GIA TỐC', 'KHỐI LƯỢNG', 'LỰC ĐẨY'];
  const bars = ROWS.map((n, i) => {
    const y = 506 + i * 23;
    add(`<div class="sm" style="position:absolute;left:42px;top:${y}px">${n}</div>`);
    add(`<div style="position:absolute;left:136px;top:${y + 4}px;width:76px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:136px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {f, v};
  });
  add(`<div style="position:absolute;left:42px;top:624px;width:254px;height:1px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:631px">ĐỘ CAO · KM · 4 LẦN PHÓNG</div>`);
  const chart = add(`<svg style="position:absolute;left:42px;top:644px" width="254" height="90"></svg>`);
  const PC = {x0: 18, x1: 246, y0: 76, y1: 6, tMax: 120, hMax: 50};
  const cx = (t) => PC.x0 + (Math.max(0, t) / PC.tMax) * (PC.x1 - PC.x0);
  const cy = (h) => PC.y0 - (Math.min(PC.hMax, h / 1000) / PC.hMax) * (PC.y0 - PC.y1);
  const paths = {};
  for (const fl of ORDER) {
    let d = '';
    const R = SIM[fl];
    for (let i = 0; i < R.length; i += 4) {
      const [t, , h] = R[i];
      if (t < 0) continue;
      if (t > T_FAIL[fl] + 0.5) break;
      d += `${d ? 'L' : 'M'}${cx(t).toFixed(1)} ${cy(h).toFixed(1)}`;
    }
    paths[fl] = d;
  }
  const chartBase = (cur) =>
    `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>` +
    [10, 25, 50].map((w) => `<line x1="${PC.x0}" x2="${PC.x1}" y1="${cy(w * 1000)}" y2="${cy(w * 1000)}" stroke="${C.line}"/><text x="0" y="${cy(w * 1000) + 3}" font-size="7" fill="${C.mute}" font-family="JetBrains Mono">${w}</text>`).join('') +
    [0, 30, 60, 90, 120].map((t) => `<text x="${cx(t) - 4}" y="${PC.y0 + 11}" font-size="7" fill="${C.mute}" font-family="JetBrains Mono">${t}${t === 120 ? ' S' : ''}</text>`).join('') +
    ORDER.map((fl) => {
      const R = SIM[fl];
      const i = R.findIndex((r) => r[0] >= T_FAIL[fl]);
      const [t, , h] = R[Math.max(0, i)];
      const on = fl === cur;
      return `<path d="${paths[fl]}" fill="none" stroke="${FL_COL[fl]}" stroke-width="${on ? 1.8 : 1}" opacity="${on ? 1 : 0.45}"/><path d="M${cx(t) - 3} ${cy(h) - 3}l6 6M${cx(t) + 3} ${cy(h) - 3}l-6 6" stroke="${FL_COL[fl]}" stroke-width="1.6" opacity="${on ? 1 : 0.5}"/><text x="${cx(t) + 5}" y="${cy(h) + (fl === '5L' ? -2 : 3)}" font-size="7.4" font-weight="700" fill="${FL_COL[fl]}" font-family="JetBrains Mono" opacity="${on ? 1 : 0.6}">${fl}</text>`;
    }).join('');

  // ------------------------------------------------------------ 03 part card
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;width:232px;font-size:16px;font-weight:700;letter-spacing:-.2px;line-height:1.15"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:186px;width:232px;font-size:10.2px;line-height:1.5;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:15px;font-weight:700;white-space:nowrap"></div>`);
    const n = add(`<div class="sm" style="position:absolute;left:${x}px;top:303px;font-size:8px;letter-spacing:.8px"></div>`);
    return {v, n};
  });

  // ------------------------------------------------------------ 04 the four flights (shown in the film too: it says
  // which flight is on screen), 05 parts, 06 views, 07 display
  const btn = {};
  panel(1313, 346, 258, 78, 'LẦN PHÓNG', '04');
  add(`<div style="position:absolute;left:1327px;top:381px;width:230px;height:30px;border-radius:5px;background:#e9edf0"></div>`);
  ORDER.forEach((fl, i) => {
    btn[fl] = add(`<div class="bt" style="left:${1330 + i * 56.5}px;top:384px;width:54px;height:24px;border:none;background:transparent">${fl}</div>`);
  });
  CTL = true;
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

  // ------------------------------------------------------------ 08 the timeline (the flight on screen)
  CTL = false;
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
  const uOf = (fl, t) => {
    const [a, b] = TL_RANGE(fl);
    return Math.min(1, Math.max(0, (t - a) / (b - a)));
  };
  const tickHtml = {};
  for (const fl of ORDER) {
    let h = '';
    const rowEnd = [-1e9, -1e9];
    for (const [t, , name] of EVENTS[fl]) {
      const x = TL.x + uOf(fl, t) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      const w = name.length * 5.0;
      let a = Math.min(Math.max(TL.x, x - w / 2), TL.x + TL.w - w);
      const r = rowEnd.findIndex((end) => a > end + 6);
      if (r < 0) continue;
      rowEnd[r] = a + w;
      h += `<div class="sm" style="position:absolute;left:${a}px;top:${r ? 802 : 790}px;font-size:7.2px;letter-spacing:.4px">${name}</div>`;
    }
    tickHtml[fl] = h;
  }
  let tickFl = null;

  // ------------------------------------------------------------ footer
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px">SỐ LIỆU: CHERTOK (NASA SP-2011-4110), SIDDIQI (SP-2000-4408), RUSSIANSPACEWEB · ĐỘ CAO, VẬN TỐC: MÔ HÌNH BAY</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels
  const callSvg = add(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div data-callouts style="position:absolute;inset:0"></div>`);
  const centre = (n) => {
    const r = n.getBoundingClientRect();
    const a = app.getBoundingClientRect();
    const k = a.width / 1600 || 1;
    return [(r.left - a.left + r.width / 2) / k, (r.top - a.top + r.height / 2) / k];
  };
  const spots = Object.fromEntries(Object.entries(btn).map(([k, n]) => [k, centre(n)]));
  let lastDark = -1;

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    uOf,
    update(s) {
      const x = s.flight;
      const F = FLIGHTS[x.fl];
      // header: dark band at night
      const dark = s.dark ?? 0;
      if (Math.abs(dark - lastDark) > 0.01) {
        lastDark = dark;
        hd.style.opacity = String(dark);
        const ink = dark > 0.5 ? '#eef1f3' : C.ink;
        hTxt[1].style.color = ink;
        hTxt[0].style.color = dark > 0.5 ? '#a9b3bc' : C.mute;
        sub.style.color = dark > 0.5 ? '#c3ccd4' : '#59636c';
        hSm.style.color = dark > 0.5 ? '#a9b3bc' : C.mute;
        ui.classList.toggle('dark', dark > 0.5);
      }
      sub.textContent = `CHUYẾN ${x.fl} · ${F.date} · BỆ ${F.pad} · BAIKONUR`;
      // 01
      clock.textContent = x.clock;
      utc.textContent = `${x.utc} · ${x.hn}`;
      phase.textContent = s.phase ?? x.phase;
      {
        let h = kordBase + legendSvg;
        for (let n = 1; n <= 30; n++) {
          const e = x.engines[n - 1];
          const [px, py] = kxy(n);
          const r = n <= 24 ? 7.2 : 8;
          if (e.s === 'fail') h += `<circle cx="${px}" cy="${py}" r="${r}" fill="#fff" stroke="${C.red}" stroke-width="1.2"/><path d="M${px - 4.5} ${py - 4.5}l9 9M${px + 4.5} ${py - 4.5}l-9 9" stroke="${C.red}" stroke-width="2"/>`;
          else if (e.k > 0.5) h += `<circle cx="${px}" cy="${py}" r="${r}" fill="#f0a030" stroke="#c87818" stroke-width="1"/>`;
          else if (e.s === 'kord') h += `<circle cx="${px}" cy="${py}" r="${r}" fill="#fff" stroke="${C.red}" stroke-width="2"/>`;
          else if (e.s === 'off' || x.t < -3) h += `<circle cx="${px}" cy="${py}" r="${r}" fill="#c3c9ce"/>`;
          else if (e.s === 'dead') h += `<circle cx="${px}" cy="${py}" r="${r}" fill="#5d646b"/>`;
          else h += `<circle cx="${px}" cy="${py}" r="${r}" fill="#fff" stroke="${C.faint}" stroke-width="1.2"/>`;
          h += `<text x="${px}" y="${py + 2.4}" text-anchor="middle" font-size="6.4" font-weight="700" fill="${e.k > 0.5 ? '#3a2408' : C.mute}" font-family="JetBrains Mono">${n}</text>`;
        }
        kord.innerHTML = h;
        kordCount.textContent = String(x.nOn);
        kordCount.style.color = x.nOn < 30 && x.t > -0.5 ? C.red : C.ink;
      }
      // 02
      {
        const hk = x.h / 1000;
        const vals = [
          [Math.sqrt(Math.max(0, hk) / 60), hk < 2 ? `${vn(Math.max(0, x.h), 0)} m` : `${vn(hk, 1)} km`],
          [x.v / 2200, `${vn(x.v, 0)} m/s`],
          [x.acc / 4, x.t <= 0 ? '1,00 g' : `${vn(x.acc, 2)} g`],
          [x.m / 2.75e6, `${vn(x.m / 1000, 0)} t`],
          [x.F / 4.9e7, x.F < 1 ? '—' : `${vn(x.F / 1e6, 1)} MN`],
        ];
        bars.forEach((b, i) => {
          b.f.style.width = `${(Math.min(1, Math.max(0, vals[i][0])) * 76).toFixed(1)}px`;
          b.v.textContent = vals[i][1];
        });
        const mx = cx(x.t);
        const my = cy(Math.max(0, x.h));
        chart.innerHTML = chartBase(x.fl) + (x.t > 0 ? `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${FL_COL[x.fl]}" stroke="#fff" stroke-width="1"/>` : '');
      }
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
      for (const k of ORDER) {
        const on = x.fl === k;
        btn[k].style.background = on ? FL_COL[k] : 'transparent';
        btn[k].style.color = on ? '#fff' : '#7d8892';
        btn[k].style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      // 08
      if (tickFl !== x.fl) {
        tickFl = x.fl;
        ticks.innerHTML = tickHtml[x.fl];
      }
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      const k = uOf(x.fl, x.t);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = `${F.date} · ${x.clock} · ${x.msk}`;
      const sk = s.speedK ?? 0.3;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${(s.speed ?? 1).toFixed(1)}×`;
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
    },
  };
}
