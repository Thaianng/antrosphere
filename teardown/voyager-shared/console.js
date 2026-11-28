// The Voyager console (either craft; the mission text comes from the profile), laid out at 1600 x 900, in Vietnamese: the V1 badge and the title; 01 the voyage (date,
// phase, a top-down map of the track on a square-root scale); 02 signal and power (distance, light time, RTG watts,
// speed, data rate, instruments still on, the power curve); 03 the subsystem card; 04 sequence; 05 subsystems;
// 06 views; 07 display; the mission timeline along the bottom; labels with leaders into the craft; the pointer.
// update(s) redraws every live part from the frame's state.
import {EVENTS, INSTR, LAUNCH, LAUNCH_DATE, LIGHT_DAY_AU, M_END, M_NOW, mOfU, P, powerW, uOfM, craftAU} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['hga', 'bus', 'rtg', 'sci', 'mag', 'pra', 'record'];
export const PART_LABEL = {hga: 'ĂNG-TEN', bus: 'THÂN TÀU', rtg: 'PIN RTG', sci: 'KHOA HỌC', mag: 'TỪ KẾ', pra: 'ROI 10 M', record: 'ĐĨA VÀNG'};
export const VIEWS = ['hero', 'wide', 'earth', 'under'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', earth: 'TỪ TRÁI ĐẤT', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'exploded', 'waves', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', waves: 'SÓNG VÔ TUYẾN', orbit: 'XOAY'};
export const SEQS = ['deploy', 'cruise'];
export const SEQ_LABEL = {deploy: 'TRIỂN KHAI', cruise: 'HÀNH TRÌNH'};

