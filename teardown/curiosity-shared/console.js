// The Curiosity console at 1600 x 900, in Vietnamese (Mars Pathfinder's layout): header; 01 the clock, the phase and a
// diagram per sequence (approach sketch; altitude against time for the entry, the chute and the powered descent; the sky
// crane drawn to scale; the drill hole in section; ChemCam's spectrum); 02 readouts with a chart; 03 the part card; 04-07
// buttons; the timeline; the illustration note; captions; labels; the closing card.
import {arriveAt, bridleAt, CRASH, DRILL, DRILL_DEPTH, E, edlAt, EI, ERT_LAG, flyAt, hms, LASER, mmss, PEAK_G, vn} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', mars: '#c2643c'};
export const PARTS = ['cruise', 'aeroshell', 'descent', 'rover', 'arm', 'mast'];
export const PART_LABEL = {cruise: 'TẦNG BAY', aeroshell: 'VỎ BỌC', descent: 'CẦN CẨU BAY', rover: 'XE', arm: 'CÁNH TAY', mast: 'CỘT CAMERA'};
export const VIEWS = ['hero', 'wide', 'top', 'low'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', top: 'TỪ TRÊN', low: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['arrive', 'entry', 'chute', 'power', 'crane', 'drill', 'laser'];
export const SEQ_LABEL = {arrive: 'TÁCH', entry: 'KHÍ QUYỂN', chute: 'DÙ', power: 'ĐỘNG CƠ', crane: 'CẦN CẨU', drill: 'KHOAN', laser: 'LASER'};
export const RANGES = {arrive: [E.csSep - 3, EI - 60], entry: [EI - 20, E.mortar], chute: [E.mortar - 1, E.bss], power: [E.bss - 3, E.rsep], crane: [E.rsep - 0.3, E.td + 40], drill: [0, DRILL.end], laser: [0, LASER.end]};

export const CARD = {
  all: {t: 'Curiosity · 2012', d: 'Xe tự hành 899 kg, nặng gần gấp năm Spirit hay Opportunity. Để đặt nó xuống, NASA dùng một khoang bay tự lái, chiếc dù 21,5 m rồi một "cần cẩu bay": tầng hạ treo mình trên tám động cơ và thả xe xuống bằng ba sợi dây. Xe chạm đất hố Gale ngày 6/8/2012 và vẫn đang leo núi Sharp.', s: [['899 kg', 'XE'], ['3.839 kg', 'LÚC PHÓNG'], ['> 38 km', 'ĐÃ ĐI']]},
  cruise: {t: 'Tầng bay', d: 'Vòng Ø 4,5 m quanh nón dù: sáu tấm pin mặt trời 12,8 m² ở mặt trên, mười tấm tản nhiệt quanh mép thải nhiệt của MMRTG qua một vòng chất lỏng bơm. Hai bình hydrazin Ø 48 cm nuôi tám động cơ đẩy 5 N để chỉnh hướng. Tách ra 10 phút trước khi vào khí quyển.', s: [['539 kg', 'TẦNG BAY'], ['12,8 m²', 'PIN'], ['8 × 5 N', 'ĐỘNG CƠ']]},
  aeroshell: {t: 'Khiên nhiệt và vỏ sau', d: 'Khiên nón 70°, Ø 4,5 m, lát 113 tấm PICA: khiên lát gạch đầu tiên bay tới Sao Hỏa. Vỏ sau mang cối bắn dù, tám động cơ RCS 302 N để lái và tám khối wolfram: hai khối 75 kg bỏ trước khi vào để khoang bay lệch 16° và có lực nâng, sáu khối 25 kg bỏ trước khi bung dù.', s: [['Ø 4,5 m', 'KHIÊN'], ['113', 'TẤM PICA'], ['12,6 g', 'HÃM MẠNH NHẤT']]},
  descent: {t: 'Tầng hạ: cần cẩu bay', d: 'Tám động cơ MLE 3,3 kN xếp thành bốn cặp chúc ra ngoài để luồng khí không thổi thẳng vào xe; ba bình hydrazin, hai bình heli; radar sáu ăng-ten. Ở 21,5 m, bộ BUD nhả ba dây nylon 7,5 m; khi bánh chạm đất, dây bị cắt và tầng hạ bay đi thật xa.', s: [['8 × 3,3 kN', 'ĐỘNG CƠ'], ['7,5 m', 'DÂY'], ['≈390 kg', 'NHIÊN LIỆU']]},
  rover: {t: 'Xe Curiosity', d: 'Dài 3 m, nặng 899 kg. Pin hạt nhân MMRTG đổi nhiệt của 4,8 kg PuO₂ thành ≈110 W điện, ngày lẫn đêm. Gầm rocker-bogie sáu bánh nhôm Ø 50 cm có lỗ chữ Morse "JPL". Trong thân là SAM (40 kg) và CheMin, hai phòng thí nghiệm nhận bột đá qua lỗ nạp trên nóc xe.', s: [['899 kg', 'KHỐI LƯỢNG'], ['110 W', 'MMRTG'], ['Ø 50 cm', 'BÁNH']]},
  arm: {t: 'Cánh tay và mũi khoan', d: 'Cánh tay 2,1 m, năm khớp, mang đầu xoay 33 kg: máy khoan xoay-đập, kính lúp MAHLI, máy APXS, chổi DRT và CHIMRA để rây bột. Lần khoan đầu tiên vào đá John Klein (sol 182) cho lỗ Ø 1,6 cm sâu 6,4 cm; bột đá xám cho thấy nơi đây từng là hồ nước có thể nuôi sự sống.', s: [['2,1 m', 'CÁNH TAY'], ['Ø 1,6 cm', 'LỖ KHOAN'], ['49', 'LỖ ĐÃ KHOAN']]},
  mast: {t: 'Cột camera', d: 'Đầu cột cao ≈2,2 m: hai camera màu Mastcam cách nhau 25 cm, bốn Navcam và "con mắt" ChemCam: laser 1.067 nm bắn 30 phát vào đá cách tới 7 m, rồi kính 110 mm đọc ánh sáng plasma để biết đá có những nguyên tố nào. Hai cần nhỏ của trạm thời tiết REMS đo gió và nhiệt độ.', s: [['≤ 7 m', 'TẦM LASER'], ['30', 'PHÁT / ĐIỂM'], ['25 cm', 'HAI MẮT']]},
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
.dark .call span{color:#d6dbe0;text-shadow:0 1px 3px rgba(0,0,0,.85)}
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
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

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
  // the badge: the rover with its mast, hanging on the crane's lines
  add(`<svg style="position:absolute;left:12px;top:12px" width="62" height="62" viewBox="0 0 62 62"><path d="M31 4L16 30M31 4l15 26M31 4v26" stroke="#fff" stroke-width="1.6"/><rect x="12" y="30" width="38" height="11" rx="2" fill="#fff"/><path d="M42 30V18h5" stroke="#fff" stroke-width="3" fill="none"/><circle cx="15" cy="48" r="5" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="31" cy="48" r="5" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="47" cy="48" r="5" fill="none" stroke="#fff" stroke-width="2.4"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:82px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">MSL</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Curiosity <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · JPL · PHÓNG 26/11/2011 · ATLAS V 541 · HẠ CÁNH 06/08/2012 · HỐ GALE</div>`);
  add(`<div class="sm" style="position:absolute;left:990px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1258px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1300px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">7,5 m</div>`);
  add(`<div style="position:absolute;left:1440px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1454px;top:34px;line-height:14px;letter-spacing:2px">DÂY CẦN CẨU BAY<br>HẠ XE 899 KG<br>XUỐNG ĐẤT</div>`);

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
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:9.4px;line-height:1.4;color:#4b555e"></div>`);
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
      btn[`seq:${k}`] = add(`<div class="bt" style="left:${x.toFixed(1)}px;top:384px;width:${w.toFixed(1)}px;height:24px;padding:0;border:none;background:transparent;font-size:7.4px;letter-spacing:.1px">${SEQ_LABEL[k]}</div>`);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.1px;font-size:8px">SỐ LIỆU: NASA/JPL PRESS KIT 2012, WAY 2013, KARLGAARD 2013, SCHOENENBERGER 2013 · BẢN ĐỒ: SOLAR SYSTEM SCOPE (CC BY 4.0) · ĐỊA HÌNH, ĐÁ, MÀU DÙ, HƯỚNG BAY CỦA TẦNG HẠ: MÔ HÌNH</div>`);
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

  // ------------------------------------------------------------ the illustration note (what is drawn, not seen)
  const illus = add(`<div class="mo" style="position:absolute;left:800px;top:120px;transform:translateX(-50%);padding:3px 10px;border-radius:3px;background:rgba(40,30,24,.7);color:#ffd9c2;font-size:9.4px;font-weight:700;letter-spacing:1.4px;white-space:nowrap;opacity:0"></div>`);
  const ILLUS = ['', 'LUỒNG KHÍ ĐỘNG CƠ: VẼ MINH HỌA (NGOÀI ĐỜI GẦN NHƯ VÔ HÌNH)', 'TIA LASER HỒNG NGOẠI KHÔNG NHÌN THẤY: VẼ MINH HỌA'];

  // ------------------------------------------------------------ the closing card
  const fadeEl = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#000;opacity:0;z-index:40"></div>`);
  const card = add(`<div style="position:absolute;left:0;top:340px;width:1600px;text-align:center;opacity:0;z-index:41;color:#f4f6f8">
    <div class="mo" style="font-size:12px;letter-spacing:3px;color:#c9d0d6">06/08/2012 · HỐ GALE · 4,59° NAM, 137,44° ĐÔNG</div>
    <div style="font-size:34px;font-weight:700;margin-top:14px;letter-spacing:-.4px">Hạ cánh bằng cần cẩu bay · một phòng thí nghiệm trên bánh xe</div>
    <div class="mo" style="font-size:11px;letter-spacing:2px;margin-top:16px;color:#c9d0d6">HƠN 38 KM ĐƯỜNG · LEO HƠN 1 KM TRÊN NÚI SHARP · 49 LỖ KHOAN</div></div>`);

  // ------------------------------------------------------------ 01 diagrams
  const arriveDia = (k) => {
    let b = `<circle cx="70" cy="120" r="46" fill="#e8c9a6" stroke="${C.mars}" stroke-width="1.2"/>`;
    b += `<path d="M70 74a46 46 0 0 0 0 92a30 46 0 0 1 0-92z" fill="#3a3f4c" opacity=".35"/>`;
    b += `<path d="M246 10 L104 96" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    b += T8(140, 36, 'LAO THẲNG VÀO, KHÔNG VÀO QUỸ ĐẠO', C.ink, 6);
    const u = clamp(k, 0, 1);
    const qx = 246 + (104 - 246) * u;
    const qy = 10 + (96 - 10) * u;
    b += `<circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
    b += T8(124, 130, 'HỐ GALE: ĐANG LÀ BAN CHIỀU', C.mute, 6);
    b += T8(0, 176, 'SƠ ĐỒ, KHÔNG THEO TỈ LỆ');
    b += T8(0, 186, 'BAY 254 NGÀY, 567 TRIỆU KM · VÀO Ở 5,85 KM/S');
    return b;
  };
  const tProf = (R, f, hMax, marks, notes) => {
    const px = (c) => 8 + ((c - R[0]) / (R[1] - R[0])) * 240;
    const py = (h) => 150 - (clamp(h, 0, hMax) / hMax) * 140;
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
  const entryD = tProf(RANGES.entry, H, 140e3, [[EI, '131 KM', 6, 2], [E.peak, 'HÃM 12,6 g', 6, -4], [E.mortar, 'DÙ ≈12 KM', -56, -6]], ['ĐỘ CAO THEO THỜI GIAN', 'MỐC BAY THẬT (NASA) · ĐƯỜNG GIỮA: MÔ HÌNH', 'ĐỘ CAO TÍNH TỪ NƠI ĐÁP']);
  const chuteD = tProf(RANGES.chute, H, 12.5e3, [[E.mortar, 'CỐI BẮN DÙ', 6, 2], [E.hs, 'BỎ KHIÊN', 6, 2], [E.radar, 'RADAR', 6, 2], [E.bss, 'RỜI VỎ 1.674 M', -66, -8]], ['ĐỘ CAO THEO THỜI GIAN', 'MỐC: NASA · ĐƯỜNG CONG GIỮA: MÔ HÌNH', 'TRÊN DÙ TỪ 406 M/S XUỐNG ≈80 M/S']);
  const powerD = tProf(RANGES.power, H, 1800, [[E.bss, '1.674 M', 6, 2], [E.cv, '248 M · 32 M/S', 6, -2], [E.rsep, 'THẢ XE 21,5 M', -66, -8]], ['ĐỘ CAO TẦNG HẠ THEO THỜI GIAN', 'MỐC: NASA · NÉ NGANG 300 M', 'HÃM ĐỀU TỪ 142,7 M']);
  const craneDia = (x) => {
    // to scale: 6.4 px per metre; the ground, the stage, the bridles, the rover
    const k = 6.4;
    const gy = 150;
    const cx = 120;
    let b = `<line x1="0" x2="254" y1="${gy}" y2="${gy}" stroke="${C.mars}" stroke-width="1.4"/>`;
    for (let m = 0; m <= 20; m += 5) b += `<line x1="236" x2="242" y1="${(gy - m * k).toFixed(1)}" y2="${(gy - m * k).toFixed(1)}" stroke="${C.mute}"/>` + T8(244, gy - m * k + 2, `${m}`, C.mute, 6);
    const hDS = x.hDS;
    const fx = (x.flyX ?? 0) * k;
    const dsY = gy - hDS * k;
    const rY = gy - x.hr * k;
    if (!x.crashed) {
      const ang = x.fly ? -(x.fly.pitch ?? 0) : 0;
      b += `<g transform="translate(${(cx + Math.min(fx, 200)).toFixed(1)} ${dsY.toFixed(1)}) rotate(${ang.toFixed(1)})"><rect x="-13" y="-6" width="26" height="6" fill="${C.ink}"/><path d="M-12 0l-3 5M12 0l3 5" stroke="${C.ink}" stroke-width="1.4"/></g>`;
    }
    if (!x.cut && x.bridle > 0.02) b += `<path d="M${cx} ${dsY.toFixed(1)} L${cx - 9} ${(rY - 14).toFixed(1)} M${cx} ${dsY.toFixed(1)} L${cx + 9} ${(rY - 14).toFixed(1)}" stroke="${C.or}" stroke-width="1"/>`;
    b += `<rect x="${cx - 10}" y="${(rY - 14).toFixed(1)}" width="20" height="9" rx="1.5" fill="${C.or}"/>`;
    for (const dx of [-8, 0, 8]) b += `<circle cx="${cx + dx}" cy="${(rY - 2.5).toFixed(1)}" r="2.4" fill="none" stroke="${C.ink}" stroke-width="1"/>`;
    b += T8(0, 176, 'VẼ THEO TỈ LỆ · VẠCH: MÉT');
    b += T8(0, 186, `DÂY ${vn(x.bridle, 1)} / 7,5 M · TẦNG HẠ ${vn(hDS, 1)} M`);
    return b;
  };
  const drillDia = (x) => {
    // the hole in section, 1 cm = 16 px; the bit; the 6.4 cm mark
    const k = 1600;
    const top = 36;
    let b = `<rect x="20" y="${top}" width="214" height="124" fill="#d9d4cf" stroke="${C.ink}" stroke-width=".8"/>`;
    b += `<rect x="20" y="${top - 3}" width="214" height="3" fill="${C.mars}"/>`;
    const dpx = x.depth * k;
    b += `<rect x="${127 - 12.8 / 2}" y="${top}" width="12.8" height="${dpx.toFixed(1)}" fill="#3a3330"/>`;
    const bitTop = top - 30 + (x.depth > 0 ? dpx : 0);
    b += `<rect x="${127 - 5}" y="${(bitTop - 20).toFixed(1)}" width="10" height="${(30 + 20 - 0.1).toFixed(1)}" fill="#8d9196"/>`;
    const my = top + DRILL_DEPTH * k;
    b += `<line x1="150" x2="200" y1="${my.toFixed(1)}" y2="${my.toFixed(1)}" stroke="${C.or}" stroke-dasharray="3 2"/>` + T8(160, my - 3, '6,4 CM', C.or, 6.4);
    if (x.powder > 0.01) b += `<path d="M${127 - 6.4 - 18 * x.powder} ${top} Q127 ${top - 7 * x.powder} ${127 + 6.4 + 18 * x.powder} ${top}" fill="#9a9590"/>`;
    b += T8(26, top + 14, 'ĐÁ BÙN (MẶT CẮT)', C.ink, 6);
    b += T8(0, 176, 'MẶT CẮT THEO TỈ LỆ · MŨI Ø 1,6 CM');
    b += T8(0, 186, 'BỘT XÁM: ĐÁ BÊN DƯỚI LỚP BỤI ĐỎ');
    return b;
  };
  // ChemCam's spectrum, 240-850 nm (an illustration: line places real, heights MODEL)
  const LINES = [[279.6, 0.8, 'Mg'], [288.2, 0.55, 'Si'], [393.4, 1.0, 'Ca'], [396.2, 0.45, 'Al'], [404.6, 0.4, 'Fe'], [589.0, 0.7, 'Na'], [656.3, 0.35, 'H'], [777.4, 0.5, 'O']];
  const laserDia = (x) => {
    const px = (nm) => 8 + ((nm - 240) / (850 - 240)) * 240;
    const k = clamp(x.shot / 30, 0, 1) * (0.6 + 0.4 * x.flash);
    let b = `<line x1="8" x2="248" y1="140" y2="140" stroke="${C.ink}"/>`;
    for (const nm of [300, 400, 500, 600, 700, 800]) b += T8(px(nm) - 8, 151, `${nm}`, C.mute, 6);
    let d = `M8 140`;
    for (let nm = 240; nm <= 850; nm += 2) {
      let y = 0.04 + 0.03 * Math.sin(nm * 0.05);
      for (const [c, a] of LINES) y += a * Math.exp(-(((nm - c) / 2.2) ** 2));
      d += ` L${px(nm).toFixed(1)} ${(140 - y * 100 * k).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.blue}" stroke-width="1"/>`;
    if (k > 0.05) for (const [c, a, n] of LINES) b += T8(px(c) - 4, 140 - a * 100 * k - 4, n, C.ink, 6.4);
    b += T8(0, 166, 'BƯỚC SÓNG · NM');
    b += T8(0, 176, 'PHỔ MINH HỌA: VỊ TRÍ VẠCH THẬT, ĐỘ CAO MÔ HÌNH');
    b += T8(0, 186, `${x.shot}/30 PHÁT · LASER 1.067 NM, 5 NS`);
    return b;
  };

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMin, yMax, yTicks, xTicks, fmt = (v) => v) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - ((clamp(v, yMin, yMax) - yMin) / (yMax - yMin)) * (PC.y0 - PC.y1);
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
  const depthAt = (s) => {
    const k = (a, b) => clamp((s - a) / (b - a), 0, 1);
    return DRILL_DEPTH * Math.pow(k(DRILL.drill0, DRILL.drill1), 0.85) * (1 - k(DRILL.drill1 + 10, DRILL.retract1));
  };
  const CH = {
    arrive: chartOf(RANGES.arrive, (c) => arriveAt(c).h / 1e3, 0, 4000, [1000, 2000, 3000, 4000], [[E.csSep, 'TÁCH'], [E.cbm, 'KHỐI'], [EI - 180, '−3 PH']], (v) => `${v / 1000}k`),
    entry: chartOf(RANGES.entry, (c) => edlAt(c).accG, 0, 14, [4, 8, 12], [[EI, 'VÀO'], [E.peak, 'ĐỈNH'], [E.sufr, 'SUFR']], (v) => `${v}g`),
    chute: chartOf(RANGES.chute, (c) => edlAt(c).v, 0, 420, [100, 200, 300, 400], [[E.mortar, 'CỐI'], [E.hs, 'KHIÊN'], [E.radar + 30, 'RADAR']], (v) => `${v}`),
    power: chartOf(RANGES.power, (c) => edlAt(c).v, 0, 90, [30, 60, 90], [[E.bss, 'RỜI VỎ'], [E.cv, '32 M/S'], [E.rsep - 4, 'THẢ']], (v) => `${v}`),
    crane: chartOf(RANGES.crane, (c) => flyAt(c).y, 0, 140, [40, 80, 120], [[E.rsep, 'THẢ'], [E.td, 'CHẠM'], [CRASH.t - 2, 'RƠI']], (v) => `${v}`),
    drill: chartOf(RANGES.drill, (s) => depthAt(s) * 100, 0, 7, [2, 4, 6], [[0, '0'], [DRILL.drill0, 'KHOAN'], [DRILL.drill1, '+10 PH']], (v) => `${v}`),
    laser: chartOf(RANGES.laser, (s) => Math.min(30, Math.max(0, Math.floor(((s - LASER.shots0) / (LASER.shots1 - LASER.shots0)) * 30 + 1e-6) + (s >= LASER.shots0 ? 1 : 0))), 0, 30, [10, 20, 30], [[LASER.aim1, 'NGẮM'], [LASER.shots0, 'BẮN'], [LASER.shots1, 'XONG']], (v) => `${v}`),
  };
  const CHT = {arrive: 'ĐỘ CAO · KM · MÔ HÌNH', entry: 'GIA TỐC HÃM · g TRÁI ĐẤT', chute: 'VẬN TỐC · M/S', power: 'VẬN TỐC · M/S', crane: 'ĐỘ CAO TẦNG HẠ · M · BAY ĐI: MÔ HÌNH', drill: 'ĐỘ SÂU LỖ · CM', laser: 'SỐ PHÁT LASER'};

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
    arrive: tickSet([[E.csSep, 'TÁCH TẦNG BAY'], [E.cbm, 'BỎ 2 KHỐI 75 KG'], [EI - 180, '−3 PHÚT']], RANGES.arrive),
    entry: tickSet([[EI, 'MÉP KHÍ QUYỂN'], [E.peak, '12,6 g'], [E.bank[1], 'LẬT NGHIÊNG'], [E.sufr, 'BỎ 6 KHỐI']], RANGES.entry),
    chute: tickSet([[E.mortar, 'CỐI'], [E.hs, 'BỎ KHIÊN'], [E.radar, 'RADAR'], [E.bss - 6, 'RỜI VỎ']], RANGES.chute),
    power: tickSet([[E.bss, 'RỜI VỎ'], [E.light, 'BẬT MÁY'], [E.cv, '32 M/S'], [E.rsep - 1.5, 'THẢ XE']], RANGES.power),
    crane: tickSet([[E.rsep, 'THẢ XE'], [E.bridle, 'HẾT DÂY'], [E.td, 'CHẠM ĐẤT'], [CRASH.t, 'TẦNG HẠ RƠI']], RANGES.crane),
    drill: tickSet([[DRILL.unstow1, 'MỞ TAY'], [DRILL.drill0, 'BẮT ĐẦU KHOAN'], [DRILL.drill1, 'XONG']], RANGES.drill),
    laser: tickSet([[LASER.aim1, 'NGẮM'], [LASER.shots0, 'PHÁT ĐẦU'], [LASER.shots1, 'PHÁT 30']], RANGES.laser),
  };
  TICKS.tour = TICKS.crane;
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = RANGES[seq] ?? RANGES.crane;
    return (clamp(v, R[0], R[1]) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);
  const PHASE = {
    entry: 'MÉP KHÍ QUYỂN · KHIÊN NHIỆT ĐI ĐẦU',
    peak: 'GIẢM TỐC MẠNH NHẤT · KHIÊN NÓNG RỰC',
    bank: 'TỰ LÁI: LẬT NGHIÊNG ĐỔI HƯỚNG LỰC NÂNG',
    glide: 'BAY LƯỚT · NHẮM TÂM VÙNG ĐÁP',
    sufr: 'BỎ 6 KHỐI 25 KG · LẬT NGỬA RADAR XUỐNG',
    chute: 'CỐI BẮN DÙ · DÙ CĂNG TRONG ≈1 GIÂY',
    shield: 'TREO DƯỚI DÙ · KHIÊN NHIỆT RƠI',
    radar: 'RADAR ĐO MẶT ĐẤT · CHỜ ĐỘ CAO 1,7 KM',
    free: 'RỜI VỎ · RƠI TỰ DO ≈1 GIÂY',
    approach: 'TÁM ĐỘNG CƠ HÃM · NÉ NGANG 300 M',
    cv: 'HẠ ĐỀU 32 M/S',
    cd: 'HÃM ĐỀU VỀ 0,75 M/S',
    lower: 'NHẢ BA DÂY · BÁNH BUNG RA',
    crane: 'XE TREO DƯỚI TẦNG HẠ 7,5 M',
    touch: 'BÁNH CHẠM ĐẤT · CHỜ CẮT DÂY',
    fly: 'CẮT DÂY · TẦNG HẠ BAY ĐI',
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
      const il = s.illus ?? 0;
      if (il) illus.textContent = ILLUS[il];
      illus.style.opacity = il ? String(1 - fd) : '0';
      let rows;
      let mark = '';
      const cseq = seq === 'tour' ? 'crane' : seq;
      const chartMark = (v, sx2) => {
        const c = CH[cseq];
        const px = c.px(clamp(sx2, c.R[0], c.R[1]));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      cap.textContent = s.caption ?? '';
      cap.style.opacity = String(s.capO ?? 0);
      let tlK = 0;
      date.textContent = seq === 'drill' ? '08/02/2013' : seq === 'laser' ? '19/08/2012' : '06/08/2012';
      const toLand = (c) => (c < E.td ? `CÒN ${mmss(E.td - c)} TỚI LÚC CHẠM ĐẤT` : `ĐÃ CHẠM ĐẤT ${mmss(c - E.td)}`);
      if (seq === 'arrive') {
        clock.textContent = `${hms(x.c)} UTC · CÒN ${mmss(EI - x.c)} TỚI KHÍ QUYỂN`;
        phase.textContent = x.c < E.csSep ? 'TẦNG BAY CÒN GẮN · TỰ XOAY 2 VÒNG/PHÚT' : x.c < E.csSep + 40 ? 'TẦNG BAY TÁCH RA' : x.c < E.cbm ? 'NGỪNG XOAY · QUAY ĐÚNG HƯỚNG VÀO' : x.c < E.cbm + 30 ? 'BẮN HAI KHỐI CÂN BẰNG 75 KG' : 'KHOANG VÀO KHÍ QUYỂN RƠI THẲNG XUỐNG';
        dia.innerHTML = arriveDia((x.c - E.csSep + 200) / (EI - E.csSep + 200));
        tag02.innerHTML = 'TIẾP CẬN<span class="tag">MÔ HÌNH: QUỸ ĐẠO</span>';
        const sep = x.c >= E.csSep;
        const cb = x.c >= E.cbm;
        rows = [
          ['ĐỘ CAO', x.h / 4e6, `${vn(x.h / 1000, 0)} km`],
          ['VẬN TỐC', x.v / 6000, `${vn(x.v / 1000, 2)} km/s`],
          ['TẦNG BAY', sep ? 0 : 1, sep ? 'ĐÃ TÁCH' : 'CÒN GẮN'],
          ['KHỐI LƯỢNG', cb ? 3152 / 3839 : sep ? 3300 / 3839 : 1, cb ? '3.152 kg' : sep ? '3.300 kg' : '3.839 kg'],
          ['KHỐI 75 KG', cb ? 0 : 1, cb ? 'ĐÃ BỎ' : '2 CÒN GẮN'],
          ['TỚI KHÍ QUYỂN', (EI - x.c) / 660, mmss(EI - x.c)],
        ];
        mark = chartMark(x.h / 1e3, x.c);
        tlK = xOf('arrive', x.c);
      } else if (seq === 'drill') {
        clock.textContent = `SOL 182 · ĐÁ JOHN KLEIN · VỊNH YELLOWKNIFE`;
        phase.textContent = x.ret > 0 ? 'RÚT MŨI KHOAN · BỘT ĐI VÀO CHIMRA' : x.drilling ? 'MŨI KHOAN VỪA XOAY VỪA ĐẬP' : x.place > 0 ? 'ĐẶT HAI CHÂN TỲ LÊN ĐÁ' : 'MỞ CÁNH TAY';
        dia.innerHTML = drillDia(x);
        tag02.innerHTML = 'KHOAN<span class="tag">GIỜ CHI TIẾT: MÔ HÌNH</span>';
        rows = [
          ['CÁNH TAY', Math.max(x.arm, x.place), x.place >= 1 ? 'ĐÃ ĐẶT' : x.arm > 0 ? 'ĐANG MỞ' : 'GẬP'],
          ['ĐỘ SÂU', x.depth / DRILL_DEPTH, `${vn(x.depth * 100, 1)} cm`],
          ['MŨI KHOAN', x.drilling ? 1 : 0, x.drilling ? 'XOAY + ĐẬP' : 'ĐỨNG'],
          ['ĐƯỜNG KÍNH', 0.25, '1,6 cm'],
          ['BỘT ĐÁ', x.powder, x.powder > 0.01 ? 'XÁM' : '—'],
          ['THỜI GIAN', x.s / DRILL.end, `${mmss(x.s)} (MH)`],
        ];
        mark = chartMark(x.depth * 100, x.s);
        tlK = xOf('drill', x.s);
      } else if (seq === 'laser') {
        clock.textContent = `SOL 13 · ĐÁ CORONATION · ≈2,9 M TỪ CỘT (MH)`;
        phase.textContent = x.done ? 'XONG 30 PHÁT · ĐỌC PHỔ' : x.s >= LASER.shots0 ? `PHÁT ${x.shot}/30 · ĐÁ HÓA PLASMA` : 'XOAY ĐẦU CỘT NGẮM ĐÁ';
        dia.innerHTML = laserDia(x);
        tag02.innerHTML = 'CHEMCAM<span class="tag">PHỔ: MINH HỌA</span>';
        rows = [
          ['NGẮM', x.aim, x.aim >= 1 ? 'ĐÃ KHÓA' : 'ĐANG XOAY'],
          ['SỐ PHÁT', x.shot / 30, `${x.shot} / 30`],
          ['BƯỚC SÓNG', 0.6, '1.067 nm'],
          ['XUNG', 0.1, '5 ns'],
          ['ĐIỂM BẮN', 0.15, '≈0,5 mm'],
          ['TẦM TỐI ĐA', 0.4, '7 m'],
        ];
        mark = chartMark(x.shot, x.s);
        tlK = xOf('laser', x.s);
      } else if (seq === 'tour') {
        clock.textContent = '05:17:57 UTC · HỐ GALE · 4,59° NAM';
        phase.textContent = 'CÁC BỘ PHẬN, TÁCH RỜI TRONG KHÔNG GIAN';
        dia.innerHTML = craneDia({hDS: 8.98, hr: 0, bridle: 7.5, cut: false, flyX: 0});
        tag02.innerHTML = 'TOÀN BỘ TÀU<span class="tag">NASA</span>';
        rows = [
          ['LÚC PHÓNG', 1, '3.839 kg'],
          ['TẦNG BAY', 539 / 3839, '539 kg'],
          ['HỆ HẠ CÁNH', 2401 / 3839, '2.401 kg'],
          ['XE', 899 / 3839, '899 kg'],
          ['VÀO KHÍ QUYỂN', 3152 / 3839, '3.152 kg'],
          ['NHIÊN LIỆU HẠ', 390 / 3839, '≈390 kg'],
        ];
        mark = '';
        tlK = 1;
      } else {
        clock.textContent = `${hms(x.c)} UTC · ${toLand(x.c)}`;
        phase.textContent = PHASE[x.phase] ?? '';
        const R = RANGES[seq];
        if (seq === 'crane') {
          dia.innerHTML = craneDia({...x, cut: x.c >= E.cut});
          tag02.innerHTML = 'CẦN CẨU BAY<span class="tag">BAY ĐI: MÔ HÌNH</span>';
          const fl = x.c >= E.cut;
          rows = [
            ['TẦNG HẠ', Math.min(1, x.hDS / 25), `${vn(x.hDS, 1)} m`],
            ['XE CÁCH ĐẤT', x.hr / 14, `${vn(x.hr, 2)} m`],
            ['DÂY', x.bridle / 7.5, fl ? 'ĐÃ CẮT' : `${vn(x.bridle, 1)} / 7,5 m`],
            ['BÁNH XE', x.mobility, x.mobility >= 1 ? 'ĐÃ KHÓA' : x.mobility > 0 ? 'ĐANG BUNG' : 'GẬP'],
            ['VẬN TỐC HẠ', x.c < E.td ? x.v / 1 : 0, x.c < E.td ? `${vn(x.v, 2)} m/s` : x.c < E.td + 0.5 ? '0,6 m/s · CHẠM' : '0'],
            ['TẦNG HẠ BAY', fl ? Math.min(1, (x.flyX ?? 0) / 650) : 0, x.crashed ? `RƠI · ${vn(CRASH.x, 0)} m` : fl ? `${vn(x.flyX ?? 0, 0)} m` : 'CÒN TREO'],
          ];
          mark = chartMark(x.hDS, x.c);
        } else {
          const D = seq === 'entry' ? entryD : seq === 'chute' ? chuteD : powerD;
          const xx = D.px(clamp(x.c, R[0], R[1]));
          dia.innerHTML = D.base + `<circle cx="${xx.toFixed(1)}" cy="${D.py(x.h).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
          if (seq === 'entry') {
            tag02.innerHTML = 'VÀO KHÍ QUYỂN<span class="tag">GIỮA MỐC: MH</span>';
            const bank = ((((x.bank + 180) % 360) + 360) % 360) - 180;
            rows = [
              ['ĐỘ CAO', Math.sqrt(x.h / 131e3), `${vn(x.h / 1000, 1)} km`],
              ['VẬN TỐC', x.v / 6000, `${vn(x.v / 1000, 2)} km/s`],
              ['MACH', x.mach / 26, vn(x.mach, 1)],
              ['GIA TỐC HÃM', x.accG / PEAK_G, `${vn(x.accG, 1)} g`],
              ['GÓC LẬT', Math.abs(bank) / 180, `${bank >= 0 ? '+' : '−'}${vn(Math.abs(bank), 0)}°`],
              ['KHỐI 25 KG', x.ebm >= 0 ? Math.max(0, 1 - Math.floor(x.ebm / 2 + 1) / 6) : 1, x.ebm >= 0 ? `CÒN ${Math.max(0, 6 - Math.floor(x.ebm / 2 + 1))}/6` : '6 CÒN GẮN'],
            ];
            mark = chartMark(x.accG, x.c);
          } else if (seq === 'chute') {
            tag02.innerHTML = 'TRÊN DÙ<span class="tag">GIỮA MỐC: MÔ HÌNH</span>';
            rows = [
              ['ĐỘ CAO', x.h / 12e3, `${vn(x.h, 0)} m`],
              ['VẬN TỐC', x.v / 420, `${vn(x.v, 0)} m/s`],
              ['MACH', x.mach / 1.8, vn(x.mach, 2)],
              ['DÙ 21,5 M', x.mortar >= 0 ? 1 : 0, x.chute >= 0 ? 'ĐÃ CĂNG' : x.mortar >= 0 ? 'ĐANG BUNG' : 'TRONG ỐNG'],
              ['KHIÊN NHIỆT', x.hs >= 0 ? 0 : 1, x.hs >= 0 ? 'ĐÃ RƠI' : 'CÒN GẮN'],
              ['GIA TỐC', x.accG / 7, `${vn(x.accG, 1)} g`],
            ];
            mark = chartMark(x.v, x.c);
          } else {
            tag02.innerHTML = 'TẦNG HẠ<span class="tag">GIỮA MỐC: MÔ HÌNH</span>';
            rows = [
              ['ĐỘ CAO', Math.min(1, x.h / 1700), `${vn(x.h, 0)} m`],
              ['VẬN TỐC', x.v / 90, `${vn(x.v, 1)} m/s`],
              ['NÉ NGANG', x.divert, `${vn(300 * x.divert, 0)} / 300 m`],
              ['8 ĐỘNG CƠ', x.light >= 0 ? 1 : 0, x.light >= 0 ? 'ĐANG ĐỐT' : x.bss >= 0 ? 'ĐANG MỒI' : 'CHỜ'],
              ['VỎ + DÙ', x.bss >= 0 ? 0 : 1, x.bss >= 0 ? 'ĐÃ RỜI' : 'CÒN GẮN'],
              ['GIA TỐC', x.accG / 1.2, `${vn(x.accG, 2)} g`],
            ];
            mark = chartMark(x.v, x.c);
          }
        }
        tlK = xOf(seq, x.c);
      }
      const tk = seq === 'tour' ? 'crane' : seq;
      tlTime.textContent = {
        arrive: '06/08/2012 · TÁCH TẦNG BAY 05:00:46 UTC · VÀO KHÍ QUYỂN 05:10:46 UTC (GIỜ Ở SAO HỎA)',
        entry: '06/08/2012 · 05:10:46 UTC · 5,85 KM/S · GÓC VÀO −15,5° · CAO 131 KM TRÊN NƠI ĐÁP',
        chute: `06/08/2012 · CỐI BẮN DÙ ${hms(E.mortar)} · BỎ KHIÊN ${hms(E.hs)} · RỜI VỎ ${hms(E.bss)} UTC`,
        power: '06/08/2012 · RỜI VỎ 1.674 M · NÉ 300 M · 32 M/S TỪ 248 M · THẢ XE Ở 21,5 M',
        crane: `06/08/2012 · CHẠM ĐẤT 05:17:57 UTC · TRÁI ĐẤT NGHE TIN SAU ${mmss(ERT_LAG).replace(':', ' PH ')} S`,
        drill: '08/02/2013 · SOL 182 · LẦN KHOAN ĐẦU TIÊN · LỖ Ø 1,6 CM, SÂU 6,4 CM',
        laser: '19/08/2012 · SOL 13 · CHEMCAM BẮN 30 PHÁT VÀO ĐÁ CORONATION',
      }[tk];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(clamp(rows[i][1], 0, 1) * 76).toFixed(1)}px`;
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
void bridleAt;
