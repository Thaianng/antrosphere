// The Viking 1 Orbiter console at 1600 x 900, in Vietnamese (Mars 3's layout): header; 01 the clock, the phase and a
// diagram per sequence (the orbits drawn to scale from O'Neil et al. Table 1; the burn and the mosaic as sketches);
// 02 readouts with a chart; 03 the part card; 04-07 buttons; the 35A72 picture panel; the timeline; captions; labels;
// the closing card.
import {DEORBIT, ENTRY, hms, dmy, kepler, mmss, MOI, moiAt, ORB_LAND, ORB_MOI, ORB_PHO, ORB_SYNC, planeXY, RM, T, vn} from './mission.js';
import {FACE} from './pictures.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', blue: '#2f6fa3', green: '#2f9e6b', mars: '#c2643c'};
export const PARTS = ['bus', 'prop', 'wings', 'hga', 'scan', 'capsule'];
export const PART_LABEL = {bus: 'THÂN TÀU', prop: 'ĐỘNG CƠ', wings: 'CÁNH PIN', hga: 'ĂNG-TEN', scan: 'BỆ QUÉT', capsule: 'TÀU ĐỔ BỘ'};
export const VIEWS = ['hero', 'wide', 'top', 'low'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', top: 'TỪ TRÊN', low: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['moi', 'orbit', 'chryse', 'sep', 'relay', 'face', 'phobos'];
export const SEQ_LABEL = {moi: 'VÀO QUỸ ĐẠO', orbit: 'QUỸ ĐẠO', chryse: 'BÃI ĐÁP', sep: 'THẢ TÀU', relay: 'TIẾP SÓNG', face: 'CYDONIA', phobos: 'PHOBOS'};
const CH0 = ORB_SYNC.tp + ORB_SYNC.P - 200;
export const RANGES = {
  moi: [T.moiIgn - 300, T.moiEnd + 120],
  orbit: [T.moiEnd + 300, T.mot1End + 0.5 * ORB_SYNC.P],
  chryse: [CH0, CH0 + 30 + 24 * 4.48 + 25],
  sep: [T.sep - 20, T.sep + 700],
  relay: [T.sep + 700, T.td + 1200],
  face: [T.face - 70, T.face + 60],
  phobos: [-60, 60],
};

export const CARD = {
  all: {t: 'Viking 1 Orbiter · 1976', d: 'Tàu quỹ đạo của NASA chở tàu đổ bộ Viking 1 tới Sao Hỏa. Nó chụp ảnh tìm bãi đáp, thả tàu đổ bộ ngày 20/7/1976, làm trạm tiếp sóng cho nó, rồi chụp gần khắp hành tinh. Thiết kế cho 90 ngày, nó làm việc 4 năm, tới 7/8/1980.', s: [['3.333 kg', 'LÚC TỚI NƠI'], ['9,75 m', 'SẢI CÁNH'], ['4 năm', 'QUANH SAO HỎA']]},
  bus: {t: 'Thân tám cạnh', d: 'Vòng tám cạnh cao 0,46 m chia 16 khoang: máy tính, hai máy ghi băng (mỗi cuộn 1.280 Mbit), pin, máy vô tuyến. Khoang nóng có cửa chớp nhôm đánh bóng, tự mở khi nóng lên. Hai bình nitơ 7 kg cấp khí cho 12 vòi nhỏ giữ hướng.', s: [['16', 'KHOANG'], ['0,46 m', 'CAO'], ['12', 'VÒI NITƠ']]},
  prop: {t: 'Động cơ và nhiên liệu', d: 'Hai bình Ø 0,9 m chứa MMH và N2O4, hai chất tự bốc cháy khi gặp nhau; một bình heli đẩy chúng vào động cơ 1,34 kN trên khớp xoay ±8,9°. Trên đường tới, heli rò rỉ: tàu phải hãm thêm hai lần và tới muộn 6–7 giờ. Cắt lớp: mức nhiên liệu là mô hình.', s: [['1,34 kN', 'LỰC ĐẨY'], ['1,1 km/s', 'HÃM KHI TỚI'], ['37:36', 'PHÚT ĐỐT']]},
  wings: {t: 'Bốn cánh pin', d: 'Bốn cánh, mỗi cánh hai tấm 1,57 × 1,23 m, tổng 34.800 tế bào silic 2 × 2 cm. Lúc phóng gập dọc thân, tới nơi bung ra, sải 9,75 m. Đầu cánh có vòi khí nitơ giữ hướng; sau một tấm là ăng-ten xoắn UHF 381 MHz để nghe tàu đổ bộ.', s: [['9,75 m', 'SẢI'], ['34.800', 'TẾ BÀO'], ['381 MHz', 'TIẾP SÓNG']]},
  hga: {t: 'Ăng-ten', d: 'Chảo 1,47 m trên khớp hai trục, quay về Trái Đất để gửi ảnh và dữ liệu; một ăng-ten thấp dự phòng trên cột phía Mặt Trời. Tàu đổ bộ gửi lên tàu quỹ đạo, tàu quỹ đạo ghi băng rồi phát lại về Trái Đất.', s: [['1,47 m', 'CHẢO'], ['2 trục', 'KHỚP XOAY'], ['4 kbit/s', 'PHÁT LẠI']]},
  scan: {t: 'Bệ quét', d: 'Bệ xoay hai trục mang hai máy ảnh vidicon (ống kính 475 mm, mỗi ảnh 1.056 dòng × 1.182 điểm, 40 × 44 km từ 1.500 km), máy đo nhiệt IRTM và máy đo hơi nước MAWD. Hai máy chụp xen nhau, cứ 4,48 giây một ảnh. Hai tàu quỹ đạo Viking chụp 52.663 ảnh, phủ khoảng 97 % Sao Hỏa.', s: [['475 mm', 'ỐNG KÍNH'], ['4,48 s', 'MỘT ẢNH'], ['52.663', 'ẢNH (2 TÀU)']]},
  capsule: {t: 'Tàu đổ bộ trong vỏ', d: 'Tàu đổ bộ Viking 1 nằm trong nón hãm 3,54 m (70°) và nắp sau, treo dưới tàu quỹ đạo trên một khung giàn. Đế vỏ che sinh học ở lại tàu quỹ đạo khi tách ngày 20/7 và bị bỏ đi hôm sau. Tách ra, tàu quỹ đạo nhẹ đi 1.056 kg.', s: [['3,54 m', 'NÓN HÃM'], ['1.056 kg', 'TÁCH RA'], ['20/07/1976', 'NGÀY TÁCH']]},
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
.cap{position:absolute;left:330px;width:960px;text-align:center;font-size:17px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.9),0 0 12px rgba(0,0,0,.6)}
.film .ctl{display:none!important}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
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
  // the badge: the octagonal bus with its four wings and the dish
  add(`<svg style="position:absolute;left:12px;top:14px" width="62" height="60" viewBox="0 0 62 60"><path d="M24 22h14l6 6v6l-6 6H24l-6-6v-6z" fill="#fff"/><path d="M4 31h12M46 31h12M31 4v14M31 44v12" stroke="#fff" stroke-width="6"/><circle cx="47" cy="47" r="6" fill="none" stroke="#fff" stroke-width="2"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:80px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">VO-1</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Viking 1 Orbiter <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · JPL · PHÓNG 20/08/1975 · TITAN IIIE-CENTAUR · VÀO QUỸ ĐẠO 19/06/1976</div>`);
  add(`<div class="sm" style="position:absolute;left:990px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1258px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1312px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">4 NĂM</div>`);
  add(`<div style="position:absolute;left:1452px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1466px;top:34px;line-height:14px;letter-spacing:2px">QUANH SAO HỎA<br>THIẾT KẾ<br>90 NGÀY</div>`);

  // ------------------------------------------------------------ 01
  panel(28, 112, 282, 318, 'NHIỆM VỤ', '01');
  const date = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const clock = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:228px;width:254px;height:1px;background:${C.line}"></div>`);
  const dia = add(`<svg style="position:absolute;left:42px;top:234px;overflow:hidden" width="254" height="190"></svg>`);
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
  panel(1313, 112, 258, 236, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:9.6px;line-height:1.42;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:282px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:292px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:294px;font-size:13px;font-weight:700;white-space:nowrap"></div>`);
    const n = add(`<div class="sm" style="position:absolute;left:${x}px;top:317px;font-size:8px;letter-spacing:.8px"></div>`);
    return {v, n};
  });

  // ------------------------------------------------------------ 04-07 buttons
  const btn = {};
  CTL = true;
  panel(1313, 360, 258, 108, 'CHUỖI', '04');
  add(`<div style="position:absolute;left:1327px;top:395px;width:230px;height:60px;border-radius:5px;background:#e9edf0"></div>`);
  {
    const rows = [SEQS.slice(0, 4), SEQS.slice(4)];
    rows.forEach((row, r) => {
      const ws = row.map((k) => SEQ_LABEL[k].length * 5.4 + 10);
      const tot = ws.reduce((a, b) => a + b, 0);
      let x = 1329;
      row.forEach((k, i) => {
        const w = (ws[i] / tot) * 226;
        btn[`seq:${k}`] = add(`<div class="bt" style="left:${x.toFixed(1)}px;top:${398 + r * 28}px;width:${w.toFixed(1)}px;height:24px;padding:0;border:none;background:transparent;font-size:7.6px;letter-spacing:.1px">${SEQ_LABEL[k]}</div>`);
        x += w;
      });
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
  panel(1313, 480, 258, 136, 'XEM TỪNG PHẦN', '05');
  btnRow(PARTS, PART_LABEL, 1327, 516);
  panel(1313, 628, 258, 106, 'GÓC NHÌN', '06');
  btnRow(VIEWS, VIEW_LABEL, 1327, 664);
  panel(1313, 746, 258, 106, 'HIỂN THỊ', '07');
  btnRow(DISPLAY, DISPLAY_LABEL, 1327, 782);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.2px;font-size:8.2px">SỐ LIỆU JPL VFT-022 (NASA CR-153744), O'NEIL ET AL. (JPL 78-38), NASA RP-1027, SP-4212, SP-441 · ẢNH 35A72: NASA/JPL · BẢN ĐỒ: SOLAR SYSTEM SCOPE (CC BY 4.0) · KINH ĐỘ QUỸ ĐẠO, HƯỚNG BAY, PHOBOS: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ captions, labels, the pointer
  const cap = add(`<div class="cap" style="top:700px;opacity:0"></div>`);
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

  // ------------------------------------------------------------ the 35A72 panel
  const pic = add(`<div style="position:absolute;left:760px;top:150px;width:500px;height:440px;display:none"></div>`);
  pic.appendChild(el(`<div class="cp" style="left:0;top:0;width:500px;height:440px"></div>`));
  pic.appendChild(el(`<div class="ph" style="left:14px;top:13px"><i></i>ẢNH THẬT · KHUNG 35A72</div>`));
  pic.appendChild(el(`<div class="pn" style="right:14px;top:15px">25/07/1976</div>`));
  const picBox = el(`<div style="position:absolute;left:14px;top:38px;width:472px;height:348px;background:#0d0f12;overflow:hidden"></div>`);
  const picImg = el(`<img src="${FACE}" style="position:absolute;left:0;top:0;width:472px;height:348px">`);
  // the scan: the frame read out line by line (1,056 lines in 8.96 s [S])
  const picMask = el(`<div style="position:absolute;left:0;right:0;bottom:0;background:#0d0f12"></div>`);
  const picRing = el(`<div style="position:absolute;left:279px;top:118px;width:58px;height:58px;border:1.5px solid ${C.or};border-radius:50%;opacity:0"></div>`);
  picBox.append(picImg, picMask, picRing);
  pic.appendChild(picBox);
  pic.appendChild(el(`<div style="position:absolute;left:14px;top:394px;width:472px;font-size:9.6px;line-height:1.42;color:#4b555e">Đốm đen là lỗi bit khi truyền. Ngay chú thích của NASA năm 1976 đã viết: một khối đá lớn, bóng nắng tạo ảo giác mắt, mũi, miệng. Ảnh Mars Global Surveyor 1998 (4,3 m) và 2001 (1,56 m mỗi điểm ảnh): một ngọn núi mòn.</div>`));
  pic.appendChild(el(`<div class="sm" style="position:absolute;left:14px;top:424px;font-size:7.6px">NASA/JPL · PIA01141 · ĐÃ CẮT · ≈47 M MỖI ĐIỂM ẢNH</div>`));

  // ------------------------------------------------------------ the closing card
  const fadeEl = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#000;opacity:0;z-index:40"></div>`);
  const card = add(`<div style="position:absolute;left:0;top:340px;width:1600px;text-align:center;opacity:0;z-index:41;color:#f4f6f8">
    <div class="mo" style="font-size:12px;letter-spacing:3px;color:#c9d0d6">19/06/1976 – 07/08/1980 · GẦN 1.500 VÒNG QUANH SAO HỎA</div>
    <div style="font-size:34px;font-weight:700;margin-top:14px;letter-spacing:-.4px">Người dẫn đường cho tàu đổ bộ đầu tiên của Mỹ</div>
    <div class="mo" style="font-size:11px;letter-spacing:2px;margin-top:16px;color:#c9d0d6">HẾT KHÍ NITƠ GIỮ HƯỚNG · TẮT MÁY 7/8/1980 · ĐƯỢC ĐẨY LÊN QUỸ ĐẠO CAO ĐỂ KHÔNG RƠI XUỐNG SAO HỎA</div></div>`);

  // ------------------------------------------------------------ 01 diagrams
  // the orbits to scale in their plane: periapsis to the right
  const orbDia = (list, scaleOrb, marks, notes, extra = '') => {
    const s = 236 / (2 * scaleOrb.a);
    const cx = 9 + scaleOrb.ra * s;
    const cy = 78;
    let b = `<circle cx="${cx.toFixed(1)}" cy="${cy}" r="${(RM * s).toFixed(1)}" fill="#e8c9a6" stroke="${C.mars}" stroke-width="1"/>`;
    for (const [o, col, w, dash] of list) {
      let d = '';
      for (let i = 0; i <= 180; i++) {
        const [x, y] = planeXY(o, (i / 180) * Math.PI * 2);
        d += `${i ? 'L' : 'M'}${(cx + x * s).toFixed(1)} ${(cy - y * s).toFixed(1)}`;
      }
      b += `<path d="${d}Z" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? 'stroke-dasharray="3 3"' : ''}/>`;
    }
    b += extra.replace(/CX/g, cx).replace(/CY/g, cy).replace(/SS/g, s);
    for (const [o, nu, col, r] of marks) {
      const [x, y] = planeXY(o, nu);
      b += `<circle cx="${(cx + x * s).toFixed(1)}" cy="${(cy - y * s).toFixed(1)}" r="${r}" fill="${col}" stroke="#fff" stroke-width="1.4"/>`;
    }
    notes.forEach((n, i) => (b += T8(0, 166 + i * 10, n)));
    return b;
  };
  const moiDia = (x) => {
    // the approach hyperbola (sketch) bending into the ellipse; the burn arc thick
    let b = `<circle cx="170" cy="78" r="22" fill="#e8c9a6" stroke="${C.mars}" stroke-width="1"/>`;
    b += `<path d="M10 8 Q150 30 196 70" fill="none" stroke="${C.mute}" stroke-width="1" stroke-dasharray="3 3"/>`;
    b += `<path d="M196 70 Q214 120 170 128 Q60 140 30 90 Q20 60 60 46 Q120 30 196 70" fill="none" stroke="${C.faint}" stroke-width="1"/>`;
    b += `<path d="M176 50 Q192 58 198 76 Q200 92 192 104" fill="none" stroke="${C.or}" stroke-width="3" stroke-dasharray="${(x.k * 64).toFixed(1)} 200"/>`;
    b += T8(8, 24, 'ĐƯỜNG TỚI (HYPERBOL)', C.mute, 6);
    b += T8(176, 44, 'ĐỐT', C.or, 6.4);
    b += T8(40, 154, 'QUỸ ĐẠO 42 GIỜ', C.mute, 6);
    b += T8(0, 176, 'SƠ ĐỒ, KHÔNG THEO TỈ LỆ');
    b += T8(0, 186, 'LẦN ĐỐT CẮT NGANG CẬN ĐIỂM 22:54 (O’NEIL ET AL.)');
    return b;
  };
  const chryseDia = (n) => {
    let b = '';
    const w = 30;
    const h = 33;
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 6; c++) {
        const idx = r * 6 + (r % 2 ? 5 - c : c);
        const on = idx < n;
        b += `<rect x="${(37 + c * w).toFixed(1)}" y="${(10 + (3 - r) * h).toFixed(1)}" width="${w - 2}" height="${h - 2}" fill="${on ? '#f4d2bf' : '#f1f3f5'}" stroke="${on ? C.or : C.faint}" stroke-width="${on ? 1.2 : 0.8}"/>`;
      }
    b += `<circle cx="127" cy="76" r="3" fill="${C.ink}"/>` + T8(133, 74, 'A-1', C.ink, 6.4);
    b += T8(0, 166, 'MỖI KHUNG 40 × 44 KM TỪ 1.500 KM · 4,48 S MỘT ẢNH');
    b += T8(0, 176, 'GHÉP 6 × 4 KHUNG: MINH HỌA THEO KÍCH THƯỚC THẬT');
    b += T8(0, 186, 'BÃI A-1 (19,5° B, 34° T) QUÁ GỒ GHỀ → DỜI 575 KM VỀ TÂY');
    return b;
  };
  const faceDia = (shot) => {
    let b = `<rect x="57" y="8" width="140" height="125" fill="${shot ? '#f4d2bf' : '#f1f3f5'}" stroke="${shot ? C.or : C.faint}" stroke-width="1.2"/>`;
    b += `<circle cx="140" cy="54" r="${(140 / 55) * 0.75}" fill="${C.ink}"/>` + T8(146, 52, '1,5 KM', C.ink, 6.4);
    b += T8(60, 146, '55 × 49 KM (1.182 × 1.056 ĐIỂM)', C.mute, 6.2);
    b += T8(0, 166, 'TỪ 1.873 KM: 25 µRAD × 1.873 KM ≈ 47 M MỖI ĐIỂM');
    b += T8(0, 176, 'ẢNH CHỤP KHI TÌM BÃI ĐÁP CHO VIKING 2');
    b += T8(0, 186, 'MẶT TRỜI CAO ≈20° · BÓNG DÀI');
    return b;
  };
  const phoExtra = `<circle cx="CX" cy="CY" r="${(9378e3).toString()}" transform="" fill="none"/>`;
  void phoExtra;

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v, n = 200) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s) - 10, PC.y0 + 12, t, C.mute, 7.5);
    let d = '';
    for (let i = 0; i <= n; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / n;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  const orbH = (c) => kepler(c < T.mot1 ? ORB_MOI : ORB_SYNC, c).h / 1e6;
  const frames = (c) => Math.max(0, Math.min(24, (c - (CH0 + 30)) / 4.48));
  const CH = {
    moi: chartOf(RANGES.moi, (c) => moiAt(c).h / 1e6, 8, [2, 4, 6, 8], [[T.moiIgn, 'ĐỐT'], [T.moiPeri, '22:54'], [T.moiEnd, 'TẮT']], (v) => `${v}k`),
    orbit: chartOf(RANGES.orbit, orbH, 55, [10, 30, 50], [[ORB_MOI.tp + ORB_MOI.P / 2, 'VIỄN'], [T.mot1, 'MOT-1']], (v) => `${v}k`, 400),
    chryse: chartOf(RANGES.chryse, frames, 24, [8, 16, 24], [[CH0 + 30, 'ẢNH 1'], [CH0 + 30 + 24 * 4.48, 'ẢNH 24']], (v) => `${v}`),
    sep: chartOf([T.sep - 20, T.td + 1200], (c) => kepler(ORB_LAND, c).h / 1e6, 20, [5, 10, 15, 20], [[T.sep, 'TÁCH'], [T.td, 'CHẠM ĐẤT']], (v) => `${v}k`),
    phobos: chartOf(RANGES.phobos, (s) => Math.hypot(88, 2.2 * s), 140, [40, 88, 140], [[-60, '−60 S'], [0, '88 KM'], [60, '+60 S']], (v) => `${v}`),
  };
  CH.relay = CH.sep;
  // the Face: the pixel size in 1976, 1998, 2001 (log bars) [S/E]
  const faceChart = (() => {
    let b = '';
    const L = (m) => (Math.log10(m) + 0.5) / 2.3;
    [[47, '1976 VIKING', C.or], [4.3, '1998 MGS', C.ink], [1.56, '2001 MGS', C.ink]].forEach(([m, t, col], i) => {
      const y = 8 + i * 20;
      b += T8(0, y + 8, t, C.mute, 7.2) + `<rect x="78" y="${y}" width="${(L(m) * 150).toFixed(1)}" height="10" fill="${col}"/>` + T8(84 + L(m) * 150, y + 8, `${vn(m, m < 10 ? (m < 2 ? 2 : 1) : 0)} M`, C.ink, 7.4);
    });
    return b;
  })();
  const CHT = {moi: 'ĐỘ CAO · NGHÌN KM · MÔ HÌNH (HYPERBOL)', orbit: 'ĐỘ CAO · NGHÌN KM', chryse: 'SỐ ẢNH ĐÃ CHỤP', sep: 'ĐỘ CAO TÀU QUỸ ĐẠO · NGHÌN KM', relay: 'ĐỘ CAO TÀU QUỸ ĐẠO · NGHÌN KM', face: 'MỖI ĐIỂM ẢNH = BAO NHIÊU MÉT', phobos: 'KHOẢNG CÁCH TỚI PHOBOS · KM'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  // the whole mission for the tour: 1976-1980
  const YR = [T.moiIgn - 86400 * 20, T.end + 86400 * 20];
  const TICKS = {
    moi: tickSet([[T.moiIgn, 'ĐÁNH LỬA 22:20:43'], [T.moiPeri, 'CẬN ĐIỂM'], [T.moiEnd, 'TẮT 22:58:19']], RANGES.moi),
    orbit: tickSet([[ORB_MOI.tp + ORB_MOI.P / 2, 'VIỄN ĐIỂM 50.351 KM'], [T.mot1, 'MOT-1 · 21/06'], [T.mot1End + 0.5 * ORB_SYNC.P - 600, 'VIỄN ĐIỂM 32.596']], RANGES.orbit),
    chryse: tickSet([[CH0 + 30, 'ẢNH ĐẦU'], [CH0 + 30 + 24 * 4.48, 'ẢNH 24']], RANGES.chryse),
    sep: tickSet([[T.sep, 'TÁCH 08:32:15'], [T.sep + 421, 'TÀU ĐỔ BỘ ĐỐT RỜI QUỸ ĐẠO']], RANGES.sep),
    relay: tickSet([[ENTRY.c, 'VÀO KHÍ QUYỂN'], [T.td, 'CHẠM ĐẤT 11:53:06'], [T.td + 600, 'CẬN ĐIỂM'], [T.img1Ert - 1141, 'PHÁT ẢNH VỀ']], RANGES.relay),
    face: tickSet([[T.face, 'CHỤP 35A72 · 15:25']], RANGES.face),
    phobos: tickSet([[0, 'GẦN NHẤT 88 KM']], RANGES.phobos),
    tour: tickSet([[T.moiIgn, '19/06/76'], [T.sep, '20/07'], [T.phobos, 'PHOBOS 02/77'], [T.end, 'TẮT MÁY 07/08/1980']], YR),
  };
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = seq === 'tour' ? YR : RANGES[seq];
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);
  const chartMark = (cseq, v, sx2) => {
    const c = CH[cseq];
    const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx2)));
    return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
  };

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
      let rows;
      let mark = '';
      let chartHtml = null;
      const showPic = seq === 'face' && !s.focus && x.c >= T.face - 0.5;
      pic.style.display = showPic ? 'block' : 'none';
      if (showPic) {
        const k = Math.min(1, (x.c - T.face) / 8.96);
        picMask.style.top = `${(k * 348).toFixed(1)}px`;
        picRing.style.opacity = String(Math.max(0, Math.min(1, (x.c - T.face - 14) / 4)));
      }
      cap.textContent = s.caption ?? '';
      cap.style.opacity = String(s.capO ?? 0);
      cap.style.top = '700px';
      let tlKey = seq;
      let tlK = 0;
      const c = x.c;
      if (seq === 'moi') {
        date.textContent = dmy(c);
        clock.textContent = c < T.moiIgn ? `${hms(c)} UTC · CÒN ${mmss(T.moiIgn - c)} TỚI LÚC ĐỐT` : `${hms(c)} UTC · ĐÃ ĐỐT ${mmss(x.burned)}`;
        phase.textContent = c < T.moiIgn ? 'QUAY ĐỘNG CƠ VỀ PHÍA TRƯỚC · CHỜ ĐÁNH LỬA' : x.on ? 'ĐỘNG CƠ ĐANG ĐỐT · PHANH ĐỂ SAO HỎA BẮT LẤY' : 'TẮT MÁY · ĐÃ VÀO QUỸ ĐẠO';
        dia.innerHTML = moiDia(x);
        tag02.innerHTML = 'VÀO QUỸ ĐẠO<span class="tag">MÔ HÌNH</span>';
        rows = [
          ['THỜI GIAN ĐỐT', x.burned / T.moiDur, `${mmss(x.burned)} / 37:36`],
          ['ĐÃ HÃM', x.dv / MOI.dv, `${vn(x.dv, 0)} m/s`],
          ['NHIÊN LIỆU', x.prop / MOI.prop, `${vn(x.prop, 0)} kg`],
          ['KHỐI LƯỢNG', x.mass / MOI.m0, `${vn(x.mass, 0)} kg`],
          ['ĐỘ CAO', x.h / 8e6, `${vn(x.h / 1000, 0)} km`],
          ['VẬN TỐC', x.v / 5000, `${vn(x.v / 1000, 2)} km/s`],
        ];
        mark = chartMark('moi', x.h / 1e6, c);
        tlK = xOf('moi', c);
      } else if (seq === 'orbit') {
        const o = x.o;
        date.textContent = dmy(c);
        clock.textContent = `${hms(c)} UTC · VÒNG ${o === ORB_MOI ? '42,35 GIỜ' : '24,66 GIỜ'}`;
        phase.textContent = x.burn ? 'MOT-1: ĐỐT 2 PHÚT 11 GIÂY Ở CẬN ĐIỂM · −80 M/S' : x.mot1 ? 'MỖI VÒNG ĐÚNG MỘT NGÀY SAO HỎA: QUA CHRYSE MỖI NGÀY' : 'QUỸ ĐẠO ĐẦU: XA NHẤT 50.351 KM';
        dia.innerHTML = orbDia([[ORB_MOI, x.mot1 ? C.faint : C.ink, 1, x.mot1], ...(x.mot1 ? [[ORB_SYNC, C.or, 1.4, false]] : [])], ORB_MOI, [[o, x.k.nu, C.or, 4]], ['THEO TỈ LỆ · MẶT PHẲNG QUỸ ĐẠO', 'O’NEIL ET AL. 1979, BẢNG 1 (A, E)', 'HƯỚNG TRONG KHÔNG GIAN: MINH HỌA']);
        tag02.innerHTML = 'QUỸ ĐẠO';
        rows = [
          ['ĐỘ CAO', x.k.h / 5.1e7, `${vn(x.k.h / 1000, 0)} km`],
          ['VẬN TỐC', x.k.v / 4200, `${vn(x.k.v / 1000, 2)} km/s`],
          ['CẬN ĐIỂM', 1513 / 50351, '1.513 km'],
          ['VIỄN ĐIỂM', o.ha / 5.1e7, `${vn(o.ha / 1000, 0)} km`],
          ['CHU KỲ', o.P / 152500, `${vn(o.P / 3600, 2)} giờ`],
          ['MOT-1', x.mot1 ? 1 : 0, x.burn ? 'ĐANG ĐỐT' : x.mot1 ? '−80 m/s · XONG' : 'CHỜ'],
        ];
        mark = chartMark('orbit', x.k.h / 1e6, c);
        tlK = xOf('orbit', c);
      } else if (seq === 'chryse') {
        date.textContent = '22/06/1976';
        clock.textContent = `QUA CẬN ĐIỂM · ẢNH ${Math.floor(x.frames)} / 24`;
        phase.textContent = 'CHỤP BÃI ĐÁP A-1 · KHUNG NỐI KHUNG';
        dia.innerHTML = chryseDia(x.frames);
        tag02.innerHTML = 'MÁY ẢNH<span class="tag">GHÉP KHUNG: MINH HỌA</span>';
        rows = [
          ['ĐỘ CAO', x.h / 3e6, `${vn(x.h / 1000, 0)} km`],
          ['ẢNH ĐÃ CHỤP', x.frames / 24, `${Math.floor(x.frames)} / 24`],
          ['MỘT KHUNG', 0.5, '40 × 44 km'],
          ['MỖI ĐIỂM ẢNH', 37.5 / 50, '37,5 m'],
          ['MÁY ẢNH', Math.floor(x.frames) % 2 ? 1 : 0.5, Math.floor(x.frames) % 2 ? 'B' : 'A'],
          ['NHỊP', 4.48 / 8.96, '4,48 s / ảnh'],
        ];
        mark = chartMark('chryse', x.frames, c);
        tlK = xOf('chryse', c);
      } else if (seq === 'sep' || seq === 'relay') {
        date.textContent = '20/07/1976';
        const k = x.k;
        if (seq === 'sep') {
          clock.textContent = c < T.sep ? `${hms(c)} UTC · CÒN ${mmss(T.sep - c)} TỚI LÚC TÁCH` : `${hms(c)} UTC · ĐÃ TÁCH ${mmss(c - T.sep)}`;
          phase.textContent = c < T.sep ? 'GIỮ HƯỚNG BẰNG CON QUAY · CHỜ LỆNH TÁCH' : c < T.sep + 1200 ? 'CHỐT NỔ, LÒ XO ĐẨY · NHIÊN LIỆU SÓNG SÁNH, TÀU RUNG NHẸ' : 'TÀU ĐỔ BỘ ĐI TRƯỚC';
          tag02.innerHTML = 'THẢ TÀU ĐỔ BỘ<span class="tag">MÔ HÌNH: TỐC ĐỘ TÁCH</span>';
          rows = [
            ['KHOẢNG CÁCH', Math.min(1, x.d / 200), `${vn(x.d, 0)} m`],
            ['ĐỘ CAO', k.h / 2e7, `${vn(k.h / 1000, 0)} km`],
            ['VẬN TỐC', k.v / 4000, `${vn(k.v / 1000, 2)} km/s`],
            ['KHỐI LƯỢNG', c >= T.sep ? 0.5 : 1, c >= T.sep ? 'NHẸ ĐI 1.056 kg' : 'CẢ CẶP'],
            ['TƯ THẾ', 1, 'CON QUAY GIỮ'],
            ['VỎ CHE', 1, 'ĐẾ Ở LẠI'],
          ];
        } else {
          clock.textContent = c < T.td ? `${hms(c)} UTC · CÒN ${mmss(T.td - c)} TỚI LÚC CHẠM ĐẤT` : `${hms(c)} UTC · ĐÃ CHẠM ĐẤT ${mmss(c - T.td)}`;
          const on = c >= ENTRY.c - 120 && c < T.td + 900;
          phase.textContent = c < ENTRY.c - 120 ? 'HAI TÀU CÙNG RƠI VỀ PHÍA SAO HỎA' : c < T.td ? 'TÀU ĐỔ BỘ XUYÊN KHÍ QUYỂN · TÀU QUỸ ĐẠO GHI LẠI' : on ? 'CHẠM ĐẤT · GỬI LÊN 16 KBIT/S' : 'TÀU QUỸ ĐẠO PHÁT ẢNH ĐẦU TIÊN VỀ TRÁI ĐẤT';
          tag02.innerHTML = 'TIẾP SÓNG<span class="tag">ĐƯỜNG TÀU ĐỔ BỘ: MINH HỌA</span>';
          rows = [
            ['TÀU QUỸ ĐẠO', k.h / 2e7, `${vn(k.h / 1000, 0)} km`],
            ['VẬN TỐC', k.v / 4000, `${vn(k.v / 1000, 2)} km/s`],
            ['TÀU ĐỔ BỘ', x.lh / 2e7, x.landed ? 'TRÊN MẶT ĐẤT' : `${vn(x.lh / 1000, 0)} km`],
            ['SÓNG UHF', on ? 1 : 0, on ? '381 MHz · ĐANG NGHE' : c < T.td ? 'CHỜ' : 'HẾT TẦM'],
            ['GHI BĂNG', on ? 1 : 0, c < ENTRY.c - 120 ? '4 kbit/s' : '16 kbit/s'],
            ['VỀ TRÁI ĐẤT', 0.5, '≈19 PHÚT ÁNH SÁNG'],
          ];
        }
        dia.innerHTML = orbDia([[ORB_LAND, C.ink, 1, false]], ORB_LAND, [[ORB_LAND, k.nu, C.or, 4]], ['THEO TỈ LỆ · 1.508 × 32.590 KM · 24,65 GIỜ', 'TÁCH Ở ≈18.350 KM · CHẠM ĐẤT: TÀU QĐ Ở ≈1.760 KM', 'HƯỚNG TRONG KHÔNG GIAN: MINH HỌA']);
        mark = chartMark('sep', k.h / 1e6, c);
        tlK = xOf(seq, c);
      } else if (seq === 'face') {
        date.textContent = '25/07/1976';
        clock.textContent = `${hms(c)} UTC · CYDONIA 40,9° B, 9,5° T`;
        phase.textContent = x.shot ? 'KHUNG 35A72 ĐÃ CHỤP · 8,96 GIÂY ĐỌC RA' : 'BỆ QUÉT QUAY XUỐNG CYDONIA';
        dia.innerHTML = faceDia(x.shot);
        tag02.innerHTML = 'ẢNH 35A72';
        rows = [
          ['KHOẢNG CÁCH', 1873 / 2000, '1.873 km'],
          ['MỖI ĐIỂM ẢNH', 47 / 60, '≈47 m'],
          ['KHUNG ẢNH', 0.6, '55 × 49 km'],
          ['KHỐI ĐÁ', 0.1, '≈1,5 km'],
          ['MẶT TRỜI', 20 / 90, 'CAO ≈20°'],
          ['MÁY ẢNH', 1, 'VIS A'],
        ];
        chartHtml = faceChart;
        tlK = xOf('face', c);
      } else if (seq === 'phobos') {
        date.textContent = '20/02/1977';
        clock.textContent = `${x.s < 0 ? '−' : '+'}${mmss(Math.abs(x.s))} QUANH LÚC GẦN NHẤT`;
        phase.textContent = 'QUỸ ĐẠO CHỈNH ĐỂ GẶP PHOBOS MỖI 3 VÒNG CỦA NÓ';
        dia.innerHTML = orbDia([[ORB_PHO, C.ink, 1, false]], ORB_PHO, [], ['THEO TỈ LỆ · TÀU 1.485 × 30.724 KM · 22,96 GIỜ', 'PHOBOS: VÒNG TRÒN 9.378 KM · 7,65 GIỜ', '12 LẦN GẦN HƠN 200 KM'], `<circle cx="CX" cy="CY" r="${(9378e3 * (236 / (2 * ORB_PHO.a))).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width="1" stroke-dasharray="2 2"/>`);
        tag02.innerHTML = 'BAY QUA PHOBOS<span class="tag">MÔ HÌNH: HƯỚNG BAY</span>';
        rows = [
          ['KHOẢNG CÁCH', x.dist / 140e3, `${vn(x.dist / 1000, 0)} km`],
          ['VẬN TỐC', 2.2 / 3, '2,2 km/s TƯƠNG ĐỐI'],
          ['GẦN NHẤT', 88 / 140, '88 km'],
          ['PHOBOS', 0.5, '27 × 22 × 18 km'],
          ['KHỐI LƯỢNG', 0.3, '≈1 × 10¹⁶ kg'],
          ['LẦN THỨ', 12 / 15, '1 TRONG 12'],
        ];
        mark = chartMark('phobos', x.dist / 1000, x.s);
        tlK = xOf('phobos', x.s);
      } else {
        // the tour: the whole mission
        date.textContent = '1976 – 1980';
        clock.textContent = 'QUANH SAO HỎA 4 NĂM · GẦN 1.500 VÒNG';
        phase.textContent = 'TẮT MÁY 7/8/1980: HẾT KHÍ NITƠ GIỮ HƯỚNG';
        dia.innerHTML = orbDia([[ORB_MOI, C.faint, 1, true], [ORB_SYNC, C.ink, 1, false]], ORB_MOI, [], ['THEO TỈ LỆ · QUỸ ĐẠO ĐẦU (NÉT ĐỨT) VÀ SAU MOT-1', 'THÁNG 7/1980: ĐẨY LÊN 350 × 56.000 KM', 'ĐỂ KHÔNG RƠI XUỐNG SAO HỎA TRƯỚC NĂM 2019']);
        tag02.innerHTML = 'CẢ NHIỆM VỤ';
        rows = [
          ['ĐỐT VÀO QĐ', 1, '37:36 · 1.097 m/s'],
          ['TIẾP SÓNG', 81 / 90, '81 LẦN'],
          ['ẢNH (2 TÀU)', 0.97, '52.663'],
          ['PHỦ SAO HỎA', 0.97, '≈97 %'],
          ['PHOBOS', 88 / 200, 'GẦN NHẤT 88 km'],
          ['HOẠT ĐỘNG', 1, '4 NĂM / 90 NGÀY'],
        ];
        chartHtml = faceChart;
        tlKey = 'tour';
        tlK = 1;
      }
      tlTime.textContent = {
        moi: '19/06/1976 · ĐÁNH LỬA 22:20:43 UTC (GIỜ TẠI TÀU) · ĐỐT 2.256 S · −1.097 M/S',
        orbit: '19–22/06/1976 · MOT-1 21/06: 130,6 S, 80 M/S · VIỄN ĐIỂM 50.351 → 32.596 KM',
        chryse: '22/06/1976 · ẢNH BÃI A-1 · 27/06: NASA HOÃN NGÀY 4/7 · 12/07: CHỌN BÃI MỚI 22,5° B, 47,5° T',
        sep: '20/07/1976 · TÁCH 08:32:15 UTC (GIỜ TẠI TÀU) · TRÁI ĐẤT NHẬN SAU 19 PHÚT',
        relay: '20/07/1976 · CHẠM ĐẤT 11:53:06 UTC · ẢNH ĐẦU VỀ TRÁI ĐẤT 12:38 UTC, 26 PHÚT SAU',
        face: '25/07/1976 · KHUNG 35A72 · PHOTOJOURNAL PIA01141',
        phobos: '20/02/1977 · 88 KM · 2,2 KM/S · GIỜ VÀ HƯỚNG BAY: MÔ HÌNH',
        tour: '19/06/1976 – 07/08/1980 · 81 LẦN TIẾP SÓNG · GẦN 1.500 VÒNG',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 76).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = seq === 'tour' ? CHT.face : CHT[seq];
      chart.innerHTML = chartHtml ?? CH[seq].base + mark;
      {
        const cc = CARD[s.focus || 'all'];
        cardT.textContent = cc.t;
        cardD.textContent = cc.d;
        cardS.forEach((o, i) => {
          o.v.textContent = cc.s[i][0];
          o.n.textContent = cc.s[i][1];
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
      if (tickMode !== tlKey) {
        tickMode = tlKey;
        ticks.innerHTML = TICKS[tlKey];
      }
      tlFill.style.width = `${(tlK * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + tlK * TL.w).toFixed(1)}px`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      let lh = '';
      let ch = '';
      for (const cl of s.callouts) {
        if (cl.o < 0.02 || !cl.at) continue;
        const [ax, ay] = cl.at;
        const [lx, ly] = cl.label;
        const right = lx > ax;
        const exx = right ? lx - 6 : lx + cl.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${exx.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${cl.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${cl.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${cl.o.toFixed(2)}"><b><i></i>${cl.name}</b><span>${cl.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
