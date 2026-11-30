// The MESSENGER console at 1600 x 900, in Vietnamese (the other teardown pages' layout): header; 01 the clock, the
// phase and a diagram (MOI: the modelled path round Mercury from the integrated table, the burn arc in orange; the end:
// altitude over the last 15 minutes); 02 the readouts with a curve; 03 the subsystem card; 04 sequence; 05
// subsystems; 06 views; 07 display; the timeline along the bottom; the thermal legend; labels with leaders.
import {END, endAt, MOI, MOI_TAB, moiAt, RM} from './mission.js';
import {thermalColor} from './craft.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['shade', 'power', 'prop', 'sci', 'mag', 'comm'];
export const PART_LABEL = {shade: 'TẤM CHẮN', power: 'PIN', prop: 'ĐỘNG CƠ + BÌNH', sci: 'KHOA HỌC', mag: 'TỪ KẾ', comm: 'ĂNG-TEN'};
export const VIEWS = ['hero', 'wide', 'under', 'top'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', under: 'TỪ DƯỚI', top: 'TỪ TRÊN'};
export const DISPLAY = ['labels', 'section', 'exploded', 'thermal', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', thermal: 'NHIỆT ĐỘ', orbit: 'XOAY'};
export const SEQS = ['moi', 'end'];
export const SEQ_LABEL = {moi: 'VÀO QUỸ ĐẠO', end: 'VA CHẠM'};

export const CARD = {
  all: {t: 'MESSENGER', d: 'Tàu đầu tiên bay quanh Sao Thủy: hơn 4 năm trên quỹ đạo, 4.105 vòng, hơn 200.000 ảnh. Tấm chắn nắng gốm giữ cả con tàu ở nhiệt độ phòng, sát Mặt Trời gấp ba lần Trái Đất.', s: [['1.107,9 kg', 'LÚC PHÓNG'], ['599,4 kg', 'NHIÊN LIỆU'], ['6,14 m', 'SẢI CÁNH']]},
  shade: {t: 'Tấm chắn nắng 2,5 × 2 m', d: 'Hai lớp vải gốm Nextel bọc nhiều lớp Kapton, căng trên khung titan. Mặt trước tới ~350 °C, con tàu phía sau ~20 °C. Phải luôn lệch Mặt Trời dưới 12°.', s: [['~350 °C', 'MẶT TRƯỚC'], ['~20 °C', 'PHÍA SAU'], ['≤ 12°', 'LỆCH TỐI ĐA']]},
  power: {t: 'Hai tấm pin 1,5 × 1,65 m', d: 'Hai phần ba là gương phản xạ, một phần ba là tế bào GaAs hiệu suất 28 %. Gần Sao Thủy pin nghiêng hơn 70° khỏi Mặt Trời để giữ quanh 150 °C.', s: [['28 %', 'HIỆU SUẤT'], ['> 70°', 'NGHIÊNG'], ['23 Ah', 'ẮC QUY NiH₂']]},
  prop: {t: 'LEROS-1b + 3 bình titan', d: 'Ba bình Ø 0,56 × 1,04 m, vỏ mỏng tới 0,5 mm: hai bình hydrazin, một bình N₂O₄. Động cơ chính trên nóc, 4 đầu phun 22 N, 12 đầu phun 4,4 N.', s: [['~670 N', 'ĐỘNG CƠ CHÍNH'], ['317 s', 'XUNG RIÊNG'], ['599,4 kg', 'NHIÊN LIỆU']]},
  sci: {t: '7 thiết bị, 47,3 kg', d: 'Camera MDIS trên khớp xoay, laser đo độ cao MLA, phổ kế tia gamma, neutron, tia X, quang phổ MASCS. Tất cả nhìn xuống từ sàn dưới.', s: [['47,3 kg', 'TẢI KHOA HỌC'], ['8 xung/s', 'LASER MLA'], ['18 m', 'CHI TIẾT NHỎ NHẤT']]},
  mag: {t: 'Cần từ kế 3,6 m', d: 'Đưa cảm biến ra xa nhiễu từ của con tàu, đầu cần có tấm che nắng riêng. Tìm ra từ trường Sao Thủy lệch khoảng 480 km về phía bắc.', s: [['3,6 m', 'CẦN'], ['~480 km', 'LỆCH BẮC'], ['4,4 kg', 'KỂ CẢ CẦN']]},
  comm: {t: 'Ăng-ten mảng pha', d: 'Mảng pha đầu tiên trên một tàu thăm dò xa: 8 thanh ống dẫn sóng có khe, lái chùm sóng bằng điện tử ±60°, không bộ phận chuyển động, chịu hơn 300 °C.', s: [['±60°', 'QUÉT'], ['8', 'THANH'], ['104 kbit/s', 'TỐI ĐA']]},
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
const mmss = (s) => {
  const a = Math.max(0, Math.round(s));
  return `${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
};

export const MOI_RANGE = [-600, 1200];
export const END_RANGE = [-900, 60];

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

  // ------------------------------------------------------------ header (on a band: the space shots are dark)
  const hdr = add(`<div class="hdr"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:20px;top:20px" width="52" height="48" viewBox="0 0 52 48"><path d="M8 6q6 18 0 36" stroke="#fff" stroke-width="2.6" fill="none"/><rect x="16" y="15" width="12" height="18" rx="1.5" fill="#fff"/><path d="M28 24h20M4 24h12" stroke="#fff" stroke-width="1.4"/><rect x="34" y="17" width="12" height="14" fill="none" stroke="#fff" stroke-width="1.6"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:78px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">MSG</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">MESSENGER <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · APL · PHÓNG 03/08/2004 · QUỸ ĐẠO SAO THỦY 2011–2015</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1360px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">6,14 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">SẢI CÁNH<br>1.107,9 KG<br>LÚC PHÓNG</div>`);

  // ------------------------------------------------------------ 01 clock, phase, diagram
  panel(28, 112, 282, 318, 'NHIỆM VỤ', '01');
  const date = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const clock = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:228px;width:254px;height:1px;background:${C.line}"></div>`);
  const dia = add(`<svg style="position:absolute;left:42px;top:234px" width="254" height="190"></svg>`);

  // ------------------------------------------------------------ 02 readouts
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

  // ------------------------------------------------------------ 03 card
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.6px;line-height:1.5;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:14px;font-weight:700;white-space:nowrap"></div>`);
    const n = add(`<div class="sm" style="position:absolute;left:${x}px;top:303px;font-size:8px;letter-spacing:.8px"></div>`);
    return {v, n};
  });

  // ------------------------------------------------------------ thermal legend (shown with the NHIỆT ĐỘ display)
  const legend = add(`<div style="position:absolute;left:1313px;top:346px;width:258px;height:70px;opacity:0"></div>`);
  {
    let stops = '';
    for (let i = 0; i <= 20; i++) {
      const T = -20 + (370 * i) / 20;
      stops += `<stop offset="${(i / 20).toFixed(3)}" stop-color="#${thermalColor(T).getHexString()}"/>`;
    }
    const x = (T) => 14 + ((T + 20) / 370) * 228;
    legend.innerHTML = `<div class="cp" style="left:0;top:0;width:258px;height:70px"></div><div class="ph" style="left:14px;top:12px"><i></i>NHIỆT ĐỘ</div><svg style="position:absolute;left:0;top:30px" width="258" height="36"><defs><linearGradient id="tg">${stops}</linearGradient></defs><rect x="14" y="2" width="228" height="8" rx="2" fill="url(#tg)"/>${[[20, '20 °C'], [150, '150'], [350, '350 °C']].map(([T, t]) => `<line x1="${x(T)}" x2="${x(T)}" y1="10" y2="15" stroke="${C.ink}"/><text x="${x(T) - (T === 350 ? 28 : 8)}" y="25" font-size="8" fill="${C.ink}" font-family="JetBrains Mono">${t}</text>`).join('')}<text x="14" y="35" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">THÂN · PIN · MẶT TRƯỚC TẤM CHẮN (SỐ LIỆU APL)</text></svg>`;
  }

  // ------------------------------------------------------------ 04-07 buttons
  const btn = {};
  CTL = true;
  panel(1313, 346, 258, 78, 'CHUỖI', '04');
  add(`<div style="position:absolute;left:1327px;top:381px;width:230px;height:30px;border-radius:5px;background:#e9edf0"></div>`);
  btn.moi = add(`<div class="bt" style="left:1330px;top:384px;width:112px;height:24px;border:none;background:transparent">${SEQ_LABEL.moi}</div>`);
  btn.end = add(`<div class="bt" style="left:1442px;top:384px;width:112px;height:24px;border:none;background:transparent">${SEQ_LABEL.end}</div>`);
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

  // ------------------------------------------------------------ footer (on a dark band in space)
  const foot = add(`<div style="position:absolute;left:0;top:868px;width:1600px;height:32px;background:rgba(231,234,236,.92)"></div>`);
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU NASA / APL (BEDINI, MCADAMS, GOLD 2017) · BẢN ĐỒ SAO THỦY: SOLAR SYSTEM SCOPE CC BY 4.0 · VỊ TRÍ MẶT TRỜI: JPL HORIZONS</div>`);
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

  // ------------------------------------------------------------ diagram 01, MOI: the modelled path to scale
  const MD = {cx: 92, cy: 92, k: 74 / RM};
  // plane coords: periapsis of the final orbit along +x; drawn rotated so the burn sits at the bottom left
  const rot = 2.3;
  const mp = (x, y) => {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    return [MD.cx + (x * c - y * s) * MD.k, MD.cy - (x * s + y * c) * MD.k];
  };
  let moiBase = '';
  {
    moiBase += `<circle cx="${MD.cx}" cy="${MD.cy}" r="${(RM * MD.k).toFixed(1)}" fill="#c8bfb3"/>`;
    // the final orbit (one full period, analytic), faint
    {
      const a = MOI.a;
      const e = 1 - MOI.rp / a;
      let d = '';
      for (let i = 0; i <= 160; i++) {
        const nu = (i / 160) * Math.PI * 2;
        const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
        const [x, y] = mp(r * Math.cos(nu), r * Math.sin(nu));
        d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      moiBase += `<path d="${d}" fill="none" stroke="${C.faint}" stroke-width="1" stroke-dasharray="2 2"/>`;
    }
    let d = '';
    let b = '';
    for (const row of MOI_TAB) {
      if (row[0] % 10) continue;
      const [x, y] = mp(row[1], row[2]);
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      if (row[0] >= 0 && row[0] <= MOI.burn) b += `${b ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    moiBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1"/>`;
    moiBase += `<path d="${b}" fill="none" stroke="${C.or}" stroke-width="3" opacity=".55"/>`;
    const mark = (s, txt, dx, dy) => {
      const x = moiAt(s);
      const [px, py] = mp(x.x, x.y);
      return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="${C.ink}"/><text x="${(px + dx).toFixed(1)}" y="${(py + dy).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${txt}</text>`;
    };
    moiBase += mark(0, 'ĐỐT', 4, -4);
    moiBase += mark(MOI.burn, 'TẮT MÁY', 5, 8);
    moiBase += `<text x="0" y="176" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">ĐƯỜNG BAY: MÔ HÌNH, THEO TỈ LỆ · NÉT ĐỨT: QUỸ ĐẠO 12 GIỜ</text>`;
    moiBase += `<text x="0" y="186" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">ĐIỂM XA NHẤT 15.200 KM (NGOÀI KHUNG)</text>`;
  }
  // ------------------------------------------------------------ diagram 01, END: altitude over the last 15 minutes
  const ED = {x0: 26, x1: 250, y0: 160, y1: 10, hMax: 1000e3};
  const ex = (s) => ED.x0 + ((s - END_RANGE[0]) / (0 - END_RANGE[0])) * (ED.x1 - ED.x0);
  const ey = (h) => ED.y0 - Math.sqrt(Math.max(0, h) / ED.hMax) * (ED.y0 - ED.y1);
  let endBase = '';
  {
    for (const km of [10, 100, 300, 1000]) endBase += `<line x1="${ED.x0}" x2="${ED.x1}" y1="${ey(km * 1000).toFixed(1)}" y2="${ey(km * 1000).toFixed(1)}" stroke="${C.line}"/><text x="0" y="${(ey(km * 1000) + 3).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${km}</text>`;
    endBase += `<line x1="${ED.x0}" x2="${ED.x1}" y1="${ED.y0}" y2="${ED.y0}" stroke="${C.ink}"/>`;
    let d = '';
    for (let s = END_RANGE[0]; s <= 0; s += 5) d += `${d ? 'L' : 'M'}${ex(s).toFixed(1)} ${ey(endAt(s).h).toFixed(1)}`;
    endBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>`;
    for (const [s, t] of [[-900, '−15 PHÚT'], [-600, '−10'], [-300, '−5'], [0, 'VA CHẠM']]) endBase += `<text x="${(ex(s) - (s === 0 ? 30 : 4)).toFixed(1)}" y="${ED.y0 + 11}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${t}</text>`;
    endBase += `<text x="0" y="186" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">ĐỘ CAO (KM, THANG √) · CUNG CUỐI: MÔ HÌNH KEPLER</text>`;
  }

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const dvC = (() => {
    const px = (s) => PC.x0 + (s / MOI.burn) * (PC.x1 - PC.x0);
    const py = (dv) => PC.y0 - (dv / 900) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of [300, 600, 900]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v)}" y2="${py(v)}" stroke="${C.line}"/><text x="0" y="${py(v) + 3}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${v}</text>`;
    for (const [s, t] of [[0, '0:00'], [435, '7:15'], [MOI.burn, '14:30']]) b += `<text x="${px(s) - 10}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${t}</text>`;
    let d = '';
    for (let i = 0; i <= 48; i++) {
      const s = (MOI.burn * i) / 48;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(moiAt(s).dv).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py};
  })();
  const vC = (() => {
    const px = (s) => PC.x0 + ((s - END_RANGE[0]) / (0 - END_RANGE[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - ((v - 3000) / 1000) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of [3200, 3600, 4000]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/><text x="0" y="${(py(v) + 3).toFixed(1)}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${v / 1000}</text>`;
    let d = '';
    for (let s = END_RANGE[0]; s <= 0; s += 10) d += `${d ? 'L' : 'M'}${px(s).toFixed(1)} ${py(endAt(s).v || END.vImpact).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py};
  })();

  const tickSet = (list, xOf) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + xOf(v) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  const moiX = (s) => (s - MOI_RANGE[0]) / (MOI_RANGE[1] - MOI_RANGE[0]);
  const endX = (s) => (s - END_RANGE[0]) / (END_RANGE[1] - END_RANGE[0]);
  let capS = 0;
  for (let s = 0; s < MOI.burn; s++)
    if (moiAt(s).captured) {
      capS = s;
      break;
    }
  const TICKS = {
    moi: tickSet([[-60, 'LẮNG NHIÊN LIỆU'], [0, 'ĐỐT'], [capS, 'BỊ BẮT GIỮ'], [MOI.burn, 'TẮT MÁY']], moiX),
    end: tickSet([[-600, '−10 PHÚT'], [-120, '−2 PHÚT'], [0, 'VA CHẠM']], endX),
  };
  let tickMode = '';

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    moiX,
    endX,
    capS,
    update(s) {
      const x = s.mission;
      const endMode = s.seq === 'end';
      ui.classList.toggle('dark', !!s.dark);
      hdr.style.opacity = s.dark ? '1' : '0';
      foot.style.opacity = s.dark ? '1' : '0';
      // 01
      date.textContent = x.date;
      clock.textContent = endMode ? `${x.clock} UTC · ${x.s < 0 ? 'CÒN ' + mmss(-x.s) : 'SAU VA CHẠM ' + mmss(x.s)}${s.slow ? ' · QUAY CHẬM' : ''}` : `≈00:45 UTC (07:45 HÀ NỘI) · ${x.s < 0 ? 'T−' + mmss(-x.s) : 'T+' + mmss(x.s)}`;
      phase.textContent = x.phase;
      if (!endMode) {
        const [cx, cy] = mp(x.x, x.y);
        dia.innerHTML = moiBase + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      } else {
        const sx = ex(Math.max(END_RANGE[0], Math.min(0, x.s)));
        dia.innerHTML = endBase + `<circle cx="${sx.toFixed(1)}" cy="${ey(x.h).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      }
      // 02
      let rows;
      if (!endMode) {
        tag02.innerHTML = 'LEROS-1B<span class="tag">KHỐI LƯỢNG + ĐƯỜNG BAY: MÔ HÌNH</span>';
        rows = [
          ['THỜI GIAN ĐỐT', x.burnS / MOI.burn, `${mmss(x.burnS)} / 14:30`],
          ['ΔV ĐÃ HÃM', x.dv / MOI.dvFlown, `${vn(x.dv, 0)} m/s`],
          ['ĐỘ CAO', Math.sqrt(Math.max(0, x.h) / 3e6), `${vn(x.h / 1000, 0)} km`],
          ['VẬN TỐC', x.v / 4500, `${vn(x.v / 1000, 2)} km/s`],
          ['LỰC ĐẨY', x.thrust / 709, x.thrust ? `${vn(x.thrust, 0)} N` : '—'],
          ['KHỐI LƯỢNG', x.m / MOI.m0, `${vn(x.m, 0)} kg`],
        ];
        chartT.textContent = 'ΔV TÍCH LUỸ · M/S · THỰC TẾ 861,7';
        const ss = Math.min(MOI.burn, Math.max(0, x.s));
        const mx = dvC.px(ss);
        chart.innerHTML = dvC.base + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${dvC.py(x.dv).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      } else {
        tag02.innerHTML = 'CUNG CUỐI<span class="tag">MÔ HÌNH KEPLER</span>';
        const ke = 0.5 * END.mass * (x.hit ? END.vImpact : x.v) ** 2;
        rows = [
          ['ĐỘ CAO', Math.sqrt(x.h / 1e6), x.hit ? '0' : x.h >= 10000 ? `${vn(x.h / 1000, 0)} km` : x.h >= 1000 ? `${vn(x.h / 1000, 1)} km` : `${vn(x.h, 0)} m`],
          ['VẬN TỐC', x.hit ? 0 : x.v / 4000, x.hit ? '0' : `${vn(x.v / 1000, 3)} km/s`],
          ['QUÃNG CÒN', x.dist / 2.8e6, x.hit ? '—' : `${vn(x.dist / 1000, x.dist > 1e5 ? 0 : 1)} km`],
          ['THỜI GIAN CÒN', Math.max(0, -x.s) / 900, x.hit ? '—' : x.s > -10 ? `${vn(-x.s, 2)} s` : mmss(-x.s)],
          ['ĐỘNG NĂNG', x.hit ? 1 : ke / 3.92e9, `${vn(ke / 1e9, 2)} GJ`],
          ['HỐ VA CHẠM', x.hit ? 1 : 0, x.hit ? '~16 m' : '—'],
        ];
        chartT.textContent = 'VẬN TỐC · KM/S · CHẠM ĐẤT 3,912';
        const sc = Math.min(0, Math.max(END_RANGE[0], x.s));
        chart.innerHTML = vC.base + `<line x1="${vC.px(sc).toFixed(1)}" x2="${vC.px(sc).toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${vC.px(sc).toFixed(1)}" cy="${vC.py(x.hit ? END.vImpact : x.v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      }
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 76).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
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
      legend.style.opacity = String(s.thermalK ?? 0);
      // buttons
      const onBtn = (k, on) => {
        btn[k].style.background = on ? C.or : '#fff';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.or : C.faint;
      };
      for (const k of SEQS) {
        const on = s.seq === k;
        btn[k].style.background = on ? C.or : 'transparent';
        btn[k].style.color = on ? '#fff' : '#7d8892';
        btn[k].style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      // 08
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      if (tickMode !== s.seq) {
        tickMode = s.seq;
        ticks.innerHTML = TICKS[s.seq];
      }
      const k = endMode ? endX(Math.max(END_RANGE[0], Math.min(END_RANGE[1], x.s))) : moiX(Math.max(MOI_RANGE[0], Math.min(MOI_RANGE[1], x.s)));
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = endMode ? `30/04/2015 · ${x.clock} UTC · 54,44° B, 210,12° Đ · GỜ ĐÁ BẮC BỒN SHAKESPEARE` : `18/03/2011 · ĐỐT ~14,5 PHÚT · TẤM CHẮN LỆCH MẶT TRỜI ${vn(s.offSun ?? 0, 1)}° (GIỚI HẠN 12°)`;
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
