// The Apollo-Soyuz console at 1600 x 900, in Vietnamese (Soyuz 37's layout): header; 01 the clock, the phase and a
// diagram per sequence (dock: the APAS steps; transfer: the three cabins with their pressures and gases; eclipse: the
// Sun - Apollo - Soyuz line); 02 the readouts with a chart; 03 the part card; 04 sequence; 05 parts; 06 views; 07
// display; the timeline along the bottom; labels with leaders; in the eclipse, an inset of the Soyuz window's view.
import {APAS_STROKE, DOCK, dockAt, ECL, eclipseAt, mmss, P, TRANSFER_STEPS, transferAt, vn} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', red: '#c8102e', o2: '#4f8fe0', n2: '#9aa5ae'};
export const PARTS = ['cm', 'sm', 'dm', 'apas', 'soyuz', 'arrays'];
export const PART_LABEL = {cm: 'KHOANG CHỈ HUY', sm: 'KHOANG DỊCH VỤ', dm: 'MÔ-ĐUN GHÉP', apas: 'APAS-75', soyuz: 'SOYUZ-19', arrays: 'CÁNH PIN'};
export const VIEWS = ['hero', 'wide', 'top', 'under'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['dock', 'transfer', 'eclipse'];
export const SEQ_LABEL = {dock: 'GHÉP NỐI', transfer: 'CHUYỂN KHOANG', eclipse: 'NHẬT THỰC'};
export const RANGES = {dock: [-180, DOCK.hooks1 + 20], transfer: [0, 6], eclipse: [-12, ECL.dock2 + 44]};

export const CARD = {
  all: {t: 'Apollo–Soyuz, 1975', d: 'Lần đầu hai tàu của hai nước ghép nối trong vũ trụ. Mỹ chế tạo Mô-đun ghép nối làm buồng chuyển áp; hai bên cùng thiết kế cơ cấu ghép APAS-75 "lưỡng tính": hai nửa giống hệt nhau, bên nào cũng làm chủ động được.', s: [['46 h 47 ph', 'GHÉP NỐI'], ['20,9 tấn', 'CẢ TỔ HỢP'], ['4', 'LẦN SANG TÀU']]},
  cm: {t: 'Khoang chỉ huy (CM)', d: 'Chỗ ở của ba người Mỹ: Stafford, Brand, Slayton. Không khí là oxy nguyên chất ở 5 psi, khoảng một phần ba áp suất mặt đất. Đường hầm ở mũi dẫn qua cửa 1 sang Mô-đun ghép nối; đầu dò và phễu được tháo ra để mở lối đi.', s: [['3,9 m', 'ĐƯỜNG KÍNH'], ['5 psi', 'OXY NGUYÊN CHẤT'], ['3', 'NGƯỜI']]},
  sm: {t: 'Khoang dịch vụ (SM)', d: 'Động cơ chính SPS, nhiên liệu, pin nhiên liệu và oxy cho cả chuyến bay. Ngày 19/7, tổ hợp quay động cơ SPS về phía Mặt Trời: khi Apollo lùi ra, khoang tròn đường kính 3,9 m này thành đĩa che Mặt Trời cho Soyuz.', s: [['3,9 m', 'ĐƯỜNG KÍNH'], ['AJ10-137', 'ĐỘNG CƠ'], ['16', 'ĐỘNG CƠ RCS']]},
  dm: {t: 'Mô-đun ghép nối (DM)', d: 'Ống nhôm dài 3,15 m, rộng 1,4 m, phóng cùng Apollo trên Saturn IB. Một đầu có phễu cho đầu dò Apollo, đầu kia là APAS-75. Bốn bình cầu chứa nitơ và oxy để nâng hoặc hạ áp: hai người vào, đóng cửa sau lưng, đổi không khí, rồi mới mở cửa phía bên kia.', s: [['3,15 m', 'DÀI'], ['2.012 kg', 'KHỐI LƯỢNG'], ['4', 'BÌNH KHÍ']]},
  apas: {t: 'Cơ cấu ghép APAS-75', d: 'Thiết kế chung của Syromyatnikov (Liên Xô) và kỹ sư NASA. Mỗi bên có vòng dẫn hướng với 3 cánh, 3 chốt bắt giữ, 6 giảm chấn và 8 móc kết cấu. Bên chủ động đẩy vòng ra, chạm, bắt giữ, rút vào, rồi 8 cặp móc đóng. Bộ của Mỹ giảm chấn thủy lực, bộ Liên Xô dùng vít me bi.', s: [['2,03 m', 'QUA ĐẦU CÁNH'], ['0,8 m', 'LỐI ĐI'], ['8', 'MÓC KHÓA']]},
  soyuz: {t: 'Soyuz-19 (7K-TM)', d: 'Bản Soyuz làm riêng cho chuyến bay chung: cơ cấu APAS thay đầu dò, lắp lại cánh pin, sơn màu khác để cảm biến của Apollo nhìn thấy. Trước khi ghép, Soyuz hạ áp suất từ 1 atm xuống khoảng 10 psi, để khách Mỹ sang không cần thở oxy trước nhiều giờ.', s: [['7,48 m', 'DÀI'], ['6.737 kg', 'LÚC GHÉP'], ['2', 'NGƯỜI']]},
  arrays: {t: 'Cánh pin Soyuz-19', d: 'Hai cánh, mỗi cánh ba tấm, sải 8,37 m, ăng-ten roi ở đầu cánh. Bản 7K-T bay lên trạm Salyut không có cánh pin; Soyuz-19 phải bay tự lực gần sáu ngày nên lắp lại. Khi phóng, các tấm gập lại dọc thân.', s: [['8,37 m', 'SẢI CÁNH'], ['6', 'TẤM'], ['≈6 m²', 'DIỆN TÍCH (ƯỚC TÍNH)']]},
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
.cap{position:absolute;left:330px;width:940px;top:712px;text-align:center;font:600 17px/1.4 Inter,system-ui,sans-serif;color:${C.ink};letter-spacing:-.1px}
.dark .cap{color:#f4f6f8;text-shadow:0 1px 4px rgba(0,0,0,.9)}
.note{position:absolute;left:330px;width:940px;top:132px;text-align:center;font:700 8.6px 'JetBrains Mono',monospace;letter-spacing:1.4px;color:#c9d0d6;text-shadow:0 1px 3px rgba(0,0,0,.9)}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const T8 = (x, y, s, fill = C.mute, size = 6.8, anchor = 'start', w = 400) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="JetBrains Mono" font-weight="${w}" text-anchor="${anchor}">${s}</text>`;
const llText = (g) => (g ? `${vn(Math.abs(g.lat), 1)}°${g.lat >= 0 ? 'B' : 'N'} ${vn(Math.abs(g.lon), 1)}°${g.lon >= 0 ? 'Đ' : 'T'}` : '');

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
  // the badge: two craft meeting nose to nose
  add(`<svg style="position:absolute;left:12px;top:24px" width="66" height="42" viewBox="0 0 66 42"><path d="M2 14 L14 14 L22 18 L30 18 L30 24 L22 24 L14 28 L2 28 Z" fill="#fff"/><rect x="30" y="19" width="6" height="4" fill="#fff"/><path d="M36 17 L42 17 L44 15 L52 15 L64 10 L64 32 L52 27 L44 27 L42 25 L36 25 Z" fill="#fff"/><path d="M8 14V4M8 28V38" stroke="#fff" stroke-width="2.4"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:84px;top:34px;color:#fff;font-size:16px;font-weight:700;letter-spacing:2.6px">ASTP</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Apollo <span style="color:${C.or};font-weight:400">/</span> Soyuz</div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">MỸ · LIÊN XÔ · 15–24/07/1975 · LẦN ĐẦU HAI TÀU CỦA HAI NƯỚC GHÉP NỐI TRONG VŨ TRỤ</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1372px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">21,5 m</div>`);
  add(`<div style="position:absolute;left:1498px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1510px;top:34px;line-height:14px;letter-spacing:2px">DÀI<br>KHI<br>GHÉP</div>`);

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
    add(`<div style="position:absolute;left:146px;top:${y + 4}px;width:66px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:146px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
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
  panel(1313, 702, 258, 76, 'HIỂN THỊ', '07');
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.2px;font-size:8.4px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: NASA JSC-10607, BỘ TÀI LIỆU BÁO CHÍ ASTP, NASA SP-4209, IZMIRAN · TRÁI ĐẤT: NASA BLUE MARBLE · ĐƯỜNG TIẾP CẬN, TƯ THẾ TÀU, HÀNH TRÌNH VÒNG DẪN HƯỚNG: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ the eclipse inset: the Soyuz window's view, to scale
  const inset = add(`<div style="position:absolute;left:1018px;top:420px;width:270px;height:300px;opacity:0;background:rgba(8,10,14,.92);border:1px solid rgba(255,255,255,.18);border-radius:6px"></div>`);
  const insetSvg = el(`<svg width="270" height="300" style="position:absolute;left:0;top:0"></svg>`);
  inset.appendChild(insetSvg);
  const note = add(`<div class="note"></div>`);

  // ------------------------------------------------------------ labels, the caption, the pointer
  const callWrap = add(`<div style="position:absolute;inset:0"></div>`);
  const callSvg = el(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = el(`<div data-callouts style="position:absolute;inset:0"></div>`);
  callWrap.append(callSvg, callG);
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

  // ------------------------------------------------------------ 01 diagrams
  // dock: the APAS steps, the one now in orange
  const DSTEPS = [
    ['approach', 'TIẾN LẠI', 'VÒNG CỦA DM ĐẨY RA (CHỦ ĐỘNG)'],
    ['capture', 'CHẠM · BẮT GIỮ', '16:09:09 · 3 CHỐT · ≈0,25 M/S'],
    ['wait', 'GIẢM CHẤN', '6 GIẢM CHẤN THỦY LỰC'],
    ['retract', 'RÚT VÒNG DẪN HƯỚNG', '35 S · XONG 16:11:51'],
    ['hooks', '8 MÓC KẾT CẤU', '8 S · 2 VÒNG ĐỆM KÍN'],
    ['hard', 'GHÉP CỨNG', '≈16:12 UTC'],
  ];
  const stepsDia = (list, now, foot) => {
    let h = '';
    list.forEach(([, n, sub], i) => {
      const y = 12 + i * 25;
      const done = i < now;
      const on = i === now;
      h += `<circle cx="7" cy="${y}" r="${on ? 4.5 : 3.5}" fill="${on ? C.or : done ? C.ink : '#fff'}" stroke="${on ? C.or : C.mute}"/>`;
      if (i < list.length - 1) h += `<line x1="7" x2="7" y1="${y + 5}" y2="${y + 20}" stroke="${done ? C.ink : C.faint}"/>`;
      h += T8(18, y + 2.5, n, on ? C.or : done ? C.ink : C.mute, 7.6) + T8(18, y + 12, sub, C.mute, 6.2);
    });
    foot.forEach((f, i) => (h += T8(0, 176 + i * 10, f)));
    return h;
  };
  // transfer: CM | DM | Soyuz, each with its pressure (height) and gas mix (blue O2 / grey N2), hatches as gaps
  const transferDia = (x) => {
    const box = (bx, w, p, o2, name, sub, on) => {
      const H = 90;
      const y0 = 118;
      const h = (p / 560) * H;
      const ho = h * o2;
      let s = `<rect x="${bx}" y="${y0 - H}" width="${w}" height="${H}" fill="none" stroke="${on ? C.or : C.faint}" stroke-width="${on ? 1.4 : 1}"/>`;
      s += `<rect x="${bx + 2}" y="${(y0 - h).toFixed(1)}" width="${w - 4}" height="${(h - ho).toFixed(1)}" fill="${C.n2}" opacity=".75"/>`;
      s += `<rect x="${bx + 2}" y="${(y0 - ho).toFixed(1)}" width="${w - 4}" height="${ho.toFixed(1)}" fill="${C.o2}" opacity=".85"/>`;
      s += T8(bx + w / 2, y0 + 12, name, C.ink, 7.2, 'middle', 700) + T8(bx + w / 2, y0 + 22, `${vn(p)} MM HG`, C.mute, 6.6, 'middle') + T8(bx + w / 2, y0 + 31, sub, C.mute, 6.2, 'middle');
      return s;
    };
    let h = box(0, 66, P.apollo, 1, 'APOLLO', 'OXY 100 %', false);
    h += box(94, 66, x.dm, x.o2, 'DM', `OXY ${vn(x.o2 * 100)} %`, x.s > 2.6 && x.s < 5.2);
    h += box(188, 66, P.soyuz, P.soyuzO2, 'SOYUZ', 'OXY ≈33 %', false);
    // hatches: 1 (CM tunnel), 2 (DM Apollo end), 3 (DM Soyuz end) + 4 (Soyuz)
    const hatch = (hx, open, n) => `<line x1="${hx}" x2="${hx}" y1="62" y2="${open ? 70 : 100}" stroke="${open ? C.green : C.ink}" stroke-width="2.4"/>${T8(hx, 56, n, C.mute, 6.4, 'middle')}`;
    h += hatch(80, x.hatch2 > 0.5 || (x.s > 1.6 && x.s < 2.6), '2');
    h += hatch(174, x.hatch3 > 0.5, '3–4');
    h += T8(0, 12, 'CHIỀU CAO CỘT = ÁP SUẤT · XANH = OXY · XÁM = NITƠ', C.mute, 6.4);
    h += T8(0, 176, 'CÁC MỨC ÁP SUẤT: NASA JSC-10607, SP-4209');
    h += T8(0, 186, 'THỜI GIAN GIỮA CÁC BƯỚC: KHÔNG CÔNG BỐ');
    return h;
  };
  // eclipse: the Sun at left, Apollo, the shadow cone onto the Soyuz; distances on a log scale
  const eclDia = (x) => {
    const lx = (m) => 30 + (Math.log10(Math.max(1, m)) / Math.log10(400)) * 210;
    let h = `<line x1="20" x2="250" y1="60" y2="60" stroke="${C.faint}"/>`;
    for (const m of [1, 10, 100, 220]) h += `<line x1="${lx(m).toFixed(1)}" x2="${lx(m).toFixed(1)}" y1="78" y2="83" stroke="${C.mute}"/>` + T8(lx(m), 93, `${m} M`, C.mute, 6.6, 'middle');
    // the Soyuz at the left end (x = 30), Apollo at its range
    const ax = lx(Math.max(1, x.sep));
    h += `<rect x="12" y="52" width="18" height="16" fill="${C.ink}"/>` + T8(21, 46, 'SOYUZ', C.mute, 6.4, 'middle');
    if (!x.redock) {
      h += `<path d="M${ax.toFixed(1)} 50 L30 ${60 - 4} L30 ${60 + 4} L${ax.toFixed(1)} 70 Z" fill="${C.ink}" opacity=".12"/>`;
      h += `<rect x="${(ax - 3).toFixed(1)}" y="50" width="12" height="20" fill="${C.ink}"/>` + T8(ax + 3, 44, 'APOLLO', C.ink, 6.6, 'middle', 700);
      h += T8(250, 58, '☀ →', C.gold, 9, 'end');
    } else h += `<rect x="${(ax - 3).toFixed(1)}" y="50" width="12" height="20" fill="${C.ink}"/>` + T8(ax + 3, 44, 'APOLLO', C.ink, 6.6, 'middle', 700);
    h += T8(0, 120, 'MẶT TRỜI RỘNG 0,53° · KHOANG DỊCH VỤ 3,9 M');
    h += T8(0, 132, 'Ở 225 M CHE ≈1°: GẤP ĐÔI ĐĨA MẶT TRỜI');
    h += T8(0, 176, 'LÙI ≈1 M/S, KẾT THÚC Ở 220 M: NASA JSC-10607');
    h += T8(0, 186, 'MÁY ẢNH 70 MM Ở CỬA SỔ SOYUZ, TRƯỜNG NHÌN 30°');
    return h;
  };
  // the window inset: the Sun's disc and Apollo's silhouette at their true angular sizes (scale: 1 deg = 70 px), the
  // corona drawn as an illustration
  const insetOf = (x) => {
    const K = 70;
    const cx = 135;
    const cy = 150;
    const rs = (0.265 * K).toFixed(1);
    const sm = (x.smDeg / 2) * K;
    let h = `<defs><radialGradient id="cor"><stop offset="0" stop-color="#fff6e0" stop-opacity=".9"/><stop offset=".18" stop-color="#ffe9c0" stop-opacity=".35"/><stop offset=".5" stop-color="#ffd9a0" stop-opacity=".08"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient></defs>`;
    h += `<circle cx="${cx}" cy="${cy}" r="110" fill="url(#cor)"/>`;
    h += `<circle cx="${cx}" cy="${cy}" r="${rs}" fill="#fffaf0"/>`;
    // the CSM seen end-on: the SM's disc and the SPS bell (darker ring)
    if (sm < 160) h += `<circle cx="${cx}" cy="${cy}" r="${sm.toFixed(1)}" fill="#07080a" stroke="#2a2f36" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="${(sm * 0.64).toFixed(1)}" fill="none" stroke="#1a1d22" stroke-width="1"/>`;
    else h += `<rect x="0" y="0" width="270" height="300" fill="#07080a"/>`;
    h += T8(12, 20, 'NHÌN TỪ CỬA SỔ SOYUZ · ĐÚNG TỈ LỆ GÓC', '#e9edf0', 7.2, 'start', 700);
    h += T8(12, 31, `APOLLO ${vn(x.smDeg, x.smDeg < 10 ? 2 : 1)}° · MẶT TRỜI 0,53°`, '#c9d0d6', 6.8);
    h += T8(12, 284, 'VẦNG NHẬT HOA: MINH HỌA', '#8f99a3', 6.4);
    h += T8(258, 284, `${vn(x.cover, 1)}× ĐĨA`, x.cover >= 1 ? '#ffd27a' : '#c9d0d6', 7.4, 'end', 700);
    return h;
  };

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 26, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v, fill = false, log = false) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const yv = (v) => (log ? Math.log10(Math.max(0.1, v)) + 1 : v);
    const ym = yv(yMax);
    const py = (v) => PC.y0 - (Math.min(ym, Math.max(0, yv(v))) / ym) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s), PC.y0 + 12, t, C.mute, 7.5, 'middle');
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 200;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    if (fill) b += `<path d="${d}L${PC.x1} ${PC.y0}L${PC.x0} ${PC.y0}Z" fill="${C.ink}" opacity=".06"/>`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  const CR = {dock: [-180, DOCK.hooks1 + 10], transfer: [0, 6], eclipse: [0, ECL.end]};
  const CH = {
    dock: chartOf(CR.dock, (c) => Math.max(0.1, dockAt(c).range), 50, [1, 10, 50], [[-180, '−3 PH'], [0, 'CHẠM'], [DOCK.retract1, 'RÚT XONG']], (v) => `${v}`, false, true),
    transfer: chartOf(CR.transfer, (s) => transferAt(s).dm, 560, [258, 510], [[0, 'CỬA 1'], [3, 'NITƠ'], [5.5, 'CỬA 3']], (v) => `${v}`, true),
    eclipse: chartOf(CR.eclipse, (c) => eclipseAt(c).cover, 12, [1, 2, 10], [[0, 'TÁCH'], [120, '2 PH'], [ECL.end, '4 PH']], (v) => `${v}×`, false, true),
  };
  const CHT = {dock: 'KHOẢNG CÁCH HAI MẶT GHÉP · M (THANG LOG)', transfer: 'ÁP SUẤT TRONG DM · MM HG', eclipse: 'APOLLO CHE BAO NHIÊU ĐĨA MẶT TRỜI (LOG)'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(${x > TL.x + TL.w - 60 ? -100 : -50}%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  const TICKS = {
    dock: tickSet([[-180, '45 M'], [0, 'CHẠM 16:09:09'], [DOCK.retract0, 'RÚT VÒNG'], [DOCK.hooks1, 'GHÉP CỨNG']], RANGES.dock),
    transfer: tickSet([[0, 'CỬA 1'], [1, 'THÁO ĐẦU DÒ'], [2, 'VÀO DM'], [3, 'NITƠ'], [4, 'CÂN BẰNG'], [5, 'CỬA 3'], [6, 'BẮT TAY']], RANGES.transfer),
    eclipse: tickSet([[0, 'TÁCH 12:03:20'], [ECL.end, 'HẾT NHẬT THỰC'], [ECL.dock2, 'GHÉP LẦN 2 12:33:39']], RANGES.eclipse),
  };
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = RANGES[seq];
    // the eclipse clock: the first 5 minutes take 70 % of the bar, the wait for the redocking the rest
    if (seq === 'eclipse') {
      const a = Math.min(1, Math.max(0, (v - R[0]) / (ECL.end + 20 - R[0])));
      const b = Math.min(1, Math.max(0, (v - (ECL.dock2 - 40)) / (R[1] - (ECL.dock2 - 40))));
      return v <= ECL.end + 20 ? a * 0.7 : 0.7 + b * 0.3;
    }
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => {
    const R = RANGES[seq];
    if (seq === 'eclipse') return k <= 0.7 ? R[0] + (k / 0.7) * (ECL.end + 20 - R[0]) : ECL.dock2 - 40 + ((k - 0.7) / 0.3) * (R[1] - (ECL.dock2 - 40));
    return R[0] + k * (R[1] - R[0]);
  };
  // the eclipse ticks sit on the warped bar
  TICKS.eclipse = (() => {
    let h = '';
    [[0, 'TÁCH 12:03:20'], [ECL.end, '220 M · HẾT'], [ECL.dock2, 'GHÉP LẦN 2 · 12:33:39']].forEach(([v, n], i) => {
      const x = TL.x + xOf('eclipse', v) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(${x > TL.x + TL.w - 80 ? -100 : x < TL.x + 40 ? 0 : -50}%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  })();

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
      date.textContent = x.date;
      phase.textContent = x.phase;
      let rows;
      const chartMark = (v, sx) => {
        const c = CH[seq];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      let mark = '';
      const where = s.ground ? llText(s.ground) : '';
      let showInset = 0;
      if (seq === 'dock') {
        clock.textContent = `${x.clock} UTC · ${x.s < 0 ? 'CÒN ' + mmss(-x.s) + ' TỚI LÚC CHẠM' : 'SAU KHI CHẠM ' + mmss(x.s)}`;
        const now = ['approach', 'capture', 'wait', 'retract', 'hooks', 'hard'].indexOf(x.step);
        dia.innerHTML = stepsDia(DSTEPS, now, ['GIỜ CHẠM, 35 S, 8 S: NASA JSC-10607', 'ĐƯỜNG TIẾP CẬN, ĐỘ NẢY: MÔ HÌNH']);
        tag02.innerHTML = 'GHÉP NỐI LẦN 1<span class="tag">APOLLO CHỦ ĐỘNG</span>';
        rows = [
          ['KHOẢNG CÁCH', Math.min(1, Math.log10(Math.max(0.1, x.range) * 10) / 2.7), x.range < 1 ? `${vn(x.range * 1000)} mm` : `${vn(x.range, 1)} m`],
          ['TỐC ĐỘ TIẾP CẬN', x.v / 0.4, `${vn(x.v, 2)} m/s`],
          ['VÒNG DẪN HƯỚNG', x.guide, `${vn(x.guide * APAS_STROKE * 1000)} mm`],
          ['CHỐT BẮT GIỮ', x.capture, x.capture > 0.5 ? '3 / 3 KHÓA' : 'MỞ'],
          ['MÓC KẾT CẤU', x.hooks, `${Math.round(x.hooks * 8)} / 8`],
          ['VỊ TRÍ', 0.5, where],
        ];
        mark = chartMark(Math.max(0.1, x.range), x.s);
      } else if (seq === 'transfer') {
        clock.textContent = x.clock;
        dia.innerHTML = transferDia(x);
        tag02.innerHTML = 'CHUYỂN KHOANG LẦN 1<span class="tag">17/7</span>';
        const st = TRANSFER_STEPS[x.step];
        rows = [
          ['BƯỚC', (x.step + 1) / 6, `${x.step + 1}/6 ${st[0]}`],
          ['ÁP SUẤT APOLLO', P.apollo / 760, `${P.apollo} mm Hg`],
          ['ÁP SUẤT DM', x.dm / 760, `${vn(x.dm)} mm Hg`],
          ['ÁP SUẤT SOYUZ', P.soyuz / 760, `≈${P.soyuz} mm Hg`],
          ['OXY TRONG DM', x.o2, `${vn(x.o2 * 100)} %`],
          ['VỊ TRÍ (BẮT TAY)', 0.5, where],
        ];
        mark = chartMark(x.dm, x.s);
      } else {
        clock.textContent = `${x.clock} UTC · ${x.redock ? (x.s < ECL.dock2 ? 'CÒN ' + mmss(ECL.dock2 - x.s) + ' TỚI LẦN GHÉP 2' : 'GHÉP LẦN 2') : x.s < 0 ? 'CÒN ' + mmss(-x.s) + ' TỚI LÚC TÁCH' : 'SAU KHI TÁCH ' + mmss(x.s)}`;
        dia.innerHTML = eclDia(x);
        tag02.innerHTML = x.redock ? 'GHÉP LẦN 2<span class="tag">SOYUZ CHỦ ĐỘNG</span>' : 'NHẬT THỰC NHÂN TẠO<span class="tag">MA-148</span>';
        rows = x.redock
          ? [
              ['KHOẢNG CÁCH', Math.min(1, x.range / 10), x.range < 1 ? `${vn(x.range * 1000)} mm` : `${vn(x.range, 1)} m`],
              ['TỐC ĐỘ', 0.4, '≈0,16 m/s'],
              ['VÒNG CỦA SOYUZ', x.guideS, `${vn(x.guideS * APAS_STROKE * 1000)} mm`],
              ['MÓC KẾT CẤU', x.hooks, `${Math.round(x.hooks * 8)} / 8`],
              ['LÁI', 1, 'SLAYTON'],
              ['VỊ TRÍ', 0.5, where],
            ]
          : [
              ['CÁCH SOYUZ', Math.min(1, x.sep / 220), `${vn(x.sep, x.sep < 10 ? 1 : 0)} m`],
              ['TỐC ĐỘ LÙI', x.s < 34 ? 0.3 : 1, x.s < 0 ? '0' : x.s < 15 ? '≈0,12 m/s' : x.s < 34 ? 'ĐANG ĐỐT' : '≈1 m/s'],
              ['GÓC CHE', Math.min(1, x.cover / 10), `${vn(x.smDeg, x.smDeg < 10 ? 2 : 1)}°`],
              ['SO VỚI MẶT TRỜI', Math.min(1, x.cover / 10), `${vn(x.cover, 1)}×`],
              ['MÓC KẾT CẤU', x.hooks, `${Math.round(x.hooks * 8)} / 8`],
              ['VỊ TRÍ', 0.5, where],
            ];
        if (!x.redock) {
          mark = chartMark(x.cover, Math.max(0, x.s));
          showInset = s.window ? 0 : x.s > 20 ? 1 : 0;
        }
      }
      inset.style.opacity = String(showInset);
      if (showInset) insetSvg.innerHTML = insetOf(x);
      note.textContent = s.window ? 'NHÌN DỌC TRỤC TỪ SOYUZ · ỐNG KÍNH PHÓNG ĐẠI (MÁY ẢNH THẬT 30°) · VẦNG NHẬT HOA: MINH HỌA' : s.dark && seq === 'transfer' ? 'CẮT DỌC · MÀU KHÍ: MINH HỌA' : '';
      tlTime.textContent = {
        dock: '17/07/1975 · CHẠM 16:09:09 UTC · RÚT VÒNG XONG 16:11:51 · TRÊN ĐẠI TÂY DƯƠNG → PHÁP · BAN NGÀY',
        transfer: '17/07/1975 · CỬA 1 MỞ 16:31 · CỬA 3 MỞ 19:17:26 UTC TRÊN METZ · CÁC BƯỚC GIỮA: KHÔNG CÔNG BỐ GIỜ',
        eclipse: '19/07/1975 · TÁCH 12:03:20 (≈1 PHÚT SAU BÌNH MINH TRÊN QUỸ ĐẠO) · 220 M LÚC 12:08 · GHÉP LẠI 12:33:39',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 66).toFixed(1)}px`;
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
      cap.textContent = s.caption?.text ?? '';
      cap.style.opacity = String(s.caption?.o ?? 0);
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
