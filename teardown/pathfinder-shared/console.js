// The Mars Pathfinder console at 1600 x 900, in Vietnamese (Mars 3's layout): header; 01 the clock, the phase and a
// diagram per sequence (approach sketch; altitude against time for the entry, the chute and the landing; the bounces;
// the Sun through the first night; the rover's path down the ramp); 02 readouts with a chart; 03 the part card; 04-07
// buttons; the timeline; the night note (the fill light is not real); captions; labels; the closing card.
import {arriveAt, bounceAt, BOUNCES, bridleAt, E, edlAt, EI, HEAT_PEAK, hms, mmss, ROLL_DIST, ROVER_PATH, SURF, sunAt, surfAt, vn} from './mission.js';

const D2R = Math.PI / 180;
export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', mars: '#c2643c'};
export const PARTS = ['cruise', 'aeroshell', 'bags', 'lander', 'imp', 'rover'];
export const PART_LABEL = {cruise: 'TẦNG BAY', aeroshell: 'VỎ BỌC', bags: 'TÚI KHÍ', lander: 'TÀU ĐỔ BỘ', imp: 'CAMERA', rover: 'XE SOJOURNER'};
export const VIEWS = ['hero', 'wide', 'top', 'low'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', top: 'TỪ TRÊN', low: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['arrive', 'entry', 'chute', 'land', 'bounce', 'surf', 'rover'];
export const SEQ_LABEL = {arrive: 'TÁCH', entry: 'KHÍ QUYỂN', chute: 'DÙ', land: 'HẠ CÁNH', bounce: 'NẢY', surf: 'ĐÊM ĐẦU', rover: 'XE'};
export const RANGES = {arrive: [E.csSep - 3, EI - 60], entry: [EI - 25, E.mortar], chute: [E.mortar - 1, E.bags - 2], land: [E.bags - 2, E.impact + 1], bounce: [E.impact - 0.1, E.rest + 2], surf: [125, SURF.imp0 + 2400], rover: [SURF.ramp0 - 60, SURF.apxs1 + 200]};

export const CARD = {
  all: {t: 'Mars Pathfinder · 1997', d: 'Tàu NASA "nhanh hơn, rẻ hơn": không vào quỹ đạo mà lao thẳng vào khí quyển, hãm bằng khiên nhiệt, dù và tên lửa, rồi rơi xuống trong một chùm 24 quả cầu khí. Ngày 4/7/1997 nó nảy hơn 15 lần trên Ares Vallis, mở ba cánh hoa và thả xe Sojourner, chiếc xe đầu tiên trên Sao Hỏa.', s: [['895 kg', 'LÚC PHÓNG'], ['Ø 2,65 m', 'KHOANG VÀO'], ['83 sol', 'HOẠT ĐỘNG']]},
  cruise: {t: 'Tầng bay', d: 'Vòng pin mặt trời GaAs trên đỉnh, bốn bình hydrazin bằng titan, tám động cơ đẩy nhỏ 4,45 N, cảm biến sao và Mặt Trời, ăng-ten độ lợi trung bình. Cả tàu tự xoay 2 vòng/phút suốt 7 tháng bay. Tầng bay tách ra khoảng 30 phút trước khi vào khí quyển và tự rơi xuống Sao Hỏa.', s: [['≈310 kg', 'LÚC TÁCH'], ['8 × 4,45 N', 'ĐỘNG CƠ ĐẨY'], ['2 v/ph', 'TỰ XOAY']]},
  aeroshell: {t: 'Khiên nhiệt và tấm che sau', d: 'Khiên nón 70° kiểu Viking, rộng 2,65 m, phủ vật liệu cháy mòn SLA-561V, chịu khoảng 100 W/cm². Tấm che sau mang ống dù và cối bắn, dây treo Kevlar 20 m và ba tên lửa rắn RAD (mỗi chiếc ≈7,9 kN) đốt khoảng 2 giây gần mặt đất.', s: [['64,4 kg', 'KHIÊN NHIỆT'], ['12,5 m', 'DÙ DGB'], ['3 × 7,9 kN', 'TÊN LỬA RAD']]},
  bags: {t: 'Túi khí', d: 'Bốn túi, mỗi mặt của tứ diện một túi, mỗi túi sáu quả cầu nối nhau: 24 quả cầu. Vải Vectran, lớp trong kín khí, tới bốn lớp ngoài chịu xé. Ba bình sinh khí bơm đầy trong chưa tới một giây. Chịu được cú chạm dưới 40 g; sau khi nằm yên, dây Kevlar cuộn túi vào dưới cánh hoa.', s: [['24', 'QUẢ CẦU'], ['87,8 kg', 'VẢI TÚI'], ['≈5,3 m', 'CẢ CHÙM']]},
  lander: {t: 'Tàu đổ bộ tứ diện', d: 'Một tứ diện có ba cánh hoa quanh cánh đáy. Dù nằm nghiêng mặt nào, động cơ ở bản lề cũng mở cánh để tự lật đứng. Mặt trong cánh hoa phủ pin mặt trời; hộp ISA ở giữa chứa máy tính, radio và pin, được giữ ấm qua những đêm lạnh.', s: [['360 kg', 'TRÊN MẶT ĐẤT'], ['3', 'CÁNH HOA'], ['2,3 Gbit', 'DỮ LIỆU']]},
  imp: {t: 'Camera IMP, ăng-ten, khí tượng', d: 'Camera lập thể IMP với hai mắt cách nhau 15 cm, mỗi mắt 12 kính lọc, dựng trên cột bật lên. Ăng-ten đĩa độ lợi cao nói thẳng với Trái Đất. Cột ASI/MET mang ba ống gió và nhiệt kế. Tàu đổ bộ gửi về hơn 16.500 ảnh.', s: [['16.500', 'ẢNH'], ['15 cm', 'HAI MẮT'], ['2 × 12', 'KÍNH LỌC']]},
  rover: {t: 'Xe Sojourner', d: 'Xe sáu bánh 10,6 kg, gầm rocker-bogie không lò xo, chạy khoảng 1 cm/giây. Gấp còn 18 cm khi bay, đứng dậy cao 30 cm trên cánh hoa rồi lăn xuống dốc sau ngày 6/7/1997. Máy APXS phía sau áp vào đất và đá (Barnacle Bill, Yogi) để đo thành phần; xe gửi về 550 ảnh.', s: [['10,6 kg', 'KHỐI LƯỢNG'], ['65 × 48 cm', 'THÂN XE'], ['550', 'ẢNH']]},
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
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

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
  // the badge: the sphere with its petals open, the cone under it
  add(`<svg style="position:absolute;left:14px;top:14px" width="60" height="58" viewBox="0 0 60 58"><path d="M30 34L14 48h32z" fill="#fff"/><path d="M30 34L6 20M30 34l24-14M30 34V8" stroke="#fff" stroke-width="3"/><circle cx="10" cy="44" r="5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="50" cy="44" r="5" fill="none" stroke="#fff" stroke-width="2"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:80px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">MPF</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Mars Pathfinder <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · JPL · PHÓNG 04/12/1996 · DELTA II · HẠ CÁNH 04/07/1997 · ARES VALLIS</div>`);
  add(`<div class="sm" style="position:absolute;left:990px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1258px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1312px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">24</div>`);
  add(`<div style="position:absolute;left:1440px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1454px;top:34px;line-height:14px;letter-spacing:2px">QUẢ CẦU KHÍ<br>ĐỠ CÚ CHẠM<br>ĐẤT 14 M/S</div>`);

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
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:9.6px;line-height:1.42;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:13px;font-weight:700;white-space:nowrap"></div>`);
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
      btn[`seq:${k}`] = add(`<div class="bt" style="left:${x.toFixed(1)}px;top:384px;width:${w.toFixed(1)}px;height:24px;padding:0;border:none;background:transparent;font-size:7.6px;letter-spacing:.1px">${SEQ_LABEL[k]}</div>`);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.2px;font-size:8.2px">SỐ LIỆU: NASA/JPL PRESS KIT 1997, SPENCER &amp; CỘNG SỰ 1999, PDS, NSSDC · BẢN ĐỒ: SOLAR SYSTEM SCOPE (CC BY 4.0) · ĐÁ, MÀU DÙ, QUÃNG LĂN, ÁNH SÁNG ĐÊM: MÔ HÌNH</div>`);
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

  // ------------------------------------------------------------ the night note (the fill light is not real)
  const nightTag = add(`<div class="mo" style="position:absolute;left:800px;top:120px;transform:translateX(-50%);padding:3px 10px;border-radius:3px;background:rgba(20,26,40,.72);color:#c9d6ff;font-size:9.4px;font-weight:700;letter-spacing:1.4px;white-space:nowrap;opacity:0">ĐÊM TRÊN SAO HỎA · ẢNH ĐƯỢC LÀM SÁNG ĐỂ NHÌN RÕ</div>`);

  // ------------------------------------------------------------ the closing card
  const fadeEl = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#000;opacity:0;z-index:40"></div>`);
  const card = add(`<div style="position:absolute;left:0;top:340px;width:1600px;text-align:center;opacity:0;z-index:41;color:#f4f6f8">
    <div class="mo" style="font-size:12px;letter-spacing:3px;color:#c9d0d6">04/07/1997 · ARES VALLIS · 19,13° BẮC, 33,22° TÂY</div>
    <div style="font-size:34px;font-weight:700;margin-top:14px;letter-spacing:-.4px">Hạ cánh bằng túi khí · chiếc xe đầu tiên trên Sao Hỏa</div>
    <div class="mo" style="font-size:11px;letter-spacing:2px;margin-top:16px;color:#c9d0d6">83 SOL · HƠN 16.500 ẢNH TỪ TÀU ĐỔ BỘ, 550 ẢNH TỪ XE · 2,3 GIGABIT DỮ LIỆU</div></div>`);

  // ------------------------------------------------------------ 01 diagrams
  const arriveDia = (k) => {
    let b = `<circle cx="70" cy="120" r="46" fill="#e8c9a6" stroke="${C.mars}" stroke-width="1.2"/>`;
    b += `<path d="M70 74a46 46 0 0 1 0 92a30 46 0 0 0 0-92z" fill="#3a3f4c" opacity=".55"/>`;
    b += `<path d="M246 10 L102 92" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    b += T8(140, 36, 'LAO THẲNG VÀO, KHÔNG VÀO QUỸ ĐẠO', C.ink, 6);
    const u = Math.max(0, Math.min(1, k));
    const qx = 246 + (102 - 246) * u;
    const qy = 10 + (92 - 10) * u;
    b += `<circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
    b += T8(126, 128, 'NƠI ĐÁP: ĐANG LÀ BAN ĐÊM', C.mute, 6);
    b += T8(0, 176, 'SƠ ĐỒ, KHÔNG THEO TỈ LỆ');
    b += T8(0, 186, 'TÁCH TẦNG BAY ≈8.500 KM · ≈30 PHÚT TRƯỚC KHI VÀO');
    return b;
  };
  const tProf = (R, f, hMax, marks, notes) => {
    const px = (c) => 8 + ((c - R[0]) / (R[1] - R[0])) * 240;
    const py = (h) => 150 - (Math.min(hMax, Math.max(0, h)) / hMax) * 140;
    let b = `<line x1="8" x2="248" y1="150" y2="150" stroke="${C.mars}" stroke-width="1.4"/>`;
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const c = R[0] + ((R[1] - R[0]) * i) / 200;
      d += `${i ? 'L' : 'M'}${px(c).toFixed(1)} ${py(f(c)).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>`;
    for (const [c, t, dx, dy] of marks) {
      const x = px(c);
      const y = py(f(c));
      b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="${C.ink}"/>` + T8(x + dx, y + dy, t, C.mute, 6);
    }
    notes.forEach((n, i) => (b += T8(0, 166 + i * 10, n)));
    return {base: b, px, py, f};
  };
  const H = (c) => edlAt(c).h;
  const entryD = tProf(RANGES.entry, H, 140e3, [[EI, '133 KM', 6, 2], [E.peak, 'HÃM MẠNH NHẤT', 6, -4], [E.mortar, 'BUNG DÙ 9,6 KM', -70, -6]], ['ĐỘ CAO THEO THỜI GIAN', 'BẢNG BAY ĐO THẬT (NASA)', 'ĐỘ CAO TÍNH TỪ NƠI ĐÁP']);
  const chuteD = tProf(RANGES.chute, H, 10e3, [[E.mortar, 'CỐI BẮN DÙ', 6, 2], [E.hs, 'BỎ KHIÊN NHIỆT', 6, 2], [E.lander, 'THẢ TÀU ĐỔ BỘ', 6, 2]], ['ĐỘ CAO THEO THỜI GIAN', 'TRÊN DÙ ≈63 M/S (RADAR)', 'ĐƯỜNG CONG GIỮA CÁC MỐC: MÔ HÌNH']);
  const landD = tProf(RANGES.land, H, 400, [[E.bags, 'TÚI KHÍ 355 M', 6, 0], [E.rad, 'RAD 98 M', 6, 0], [E.cut, 'CẮT DÂY 21,5 M', 6, -6], [E.impact, 'CHẠM ĐẤT', -50, -6]], ['ĐỘ CAO THEO THỜI GIAN · 400 M CUỐI', 'CÁC MỐC: NASA', 'RƠI TỰ DO TỪ 21,5 M → 14 M/S']);
  const bounceD = tProf(RANGES.bounce, (c) => bounceAt(c).y, 18, [[E.impact, 'CHẠM 14 M/S', 6, 8]], ['ĐỘ CAO NẢY (ĐÁY TÚI KHÍ)', 'LẦN NẢY ĐẦU 15,7 M (NASA) · ≥15 LẦN', 'CÁC LẦN SAU, QUÃNG LĂN: MÔ HÌNH']);
  const surfDia = (s) => {
    // the Sun's elevation through the first night and morning, the lander's steps on it
    const R = RANGES.surf;
    const px = (v) => 8 + ((v - R[0]) / (R[1] - R[0])) * 240;
    const py = (e) => 80 - e * 1.6;
    let b = `<line x1="8" x2="248" y1="${py(0)}" y2="${py(0)}" stroke="${C.mars}" stroke-width="1.2"/>` + T8(196, py(0) - 4, 'CHÂN TRỜI', C.mars, 6);
    let d = '';
    for (let i = 0; i <= 120; i++) {
      const v = R[0] + ((R[1] - R[0]) * i) / 120;
      d += `${i ? 'L' : 'M'}${px(v).toFixed(1)} ${py(sunAt(v).el).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.gold}" stroke-width="1.2"/>`;
    const list = [[SURF.retract0, 'CUỘN TÚI'], [SURF.petals0, 'CÁNH HOA'], [SURF.sunrise, 'BÌNH MINH'], [SURF.imp0, 'IMP']];
    list.forEach(([t, n], i) => {
      const on = s >= t;
      b += `<circle cx="${14 + i * 62}" cy="148" r="3" fill="${on ? C.or : '#fff'}" stroke="${C.ink}" stroke-width=".8"/>` + T8(4 + i * 62, 161, n, on ? C.ink : C.mute, 5.8);
    });
    const now = Math.max(R[0], Math.min(R[1], s));
    b += `<circle cx="${px(now).toFixed(1)}" cy="${py(sunAt(now).el).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
    b += T8(0, 176, 'ĐỘ CAO MẶT TRỜI · 19,13° BẮC · XÍCH VĨ +15,1°');
    b += T8(0, 186, 'CHẠM ĐẤT LÚC 02:59 GIỜ MẶT TRỜI ĐỊA PHƯƠNG');
    return b;
  };
  const roverDia = (sR) => {
    // side profile to scale: the petal deck, the 20° ramp, the ground; the rover
    const k = 70;
    const x0 = 30;
    const y0 = 70;
    const L0 = ROVER_PATH.deck;
    const LR = ROVER_PATH.ramp;
    const c20 = Math.cos(20 * D2R);
    const s20 = Math.sin(20 * D2R);
    const pt = (s) => {
      if (s <= L0) return [x0 + s * k, y0];
      if (s <= L0 + LR) return [x0 + (L0 + (s - L0) * c20) * k, y0 + (s - L0) * s20 * k];
      return [x0 + (L0 + LR * c20 + (s - L0 - LR)) * k, y0 + LR * s20 * k];
    };
    const tot = L0 + LR + ROVER_PATH.ground;
    const gy = y0 + LR * s20 * k;
    let b = `<line x1="0" x2="254" y1="${gy.toFixed(1)}" y2="${gy.toFixed(1)}" stroke="${C.mars}" stroke-width="1.4"/>`;
    b += `<rect x="${x0 - 22}" y="${y0}" width="${22 + L0 * k}" height="${(gy - y0).toFixed(1)}" fill="#e9edf0" stroke="${C.ink}" stroke-width=".8"/>`;
    let d = '';
    for (let i = 0; i <= 60; i++) {
      const [x, y] = pt((tot * i) / 60);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.6"/>`;
    const [rx, ry] = pt(Math.max(0, Math.min(tot, sR)));
    b += `<rect x="${(rx - 9).toFixed(1)}" y="${(ry - 12).toFixed(1)}" width="18" height="9" rx="2" fill="${C.or}" stroke="#fff" stroke-width="1"/>`;
    b += T8(x0 - 18, y0 - 18, 'CÁNH HOA', C.mute, 6) + T8(x0 + L0 * k + 14, y0 + 10, 'DỐC SAU 20°', C.mute, 6) + T8(200, gy + 12, 'ĐẤT', C.mute, 6);
    b += T8(0, 176, 'XE LĂN XUỐNG 05:37–05:40 UTC 6/7/1997');
    b += T8(0, 186, 'TỐC ĐỘ ≈1 CM/S · VẼ THEO TỈ LỆ');
    return b;
  };

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMin, yMax, yTicks, xTicks, fmt = (v) => v) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - ((Math.min(yMax, Math.max(yMin, v)) - yMin) / (yMax - yMin)) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s) - 10, PC.y0 + 12, t, C.mute, 7.5);
    let d = '';
    for (let i = 0; i <= 240; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 240;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  const CH = {
    arrive: chartOf(RANGES.arrive, (c) => arriveAt(c).h / 1e6, 0, 12, [4, 8, 12], [[E.csSep, 'TÁCH'], [EI - 900, '−15 PH'], [EI - 180, '−3 PH']], (v) => `${v}k`),
    entry: chartOf(RANGES.entry, (c) => edlAt(c).accG, 0, 16, [4, 8, 12, 16], [[EI, '133 KM'], [E.peak, 'ĐỈNH'], [E.mortar - 10, 'DÙ']], (v) => `${v}g`),
    chute: chartOf(RANGES.chute, (c) => edlAt(c).v, 0, 400, [100, 200, 300, 400], [[E.mortar, 'CỐI'], [E.hs, 'KHIÊN'], [E.lander, 'THẢ'], [E.radar, 'RADAR']], (v) => `${v}`),
    land: chartOf(RANGES.land, (c) => edlAt(c).v, 0, 70, [20, 40, 60], [[E.bags, 'TÚI'], [E.rad, 'RAD'], [E.impact - 1, 'CHẠM']], (v) => `${v}`),
    bounce: chartOf(RANGES.bounce, (c) => bounceAt(c).y, 0, 18, [6, 12, 18], [[E.impact, 'CHẠM'], [E.impact + 60, '+1 PH'], [E.rest - 8, '+2 PH']], (v) => `${v}`),
    surf: chartOf(RANGES.surf, (s) => sunAt(s).el, -40, 20, [-30, 0, 20], [[RANGES.surf[0], 'CHẠM'], [SURF.petals1, 'CÁNH'], [SURF.sunrise, 'SÁNG']], (v) => `${v}°`),
    rover: chartOf(RANGES.rover, (s) => surfAt(s).roverS, 0, 2, [1, 2], [[SURF.ramp0, 'DỐC'], [SURF.rover0 - 600, 'LĂN'], [SURF.apxs0, 'APXS']], (v) => `${v}m`),
  };
  const CHT = {arrive: 'ĐỘ CAO · NGHÌN KM · MÔ HÌNH', entry: 'GIA TỐC HÃM · g TRÁI ĐẤT', chute: 'VẬN TỐC · M/S', land: 'VẬN TỐC · M/S', bounce: 'ĐỘ CAO NẢY · M · SAU LẦN 1: MÔ HÌNH', surf: 'ĐỘ CAO MẶT TRỜI · ĐỘ', rover: 'QUÃNG ĐƯỜNG CỦA XE · M'};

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
    arrive: tickSet([[E.csSep, 'TÁCH TẦNG BAY'], [EI - 900, '−15 PHÚT'], [EI - 300, '−5 PHÚT']], RANGES.arrive),
    entry: tickSet([[EI, 'MÉP KHÍ QUYỂN'], [E.peak, '≈16 g'], [E.mortar - 4, 'CỐI BẮN DÙ']], RANGES.entry),
    chute: tickSet([[E.mortar, 'CỐI'], [E.chute + 3, 'DÙ CĂNG'], [E.hs, 'BỎ KHIÊN'], [E.lander, 'THẢ TÀU'], [E.radar, 'RADAR']], RANGES.chute),
    land: tickSet([[E.bags, 'TÚI KHÍ'], [E.rad, 'RAD'], [E.cut + 0.6, 'CẮT DÂY'], [E.impact, 'CHẠM ĐẤT']], RANGES.land),
    bounce: tickSet([[E.impact, 'CHẠM ĐẤT'], [E.impact + 60, '+1 PHÚT'], [E.rest, 'NẰM YÊN']], RANGES.bounce),
    surf: tickSet([[SURF.retract0, 'CUỘN TÚI'], [SURF.petals0, 'MỞ CÁNH'], [SURF.sunrise, 'BÌNH MINH'], [SURF.imp0 + 900, 'IMP']], RANGES.surf),
    rover: tickSet([[SURF.ramp0, 'DỐC'], [SURF.stand0, 'ĐỨNG DẬY'], [SURF.rover0, 'LĂN XUỐNG'], [SURF.apxs0 + 300, 'APXS']], RANGES.rover),
  };
  TICKS.tour = TICKS.rover;
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = RANGES[seq] ?? RANGES.rover;
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);
  const PHASE = {
    entry: 'MÉP KHÍ QUYỂN · KHIÊN NHIỆT ĐI ĐẦU',
    peak: 'GIẢM TỐC MẠNH NHẤT · KHIÊN NÓNG RỰC',
    decel: 'CHẬM DẦN QUA CÁC MỨC MACH',
    chute: 'CỐI BẮN DÙ · DÙ CĂNG',
    shield: 'TREO DƯỚI DÙ · KHIÊN NHIỆT RƠI',
    bridle: 'TÀU ĐỔ BỘ TRƯỢT XUỐNG DÂY 20 M',
    bags: 'TÚI KHÍ ĐÃ BUNG · CHỜ ĐỘ CAO 98 M',
    rad: 'BA TÊN LỬA RAD ĐANG ĐỐT',
    fall: 'DÂY BỊ CẮT · RƠI TỰ DO 21,5 M',
    impact: 'CHẠM ĐẤT TRONG TÚI KHÍ',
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
      nightTag.style.opacity = String(Math.min(1, Math.max(0, ((s.night ?? 0) - 0.05) * 3)) * (1 - fd));
      let rows;
      let mark = '';
      const cseq = seq === 'tour' ? 'rover' : seq;
      const chartMark = (v, sx2) => {
        const c = CH[cseq];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx2)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      cap.textContent = s.caption ?? '';
      cap.style.opacity = String(s.capO ?? 0);
      let tlK = 0;
      date.textContent = seq === 'rover' || seq === 'tour' ? '06/07/1997' : '04/07/1997';
      const toLand = (c) => (c < E.impact ? `CÒN ${mmss(E.impact - c)} TỚI LÚC CHẠM ĐẤT` : `ĐÃ CHẠM ĐẤT ${mmss(c - E.impact)}`);
      if (seq === 'arrive') {
        clock.textContent = `${hms(x.c)} UTC · CÒN ${mmss(EI - x.c)} TỚI KHÍ QUYỂN`;
        phase.textContent = x.c < E.csSep ? 'TẦNG BAY CÒN GẮN · TỰ XOAY 2 VÒNG/PHÚT' : x.c < E.csSep + 40 ? 'TẦNG BAY TÁCH RA' : 'KHOANG VÀO KHÍ QUYỂN RƠI THẲNG XUỐNG';
        dia.innerHTML = arriveDia((x.c - E.csSep + 200) / (EI - E.csSep + 200));
        tag02.innerHTML = 'TIẾP CẬN<span class="tag">MÔ HÌNH: QUỸ ĐẠO</span>';
        const sep = x.c >= E.csSep;
        rows = [
          ['ĐỘ CAO', x.h / 12e6, `${vn(x.h / 1000, 0)} km`],
          ['VẬN TỐC', x.v / 7500, `${vn(x.v / 1000, 2)} km/s`],
          ['TẦNG BAY', sep ? 0 : 1, sep ? 'ĐÃ TÁCH' : 'CÒN GẮN'],
          ['KHỐI LƯỢNG', sep ? 585 / 895 : 1, sep ? '585 kg' : '895 kg'],
          ['TỰ XOAY', 0.4, '2 VÒNG/PHÚT'],
          ['TỚI KHÍ QUYỂN', (EI - x.c) / 1800, mmss(EI - x.c)],
        ];
        mark = chartMark(x.h / 1e6, x.c);
        tlK = xOf('arrive', x.c);
      } else if (seq === 'bounce') {
        clock.textContent = `${hms(x.c)} UTC · ĐÃ CHẠM ĐẤT ${mmss(x.c - E.impact)}`;
        phase.textContent = x.rest ? 'NẰM YÊN TRÊN ĐẤT' : x.rolling ? 'LĂN CHẬM DẦN' : `NẢY LẦN ${Math.min(BOUNCES, x.n + 1)}`;
        dia.innerHTML = bounceD.base + `<circle cx="${bounceD.px(Math.min(RANGES.bounce[1], x.c)).toFixed(1)}" cy="${bounceD.py(x.y).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = 'NẢY<span class="tag">MÔ HÌNH: SAU LẦN 1</span>';
        rows = [
          ['ĐỘ CAO NẢY', x.y / 16, `${vn(x.y, 1)} m`],
          ['SỐ LẦN NẢY', Math.min(1, x.n / BOUNCES), `${x.n}${x.n >= BOUNCES ? '+' : ''}`],
          ['VẬN TỐC NGANG', (x.vh ?? 0) / 7.5, `${vn(x.vh ?? 0, 1)} m/s`],
          ['ĐÃ LĂN (MH)', x.x / ROLL_DIST, `${vn(x.x, 0)} m`],
          ['TÚI KHÍ', 1, 'CÒN CĂNG'],
          ['LÚC CHẠM', 18 / 40, '≈18 g (CHỊU ≤40)'],
        ];
        mark = chartMark(x.y, x.c);
        tlK = xOf('bounce', x.c);
      } else if (seq === 'surf' || seq === 'rover' || seq === 'tour') {
        const xs = seq === 'tour' ? surfAt(RANGES.rover[1]) : x;
        const lt = xs.lt;
        const lts = `${String(Math.floor(lt)).padStart(2, '0')}:${String(Math.floor((lt % 1) * 60)).padStart(2, '0')}`;
        clock.textContent = `SOL ${xs.sol} · ${hms(xs.c)} UTC · GIỜ ĐỊA PHƯƠNG ${lts}`;
        if (seq === 'surf') {
          phase.textContent = xs.imp > 0 ? 'CAMERA IMP DỰNG LÊN · ẢNH ĐẦU TIÊN' : xs.sun.el > -1 ? 'BÌNH MINH TRÊN ARES VALLIS' : xs.petals >= 1 ? 'CÁNH HOA ĐÃ MỞ · CHỜ BÌNH MINH' : xs.petals > 0 ? 'BA CÁNH HOA ĐANG MỞ' : 'XẢ KHÍ, CUỘN TÚI KHÍ VÀO';
          dia.innerHTML = surfDia(xs.s);
          tag02.innerHTML = 'ĐÊM ĐẦU TIÊN<span class="tag">GIỜ MẶT TRỜI: TÍNH TOÁN</span>';
          rows = [
            ['MẶT TRỜI', (xs.sun.el + 40) / 60, `${vn(xs.sun.el, 1)}°`],
            ['TÚI KHÍ', xs.bags, xs.bags > 0.99 ? 'CĂNG' : xs.bags > 0.01 ? 'ĐANG CUỘN' : 'ĐÃ CUỘN'],
            ['CÁNH HOA', xs.petals, `${vn(xs.petals * 100, 0)} %`],
            ['CAMERA IMP', xs.imp, xs.imp >= 1 ? 'ĐÃ DỰNG' : xs.imp > 0 ? 'ĐANG LÊN' : 'GẬP'],
            ['ĂNG-TEN CAO', xs.hga, xs.hga >= 1 ? 'HƯỚNG TRÁI ĐẤT' : xs.hga > 0 ? 'ĐANG QUAY' : 'GẬP'],
            ['CỘT KHÍ TƯỢNG', xs.asi, xs.asi >= 1 ? 'ĐÃ DỰNG' : xs.asi > 0 ? 'ĐANG DỰNG' : 'GẬP'],
          ];
          mark = chartMark(xs.sun.el, xs.s);
          tlK = xOf('surf', xs.s);
        } else {
          phase.textContent = xs.apxs > 0 ? 'APXS ÁP VÀO ĐẤT' : xs.roverS > ROVER_PATH.deck + ROVER_PATH.ramp ? 'BÁNH XE ĐÃ CHẠM ĐẤT SAO HỎA' : xs.roverS > 0 ? 'SOJOURNER LĂN XUỐNG DỐC' : xs.stand > 0 ? 'XE ĐỨNG DẬY: 18 → 30 CM' : 'TRẢI DỐC SAU';
          dia.innerHTML = roverDia(xs.roverS);
          tag02.innerHTML = 'SOJOURNER<span class="tag">GIỜ CHI TIẾT: MÔ HÌNH</span>';
          rows = [
            ['DỐC SAU', xs.ramp, xs.ramp >= 1 ? 'ĐÃ TRẢI · 20°' : xs.ramp > 0 ? 'ĐANG TRẢI' : 'CUỘN'],
            ['CHIỀU CAO XE', 0.6 + 0.4 * xs.stand, `${vn(18 + 12 * xs.stand, 0)} cm`],
            ['QUÃNG ĐƯỜNG', xs.roverS / 1.9, `${vn(xs.roverS, 2)} m`],
            ['TỐC ĐỘ', xs.roverS > 0 && xs.roverS < 1.8 ? 0.4 : 0, xs.roverS > 0 && xs.roverS < 1.8 ? '≈1 cm/s' : '0'],
            ['APXS', xs.apxs, xs.apxs >= 1 ? 'ĐANG ĐO' : xs.apxs > 0 ? 'ĐANG HẠ' : 'GẬP'],
            ['MẶT TRỜI', (xs.sun.el + 40) / 120, `${vn(xs.sun.el, 0)}°`],
          ];
          mark = chartMark(xs.roverS, xs.s);
          tlK = xOf('rover', xs.s);
        }
      } else {
        clock.textContent = `${hms(x.c)} UTC · ${toLand(x.c)}`;
        phase.textContent = PHASE[x.phase] ?? '';
        const D = seq === 'entry' ? entryD : seq === 'chute' ? chuteD : landD;
        const R = RANGES[seq];
        const xx = D.px(Math.max(R[0], Math.min(R[1], x.c)));
        dia.innerHTML = D.base + `<circle cx="${xx.toFixed(1)}" cy="${D.py(x.h).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        if (seq === 'entry') {
          tag02.innerHTML = 'VÀO KHÍ QUYỂN<span class="tag">BẢNG BAY ĐO THẬT</span>';
          rows = [
            ['ĐỘ CAO', Math.sqrt(x.h / 133e3), `${vn(x.h / 1000, 1)} km`],
            ['VẬN TỐC', x.v / 7500, `${vn(x.v / 1000, 2)} km/s`],
            ['MACH', x.mach / 33, vn(x.mach, 1)],
            ['GIA TỐC HÃM', x.accG / 16, `${vn(x.accG, 1)} g`],
            ['ÁP SUẤT ĐỘNG', x.q / 9608, `${vn(x.q, 0)} Pa`],
            ['NHIỆT KHIÊN', x.heat / (HEAT_PEAK || 1), x.heat > HEAT_PEAK * 0.05 ? 'NÓNG RỰC' : '—'],
          ];
          mark = chartMark(x.accG, x.c);
        } else if (seq === 'chute') {
          tag02.innerHTML = 'TRÊN DÙ<span class="tag">MÔ HÌNH GIỮA CÁC MỐC</span>';
          const br = bridleAt(x.c);
          rows = [
            ['ĐỘ CAO', x.h / 10e3, `${vn(x.h, 0)} m`],
            ['VẬN TỐC', x.v / 400, `${vn(x.v, 0)} m/s`],
            ['DÙ Ø 12,5 M', x.mortar >= 0 ? 1 : 0, x.chute >= 0 ? 'ĐÃ CĂNG' : x.mortar >= 0 ? 'ĐANG BUNG' : 'TRONG ỐNG'],
            ['KHIÊN NHIỆT', x.hs >= 0 ? 0 : 1, x.hs >= 0 ? 'ĐÃ RƠI' : 'CÒN GẮN'],
            ['DÂY TREO', br / 20, `${vn(br, 1)} / 20 m`],
            ['GIA TỐC', x.accG / 7, `${vn(x.accG, 1)} g`],
          ];
          mark = chartMark(x.v, x.c);
        } else {
          tag02.innerHTML = 'HẠ CÁNH<span class="tag">MỐC NASA · ĐƯỜNG CONG MH</span>';
          rows = [
            ['ĐỘ CAO', Math.min(1, x.h / 400), `${vn(x.h, 1)} m`],
            ['VẬN TỐC', x.v / 70, `${vn(x.v, 1)} m/s`],
            ['TÚI KHÍ', x.bags >= 0 ? 1 : 0, x.bags >= 0 ? '24 QUẢ CẦU' : 'GẤP'],
            ['TÊN LỬA RAD', x.rad >= 0 && x.cut < 0 ? 1 : 0, x.rad >= 0 ? (x.cut >= 0 ? 'XONG' : 'ĐANG ĐỐT') : 'CHỜ 98 M'],
            ['DÂY TREO', x.cut >= 0 ? 0 : 1, x.cut >= 0 ? 'ĐÃ CẮT' : 'CÒN'],
            ['GIA TỐC', x.accG / 3, `${vn(x.accG, 1)} g`],
          ];
          mark = chartMark(x.v, x.c);
        }
        tlK = xOf(seq, x.c);
      }
      const tk = seq === 'tour' ? 'rover' : seq;
      tlTime.textContent = {
        arrive: '04/07/1997 · TÁCH TẦNG BAY ≈16:22 UTC · VÀO KHÍ QUYỂN 16:51:50 UTC (GIỜ Ở SAO HỎA)',
        entry: '04/07/1997 · 16:51:50 UTC · 7,48 KM/S · GÓC VÀO −13,65° · TÍN HIỆU TỚI TRÁI ĐẤT SAU 10 PH 35 S',
        chute: `04/07/1997 · CỐI BẮN DÙ ${hms(E.mortar)} · BỎ KHIÊN ${hms(E.hs)} · THẢ TÀU ${hms(E.lander)} UTC`,
        land: '04/07/1997 · TÚI KHÍ 355 M · RAD 98 M · CẮT DÂY 21,5 M · CHẠM ĐẤT 16:56:55 UTC',
        bounce: '04/07/1997 · ARES VALLIS · 19,13° BẮC, 33,22° TÂY · NẢY ÍT NHẤT 15 LẦN',
        surf: '04/07/1997 · SOL 1 · CÁNH HOA MỞ XONG 18:24 UTC · BÌNH MINH 05:39 GIỜ ĐỊA PHƯƠNG',
        rover: '06/07/1997 · SOL 2 · SOJOURNER XUỐNG DỐC 05:37–05:40 UTC',
      }[tk];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 76).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[cseq];
      chart.innerHTML = CH[cseq].base + mark;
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
      if (tickMode !== tk) {
        tickMode = tk;
        ticks.innerHTML = TICKS[tk];
      }
      tlFill.style.width = `${(tlK * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + tlK * TL.w).toFixed(1)}px`;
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
