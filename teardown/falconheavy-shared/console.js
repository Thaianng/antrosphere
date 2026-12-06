// The Falcon Heavy console, laid out at 1600 x 900 in Vietnamese, the grammar of the other launch pages: the badge and
// the title; 01 the flight (clock, UTC, phase; the three first stages' arcs as distance east against altitude: the side
// boosters' boomerang back to the Cape, the centre core's fall toward the drone ship); 02 flight data for the body the
// sequence follows (the stack, a side booster, the centre core or stage 2): altitude, speed, thrust, propellant left,
// distance to its target, deceleration, and the engines lit (three Octawebs for the stack); 03 the part card; 04
// sequence; 05 parts; 06 views; 07 display; the timeline; labels; the caption; the pointer.
import {EV, EVENTS, LZ1, SHIP_X, stateAt, T_END, T_START, uOfT} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['centre', 'sides', 'struts', 'engines', 'legs', 'roadster', 'pad', 'lz'];
export const PART_LABEL = {centre: 'LÕI GIỮA', sides: 'BOOSTER BÊN', struts: 'THANH NỐI', engines: '27 MERLIN', legs: 'CHÂN', roadster: 'ROADSTER', pad: 'BỆ 39A', lz: 'BÃI LZ'};
export const VIEWS = ['hero', 'side', 'base', 'top'];
export const VIEW_LABEL = {hero: 'TOÀN CẢNH', side: 'BÁM THEO', base: 'ĐÁY', top: 'TỪ LZ'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['launch', 'return', 'core', 'roadster'];
export const SEQ_LABEL = {launch: 'PHÓNG', return: 'BOOSTER VỀ', core: 'LÕI GIỮA', roadster: 'CHIẾC XE'};

export const CARD = {
  all: {t: 'Falcon Heavy · FH-1', d: 'Ba tầng 1 của Falcon 9 ghép cạnh nhau: 27 động cơ, 22,8 MN, nặng 1.420 t. Chuyến bay thử đầu tiên mang theo một chiếc ô tô điện có hình nộm phi hành gia. Hai booster bên tự bay về đáp gần như cùng lúc trên mũi Canaveral.', s: [['70 m', 'CAO'], ['12,2 m', 'BỀ NGANG'], ['27', 'MERLIN']]},
  centre: {t: 'Lõi giữa B1033', d: 'Một tầng 1 làm mới với thành bình dày hơn để chịu lực của hai booster bên, mang cơ cấu tách. Lúc lên nó giảm ga để còn thuốc, tắt sau hai booster 35 giây rồi tách tầng 2 ở 9.539 km/h.', s: [['T+3:04', 'TẮT MÁY'], ['86,8 km', 'TÁCH TẦNG'], ['MỚI', 'CHƯA BAY']]},
  sides: {t: 'Hai booster bên', d: 'B1023 và B1025, hai tầng 1 đã bay năm 2016, lắp chóp mũi composite thay cho liên tầng và cánh lưới titan lớn hơn. Tắt máy ở T+2:29, tách ra rồi đốt quay đầu bay ngược về bờ.', s: [['T+2:29', 'TẮT MÁY'], ['2', 'ĐÃ BAY'], ['~4,6 m', 'CHÓP (ƯỚC TÍNH)']]},
  struts: {t: 'Thanh nối + piston khí', d: 'Mỗi booster bên gắn vào lõi giữa ở hai tầng: ngay trên ống động cơ và ở đỉnh bình oxy. Mỗi chỗ có hai piston khí nén; khi tách chúng đẩy booster ra, không dùng thuốc nổ, thử lại được.', s: [['8', 'PISTON'], ['2 + 2', 'MỖI BÊN'], ['KHÍ NÉN', 'KHÔNG NỔ']]},
  engines: {t: '27 Merlin 1D', d: 'Ba vòng Octaweb, mỗi vòng 9 động cơ đốt dầu RP-1 với oxy lỏng. Cả 27 chiếc cùng cháy lúc rời bệ: 22.819 kN, tỉ lệ lực đẩy trên trọng lượng ~1,64.', s: [['22,8 MN', 'RỜI BỆ'], ['845 kN', 'MỖI CHIẾC'], ['1,64', 'T/W']]},
  legs: {t: '12 chân đáp', d: 'Mỗi tầng 1 có 4 chân carbon gập dọc thân. Hai booster bên xoay 45° để không chân nào chĩa vào lõi giữa. Heli đẩy piston, chân bung ra vài giây trước khi chạm đất.', s: [['4 × 3', 'CHÂN'], ['~18 m', 'SẢI'], ['45°', 'XOAY BÊN']]},
  roadster: {t: 'Tesla Roadster + Starman', d: 'Tải trọng thử: một chiếc xe điện dài 3,9 m gắn nghiêng trên giá trên tầng 2, có hình nộm mặc đồ phi hành gia ngồi lái. Tầng 2 đốt ba lần, đưa nó lên quỹ đạo quanh Mặt Trời 0,99–1,67 AU.', s: [['~1.250 kg', 'KHỐI LƯỢNG'], ['3', 'LẦN ĐỐT'], ['557 ngày', 'MỘT VÒNG']]},
  pad: {t: 'Bệ 39A', d: 'Bệ của Apollo 11 và tàu con thoi. Giàn dựng đưa cả ba lõi lên, 8 kẹp thủy lực giữ đáy. Cạnh đó là tháp cố định cao 347 ft (105,8 m tính cả cột thu lôi), giữ lại từ thời tàu con thoi.', s: [['105,8 m', 'THÁP + CỘT'], ['8', 'KẸP GIỮ'], ['T−0', 'NHẢ KẸP']]},
  lz: {t: 'Bãi đáp LZ-1 và LZ-2', d: 'Hai vòng bê tông Ø 86 m trên nền bệ phóng cũ LC-13 ở mũi Canaveral, cách nhau 300 m, cách bệ 39A khoảng 15 km về phía nam. FH-1 là lần đầu LZ-2 được dùng.', s: [['Ø 86 m', 'VÒNG BÊ TÔNG'], ['300 m', 'CÁCH NHAU'], ['14,9 km', 'TỪ BỆ']]},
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
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:30px;top:14px" width="18" height="62" viewBox="0 0 18 62"><path d="M9 0c3 3 4.5 7 4.5 12v22h-9V12C4.5 7 6 3 9 0z" fill="#fff"/><path d="M4.5 14 0 22v8l4.5-2zM13.5 14 18 22v8l-4.5-2z" fill="#fff" opacity=".9"/><rect x="4.5" y="36" width="9" height="24" fill="#fff"/><rect x="3" y="38" width="3" height="3" fill="#fff"/><rect x="12" y="38" width="3" height="3" fill="#fff"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:60px;top:34px;color:#fff;font-size:15px;font-weight:700;letter-spacing:1.4px">FH-1</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÊN LỬA</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Falcon Heavy · Hai booster về bờ <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">06/02/2018 · LC-39A → LZ-1 + LZ-2 · TẢI: TESLA ROADSTER</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1366px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">7:58</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">HAI BOOSTER<br>ĐÁP CÙNG<br>MỘT LÚC</div>`);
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
  const ROWS = ['ĐỘ CAO', 'TỐC ĐỘ', 'LỰC ĐẨY', 'THUỐC CÒN', 'CÁCH ĐÍCH', 'LỰC HÃM'];
  const bars = ROWS.map((n, i) => {
    const y = 480 + i * 21;
    add(`<div class="sm" style="position:absolute;left:42px;top:${y}px">${n}</div>`);
    add(`<div style="position:absolute;left:126px;top:${y + 4}px;width:70px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:126px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {f, v};
  });
  add(`<div style="position:absolute;left:42px;top:610px;width:254px;height:1px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:618px">ĐỘNG CƠ ĐANG CHÁY</div>`);
  const eng = add(`<svg style="position:absolute;left:42px;top:634px" width="96" height="96" viewBox="-48 -48 96 96"></svg>`);
  const engN = add(`<div class="mo" style="position:absolute;left:150px;top:652px;font-size:30px;font-weight:700;letter-spacing:-1px"></div>`);
  const engT = add(`<div class="sm" style="position:absolute;left:151px;top:690px;font-size:8.4px;line-height:12px"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:728px;font-size:7.4px;color:#9aa3ab">LÊN: WEBCAST · SAU KHI TÁCH: MÔ HÌNH · THUỐC: MÔ HÌNH</div>`);

  // ------------------------------------------------------------ 03 part card
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.4px;line-height:1.48;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:15px;font-weight:700;white-space:nowrap"></div>`);
    const n = add(`<div class="sm" style="position:absolute;left:${x}px;top:303px;font-size:8px;letter-spacing:.8px"></div>`);
    return {v, n};
  });

  // ------------------------------------------------------------ 04 sequence, 05 parts, 06 views, 07 display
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

  // ------------------------------------------------------------ 08 the flight timeline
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px">SỐ LIỆU: WEBCAST SPACEX (ĐỌC TỪNG GIÂY) · GIỜ: BỘ TÀI LIỆU BÁO CHÍ SPACEX · ĐƯỜNG BAY CÁC BOOSTER SAU KHI TÁCH: MÔ HÌNH VẬT LÝ</div>`);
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

  // ------------------------------------------------------------ 01 plot
  // the first stages: distance east (km) against altitude (km); the side boosters out and back to the Cape, the core on
  const PF = {x0: 14, x1: 244, y0: 170, y1: 14};
  const XMAX = 680;
  const HMAX = 140;
  const pfx = (km) => PF.x0 + (Math.max(0, km) / XMAX) * (PF.x1 - PF.x0);
  const pfy = (km) => PF.y0 - (Math.max(0, km) / HMAX) * (PF.y0 - PF.y1);
  const SPATH = [];
  const CPATH = [];
  for (let t = 0; t <= EV.coreImpact; t += 1) {
    const s = stateAt(t);
    if (t <= EV.sideTouch) SPATH.push([t, pfx(s.sides[1].x / 1000), pfy(s.sides[1].h / 1000)]);
    CPATH.push([t, pfx(s.core.x / 1000), pfy(s.core.h / 1000)]);
  }
  const path = (P, n) => P.slice(0, n).map((p, i) => `${i ? 'L' : 'M'}${p[1].toFixed(1)} ${p[2].toFixed(1)}`).join('');
  let pfBase = `<rect x="${PF.x0 - 6}" y="${PF.y0}" width="${PF.x1 - PF.x0 + 6}" height="4" fill="#b9d0e2"/><rect x="${PF.x0 - 6}" y="${PF.y0}" width="10" height="4" fill="#c9c2b0"/>`;
  for (const [hk, n] of [[50, '50'], [100, '100 KM']]) pfBase += `<line x1="${PF.x0}" x2="${PF.x1}" y1="${pfy(hk)}" y2="${pfy(hk)}" stroke="${C.line}" stroke-width="1"/><text x="${PF.x1 - 2}" y="${pfy(hk) - 3}" text-anchor="end" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`;
  for (const [km, n] of [[0, 'BỆ · LZ'], [300, '300'], [600, 'TÀU ~650']]) pfBase += `<text x="${Math.min(PF.x1 - 40, pfx(km) - (km ? 6 : 8))}" y="${PF.y0 + 14}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`;
  pfBase += `<rect x="${PF.x0 - 5}" y="${PF.y0 - 8}" width="3" height="8" fill="${C.ink}"/><rect x="${pfx(SHIP_X / 1000) - 5}" y="${PF.y0 - 3}" width="10" height="3" fill="${C.ink}"/>`;
  pfBase += `<path d="${path(SPATH, SPATH.length)}" fill="none" stroke="${C.faint}" stroke-width="1.1" stroke-dasharray="2 2"/><path d="${path(CPATH, CPATH.length)}" fill="none" stroke="${C.faint}" stroke-width="1.1" stroke-dasharray="2 2"/>`;
  void LZ1;

  // the Octaweb icon: the centre engine and the 8 round it
  const octa = (lit, cx, k) => {
    let h = `<circle cx="${cx}" r="${46 * k}" fill="none" stroke="${C.line}" stroke-width="1"/>`;
    const dot = (x, y, on) => `<circle cx="${(cx + x * k).toFixed(1)}" cy="${(y * k).toFixed(1)}" r="${(9.5 * k).toFixed(1)}" fill="${on ? C.or : '#fff'}" stroke="${on ? C.or : C.faint}" stroke-width="1.1"/>`;
    h += dot(0, 0, lit[0] > 0.5);
    for (let i = 0; i < 8; i++) {
      const a = ((i * 45 + 22.5) * Math.PI) / 180;
      h += dot(Math.cos(a) * 30, Math.sin(a) * 30, lit[i + 1] > 0.5);
    }
    return h;
  };
  // the stack: three Octawebs side by side; one body: one
  const engSvg = (lits) => (lits.length === 3 ? lits.map((l, i) => octa(l, (i - 1) * 31, 0.33)).join('') : octa(lits[0], 0, 1));

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    update(s) {
      const x = s.flight;
      // 01
      clock.textContent = x.clock;
      utc.textContent = `06/02/2018 · ${x.utc} UTC`;
      phase.textContent = x.phase;
      {
        const n = Math.max(0, Math.min(CPATH.length, Math.floor(x.t) + 1));
        const sx = pfx(x.sides[1].x / 1000);
        const sy = pfy(x.sides[1].h / 1000);
        const cx = pfx(x.core.x / 1000);
        const cy = pfy(x.core.h / 1000);
        let p = `<path d="${path(SPATH, Math.min(n, SPATH.length))}${x.t >= 0 && x.t <= EV.sideTouch ? `L${sx.toFixed(1)} ${sy.toFixed(1)}` : ''}" fill="none" stroke="${C.or}" stroke-width="1.5"/>`;
        p += `<path d="${path(CPATH, n)}${x.t >= 0 ? `L${cx.toFixed(1)} ${cy.toFixed(1)}` : ''}" fill="none" stroke="${C.blue}" stroke-width="1.5"/>`;
        p += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3.6" fill="${C.or}" stroke="#fff" stroke-width="1.3"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.6" fill="${C.blue}" stroke="#fff" stroke-width="1.3"/>`;
        p += `<text x="${PF.x0}" y="${PF.y1 - 2}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono"><tspan fill="${C.or}">■</tspan> BOOSTER BÊN  <tspan fill="${C.blue}">■</tspan> LÕI GIỮA · ĐỘ CAO THEO KHOẢNG CÁCH</text>`;
        prof.innerHTML = pfBase + p;
      }
      // 02: the body the sequence follows
      {
        const who = s.who ?? 'stack';
        const B = who === 'side' ? x.sides[1] : who === 'core' ? x.core : null;
        const stack = !B;
        const h = stack ? x.stack.h : B.h;
        const v = stack ? x.stack.v : B.v;
        const lits = stack && x.t < EV.coreSep ? [x.sides[0].lit, x.core.lit, x.sides[1].lit] : [B ? B.lit : x.core.lit];
        const nOn = lits.reduce((a, l) => a + l.reduce((p, q) => p + (q > 0.5 ? 1 : 0), 0), 0);
        const thr = (l, k = 1) => l.reduce((a, b) => a + b, 0) * 845 * k;
        const Fk = stack ? (x.t < EV.coreSep ? thr(x.sides[0].lit) + thr(x.core.lit, x.core.throttle) + thr(x.sides[1].lit) : x.s2.lit * 981) : thr(B.lit);
        const left = stack ? (x.t < EV.sideSep ? (x.sides[0].left * 2 + x.core.left) / 3 : x.core.left) : B.left;
        const prop = left * 410.9;
        const dist = who === 'side' ? Math.hypot(B.x - LZ1.x, x.sides[1].z - LZ1.z) : who === 'core' ? Math.abs(SHIP_X - B.x) : null;
        const g = B ? B.g : 0;
        who === 'side' ? (whoEl.textContent = 'BOOSTER BÊN B1023') : who === 'core' ? (whoEl.textContent = 'LÕI GIỮA B1033') : (whoEl.textContent = x.t < EV.coreSep ? 'CẢ TÊN LỬA' : 'TẦNG 2 + XE');
        const vals = [
          [Math.sqrt(h / 180000), h < 2000 ? `${vn(h, 0)} m` : `${vn(h / 1000, 1)} km`],
          [v / 7400, `${vn(v * 3.6, 0)} km/h`],
          [Fk / 22819, Fk < 1 ? '—' : `${vn(Fk / 1000, 2)} MN`],
          [stack && x.t >= EV.coreSep ? 0 : prop / 411, stack && x.t >= EV.coreSep ? '—' : `${vn(prop, prop < 20 ? 1 : 0)} t`],
          [dist === null ? 0 : Math.min(1, dist / 160000), dist === null ? '—' : dist < 2000 ? `${vn(dist, 0)} m` : `${vn(dist / 1000, 0)} km`],
          [g / 7, g < 0.05 ? '—' : `${vn(g, 1)} g`],
        ];
        bars.forEach((b, i) => {
          b.f.style.width = `${(Math.min(1, Math.max(0, vals[i][0])) * 70).toFixed(1)}px`;
          b.v.textContent = vals[i][1];
        });
        eng.innerHTML = engSvg(lits);
        engN.innerHTML = `${nOn}<span style="font-size:14px;color:${C.mute}">/${lits.length * 9}</span>`;
        engT.innerHTML =
          who === 'core' && x.t > EV.coreLight - 1 ? 'CHỈ MÁY GIỮA BẮT LỬA<br>2 MÁY KIA HẾT CHẤT MỒI' : B && nOn === 3 ? 'MÁY GIỮA + 2 ĐỐI NHAU' : B && nOn === 1 ? '1 MÁY GIỮA<br>ĐỐT HẠ CÁNH' : lits.length === 3 ? 'BÊN · GIỮA · BÊN<br>(3 OCTAWEB)' : '1 GIỮA · 8 VÒNG NGOÀI';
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
      // 08
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      const k = uOfT(x.t);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = `06/02/2018 · ${x.clock}`;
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
export {T_END, T_START};
