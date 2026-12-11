// The ISS console at 1600 x 900, in Vietnamese (Soyuz 37's layout): header; 01 the clock, the phase and a diagram per
// sequence (orbit: the orbit seen from the side with the Earth's shadow; tour: the floor plan with the walker; cupola:
// a sketch of the Vietnamese coast with the islands and the ground track); 02 the readouts with a chart; 03 the part
// card; 04 sequence; 05 parts; 06 views; 07 display; the timeline along the bottom; labels with leaders; the end card.
import {BETA, EDGES, HORIZON, MODS, NIGHT_MIN, orbitAt, P_KPA, PEAK_KW, PERIOD, PLACES, cupolaAt, trackAt} from './mission.js';
import {LAY} from '../../scripts/crafts/iss-station.mjs';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', red: '#c8102e'};
export const PARTS = ['ru', 'lab', 'nodes', 'truss', 'arm', 'visitors'];
export const PART_LABEL = {ru: 'PHÂN ĐOẠN NGA', lab: 'PHÒNG THÍ NGHIỆM', nodes: 'CÁC NÚT', truss: 'GIÀN, CÁNH PIN', arm: 'CANADARM2', visitors: '8 TÀU GHÉ'};
export const VIEWS = ['hero', 'front', 'top', 'under'];
export const VIEW_LABEL = {hero: 'TOÀN TRẠM', front: 'PHÍA TRƯỚC', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'vn', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', vn: 'VIỆT NAM', orbit: 'XOAY'};
export const SEQS = ['orbit', 'tour', 'cupola'];
export const SEQ_LABEL = {orbit: 'MỘT VÒNG QUỸ ĐẠO', tour: 'ĐI TRONG TRẠM', cupola: 'CUPOLA'};
export const RANGES = {orbit: [-PERIOD / 2, PERIOD / 2], tour: [0, 1], cupola: [-300, 300]};
export const setTourLen = (len) => (RANGES.tour = [0, len]);

export const CARD = {
  all: {t: 'Trạm Vũ trụ Quốc tế', d: 'Ngôi nhà lớn nhất con người từng dựng ngoài Trái Đất: 420 tấn, sải 109 m, vòng quanh Trái Đất mỗi 93 phút ở độ cao 420 km. Ngày 2/12/2025, lần đầu tiên trong 27 năm, cả 8 cửa ghép đều có tàu đậu; 10 người đang sống trên trạm.', s: [['420 tấn', 'KHỐI LƯỢNG'], ['109 m', 'SẢI RỘNG'], ['1.005 m³', 'KÍN KHÍ']]},
  ru: {t: 'Phân đoạn Nga', d: 'Zarya (1998) là mô-đun đầu tiên; Zvezda (2000) là nơi ăn, ngủ của tổ bay Nga và có động cơ giữ độ cao. Thêm Poisk, Rassvet, Nauka và quả cầu Prichal 6 cửa. Tàu Progress đẩy trạm lên cao khi lực cản không khí kéo trạm xuống.', s: [['6', 'MÔ-ĐUN'], ['13,1 m', 'ZVEZDA'], ['+2,7 km', 'NÂNG 19/11']]},
  lab: {t: 'Ba phòng thí nghiệm', d: 'Destiny của Mỹ, Columbus của châu Âu, Kibo của Nhật. Bốn vách xếp kín giá thiết bị cỡ tủ lạnh: lò nung, hộp găng tay, tủ đông −80 °C, phòng thí nghiệm nguyên tử lạnh. Kibo có khoang điều áp để đưa thí nghiệm ra bệ ngoài trời.', s: [['3', 'PHÒNG'], ['11,2 m', 'KIBO DÀI NHẤT'], ['−80 °C', 'TỦ ĐÔNG']]},
  nodes: {t: 'Các nút nối', d: 'Unity, Harmony, Tranquility là những "ngã tư" có 6 cửa. Harmony có 4 buồng ngủ; Tranquility chứa máy tái chế nước, nhà vệ sinh, máy chạy bộ T2, máy tập tạ ARED và Cupola, ô cửa sổ 7 mặt nhìn xuống Trái Đất.', s: [['6', 'CỬA MỖI NÚT'], ['98%', 'NƯỚC TÁI CHẾ'], ['7', 'CỬA SỔ CUPOLA']]},
  truss: {t: 'Giàn chính và cánh pin', d: 'Giàn dài 94 m mang 8 cánh pin, mỗi cánh dài 35 m. Khớp SARJ xoay cả cụm cánh theo Mặt Trời mỗi vòng; 6 cánh đã gắn thêm tấm iROSA mới. Hai cánh tản nhiệt lớn thải nhiệt của trạm ra không gian bằng amoniac.', s: [['94 m', 'GIÀN'], ['≈200 kW', 'ĐỈNH (ƯỚC TÍNH)'], ['70 kW', 'THẢI NHIỆT']]},
  arm: {t: 'Canadarm2 và Dextre', d: 'Cánh tay robot dài 17,6 m của Canada, hai đầu như nhau nên "bò" được dọc trạm, và đi xe ray MBS dọc giàn. Nó bắt tàu hàng Cygnus, HTV-X rồi gắn vào cửa. Dextre là "bàn tay" hai cánh tay để thay thiết bị ngoài trời.', s: [['17,6 m', 'CANADARM2'], ['7', 'KHỚP'], ['2', 'TAY DEXTRE']]},
  visitors: {t: '8 tàu cùng đậu', d: 'Lần đầu cả 8 cửa đều có tàu: 2 Dragon (Crew-11 chở 4 người, và một tàu hàng), 2 Soyuz, 2 Progress, Cygnus XL và HTV-X1, tàu hàng mới của Nhật. Soyuz MS-28 vừa đến ngày 27/11; MS-27 rời trạm ngày 9/12.', s: [['8', 'TÀU ĐẬU'], ['10', 'NGƯỜI'], ['27/11', 'MS-28 ĐẾN']]},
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
.call.isl b{color:#fff}
.call.isl b i{background:#fff}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
.tag{display:inline-block;margin-left:6px;padding:0 4px;border:1px solid ${C.faint};border-radius:3px;font:700 7.4px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};vertical-align:1px}
.hdr{position:absolute;left:0;top:0;width:1600px;height:150px;background:linear-gradient(180deg,rgba(231,234,236,.97) 0,rgba(231,234,236,.9) 62%,rgba(231,234,236,0) 100%)}
.film .ctl{display:none!important}
.cap{position:absolute;left:330px;width:940px;top:712px;text-align:center;font:600 17px/1.4 Inter,system-ui,sans-serif;color:${C.ink};letter-spacing:-.1px}
.dark .cap{color:#f4f6f8;text-shadow:0 1px 4px rgba(0,0,0,.9)}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const T8 = (x, y, s, fill = C.mute, size = 6.8, anchor = 'start') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="JetBrains Mono" text-anchor="${anchor}">${s}</text>`;
const mmss = (min) => {
  const a = Math.max(0, Math.round(min * 60));
  return `${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
};

// the Vietnamese coast, a sketch for panel 01 (lat, lon of towns along the shore, north to south, then the Gulf of
// Thailand side) [E]: the islands are marked on the same sketch (channel rule)
const COAST = [[21.55, 108.0], [20.95, 107.1], [20.85, 106.75], [20.25, 106.45], [19.8, 105.95], [18.7, 105.75], [18.25, 106.2], [17.5, 106.6], [16.5, 107.55], [16.05, 108.2], [15.1, 108.8], [13.8, 109.2], [13.1, 109.3], [12.25, 109.2], [11.6, 109.05], [10.95, 108.15], [10.35, 107.1], [10.25, 106.7], [9.6, 106.35], [9.2, 105.9], [8.6, 104.8], [9.6, 104.85], [10.4, 104.5]];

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
  // the badge: the truss with four wings and the module stack under it
  add(`<svg style="position:absolute;left:12px;top:20px" width="64" height="50" viewBox="0 0 64 50"><rect x="4" y="21" width="56" height="3" fill="#fff"/><rect x="5" y="4" width="7" height="15" fill="#fff"/><rect x="5" y="26" width="7" height="15" fill="#fff"/><rect x="52" y="4" width="7" height="15" fill="#fff"/><rect x="52" y="26" width="7" height="15" fill="#fff"/><rect x="28" y="12" width="8" height="30" rx="2" fill="#fff"/><rect x="22" y="30" width="20" height="5" rx="2" fill="#fff"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:84px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">ISS</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Trạm Vũ trụ Quốc tế <span style="color:${C.or};font-weight:400">/</span> ISS</div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">MỸ · NGA · CHÂU ÂU · NHẬT BẢN · CANADA · 02/12/2025 · LẦN ĐẦU CẢ 8 CỬA GHÉP ĐỀU CÓ TÀU · 10 NGƯỜI</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1392px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">25</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">NĂM CÓ<br>NGƯỜI Ở<br>LIÊN TỤC</div>`);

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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.1px;font-size:8.2px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: NASA ISS REFERENCE GUIDE, BLOG NASA 11–12/2025, ESA, JAXA, ROSCOSMOS · TRÁI ĐẤT: NASA BLUE MARBLE · GIỜ BAY QUA VIỆT NAM, GÓC CÁNH PIN, CÔNG SUẤT: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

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

  // ------------------------------------------------------------ the end card
  const fadeEl = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#000;opacity:0;z-index:40"></div>`);
  const card = add(`<div style="position:absolute;left:0;top:340px;width:1600px;text-align:center;opacity:0;z-index:41;color:#f4f6f8">
    <div class="mo" style="font-size:12px;letter-spacing:3px;color:#c9d0d6">02/12/2025 · ĐỘ CAO 420 KM · 7,66 KM MỖI GIÂY</div>
    <div style="font-size:34px;font-weight:700;margin-top:14px;letter-spacing:-.4px">Trạm Vũ trụ Quốc tế: 8 tàu, 10 người</div>
    <div class="mo" style="font-size:11px;letter-spacing:2px;margin-top:16px;color:#c9d0d6">25 NĂM CÓ NGƯỜI Ở LIÊN TỤC · TỪ 2/11/2000</div>
    <div class="mo" style="font-size:10px;letter-spacing:2px;margin-top:22px;color:#8f99a3">NASA DỰ KIẾN ĐƯA TRẠM RỜI QUỸ ĐẠO VÀO KHOẢNG NĂM 2030</div></div>`);

  // ------------------------------------------------------------ 01 diagrams
  // orbit: the orbit plane seen from the side, the Sun to the left, the Earth's shadow to the right
  const OD = {cx: 92, cy: 78, rE: 34, rO: 58};
  const SHADOW_HALF = OD.rE;
  let orbitBase = `<rect x="${OD.cx}" y="${OD.cy - SHADOW_HALF}" width="${254 - OD.cx}" height="${2 * SHADOW_HALF}" fill="${C.ink}" opacity=".08"/>`;
  orbitBase += `<circle cx="${OD.cx}" cy="${OD.cy}" r="${OD.rO}" fill="none" stroke="${C.faint}" stroke-dasharray="3 3"/>`;
  orbitBase += `<circle cx="${OD.cx}" cy="${OD.cy}" r="${OD.rE}" fill="#d7e3ee" stroke="${C.mute}" stroke-width=".8"/>`;
  orbitBase += `<path d="M${OD.cx} ${OD.cy - OD.rE} A${OD.rE} ${OD.rE} 0 0 1 ${OD.cx} ${OD.cy + OD.rE} Z" fill="${C.ink}" opacity=".35"/>`;
  orbitBase += `<circle cx="10" cy="${OD.cy}" r="7" fill="${C.gold}"/>` + T8(0, OD.cy + 20, 'MẶT TRỜI', C.mute, 6.2, 'start');
  orbitBase += T8(250, OD.cy + 3, 'BÓNG TỐI', C.mute, 6.4, 'end');
  orbitBase += T8(0, 158, `1 VÒNG = ${vn(PERIOD, 2)} PHÚT · 15,5 VÒNG MỖI NGÀY`);
  orbitBase += T8(0, 170, `ĐÊM ≈ ${vn(NIGHT_MIN, 0)} PHÚT MỖI VÒNG · GÓC BETA ≈ ${vn(Math.abs(BETA), 0)}° (MÔ HÌNH)`);
  orbitBase += T8(0, 182, 'TỈ LỆ KHÔNG ĐÚNG: QUỸ ĐẠO THẬT CHỈ CAO 420 KM');
  const orbitNow = (x) => {
    const sx = x.sun[0];
    const sy = x.sun[1];
    const psi = Math.atan2(Math.abs(sx), sy); // the angle from the sub-solar point of the orbit
    const ang = Math.PI + (sx > 0 ? -psi : psi);
    const px = OD.cx + OD.rO * Math.cos(ang);
    const py = OD.cy - OD.rO * Math.sin(ang);
    return orbitBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${x.night ? C.ink : C.or}" stroke="#fff" stroke-width="1.5"/>` + T8(px + 8, py - 6, 'ISS', x.night ? C.ink : C.or, 7.2);
  };
  // tour: the floor plan from above (x to the right, port up), the walker's dot
  const PL = {x0: -32, x1: 23, z0: -15, z1: 10};
  const pk = 254 / (PL.x1 - PL.x0);
  const qx = (x) => (x - PL.x0) * pk;
  const qz = (z) => (z - PL.z0) * pk;
  const L = LAY;
  const MODS_PLAN = [
    ['zvezda', L.zvezda.x0 - 13.1, -2.07, 13.1, 4.15],
    ['zarya', L.zarya.x0 - 12.99, -2.05, 12.99, 4.1],
    ['unity', L.unity.x0, -2.2, 5.5, 4.4],
    ['destiny', L.destiny.x0, -2.15, 8.5, 4.3],
    ['harmony', L.harmony.x0, -2.24, 6.706, 4.48],
    ['kibo', L.harmony.xr - 2.2, L.kibo.z0 - 11.2, 4.4, 11.2],
    ['columbus', L.harmony.xr - 2.24, L.columbus.z0, 4.48, 6.87],
    ['node3', L.unity.xr - 2.24, L.node3.z0 - 6.706, 4.48, 6.706],
    ['quest', L.unity.xr - 2.0, L.quest.z0, 4.0, 5.5],
    ['leonardo', L.leonardo.x0, L.node3.zr - 2.25, 6.67, 4.5],
  ];
  let planBase = '';
  for (const [k, x, z, w, h] of MODS_PLAN) planBase += `<rect data-k="${k}" x="${qx(x).toFixed(1)}" y="${qz(z).toFixed(1)}" width="${(w * pk).toFixed(1)}" height="${(h * pk).toFixed(1)}" rx="2" fill="#fff" stroke="${C.mute}" stroke-width=".8"/>`;
  planBase += T8(qx(L.zvezda.x0 - 6.5), qz(-3), 'ZVEZDA', C.mute, 6.2, 'middle') + T8(qx(L.zarya.x0 - 6.5), qz(-3), 'ZARYA', C.mute, 6.2, 'middle') + T8(qx(7.3), qz(3.4) + 4, 'DESTINY', C.mute, 6.2, 'middle') + T8(qx(L.harmony.xr) + 14, qz(-9), 'KIBO', C.mute, 6.2, 'start') + T8(qx(L.harmony.xr) + 14, qz(6), 'COLUMBUS', C.mute, 6.2, 'start');
  planBase += T8(0, 158, 'ĐƯỜNG ĐI: ĐUÔI ZVEZDA → UNITY → DESTINY → KIBO');
  planBase += T8(0, 170, 'NHÌN TỪ TRÊN XUỐNG · MŨI TRẠM BÊN PHẢI');
  planBase += T8(0, 182, 'BỐ TRÍ GIÁ THIẾT BỊ THEO SƠ ĐỒ NASA 3/2025');
  const planNow = (pos, dir, mk) => {
    let h = planBase.replace(`data-k="${mk}" `, `data-k="${mk}" style="fill:${C.or};fill-opacity:.18;stroke:${C.or}" `);
    const x = qx(pos[0]);
    const y = qz(pos[2]);
    h += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + dir[0] * 10).toFixed(1)}" y2="${(y + dir[2] * 10).toFixed(1)}" stroke="${C.or}" stroke-width="1.6"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${C.or}" stroke="#fff" stroke-width="1.2"/>`;
    return h;
  };
  // cupola: a sketch of the coast (lon 102..118, lat 6..23), the islands, the ground track
  const MP = {lo0: 100.0, la0: 7.0, la1: 23.5};
  const mk = 146 / (MP.la1 - MP.la0);
  MP.lo1 = MP.lo0 + 254 / mk;
  const mx = (lon) => (lon - MP.lo0) * mk;
  const my = (lat) => (MP.la1 - lat) * mk;
  let mapBase = `<rect x="0" y="0" width="254" height="${my(MP.la0).toFixed(1)}" fill="#e3edf5"/>`;
  mapBase += `<path d="${COAST.map(([la, lo], i) => `${i ? 'L' : 'M'}${mx(lo).toFixed(1)} ${my(la).toFixed(1)}`).join('')}L0 ${my(10.4).toFixed(1)}L0 0L${mx(108.0).toFixed(1)} 0Z" fill="#f7f4ee" stroke="${C.mute}" stroke-width=".8"/>`;
  {
    const pts = [];
    for (let s = -900; s <= 900; s += 30) {
      const p = trackAt(s);
      pts.push(`${mx(p.lon).toFixed(1)},${my(p.lat).toFixed(1)}`);
    }
    mapBase += `<polyline points="${pts.join(' ')}" fill="none" stroke="${C.or}" stroke-width="1" stroke-dasharray="3 2" opacity=".8"/>`;
  }
  for (const [k, name, side] of [['hn', 'HÀ NỘI', -1], ['hcm', 'TP HCM', -1], ['hs', 'QĐ HOÀNG SA', 1], ['ts', 'QĐ TRƯỜNG SA', 1]]) {
    const p = PLACES[k];
    const x = mx(p.lon);
    const y = my(p.lat);
    mapBase += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k === 'hs' || k === 'ts' ? 3 : 2.2}" fill="${k === 'hs' || k === 'ts' ? C.ink : '#fff'}" stroke="${C.ink}" stroke-width=".8"/>` + T8(x + side * 6, y + 3, name, C.ink, 6.6, side > 0 ? 'start' : 'end');
  }
  mapBase += T8(0, my(MP.la0) + 14, 'SƠ ĐỒ BỜ BIỂN GẦN ĐÚNG · VỆT BAY: MÔ HÌNH');
  const mapNow = (x) => {
    const p = x.p;
    const X = mx(p.lon);
    const Y = my(p.lat);
    const r = (HORIZON / 111) * mk; // the horizon circle, ~2,350 km
    return mapBase + `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".6" opacity=".35"/><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="4.2" fill="${C.or}" stroke="#fff" stroke-width="1.4"/>` + T8(X + 7, Y - 6, 'ISS', C.or, 7.2);
  };

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 26, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v, fill = false, N = 200) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s), PC.y0 + 12, t, C.mute, 7.5, 'middle');
    let d = '';
    for (let i = 0; i <= N; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / N;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    if (fill) b += `<path d="${d}L${PC.x1} ${PC.y0}L${PC.x0} ${PC.y0}Z" fill="${C.ink}" opacity=".06"/>`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  let CH = null;
  let MODAT = null;
  let LEN = 1;
  const charts = () => {
    if (CH) return CH;
    const P2 = PERIOD / 2;
    const diaAt = (s) => {
      let d = MODS[0].d;
      for (const m of MODS) if (s >= (MODAT?.[m.k] ?? 0)) d = m.d;
      return d;
    };
    CH = {
      orbit: chartOf([-P2, P2], (c) => orbitAt(c).kw, 220, [100, 200], [[-P2, '−46'], [0, 'QUA VN'], [P2, '+46 PH']], (v) => `${v}`, true),
      tour: chartOf([0, LEN], diaAt, 5, [2, 4], [[0, 'ZVEZDA'], [MODAT?.destiny ?? 30, 'DESTINY'], [LEN, 'KIBO']], (v) => `${v}`, true, 300),
      cupola: chartOf([-300, 300], (c) => cupolaAt(c).dHS, 2400, [1000, 2000], [[-300, '−5 PH'], [0, '16° B'], [300, '+5 PH']], (v) => `${v / 1000}k`),
    };
    return CH;
  };
  const CHT = {orbit: 'ĐIỆN TỪ CÁNH PIN · KW (ƯỚC TÍNH)', tour: 'ĐƯỜNG KÍNH MÔ-ĐUN DỌC ĐƯỜNG ĐI · M', cupola: 'CÁCH QUẦN ĐẢO HOÀNG SA · KM'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  let TICKS = null;
  const ticksFor = (seq) => {
    if (!TICKS) {
      TICKS = {
        orbit: tickSet([[RANGES.orbit[0], '½ VÒNG TRƯỚC'], [EDGES.rise, 'BÌNH MINH'], [0, 'QUA VIỆT NAM'], [EDGES.set, 'HOÀNG HÔN'], [RANGES.orbit[1], '½ VÒNG SAU']], RANGES.orbit),
        tour: tickSet(MODS.map((m) => [MODAT?.[m.k] ?? 0, m.name.split(' ')[0]]), RANGES.tour),
        cupola: tickSet([[-300, '−5 PHÚT'], [-200, 'TỚI CUPOLA'], [0, 'QUA 16° BẮC'], [300, '+5 PHÚT']], RANGES.cupola),
      };
    }
    return TICKS[seq];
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
    /** the walk's length and where each module starts (film.js computes them from the builder's path) */
    setTour(len, modAt) {
      LEN = len;
      MODAT = modAt;
      setTourLen(len);
      CH = null;
      TICKS = null;
    },
    update(s) {
      const x = s.mission;
      const seq = s.seq;
      ui.classList.toggle('dark', !!s.dark);
      hdr.style.opacity = s.dark ? '1' : '0';
      foot.style.opacity = s.dark ? '1' : '0';
      const fd = s.fade ?? 0;
      fadeEl.style.opacity = String(fd);
      card.style.opacity = String(Math.max(0, (fd - 0.4) / 0.5));
      date.textContent = '02/12/2025';
      phase.textContent = x.phase;
      let rows;
      const CHs = charts();
      const chartMark = (v, sx) => {
        const c = CHs[seq];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      let mark = '';
      if (seq === 'orbit') {
        clock.textContent = `${x.clock} UTC · ${x.hanoi} HÀ NỘI (MINH HỌA)`;
        dia.innerHTML = orbitNow(x);
        tag02.innerHTML = 'QUỸ ĐẠO<span class="tag">51,6° · 420 KM</span>';
        const a = (((x.alpha % 360) + 360) % 360);
        rows = [
          ['ĐỘ CAO', 420 / 460, '420 km'],
          ['TỐC ĐỘ', 7.66 / 8, '7,66 km/s'],
          ['ĐIỆN TỪ PIN', x.kw / PEAK_KW, x.night ? 'ẮC QUY' : `≈ ${vn(x.kw, 0)} kW`],
          ['GÓC SARJ', a / 360, `${vn(a, 0)}°`],
          [`TỚI ${x.next}`, Math.min(1, x.to / 60), mmss(x.to)],
          ['NGƯỜI TRÊN TRẠM', 1, '10'],
        ];
        mark = chartMark(x.kw, x.s);
      } else if (seq === 'tour') {
        const m = x.m;
        clock.textContent = `${m.name} · ${m.sub}`;
        dia.innerHTML = planNow(s.camPos ?? [0, 0, 0], s.camDir ?? [1, 0, 0], m.k);
        tag02.innerHTML = 'TRONG TRẠM<span class="tag">101,3 KPA · 21% OXY</span>';
        rows = [
          ['MÔ-ĐUN', 1, m.name.split(' ·')[0]],
          ['ĐÃ ĐI', x.s / LEN, `${vn(x.s, 1)} m`],
          ['ĐƯỜNG KÍNH', m.d / 4.6, `${vn(m.d, 2)} m`],
          ['CHIỀU DÀI', m.L / 13.2, `${vn(m.L, 1)} m`],
          ['KHỐI LƯỢNG', m.kg / 21000, `${vn(m.kg / 1000, 1)} tấn`],
          ['ÁP SUẤT', 1, `${vn(P_KPA, 1)} kPa`],
        ];
        mark = chartMark(m.d, x.s);
      } else {
        clock.textContent = `${x.clock} UTC · ${x.hanoi} HÀ NỘI (MINH HỌA)`;
        dia.innerHTML = mapNow(x);
        tag02.innerHTML = 'TỪ CUPOLA<span class="tag">VỆT BAY: MÔ HÌNH</span>';
        rows = [
          ['ĐỘ CAO', 420 / 460, '420 km'],
          ['TẦM NHÌN', 1, `≈ ${vn(Math.round(HORIZON / 50) * 50, 0)} km`],
          ['CÁCH QĐ HOÀNG SA', 1 - Math.min(1, x.dHS / 2400), `${vn(x.dHS, 0)} km`],
          ['CÁCH QĐ TRƯỜNG SA', 1 - Math.min(1, x.dTS / 2400), `${vn(x.dTS, 0)} km`],
          ['VĨ ĐỘ', (x.p.lat + 52) / 104, `${vn(Math.abs(x.p.lat), 2)}° ${x.p.lat >= 0 ? 'B' : 'N'}`],
          ['KINH ĐỘ', (x.p.lon + 180) / 360, `${vn(Math.abs(x.p.lon), 2)}° ${x.p.lon >= 0 ? 'Đ' : 'T'}`],
        ];
        mark = chartMark(x.dHS, x.s);
      }
      tlTime.textContent = {
        orbit: `02/12/2025 · MỘT VÒNG ${vn(PERIOD, 2)} PHÚT · NGÀY ≈ ${vn(PERIOD - NIGHT_MIN, 0)} PHÚT, ĐÊM ≈ ${vn(NIGHT_MIN, 0)} PHÚT · LẦN BAY QUA VIỆT NAM: MINH HỌA`,
        tour: 'TỪ ĐUÔI ZVEZDA TỚI KIBO · 6 MÔ-ĐUN · VỊ TRÍ GIÁ THEO SƠ ĐỒ NASA 3/2025, CHI TIẾT BỀ MẶT: MÔ HÌNH',
        cupola: 'NHÌN TỪ CUPOLA · 10 PHÚT QUANH LÚC TRẠM QUA VĨ TUYẾN 16° BẮC (MINH HỌA)',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 66).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[seq];
      chart.innerHTML = CHs[seq].base + mark;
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
        ticks.innerHTML = ticksFor(seq);
      }
      const k = xOf(seq, x.s);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      cap.textContent = s.caption?.text ?? '';
      cap.style.opacity = String(s.caption?.o ?? 0);
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const exx = right ? lx - 6 : lx + c.w + 6;
        const col = c.isl ? '#ffffff' : C.or;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${exx.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${col}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${col}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call${c.isl ? ' isl' : ''}" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
