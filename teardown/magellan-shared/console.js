// The Magellan console at 1600 x 900, in Vietnamese (Solar Orbiter's layout): header; 01 the clock, the phase and a
// diagram per sequence (VOI: the path to scale with the zone hidden from Earth; mapping: the coverage map; aerobraking:
// the orbit shrinking to scale; the end: the bus voltage); 02 the readouts with a chart; 03 the part card; 04 sequence;
// 05 parts; 06 views; 07 display; the timeline along the bottom; labels with leaders; the black card after the end.
import {AERO, aeroAt, END, endAt, MAP, mmss, orbitAt, RV, VOI, VOIC, voiAt, voiConic} from './mission.js';
import RADAR_URL from './venus-radar-map.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['hga', 'alta', 'fem', 'prop', 'srm', 'wings'];
export const PART_LABEL = {hga: 'CHẢO', alta: 'ĐO CAO', fem: 'RADAR', prop: 'THÂN', srm: 'STAR 48B', wings: 'CÁNH PIN'};
export const VIEWS = ['hero', 'wide', 'top', 'under'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'radar', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', radar: 'ẢNH RADAR', orbit: 'XOAY'};
export const SEQS = ['voi', 'map', 'aero', 'end'];
export const SEQ_LABEL = {voi: 'VÀO QUỸ ĐẠO', map: 'VẼ BẢN ĐỒ', aero: 'PHANH KHÍ', end: 'KẾT THÚC'};
export const RANGES = {voi: [-900, 1400], map: [0, 760], aero: [-3, 74], end: [-840, 36]};

export const CARD = {
  all: {t: 'Magellan', d: 'Tàu NASA vẽ bản đồ Sao Kim bằng radar xuyên qua lớp mây dày. Dựng phần lớn từ đồ dự phòng của Voyager, Galileo, Mariner 9; chỉ khoảng 30 % là mới. Từ 1990 đến 1994 nó vẽ 98 % bề mặt, chi tiết tới cỡ 100 m.', s: [['3.450 kg', 'LÚC PHÓNG'], ['98 %', 'BỀ MẶT'], ['15.032', 'VÒNG CUỐI']]},
  hga: {t: 'Chảo 3,7 m', d: 'Đồ dự phòng của Voyager: sợi graphite trên tổ ong nhôm, sơn trắng. Nó vừa gửi dữ liệu về Trái Đất, vừa là ăng-ten của radar khẩu độ tổng hợp: nghiêng sang một bên đường bay, chiếu xung 2,385 GHz xuống và nghe tiếng vọng.', s: [['3,7 m', 'ĐƯỜNG KÍNH'], ['0,6°', 'CHÙM BĂNG X'], ['268 kbit/s', 'TẢI XUỐNG']]},
  alta: {t: 'Loa đo độ cao', d: 'Loa nhôm dài 1,5 m, miệng 0,6 × 0,3 m, gắn bên khoang thiết bị dưới chảo. Chùm hình quạt luôn có một phần chĩa thẳng xuống (nadir) để đo độ cao địa hình, trong khi chảo nhìn chếch sang bên. Góc gắn trên mô hình là ước tính.', s: [['1,5 m', 'CHIỀU DÀI'], ['6,8 kg', 'KHỐI LƯỢNG'], ['THẲNG XUỐNG', 'HƯỚNG']]},
  fem: {t: 'Khoang thiết bị trước', d: 'Hộp 1,7 × 1,0 × 1,3 m dưới chảo: máy radar của Hughes, máy phát, 3 bánh đà giữ hướng, con quay, máy dò sao, pin. Hai mặt có cửa chớp phủ gương để tản nhiệt. Cắt lớp: giá radar và bánh đà, vị trí bên trong là minh hoạ.', s: [['154 kg', 'MÁY RADAR'], ['3', 'BÁNH ĐÀ'], ['2 × 30 Ah', 'PIN NiCd']]},
  prop: {t: 'Thân 10 cạnh và động cơ', d: 'Thân là đồ dự phòng của Voyager, bình hydrazine titan nằm giữa. Bốn cần chìa ra mang bốn cụm động cơ: mỗi cụm 2 máy 445 N đẩy, 1 máy 22 N xoay, 3 máy 0,9 N chỉnh hướng; tổng 24 máy. Ăng-ten nón trên nóc lấy từ Mariner 9.', s: [['24', 'ĐỘNG CƠ NHỎ'], ['132,5 kg', 'HYDRAZINE'], ['≈4,4 m', 'VÒNG CẦN']]},
  srm: {t: 'Động cơ Star 48B', d: 'Động cơ nhiên liệu rắn 2.146 kg, trong đó 2.014 kg là thuốc đẩy. Ngày 10/8/1990 nó đốt 84 giây sau lưng Sao Kim, hãm tàu từ 11,0 xuống 8,35 km/s. Vài tuần sau, bốn bu-lông nổ thả nó trôi đi cùng một phần giàn đỡ.', s: [['≈68 kN', 'LỰC ĐẨY TB'], ['84 s', 'THỜI GIAN ĐỐT'], ['2,65 km/s', 'GIẢM TỐC']]},
  wings: {t: 'Hai tấm pin 2,5 × 2,5 m', d: 'Tổng 12,6 m², khoảng 1.200 W. Mặt trước xen dải gương (35 %) để tấm pin không nóng quá 115 °C, mặt sau toàn gương. Mỗi tấm xoay gần trọn vòng quanh cần. Năm 1994 chúng được xoay ngược nhau như cánh cối xay gió.', s: [['1.200 W', 'CÔNG SUẤT'], ['12,6 m²', 'DIỆN TÍCH'], ['10 m', 'SẢI CÁNH']]},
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
  add(`<svg style="position:absolute;left:16px;top:18px" width="58" height="52" viewBox="0 0 58 52"><path d="M10 14 Q29 26 48 14" stroke="#fff" stroke-width="3" fill="none"/><rect x="22" y="20" width="14" height="12" fill="#fff"/><path d="M2 26h20M36 26h20" stroke="#fff" stroke-width="3"/><path d="M29 32v14" stroke="#fff" stroke-width="1.6"/><path d="M24 46h10" stroke="#fff" stroke-width="2"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:80px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">MGN</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Magellan <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · JPL · PHÓNG 04/05/1989 · TÀU CON THOI ATLANTIS · VẼ BẢN ĐỒ SAO KIM 1990–1994</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1372px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">98 %</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">BỀ MẶT<br>SAO KIM<br>ĐÃ VẼ</div>`);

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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.6px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU JPL (MAGELLAN GUIDE 1990), NSSDC · ẢNH RADAR: USGS C3-MDIR · GÓC CÁNH PIN, LOA ĐO CAO, THỨ TỰ DẢI QUÉT: MÔ HÌNH</div>`);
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

  // ------------------------------------------------------------ the black card after the last signal
  const fadeEl = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#000;opacity:0;z-index:40"></div>`);
  const card = add(`<div style="position:absolute;left:0;top:360px;width:1600px;text-align:center;opacity:0;z-index:41;color:#f4f6f8">
    <div class="mo" style="font-size:12px;letter-spacing:3px;color:#c9d0d6">12/10/1994 · 10:02 UTC · VÒNG THỨ 15.032</div>
    <div style="font-size:34px;font-weight:700;margin-top:14px;letter-spacing:-.4px">Tín hiệu cuối cùng của Magellan</div>
    <div class="mo" style="font-size:11px;letter-spacing:2px;margin-top:16px;color:#c9d0d6">5 NĂM 5 THÁNG · HƠN 15.000 VÒNG · 98 % BỀ MẶT SAO KIM</div></div>`);

  // ------------------------------------------------------------ 01 diagrams
  // VOI: the path to scale in its plane (periapsis to the right), and the zone hidden from Earth. Earth's direction is
  // solved from the two sourced times: the craft goes behind Venus at s = -180 (16:41) and comes out at s = 1,320
  // (17:06) [JPL-VOI]; e = (cos b cos f, cos b sin f, sin b), hidden where |p|^2 - (p.e)^2 < R^2 and p.e < 0.
  const VD = {cx: 168, cy: 82, k: 70 / (RV + 4000e3)};
  const pOf = (s) => {
    const c = voiConic(s);
    return [c.r * Math.cos(c.nu), c.r * Math.sin(c.nu)];
  };
  const EARTH = (() => {
    const p1 = pOf(VOI.los);
    const p2 = pOf(VOI.aos);
    let best = [1e30, 0, 0];
    for (let fi = 0; fi < 720; fi++)
      for (let bi = 0; bi < 90; bi++) {
        const f = (fi / 720) * Math.PI * 2;
        const b = (bi / 90) * (Math.PI / 2);
        const ex = Math.cos(b) * Math.cos(f);
        const ey = Math.cos(b) * Math.sin(f);
        let err = 0;
        for (const p of [p1, p2]) {
          const pe = p[0] * ex + p[1] * ey;
          if (pe > 0) err += 1e30;
          const d = Math.sqrt(Math.max(0, p[0] * p[0] + p[1] * p[1] - pe * pe));
          err += (d - RV) ** 2;
        }
        if (err < best[0]) best = [err, f, b];
      }
    return {f: best[1], b: best[2]};
  })();
  const vpt = (x, y) => [VD.cx + x * VD.k, VD.cy - y * VD.k];
  let voiBase = '';
  {
    // the hidden zone: in the plane, |p_perp|^2 + (p.u)^2 sin^2 b < R^2 behind Venus (u = Earth's direction in the plane)
    const u = [Math.cos(EARTH.f), Math.sin(EARTH.f)];
    const n = [-u[1], u[0]];
    const L = Math.min(RV * 6, RV / Math.max(0.05, Math.sin(EARTH.b)));
    let d = '';
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI;
      const par = -Math.sin(a) * L;
      const perp = Math.cos(a) * RV;
      const [x, y] = vpt(par * u[0] + perp * n[0], par * u[1] + perp * n[1]);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    voiBase += `<path d="${d}Z" fill="#2a2f35" opacity=".12"/>`;
    const [ax, ay] = vpt(u[0] * RV * 1.25, u[1] * RV * 1.25);
    const [bx, by] = vpt(u[0] * RV * 1.9, u[1] * RV * 1.9);
    voiBase += `<defs><marker id="ar" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L6 3L0 6Z" fill="${C.blue}"/></marker></defs>`;
    voiBase += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${C.blue}" stroke-width="1.2" marker-end="url(#ar)"/>`;
    voiBase += T8(bx - 30, by + (by < VD.cy ? -4 : 10), 'TRÁI ĐẤT', C.blue, 6.4);
    voiBase += `<circle cx="${VD.cx}" cy="${VD.cy}" r="${(RV * VD.k).toFixed(1)}" fill="#e6dcc0"/>`;
    let h = '';
    let e = '';
    for (let s = -900; s <= 1400; s += 10) {
      const [x, y] = vpt(...pOf(s));
      if (s <= VOIC.tp) h += `${h ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      if (s >= VOIC.tp) e += `${e ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    voiBase += `<path d="${h}" fill="none" stroke="${C.ink}" stroke-width="1" stroke-dasharray="3 2"/><path d="${e}" fill="none" stroke="${C.or}" stroke-width="1.4"/>`;
    voiBase += T8(0, 176, 'ĐƯỜNG BAY THEO TỈ LỆ · VÙNG XÁM: TRÁI ĐẤT KHÔNG THẤY');
    voiBase += T8(0, 186, 'HƯỚNG TRÁI ĐẤT SUY RA TỪ GIỜ MẤT/CÓ LẠI TÍN HIỆU');
  }
  // the mapping: the real radar map, revealed by the swept longitudes (a persistent svg, the clip rects updated)
  const MW = 254;
  const MH = 127;
  const mapSvg = add(`<svg style="position:absolute;left:42px;top:240px;display:none" width="${MW}" height="${MH + 60}">
    <defs><clipPath id="mc"><rect id="mc1a" x="0" y="0" width="0" height="0"/><rect id="mc1b" x="0" y="0" width="0" height="0"/><rect id="mc2a" x="0" y="0" width="0" height="0"/><rect id="mc2b" x="0" y="0" width="0" height="0"/></clipPath></defs>
    <rect x="0" y="0" width="${MW}" height="${MH}" fill="#e9e1cb"/>
    <image href="${RADAR_URL}" x="0" y="0" width="${MW}" height="${MH}" preserveAspectRatio="none" clip-path="url(#mc)" style="filter:sepia(.75) saturate(1.6) brightness(1.05)"/>
    <line id="mnow" x1="0" x2="0" y1="0" y2="${MH}" stroke="${C.or}" stroke-width="1.6"/>
    <rect x="0" y="0" width="${MW}" height="${MH}" fill="none" stroke="${C.faint}"/>
    ${T8(0, MH + 12, '−180°')}${T8(MW / 2 - 4, MH + 12, '0°')}${T8(MW - 26, MH + 12, '+180°')}
    ${T8(0, MH + 34, 'ẢNH RADAR THẬT (USGS) · DẢI ĐÃ QUÉT: MÔ HÌNH')}${T8(0, MH + 44, 'MÀU NỀN: CHƯA QUÉT · % ĐÃ VẼ: NSSDC')}</svg>`);
  const mapCov = ['mc1a', 'mc1b', 'mc2a', 'mc2b'].map((id) => mapSvg.querySelector(`#${id}`));
  const mapNow = mapSvg.querySelector('#mnow');
  const yLat = (lat) => ((90 - lat) / 180) * MH;
  const xLon = (lonDeg) => (((((lonDeg + 180) % 360) + 360) % 360) / 360) * MW;
  /** a lon band [lon0, lon0 + span] split across the seam into two rects */
  const band = (ra, rb, lon0, spanDeg, lat0, lat1) => {
    const x0 = xLon(lon0);
    const w = (Math.min(360, spanDeg) / 360) * MW;
    const y0 = yLat(lat1);
    const h = yLat(lat0) - y0;
    const w1 = Math.min(w, MW - x0);
    ra.setAttribute('x', x0.toFixed(1));
    ra.setAttribute('y', y0.toFixed(1));
    ra.setAttribute('width', w1.toFixed(1));
    ra.setAttribute('height', h.toFixed(1));
    rb.setAttribute('x', '0');
    rb.setAttribute('y', y0.toFixed(1));
    rb.setAttribute('width', Math.max(0, w - w1).toFixed(1));
    rb.setAttribute('height', h.toFixed(1));
  };
  // aerobraking: the orbit to scale (periapsis to the right), the start dashed
  const AD = {cx: 150, cy: 82, k: 76 / (RV + AERO.Q0)};
  const ellSvg = (q, Q, style) => {
    const rp = RV + q;
    const ra = RV + Q;
    const a = (rp + ra) / 2;
    const b = Math.sqrt(rp * ra);
    const cx = AD.cx - (a - rp) * AD.k;
    return `<ellipse cx="${cx.toFixed(1)}" cy="${AD.cy}" rx="${(a * AD.k).toFixed(1)}" ry="${(b * AD.k).toFixed(1)}" fill="none" ${style}/>`;
  };
  let aeroBase = ellSvg(AERO.q, AERO.Q0, `stroke="${C.mute}" stroke-dasharray="3 2" stroke-width=".9"`) + `<circle cx="${AD.cx}" cy="${AD.cy}" r="${(RV * AD.k).toFixed(1)}" fill="#e6dcc0"/>`;
  aeroBase += T8(0, 176, 'QUỸ ĐẠO THEO TỈ LỆ · NÉT ĐỨT: 25/5/1993');
  aeroBase += T8(0, 186, 'MỖI LẦN QUA ĐIỂM GẦN, KHÍ QUYỂN HÃM MỘT CHÚT');
  // the end: the bus voltage on a scale, the floor at 24 V where attitude control goes
  const EV = {x0: 14, x1: 240, y: 60, v0: 18, v1: 30};
  const vx = (v) => EV.x0 + ((v - EV.v0) / (EV.v1 - EV.v0)) * (EV.x1 - EV.x0);
  let endBase = `<rect x="${EV.x0}" y="${EV.y}" width="${EV.x1 - EV.x0}" height="14" rx="2" fill="#eef1f3" stroke="${C.faint}"/>`;
  endBase += `<rect x="${EV.x0}" y="${EV.y}" width="${(vx(24) - EV.x0).toFixed(1)}" height="14" fill="${C.or}" opacity=".12"/>`;
  endBase += `<line x1="${vx(24).toFixed(1)}" x2="${vx(24).toFixed(1)}" y1="${EV.y - 8}" y2="${EV.y + 22}" stroke="${C.or}" stroke-dasharray="2 2"/>` + T8(vx(24) - 40, EV.y - 22, 'DƯỚI 24 V: MẤT ĐIỀU KHIỂN', C.or, 6.4);
  for (const v of [18, 20, 22, 24, 26, 28, 30]) endBase += T8(vx(v) - 5, EV.y + 30, `${v}`, C.mute, 6.8);
  endBase += T8(0, 176, 'ĐIỆN ÁP THANH CÁI · 24,7 V SAU 5 VÒNG, 20,4 V LÚC CUỐI');
  endBase += T8(0, 186, 'GIỮA CÁC MỐC: MÔ HÌNH');
  const windSvg = (wind, a) => {
    // the arrays seen along the arms: two strokes turned opposite ways
    const cx = 128;
    const cy = 128;
    const L = 34;
    const r = (a * Math.PI) / 180;
    return `<line x1="${cx - 6}" y1="${cy}" x2="${(cx - 6 - L * Math.cos(r)).toFixed(1)}" y2="${(cy - L * Math.sin(r)).toFixed(1)}" stroke="${C.ink}" stroke-width="3"/>` +
      `<line x1="${cx + 6}" y1="${cy}" x2="${(cx + 6 + L * Math.cos(r)).toFixed(1)}" y2="${(cy - L * Math.sin(r)).toFixed(1)}" stroke="${C.ink}" stroke-width="3"/>` +
      `<rect x="${cx - 6}" y="${cy - 6}" width="12" height="12" fill="${C.ink}"/>` + T8(cx + 46, cy + 3, wind ? 'CỐI XAY GIÓ' : 'GÓC CÁNH: MÔ HÌNH', C.mute, 6.4);
  };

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
    return {base: b, px, py, R};
  };
  const CR = {voi: [-900, 1400], map: [0, 760], aero: [0, 72], end: [0, 36]};
  const CH = {
    voi: chartOf(CR.voi, (s) => voiAt(s).v / 1000, 12, [4, 8, 12], [[-900, '−15 PH'], [0, 'ĐỐT'], [1320, 'CÓ LẠI']]),
    map: chartOf(CR.map, (d) => orbitAt(d).cov, 100, [25, 50, 75, 100], [[0, '9/1990'], [243, '5/1991'], [486, '1/1992'], [729, '9/1992']], (v) => `${v}`),
    aero: chartOf(CR.aero, (d) => aeroAt(d).Q / 1e6, 9, [3, 6, 9], [[0, '25/5'], [35, '7/1993'], [70, '3/8']], (v) => `${v}k`),
    end: chartOf(CR.end, (h) => endAt(h).volt - 18, 12, [2, 6, 10], [[0, '11/10'], [16, '16:00'], [34, '12/10']], (v) => `${v + 18}`),
  };
  const CHT = {voi: 'VẬN TỐC · KM/S', map: 'ĐÃ VẼ ĐƯỢC · % BỀ MẶT (NSSDC)', aero: 'ĐIỂM XA NHẤT · NGHÌN KM', end: 'ĐIỆN ÁP · V'};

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
    voi: tickSet([[VOI.los, 'MẤT TÍN HIỆU'], [0, 'ĐỐT'], [84, 'TẮT'], [VOI.aos, 'CÓ LẠI']], RANGES.voi),
    map: tickSet([[0, '15/9/1990'], [242, '15/5/1991'], [486, '14/1/1992'], [729, '13/9/1992']], RANGES.map),
    aero: tickSet([[0, '25/5/1993'], [70, '3/8/1993']], RANGES.aero),
    end: tickSet([[-840, 'CỐI XAY GIÓ 9/1994'], [0, '11/10'], [34.03, 'TÍN HIỆU CUỐI']], RANGES.end),
  };
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = RANGES[seq];
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);
  const L0D = -30; // the first strip's longitude (stage.js L0): MODEL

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
      const fd = s.fade ?? 0;
      fadeEl.style.opacity = String(fd);
      card.style.opacity = String(Math.max(0, (fd - 0.4) / 0.5));
      date.textContent = x.date;
      phase.textContent = x.phase;
      let rows;
      const chartMark = (v, sx) => {
        const c = CH[seq];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      let mark = '';
      mapSvg.style.display = seq === 'map' ? 'block' : 'none';
      dia.style.display = seq === 'map' ? 'none' : 'block';
      if (seq === 'voi') {
        clock.textContent = `${x.clock} UTC · ${x.s < 0 ? 'TRƯỚC KHI ĐỐT ' + mmss(-x.s) : 'SAU KHI ĐỐT ' + mmss(x.s)}`;
        const [px, py] = vpt(...pOf(x.s));
        dia.innerHTML = voiBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${x.hidden ? C.mute : C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = 'VÀO QUỸ ĐẠO<span class="tag">TỐC ĐỘ GIỮA KỲ: MÔ HÌNH</span>';
        rows = [
          ['VẬN TỐC', x.v / 11500, `${vn(x.v / 1000, 2)} km/s`],
          ['ĐÃ HÃM', x.dv / 2650, `${vn(x.dv / 1000, 2)} km/s`],
          ['KHỐI LƯỢNG', x.m / 3450, `${vn(x.m, 0)} kg`],
          ['ĐỘ CAO', Math.sqrt(Math.max(0, x.alt) / 4.2e6), `${vn(x.alt / 1000, 0)} km`],
          ['ĐỘNG CƠ', x.burning ? 1 : 0, x.burning ? 'ĐANG ĐỐT' : x.s < 0 ? 'CHỜ' : 'TẮT'],
          ['TÍN HIỆU', x.hidden ? 0 : 1, x.hidden ? 'MẤT' : 'CÓ'],
        ];
        mark = chartMark(x.v / 1000, x.s);
      } else if (seq === 'map') {
        clock.textContent = `NGÀY ${vn(Math.floor(x.day))} · VÒNG ${vn(Math.floor(x.orbits) + 1)} · ${x.look === 'right' ? 'NHÌN PHẢI' : 'NHÌN TRÁI'}`;
        const d = x.day;
        const span1 = Math.min(1, d / 243) * 360;
        const span2 = Math.min(1, Math.max(0, (d - 243) / 243)) * 360;
        band(mapCov[0], mapCov[1], L0D, span1, MAP.latBot, 90);
        band(mapCov[2], mapCov[3], L0D, span2, -90, MAP.latBot);
        const nowLon = L0D + (d < 243 ? span1 : d < 486 ? span2 : (((d - 486) / 243) % 1) * 360);
        mapNow.setAttribute('x1', xLon(nowLon).toFixed(1));
        mapNow.setAttribute('x2', xLon(nowLon).toFixed(1));
        mapNow.style.opacity = d < 729 ? '1' : '0';
        tag02.innerHTML = 'VẼ BẢN ĐỒ<span class="tag">GIỮA CÁC MỐC: MÔ HÌNH</span>';
        rows = [
          ['NGÀY', d / 760, vn(Math.floor(d))],
          ['CHU KỲ', Math.min(x.cycle, 4) / 4, x.cycle > 3 ? 'TRỌNG LỰC' : `${x.cycle} / 3`],
          ['SỐ VÒNG', x.orbits / 5400, vn(Math.floor(x.orbits))],
          ['ĐÃ VẼ', x.cov / 100, `${vn(x.cov, 1)} %`],
          ['MỖI VÒNG', 0.3, 'DẢI ~25 KM'],
          ['CHI TIẾT', 0.6, '~120–300 m'],
        ];
        mark = chartMark(x.cov, d);
      } else if (seq === 'aero') {
        clock.textContent = `NGÀY ${vn(Math.max(0, Math.floor(x.day)))} / 70 · MỘT VÒNG ${mmss(x.P)}`;
        dia.innerHTML = aeroBase + ellSvg(x.q, x.Q, `stroke="${C.or}" stroke-width="1.5"`) + `<circle cx="${(AD.cx + (RV + x.q) * AD.k).toFixed(1)}" cy="${AD.cy}" r="3.5" fill="${C.or}"/>`;
        tag02.innerHTML = 'PHANH BẰNG KHÍ QUYỂN<span class="tag">ĐƯỜNG CONG: MÔ HÌNH</span>';
        rows = [
          ['ĐIỂM XA', x.Q / AERO.Q0, `${vn(x.Q / 1000, 0)} km`],
          ['ĐIỂM GẦN', x.q / 300e3, `${vn(x.q / 1000, 0)} km`],
          ['MỘT VÒNG', x.P / 11800, mmss(x.P)],
          ['NGÀY', Math.max(0, x.day) / 70, vn(Math.max(0, Math.floor(x.day)))],
          ['TRƯỚC', 1, '3 giờ 16 phút'],
          ['SAU', 94 / 196, '94 phút'],
        ];
        mark = chartMark(x.Q / 1e6, x.day);
      } else {
        clock.textContent = x.wind ? 'THÁNG 9/1994 · THÍ NGHIỆM CỐI XAY GIÓ' : `${x.clock} UTC · ${x.lost ? 'ĐÃ MẤT TÍN HIỆU' : 'CÒN ' + mmss(END.los - x.s * 3600)}`;
        const vv = x.volt;
        dia.innerHTML = endBase + `<rect x="${EV.x0}" y="${EV.y}" width="${Math.max(0, vx(vv) - EV.x0).toFixed(1)}" height="14" rx="2" fill="${vv < 24 ? C.or : C.ink}"/>` + T8(vx(vv) - 12, EV.y - 4, `${vn(vv, 1)} V`, vv < 24 ? C.or : C.ink, 8) + windSvg(x.wind, 35);
        tag02.innerHTML = 'NHỮNG VÒNG CUỐI<span class="tag">GÓC CÁNH: MÔ HÌNH</span>';
        rows = [
          ['ĐIỂM GẦN', x.q / 200e3, `${vn(x.q / 1000, 1)} km`],
          ['ĐIỆN ÁP', (vv - 18) / 12, `${vn(vv, 1)} V`],
          ['CÁNH PIN', x.wind ? 0.5 : 126 / 130, x.wind ? '—' : '126 °C'],
          ['NGƯỠNG', 0.5, '24 V'],
          ['VÒNG CUỐI', 1, '15.032'],
          ['TÍN HIỆU', x.lost ? 0 : 1, x.lost ? 'MẤT' : 'CÓ'],
        ];
        mark = x.wind ? '' : chartMark(vv - 18, x.h);
      }
      tlTime.textContent = {
        voi: '10/08/1990 · MẤT TÍN HIỆU 16:41 UTC · ĐỐT ≈16:44 · CÓ LẠI 17:06 UTC',
        map: '15/09/1990 → 13/09/1992 · BA CHU KỲ 243 NGÀY · 83,7 % → 96 % → 98 %',
        aero: '25/05 → 03/08/1993 · ĐIỂM XA 8.467 KM → 541 KM · LẦN ĐẦU Ở HÀNH TINH KHÁC',
        end: '09/1994 CỐI XAY GIÓ · 12/10/1994 10:02 UTC TÍN HIỆU CUỐI = 17:02 GIỜ HÀ NỘI',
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
