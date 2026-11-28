// The Saturn V console, laid out at 1600 x 900 in Vietnamese, the Titan page's grammar: the AS-506 badge and the
// title; 01 the flight (clock, UTC, phase; the climb drawn as downrange against altitude, then from orbit on an Earth
// disc); 02 flight data (altitude, speed, acceleration, mass, thrust, dynamic pressure, the speed curve); 03 the part
// card; 04 sequence; 05 parts; 06 views; 07 display; the flight timeline along the bottom; labels with leaders; the
// pointer. update(s) redraws every live part from the frame's state.
import {EV, EVENTS, RE, T0, T_END, TAB, tOfU, uOfT} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['sic', 'sii', 'sivb', 'lm', 'csm', 'les'];
export const PART_LABEL = {sic: 'S-IC', sii: 'S-II', sivb: 'S-IVB', lm: 'LM', csm: 'CSM', les: 'THÁP THOÁT HIỂM'};
export const VIEWS = ['hero', 'side', 'base', 'top'];
export const VIEW_LABEL = {hero: 'TOÀN CẢNH', side: 'NẰM NGANG', base: 'ĐỘNG CƠ', top: 'ĐẦU MŨI'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['ascent', 'tli'];
export const SEQ_LABEL = {ascent: 'LÊN QUỸ ĐẠO', tli: 'TỚI MẶT TRĂNG'};

export const CARD = {
  all: {t: 'Saturn V · AS-506', d: 'Cao 110,6 m, nặng 2.938 t lúc khởi động. Ba tầng đốt 11 phút 40 giây để đưa Apollo 11 lên quỹ đạo chờ; tầng ba đốt thêm lần nữa để đi về phía Mặt Trăng.', s: [['110,6 m', 'CAO'], ['2.938 t', 'LÚC KHỞI ĐỘNG'], ['3 + TÀU', 'TẦNG']]},
  sic: {t: 'Tầng 1 S-IC · 5 × F-1', d: 'Dầu hoả RP-1 ở dưới, oxy lỏng ở trên; năm ống dẫn oxy xuyên thẳng qua bình dầu. Năm F-1 nuốt hơn 13 t thuốc mỗi giây, đốt 2 phút 41 giây.', s: [['33,6 MN', 'LỰC ĐẨY'], ['2.146 t', 'THUỐC'], ['161 s', 'ĐỐT']]},
  sii: {t: 'Tầng 2 S-II · 5 × J-2', d: 'Bình oxy là một khối bầu dục 10 m ở đáy; bình hydro ngồi lên nó qua một vách chung cách nhiệt, chịu chênh lệch 70 °C. Năm J-2 đốt 6 phút 24 giây.', s: [['5,1 MN', 'LỰC ĐẨY'], ['443 t', 'THUỐC'], ['384 s', 'ĐỐT']]},
  sivb: {t: 'Tầng 3 S-IVB · 1 × J-2', d: 'Đốt hai lần: 2 phút 27 giây để vào quỹ đạo chờ, rồi 5 phút 47 giây để rời Trái Đất. Vành thiết bị IU trên đỉnh lái cả tên lửa.', s: [['901 kN', 'LỰC ĐẨY'], ['107 t', 'THUỐC'], ['2 LẦN', 'ĐỐT']]},
  lm: {t: 'Eagle nằm trong SLA', d: 'Tàu đổ bộ LM-5 gập càng, đứng thẳng trong bộ chuyển tiếp SLA, giữ ở bốn điểm. Bốn tấm SLA mở ra khi CSM tách; CSM quay đầu, ghép nối rồi kéo Eagle ra.', s: [['15,1 t', 'LM-5'], ['8,53 m', 'SLA'], ['4 TẤM', 'MỞ RA']]},
  csm: {t: 'Columbia: CM + SM', d: 'Khoang chỉ huy chở ba người, ngồi dưới tấm che BPC suốt lúc bay qua khí quyển. Mô-đun phục vụ mang động cơ SPS 91 kN, pin nhiên liệu và oxy.', s: [['28,8 t', 'CSM'], ['3,91 m', 'ĐƯỜNG KÍNH'], ['91 kN', 'SPS']]},
  les: {t: 'Tháp thoát hiểm LES', d: 'Một động cơ rắn 654 kN có thể giật khoang chỉ huy khỏi một tên lửa đang hỏng. Apollo 11 không cần đến: tháp tự bỏ đi ở giây 197,9 cùng tấm che BPC.', s: [['10,2 m', 'CAO'], ['654 kN', 'ĐỘNG CƠ'], ['4,0 t', 'KHỐI LƯỢNG']]},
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
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}

.film .ctl{display:none!important}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const LAUNCH_UTC = Date.UTC(1969, 6, 16, 13, 32, 0);

export function createConsole(app, opts = {}) {
  const VAT = opts.vAt ?? ((t) => TAB.v[Math.min(TAB.n - 1, Math.max(0, Math.round((t - T0) / TAB.DT)))]);
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  if (opts.film) ui.classList.add('film');
  let CTL = false; // controls: hidden in the film (nobody can press them in a video)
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
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:28px;top:16px" width="22" height="58" viewBox="0 0 22 58"><path d="M11 0l1.6 5v5h-3.2V5z M8.6 10h4.8l1.2 6H7.4z M7.2 16h7.6v6l3 4v30H4.2V26l3-4z" fill="#fff"/><path d="M4.2 50 0 57h4.2zM17.8 50 22 57h-4.2z" fill="#fff"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:62px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:1.6px">AS-506</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÊN LỬA</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Saturn V · Apollo 11 <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">TÊN LỬA ĐƯA NGƯỜI LÊN MẶT TRĂNG · 16/07/1969 · LC-39A, MŨI KENNEDY</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1372px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">1969</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">BA TẦNG<br>HAI TÀU<br>BA NGƯỜI</div>`);
  {
    let h = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) h += `<path d="M${c * 25.5 + 4} ${r * 25.5}v8M${c * 25.5} ${r * 25.5 + 4}h8" stroke="${C.or}" stroke-width="1.1" opacity=".6"/>`;
    add(`<svg style="position:absolute;left:808px;top:80px" width="300" height="64">${h}</svg>`);
  }

  // ------------------------------------------------------------ 01 the flight
  panel(28, 112, 282, 318, 'CHUYẾN BAY', '01');
  const clock = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const utc = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:228px;width:254px;height:1px;background:${C.line}"></div>`);
  const prof = add(`<svg style="position:absolute;left:42px;top:234px" width="254" height="190"></svg>`);

  // ------------------------------------------------------------ 02 flight data
  panel(28, 444, 282, 296, 'SỐ LIỆU BAY', '02');
  const ROWS = ['ĐỘ CAO', 'VẬN TỐC', 'GIA TỐC', 'KHỐI LƯỢNG', 'LỰC ĐẨY', 'ÁP SUẤT ĐỘNG'];
  const bars = ROWS.map((n, i) => {
    const y = 482 + i * 25;
    add(`<div class="sm" style="position:absolute;left:42px;top:${y}px">${n}</div>`);
    add(`<div style="position:absolute;left:136px;top:${y + 4}px;width:76px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:136px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {f, v};
  });
  add(`<div style="position:absolute;left:42px;top:634px;width:254px;height:1px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:642px">VẬN TỐC QUÁN TÍNH · KM/S · MỐC THẬT + MÔ HÌNH</div>`);
  const chart = add(`<svg style="position:absolute;left:42px;top:656px" width="254" height="76"></svg>`);
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const px = (t) => PC.x0 + uOfT(t) * (PC.x1 - PC.x0);
  const py = (v) => PC.y0 - (v / 12000) * (PC.y0 - PC.y1);
  let curve = '';
  for (let i = 0; i <= 240; i++) {
    const t = tOfU(i / 240);
    curve += `${i ? 'L' : 'M'}${px(t).toFixed(1)} ${py(VAT(t)).toFixed(1)}`;
  }
  const chartBase =
    `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>` +
    [4, 8, 12].map((w) => `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(w * 1000)}" y2="${py(w * 1000)}" stroke="${C.line}" stroke-width="1"/><text x="2" y="${py(w * 1000) + 3}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${w}</text>`).join('') +
    [[0, '0'], [720, '12 PH'], [EV.tliOff, '2 G 50'], [T_END, '4 G 20']].map(([t, n]) => `<text x="${Math.min(PC.x1 - 24, px(t) - 4)}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`).join('') +
    `<path d="${curve}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;

  // ------------------------------------------------------------ 03 part card
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.6px;line-height:1.5;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:15px;font-weight:700;white-space:nowrap"></div>`);
    const n = add(`<div class="sm" style="position:absolute;left:${x}px;top:303px;font-size:8px;letter-spacing:.8px"></div>`);
    return {v, n};
  });

  // ------------------------------------------------------------ 04 sequence, 05 parts, 06 views, 07 display
  const btn = {};
  CTL = true;
  panel(1313, 346, 258, 78, 'CHUỖI', '04');
  add(`<div style="position:absolute;left:1327px;top:381px;width:230px;height:30px;border-radius:5px;background:#e9edf0"></div>`);
  btn.ascent = add(`<div class="bt" style="left:1330px;top:384px;width:112px;height:24px;border:none;background:transparent">${SEQ_LABEL.ascent}</div>`);
  btn.tli = add(`<div class="bt" style="left:1442px;top:384px;width:112px;height:24px;border:none;background:transparent">${SEQ_LABEL.tli}</div>`);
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

  // ------------------------------------------------------------ 08 the flight timeline
  CTL = false;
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
  {
    // ticks: the ascent's crowd of events on two rows; names only where they fit
    const SHOW = ['liftoff', 'maxq', 'sicSep', 'les', 'siiSep', 'orbit', 'tli', 'tliOff', 'csmSep', 'dock', 'lmExt'];
    let h = '';
    // greedy: each name takes the first row where it clears the last name by 6 px, else it is dropped
    const rowEnd = [-1e9, -1e9];
    EVENTS.forEach((e, i) => {
      const x = TL.x + uOfT(e.t) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      if (!SHOW.includes(e.key) || !i) return;
      const w = e.name.length * 5.0;
      let a = x - w / 2;
      a = Math.min(a, TL.x + TL.w - w);
      const r = rowEnd.findIndex((end) => a > end + 6);
      if (r < 0) return;
      rowEnd[r] = a + w;
      h += `<div class="sm" style="position:absolute;left:${a}px;top:${r ? 802 : 790}px;font-size:7.2px;letter-spacing:.4px;white-space:nowrap">${e.name}</div>`;
    });
    // the coast: a hatched stretch
    const xa = TL.x + uOfT(EV.orbit) * TL.w;
    const xb = TL.x + uOfT(EV.tli) * TL.w;
    h += `<div class="sm" style="position:absolute;left:${(xa + xb) / 2}px;top:826px;transform:translateX(-50%);font-size:7px">QUỸ ĐẠO CHỜ 2 G 32 PH</div>`;
    ticks.innerHTML = h;
  }

  // ------------------------------------------------------------ footer
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px">MÔ HÌNH THỦ TỤC · MỐC GIỜ, ĐỘ CAO, VẬN TỐC AS-506 (SP-4029, BÁO CÁO ĐÁNH GIÁ CHUYẾN BAY) · GIỮA CÁC MỐC: MÔ HÌNH BAY</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels, the pointer
  const callSvg = add(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div data-callouts style="position:absolute;inset:0"></div>`);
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

  // ------------------------------------------------------------ 01 plots: the climb (downrange vs altitude, square-root
  // axes so the first kilometres get room), then from orbit the track round the Earth on a log radius
  const PF = {x0: 8, x1: 246, y0: 176, y1: 8};
  const pfx = (km) => PF.x0 + Math.sqrt(Math.max(0, km) / 3000) * (PF.x1 - PF.x0);
  const pfy = (km) => PF.y0 - Math.sqrt(Math.max(0, km) / 220) * (PF.y0 - PF.y1);
  const PATH = [];
  for (let i = 0; i <= 300; i++) {
    const t = (EV.orbit * i) / 300;
    const k = Math.min(TAB.n - 1, Math.round((t - T0) / TAB.DT));
    PATH.push([t, pfx(TAB.x[k] / 1000), pfy(TAB.h[k] / 1000)]);
  }
  let pfBase = `<rect x="${PF.x0}" y="${PF.y0}" width="${PF.x1 - PF.x0}" height="6" fill="#dfe6ec"/>`;
  for (const [hk, n] of [[10, '10 KM'], [50, '50'], [100, '100'], [186, 'QUỸ ĐẠO CHỜ']]) pfBase += `<line x1="${PF.x0}" x2="${PF.x1}" y1="${pfy(hk)}" y2="${pfy(hk)}" stroke="${hk === 186 ? C.blue : C.line}" stroke-width="1" ${hk === 186 ? 'stroke-dasharray="2 3"' : ''}/><text x="${PF.x1 - 2}" y="${pfy(hk) - 3}" text-anchor="end" font-size="6.8" fill="${hk === 186 ? C.blue : C.mute}" font-family="JetBrains Mono">${n}</text>`;
  for (const [km, n] of [[100, '100'], [1000, '1.000'], [2900, '2.900 KM']]) pfBase += `<text x="${Math.min(PF.x1 - 18, pfx(km))}" y="${PF.y0 + 14}" text-anchor="middle" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`;
  // the orbit view: the Earth at the centre, the radius on a log scale out to 30,000 km
  const OC = {x: 127, y: 94};
  const LOGR = Math.log10((RE + 3.0e7) / RE);
  const orr = (r) => 15 + 74 * (Math.log10(Math.max(RE, r) / RE) / LOGR);
  const opt = (r, th) => [OC.x + orr(r) * Math.cos(Math.PI - th), OC.y - orr(r) * Math.sin(Math.PI - th)];
  const OPATH = [];
  for (let t = EV.orbit; t <= T_END; t += 20) {
    const k = Math.min(TAB.n - 1, Math.round((t - T0) / TAB.DT));
    OPATH.push([t, ...opt(TAB.r[k], TAB.th[k])]);
  }
  let orBase = `<circle cx="${OC.x}" cy="${OC.y}" r="15" fill="#d5e2ec" stroke="${C.blue}" stroke-width=".8"/>`;
  for (const [hk, n] of [[1000, '1.000 KM'], [10000, '10.000'], [30000, '30.000']]) orBase += `<circle cx="${OC.x}" cy="${OC.y}" r="${orr(RE + hk * 1000).toFixed(1)}" fill="none" stroke="${C.line}" stroke-width=".8"/><text x="${OC.x + 3}" y="${(OC.y - orr(RE + hk * 1000) - 2).toFixed(1)}" font-size="6.6" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`;
  orBase += `<text x="${PF.x0}" y="${PF.y0 + 12}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">ĐỘ CAO TRÊN TRỤC LOG · TRÁI ĐẤT Ở GIỮA</text>`;

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    update(s) {
      const x = s.flight;
      // 01
      clock.textContent = x.clock;
      const d = new Date(LAUNCH_UTC + x.t * 1000);
      utc.textContent = `16/07/1969 · ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(2, '0')} UTC`;
      phase.textContent = x.phase;
      if (x.t < EV.orbit + 40) {
        let i = 0;
        while (i < PATH.length - 1 && PATH[i + 1][0] <= x.t) i++;
        let p = '';
        for (let k = 0; k <= i; k++) p += `${k ? 'L' : 'M'}${PATH[k][1].toFixed(1)} ${PATH[k][2].toFixed(1)}`;
        const cx = pfx(x.x / 1000);
        const cy = pfy(Math.min(220, x.h / 1000));
        p += `L${cx.toFixed(1)} ${cy.toFixed(1)}`;
        prof.innerHTML = pfBase + `<path d="${p}" fill="none" stroke="${C.or}" stroke-width="1.4"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/><text x="${Math.min(170, cx + 7).toFixed(1)}" y="${Math.max(18, cy - (cx < PF.x0 + 90 ? 16 : 6)).toFixed(1)}" font-size="8" font-weight="700" fill="${C.ink}" font-family="JetBrains Mono">${vn(Math.max(0, x.x) / 1000, 0)} KM XUÔI</text><text x="${PF.x0}" y="${PF.y0 - 4}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">MẶT ĐẤT · TRỤC √</text>`;
      } else {
        let i = 0;
        while (i < OPATH.length - 1 && OPATH[i + 1][0] <= x.t) i++;
        // the last two hours of track, so the parking orbit does not pile up into a ring
        const i0 = Math.max(0, i - 360);
        let p = '';
        for (let k = i0; k <= i; k++) p += `${k > i0 ? 'L' : 'M'}${OPATH[k][1].toFixed(1)} ${OPATH[k][2].toFixed(1)}`;
        const [cx, cy] = opt(x.r, x.th);
        p += `L${cx.toFixed(1)} ${cy.toFixed(1)}`;
        prof.innerHTML = orBase + `<path d="${p}" fill="none" stroke="${C.or}" stroke-width="1.3"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/><text x="${PF.x0}" y="${PF.y0 - 4}" font-size="8" font-weight="700" fill="${C.ink}" font-family="JetBrains Mono">${vn((x.r - RE) / 1000, 0)} KM CÁCH MẶT ĐẤT</text>`;
      }
      // 02
      {
        const hk = x.h / 1000;
        const vals = [
          [Math.sqrt(hk / 30000), hk < 10 ? `${vn(x.h, 0)} m` : `${vn(hk, hk < 1000 ? 1 : 0)} km`],
          [x.v / 11000, `${vn(x.v / 1000, 2)} km/s`],
          [x.acc / 4.5, x.F < 1 || x.t < EV.liftoff ? '0 g' : `${vn(x.acc, 2)} g`],
          [x.m / 2.94e6, x.m > 10000 ? `${vn(x.m / 1000, 1)} t` : `${vn(x.m, 0)} kg`],
          [x.F / 4e7, x.F < 1 ? '—' : x.F > 1e6 ? `${vn(x.F / 1e6, 2)} MN` : `${vn(x.F / 1000, 0)} kN`],
          [x.q / 36000, x.q < 1 ? '0' : `${vn(x.q / 1000, 1)} kPa`],
        ];
        bars.forEach((b, i) => {
          b.f.style.width = `${(Math.min(1, Math.max(0, vals[i][0])) * 76).toFixed(1)}px`;
          b.v.textContent = vals[i][1];
        });
        const mx = px(x.t);
        const my = py(x.v);
        chart.innerHTML = chartBase + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      }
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
      const onBtn = (k, on, gone = false) => {
        btn[k].style.background = on ? C.or : '#fff';
        btn[k].style.color = on ? '#fff' : gone ? '#b3bbc2' : C.ink;
        btn[k].style.borderColor = on ? C.or : C.faint;
      };
      for (const k of SEQS) {
        const on = s.seq === k;
        btn[k].style.background = on ? C.or : 'transparent';
        btn[k].style.color = on ? '#fff' : '#7d8892';
        btn[k].style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k, !x.attached[k]);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      // 08
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      const k = uOfT(x.t);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = `16/07/1969 · ${x.clock}`;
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
        const ex = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
