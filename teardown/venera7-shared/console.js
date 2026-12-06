// The Venera 7 console at 1600 x 900, in Vietnamese (Venera 13's layout): header; 01 the clock, the phase and a diagram
// per sequence (the night side and the landing point; the VIRA atmosphere column with the temperature curve and the
// descent's events; the 35 + 23 minutes of signal); 02 the readouts with a chart (the braking g; the fall speed with
// the chute's four states; the signal strength on a log scale); 03 the part card; 04 sequence; 05 parts; 06 views;
// 07 display; the timeline along the bottom; labels with leaders; the "brightened night" tag.
import {DESC, EV, FIT, mmss, rhoAt, SURF, stateAt, tempAt, signalAt} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['capsule', 'ti', 'chute', 'antenna', 'instr', 'bus'];
export const PART_LABEL = {capsule: 'VỎ NGOÀI', ti: 'LÕI TITAN', chute: 'DÙ', antenna: 'ĂNG-TEN', instr: 'CẢM BIẾN', bus: 'TÀU MẸ'};
export const VIEWS = ['hero', 'wide', 'top', 'low'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', top: 'TỪ TRÊN', low: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['arrive', 'entry', 'chute', 'surface'];
export const SEQ_LABEL = {arrive: 'TỚI NƠI', entry: 'VÀO KHÍ QUYỂN', chute: 'DÙ', surface: 'MẶT ĐẤT'};
export const RANGES = {arrive: [EV.entry - 150, EV.entry + 5], entry: [EV.entry - 5, EV.chute + 15], chute: [EV.chute, 0], surface: [0, 1500]};

export const CARD = {
  all: {t: 'Venera 7', d: 'Ngày 15/12/1970, khoang đổ bộ Liên Xô này hạ xuống mặt đêm Sao Kim: lần đầu tiên con người hạ cánh mềm xuống một hành tinh khác và nhận dữ liệu từ bề mặt của nó. Dù hỏng, tàu va đất ở ~16,5 m/s, nằm nghiêng, nhưng vẫn gửi về 23 phút tín hiệu yếu.', s: [['≈500 kg', 'KHOANG ĐỔ BỘ'], ['475 °C', 'ĐO Ở MẶT ĐẤT'], ['23 phút', 'TÍN HIỆU YẾU']]},
  capsule: {t: 'Vỏ cách nhiệt hình quả trứng', d: 'Nửa dưới bằng chất dẻo sợi thủy tinh, đón luồng khí nóng khi vào khí quyển; nửa trên là bông thủy tinh nhồi trong tổ ong thủy tinh. Bên dưới có vòng giảm chấn. Kích thước 1,0 × 1,1 m là mô hình: không tài liệu nào ghi số đo của Venera 7.', s: [['350 g', 'LỰC HÃM'], ['11,5 km/s', 'VÀO KHÍ QUYỂN'], ['−8 °C', 'LÀM LẠNH TRƯỚC']]},
  ti: {t: 'Lõi titan chịu 180 atm', d: 'Ba tàu trước bị khí quyển bóp bẹp, nên Venera 7 có quả cầu titan chịu được 180 lần áp suất Trái Đất, gấp đôi thứ nó gặp. Bên trong: pin chì-kẽm, máy phát 922 MHz, bộ chuyển mạch đo đạc, quạt. Bộ chuyển mạch hỏng khi vào khí quyển: chỉ còn gửi được nhiệt độ.', s: [['180 atm', 'THIẾT KẾ'], ['2×', 'DỰ PHÒNG'], ['1 bit/s', 'TỐC ĐỘ GỬI']]},
  chute: {t: 'Dù 2,8 m² bằng sợi thủy tinh', d: 'Một chiếc dù hình nón nhỏ, 4 lớp vải sợi thủy tinh chịu nhiệt, bị dây buộc túm lại như chiếc cốc để rơi nhanh qua tầng khí trên. Ở 200 °C dây chảy, dù bung hết cỡ. Đến phút 19 dù hỏng: tốc độ nhảy từ 14 lên 26 m/s, rồi dù xẹp hẳn trước khi chạm đất.', s: [['2,8 m²', 'DIỆN TÍCH'], ['200 °C', 'DÂY BUỘC CHẢY'], ['35 phút', 'TREO DÙ']]},
  antenna: {t: 'Ăng-ten xoắn bán cầu', d: 'Phát thẳng lên thiên đỉnh, vì nơi hạ cánh ở mặt đêm Trái Đất nằm cao trên bầu trời. Khi tàu nằm nghiêng, ăng-ten không còn hướng về Trái Đất: tín hiệu tụt còn khoảng 3 %, và các trạm thu tưởng tàu đã vỡ.', s: [['922 MHz', 'TẦN SỐ'], ['1 bit/s', 'TỐC ĐỘ'], ['3 %', 'SAU KHI NGHIÊNG']]},
  instr: {t: 'Nhiệt kế và áp kế', d: 'Cảm biến nhiệt độ và áp suất thò qua lớp vỏ, cùng máy đo gamma và máy đo gia tốc cực đại. Vì bộ chuyển mạch hỏng, chỉ nhiệt độ về tới Trái Đất: 475 ± 20 °C. Áp suất 90 ± 15 atm là con số tính ra từ nhiệt độ và tốc độ rơi.', s: [['475 °C', 'ĐO ĐƯỢC'], ['90 atm', 'TÍNH RA'], ['1', 'THỨ ĐO ĐƯỢC']]},
  bus: {t: 'Tàu mẹ', d: 'Thân trụ kín chứa máy thu phát, hệ điều khiển hướng, pin; hai tấm pin mặt trời, chảo ăng-ten 2,3 m và động cơ chỉnh quỹ đạo. Nó chở khoang đổ bộ 120 ngày từ Trái Đất, rồi tách ra ở 135 km và cháy rụi trong khí quyển. Kích thước theo Venera 4: mô hình.', s: [['1.180 kg', 'CẢ TÀU'], ['120 ngày', 'BAY TỚI'], ['124', 'LẦN LIÊN LẠC']]},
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
.dark .call span{color:#e3e6e8;text-shadow:0 1px 3px rgba(0,0,0,.85)}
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
const T8 = (x, y, s, fill = C.mute, size = 6.8, anchor = 'start') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="JetBrains Mono" text-anchor="${anchor}">${s}</text>`;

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
  add(`<svg style="position:absolute;left:16px;top:14px" width="56" height="60" viewBox="0 0 56 60"><path d="M10 18 Q28 0 46 18 Z" fill="#fff"/><path d="M12 18 L26 36 M44 18 L30 36 M28 18 V34" stroke="#fff" stroke-width="1.4"/><ellipse cx="28" cy="46" rx="10" ry="11" fill="#fff"/><rect x="25" y="33" width="6" height="4" fill="#fff"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:78px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">V-7</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Venera 7 <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">LIÊN XÔ · NPO LAVOCHKIN · PHÓNG 17/08/1970 · MOLNIYA-M · ĐỔ BỘ SAO KIM 15/12/1970</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1290px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1346px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">475 °C</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">90 ATM<br>23 PHÚT<br>TRÊN ĐẤT</div>`);

  const nightTag = add(`<div class="call" style="left:800px;top:112px;transform:translateX(-50%);text-align:center;opacity:0"><b style="justify-content:center"><i></i>MẶT ĐÊM SAO KIM · THỰC TẾ GẦN NHƯ TỐI ĐEN</b><span>ẢNH ĐƯỢC LÀM SÁNG ĐỂ NHÌN THẤY TÀU</span></div>`);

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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.4px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU NPO LAVOCHKIN, SIDDIQI (NASA SP-2018-4041), D. MITCHELL · KHÍ QUYỂN VIRA · KÍCH THƯỚC, TÀU MẸ, MÀU SẮC, GÓC VÀO: MÔ HÌNH</div>`);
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
  // arrive: Venus with the terminator, the landing point ≈2,000 km into the night, Earth high overhead (sketch)
  const VX = 120;
  const VY = 96;
  const VR = 62;
  let arrBase = `<circle cx="${VX}" cy="${VY}" r="${VR}" fill="#2b2d33"/><path d="M${VX + VR * Math.cos(1.25)} ${VY - VR * Math.sin(1.25)} A${VR} ${VR} 0 0 1 ${VX + VR * Math.cos(-1.25)} ${VY - VR * Math.sin(-1.25)} A${VR * 0.32} ${VR} 0 0 0 ${VX + VR * Math.cos(1.25)} ${VY - VR * Math.sin(1.25)} Z" fill="#e8dcbc"/>`;
  const LX = VX + VR * 0.42;
  const LY = VY + 4;
  arrBase += `<circle cx="${LX}" cy="${LY}" r="3.4" fill="${C.or}" stroke="#fff" stroke-width="1.2"/>` + T8(LX + 8, LY + 18, 'NƠI HẠ CÁNH', C.or, 6.4);
  arrBase += T8(LX + 8, LY + 27, '5° NAM · 351° ĐÔNG', C.mute, 6.2);
  arrBase += `<path d="M${VX + VR + 18} ${VY - 18} l${30} 0" stroke="${C.gold}" stroke-width="1.2"/>` + T8(VX + VR + 50, VY - 15, 'MẶT TRỜI →', C.gold, 6.4, 'end');
  arrBase += T8(VX + VR - 6, VY - VR + 4, 'NGÀY', '#a8946a', 6.4) + T8(VX - 30, VY + 4, 'ĐÊM', '#c9ccd0', 7, 'middle');
  arrBase += T8(LX + 8, LY - 10, '~2.000 KM TỚI', C.mute, 6.2) + T8(LX + 8, LY - 2, 'ĐƯỜNG SÁNG–TỐI', C.mute, 6.2);
  arrBase += T8(0, 176, 'SƠ ĐỒ MINH HOẠ · KHÔNG THEO TỈ LỆ');
  arrBase += T8(0, 186, 'HẠ CÁNH LÚC ĐÊM · TRÁI ĐẤT CAO TRÊN BẦU TRỜI');
  // entry, chute: the VIRA atmosphere, 0-135 km, with the temperature curve and the descent's events
  const AD = {x0: 52, x1: 246, y0: 160, y1: 6};
  const ay = (hk) => AD.y0 - (Math.min(135, Math.max(0, hk)) / 135) * (AD.y0 - AD.y1);
  const ax = (tC) => AD.x0 + ((tC + 100) / 600) * (AD.x1 - AD.x0);
  let atmBase = `<rect x="${AD.x0}" y="${ay(70)}" width="${AD.x1 - AD.x0}" height="${ay(48) - ay(70)}" fill="#ebe6dc"/>` + T8(AD.x1 - 4, ay(70) + 9, 'MÂY AXIT', '#a8946a', 6.2, 'end');
  atmBase += `<line x1="${AD.x0}" y1="${AD.y0}" x2="${AD.x1}" y2="${AD.y0}" stroke="${C.ink}"/><line x1="${AD.x0}" y1="${AD.y0}" x2="${AD.x0}" y2="${AD.y1}" stroke="${C.ink}"/>`;
  {
    let d = '';
    for (let h = 0; h <= 135; h += 1) d += `${h ? 'L' : 'M'}${ax(tempAt(h * 1000) - 273.15).toFixed(1)} ${ay(h).toFixed(1)}`;
    atmBase += `<path d="${d}" fill="none" stroke="${C.gold}" stroke-width="1.2"/>`;
  }
  const hTear = FIT.hTear / 1000;
  const hReef = FIT.hReef / 1000;
  for (const [hk, n] of [[135, '135 · VÀO'], [FIT.chuteH / 1000, `${vn(FIT.chuteH / 1000, 0)} · DÙ RA`], [hReef, `${vn(hReef, 0)} · 200 °C: DÙ BUNG`], [hTear, `${vn(hTear, 0)} · DÙ HỎNG`], [0, '0 · ĐẤT']]) {
    atmBase += `<line x1="${AD.x0 - 3}" y1="${ay(hk).toFixed(1)}" x2="${AD.x0}" y2="${ay(hk).toFixed(1)}" stroke="${C.ink}"/>` + T8(AD.x0 - 5, ay(hk) + 2.5, n.split(' · ')[0], C.mute, 6.2, 'end');
    atmBase += T8(AD.x0 + 4, ay(hk) - 2.5, n.split(' · ')[1], C.mute, 6.0);
  }
  for (const tC of [0, 200, 400]) atmBase += T8(ax(tC), AD.y0 + 9, `${tC}°`, C.gold, 6.2, 'middle');
  atmBase += T8(0, 186, 'KM · VẠCH VÀNG: NHIỆT ĐỘ (VIRA) · ĐỘ CAO CÁC MỐC: MÔ HÌNH');
  // surface: 35 min under the chute at full strength, 23 min on the ground at 3 %
  const SD = {x0: 6, x1: 248, y: 70};
  const sx = (s) => SD.x0 + ((s + 2100) / (2100 + 1500)) * (SD.x1 - SD.x0);
  let surfBase = `<rect x="${SD.x0}" y="${SD.y - 14}" width="${(sx(0) - SD.x0).toFixed(1)}" height="20" fill="#d7dde2" rx="2"/><rect x="${sx(0).toFixed(1)}" y="${SD.y + 4}" width="${(sx(SURF.signal) - sx(0)).toFixed(1)}" height="2" fill="${C.or}"/>`;
  surfBase += `<line x1="${sx(0)}" y1="${SD.y - 22}" x2="${sx(0)}" y2="${SD.y + 14}" stroke="${C.ink}"/>` + T8(sx(0) + 3, SD.y - 24, 'CHẠM ĐẤT', C.ink, 6.4);
  surfBase += T8(SD.x0, SD.y - 24, '35 PHÚT TREO DÙ', C.mute, 6.4) + T8(sx(SURF.signal), SD.y - 4, '23 PHÚT · 3 %', C.or, 6.4, 'end');
  surfBase += T8(SD.x0, SD.y + 28, 'CAO = ĐỘ MẠNH TÍN HIỆU NHẬN ĐƯỢC', C.mute, 6.4);
  surfBase += T8(SD.x0, SD.y + 40, 'BAN ĐẦU TƯỞNG TÀU ĐÃ VỠ KHI CHẠM ĐẤT', C.mute, 6.4);
  surfBase += T8(0, 176, 'XỬ LÝ LẠI BĂNG GHI MỚI THẤY TÍN HIỆU YẾU');
  surfBase += T8(0, 186, 'KÉO DÀI 22 PHÚT 58 GIÂY');

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v, log = false) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const yv = (v) => (log ? Math.log10(Math.max(1, v)) / Math.log10(yMax) : Math.min(yMax, Math.max(0, v)) / yMax);
    const py = (v) => PC.y0 - Math.min(1, Math.max(0, yv(v))) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s) - 10, PC.y0 + 12, t, C.mute, 7.5);
    let d = '';
    for (let i = 0; i <= 300; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 300;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  const CH = {
    entry: chartOf([EV.entry, EV.chute + 2], (s) => stateAt(s).g, 400, [100, 200, 350], [[EV.entry, '135 KM'], [EV.chute - 4, '55 KM']]),
    chute: chartOf([EV.chute, 0], (s) => stateAt(s).v, 40, [10, 20, 30], [[EV.chute + 30, 'DÙ RA'], [EV.tear, 'PHÚT 19'], [-60, 'ĐẤT']]),
    surface: chartOf([-120, 1500], (s) => 100 * signalAt(s), 100, [3, 10, 100], [[-100, 'RƠI'], [0, 'CHẠM'], [SURF.signal - 60, '22:58']], (v) => `${v}%`, true),
  };
  const CHT = {arrive: '', entry: `GIA TỐC HÃM · G (MÔ HÌNH: GÓC VÀO ${vn(FIT.gamma, 0)}° KHỚP 350 G)`, chute: 'TỐC ĐỘ RƠI · M/S (MÔ HÌNH THEO VIRA)', surface: 'ĐỘ MẠNH TÍN HIỆU · % (THANG LOG)'};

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
    arrive: tickSet([[EV.entry - 120, '−2 PHÚT'], [EV.entry, '135 KM · TÁCH']], RANGES.arrive),
    entry: tickSet([[EV.entry, '135 KM'], [EV.peak, '350 G'], [EV.chute, 'DÙ RA']], RANGES.entry),
    chute: tickSet([[EV.chute, 'DÙ RA'], [EV.reef, 'BUNG'], [EV.tear, 'HỎNG'], [EV.collapse, 'XẸP'], [0, 'CHẠM ĐẤT']], RANGES.chute),
    surface: tickSet([[0, 'CHẠM ĐẤT'], [600, '10 PHÚT'], [SURF.signal, 'TẮT']], RANGES.surface),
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
      nightTag.style.opacity = s.night ? '1' : '0';
      date.textContent = x.date;
      phase.textContent = x.phase;
      let rows;
      const chartMark = (c, sv, v) => {
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sv)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      let chartHtml = '';
      const hk = x.h / 1000;
      const rho = rhoAt(x.h);
      if (seq === 'arrive') {
        clock.textContent = `CÒN ${mmss(EV.entry - x.s)} TỚI ĐỘ CAO 135 KM`;
        dia.innerHTML = arrBase;
        tag02.innerHTML = 'TỚI SAO KIM<span class="tag">120 NGÀY BAY</span>';
        const dist = Math.max(0, (EV.entry - x.s) * DESC.v0 * 0.73 + 135e3) / 1000;
        rows = [
          ['ĐỘ CAO', Math.min(1, dist / 1500), `${vn(dist, 0)} km`],
          ['VẬN TỐC', 1, '11,5 km/s'],
          ['CẢ TÀU', 1, '1.180 kg'],
          ['KHOANG ĐỔ BỘ', 0.42, '≈500 kg'],
          ['ĐÃ LÀM LẠNH TỚI', 0.15, '−8 °C'],
          ['PIN ĐÃ SẠC', 1, '100 %'],
        ];
        chartHtml = `<text x="127" y="34" font-size="8" fill="${C.mute}" font-family="JetBrains Mono" text-anchor="middle">TÀU MẸ KHÔNG CÓ LÁ CHẮN NHIỆT</text><text x="127" y="48" font-size="8" fill="${C.mute}" font-family="JetBrains Mono" text-anchor="middle">SẼ CHÁY RỤI KHI VÀO KHÍ QUYỂN</text>`;
      } else if (seq === 'entry' || seq === 'chute') {
        clock.textContent = x.s < 0 ? `${x.clock} UTC · CÒN ${mmss(-x.s)} TỚI LÚC CHẠM ĐẤT` : 'CHẠM ĐẤT 05:34:10 UTC';
        dia.innerHTML = atmBase + `<line x1="${AD.x0}" x2="${AD.x1}" y1="${ay(hk).toFixed(1)}" y2="${ay(hk).toFixed(1)}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${ax(x.tC).toFixed(1)}" cy="${ay(hk).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        if (seq === 'entry') {
          tag02.innerHTML = 'XUYÊN KHÍ QUYỂN<span class="tag">MÔ HÌNH</span>';
          rows = [
            ['ĐỘ CAO', hk / 135, `${vn(hk, 1)} km`],
            ['VẬN TỐC', Math.log10(1 + x.v) / Math.log10(11500), x.v > 1000 ? `${vn(x.v / 1000, 2)} km/s` : `${vn(x.v, 0)} m/s`],
            ['GIA TỐC HÃM', x.g / 350, `${vn(x.g, 0)} g`],
            ['NHIỆT ĐỘ NGOÀI', (x.tC + 50) / 520, `${vn(x.tC, 0)} °C`],
            ['ÁP SUẤT', x.bar / 92, `${vn(x.bar, 3)} bar`],
            ['MẬT ĐỘ KHÍ', rho / 65, `${vn(rho, 3)} kg/m³`],
          ];
          chartHtml = CH.entry.base + chartMark(CH.entry, x.s, x.g);
        } else {
          tag02.innerHTML = 'TREO DÙ<span class="tag">MÔ HÌNH · VIRA</span>';
          const st = {reefed: 'BỊ BUỘC TÚM', open: 'BUNG HẾT', torn: 'HỎNG', bare: 'ĐÃ XẸP', down: 'ĐÃ XẸP'}[x.stage] ?? '—';
          rows = [
            ['ĐỘ CAO', hk / 60, `${vn(hk, hk < 10 ? 2 : 1)} km`],
            ['TỐC ĐỘ RƠI', x.v / 40, `${vn(x.v, 1)} m/s`],
            ['DÙ', {reefed: 0.3, open: 1, torn: 0.5, bare: 0.05, down: 0}[x.stage] ?? 0, st],
            ['NHIỆT ĐỘ NGOÀI', (x.tC + 50) / 520, `${vn(x.tC, 0)} °C`],
            ['ÁP SUẤT', x.bar / 92, `${vn(x.bar, 1)} bar`],
            ['GỬI VỀ ĐƯỢC', 0.3, 'CHỈ NHIỆT ĐỘ'],
          ];
          chartHtml = CH.chute.base + chartMark(CH.chute, x.s, x.v);
        }
      } else {
        clock.textContent = `05:34:10 UTC + ${mmss(x.s)} · ${x.clock} UTC`;
        const px = sx(Math.min(SURF.signal, x.s));
        dia.innerHTML = surfBase + `<circle cx="${px.toFixed(1)}" cy="${SD.y + (x.s < 0 ? -4 : 5)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = 'TRÊN MẶT ĐẤT<span class="tag">5° NAM · 351° ĐÔNG</span>';
        rows = [
          ['NHIỆT ĐỘ ĐO ĐƯỢC', 1, '475 ± 20 °C'],
          ['ÁP SUẤT TÍNH RA', 1, '90 ± 15 atm'],
          ['TÍN HIỆU', signalAt(x.s), `${vn(100 * signalAt(x.s), 0)} %`],
          ['ĐÃ GỬI TỪ MẶT ĐẤT', Math.min(1, x.s / SURF.signal), `${mmss(Math.min(SURF.signal, Math.max(0, x.s)))}`],
          ['GIÓ', 0.1, '< 2,5 m/s'],
          ['NGHIÊNG', x.tip / 90, `~${vn(x.tip, 0)}° (SUY ĐOÁN)`],
        ];
        chartHtml = CH.surface.base + chartMark(CH.surface, x.s, 100 * signalAt(x.s));
      }
      tlTime.textContent = {
        arrive: '15/12/1970 · SAU 120 NGÀY BAY TỪ TRÁI ĐẤT',
        entry: `15/12/1970 · 135 KM → ${vn(FIT.chuteH / 1000, 0)} KM TRONG ${vn(FIT.entryDur, 0)} GIÂY · 11,5 KM/S → 200 M/S`,
        chute: '15/12/1970 · 35 PHÚT TREO DÙ → CHẠM ĐẤT 05:34:10 UTC, ~16,5 M/S',
        surface: '15/12/1970 · 23 PHÚT TÍN HIỆU YẾU TỪ MẶT ĐẤT',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 76).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[seq];
      chart.innerHTML = chartHtml;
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
        const [ax0, ay0] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax0;
        const exx = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax0.toFixed(1)},${ay0.toFixed(1)} ${exx.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax0.toFixed(1)}" cy="${ay0.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
