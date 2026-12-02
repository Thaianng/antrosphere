// The Solar Orbiter console at 1600 x 900, in Vietnamese (BepiColombo's layout): header; 01 the clock, the phase and a
// diagram per sequence (the 2027 orbit to scale among Mercury, Venus and Earth; the Metis door's angle; the Venus
// hyperbola to scale; the tilt seen edge-on); 02 the readouts with a chart; 03 the part card; 04 sequence; 05 parts;
// 06 views; 07 display; the timeline along the bottom; labels with leaders; the thermal legend.
import {GAMS, INCL0, LAT_BY_YEAR, METIS, metisAt, mmss, PERI, periAt, polesAt, RV, S0, VENUS, venusAt} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(246,248,250,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['shield', 'doors', 'inst', 'wings', 'hga', 'boom'];
export const PART_LABEL = {shield: 'KHIÊN', doors: 'CỬA SỔ', inst: 'THIẾT BỊ', wings: 'CÁNH PIN', hga: 'ĂNG-TEN', boom: 'CẦN ĐO'};
export const VIEWS = ['hero', 'wide', 'front', 'rear'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', front: 'MẶT TRƯỚC', rear: 'PHÍA SAU'};
export const DISPLAY = ['labels', 'section', 'exploded', 'thermal', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH KHIÊN', thermal: 'NHIỆT', orbit: 'XOAY'};
export const SEQS = ['peri', 'metis', 'venus', 'poles'];
export const SEQ_LABEL = {peri: 'CẬN NHẬT', metis: 'CỬA METIS', venus: 'SAO KIM', poles: 'LÊN CỰC'};
const DAY = 86400;
export const RANGES = {peri: [-20 * DAY, 20 * DAY], metis: [-5 * DAY, 125 * DAY], venus: [-3600, 3600], poles: [0, 3650]};

export const CARD = {
  all: {t: 'Solar Orbiter', d: 'Tàu của ESA và NASA bay vào trong quỹ đạo Sao Thủy, núp sau một tấm khiên đen để chụp Mặt Trời ở cự ly 42 triệu km. Mỗi lần lướt qua Sao Kim, quỹ đạo nghiêng thêm để nhìn thấy hai cực Mặt Trời, điều chưa tàu nào làm được.', s: [['1.720 kg', 'LÚC PHÓNG'], ['10', 'THIẾT BỊ'], ['0,28 AU', 'GẦN NHẤT']]},
  shield: {t: 'Tấm khiên nhiệt', d: 'Lớp ngoài là lá titan dày 0,05 mm phủ canxi photphat đen (SolarBlack), sau là 18 lớp titan. Khe hở 24,5 cm cho nhiệt thoát ra hai bên. Tấm đế tổ ong 5 cm và 28 lớp cách nhiệt, nối vào thân bằng 10 lưỡi titan dày 1,5 mm.', s: [['≈500 °C', 'MẶT TRƯỚC'], ['110 kW', 'NẮNG ĐẬP VÀO'], ['6 W', 'LỌT VÀO TRONG']]},
  doors: {t: '8 ô cửa xuyên khiên', d: 'Kính của năm thiết bị nhìn Mặt Trời qua 8 ống xuyên khiên, phần lớn có cửa titan đóng mở được. Cửa đóng khi một thiết bị hỏng để tia nắng không lọt vào trong. Vị trí các ô trên khiên ở đây là minh hoạ.', s: [['8', 'Ô CỬA'], ['3 + 2', 'EUI + PHI'], ['12°', 'METIS KẸT 2026']]},
  inst: {t: '10 thiết bị khoa học', d: 'Sáu thiết bị chụp ảnh từ xa (EUI, Metis, PHI, SPICE, STIX trong thân, SoloHI bên ngoài) và bốn thiết bị đo tại chỗ gió Mặt Trời, hạt năng lượng, từ trường, sóng plasma. Hộp thiết bị trong thân: vị trí minh hoạ.', s: [['209 kg', 'THIẾT BỊ'], ['180 W', 'ĐIỆN'], ['6 + 4', 'XA + TẠI CHỖ']]},
  wings: {t: 'Hai cánh pin mặt trời', d: 'Mỗi cánh 3 tấm 2,1 × 1,2 m, xen kẽ tế bào và gương (thiết kế từ BepiColombo). Gần Mặt Trời, cánh xoay gần như nằm ngang với tia nắng để không quá nóng. Góc nghiêng thật chưa được công bố: hình ở đây là mô hình.', s: [['18 m', 'SẢI CÁNH'], ['15,1 m²', 'DIỆN TÍCH'], ['≈230 °C', 'KHI LÀM VIỆC']]},
  hga: {t: 'Ăng-ten chính 1,1 m', d: 'Chảo titan phủ SolarBlack trên khớp xoay hai trục, gấp lại để núp trong bóng khiên khi cần. Ăng-ten trung dự phòng trên nóc, hai ăng-ten thấp hai bên. Tốc độ tải xuống yêu cầu 150 kbit/s ở 1 AU.', s: [['1,1 m', 'ĐƯỜNG KÍNH'], ['2 TRỤC', 'XOAY'], ['150 kbit/s', 'Ở 1 AU']]},
  boom: {t: 'Cần đo 4,4 m và ăng-ten RPW', d: 'Cần chĩa ra phía sau, trong bóng của tàu: hai đầu từ kế MAG cách nhau khoảng 3 m, cuộn dò sóng từ, và bộ đo điện tử SWA-EAS ở đầu cần. Ba ăng-ten RPW dài 6,5 m xoè hình chữ Y nghe sóng radio Mặt Trời.', s: [['4,4 m', 'CẦN ĐO'], ['3 × 6,5 m', 'ĂNG-TEN RPW'], ['5 pT', 'ĐỘ NHẠY MAG']]},
};
const ORBITS_AU = [
  ['SAO THỦY', 0.387, 0.2056, '#b9a48f'],
  ['SAO KIM', 0.723, 0.0068, '#d6b46a'],
  ['TRÁI ĐẤT', 1.0, 0.0167, '#2f6fa3'],
];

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
  add(`<svg style="position:absolute;left:16px;top:18px" width="58" height="52" viewBox="0 0 58 52"><circle cx="50" cy="10" r="6" fill="#fff" opacity=".9"/><rect x="24" y="14" width="5" height="26" fill="#fff"/><rect x="16" y="19" width="8" height="16" fill="#fff"/><path d="M2 27h14M29 27h14" stroke="#fff" stroke-width="3"/><path d="M20 35v12" stroke="#fff" stroke-width="1.4"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:80px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">SOLO</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Solar Orbiter <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">ESA · NASA · PHÓNG 10/02/2020 · ATLAS V 411 · GẦN MẶT TRỜI TỚI 0,28 AU</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1372px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">18 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">SẢI CÁNH<br>1.720 KG<br>LÚC PHÓNG</div>`);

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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.6px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU ESA (MÜLLER 2020, SPICE FK), JPL HORIZONS · 2027 VÀ SAO KIM 24/12: KẾ HOẠCH · NHIỆT ĐỘ KHIÊN, GÓC CÁNH PIN: MÔ HÌNH</div>`);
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

  // ------------------------------------------------------------ the Sun from Earth, same lens (the telephoto shot)
  const cmp = add(`<div style="position:absolute;left:0;top:0;opacity:0"></div>`);
  // ------------------------------------------------------------ the thermal legend (only in the thermal view)
  const legend = add(`<div style="position:absolute;left:340px;top:664px;width:420px;height:70px;opacity:0"></div>`);
  {
    const stops = [0, 0.2, 0.45, 0.7, 1].map((k, i) => `${['#0d0840', '#520f80', '#c72e4d', '#fa8014', '#fff5b8'][i]} ${k * 100}%`).join(',');
    const x = (tc) => 10 + (tc / 550) * 380;
    let h = `<div class="sm" style="position:absolute;left:10px;top:0;color:${C.ink}">ẢNH NHIỆT GIẢ MÀU · KHI GẦN MẶT TRỜI NHẤT</div>`;
    h += `<div style="position:absolute;left:10px;top:18px;width:380px;height:8px;border-radius:2px;background:linear-gradient(90deg,${stops})"></div>`;
    for (const [tc, n] of [[20, 'THÂN ~20 (ƯỚC TÍNH)'], [230, 'CÁNH PIN 230'], [300, 'ĐẾ KHIÊN ≤300'], [500, 'MẶT KHIÊN 500']]) {
      h += `<div style="position:absolute;left:${x(tc) - 0.5}px;top:16px;width:1px;height:13px;background:${C.ink}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x(tc)}px;top:32px;transform:translateX(-50%);font-size:7.4px;letter-spacing:.5px;color:${C.ink}">${n} °C</div>`;
    }
    h += `<div class="sm" style="position:absolute;left:10px;top:50px;font-size:7.6px"><span style="display:inline-block;width:9px;height:9px;background:#3a3f45;vertical-align:-1px;margin-right:5px"></span>MÀU XÁM: CHƯA CÓ SỐ LIỆU CÔNG BỐ</div>`;
    legend.innerHTML = h;
  }

  // ------------------------------------------------------------ 01 diagrams
  // peri: the 2027 orbit to scale (top view), the planets' orbits (their orientation: ILLUSTRATIVE)
  const PD = {cx: 120, cy: 84, k: 80};
  const ell = (a, e, rot = 0) => {
    let d = '';
    for (let i = 0; i <= 120; i++) {
      const nu = (i / 120) * Math.PI * 2;
      const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
      d += `${i ? 'L' : 'M'}${(PD.cx + r * Math.cos(nu + rot) * PD.k).toFixed(1)} ${(PD.cy - r * Math.sin(nu + rot) * PD.k).toFixed(1)}`;
    }
    return d;
  };
  const periPt = (nu) => {
    const a = PERI.a / 149597870.7e3;
    const r = (a * (1 - PERI.e * PERI.e)) / (1 + PERI.e * Math.cos(nu));
    return [PD.cx + r * Math.cos(nu) * PD.k, PD.cy - r * Math.sin(nu) * PD.k];
  };
  let periBase = '';
  ORBITS_AU.forEach(([n, a, e, col], i) => {
    periBase += `<path d="${ell(a, e, 1.2 + i)}" fill="none" stroke="${col}" stroke-width=".8" opacity=".75"/>`;
  });
  periBase += T8(PD.cx + 2, PD.cy - 0.387 * PD.k - 3, 'SAO THỦY', '#9a8a78', 6.2) + T8(PD.cx + 22, PD.cy - 0.723 * PD.k + 4, 'SAO KIM', '#a88d52', 6.2) + T8(PD.cx + 40, PD.cy - 0.95 * PD.k + 14, 'TRÁI ĐẤT', C.blue, 6.2);
  periBase += `<path d="${ell(PERI.a / 149597870.7e3, PERI.e)}" fill="none" stroke="${C.or}" stroke-width="1.4"/>`;
  periBase += `<circle cx="${PD.cx}" cy="${PD.cy}" r="3.4" fill="#f0a020"/>`;
  periBase += T8(0, 176, 'QUỸ ĐẠO 2027 THEO TỈ LỆ (JPL HORIZONS)');
  periBase += T8(0, 186, '0,28 – 0,82 AU · 150 NGÀY · HƯỚNG HÀNH TINH: MINH HOẠ');

  // metis: the door seen edge-on, hinged at the top, opening toward the Sun (right)
  const MD = {hx: 70, hy: 30, L: 96};
  let metisBase = `<line x1="${MD.hx - 6}" y1="8" x2="${MD.hx - 6}" y2="160" stroke="${C.ink}" stroke-width="3"/>`;
  metisBase += `<rect x="${MD.hx - 14}" y="${MD.hy + 18}" width="16" height="${MD.L - 36}" fill="#fff" stroke="${C.ink}" stroke-width=".8"/>`;
  metisBase += T8(MD.hx - 60, MD.hy + 60, 'Ô KÍNH', C.ink, 7) + T8(MD.hx - 60, 172, 'MẶT KHIÊN', C.mute, 6.6);
  for (const [deg, n] of [[12, '12°'], [90, '90° (MÔ HÌNH)']]) {
    const a = (deg * Math.PI) / 180;
    metisBase += `<line x1="${MD.hx}" y1="${MD.hy}" x2="${(MD.hx + Math.sin(a) * MD.L).toFixed(1)}" y2="${(MD.hy + Math.cos(a) * MD.L).toFixed(1)}" stroke="${C.faint}" stroke-dasharray="2 2"/>`;
    metisBase += T8(MD.hx + Math.sin(a) * (MD.L + 6), MD.hy + Math.cos(a) * (MD.L + 6) + 3, n, C.mute, 6.6);
  }
  metisBase += `<circle cx="${MD.hx + 160}" cy="40" r="14" fill="#f0a020" opacity=".9"/>` + T8(MD.hx + 140, 66, 'MẶT TRỜI', C.mute, 6.6);
  const doorSvg = (deg) => {
    const a = (deg * Math.PI) / 180;
    return `<line x1="${MD.hx}" y1="${MD.hy}" x2="${(MD.hx + Math.sin(a) * MD.L).toFixed(1)}" y2="${(MD.hy + Math.cos(a) * MD.L).toFixed(1)}" stroke="${C.or}" stroke-width="4" stroke-linecap="round"/><circle cx="${MD.hx}" cy="${MD.hy}" r="4" fill="${C.ink}"/>`;
  };
  metisBase += T8(0, 186, 'CỬA THẬT: KẸT ~12°, VẪN CHE KÍN Ô KÍNH');

  // venus: the hyperbola to scale in its plane, the day side toward the Sun (Horizons geometry)
  const VD = {cx: 120, cy: 84, k: 40 / RV};
  const SUN_PQ = [0.6703, 0.7263];
  // drawing axes: the Sun to the right; rotate the plane so the Sun's direction points along +x of the drawing
  const sa = Math.atan2(SUN_PQ[1], SUN_PQ[0]);
  const vpt = (x, y) => {
    const u = x * Math.cos(sa) + y * Math.sin(sa);
    const w = -x * Math.sin(sa) + y * Math.cos(sa);
    return [VD.cx + u * VD.k, VD.cy - w * VD.k];
  };
  let venusBase = `<circle cx="${VD.cx}" cy="${VD.cy}" r="${(RV * VD.k).toFixed(1)}" fill="#e6dcc0"/><path d="M${VD.cx} ${VD.cy - RV * VD.k} A${RV * VD.k} ${RV * VD.k} 0 0 0 ${VD.cx} ${VD.cy + RV * VD.k} Z" fill="#9c927c"/>`;
  {
    let d = '';
    for (let s = -3600; s <= 3600; s += 30) {
      const x = venusAt(s);
      const [px, py] = vpt(x.x, x.y);
      if (px < -10 || px > 264 || py < -10 || py > 172) continue;
      d += `${d ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    venusBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1"/>`;
  }
  venusBase += `<path d="M${VD.cx + 92} 14 l12 0 m-4 -3 l4 3 l-4 3" stroke="#f0a020" fill="none"/>` + T8(VD.cx + 70, 26, 'MẶT TRỜI', C.mute, 6.4);
  venusBase += T8(0, 176, 'ĐƯỜNG BAY THEO TỈ LỆ · JPL HORIZONS (KẾ HOẠCH)');
  venusBase += T8(0, 186, 'GẦN NHẤT ~945 KM · PHẦN TỐI: MẶT ĐÊM');

  // poles: the orbit's tilt seen edge-on
  const OD = {cx: 92, cy: 88, r: 92};
  let polesBase = `<line x1="0" y1="${OD.cy}" x2="250" y2="${OD.cy}" stroke="${C.faint}" stroke-dasharray="3 2"/>` + T8(186, OD.cy + 11, 'XÍCH ĐẠO MT', C.mute, 6.4);
  polesBase += `<circle cx="${OD.cx}" cy="${OD.cy}" r="9" fill="#f0a020"/><line x1="${OD.cx}" y1="${OD.cy - 22}" x2="${OD.cx}" y2="${OD.cy + 22}" stroke="#c48a1e" stroke-width="1"/>` + T8(OD.cx + 3, OD.cy - 24, 'CỰC BẮC', C.mute, 6.2);
  const polesSvg = (incl) => {
    const a = (incl * Math.PI) / 180;
    const x1 = OD.cx + Math.cos(a) * OD.r;
    const y1 = OD.cy - Math.sin(a) * OD.r;
    const x0 = OD.cx - Math.cos(a) * OD.r * 0.32;
    const y0 = OD.cy + Math.sin(a) * OD.r * 0.32;
    const ar = 40;
    return `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${C.or}" stroke-width="1.6"/><circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>` +
      `<path d="M${OD.cx + ar} ${OD.cy} A${ar} ${ar} 0 0 0 ${(OD.cx + Math.cos(a) * ar).toFixed(1)} ${(OD.cy - Math.sin(a) * ar).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9"/>` +
      T8(OD.cx + ar + 4, OD.cy - 4, `${incl.toFixed(1).replace('.', ',')}°`, C.or, 8.5);
  };
  polesBase += T8(0, 176, 'QUỸ ĐẠO NHÌN NGANG · GÓC VỚI XÍCH ĐẠO MẶT TRỜI');
  polesBase += T8(0, 186, 'MỖI LẦN BAY QUA SAO KIM, QUỸ ĐẠO NGHIÊNG THÊM');

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s) - 10, PC.y0 + 12, t, C.mute, 7.5);
    let d = '';
    for (let i = 0; i <= 160; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 160;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py};
  };
  const CH = {
    peri: chartOf(RANGES.peri, (s) => periAt(s).flux, 18000, [5000, 10000, 15000], [[-20 * DAY, '−20 NGÀY'], [0, 'GẦN NHẤT'], [20 * DAY, '+20']], (v) => `${v / 1000}k`),
    metis: chartOf(RANGES.metis, (s) => metisAt(s).rau, 1, [0.25, 0.5, 0.75, 1], [[0, '27/2'], [9 * DAY, '8/3'], [88 * DAY, '26/5'], [122 * DAY, '29/6']], (v) => `${v}`.replace('.', ',')),
    venus: chartOf(RANGES.venus, (s) => venusAt(s).h / 1000, 20000, [5000, 10000, 15000, 20000], [[-3600, '−1 GIỜ'], [0, 'GẦN NHẤT'], [3600, '+1']], (v) => `${v / 1000}k`),
    poles: chartOf(RANGES.poles, (s) => polesAt(s).incl, 35, [10, 20, 30], [[0, '2020'], [1785, '2025'], [3612, '2030']]),
  };
  const CHT = {peri: 'NẮNG CHIẾU VÀO KHIÊN · W/m²', metis: 'CÁCH MẶT TRỜI · AU (JPL HORIZONS)', venus: 'ĐỘ CAO TRÊN MÂY · KM', poles: 'ĐỘ NGHIÊNG QUỸ ĐẠO · ĐỘ'};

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
    peri: tickSet([[0, '0,28 AU'], [-10 * DAY, '−10 NGÀY'], [10 * DAY, '+10 NGÀY']], RANGES.peri),
    metis: tickSet([[0, 'KHÔNG MỞ'], [9 * DAY, 'KẸT 12°'], [88 * DAY, 'MỞ LẠI'], [122 * DAY, 'LÀM VIỆC']], RANGES.metis),
    venus: tickSet([[0, '945 KM']], RANGES.venus),
    poles: tickSet(GAMS.filter((g) => g[2] !== null).map((g) => [g[0], `${g[2]}°`]), RANGES.poles),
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
      if (s.cmp && s.cmp.o > 0.01) {
        const {x: cx, y: cy, r, R, o} = s.cmp;
        cmp.style.opacity = String(o);
        cmp.innerHTML = `<div style="position:absolute;left:${(cx - r).toFixed(1)}px;top:${(cy - r).toFixed(1)}px;width:${(2 * r).toFixed(1)}px;height:${(2 * r).toFixed(1)}px;border-radius:50%;background:radial-gradient(circle,#fff6e6 0,#ffe7c4 70%,#f3cf9c 100%);box-shadow:0 0 18px rgba(255,220,170,.5)"></div>` +
          `<div class="call" style="left:${(cx - 90).toFixed(1)}px;top:${(cy + r + 14).toFixed(1)}px;width:180px;text-align:center"><b style="justify-content:center;color:#f4f6f8"><i></i>TỪ TRÁI ĐẤT · 0,53°</b><span style="color:#c9d0d6">CÙNG ỐNG KÍNH</span></div>` +
          `<div class="call" style="left:${(cx - r - 70 - 2 * R - 240).toFixed(1)}px;top:${(cy + R * 0.9).toFixed(1)}px;width:200px"><b style="color:#f4f6f8"><i></i>TỪ SOLAR ORBITER · ${String(s.cmp.ang.toFixed(2)).replace('.', ',')}°</b><span style="color:#c9d0d6">TO GẤP ${String((s.cmp.ang / 0.533).toFixed(1)).replace('.', ',')} LẦN</span></div>`;
      } else cmp.style.opacity = '0';
      legend.style.opacity = String(Math.min(1, Math.max(0, (s.thermal ?? 0) * 2 - 0.6)));
      date.textContent = x.date;
      phase.textContent = x.phase;
      let rows;
      let mark = '';
      const chartMark = (v) => {
        const c = CH[seq];
        const px = c.px(Math.max(RANGES[seq][0], Math.min(RANGES[seq][1], x.s)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      if (seq === 'peri') {
        clock.textContent = `KẾ HOẠCH · ${x.clock} UTC · ${x.days < 0 ? 'CÒN ' + vn(-x.days, 1) : 'SAU ' + vn(x.days, 1)} NGÀY`;
        const [px, py] = periPt(x.nu);
        dia.innerHTML = periBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = 'GẦN MẶT TRỜI<span class="tag">NHIỆT: MÔ HÌNH</span>';
        rows = [
          ['CÁCH MẶT TRỜI', 1 - x.rau, `${vn(x.rau, 3)} AU`],
          ['TRIỆU KM', 1 - x.rau, `${vn(x.r / 1e9, 1)} tr km`],
          ['VẬN TỐC', x.v / 70000, `${vn(x.v / 1000, 1)} km/s`],
          ['NẮNG', x.flux / 17500, `${vn(x.flux, 0)} W/m²`],
          ['GẤP TRÁI ĐẤT', x.xEarth / 13, `${vn(x.xEarth, 1)} ×`],
          ['MẶT KHIÊN', x.tC / 520, `≈${vn(x.tC, 0)} °C`],
        ];
        mark = chartMark(x.flux);
      } else if (seq === 'metis') {
        clock.textContent = `NGÀY ${x.days < 0 ? '−' + vn(-x.days, 0) : vn(x.days, 0)} KỂ TỪ 27/02/2026`;
        dia.innerHTML = metisBase + doorSvg(x.door) + T8(MD.hx + 104, 110, x.state, C.or, 7.2);
        tag02.innerHTML = 'CỬA METIS<span class="tag">GÓC 90°: MÔ HÌNH</span>';
        const stuck = Math.max(0, Math.min(x.days, METIS.reopen) - METIS.stuck);
        rows = [
          ['CÁCH MẶT TRỜI', x.rau, `${vn(x.rau, 2)} AU`],
          ['NẮNG', x.flux / 16000, `${vn(x.flux / S0, 1)} × TRÁI ĐẤT`],
          ['CỬA METIS', x.door / 90, `${vn(x.door, 0)}°`],
          ['NGÀY BỊ KẸT', stuck / 79, `${vn(stuck, 0)} ngày`],
          ['7 CỬA KHÁC', 1, 'MỞ'],
          ['TÍN HIỆU (26/5)', 0.5, '~15 phút'],
        ];
        mark = chartMark(x.rau);
      } else if (seq === 'venus') {
        clock.textContent = `KẾ HOẠCH · ${x.clock} UTC · ${x.s < 0 ? 'CÒN ' + mmss(-x.s) : 'SAU ' + mmss(x.s)}`;
        const [px, py] = vpt(x.x, x.y);
        dia.innerHTML = venusBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = 'SO VỚI SAO KIM<span class="tag">KẾ HOẠCH</span>';
        rows = [
          ['ĐỘ CAO', Math.sqrt(Math.max(0, x.h) / 6e7), `${vn(x.h / 1000, 0)} km`],
          ['VẬN TỐC', x.v / 22000, `${vn(x.v / 1000, 2)} km/s`],
          ['TỚI TÂM', x.r / 6.6e7, `${vn(x.r / 1000, 0)} km`],
          ['GẦN NHẤT', 1, '≈945 km'],
          ['ĐỘ NGHIÊNG', x.incl / 33, `${vn(x.incl, 1)}°`],
          ['V VÔ CỰC', VENUS.vinf / 22000, `${vn(VENUS.vinf / 1000, 2)} km/s`],
        ];
        mark = chartMark(x.h / 1000);
      } else {
        clock.textContent = `${x.year} · ${x.planned ? 'KẾ HOẠCH' : 'ĐÃ BAY'}`;
        dia.innerHTML = polesBase + polesSvg(x.incl);
        tag02.innerHTML = 'ĐỘ NGHIÊNG<span class="tag">TỪ 2027: KẾ HOẠCH</span>';
        rows = [
          ['ĐỘ NGHIÊNG', x.incl / 33, `${vn(x.incl, 1)}°`],
          [`VĨ ĐỘ MAX ${x.year}`, x.lat / 33, `${vn(x.lat, 1)}°`],
          ['LẦN BAY QUA', 0.6, x.last ?? '—'],
          ['TRƯỚC 2025', INCL0 / 33, '≤ 8°'],
          ['THẤY CỰC NAM', 0.5, '03/2025'],
          ['MỤC TIÊU 2029', 1, '33°'],
        ];
        mark = chartMark(x.incl);
        void LAT_BY_YEAR;
      }
      tlTime.textContent = {
        peri: '07/02/2027 (KẾ HOẠCH) · LẦN ĐẦU XUỐNG 0,28 AU · 42 TRIỆU KM',
        metis: '2026 · CỬA METIS: 27/2 KHÔNG MỞ · 8/3 KẸT · 26/5 MỞ LẠI · 29/6 LÀM VIỆC',
        venus: '24/12/2026 (KẾ HOẠCH) · 22:58:58 UTC = 05:58 SÁNG 25/12 GIỜ HÀ NỘI',
        poles: '2020 → 2029 · 7,7° → 17° → 24° → 33° (TỪ 2027: KẾ HOẠCH)',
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
