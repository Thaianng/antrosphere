// The Falcon 9 console, laid out at 1600 x 900 in Vietnamese, the grammar of the other launch pages: the badge and the
// title; 01 the flight (clock, UTC, phase; the first stage's arc drawn as distance downrange against altitude, the pad
// at 0 and the drone ship at 640 km); 02 flight data (altitude, speed, engines lit on the Octaweb icon, thrust,
// propellant left, distance to the ship, deceleration); 03 the part card; 04 sequence; 05 parts; 06 views; 07 display;
// the flight timeline along the bottom; labels with leaders; the caption; the pointer.
import {DOWNRANGE, EV, EVENTS, PROP, stateAt, T_END, T_START, uOfT} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['stage', 'engines', 'fins', 'legs', 'upper', 'pad', 'ship'];
export const PART_LABEL = {stage: 'TẦNG 1', engines: '9 MERLIN', fins: 'CÁNH LƯỚI', legs: '4 CHÂN', upper: 'TẦNG 2 + CHÓP', pad: 'BỆ PHÓNG', ship: 'TÀU ĐÁP'};
export const VIEWS = ['hero', 'side', 'base', 'top'];
export const VIEW_LABEL = {hero: 'TOÀN CẢNH', side: 'BÁM THEO', base: 'ĐÁY', top: 'TỪ TÀU'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['launch', 'descent', 'deck', 'fairing'];
export const SEQ_LABEL = {launch: 'PHÓNG', descent: 'HẠ CÁNH', deck: 'TRÊN SÀN TÀU', fairing: 'VỚT CHÓP MŨI'};

export const CARD = {
  all: {t: 'Falcon 9 · B1069', d: 'Tên lửa hai tầng cao 70 m. Tầng 1 bay lên 118 km, tự quay đầu, đốt hãm hai lần rồi đứng xuống bằng 4 chân trên một con tàu không người lái giữa Đại Tây Dương, cách bệ 640 km. Lần bay thứ 8 của chiếc tầng này.', s: [['70 m', 'CAO'], ['7,6 MN', 'LỰC ĐẨY'], ['8:28', 'CHẠM SÀN']]},
  stage: {t: 'Tầng 1', d: 'Vỏ nhôm-liti sơn trắng, cao 42,6 m + 4,5 m liên tầng. Bình oxy lỏng ở trên, dầu RP-1 ở dưới, ngăn bằng một vòm chung; oxy chảy xuống động cơ qua một ống hai lớp xuyên giữa bình dầu. Bình heli bọc sợi carbon nằm trong bình oxy.', s: [['47 m', 'KHI ĐÁP'], ['411 t', 'THUỐC'], ['≈25,6 t', 'RỖNG']]},
  engines: {t: '9 Merlin 1D', d: 'Đốt dầu RP-1 với oxy lỏng, chu trình máy phát khí: ống xả của tuabin chạy dọc bên loa. 8 chiếc xếp vòng quanh 1 chiếc giữa (Octaweb). Lửa xanh lúc khởi động là chất mồi TEA-TEB.', s: [['845 kN', 'MỖI CHIẾC'], ['0,92 m', 'MIỆNG LOA'], ['282 s', 'ISP MẶT BIỂN']]},
  fins: {t: 'Cánh lưới', d: 'Bốn tấm lưới titan đúc nguyên khối, gập sát thân lúc lên, bung ra sau khi tách tầng. Thủy lực xoay chúng để lái tầng 1 từ siêu thanh tới lúc đáp. Hai cụm phụt khí nitơ trên đỉnh lật tầng ngoài khí quyển.', s: [['4', 'CÁNH'], ['~1,5 m', 'MỖI CÁNH'], ['TITAN', 'ĐÚC']]},
  legs: {t: '4 chân đáp', d: 'Vỏ sợi carbon trên lõi tổ ong nhôm, gập dọc thân lúc bay. Heli áp suất cao đẩy piston ống lồng, chân xoay xuống rồi khóa lại; đầu chân có lõi tổ ong nhôm bẹp ra để đỡ cú chạm mạnh.', s: [['~18 m', 'SẢI CHÂN'], ['< 2,1 t', 'CẢ BỐN'], ['HELI', 'ĐẨY']]},
  upper: {t: 'Tầng 2 + chóp mũi', d: 'Một động cơ Merlin chân không với loa niobi lớn nằm trong liên tầng. Chóp mũi composite Ø 5,2 m tách làm đôi; mỗi nửa lái bằng khí nén và dù cánh rồi rơi xuống biển, tàu vớt lên để bay lại.', s: [['981 kN', 'MVAC'], ['13,2 m', 'CHÓP MŨI'], ['> 300', 'LẦN BAY LẠI']]},
  pad: {t: 'Bệ SLC-40', d: 'Giàn dựng (strongback) chở tên lửa từ nhà lắp ráp lên bệ và dựng đứng trên kênh xả lửa, rồi lùi ra vài phút trước giờ phóng. Kẹp thủy lực giữ đáy tầng 1 tới khi máy tính kiểm tra đủ lực đẩy, nhả ở T−0.', s: [['4', 'CỘT THU LÔI'], ['T−0', 'NHẢ KẸP'], ['2,9°', 'DỐC RAY']]},
  ship: {t: 'Tàu JRTI + Octagrabber', d: 'Sà lan không người lái, sàn 91 × 52 m, tự giữ vị trí trong vòng 3 m bằng 4 chân vịt xoay. Sau khi đáp, robot Octagrabber chạy ra từ hầm, chui dưới tầng 1 và kẹp chặt đáy nó xuống sàn để kéo về cảng.', s: [['91 × 52 m', 'SÀN'], ['~3 m', 'GIỮ VỊ TRÍ'], ['640 km', 'NGOÀI KHƠI']]},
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
.call b{display:flex;align-items:center;gap:6px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1px;color:${C.ink};background:rgba(250,251,252,.82);padding:1px 4px;border-radius:3px}
.call b i{display:block;width:6px;height:6px;background:${C.or}}
.call span{display:inline-block;font:600 8.6px 'JetBrains Mono',monospace;letter-spacing:.8px;color:#5d6770;margin-top:2px;background:rgba(250,251,252,.78);padding:0 4px;border-radius:2px}
.cap{position:absolute;left:50%;transform:translateX(-50%);max-width:900px;bottom:162px;text-align:center;font:600 16.5px/1.35 Inter,system-ui,sans-serif;color:#fff;background:rgba(18,22,28,.62);padding:6px 14px;border-radius:5px;text-shadow:0 1px 2px rgba(0,0,0,.6)}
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
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:30px;top:14px" width="18" height="62" viewBox="0 0 18 62"><path d="M9 0c3 3 4.5 7 4.5 12v22h-9V12C4.5 7 6 3 9 0z" fill="#fff"/><path d="M4.5 14 0 22v8l4.5-2zM13.5 14 18 22v8l-4.5-2z" fill="#fff" opacity=".9"/><rect x="4.5" y="36" width="9" height="24" fill="#fff"/><rect x="3" y="38" width="3" height="3" fill="#fff"/><rect x="12" y="38" width="3" height="3" fill="#fff"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:60px;top:34px;color:#fff;font-size:15px;font-weight:700;letter-spacing:1.4px">F9 B5</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÊN LỬA</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Falcon 9 · Đáp xuống biển <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">B1069 · STARLINK 5-12 · 23/06/2023 · SLC-40 → TÀU JRTI</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1366px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">8:28</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">LÊN 118 KM<br>RƠI VỀ<br>ĐỨNG VỮNG</div>`);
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
  const who = add(`<div class="sm" style="position:absolute;left:162px;top:458px;color:${C.or}"></div>`);
  const ROWS = ['ĐỘ CAO', 'TỐC ĐỘ', 'LỰC ĐẨY', 'THUỐC CÒN', 'CÁCH TÀU', 'LỰC HÃM'];
  const bars = ROWS.map((n, i) => {
    const y = 480 + i * 21;
    add(`<div class="sm" style="position:absolute;left:42px;top:${y}px">${n}</div>`);
    add(`<div style="position:absolute;left:126px;top:${y + 4}px;width:70px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:126px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {f, v};
  });
  add(`<div style="position:absolute;left:42px;top:610px;width:254px;height:1px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:618px">ĐỘNG CƠ ĐANG CHÁY</div>`);
  const eng = add(`<svg style="position:absolute;left:42px;top:634px" width="96" height="96" viewBox="-48 -48 96 96"></svg>`);
  const engN = add(`<div class="mo" style="position:absolute;left:150px;top:652px;font-size:30px;font-weight:700;letter-spacing:-1px"></div>`);
  const engT = add(`<div class="sm" style="position:absolute;left:151px;top:690px;font-size:8.4px;line-height:12px"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:728px;font-size:7.4px;color:#9aa3ab">ĐỘ CAO, TỐC ĐỘ: WEBCAST · SỐ MÁY KHI HÃM: SUY RA · THUỐC: MÔ HÌNH</div>`);

  // ------------------------------------------------------------ 03 part card
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.4px;line-height:1.48;color:#4b555e"></div>`);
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
  panel(1313, 346, 258, 108, 'CHUỖI', '04');
  add(`<div style="position:absolute;left:1327px;top:381px;width:230px;height:60px;border-radius:5px;background:#e9edf0"></div>`);
  SEQS.forEach((k, i) => (btn['seq_' + k] = add(`<div class="bt" style="left:${1330 + (i % 2) * 112}px;top:${384 + Math.floor(i / 2) * 28}px;width:112px;height:24px;border:none;background:transparent">${SEQ_LABEL[k]}</div>`)));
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
  panel(1313, 466, 258, 136, 'XEM TỪNG PHẦN', '05');
  btnRow(PARTS, PART_LABEL, 1327, 502);
  panel(1313, 614, 258, 96, 'GÓC NHÌN', '06');
  btnRow(VIEWS, VIEW_LABEL, 1327, 650);
  panel(1313, 722, 258, 96, 'HIỂN THỊ', '07');
  btnRow(DISPLAY, DISPLAY_LABEL, 1327, 758);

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
    let h = '';
    const rowEnd = [-1e9, -1e9];
    EVENTS.forEach((e) => {
      const x = TL.x + uOfT(e.t) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      const w = e.name.length * 5.0;
      let a = x - w / 2;
      a = Math.min(Math.max(a, TL.x - 4), TL.x + TL.w - w);
      const r = rowEnd.findIndex((end) => a > end + 6);
      if (r < 0) return;
      rowEnd[r] = a + w;
      h += `<div class="sm" style="position:absolute;left:${a}px;top:${r ? 802 : 790}px;font-size:7.2px;letter-spacing:.4px;white-space:nowrap">${e.name}</div>`;
    });
    ticks.innerHTML = h;
  }

  // ------------------------------------------------------------ footer
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px">SỐ LIỆU: TELEMETRY TẦNG 1 TRÊN WEBCAST SPACEX (ĐỌC TỪNG GIÂY) · 640 KM: THE SPACE DEVS · CHÂN, CÁNH LƯỚI, OCTAGRABBER: KÍCH THƯỚC ƯỚC TÍNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels, caption, pointer
  const callSvg = add(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div data-callouts style="position:absolute;inset:0"></div>`);
  const cap = add(`<div class="cap"></div>`);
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

  // ------------------------------------------------------------ 01 plot
  // the first stage: distance downrange (km) against altitude (km), the pad at 0, the drone ship at 640
  const PF = {x0: 14, x1: 244, y0: 170, y1: 14};
  const XMAX = 660;
  const HMAX = 125;
  const pfx = (km) => PF.x0 + (Math.max(0, km) / XMAX) * (PF.x1 - PF.x0);
  const pfy = (km) => PF.y0 - (Math.max(0, km) / HMAX) * (PF.y0 - PF.y1);
  const BPATH = [];
  for (let t = 0; t <= EV.touch; t += 1) {
    const s = stateAt(t);
    BPATH.push([t, pfx(s.b.x / 1000), pfy(s.b.h / 1000)]);
  }
  let pfBase = `<rect x="${PF.x0 - 6}" y="${PF.y0}" width="${PF.x1 - PF.x0 + 6}" height="4" fill="#b9d0e2"/><rect x="${PF.x0 - 6}" y="${PF.y0}" width="10" height="4" fill="#c9c2b0"/>`;
  for (const [hk, n] of [[40, '40'], [80, '80'], [118, '118 KM']]) pfBase += `<line x1="${PF.x0}" x2="${PF.x1}" y1="${pfy(hk)}" y2="${pfy(hk)}" stroke="${C.line}" stroke-width="1"/><text x="${PF.x1 - 2}" y="${pfy(hk) - 3}" text-anchor="end" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`;
  for (const [km, n] of [[0, 'BỆ'], [320, '320'], [600, 'TÀU 640 KM']]) pfBase += `<text x="${Math.min(PF.x1 - 46, pfx(km) - (km ? 6 : 8))}" y="${PF.y0 + 14}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${n}</text>`;
  pfBase += `<rect x="${PF.x0 - 5}" y="${PF.y0 - 8}" width="3" height="8" fill="${C.ink}"/><rect x="${pfx(DOWNRANGE / 1000) - 5}" y="${PF.y0 - 3}" width="10" height="3" fill="${C.ink}"/>`;
  pfBase += `<path d="${BPATH.map((p, i) => `${i ? 'L' : 'M'}${p[1].toFixed(1)} ${p[2].toFixed(1)}`).join('')}" fill="none" stroke="${C.faint}" stroke-width="1.1" stroke-dasharray="2 2"/>`;

  // the Octaweb icon: the centre engine and the 8 round it
  const engSvg = (lit) => {
    let h = `<circle r="46" fill="none" stroke="${C.line}" stroke-width="1"/>`;
    const dot = (x, y, on) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9.5" fill="${on ? C.or : '#fff'}" stroke="${on ? C.or : C.faint}" stroke-width="1.3"/>`;
    h += dot(0, 0, lit[0] > 0.5);
    for (let i = 0; i < 8; i++) {
      const a = ((i * 45 + 22.5) * Math.PI) / 180;
      h += dot(Math.cos(a) * 30, Math.sin(a) * 30, lit[i + 1] > 0.5);
    }
    return h;
  };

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
      utc.textContent = `23/06/2023 · ${x.utc} UTC`;
      phase.textContent = x.phase;
      {
        let i = 0;
        while (i < BPATH.length - 1 && BPATH[i + 1][0] <= x.t) i++;
        let p = '';
        for (let k = 0; k <= i; k++) p += `${k ? 'L' : 'M'}${BPATH[k][1].toFixed(1)} ${BPATH[k][2].toFixed(1)}`;
        const cx = pfx(x.b.x / 1000);
        const cy = pfy(x.b.h / 1000);
        if (x.t >= 0) p += `L${cx.toFixed(1)} ${cy.toFixed(1)}`;
        const lab = x.b.h < 2000 ? `${vn(x.b.h, 0)} M` : `${vn(x.b.h / 1000, 0)} KM`;
        prof.innerHTML = pfBase + `<path d="${p}" fill="none" stroke="${C.or}" stroke-width="1.5"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/><text x="${Math.min(196, cx + 8).toFixed(1)}" y="${Math.max(24, cy - 6).toFixed(1)}" text-anchor="${cx > 190 ? 'end' : 'start'}" font-size="8" font-weight="700" fill="${C.ink}" font-family="JetBrains Mono">${lab}</text><text x="${PF.x0}" y="${PF.y1 - 2}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">TẦNG 1 · ĐỘ CAO THEO KHOẢNG CÁCH</text>`;
      }
      // 02
      {
        const v = x.b;
        who.textContent = 'TẦNG 1 B1069';
        const n = v.n;
        const Fk = v.lit.reduce((a, b) => a + b, 0) * (x.t < EV.meco + 1 ? 845 : 0.6 * 845);
        const prop = v.left * PROP.s1 / 1000;
        const dist = x.t < 0 ? DOWNRANGE : Math.max(0, DOWNRANGE - v.x);
        const g = v.g;
        const vals = [
          [Math.sqrt(v.h / 118000), v.h < 2000 ? `${vn(v.h, 0)} m` : `${vn(v.h / 1000, 1)} km`],
          [v.v / 2300, `${vn(v.v * 3.6, 0)} km/h`],
          [Fk / 7605, Fk < 1 ? '—' : `${vn(Fk / 1000, 2)} MN`],
          [prop / 411, `${vn(prop, prop < 20 ? 1 : 0)} t`],
          [dist / DOWNRANGE, dist < 2000 ? `${vn(dist, 0)} m` : `${vn(dist / 1000, 0)} km`],
          [g / 7, g < 0.05 || x.t < EV.sep ? '—' : `${vn(g, 1)} g`],
        ];
        bars.forEach((b, i) => {
          b.f.style.width = `${(Math.min(1, Math.max(0, vals[i][0])) * 70).toFixed(1)}px`;
          b.v.textContent = vals[i][1];
        });
        eng.innerHTML = engSvg(v.lit);
        engN.innerHTML = `${n}<span style="font-size:14px;color:${C.mute}">/9</span>`;
        engT.innerHTML = x.t > EV.land - 1 ? '1 MÁY GIỮA<br>ĐỐT HẠ CÁNH' : x.t > EV.entry - 1 && x.t < EV.entryOff + 3 ? 'MÁY GIỮA + 2 ĐỐI NHAU<br>ĐỐT VÀO KHÍ QUYỂN' : '1 GIỮA · 8 VÒNG NGOÀI<br>(OCTAWEB)';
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
      const onBtn = (k, on) => {
        btn[k].style.background = on ? C.or : '#fff';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.or : C.faint;
      };
      for (const k of SEQS) {
        const on = s.seq === k;
        const b = btn['seq_' + k];
        b.style.background = on ? C.or : 'transparent';
        b.style.color = on ? '#fff' : '#7d8892';
        b.style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      // 08
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      const k = uOfT(x.t);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = `23/06/2023 · ${x.clock}`;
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
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b>${c.sub ? `<span>${c.sub}</span>` : ''}</div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      if (s.caption) {
        cap.textContent = s.caption.text;
        cap.style.opacity = String(s.caption.o);
      } else cap.style.opacity = '0';
      pointer(s.cursor);
    },
    pointer,
  };
}
export {T_END, T_START};