// the subsystem card: what it is, three numbers
export const CARD = {
  hga: {t: 'Ăng-ten chảo', d: 'Chảo Cassegrain hướng về Trái Đất. Máy phát X-band chỉ 18 W, yếu hơn bóng đèn tủ lạnh.', s: [['3,66 m', 'ĐƯỜNG KÍNH'], ['8,4 GHz', 'X-BAND'], ['~48 dBi', 'ĐỘ LỢI']]},
  bus: {t: 'Thân 10 khoang', d: 'Mười khoang điện tử quanh bình hydrazine titan: ba máy tính, radio, bộ ghi băng.', s: [['1,78 m', 'NGANG'], ['47 cm', 'CAO'], ['~100 kg', 'HYDRAZINE']]},
  rtg: {t: 'Pin hạt nhân RTG', d: 'Ba MHW-RTG nối đuôi trên cần. Nhiệt Pu-238 qua cặp nhiệt điện SiGe thành điện, không bộ phận chuyển động.', s: [['474 W', 'LÚC PHÓNG'], ['24 viên', 'PU-238 / PIN'], ['87,7 năm', 'BÁN RÃ']]},
  sci: {t: 'Cần khoa học + bệ quét', d: 'Đầu cần là bệ quét 2 trục mang máy ảnh, phổ kế hồng ngoại, tử ngoại. Gần thân là tia vũ trụ, plasma, hạt.', s: [['~2,5 m', 'CẦN'], ['2 trục', 'BỆ QUÉT'], ['0,5 m', 'KÍNH IRIS']]},
  mag: {t: 'Cần từ kế', d: 'Giàn Astromast sợi thuỷ tinh bung từ hộp, đẩy cảm biến xa nhiễu từ của tàu. Vẫn còn đo.', s: [['13 m', 'DÀI'], ['23 cm', 'TIẾT DIỆN'], ['7 + 13 m', 'CẢM BIẾN']]},
  pra: {t: 'Hai ăng-ten roi', d: 'Hai roi 10 m xoè chữ V, nghe sóng plasma và vô tuyến hành tinh. PWS vẫn đang nghe.', s: [['2 × 10 m', 'DÀI'], ['PWS', 'CÒN BẬT'], ['2008', 'PRA TẮT']]},
  record: {t: 'Đĩa vàng', d: 'Đĩa đồng mạ vàng, nắp nhôm khắc cách phát. Lời chào, âm thanh và nhạc của Trái Đất.', s: [['30 cm', 'ĐĨA'], ['115', 'HÌNH ẢNH'], ['55', 'NGÔN NGỮ']]},
  ...P.card,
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

export function createConsole(app, opts = {}) {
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
  add(`<svg style="position:absolute;left:24px;top:24px" width="44" height="40" viewBox="0 0 44 40"><ellipse cx="22" cy="12" rx="17" ry="5.5" fill="#fff"/><path d="M14 16h16l-2 8H16z" fill="#fff"/><path d="M22 6v-5" stroke="#fff" stroke-width="2"/><path d="M30 20L43 38M14 20L2 28" stroke="#fff" stroke-width="1.6"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:84px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">${P.badge}</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">${P.name} <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">${P.header.sub}</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1380px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">${P.header.big}</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">${P.header.small}</div>`);
  {
    let h = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) h += `<path d="M${c * 25.5 + 4} ${r * 25.5}v8M${c * 25.5} ${r * 25.5 + 4}h8" stroke="${C.or}" stroke-width="1.1" opacity=".6"/>`;
    add(`<svg style="position:absolute;left:808px;top:80px" width="300" height="64">${h}</svg>`);
  }

  // ------------------------------------------------------------ 01 the voyage
  panel(28, 112, 282, 318, 'HÀNH TRÌNH', '01');
  const date = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const clock = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:228px;width:254px;height:1px;background:${C.line}"></div>`);
  const map = add(`<svg style="position:absolute;left:42px;top:234px" width="254" height="190"></svg>`);

  // ------------------------------------------------------------ 02 signal and power
  panel(28, 444, 282, 296, 'TÍN HIỆU & NĂNG LƯỢNG', '02');
  const ROWS = ['CÁCH TRÁI ĐẤT', 'TÍN HIỆU ĐI', 'NGUỒN ĐIỆN', 'TỐC ĐỘ', 'DỮ LIỆU', 'THIẾT BỊ BẬT'];
  const bars = ROWS.map((n, i) => {
    const y = 482 + i * 25;
    add(`<div class="sm" style="position:absolute;left:42px;top:${y}px">${n}</div>`);
    add(`<div style="position:absolute;left:136px;top:${y + 4}px;width:76px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:136px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {f, v};
  });
  add(`<div style="position:absolute;left:42px;top:634px;width:254px;height:1px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:642px">CÔNG SUẤT RTG · W</div>`);
  const chart = add(`<svg style="position:absolute;left:42px;top:656px" width="254" height="76"></svg>`);
  // the power curve is fixed; only its marker moves
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const yr0 = 1970 + LAUNCH / (365.25 * 86400000);
  const yrEnd = 1970 + (LAUNCH + M_END * 86400000) / (365.25 * 86400000);
  const px = (y) => PC.x0 + ((y - yr0) / (yrEnd - yr0)) * (PC.x1 - PC.x0);
  const py = (w) => PC.y0 - ((w - 150) / (480 - 150)) * (PC.y0 - PC.y1);
  let curve = '';
  for (let i = 0; i <= 60; i++) {
    const y = yr0 + (i / 60) * (yrEnd - yr0);
    curve += `${i ? 'L' : 'M'}${px(y).toFixed(1)} ${py(powerW((y - yr0) * 365.25)).toFixed(1)}`;
  }
  const chartBase = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>` +
    [200, 300, 400].map((w) => `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(w)}" y2="${py(w)}" stroke="${C.line}" stroke-width="1"/><text x="0" y="${py(w) + 3}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${w}</text>`).join('') +
    [1980, 2000, 2020].map((y) => `<text x="${px(y) - 10}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${y}</text>`).join('') +
    `<path d="${curve}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;

  // ------------------------------------------------------------ 03 subsystem card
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

  // ------------------------------------------------------------ 04 sequence, 05 subsystems, 06 views, 07 display
  const btn = {};
  CTL = true;
  panel(1313, 346, 258, 78, 'CHUỖI', '04');
  add(`<div style="position:absolute;left:1327px;top:381px;width:230px;height:30px;border-radius:5px;background:#e9edf0"></div>`);
  btn.deploy = add(`<div class="bt" style="left:1330px;top:384px;width:112px;height:24px;border:none;background:transparent">${SEQ_LABEL.deploy}</div>`);
  btn.cruise = add(`<div class="bt" style="left:1442px;top:384px;width:112px;height:24px;border:none;background:transparent">${SEQ_LABEL.cruise}</div>`);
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

  // ------------------------------------------------------------ 08 the mission timeline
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

  // ------------------------------------------------------------ footer
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px">MÔ HÌNH THỦ TỤC · QUỸ ĐẠO JPL HORIZONS · SỐ LIỆU NASA / JPL / NSSDCA</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);
  add(`<div class="sm" style="position:absolute;left:356px;top:670px;line-height:16px;letter-spacing:1.6px">+Y HƯỚNG VỀ<br>TRÁI ĐẤT</div>`);
  add(`<svg style="position:absolute;left:340px;top:668px" width="10" height="40"><path d="M5 40V6" stroke="${C.mute}" stroke-width="1.2"/><path d="M1 8l4-7 4 7z" fill="${C.mute}"/></svg>`);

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

  // ------------------------------------------------------------ the map: ecliptic from the north, square-root radius
  const MAP = {cx: 150, cy: 34, R: 150};
  const mr = (r) => MAP.R * Math.sqrt(r / 180);
  const mxy = (p) => {
    const r = Math.hypot(p[0], p[1], p[2]);
    const rh = Math.hypot(p[0], p[1]) || 1;
    const k = mr(r) / rh;
    return [MAP.cx + p[0] * k, MAP.cy - p[1] * k];
  };
  // the track, sampled once
  const TRACK = [];
  for (let i = 0; i <= 400; i++) {
    const m = mOfU(i / 400);
    TRACK.push([m, ...mxy(craftAU(m))]);
  }
  let mapBase = '';
  {
    for (const [r, n] of [1, 5.2, 9.54, 19.2, 30.1].map((r, i) => [r, P.orbitNames[i]])) {
      mapBase += `<circle cx="${MAP.cx}" cy="${MAP.cy}" r="${mr(r).toFixed(1)}" fill="none" stroke="${C.faint}" stroke-width="1"/>`;
      if (n) mapBase += `<text x="${(MAP.cx + mr(r) * 0.71 + 2).toFixed(1)}" y="${(MAP.cy - mr(r) * 0.71 - 2).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`;
    }
    mapBase += `<circle cx="${MAP.cx}" cy="${MAP.cy}" r="${mr(P.helioAU).toFixed(1)}" fill="none" stroke="${C.blue}" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>`;
    mapBase += `<text x="${MAP.cx + P.helioLabel}" y="${MAP.cy + mr(P.helioAU) - 10}" font-size="6.8" fill="${C.blue}" font-family="JetBrains Mono">NHẬT QUYỂN</text>`;
    mapBase += `<circle cx="${MAP.cx}" cy="${MAP.cy}" r="${mr(LIGHT_DAY_AU).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".8" stroke-dasharray="1 3" opacity=".7"/>`;
    mapBase += `<circle cx="${MAP.cx}" cy="${MAP.cy}" r="3.2" fill="${C.gold}"/>`;
    mapBase += `<text x="4" y="184" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">NHÌN TỪ BẮC HOÀNG ĐẠO · BÁN KÍNH √r</text>`;
  }
  // timeline ticks: one per milestone, the names staggered on two rows
  {
    let h = '';
    EVENTS.forEach((e, i) => {
      const x = TL.x + uOfM(e.m) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      const row = i % 2 ? 802 : 790;
      if (i && !P.tickHide.includes(e.key)) h += `<div class="sm" style="position:absolute;left:${x}px;top:${row}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${e.name}</div>`;
    });
    const xn = TL.x + uOfM(M_NOW) * TL.w;
    h += `<div style="position:absolute;left:${xn - 1}px;top:812px;width:2px;height:19px;background:${C.or}"></div><div class="sm" style="position:absolute;left:${xn + 4}px;top:834px;color:${C.or};font-size:7.6px">HÔM NAY</div>`;
    ticks.innerHTML = h;
  }
  const deployTicks = (() => {
    let h = '';
    for (let k = 0; k <= 6; k++) {
      const x = TL.x + (k / 6) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div><div class="sm" style="position:absolute;left:${x}px;top:800px;transform:translateX(-50%);font-size:7.6px">T+${k} GIỜ</div>`;
    }
    return h;
  })();
  const cruiseTicks = ticks.innerHTML;
  let tickMode = 'cruise';

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    update(s) {
      const x = s.mission;
      // 01: date, clock, phase, map
      date.textContent = x.date;
      if (s.seq === 'deploy') clock.textContent = `T + ${Math.floor(x.hours)} GIỜ ${String(Math.floor((x.hours % 1) * 60)).padStart(2, '0')} PHÚT · THỨ TỰ MINH HOẠ`;
      else {
        const y = Math.floor(x.m / 365.25);
        clock.textContent = `T + ${y} NĂM ${Math.floor(x.m - y * 365.25)} NGÀY`;
      }
      phase.textContent = x.phase;
      {
        let i = 0;
        while (i < TRACK.length - 1 && TRACK[i + 1][0] <= x.m) i++;
        const [cxp, cyp] = mxy(x.pos);
        let p = '';
        for (let k = 0; k <= i; k++) p += `${k ? 'L' : 'M'}${TRACK[k][1].toFixed(1)} ${TRACK[k][2].toFixed(1)}`;
        p += `L${cxp.toFixed(1)} ${cyp.toFixed(1)}`;
        const [ex, ey] = mxy(x.earth);
        map.innerHTML = mapBase + `<path d="${p}" fill="none" stroke="${C.or}" stroke-width="1.4"/><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="2.4" fill="${C.blue}"/><circle cx="${cxp.toFixed(1)}" cy="${cyp.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/><text x="${(cxp + 7).toFixed(1)}" y="${(cyp + 3).toFixed(1)}" font-size="8" font-weight="700" fill="${C.ink}" font-family="JetBrains Mono">${P.badge} · ${vn(x.rs, 1)} AU</text>`;
      }
      // 02: the readouts
      {
        const tbkm = x.km / 1e9;
        const lh = x.lightH;
        const vals = [
          [x.re / 180, tbkm < 0.001 ? `${vn(x.km, 0)} km` : tbkm < 1 ? `${vn(x.km / 1e6, 1)} triệu km` : `${vn(tbkm, tbkm < 10 ? 2 : 1)} tỉ km`],
          [lh / 24, lh < 1 ? `${vn(lh * 60, 1)} phút` : `${vn(lh, 2)} giờ`],
          [x.power / 470, `${vn(x.power, 0)} W`],
          [x.v / 40, x.v < 0.1 ? '—' : `${vn(x.v, 1)} km/s`],
          [Math.log10(Math.max(10, x.rate)) / Math.log10(115200), x.rate >= 1000 ? `${vn(x.rate / 1000, 1)} kbps` : `${x.rate} bps`],
          [x.on / INSTR.length, `${x.on} / ${INSTR.length}`],
        ];
        bars.forEach((b, i) => {
          b.f.style.width = `${(Math.min(1, Math.max(0, vals[i][0])) * 76).toFixed(1)}px`;
          b.v.textContent = vals[i][1];
        });
        const mx = px(Math.min(yrEnd, x.year));
        const my = py(x.power);
        chart.innerHTML = chartBase + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      }
      // 03: the card
      {
        const c = CARD[s.focus || 'all'];
        cardT.textContent = c.t;
        cardD.textContent = c.d;
        cardS.forEach((o, i) => {
          o.v.textContent = c.s[i][0];
          o.n.textContent = c.s[i][1];
        });
      }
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
      // 08: the timeline
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      if (tickMode !== s.seq) {
        tickMode = s.seq;
        ticks.innerHTML = s.seq === 'deploy' ? deployTicks : cruiseTicks;
      }
      const k = s.seq === 'deploy' ? Math.min(1, x.hours / 6) : uOfM(x.m);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = s.seq === 'deploy' ? `${LAUNCH_DATE} · T+${vn(x.hours, 1)} GIỜ` : `${LAUNCH_DATE} → ${x.date}${x.m > M_NOW + 1 ? ' · DỰ BÁO' : ''}`;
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
export {M_END};
