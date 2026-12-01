// The BepiColombo console at 1600 x 900, in Vietnamese (MESSENGER's layout): header; 01 the clock, the phase and a
// diagram per sequence (the flyby hyperbola to scale; the nine flybys; the MTM drifting off; the capture burn to scale
// with its burn arc; the two final orbits to scale); 02 the readouts with a chart; 03 the module card; 04 sequence;
// 05 modules; 06 views; 07 display; the timeline along the bottom; labels with leaders.
import {CRUISE, FLYBY, flybyAt, GM, MIO, mmss, MOI, MOI_TAB, moiAt, MPO_FINAL, RM, SEP} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['mtm', 't6', 'mpo', 'radiator', 'mosif', 'mio'];
export const PART_LABEL = {mtm: 'MTM', t6: 'ĐỘNG CƠ ION', mpo: 'MPO', radiator: 'TẢN NHIỆT', mosif: 'MOSIF', mio: 'MIO'};
export const VIEWS = ['hero', 'wide', 'under', 'top'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', under: 'TỪ DƯỚI', top: 'TỪ TRÊN'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['flyby', 'cruise', 'sep', 'moi', 'mio'];
export const SEQ_LABEL = {flyby: 'BAY QUA', cruise: 'ION', sep: 'TÁCH MTM', moi: 'BẮT GIỮ', mio: 'MIO RỜI'};
export const RANGES = {flyby: [-2400, 1800], cruise: [-30, 20], sep: [-60, 3600], moi: [-1800, 2400], mio: [-20, 600]};

export const CARD = {
  all: {t: 'BepiColombo', d: 'Ba con tàu chồng lên nhau: MTM chạy động cơ ion ở dưới, MPO của ESA ở giữa, Mio của JAXA trên cùng trong tấm che MOSIF. Bay 8 năm, 9 lần lướt qua Trái Đất, Sao Kim, Sao Thủy; ngày 21/11/2026 được Sao Thủy bắt giữ.', s: [['4.043 kg', 'LÚC PHÓNG'], ['≈30 m', 'SẢI CÁNH'], ['9', 'LẦN BAY QUA']]},
  mtm: {t: 'MTM: mô-đun chuyển tiếp', d: 'Đẩy cả chồng tàu tới Sao Thủy bằng điện từ hai cánh pin 15 m (42 m², 13 kW) và mang khoảng 580 kg xenon. Tách ra ngày 3/9/2026, bị bỏ lại quanh Mặt Trời. Số và vị trí các bình xenon chưa công bố: hình ở đây là minh hoạ.', s: [['1.828 kg', 'LÚC PHÓNG'], ['42 m²', 'PIN'], ['≈580 kg', 'XENON']]},
  t6: {t: 'Bốn động cơ ion T6', d: 'Ion xenon được tăng tốc qua lưới 22 cm, phụt ra khoảng 50 km/s, nhanh gấp 15 lần động cơ hoá học. Mỗi lần chạy một hoặc hai cái, mỗi cái trên một khớp xoay. Lực đẩy tối đa 290 mN, bằng sức nặng ba đồng xu, nhưng đẩy liền nhiều tháng.', s: [['≤ 145 mN', 'MỖI CÁI'], ['≈4.000 s', 'XUNG RIÊNG'], ['≈50 km/s', 'KHÍ PHỤT']]},
  mpo: {t: 'MPO của ESA', d: '11 thiết bị khoa học nhìn xuống Sao Thủy từ mặt đáy. Vỏ cách nhiệt gốm và lá titan nóng trên 360 °C, bên trong giữ 0–50 °C. Một cánh pin 3 tấm (70 % tế bào, 30 % gương), ăng-ten 1 m, 4 động cơ 22 N cho các lần đốt hãm.', s: [['1.820 kg', 'LÚC PHÓNG'], ['11', 'THIẾT BỊ'], ['2,36 giờ', 'MỘT VÒNG']]},
  radiator: {t: 'Bộ tản nhiệt 3,7 m', d: 'Mặt duy nhất không bao giờ được nhìn Mặt Trời. Các lá kim loại bóng xếp nghiêng hắt bức xạ hồng ngoại từ mặt đất Sao Thủy (tới 5.400 W/m²) đi chỗ khác. Hai lần mỗi năm Sao Thủy, tàu lật ngược để giữ mặt này trong bóng.', s: [['3,7 m', 'RỘNG'], ['≈14 kW/m²', 'NẮNG'], ['5.400 W/m²', 'ĐẤT TỎA NHIỆT']]},
  mosif: {t: 'MOSIF: tấm che cho Mio', d: 'Khung kim loại hình nón bọc cách nhiệt, giữ Mio trên lưng MPO và che nắng cho nó suốt hành trình: Mio chỉ chịu được nắng khi đã tự quay. Miệng nón mở 16° để Mio lắc nhẹ khi thoát ra. Thả bỏ ngày 16/12/2026 (kế hoạch).', s: [['121 kg', 'KHỐI LƯỢNG'], ['16°', 'ĐỘ MỞ'], ['16/12', 'THẢ (KẾ HOẠCH)']]},
  mio: {t: 'Mio của JAXA', d: 'Lăng trụ tám cạnh trong vòng tròn 1,8 m, tự quay 15 vòng/phút để các mặt thay nhau chịu nắng. Ăng-ten phẳng 80 cm quay ngược lại để luôn hướng về Trái Đất. Sau khi tách sẽ bung 4 dây 15 m và 2 cần 5 m để đo từ trường và plasma.', s: [['255 kg', 'KHỐI LƯỢNG'], ['15 v/ph', 'TỰ QUAY'], ['9,3 giờ', 'MỘT VÒNG']]},
};
const FLYBYS = [
  ['10/04/2020', 'TRÁI ĐẤT', '12.700'],
  ['15/10/2020', 'SAO KIM 1', '10.720'],
  ['10/08/2021', 'SAO KIM 2', '552'],
  ['01/10/2021', 'SAO THỦY 1', '199'],
  ['23/06/2022', 'SAO THỦY 2', '200'],
  ['19/06/2023', 'SAO THỦY 3', '236'],
  ['04/09/2024', 'SAO THỦY 4', '165'],
  ['01/12/2024', 'SAO THỦY 5', '37.626'],
  ['08/01/2025', 'SAO THỦY 6', '295'],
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
  add(`<svg style="position:absolute;left:18px;top:18px" width="54" height="52" viewBox="0 0 54 52"><rect x="20" y="30" width="14" height="10" fill="#fff"/><rect x="21" y="20" width="12" height="9" fill="#fff"/><path d="M22 19l2-9h6l2 9z" fill="#fff"/><path d="M4 35h16M34 35h16" stroke="#fff" stroke-width="3"/><path d="M27 41v8" stroke="#fff" stroke-width="1.6"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:78px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">BEPI</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">BepiColombo <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">ESA · JAXA · PHÓNG 20/10/2018 · SAO THỦY BẮT GIỮ 21/11/2026</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1372px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">30 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">SẢI CÁNH<br>4.043 KG<br>LÚC PHÓNG</div>`);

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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.6px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU ESA / JAXA (BENKHOFF 2021, SPICE) · BẢN ĐỒ SAO THỦY: SOLAR SYSTEM SCOPE CC BY 4.0 · ĐƯỜNG BAY, VỊ TRÍ MẶT TRỜI: MÔ HÌNH</div>`);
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
  // flyby: the hyperbola to scale round Mercury (plane coords: periherm along -y on the drawing)
  const FD = {cx: 127, cy: 70, k: 46 / RM};
  const fp = (x, y) => [FD.cx - y * FD.k, FD.cy + x * FD.k];
  let flyBase = `<circle cx="${FD.cx}" cy="${FD.cy}" r="${(RM * FD.k).toFixed(1)}" fill="#c8bfb3"/><path d="M${FD.cx} ${FD.cy - RM * FD.k} A${RM * FD.k} ${RM * FD.k} 0 0 1 ${FD.cx} ${FD.cy + RM * FD.k} Z" fill="#7d756c"/>`;
  {
    let d = '';
    for (let s = FLYBY.pre; s <= FLYBY.post; s += 30) {
      const x = flybyAt(s);
      const [px, py] = fp(x.x, x.y);
      if (px < -5 || px > 260 || py < -5 || py > 170) continue;
      d += `${d ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    flyBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1"/>`;
    flyBase += T8(0, 176, 'ĐƯỜNG BAY THEO TỈ LỆ · HƯỚNG: MINH HOẠ');
    flyBase += T8(0, 186, 'GẦN NHẤT 295 KM · PHẦN TỐI: MẶT ĐÊM');
  }
  // cruise: the nine flybys
  let cruiseBase = '';
  FLYBYS.forEach(([d, b, h], i) => {
    const y = 12 + i * 17;
    cruiseBase += T8(0, y, d, C.mute, 7.4) + T8(76, y, b, C.ink, 7.4) + T8(176, y, `${h} KM`, C.mute, 7.4);
  });
  cruiseBase += T8(0, 176, 'ĐỘ CAO KHI BAY QUA · TỔNG 9,9 TỶ KM');
  cruiseBase += T8(0, 186, '15/6/2026: ĐỘNG CƠ ION TẮT LẦN CUỐI');
  // sep: the MTM's distance over the first hour (MODEL speed)
  const SD = {x0: 26, x1: 250, y0: 150, y1: 14};
  const sx = (s) => SD.x0 + ((s - RANGES.sep[0]) / (RANGES.sep[1] - RANGES.sep[0])) * (SD.x1 - SD.x0);
  const sy = (d) => SD.y0 - (d / 400) * (SD.y0 - SD.y1);
  let sepBase = `<line x1="${SD.x0}" x2="${SD.x1}" y1="${SD.y0}" y2="${SD.y0}" stroke="${C.ink}"/>`;
  for (const m of [100, 200, 300, 400]) sepBase += `<line x1="${SD.x0}" x2="${SD.x1}" y1="${sy(m)}" y2="${sy(m)}" stroke="${C.line}"/>` + T8(0, sy(m) + 3, `${m}`);
  sepBase += `<path d="M${sx(0)} ${sy(0)}L${sx(3600)} ${sy(360)}" stroke="${C.ink}" stroke-width="1.1" fill="none"/>`;
  for (const [s, t] of [[0, 'TÁCH'], [1800, '30 PH'], [3600, '1 GIỜ']]) sepBase += T8(sx(s) - 8, SD.y0 + 11, t);
  sepBase += T8(0, 176, 'MTM CÁCH XA (M) · TỐC ĐỘ TÁCH: MÔ HÌNH');
  sepBase += T8(0, 186, 'ẢNH CUỐI CỦA M-CAM: 02:00–02:40 UTC');
  // moi: the modelled path to scale, the burn arc orange
  const MD = {cx: 150, cy: 64, k: 30 / RM};
  const mp = (x, y) => [MD.cx - x * MD.k, MD.cy - y * MD.k];
  let moiBase = `<circle cx="${MD.cx}" cy="${MD.cy}" r="${(RM * MD.k).toFixed(1)}" fill="#c8bfb3"/>`;
  {
    let d = '';
    let b = '';
    for (const row of MOI_TAB) {
      if (row[0] % 20) continue;
      const [x, y] = mp(row[1], row[2]);
      if (x < -20 || x > 270 || y < -20 || y > 170) continue;
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      if (row[0] >= 0 && row[0] <= MOI.cut) b += `${b ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    moiBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1"/><path d="${b}" fill="none" stroke="${C.or}" stroke-width="3" opacity=".6"/>`;
    const [bx, by] = mp(MOI.rp, 0);
    moiBase += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="2" fill="${C.ink}"/>` + T8(bx + 5, by + 3, 'ĐỐT 635 KM');
    moiBase += T8(0, 176, 'ĐƯỜNG BAY: MÔ HÌNH THEO TỈ LỆ (79,7 N, MÔ HÌNH)');
    moiBase += T8(0, 186, 'ĐIỂM XA NHẤT ~61.000 KM (NGOÀI KHUNG)');
  }
  // mio: the two final orbits to scale
  const OD = {cx: 60, cy: 84, k: 8.4 / RM};
  const op = (r, nu, rp, ra) => {
    const a = (rp + ra) / 2;
    const e = (ra - rp) / (ra + rp);
    const rr = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
    return [OD.cx + rr * Math.cos(nu) * OD.k, OD.cy - rr * Math.sin(nu) * OD.k];
  };
  let mioBase = `<circle cx="${OD.cx}" cy="${OD.cy}" r="${(RM * OD.k).toFixed(1)}" fill="#c8bfb3"/>`;
  for (const [rp, ra, col, dash] of [[MPO_FINAL.rp, MPO_FINAL.ra, C.or, ''], [MIO.rp, MIO.ra, C.blue, '3 2']]) {
    let d = '';
    for (let i = 0; i <= 120; i++) {
      const [x, y] = op(0, Math.PI + (i / 120) * Math.PI * 2, rp, ra);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    mioBase += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.3" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
  }
  mioBase += T8(26, 160, 'MPO 480 × 1.500 KM · 2,36 GIỜ', C.or, 7) + T8(100, 40, 'MIO 590 × 11.640 KM · 9,3 GIỜ', C.blue, 7);
  mioBase += T8(0, 176, 'HAI QUỸ ĐẠO CỰC, CÙNG MẶT PHẲNG · THEO TỈ LỆ');
  mioBase += T8(0, 186, 'MPO TỚI QUỸ ĐẠO CUỐI 10/3/2027 (KẾ HOẠCH)');

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s) - 10, PC.y0 + 12, t, C.mute, 7.5);
    let d = '';
    for (let i = 0; i <= 120; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 120;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py};
  };
  const CH = {
    flyby: chartOf(RANGES.flyby, (s) => flybyAt(s).h / 1000, 6000, [2000, 4000, 6000], [[-1800, '−30 PH'], [0, 'GẦN NHẤT'], [1800, '+30']], (v) => `${v / 1000}k`),
    cruise: chartOf(RANGES.cruise, (s) => (s < 0 ? 250 : Math.max(0, 250 * (1 - s / 1.2))), 300, [100, 200, 300], [[-30, '−30 S'], [0, 'TẮT'], [20, '+20']]),
    sep: chartOf(RANGES.sep, (s) => (s < 0 ? 0 : SEP.v * s), 400, [200, 400], [[0, 'TÁCH'], [1800, '30 PH'], [3600, '1 GIỜ']]),
    moi: chartOf(RANGES.moi, (s) => moiAt(s).dv, 80, [20, 40, 60, 80], [[0, 'ĐỐT'], [MOI.cut, 'TẮT'], [2220, '37 PH']]),
    mio: chartOf(RANGES.mio, (s) => (s < 0 ? 0 : MIO.spin0 + (MIO.spin1 - MIO.spin0) * Math.min(1, Math.max(0, s / 300)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, s / 300)))), 20, [5, 10, 15, 20], [[0, 'TÁCH'], [300, '5 PH'], [600, '10 PH']]),
  };
  // the planned dv line on the capture chart
  CH.moi.base += `<line x1="${CH.moi.px(2220).toFixed(1)}" x2="${CH.moi.px(2220).toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.faint}" stroke-dasharray="2 2"/>`;
  const CHT = {flyby: 'ĐỘ CAO · KM', cruise: 'LỰC ĐẨY HAI ĐỘNG CƠ · mN', sep: 'MTM CÁCH XA · M (MÔ HÌNH)', moi: 'ΔV TÍCH LUỸ · M/S (MÔ HÌNH)', mio: 'MIO TỰ QUAY · VÒNG/PHÚT (MÔ HÌNH)'};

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
    flyby: tickSet([[-1800, 'BÓNG TỐI'], [0, '295 KM'], [600, 'QUA CỰC BẮC']], RANGES.flyby),
    cruise: tickSet([[0, 'ĐỘNG CƠ ION TẮT LẦN CUỐI']], RANGES.cruise),
    sep: tickSet([[0, 'TÁCH'], [1800, '30 PHÚT']], RANGES.sep),
    moi: tickSet([[0, 'ĐỐT'], [MOI.cut, 'TẮT SỚM'], [2220, 'KẾ HOẠCH 37 PH']], RANGES.moi),
    mio: tickSet([[0, 'MIO TÁCH'], [300, '15 VÒNG/PH']], RANGES.mio),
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
      let mark = '';
      const chartMark = (v) => {
        const c = CH[seq];
        const px = c.px(Math.max(RANGES[seq][0], Math.min(RANGES[seq][1], x.s)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      if (seq === 'flyby') {
        clock.textContent = `${x.clock} UTC · ${x.s < 0 ? 'CÒN ' + mmss(-x.s) : 'SAU ' + mmss(x.s)}`;
        const [px, py] = fp(x.x, x.y);
        dia.innerHTML = flyBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = 'SO VỚI SAO THỦY<span class="tag">HƯỚNG: MÔ HÌNH</span>';
        rows = [
          ['ĐỘ CAO', Math.sqrt(x.h / 6e6), `${vn(x.h / 1000, 0)} km`],
          ['VẬN TỐC', x.v / 5000, `${vn(x.v / 1000, 2)} km/s`],
          ['TỚI TÂM', x.r / 8e6, `${vn(x.r / 1000, 0)} km`],
          ['GẦN NHẤT', 1, '295 km'],
          ['ĐỘNG CƠ ION', 0, 'TẮT'],
          ['LẦN BAY QUA', 1, '9 / 9'],
        ];
        mark = chartMark(x.h / 1000);
      } else if (seq === 'cruise') {
        clock.textContent = `${x.s < 0 ? 'T−' + mmss(-x.s) : 'T+' + mmss(x.s)} · GIỜ CHƯA CÔNG BỐ`;
        dia.innerHTML = cruiseBase + `<rect x="-2" y="${12 + 8 * 17 - 9}" width="256" height="12" fill="${C.or}" opacity=".14"/>`;
        tag02.innerHTML = 'HAI ĐỘNG CƠ T6<span class="tag">~125 mN MỖI CÁI</span>';
        rows = [
          ['LỰC ĐẨY', x.thrust / 0.29, `${vn(x.thrust * 1000, 0)} mN`],
          ['ĐANG CHẠY', x.k > 0.5 ? 0.5 : 0, x.k > 0.5 ? '2 / 4' : '0 / 4'],
          ['GIA TỐC', x.acc / 1e-4, `${vn(x.acc * 1e6, 0)} µm/s²`],
          ['CÔNG SUẤT', x.k * 0.82, x.k > 0.01 ? `${vn(10.6 * x.k, 1)} kW` : '0'],
          ['KHÍ PHỤT', x.k, '≈50 km/s'],
          ['XUNG RIÊNG', x.k * 0.9, '≈4.000 s'],
        ];
        mark = chartMark(x.thrust * 1000);
      } else if (seq === 'sep') {
        clock.textContent = `≈${x.clock} UTC · ${x.s < 0 ? 'T−' + mmss(-x.s) : 'T+' + mmss(x.s)}`;
        dia.innerHTML = sepBase + `<circle cx="${sx(Math.max(RANGES.sep[0], x.s)).toFixed(1)}" cy="${sy(x.d).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = 'MTM TÁCH RA<span class="tag">TỐC ĐỘ TÁCH: MÔ HÌNH</span>';
        rows = [
          ['MTM CÁCH', x.d / 400, `${vn(x.d, 0)} m`],
          ['CÒN LẠI', 0.55, '≈2.215 kg'],
          ['BỎ LẠI', 0.45, '≈1.100 kg'],
          ['CÁCH TRÁI ĐẤT', 0.9, '> 200 tr km'],
          ['ĐỘNG CƠ ION', 0, 'ĐI THEO MTM'],
          ['XÁC NHẬN', x.s > 6500 ? 1 : 0.4, '13:49 UTC'],
        ];
        mark = chartMark(x.d);
      } else if (seq === 'moi') {
        clock.textContent = `${x.clock} UTC · ${x.s < 0 ? 'T−' + mmss(-x.s) : 'T+' + mmss(x.s)}`;
        const [px, py] = mp(x.x, x.y);
        dia.innerHTML = moiBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = '4 × 22 N<span class="tag">KHỐI LƯỢNG + LỰC: MÔ HÌNH</span>';
        rows = [
          ['THỜI GIAN ĐỐT', x.burnS / MOI.plan, `${mmss(x.burnS)} / 37:00`],
          ['ΔV ĐÃ HÃM', x.dv / 80, `${vn(x.dv, 1)} m/s`],
          ['ĐỘ CAO', Math.sqrt(Math.max(0, x.h) / 5e6), `${vn(x.h / 1000, 0)} km`],
          ['VẬN TỐC', x.v / 4000, `${vn(x.v / 1000, 2)} km/s`],
          ['MỘT VÒNG', Math.min(1, x.T / 320), `${vn(x.T, 0)} giờ`],
          ['LỰC ĐẨY', x.thrust / 88, x.thrust ? `${vn(x.thrust, 1)} N` : '—'],
        ];
        mark = chartMark(x.dv);
      } else {
        clock.textContent = 'KẾ HOẠCH · GIỜ CHƯA CÔNG BỐ';
        dia.innerHTML = mioBase;
        tag02.innerHTML = 'MIO RỜI MPO<span class="tag">KẾ HOẠCH · MÔ HÌNH</span>';
        rows = [
          ['MIO CÁCH', x.d / 50, `${vn(x.d, 1)} m`],
          ['TỰ QUAY', x.rpm / 20, `${vn(x.rpm, 1)} v/ph`],
          ['QUỸ ĐẠO MIO', 1, '590 × 11.640'],
          ['MỘT VÒNG MIO', 0.93, `${vn(MIO.T, 1)} giờ`],
          ['QUỸ ĐẠO MPO', 0.35, '480 × 1.500'],
          ['MỘT VÒNG MPO', 0.24, `${vn(MPO_FINAL.T, 2)} giờ`],
        ];
        mark = chartMark(x.rpm);
      }
      tlTime.textContent = {
        flyby: '08/01/2025 · 05:59 UTC · LẦN BAY QUA THỨ 9 VÀ CUỐI CÙNG',
        cruise: '15/06/2026 · HẾT GẦN 8 NĂM CHẠY ĐỘNG CƠ ION',
        sep: '03/09/2026 · TÁCH ≈12:00 UTC · XÁC NHẬN 13:49 UTC',
        moi: '21/11/2026 · 18:24 UTC · QUỸ ĐẠO 75 GIỜ (DỰ KIẾN 58)',
        mio: '09/12/2026 MIO TÁCH · 16/12 THẢ MOSIF · 06/04/2027 BẮT ĐẦU KHOA HỌC (KẾ HOẠCH)',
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
export {GM, CRUISE};
