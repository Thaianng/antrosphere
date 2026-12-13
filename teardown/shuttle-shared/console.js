// The Shuttle console (STS-71), laid out at 1600 x 900 in Vietnamese, the Saturn V page's grammar: the STS-71 badge and
// the title; 01 the flight (clock, UTC, phase; the climb as downrange against altitude, the R-bar approach to Mir, the
// entry as altitude against speed); 02 flight data and the speed curve; 03 the part card; 04 sequence; 05 parts; 06
// views; 07 display; the mission timeline along the bottom; labels with leaders. update(s) redraws every live part.
import {EV, EVENTS, LAUNCH_UTC, T0, T_END, TAB, tOfU, uOfT, stateAt} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['orbiter', 'ssme', 'et', 'srb', 'ods'];
export const PART_LABEL = {orbiter: 'ATLANTIS', ssme: 'SSME', et: 'BÌNH NGOÀI', srb: 'SRB', ods: 'CỔNG GHÉP'};
export const VIEWS = ['hero', 'side', 'base', 'top'];
export const VIEW_LABEL = {hero: 'TOÀN CẢNH', side: 'NHÌN NGANG', base: 'ĐỘNG CƠ', top: 'BUỒNG LÁI'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['ascent', 'dock', 'home'];
export const SEQ_LABEL = {ascent: 'LÊN QUỸ ĐẠO', dock: 'GHÉP MIR', home: 'TRỞ VỀ'};

export const CARD = {
  all: {t: 'Tàu con thoi · STS-71', d: 'Cao 56,1 m, nặng 2.050 t khi rời bệ. Hai tên lửa rắn và ba động cơ chính đưa Atlantis lên quỹ đạo trong 8 phút 30 giây; bình ngoài bị bỏ lại, còn tàu bay về hạ cánh như tàu lượn.', s: [['56,1 m', 'CAO'], ['2.050 t', 'LÚC RỜI BỆ'], ['7 → 8', 'NGƯỜI LÊN → VỀ']]},
  orbiter: {t: 'Atlantis (OV-104)', d: 'Phần duy nhất bay vào quỹ đạo và quay về. Dài 37,2 m, sải cánh 23,8 m; bụng phủ hơn 20.000 viên ngói chịu nhiệt. Chuyến này khoang hàng chở phòng thí nghiệm Spacelab và cổng ghép ODS.', s: [['37,2 m', 'DÀI'], ['23,8 m', 'SẢI CÁNH'], ['≈ 117 t', 'LÚC PHÓNG']]},
  ssme: {t: 'Ba động cơ chính SSME', d: 'Đốt hydro và oxy lỏng lấy từ bình ngoài, chạy suốt 8 phút 37 giây. Giảm ga còn 67 % qua vùng áp suất động cực đại, cuối cùng giảm ga để giữ gia tốc không quá 3 g.', s: [['2,18 MN', 'MỖI MÁY (CHÂN KHÔNG)'], ['104 %', 'GA TỐI ĐA'], ['452 s', 'XUNG LỰC RIÊNG']]},
  et: {t: 'Bình ngoài (ET) loại nhẹ', d: 'Hai bình: oxy lỏng ở trên, hydro lỏng ở dưới, nối bằng vách liên bình có gân. Lớp bọt cách nhiệt màu cam giữ nhiên liệu −253 °C. Bỏ đi sau khi tắt máy, cháy rụi khi rơi về Ấn Độ Dương.', s: [['46,9 m', 'DÀI'], ['735 t', 'NHIÊN LIỆU'], ['30 t', 'VỎ RỖNG']]},
  srb: {t: 'Hai tên lửa đẩy rắn (SRB)', d: 'Mỗi chiếc 500 t thuốc rắn đúc thành 4 đoạn, đốt 2 phút 3 giây, cho hơn 70 % lực đẩy lúc rời bệ. Rơi xuống biển bằng dù, được vớt về để nạp lại.', s: [['12,5 MN', 'MỖI CHIẾC'], ['123 s', 'ĐỐT'], ['45,5 m', 'DÀI']]},
  ods: {t: 'Cổng ghép ODS + APAS-89', d: 'Lần đầu tàu Mỹ ghép với trạm Nga kể từ 1975. Vòng dẫn hướng của cổng APAS do Nga chế tạo đón cổng cùng loại trên module Kristall; 12 móc khoá kéo hai tàu dính chặt.', s: [['3 cm/s', 'TỐC ĐỘ CHẠM'], ['12', 'MÓC KHOÁ'], ['225 t', 'HAI TÀU GHÉP']]},
};

const CSS = `
#app{font-family:Inter,system-ui,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;inset:0;pointer-events:none}
.ui.night .hdt{color:#f1f3f5}
.ui.night .hds{color:#c3cad1 !important}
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
const dmy = (t) => {
  const d = new Date(LAUNCH_UTC + t * 1000);
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
};
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});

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
  add(`<svg style="position:absolute;left:22px;top:16px" width="30" height="58" viewBox="0 0 30 58"><path d="M15 0c2.4 2 3.4 6 3.4 11v19l9.6 14v6H19l-1 4h-6l-1-4H2v-6l9.6-14V11C11.6 6 12.6 2 15 0z" fill="#fff"/><path d="M13.4 40h3.2v14h-3.2z" fill="${C.or}"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:62px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:1.6px">STS-71</div>`);
  add(`<div class="sm hds" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div class="hdt" style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Tàu con thoi · Atlantis <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo hds" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">STS-71 · 27/06/1995 · LC-39A · LẦN ĐẦU GHÉP NỐI TRẠM MIR</div>`);
  add(`<div class="sm hds" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1372px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">1995</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">2 SRB<br>3 SSME<br>1 BÌNH</div>`);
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
  add(`<div class="sm" style="position:absolute;left:42px;top:642px">VẬN TỐC · KM/S · MỐC THẬT + MÔ HÌNH</div>`);
  const chart = add(`<svg style="position:absolute;left:42px;top:656px" width="254" height="76"></svg>`);
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const px = (t) => PC.x0 + uOfT(t) * (PC.x1 - PC.x0);
  const py = (v) => PC.y0 - (v / 8000) * (PC.y0 - PC.y1);
  let curve = '';
  for (let i = 0; i <= 240; i++) {
    const t = tOfU(i / 240);
    curve += `${i ? 'L' : 'M'}${px(t).toFixed(1)} ${py(VAT(t)).toFixed(1)}`;
  }
  const chartBase =
    `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>` +
    [2, 4, 6, 8].map((w) => `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(w * 1000)}" y2="${py(w * 1000)}" stroke="${C.line}" stroke-width="1"/><text x="2" y="${py(w * 1000) + 3}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${w}</text>`).join('') +
    [[0, '0'], [EV.dock, 'NGÀY 2'], [EV.undock, 'NGÀY 7'], [T_END, 'NGÀY 10']].map(([t, n]) => `<text x="${Math.min(PC.x1 - 24, px(t) - 4)}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`).join('') +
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
  SEQS.forEach((k, i) => (btn[k] = add(`<div class="bt" style="left:${1330 + i * 75}px;top:384px;width:74px;height:24px;border:none;background:transparent;padding:0">${SEQ_LABEL[k]}</div>`)));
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
    const SHOW = ['liftoff', 'srbSep', 'meco', 'dock', 'undock', 'ei', 'td'];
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
    const xa = TL.x + uOfT(EV.dock) * TL.w;
    const xb = TL.x + uOfT(EV.undock) * TL.w;
    h += `<div class="sm" style="position:absolute;left:${(xa + xb) / 2}px;top:826px;transform:translateX(-50%);font-size:7px">GHÉP VỚI MIR 4 N 22 G</div>`;
    ticks.innerHTML = h;
  }

  // ------------------------------------------------------------ footer
  add(`<div class="sm hds" style="position:absolute;left:27px;top:880px;letter-spacing:2px">MÔ HÌNH THỦ TỤC · MỐC GIỜ STS-71 (NASA) · ĐỘ CAO, VẬN TỐC: MỐC CÔNG BỐ + MÔ HÌNH BAY GIỮA CÁC MỐC</div>`);
  add(`<div class="sm hds" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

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
  // axes), the R-bar approach (range to Mir on a log scale, Mir at the top), the entry (altitude against speed)
  const PF = {x0: 8, x1: 246, y0: 176, y1: 8};
  const pfx = (km) => PF.x0 + Math.sqrt(Math.max(0, km) / 1500) * (PF.x1 - PF.x0);
  const pfy = (km) => PF.y0 - Math.sqrt(Math.max(0, km) / 130) * (PF.y0 - PF.y1);
  const PATH = [];
  for (let i = 0; i <= 300; i++) {
    const t = T0 + ((EV.etSep - T0) * i) / 300;
    const k = Math.min(TAB.n - 1, Math.round((t - T0) / TAB.DT));
    PATH.push([t, pfx(TAB.x[k] / 1000), pfy(stateAt(t).h / 1000)]);
  }
  let pfBase = `<rect x="${PF.x0}" y="${PF.y0}" width="${PF.x1 - PF.x0}" height="6" fill="#dfe6ec"/>`;
  for (const [hk, n] of [[10, '10 KM'], [45, 'TÁCH SRB 45'], [111, 'TẮT MÁY 111']]) pfBase += `<line x1="${PF.x0}" x2="${PF.x1}" y1="${pfy(hk)}" y2="${pfy(hk)}" stroke="${hk === 111 ? C.blue : C.line}" stroke-width="1" ${hk === 111 ? 'stroke-dasharray="2 3"' : ''}/><text x="${PF.x1 - 2}" y="${pfy(hk) - 3}" text-anchor="end" font-size="6.8" fill="${hk === 111 ? C.blue : C.mute}" font-family="JetBrains Mono">${n}</text>`;
  for (const [km, n] of [[100, '100'], [500, '500'], [1400, '1.400 KM']]) pfBase += `<text x="${Math.min(PF.x1 - 18, pfx(km))}" y="${PF.y0 + 14}" text-anchor="middle" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`;
  // the approach: Mir at the top, the orbiter below on the R-bar, range on a log axis 1 m .. 20 km
  const AY = (r) => 26 + (Math.log10(Math.max(1, r)) / Math.log10(20000)) * 146;
  let apBase = `<line x1="127" x2="127" y1="20" y2="176" stroke="${C.line}" stroke-width="1"/><rect x="104" y="8" width="46" height="12" rx="2" fill="${C.blue}"/><text x="127" y="17" text-anchor="middle" font-size="7.4" font-weight="700" fill="#fff" font-family="JetBrains Mono">MIR</text>`;
  for (const [r, n] of [[9, '9 M · DỪNG'], [100, '100 M'], [600, '600 M · R-BAR'], [14800, '8 HẢI LÝ · TI']]) apBase += `<line x1="96" x2="158" y1="${AY(r).toFixed(1)}" y2="${AY(r).toFixed(1)}" stroke="${C.line}" stroke-width="1"/><text x="162" y="${(AY(r) + 2.5).toFixed(1)}" font-size="6.6" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`;
  apBase += `<text x="${PF.x0}" y="${PF.y0 + 12}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">KHOẢNG CÁCH TỚI MIR · TRỤC LOG · TIẾN TỪ DƯỚI LÊN</text>`;
  // the entry: altitude (0..130 km) against speed (0..8 km/s), the published points joined [MODEL between]
  const EX = (v) => PF.x0 + (v / 8000) * (PF.x1 - PF.x0);
  const EY = (km) => PF.y0 - (km / 130) * (PF.y0 - PF.y1);
  const EPATH = [];
  for (let i = 0; i <= 240; i++) {
    const t = EV.deorbit + ((EV.td - EV.deorbit) * i) / 240;
    const q = stateAt(t);
    EPATH.push([t, EX(q.vrel), EY(q.h / 1000)]);
  }
  let enBase = `<rect x="${PF.x0}" y="${PF.y0}" width="${PF.x1 - PF.x0}" height="6" fill="#dfe6ec"/>`;
  for (const [hk, n] of [[122, 'VÀO KHÍ QUYỂN 122 KM'], [80, '80'], [40, '40']]) enBase += `<line x1="${PF.x0}" x2="${PF.x1}" y1="${EY(hk)}" y2="${EY(hk)}" stroke="${hk === 122 ? C.blue : C.line}" stroke-width="1" ${hk === 122 ? 'stroke-dasharray="2 3"' : ''}/><text x="${PF.x0 + 2}" y="${EY(hk) - 3}" font-size="6.8" fill="${hk === 122 ? C.blue : C.mute}" font-family="JetBrains Mono">${n}</text>`;
  for (const v of [2, 4, 6, 8]) enBase += `<text x="${Math.min(PF.x1 - 10, EX(v * 1000))}" y="${PF.y0 + 14}" text-anchor="middle" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${v}${v === 8 ? ' KM/S' : ''}</text>`;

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
      // the entry sky goes dark (stage.js nightK): the header and footer type turns light
      {
        const sm = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
        const nk = x.t > EV.deorbit && x.t < EV.td ? Math.min(sm(EV.ei - 200, EV.ei + 60, x.t), sm(20000, 34000, x.h)) : 0;
        ui.classList.toggle('night', nk > 0.35);
      }
      const d = new Date(LAUNCH_UTC + x.t * 1000);
      utc.textContent = `${dmy(x.t)} · ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(2, '0')} UTC`;
      phase.textContent = x.stage;
      const dot = (cx, cy) => `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      if (x.t < EV.etSep + 60) {
        let i = 0;
        while (i < PATH.length - 1 && PATH[i + 1][0] <= x.t) i++;
        let p = '';
        for (let k = 0; k <= i; k++) p += `${k ? 'L' : 'M'}${PATH[k][1].toFixed(1)} ${PATH[k][2].toFixed(1)}`;
        const cx = pfx(x.x / 1000);
        const cy = pfy(Math.min(130, x.h / 1000));
        p += `L${cx.toFixed(1)} ${cy.toFixed(1)}`;
        prof.innerHTML = pfBase + `<path d="${p}" fill="none" stroke="${C.or}" stroke-width="1.4"/>${dot(cx, cy)}<text x="${Math.min(170, cx + 7).toFixed(1)}" y="${Math.max(18, cy + (cy < 60 ? 16 : -8)).toFixed(1)}" font-size="8" font-weight="700" fill="${C.ink}" font-family="JetBrains Mono">${vn(Math.max(0, x.x) / 1000, 0)} KM XUÔI</text><text x="${PF.x0}" y="${PF.y0 - 4}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">MẶT ĐẤT · TRỤC √</text>`;
      } else if (x.t < EV.deorbit) {
        const r = x.range;
        const cy = AY(r);
        const docked = x.t >= EV.dock && x.t < EV.undock;
        prof.innerHTML = apBase + `<line x1="127" x2="127" y1="20" y2="${cy.toFixed(1)}" stroke="${C.or}" stroke-width="1.4" stroke-dasharray="${docked ? '0' : '2 2'}"/>${dot(127, cy)}<text x="${PF.x0}" y="${(cy + 3).toFixed(1)}" font-size="8" font-weight="700" fill="${C.ink}" font-family="JetBrains Mono">${docked ? 'ĐÃ GHÉP' : r < 100 ? vn(r, 1) + ' M' : vn(r / 1000, r < 10000 ? 2 : 1) + ' KM'}</text>`;
      } else {
        let i = 0;
        while (i < EPATH.length - 1 && EPATH[i + 1][0] <= x.t) i++;
        let p = '';
        for (let k = 0; k <= i; k++) p += `${k ? 'L' : 'M'}${EPATH[k][1].toFixed(1)} ${EPATH[k][2].toFixed(1)}`;
        const cx = EX(x.vrel);
        const cy = EY(Math.min(130, x.h / 1000));
        prof.innerHTML = enBase + `<path d="${p}" fill="none" stroke="${C.or}" stroke-width="1.4"/>${dot(cx, cy)}<text x="${PF.x0}" y="${PF.y0 - 4}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">ĐỘ CAO THEO VẬN TỐC</text>`;
      }
      // 02
      {
        const hm = Math.max(0, x.h);
        const hk = hm / 1000;
        const vals = [
          [Math.sqrt(hk / 30000), hk < 10 ? `${vn(hm, 0)} m` : `${vn(hk, hk < 1000 ? 1 : 0)} km`],
          [x.v / 8000, `${vn(x.v / 1000, 2)} km/s`],
          [x.acc / 3.5, x.acc < 0.005 ? '0 g' : `${vn(x.acc, 2)} g`],
          [x.m / 2.06e6, x.m > 10000 ? `${vn(x.m / 1000, 1)} t` : `${vn(x.m, 0)} kg`],
          [x.F / 3.3e7, x.F < 1 ? '—' : x.F > 1e6 ? `${vn(x.F / 1e6, 2)} MN` : `${vn(x.F / 1000, 0)} kN`],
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
      tlTime.textContent = `${dmy(x.t)} · ${x.clock}`;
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
