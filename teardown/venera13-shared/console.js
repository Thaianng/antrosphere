// The Venera 13 console at 1600 x 900, in Vietnamese (BepiColombo's layout): header; 01 the clock, the phase and a
// diagram per sequence (the flyby scheme; the VIRA atmosphere column with the temperature curve and the descent's
// events; the 127 minutes on the ground against the 32 designed); 02 the readouts with a chart (the bus's Δv; the
// braking g; the speed; the soil's composition by X-ray); 03 the part card; 04 sequence; 05 parts; 06 views;
// 07 display; the timeline along the bottom; labels with leaders; the camera's scan.
import {DESC, EV, G0, mmss, presAt, rhoAt, SEP, sepAt, SURF, tempAt, descentAt} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['entry', 'ring', 'sphere', 'cams', 'plate', 'drill'];
export const PART_LABEL = {entry: 'VỎ CẦU', ring: 'VÒNG ĐẾ', sphere: 'LÕI TITAN', cams: 'CAMERA', plate: 'ĐĨA HÃM', drill: 'MŨI KHOAN'};
export const VIEWS = ['hero', 'wide', 'top', 'low'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', top: 'TỪ TRÊN', low: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['sep', 'entry', 'fall', 'surface'];
export const SEQ_LABEL = {sep: 'TÁCH TÀU', entry: 'VÀO KHÍ QUYỂN', fall: 'RƠI', surface: 'MẶT ĐẤT'};
export const RANGES = {sep: [-20, 480], entry: [EV.entry - 10, EV.release], fall: [EV.release, 0], surface: [0, 7700]};

export const CARD = {
  all: {t: 'Venera 13', d: 'Tàu đổ bộ Liên Xô hạ xuống Sao Kim ngày 1/3/1982, nơi nóng 462 °C và áp suất gấp 89 lần Trái Đất. Nó chụp những ảnh màu đầu tiên từ bề mặt Sao Kim, khoan lấy mẫu đá, và gửi dữ liệu suốt 127 phút, gấp 4 lần thiết kế.', s: [['760 kg', 'TÀU ĐỔ BỘ'], ['127 phút', 'GỬI DỮ LIỆU'], ['462 °C', 'BÊN NGOÀI']]},
  entry: {t: 'Quả cầu chịu nhiệt 2,4 m', d: 'Vỏ hai nửa bọc kín tàu đổ bộ khi lao vào khí quyển với 11,2 km/s. Ở 62 km dù bung và hai nửa vỏ tách ra. Tàu mẹ phía dưới chở nó 122 ngày từ Trái Đất, rồi bay ngang Sao Kim ở 36.000 km để chuyển tiếp tín hiệu về nhà.', s: [['2,4 m', 'ĐƯỜNG KÍNH'], ['11,2 km/s', 'VÀO KHÍ QUYỂN'], ['36.000 km', 'TÀU MẸ BAY NGANG']]},
  ring: {t: 'Vòng tiếp đất', d: 'Vòng kim loại rỗng, vỏ đục lỗ, bẹp xuống khi chạm đất để đỡ va chạm. Vành răng cưa quanh vòng mới có từ Venera 13, giữ tàu không xoay tròn khi rơi. 18 thanh chống nối vòng với quả cầu. Đường kính vòng ở đây là mô hình.', s: [['7,5 m/s', 'CHẠM ĐẤT'], ['18', 'THANH CHỐNG'], ['1 lần', 'NẢY LÊN']]},
  sphere: {t: 'Lõi titan 80 cm', d: 'Vỏ chịu áp bằng titan ghép bu-lông, gioăng dây vàng, bọc 12 cm cách nhiệt. Bên trong có khối muối liti nitrat tan ở 30 °C để hút nhiệt. Trước khi tách, tàu được làm lạnh tới −12,3 °C để có thêm thời gian sống.', s: [['80 cm', 'VỎ TITAN'], ['12 cm', 'CÁCH NHIỆT'], ['−12,3 °C', 'LÀM LẠNH TRƯỚC']]},
  cams: {t: 'Hai camera quét', d: 'Không phải máy quay: một gương lắc quét từng cột 252 điểm ảnh, 0,82 giây một cột, nhìn qua ô kính thạch anh dày 10 mm. Mỗi camera quét 180°, qua kính lọc đỏ, lục, lam để ghép ảnh màu. Lần này cả hai nắp ống kính đều bung.', s: [['252', 'ĐIỂM / CỘT'], ['0,82 s', 'MỘT CỘT'], ['180°', 'MỖI CAMERA']]},
  plate: {t: 'Đĩa hãm 2,1 m', d: 'Vành đĩa như vành mũ quanh quả cầu. Sau khi cắt dù ở 47 km, nó là thứ duy nhất hãm tàu suốt gần một giờ rơi: không khí đặc tới mức thế là đủ. Trên đỉnh, ống trụ 0,8 m chứa dù và quấn ăng-ten xoắn phát tín hiệu lên tàu mẹ.', s: [['2,1 m', 'ĐƯỜNG KÍNH'], ['47 km', 'CẮT DÙ'], ['7,5 m/s', 'KHI CHẠM ĐẤT']]},
  drill: {t: 'Mũi khoan và cần đo đất', d: 'Mũi khoan trên vòng đế khoan 2 phút, rồi khí quyển đẩy mẫu đá qua ống vào khoang khóa khí, tới buồng 30 °C để tia X phân tích. Kết quả: đá bazan giàu kali. Bên kia, cần PrOP-V ấn đầu dò xuống đất để đo độ cứng.', s: [['2 phút', 'KHOAN'], ['3 cm', 'SÂU'], ['4,0 %', 'K₂O']]},
};
// Venera 13 soil, wt % [ML-13]
const SOIL = [['SiO₂', 45.1], ['Al₂O₃', 15.8], ['MgO', 11.4], ['FeO', 9.3], ['CaO', 7.1], ['K₂O', 4.0]];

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

  // ------------------------------------------------------------ the camera's scan (under the panels)
  const scan = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;opacity:0"></div>`);

  // ------------------------------------------------------------ header
  const hdr = add(`<div class="hdr"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:16px;top:16px" width="56" height="58" viewBox="0 0 56 58"><path d="M28 6v10" stroke="#fff" stroke-width="2"/><rect x="20" y="16" width="16" height="7" fill="#fff"/><path d="M6 26h44" stroke="#fff" stroke-width="3"/><circle cx="28" cy="36" r="9" fill="#fff"/><path d="M14 52h28M18 52l4-8M38 52l-4-8" stroke="#fff" stroke-width="2.4"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:78px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">V-13</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Venera 13 <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">LIÊN XÔ · NPO LAVOCHKIN · PHÓNG 30/10/1981 · PROTON-K · ĐỔ BỘ SAO KIM 01/03/1982</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1290px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1346px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">462 °C</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">89 ATM<br>127 PHÚT<br>TRÊN ĐẤT</div>`);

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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.4px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU NPO LAVOCHKIN, SIDDIQI (NASA SP-2018-4041), D. MITCHELL · KHÍ QUYỂN VIRA · MỐC GIỜ TRƯỚC KHI CHẠM ĐẤT, VÒNG ĐẾ, MÀU SẮC: MÔ HÌNH</div>`);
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
  // sep: the flyby scheme (NOT to scale): the sphere's path hits Venus, the bus's path misses by 36,000 km
  const VX = 196;
  const VY = 92;
  let sepBase = `<circle cx="${VX}" cy="${VY}" r="30" fill="#e6dcc0"/><path d="M${VX} ${VY - 30} A30 30 0 0 0 ${VX} ${VY + 30} Z" fill="#c9bea0"/>` + T8(VX, VY + 44, 'SAO KIM', C.mute, 6.6, 'middle');
  sepBase += `<path d="M6 120 Q90 112 ${VX - 26} ${VY + 10}" fill="none" stroke="${C.or}" stroke-width="1.4" stroke-dasharray="3 2"/>`;
  sepBase += `<path d="M6 120 Q60 116 96 96 Q150 52 250 30" fill="none" stroke="${C.ink}" stroke-width="1"/>`;
  sepBase += T8(140, 40, 'TÀU MẸ · BAY NGANG 36.000 KM', C.ink, 6.4) + T8(60, 138, 'QUẢ CẦU ĐỔ BỘ', C.or, 6.4);
  sepBase += `<circle cx="22" cy="119" r="3" fill="${C.ink}"/>` + T8(4, 108, 'TÁCH 27/2', C.mute, 6.2);
  sepBase += T8(0, 176, 'SƠ ĐỒ MINH HOẠ · KHÔNG THEO TỈ LỆ');
  sepBase += T8(0, 186, 'TÀU MẸ ĐỐT 224 M/S ĐỂ ĐỔI SANG ĐƯỜNG BAY NGANG');
  // entry, fall: the VIRA atmosphere, 0-125 km, with the temperature curve
  const AD = {x0: 52, x1: 246, y0: 160, y1: 6};
  const ay = (hk) => AD.y0 - (Math.min(125, Math.max(0, hk)) / 125) * (AD.y0 - AD.y1);
  const ax = (tC) => AD.x0 + ((tC + 100) / 600) * (AD.x1 - AD.x0);
  let atmBase = `<rect x="${AD.x0}" y="${ay(70)}" width="${AD.x1 - AD.x0}" height="${ay(48) - ay(70)}" fill="#efe6cf"/>` + T8(AD.x1 - 4, ay(70) + 9, 'MÂY AXIT', '#a8946a', 6.2, 'end');
  atmBase += `<line x1="${AD.x0}" y1="${AD.y0}" x2="${AD.x1}" y2="${AD.y0}" stroke="${C.ink}"/><line x1="${AD.x0}" y1="${AD.y0}" x2="${AD.x0}" y2="${AD.y1}" stroke="${C.ink}"/>`;
  {
    let d = '';
    for (let h = 0; h <= 125; h += 1) d += `${h ? 'L' : 'M'}${ax(tempAt((h + 1.9) * 1000) - 273.15).toFixed(1)} ${ay(h).toFixed(1)}`;
    atmBase += `<path d="${d}" fill="none" stroke="${C.gold}" stroke-width="1.2"/>`;
  }
  for (const [hk, n] of [[125, '125 · VÀO'], [62, '62 · BUNG DÙ'], [47, '47 · CẮT DÙ'], [0, '0 · ĐẤT']]) {
    atmBase += `<line x1="${AD.x0 - 3}" y1="${ay(hk - 1.9).toFixed(1)}" x2="${AD.x0}" y2="${ay(hk - 1.9).toFixed(1)}" stroke="${C.ink}"/>` + T8(AD.x0 - 5, ay(hk - 1.9) + 2.5, n.split(' · ')[0], C.mute, 6.2, 'end');
    atmBase += T8(AD.x0 + 4, ay(hk - 1.9) - 2.5, n.split(' · ')[1], C.mute, 6.0);
  }
  for (const tC of [0, 200, 400]) atmBase += T8(ax(tC), AD.y0 + 9, `${tC}°`, C.gold, 6.2, 'middle');
  atmBase += T8(0, 176, '').replace('<text', '<text') + T8(0, 186, 'KM TRÊN MẶT ĐẤT · VẠCH VÀNG: NHIỆT ĐỘ (VIRA)');
  // surface: 127 minutes against the design's 32
  const SD = {x0: 6, x1: 248, y: 70};
  const sx = (s) => SD.x0 + (s / 7620) * (SD.x1 - SD.x0);
  let surfBase = `<rect x="${SD.x0}" y="${SD.y - 6}" width="${SD.x1 - SD.x0}" height="12" fill="#eef1f3" rx="2"/><rect x="${SD.x0}" y="${SD.y - 6}" width="${(sx(1920) - SD.x0).toFixed(1)}" height="12" fill="#d7dde2" rx="2"/>`;
  surfBase += `<line x1="${sx(1920)}" y1="${SD.y - 14}" x2="${sx(1920)}" y2="${SD.y + 14}" stroke="${C.ink}"/>` + T8(sx(1920) + 3, SD.y - 16, 'THIẾT KẾ 32 PHÚT', C.ink, 6.4);
  surfBase += T8(SD.x1, SD.y - 16, '127 PHÚT', C.or, 6.4, 'end');
  surfBase += T8(SD.x0, SD.y + 26, '0:32 KHOAN · 4:00 CAMERA BẮT ĐẦU QUÉT', C.mute, 6.4);
  surfBase += T8(SD.x0, SD.y + 38, 'NGỪNG THU: LỆNH TỪ TRÁI ĐẤT KHI TÀU MẸ BAY XA', C.mute, 6.4);
  surfBase += T8(0, 176, 'THỜI GIAN GỬI DỮ LIỆU TỪ MẶT ĐẤT');
  surfBase += T8(0, 186, 'GẤP ~4 LẦN THIẾT KẾ');

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s) - 10, PC.y0 + 12, t, C.mute, 7.5);
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 200;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  const ENTRY_R = [EV.entry, EV.entry + 45];
  const CH = {
    sep: chartOf([300, 440], (s) => sepAt(s).dv, 240, [100, 200], [[360, 'ĐỐT'], [420, '+60 S']]),
    entry: chartOf(ENTRY_R, (s) => descentAt(s).g, 160, [50, 100, 150], [[EV.entry, '125 KM'], [EV.entry + 16, ''], [EV.chute, '62 KM']]),
    fall: chartOf([EV.release, 0], (s) => descentAt(s).v, 20, [5, 10, 15], [[EV.release, '47 KM'], [-1800, '−30 PHÚT'], [-10, 'ĐẤT']]),
  };
  const soilBase = (() => {
    let b = '';
    SOIL.forEach(([n, v], i) => {
      const x = 8 + i * 41;
      const h = (v / 50) * 52;
      b += `<rect x="${x}" y="${(60 - h).toFixed(1)}" width="26" height="${h.toFixed(1)}" fill="${n === 'K₂O' ? C.or : '#b8c0c7'}"/>` + T8(x + 13, 70, n, n === 'K₂O' ? C.or : C.mute, 6.6, 'middle') + T8(x + 13, 56 - h, vn(v, 1), C.ink, 6.6, 'middle');
    });
    return b;
  })();
  const CHT = {sep: 'TÀU MẸ: VẬN TỐC ĐÃ THÊM · M/S', entry: 'GIA TỐC HÃM · G (MÔ HÌNH, GÓC VÀO −18,5°)', fall: 'VẬN TỐC RƠI · M/S (MÔ HÌNH THEO VIRA)', surface: 'MẪU ĐÁ · % KHỐI LƯỢNG (PHÂN TÍCH TIA X)'};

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
    sep: tickSet([[0, 'TÁCH'], [SEP.burn0, 'TÀU MẸ ĐỐT'], [SEP.burn0 + SEP.burn, 'XONG']], RANGES.sep),
    entry: tickSet([[EV.entry, '125 KM'], [EV.chute, '62 KM · DÙ'], [EV.release, '47 KM']], RANGES.entry),
    fall: tickSet([[EV.release, 'CẮT DÙ'], [-1800, '−30 PHÚT'], [0, 'CHẠM ĐẤT']], RANGES.fall),
    surface: tickSet([[0, 'CHẠM ĐẤT'], [SURF.cam0, 'CAMERA'], [SURF.design, '32 PHÚT'], [SURF.end, '127 PHÚT']], RANGES.surface),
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
      // the scan: columns revealed left to right, a bright line at the edge (camera 1's sweep, simulated)
      if (s.scan && s.scan.lines > 0) {
        const k = s.scan.sweeps > 0 ? 1 : s.scan.scan;
        const X = (k * 1600).toFixed(1);
        scan.style.opacity = '1';
        scan.innerHTML = `<div style="position:absolute;left:${X}px;top:0;right:0;bottom:0;background:#0c0806"></div>` +
          (k < 1 ? `<div style="position:absolute;left:${X}px;top:0;width:2px;height:900px;background:#ffd9a8;box-shadow:0 0 12px #ffb46a"></div>` : '') +
          `<div class="call" style="left:800px;top:154px;transform:translateX(-50%);text-align:center"><b style="justify-content:center;color:#f4f6f8;text-shadow:0 1px 3px #000"><i></i>MÔ PHỎNG GÓC NHÌN CAMERA 1 · KHÔNG PHẢI ẢNH THẬT</b><span style="color:#e3e6e8;text-shadow:0 1px 3px #000">QUÉT TỪNG CỘT 252 ĐIỂM · 0,82 GIÂY MỘT CỘT · ${vn(Math.min(1000, Math.floor(s.scan.lines)), 0)} / ~1.000 CỘT CHO 180°</span></div>`;
      } else if (s.scan) {
        scan.style.opacity = '1';
        scan.innerHTML = `<div style="position:absolute;inset:0;background:#0c0806"></div><div class="call" style="left:800px;top:440px;transform:translateX(-50%);text-align:center"><b style="justify-content:center;color:#f4f6f8"><i></i>CAMERA CHỜ 4 PHÚT CHO MŨI KHOAN</b></div>`;
      } else scan.style.opacity = '0';
      date.textContent = x.date;
      phase.textContent = x.phase;
      let rows;
      let mark = '';
      const chartMark = (c, sv, v) => {
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sv)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      let chartHtml = '';
      if (seq === 'sep') {
        clock.textContent = x.s < 0 ? `27/02/1982 · TRƯỚC KHI TÁCH` : `SAU KHI TÁCH ${mmss(x.s)} · CÒN ~2 NGÀY TỚI SAO KIM`;
        const k = Math.min(1, Math.max(0, x.s / 480));
        dia.innerHTML = sepBase + `<circle cx="${(22 + k * 60).toFixed(1)}" cy="${(119 - k * 6).toFixed(1)}" r="3.6" fill="${C.or}" stroke="#fff" stroke-width="1.2"/>`;
        tag02.innerHTML = 'TÁCH KHỎI TÀU MẸ<span class="tag">GIỜ TÁCH: MÔ HÌNH</span>';
        rows = [
          ['CÁCH TÀU MẸ', Math.min(1, x.d / 150), `${vn(x.d, 0)} m`],
          ['TÀU MẸ XOAY', x.slew / 90, `${vn(x.slew, 0)}°`],
          ['ĐỘNG CƠ', x.burning ? 1 : 0, x.burning ? 'ĐANG ĐỐT' : x.dv > 1 ? 'TẮT' : 'CHỜ'],
          ['ΔV TÀU MẸ', x.dv / SEP.dv, `${vn(x.dv, 1)} m/s`],
          ['NHIÊN LIỆU ĐỐT', (SEP.m0 - x.m) / 218, `${vn(SEP.m0 - x.m, 0)} kg`],
          ['TRONG QUẢ CẦU', 0.2, '−12,3 °C'],
        ];
        chartHtml = CH.sep.base + chartMark(CH.sep, x.s, x.dv);
      } else if (seq === 'entry' || seq === 'fall') {
        clock.textContent = x.s < 0 ? `CÒN ${mmss(-x.s)} TỚI LÚC CHẠM ĐẤT · ƯỚC TÍNH` : 'CHẠM ĐẤT 03:57:21 UTC';
        const hk = x.alt / 1000;
        dia.innerHTML = atmBase + `<line x1="${AD.x0}" x2="${AD.x1}" y1="${ay(hk).toFixed(1)}" y2="${ay(hk).toFixed(1)}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${ax(x.tC).toFixed(1)}" cy="${ay(hk).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = seq === 'entry' ? 'XUYÊN KHÍ QUYỂN<span class="tag">MÔ HÌNH</span>' : 'RƠI TỰ DO<span class="tag">MÔ HÌNH · VIRA</span>';
        const rho = rhoAt(x.h);
        rows = [
          ['ĐỘ CAO', hk / 125, `${vn(hk, hk < 10 ? 2 : 1)} km`],
          ['VẬN TỐC', Math.log10(1 + x.v) / Math.log10(11200), x.v > 1000 ? `${vn(x.v / 1000, 2)} km/s` : `${vn(x.v, 1)} m/s`],
          ['GIA TỐC HÃM', x.g / 140, `${vn(x.g, 0)} g`],
          ['NHIỆT ĐỘ NGOÀI', (x.tC + 50) / 520, `${vn(x.tC, 0)} °C`],
          ['ÁP SUẤT', x.bar / 92, x.bar < 1 ? `${vn(x.bar, 3)} bar` : `${vn(x.bar, 1)} bar`],
          ['MẬT ĐỘ KHÍ', rho / 65, `${vn(rho, rho < 1 ? 3 : 1)} kg/m³`],
        ];
        if (seq === 'entry') chartHtml = CH.entry.base + chartMark(CH.entry, x.s, x.g);
        else chartHtml = CH.fall.base + chartMark(CH.fall, x.s, x.v);
        void G0;
        void presAt;
        void DESC;
      } else {
        clock.textContent = `03:57:21 UTC + ${mmss(x.s)} · ${x.clock} UTC`;
        const px = sx(Math.min(7620, x.s));
        dia.innerHTML = surfBase + `<rect x="${SD.x0}" y="${SD.y - 3}" width="${(px - SD.x0).toFixed(1)}" height="6" fill="${C.or}" rx="1"/><circle cx="${px.toFixed(1)}" cy="${SD.y}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = 'TRÊN MẶT ĐẤT<span class="tag">7,5° NAM · 303° ĐÔNG</span>';
        rows = [
          ['NHIỆT ĐỘ NGOÀI', 1, '462 °C'],
          ['ÁP SUẤT', 1, '89 atm'],
          ['GIÓ', 0.1, '0,3–0,6 m/s'],
          ['MŨI KHOAN', x.drill, x.drill <= 0 ? 'CHỜ' : x.drill < 1 ? `${vn(x.drill * 100, 0)} %` : 'XONG'],
          ['CỘT ẢNH ĐÃ QUÉT', Math.min(1, x.lines / 2000), vn(Math.floor(x.lines), 0)],
          ['ĐÃ GỬI', Math.min(1, x.s / 7620), `${vn(Math.min(127, x.s / 60), 0)} phút`],
        ];
        const done = x.s > SURF.drill0 + SURF.drill + 30;
        chartHtml = done ? soilBase : `<text x="127" y="38" font-size="8" fill="${C.mute}" font-family="JetBrains Mono" text-anchor="middle">${x.s < SURF.drill0 ? 'CHỜ MŨI KHOAN' : 'ĐANG KHOAN VÀ PHÂN TÍCH…'}</text>`;
      }
      tlTime.textContent = {
        sep: '27/02/1982 · HAI NGÀY TRƯỚC KHI TỚI SAO KIM',
        entry: '01/03/1982 · ~62 PHÚT TRƯỚC KHI CHẠM ĐẤT · 11,2 KM/S',
        fall: '01/03/1982 · CẮT DÙ Ở 47 KM → CHẠM ĐẤT 03:57:21 UTC, 7,5 M/S',
        surface: '01/03/1982 · 127 PHÚT DỮ LIỆU (THIẾT KẾ 32 PHÚT)',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 76).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[seq];
      chart.innerHTML = chartHtml;
      void mark;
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
