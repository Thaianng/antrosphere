// The Crew Dragon Demo-2 console, 1600 x 900, Vietnamese, the grammar of the other launch pages: badge and title;
// 01 the flight (clock, UTC, phase) with a plot that follows the leg: the climb (altitude against distance), the
// approach (Dragon's path in the station's orbital frame through waypoints 0, 1, 2), the return (altitude against UTC
// with the drogue and main marks); 02 flight data for the leg; 03 the part card; 04 sequence; 05 parts; 06 views;
// 07 display; 08 the timeline; labels; caption; pointer.
import {ASC_END, dockRel, DROGUE, EV, EVENTS, EVR, MAIN, returnAt, stateAt, T_START, uOfT} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['nose', 'dock', 'superdraco', 'cabin', 'trunk', 'shield', 'arm', 'ship'];
export const PART_LABEL = {nose: 'NẮP MŨI', dock: 'CỔNG GHÉP', superdraco: 'SUPERDRACO', cabin: 'KHOANG LÁI', trunk: 'THÂN ĐUÔI', shield: 'KHIÊN NHIỆT', arm: 'CẦU DẪN', ship: 'TÀU VỚT'};
export const VIEWS = ['hero', 'side', 'close', 'top'];
export const VIEW_LABEL = {hero: 'TOÀN CẢNH', side: 'BÁM THEO', close: 'CẬN CẢNH', top: 'TỪ TRÊN'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'STUDIO', orbit: 'XOAY'};
export const SEQS = ['launch', 'dock', 'return', 'splash'];
export const SEQ_LABEL = {launch: 'PHÓNG', dock: 'GHÉP TRẠM', return: 'TRỞ VỀ', splash: 'CHẠM BIỂN'};

export const CARD = {
  all: {t: 'Crew Dragon C206 Endeavour', d: 'Tàu chở người đầu tiên của một công ty tư nhân: Doug Hurley và Bob Behnken bay từ bệ 39A lên trạm ISS ngày 30/05/2020, ở lại 62 ngày rồi đáp xuống biển trong vịnh Mexico ngày 02/08 — chuyến bay có người đầu tiên từ đất Mỹ sau 9 năm.', s: [['8,1 m', 'CAO (CẢ THÂN ĐUÔI)'], ['~4 m', 'ĐƯỜNG KÍNH'], ['2', 'PHI HÀNH GIA']]},
  nose: {t: 'Nắp mũi', d: 'Một nắp có bản lề che cổng ghép và 4 động cơ Draco phía trước khi lên và khi về. Mở 46 giây sau khi tách khỏi tầng 2, đóng lại trước khi vào khí quyển.', s: [['T+12:46', 'MỞ'], ['~106°', 'GÓC MỞ (ƯỚC TÍNH)'], ['18:10', 'ĐÓNG 02/08']]},
  dock: {t: 'Cổng ghép IDSS', d: 'Vòng bắt mềm vươn ra trên 6 piston, 3 cánh dẫn hướng tự lái cho hai tàu thẳng trục; khi chạm thì vòng khóa lại (bắt mềm), kéo hai tàu sát nhau rồi 12 móc đóng (bắt cứng). Lối đi Ø 0,8 m.', s: [['12', 'MÓC KHÓA'], ['Ø 0,8 m', 'LỐI ĐI'], ['TỰ ĐỘNG', 'GHÉP']]},
  superdraco: {t: '8 SuperDraco', d: '4 cụm, mỗi cụm 2 động cơ in 3D bằng hợp kim Inconel, đốt nhiên liệu tự bốc cháy. Chỉ dùng để thoát hiểm: kéo cả tàu khỏi tên lửa đang hỏng trong vài giây. Demo-2 không phải dùng đến.', s: [['8', 'ĐỘNG CƠ'], ['~71 kN', 'MỖI CHIẾC'], ['IN 3D', 'BUỒNG ĐỐT']]},
  cabin: {t: 'Khoang lái', d: 'Có chỗ cho 4 người; Demo-2 chở 2. Hai phi hành gia nằm ngửa trên ghế, điều khiển bằng 3 màn hình cảm ứng; tàu bay tự động, phi hành đoàn chỉ thử lái tay một đoạn trước khi ghép.', s: [['4', 'GHẾ'], ['3', 'MÀN HÌNH'], ['~9,3 m³', 'THỂ TÍCH Ở']]},
  trunk: {t: 'Thân đuôi (trunk)', d: 'Phần không điều áp dưới khoang: nửa mặt là pin mặt trời, nửa kia là bộ tản nhiệt; 4 cánh ổn định khi thoát hiểm. Bỏ lại lúc 17:52 ngày 02/08, cháy trong khí quyển.', s: [['3,7 m', 'CAO (ƯỚC TÍNH)'], ['4', 'CÁNH'], ['17:52', 'BỎ ĐI']]},
  shield: {t: 'Khiên nhiệt PICA-X', d: 'Vật liệu cacbon tẩm nhựa phenolic, cháy mòn dần để mang nhiệt đi. Lúc về tàu vào khí quyển ở ~7,8 km/s, không khí phía trước nóng tới ~1.930 °C, gây mất liên lạc khoảng 6 phút.', s: [['~1.930 °C', 'KHÔNG KHÍ NGOÀI'], ['7,8 km/s', 'VÀO KHÍ QUYỂN'], ['~6 phút', 'MẤT LIÊN LẠC']]},
  arm: {t: 'Cầu dẫn phi hành đoàn', d: 'Cánh tay nối tháp cố định của bệ 39A với cửa hông Dragon; phi hành đoàn bước qua phòng trắng vào tàu. Lùi ra ở T−42 phút; ngay sau đó hệ thoát hiểm được kích hoạt. Rổ trượt dây là lối chạy khẩn cấp.', s: [['T−42 ph', 'LÙI RA'], ['T−37 ph', 'BẬT THOÁT HIỂM'], ['39A', 'BỆ']]},
  ship: {t: 'Tàu vớt GO Navigator', d: 'Tàu dịch vụ dài 49,85 m. Khung nâng ở đuôi nhấc Dragon khỏi nước lúc 19:17, đặt vào ổ trên boong; cửa hông mở lúc 19:59 khi đã kiểm tra hơi nhiên liệu độc quanh tàu.', s: [['49,85 m', 'DÀI'], ['19:17', 'NHẤC LÊN'], ['19:59', 'MỞ CỬA']]},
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
.call b{display:flex;align-items:center;gap:6px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1px;color:${C.ink};background:rgba(250,251,252,.82);padding:1px 4px;border-radius:3px}
.call b i{display:block;width:6px;height:6px;background:${C.or}}
.call span{display:inline-block;font:600 8.6px 'JetBrains Mono',monospace;letter-spacing:.8px;color:#5d6770;margin-top:2px;background:rgba(250,251,252,.78);padding:0 4px;border-radius:2px}
.cap{position:absolute;left:50%;transform:translateX(-50%);max-width:900px;bottom:162px;text-align:center;font:600 16.5px/1.35 Inter,system-ui,sans-serif;color:#fff;background:rgba(18,22,28,.62);padding:6px 14px;border-radius:5px;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
.film .ctl{display:none!important}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});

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
  // a pale band behind the title (the space shots are black)
  add(`<div style="position:absolute;left:160px;top:0;width:1440px;height:89px;background:rgba(250,251,252,.9);border-bottom:1px solid ${C.line}"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:24px;top:22px" width="30" height="46" viewBox="0 0 30 46"><path d="M9 4h12l6 24H3z" fill="#fff"/><path d="M11 0h8l2 4H9z" fill="#fff" opacity=".9"/><rect x="3" y="29" width="24" height="15" fill="#fff" opacity=".75"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:62px;top:34px;color:#fff;font-size:15px;font-weight:700;letter-spacing:1.4px">DM-2</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Crew Dragon · Demo-2 <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">30/05 → 02/08/2020 · 39A → ISS → VỊNH MEXICO · HURLEY + BEHNKEN</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1366px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">64</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">NGÀY BAY<br>62 NGÀY<br>TRÊN TRẠM</div>`);
  {
    let h = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) h += `<path d="M${c * 25.5 + 4} ${r * 25.5}v8M${c * 25.5} ${r * 25.5 + 4}h8" stroke="${C.or}" stroke-width="1.1" opacity=".6"/>`;
    add(`<svg style="position:absolute;left:808px;top:80px" width="300" height="64">${h}</svg>`);
  }

  // ------------------------------------------------------------ 01 the flight
  panel(28, 112, 282, 318, 'CHUYẾN BAY', '01');
  const clock = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const utc = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:228px;width:254px;height:1px;background:${C.line}"></div>`);
  const prof = add(`<svg style="position:absolute;left:42px;top:234px" width="254" height="190"></svg>`);

  // ------------------------------------------------------------ 02 flight data
  panel(28, 444, 282, 296, 'SỐ LIỆU BAY', '02');
  const whoEl = add(`<div class="sm" style="position:absolute;left:150px;top:458px;color:${C.or}"></div>`);
  const rowN = [];
  const bars = [0, 1, 2, 3, 4, 5].map((i) => {
    const y = 480 + i * 21;
    rowN.push(add(`<div class="sm" style="position:absolute;left:42px;top:${y}px"></div>`));
    add(`<div style="position:absolute;left:126px;top:${y + 4}px;width:70px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:126px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {f, v};
  });
  add(`<div style="position:absolute;left:42px;top:610px;width:254px;height:1px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:618px">ĐANG LÀM VIỆC</div>`);
  const actN = add(`<div class="mo" style="position:absolute;left:42px;top:640px;font-size:30px;font-weight:700;letter-spacing:-1px"></div>`);
  const actT = add(`<div class="sm" style="position:absolute;left:43px;top:680px;font-size:8.4px;line-height:12px;white-space:normal;width:250px"></div>`);
  const srcT = add(`<div class="sm" style="position:absolute;left:42px;top:722px;font-size:7.4px;color:#9aa3ab"></div>`);

  // ------------------------------------------------------------ 03 part card
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px;white-space:nowrap"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.1px;line-height:1.45;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:15px;font-weight:700;white-space:nowrap"></div>`);
    const n = add(`<div class="sm" style="position:absolute;left:${x}px;top:303px;font-size:7.6px;letter-spacing:.6px"></div>`);
    return {v, n};
  });

  // ------------------------------------------------------------ 04–07 controls
  const btn = {};
  CTL = true;
  panel(1313, 346, 258, 108, 'CHUỖI', '04');
  add(`<div style="position:absolute;left:1327px;top:381px;width:230px;height:60px;border-radius:5px;background:#e9edf0"></div>`);
  SEQS.forEach((k, i) => (btn['seq_' + k] = add(`<div class="bt" style="left:${1330 + (i % 2) * 112}px;top:${384 + Math.floor(i / 2) * 28}px;width:112px;height:24px;border:none;background:transparent">${SEQ_LABEL[k]}</div>`)));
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
  panel(1313, 466, 258, 136, 'XEM TỪNG PHẦN', '05');
  btnRow(PARTS, PART_LABEL, 1327, 502);
  panel(1313, 614, 258, 96, 'GÓC NHÌN', '06');
  btnRow(VIEWS, VIEW_LABEL, 1327, 650);
  panel(1313, 722, 258, 96, 'HIỂN THỊ', '07');
  btnRow(DISPLAY, DISPLAY_LABEL, 1327, 758);

  // ------------------------------------------------------------ 08 the timeline
  CTL = false;
  panel(392, 752, 860, 108, 'DÒNG THỜI GIAN', '08');
  CTL = true;
  btn.play = add(`<div class="bt" style="left:407px;top:795px;width:44px;height:44px;border-radius:50%;border:none;background:${C.or};color:#fff;font-size:15px"></div>`);
  CTL = false;
  const TL = {x: 470, w: 630};
  add(`<div style="position:absolute;left:${TL.x}px;top:820px;width:${TL.w}px;height:3px;background:#e6eaee;border-radius:2px"></div>`);
  // the three stretches of the scale, marked
  for (const [u0, u1, n] of [[0, 0.34, '30/05 · LÊN'], [0.36, 0.64, '31/05 · GHÉP'], [0.66, 1, '02/08 · VỀ']]) add(`<div class="sm" style="position:absolute;left:${TL.x + u0 * TL.w}px;top:830px;font-size:7px;color:#a8b0b8">${n}</div>`);
  const tlFill = add(`<div style="position:absolute;left:${TL.x}px;top:820px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const ticks = add(`<div style="position:absolute;inset:0"></div>`);
  const tlKnob = add(`<div style="position:absolute;top:814px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.or};box-sizing:border-box;z-index:2"></div>`);
  const tlTime = add(`<div class="mo" style="position:absolute;left:468px;top:842px;font-size:9.6px;color:${C.mute};letter-spacing:.8px"></div>`);
  CTL = true;
  add(`<div class="sm" style="position:absolute;left:1120px;top:790px">TỐC ĐỘ</div>`);
  const SP = {x: 1122, w: 80};
  add(`<div style="position:absolute;left:${SP.x}px;top:823px;width:${SP.w}px;height:3px;background:#e6eaee;border-radius:2px"></div>`);
  const spFill = add(`<div style="position:absolute;left:${SP.x}px;top:823px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const spKnob = add(`<div style="position:absolute;top:817px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.or};box-sizing:border-box"></div>`);
  const spVal = add(`<div class="mo" style="position:absolute;left:1208px;top:818px;font-size:10px;font-weight:700"></div>`);
  CTL = false;
  {
    let h = '';
    const rowEnd = [-1e9, -1e9];
    EVENTS.forEach((e) => {
      const x = TL.x + uOfT(e.t) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      const w = e.name.length * 5.0;
      let a = x - w / 2;
      a = Math.min(Math.max(a, TL.x - 4), TL.x + TL.w - w);
      const r = rowEnd.findIndex((end) => a > end + 6);
      if (r < 0) return;
      rowEnd[r] = a + w;
      h += `<div class="sm" style="position:absolute;left:${a}px;top:${r ? 802 : 790}px;font-size:7.2px;letter-spacing:.4px;white-space:nowrap">${e.name}</div>`;
    });
    ticks.innerHTML = h;
  }

  // ------------------------------------------------------------ footer
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px">SỐ LIỆU: WEBCAST SPACEX · NASA · QUỸ ĐẠO ISS: TLE 31/05/2020 · ĐƯỜNG TIẾP CẬN GIỮA CÁC ĐIỂM CHỜ, VÀO KHÍ QUYỂN: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels, caption, pointer
  const callSvg = add(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div data-callouts style="position:absolute;inset:0"></div>`);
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

  // ------------------------------------------------------------ 01 plots, precomputed per leg
  const PF = {x0: 14, x1: 244, y0: 170, y1: 14};
  const txt = (x, y, s, a = 'start', col = C.mute) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="6.8" fill="${col}" font-family="JetBrains Mono">${s}</text>`;
  const path = (P, n = P.length) => P.slice(0, n).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  // the climb: downrange 0..2,900 km, altitude 0..220 km
  const AX = (km) => PF.x0 + (Math.max(0, km) / 2900) * (PF.x1 - PF.x0);
  const AY = (km) => PF.y0 - (Math.max(0, km) / 220) * (PF.y0 - PF.y1);
  const ASC = [];
  for (let t = 0; t <= ASC_END; t += 3) {
    const s = stateAt(t);
    ASC.push([AX(s.asc.x / 1000), AY(s.asc.h / 1000), t]);
  }
  let ascBase = `<rect x="${PF.x0 - 6}" y="${PF.y0}" width="${PF.x1 - PF.x0 + 6}" height="3" fill="#b9d0e2"/>`;
  for (const [hk, n] of [[100, '100'], [200, '200 KM']]) ascBase += `<line x1="${PF.x0}" x2="${PF.x1}" y1="${AY(hk)}" y2="${AY(hk)}" stroke="${C.line}"/>` + txt(PF.x1 - 2, AY(hk) - 3, n, 'end');
  for (const [km, n] of [[0, 'BỆ 39A'], [1000, '1.000'], [2000, '2.000 KM']]) ascBase += txt(AX(km) + (km ? -8 : -6), PF.y0 + 14, n);
  ascBase += `<path d="${path(ASC)}" fill="none" stroke="${C.faint}" stroke-width="1.1" stroke-dasharray="2 2"/>`;
  // the approach: x −8 km..+0.4 km along the velocity, y −2.2..+0.3 km (the station's frame), log-ish squeeze near 0
  const sq = (v, k) => Math.sign(v) * Math.log1p(Math.abs(v) / k);
  const DX = (m) => PF.x0 + ((sq(m, 60) - sq(-7600, 60)) / (sq(400, 60) - sq(-7600, 60))) * (PF.x1 - PF.x0);
  const DY = (m) => PF.y0 - 8 - ((sq(m, 60) - sq(-2100, 60)) / (sq(500, 60) - sq(-2100, 60))) * (PF.y0 - 8 - PF.y1 - 10);
  const DK = [];
  for (let t = EV.approach; t <= EV.contact; t += 15) {
    const r = dockRel(t);
    DK.push([DX(r.x), DY(r.y), t]);
  }
  let dkBase = `<line x1="${PF.x0}" x2="${PF.x1}" y1="${DY(0)}" y2="${DY(0)}" stroke="${C.line}"/><line x1="${DX(0)}" x2="${DX(0)}" y1="${PF.y1 + 6}" y2="${PF.y0}" stroke="${C.line}"/>`;
  dkBase += `<path d="${path(DK)}" fill="none" stroke="${C.faint}" stroke-width="1.1" stroke-dasharray="2 2"/>`;
  dkBase += `<rect x="${DX(0) - 3}" y="${DY(0) - 3}" width="6" height="6" fill="${C.ink}"/>` + txt(DX(0) - 5, DY(0) - 6, 'ISS', 'end', C.ink);
  for (const [n, x, y, a] of [['0 · 400 M DƯỚI', 0, -400, 'start'], ['1 · 220 M TRƯỚC', 220, 0, 'end'], ['2 · 20 M', 20, 0, 'end']]) {
    const px = DX(x);
    const py = DY(y);
    dkBase += `<circle cx="${px}" cy="${py}" r="2.4" fill="#fff" stroke="${C.blue}" stroke-width="1.2"/>`;
    dkBase += txt(px + (a === 'start' ? 5 : -2), py + (n.startsWith('2') ? 14 : n.startsWith('1') ? -6 : 3), n, a, C.blue);
  }
  dkBase += txt(PF.x0, PF.y0 + 14, '← SAU TRẠM') + txt(PF.x1, PF.y0 + 14, 'TRƯỚC →', 'end') + txt(PF.x0, PF.y1 + 4, 'TRÊN ↑');
  // the return: altitude 0..130 km against UTC 18:28..18:49
  const t0r = EV.ei - 105;
  const t1r = EV.splash + 60;
  const RX = (t) => PF.x0 + ((t - t0r) / (t1r - t0r)) * (PF.x1 - PF.x0);
  const RY = (km) => PF.y0 - (Math.sqrt(Math.max(0, km)) / Math.sqrt(130)) * (PF.y0 - PF.y1);
  const RT = [];
  for (let t = EV.ei; t <= EV.splash; t += 4) RT.push([RX(t), RY(returnAt(t).h / 1000), t]);
  let rtBase = `<rect x="${PF.x0 - 6}" y="${PF.y0}" width="${PF.x1 - PF.x0 + 6}" height="3" fill="#b9d0e2"/>`;
  for (const [hk, n] of [[5.5, '5,5'], [40, '40'], [122, '122 KM']]) rtBase += `<line x1="${PF.x0}" x2="${PF.x1}" y1="${RY(hk)}" y2="${RY(hk)}" stroke="${C.line}"/>` + txt(PF.x1 - 2, RY(hk) - 3, n, 'end');
  for (const [t, n] of [[EV.ei, '18:30'], [EV.eiNasa, '18:36'], [EVR.drogue, '18:43'], [EV.splash, '18:48']]) rtBase += txt(RX(t), PF.y0 + 14, n, 'middle');
  rtBase += `<path d="${path(RT)}" fill="none" stroke="${C.faint}" stroke-width="1.1" stroke-dasharray="2 2"/>`;
  // the blackout band (h < ~85 km while fast) [M]
  {
    let a = null;
    let b = null;
    for (let t = EV.ei; t < EVR.drogue; t += 2) {
      const r = returnAt(t);
      if (r.plasma > 0.15) {
        if (a === null) a = t;
        b = t;
      }
    }
    rtBase = `<rect x="${RX(a)}" y="${PF.y1}" width="${RX(b) - RX(a)}" height="${PF.y0 - PF.y1}" fill="#f6e3da"/>` + txt((RX(a) + RX(b)) / 2, PF.y1 + 10, 'MẤT LIÊN LẠC', 'middle', C.or) + rtBase;
  }
  void DROGUE;
  void MAIN;

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    update(s) {
      const x = s.flight;
      clock.textContent = x.clock;
      utc.textContent = `${x.date} · ${x.utc} UTC`;
      phase.textContent = x.phase;
      // ---- 01
      if (x.leg === 'ascent') {
        const t = Math.min(ASC_END, Math.max(0, x.t));
        const n = Math.max(0, Math.min(ASC.length, Math.floor(t / 3) + 1));
        const px = AX(x.asc.x / 1000);
        const py = AY(x.asc.h / 1000);
        prof.innerHTML = ascBase + `<path d="${path(ASC, n)}${x.t > 0 ? `L${px.toFixed(1)} ${py.toFixed(1)}` : ''}" fill="none" stroke="${C.or}" stroke-width="1.5"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.6" fill="${C.or}" stroke="#fff" stroke-width="1.3"/>` + txt(PF.x0, PF.y1 - 2, 'ĐỘ CAO THEO QUÃNG BAY · KM');
      } else if (x.leg === 'dock') {
        const r = x.dock;
        const n = DK.filter((p) => p[2] <= x.t).length;
        const px = DX(r.x);
        const py = DY(r.y);
        prof.innerHTML = dkBase + `<path d="${path(DK, n)}L${px.toFixed(1)} ${py.toFixed(1)}" fill="none" stroke="${C.or}" stroke-width="1.5"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.6" fill="${C.or}" stroke="#fff" stroke-width="1.3"/>` + txt(PF.x1, PF.y1 - 2, 'ĐƯỜNG TIẾP CẬN QUANH TRẠM · THANG NÉN', 'end');
      } else {
        const t = Math.min(EV.splash, Math.max(EV.ei, x.t));
        const n = RT.filter((p) => p[2] <= t).length;
        const px = RX(t);
        const py = RY((x.ret?.h ?? 0) / 1000);
        prof.innerHTML = rtBase + (x.t >= EV.ei ? `<path d="${path(RT, n)}L${px.toFixed(1)} ${py.toFixed(1)}" fill="none" stroke="${C.or}" stroke-width="1.5"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.6" fill="${C.or}" stroke="#fff" stroke-width="1.3"/>` : '') + txt(PF.x0, PF.y1 - 2, 'ĐỘ CAO THEO GIỜ UTC · 02/08');
      }
      // ---- 02
      const rows = [];
      let who = '';
      let act = ['—', ''];
      let src = '';
      if (x.leg === 'ascent') {
        who = x.t < EV.sep ? 'FALCON 9 + DRAGON' : x.t < EV.dragonSep ? 'TẦNG 2 + DRAGON' : 'DRAGON';
        const h = x.asc.h;
        rows.push(['ĐỘ CAO', Math.sqrt(h / 210000), h < 2000 ? `${vn(h, 0)} m` : `${vn(h / 1000, 1)} km`]);
        rows.push(['TỐC ĐỘ', x.asc.v / 7600, `${vn(x.asc.v * 3.6, 0)} km/h`]);
        rows.push(['QUÃNG BAY', x.asc.x / 2.9e6, `${vn(x.asc.x / 1000, 0)} km`]);
        rows.push(['GIA TỐC', x.g / 4, x.g < 0.05 ? '—' : `${vn(x.g, 1)} g`]);
        rows.push(['CÁCH ISS', 0, x.t < EV.liftoff ? '~420 KM CAO' : '19 GIỜ NỮA']);
        rows.push(['NẮP MŨI', x.nose, x.nose > 0.98 ? 'MỞ' : x.nose > 0.02 ? 'ĐANG MỞ' : 'ĐÓNG']);
        const nm = Math.round(x.merlin * 9);
        act = x.t < EV.liftoff - 3 ? [x.t < EV.armRetract + 240 ? 'CẦU DẪN' : 'CHỜ', x.t < EV.lesArm ? 'CẦU DẪN ĐANG LÙI RA' : 'HỆ THOÁT HIỂM SUPERDRACO ĐÃ BẬT'] : x.merlin > 0.5 ? [`${nm}/9`, 'MERLIN TẦNG 1 · HỆ THOÁT HIỂM SẴN SÀNG'] : x.mvac > 0.5 ? ['1', 'MERLIN CHÂN KHÔNG · TẦNG 2'] : x.dragonSep ? ['16', 'DRACO · TỰ BAY'] : ['—', 'GIỮA HAI LẦN ĐỐT'];
        src = 'LÊN: WEBCAST SPACEX (TẦNG 2) · QUÃNG BAY: TÍNH TỪ TỐC ĐỘ';
      } else if (x.leg === 'dock') {
        who = 'DRAGON → ISS';
        const r = x.dock;
        const dist = Math.hypot(r.x, r.y);
        rows.push(['ĐỘ CAO', 423 / 440, '~423 km']);
        rows.push(['TỐC ĐỘ', 1, '27.600 km/h']);
        rows.push(['CÁCH CỔNG', Math.min(1, Math.log1p(dist) / Math.log1p(7600)), dist < 0.05 ? 'CHẠM' : dist < 1000 ? `${vn(dist, dist < 10 ? 1 : 0)} m` : `${vn(dist / 1000, 1)} km`]);
        rows.push(['TIẾP CẬN', x.closing / 0.15, x.closing > 0.004 ? `${vn(x.closing, 2)} m/s` : '—']);
        rows.push(['VÒNG BẮT', x.soft, x.soft > 0.98 ? 'VƯƠN RA' : x.soft > 0.02 ? 'ĐANG CHẠY' : 'THU VÀO']);
        rows.push(['MÓC KHÓA', x.hooks, `${Math.round(x.hooks * 12)}/12`]);
        act = x.hooks > 0.99 ? ['12', 'MÓC ĐÃ KHÓA · CỔNG KÍN HƠI'] : x.t >= EV.contact ? ['1', 'VÒNG BẮT MỀM GIỮ HAI TÀU'] : ['16', 'DRACO NHỎ ĐẨY ĐỂ CĂN CHỈNH'];
        src = 'MỐC THỜI GIAN: NASA · ĐƯỜNG GIỮA CÁC ĐIỂM CHỜ: MÔ HÌNH';
      } else {
        const R = x.ret;
        who = x.splashed ? 'DRAGON TRÊN BIỂN' : 'DRAGON';
        const h = R.h;
        rows.push(['ĐỘ CAO', Math.sqrt(h / 410000), h < 2000 ? `${vn(h, 0)} m` : `${vn(h / 1000, 1)} km`]);
        rows.push(['TỐC ĐỘ', R.v / 7900, x.splashed ? '0' : `${vn(R.v * 3.6, 0)} km/h`]);
        rows.push(['GIA TỐC', x.g / 4.5, x.g < 0.05 ? '—' : `${vn(x.g, 1)} g`]);
        rows.push(['PLASMA', R.plasma, R.plasma > 0.05 ? 'BAO QUANH TÀU' : '—']);
        rows.push(['DÙ', Math.max(x.drogues * 0.33, x.mains), x.mains > 0.1 ? '4 DÙ CHÍNH' : x.drogues > 0.1 ? '2 DÙ PHANH' : '—']);
        rows.push(['THÂN ĐUÔI', x.trunk ? 1 : 0, x.trunk ? 'CÒN' : 'ĐÃ BỎ']);
        act = x.fwdDraco > 0.5 ? ['4', 'DRACO MŨI ĐỐT HÃM · ~70 M/S'] : x.mains > 0.1 ? ['4', 'DÙ CHÍNH · ~7 M/S KHI CHẠM'] : x.drogues > 0.1 ? ['2', 'DÙ PHANH'] : R.plasma > 0.05 ? ['PICA-X', 'KHIÊN NHIỆT CHÁY MÒN'] : x.lift > 0.01 && x.lift < 0.99 ? ['1', 'KHUNG NÂNG Ở ĐUÔI TÀU'] : ['—', x.splashed ? 'NỔI TRÊN MẶT BIỂN' : 'BAY TỰ DO'];
        src = 'MỐC: NASA · VÀO KHÍ QUYỂN: MÔ HÌNH (MỐC NASA 18:36 ≈ 67 KM)';
      }
      whoEl.textContent = who;
      rows.forEach((r, i) => {
        rowN[i].textContent = r[0];
        bars[i].f.style.width = `${(Math.min(1, Math.max(0, r[1])) * 70).toFixed(1)}px`;
        bars[i].v.textContent = r[2];
      });
      actN.textContent = act[0];
      actT.textContent = act[1];
      srcT.textContent = src;
      // ---- 03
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
        const b = btn['seq_' + k];
        b.style.background = on ? C.or : 'transparent';
        b.style.color = on ? '#fff' : '#7d8892';
        b.style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      const k = uOfT(x.t);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = `${x.date} · ${x.clock}`;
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
        const ex = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b>${c.sub ? `<span>${c.sub}</span>` : ''}</div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      if (s.caption) {
        cap.textContent = s.caption.text;
        cap.style.opacity = String(s.caption.o);
      } else cap.style.opacity = '0';
      pointer(s.cursor);
    },
    pointer,
  };
}
export {T_START};
