// The Luna 16 console at 1600 x 900, in Vietnamese (Voskhod 2's layout): header; 01 the clock (UT and Moscow), the
// phase and the steps with their sourced times; 02 the readouts with a chart; 03 the part card; 04 sequence; 05 parts;
// 06 views; 07 display; the timeline along the bottom; labels with leaders.
import {CHUTE, DRILL, RANGE, stateAt, T, V_CUT, V_ENTRY, hms, mmss, vn, ascentAt, descentAt, entryAt} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', red: '#c8102e'};
export const PARTS = ['kt', 'drill', 'asc', 'cap'];
export const PART_LABEL = {kt: 'TẦNG HẠ CÁNH', drill: 'MÁY KHOAN', asc: 'TÊN LỬA VỀ', cap: 'KHOANG MẪU'};
export const VIEWS = ['hero', 'wide', 'top', 'under'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['desc', 'drill', 'lift', 'home'];
export const SEQ_LABEL = {desc: 'HẠ CÁNH', drill: 'KHOAN', lift: 'CẤT CÁNH', home: 'VỀ TRÁI ĐẤT'};
export const RANGES = {desc: [T.brake - 4, T.td + 3], drill: [T.td + 30, T.shut + 20], lift: [T.lift - 3.5, T.lift + 70], home: [T.capSep - 2, T.land + 3]};

export const CARD = {
  all: {t: 'Luna 16, 1970', d: 'Tàu tự động Ye-8-5 của Liên Xô: đáp xuống biển Fecunditatis trong đêm, khoan lấy 35 cm đất, rồi phóng một tên lửa nhỏ mang khoang chứa mẫu thẳng về Trái Đất. Lần đầu một robot mang mẫu từ thiên thể khác về, mười tháng sau Apollo 12.', s: [['5.725 kg', 'KHI PHÓNG'], ['101 g', 'ĐẤT MANG VỀ'], ['12 ngày', 'CẢ CHUYẾN']]},
  kt: {t: 'Tầng hạ cánh KT', d: 'Bốn bình cầu nhiên liệu nối thành hình vuông, khung trên và khung dưới, bốn chân có giảm chấn. Động cơ KTDU-417 bật lại được nhiều lần, có hai động cơ nhỏ để hạ êm mấy mét cuối. Dưới bụng có máy đo Doppler và radar đo độ cao. Sau khi đáp, nó làm bệ phóng cho tên lửa quay về.', s: [['1.880 kg', 'TRÊN MẶT TRĂNG'], ['1.920 kgf', 'KTDU-417'], ['4', 'CHÂN']]},
  drill: {t: 'Máy khoan GZU', d: 'Đặt trên một cần quay ở cạnh tàu. Cần xoay 190° đưa máy khoan xuống đất, khoan vừa quay vừa đập, cần khoan rỗng đường kính 26 mm giữ lõi đất bên trong. Mặt đất điều khiển nhờ hai camera và hai đèn. Xong thì cần xoay ngược lên, đút lõi đất vào khoang.', s: [['35 cm', 'SÂU'], ['7 ph', 'THỜI GIAN'], ['190°', 'XOAY']]},
  asc: {t: 'Tên lửa quay về', d: 'Ba bình cầu (bình giữa Ø 0,67 m, hai bình bên Ø 0,53 m), một động cơ chính đốt một lần duy nhất, bốn vòi lái, khoang thiết bị Ø 0,56 m bọc cách nhiệt vàng. Không có hệ dẫn đường: bãi đáp được chọn sao cho đi thẳng lên là đúng đường về Trái Đất.', s: [['512 kg', 'KHỐI LƯỢNG'], ['≈53 s', 'ĐỐT'], ['2,708 km/s', 'TẮT MÁY']]},
  cap: {t: 'Khoang chứa mẫu', d: 'Quả cầu đường kính 0,5 m, vỏ chịu nhiệt bằng amiăng-textolit. Bên trong: hộp kín đựng lõi đất, dù hãm và dù chính, pin, máy phát vô tuyến. Bốn ăng-ten dây thép đàn hồi giúp trực thăng tìm thấy nó trên thảo nguyên.', s: [['35 kg', 'KHỐI LƯỢNG'], ['10,95 km/s', 'VÀO KHÍ QUYỂN'], ['350 g', 'TẢI LỚN NHẤT']]},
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
const km = (m, d = 1) => (m >= 10000 ? `${vn(m / 1000, d)} km` : `${vn(m)} m`);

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
  // the badge: the lander on its legs, the capsule on top, a drill arm
  add(`<svg style="position:absolute;left:12px;top:20px" width="66" height="50" viewBox="0 0 66 50"><circle cx="24" cy="9" r="6" fill="#fff"/><rect x="16" y="16" width="16" height="9" rx="2" fill="#fff"/><rect x="10" y="27" width="28" height="10" rx="3" fill="#fff"/><path d="M12 37 L4 47 M36 37 L44 47 M2 47 L8 47 M40 47 L46 47" stroke="#fff" stroke-width="2.2"/><path d="M38 30 L52 22 L58 44" fill="none" stroke="#fff" stroke-width="2.2"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:84px;top:34px;color:#fff;font-size:15px;font-weight:700;letter-spacing:2.2px">YE-8-5</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Luna 16 <span style="color:${C.or};font-weight:400">/</span> Đất Mặt Trăng</div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">LIÊN XÔ · 12–24/09/1970 · TÀU TỰ ĐỘNG · LẦN ĐẦU ROBOT MANG MẪU VỀ TRÁI ĐẤT</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1380px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">101 g</div>`);
  add(`<div style="position:absolute;left:1498px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1510px;top:34px;line-height:14px;letter-spacing:2px">ĐẤT<br>MẶT<br>TRĂNG</div>`);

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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.1px;font-size:8.2px">SỐ LIỆU: SIDDIQI (NASA SP-2018-4041), NSSDCA, BÁO CÁO VIỆN HÀN LÂM LIÊN XÔ 1970, JPL HORIZONS · TRÁI ĐẤT: NASA BLUE MARBLE THÁNG 9 · ĐƯỜNG HẠ CÁNH, TƯ THẾ, HỐ NHỎ QUANH BÃI: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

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

  // ------------------------------------------------------------ 01 steps
  const stepsDia = (list, now, foot) => {
    let h = '';
    const dy = list.length > 5 ? 22 : 25;
    list.forEach(([n, sub], i) => {
      const y = 10 + i * dy;
      const done = i < now;
      const on = i === now;
      h += `<circle cx="7" cy="${y}" r="${on ? 4.5 : 3.5}" fill="${on ? C.or : done ? C.ink : '#fff'}" stroke="${on ? C.or : C.mute}"/>`;
      if (i < list.length - 1) h += `<line x1="7" x2="7" y1="${y + 5}" y2="${y + dy - 5}" stroke="${done ? C.ink : C.faint}"/>`;
      h += T8(18, y + 2.5, n, on ? C.or : done ? C.ink : C.mute, 7.6) + T8(18, y + 12, sub, C.mute, 6.2);
    });
    foot.forEach((f, i) => (h += T8(0, 176 + i * 10, f)));
    return h;
  };
  const STEPS = {
    desc: [
      [['HÃM TỪ 13,28 KM', '05:12 UT · KTDU-417 · ≈270 S'], ['TẮT MÁY Ở 2,45 KM', 'RƠI TỰ DO 43 S'], ['BẬT LẠI Ở 600 M', '≈78 M/S · TỰ CHỈNH LỰC ĐẨY'], ['TẮT MÁY CHÍNH Ở 20 M', '2 ĐỘNG CƠ NHỎ ĐỠ TIẾP'], ['TẮT Ở 2 M', 'MÁY ĐO GAMMA BÁO ĐỘ CAO'], ['CHẠM ĐẤT', '05:18 UT · 0,51°N 56,36°Đ']],
      (x) => [0, 0, 1, 2, 3, 4, 5][x.desc.phase],
      ['GIỜ, ĐỘ CAO: SIDDIQI, NSSDCA · 43 S: NGUỒN NGA', 'ĐƯỜNG CONG, TƯ THẾ: MÔ HÌNH TỪ CÁC MỐC ĐÓ'],
    ],
    drill: [
      [['ĐÊM TRÊN MẶT TRĂNG', 'MẶT TRỜI −22,5° · TRÁI ĐẤT SÁNG 28%'], ['BẬT 2 ĐÈN', 'CAMERA NHÌN CHỖ KHOAN'], ['CẦN XOAY 190° RA NGOÀI', 'MÁY KHOAN XUỐNG ĐẤT'], ['KHOAN', '06:03 UT · 7 PHÚT · 35 CM'], ['XOAY NGƯỢC LÊN ĐỈNH', 'ĐÚT LÕI VÀO KHOANG'], ['ĐÓNG KÍN', 'HỘP ĐỰNG ĐẤT · NẮP KHOANG']],
      (x) => (x.t < T.lamps ? 0 : x.t < T.swing0 ? 1 : x.t < T.drill0 ? 2 : x.t < T.drill1 + 30 ? 3 : x.t < T.insert1 ? 4 : 5),
      ['06:03, 7 PHÚT, 35 CM: SIDDIQI, BÁO CÁO 1970', 'GIỜ XOAY CẦN, ĐÚT VÀO KHOANG: MÔ HÌNH'],
    ],
    lift: [
      [['26 GIỜ 25 PHÚT TRÊN MẶT TRĂNG', 'TẦNG DƯỚI VẪN ĐO NHIỆT, BỨC XẠ'], ['ĐÁNH LỬA', '21/09 07:43:21 UT · LỆNH TỪ MẶT ĐẤT'], ['ĐI THẲNG LÊN', 'KHÔNG DẪN ĐƯỜNG, KHÔNG CHỈNH'], ['TẮT MÁY', '≈53 S · 2,708 KM/S'], ['BAY VỀ TRÁI ĐẤT', '≈69 GIỜ 27 PHÚT']],
      (x) => (x.t < T.lift ? 0 : x.t < T.lift + 3 ? 1 : x.asc.burning ? 2 : x.t < T.lift + T.burn + 8 ? 3 : 4),
      ['GIỜ, 2,708 KM/S: SIDDIQI, BÁO CÁO 1970', 'ĐƯỜNG CONG TĂNG TỐC: MÔ HÌNH'],
    ],
    home: [
      [['KHOANG TÁCH RA', '24/09 01:50 UT · ≈48.000 KM'], ['VÀO KHÍ QUYỂN', '05:10 UT · 10,95 KM/S · ĐẾN 350 G'], ['DÙ HÃM', 'Ở 14,5 KM'], ['DÙ CHÍNH', 'Ở 11 KM · PHÁT TÍN HIỆU VÔ TUYẾN'], ['CHẠM ĐẤT', '05:26 UT · ≈80 KM ĐÔNG NAM DZHEZKAZGAN']],
      (x) => (x.t < T.entry - 60 ? 0 : x.t < CHUTE.drogue ? 1 : x.t < CHUTE.main ? 2 : x.t < T.land - 1 ? 3 : 4),
      ['GIỜ, ĐỘ CAO MỞ DÙ: SIDDIQI, BÁO CÁO 1970', 'GÓC VÀO, TỐC ĐỘ RƠI: MÔ HÌNH'],
    ],
  };

  // ------------------------------------------------------------ 02 charts (clock on x)
  const PC = {x0: 26, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v, fill = false) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s), PC.y0 + 12, t, C.mute, 7.5, 'middle');
    let d = '';
    for (let i = 0; i <= 240; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 240;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    if (fill) b += `<path d="${d}L${PC.x1} ${PC.y0}L${PC.x0} ${PC.y0}Z" fill="${C.ink}" opacity=".06"/>`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R, f};
  };
  const CH = {
    desc: chartOf([T.brake, T.td + 2], (c) => descentAt(c).h / 1000, 14, [2.45, 13.28], [[T.brake, '05:12'], [T.cut1, 'TẮT'], [T.td, '05:18']], (v) => vn(v, 2), true),
    drill: chartOf([T.drill0 - 60, T.drill1 + 60], (c) => stateAt(c).depth * 100, 40, [35], [[T.drill0, '06:03'], [T.drill1, '06:10']], (v) => `${v}`, true),
    lift: chartOf([T.lift - 2, T.lift + 70], (c) => ascentAt(c - T.lift).v / 1000, 3, [V_CUT / 1000], [[T.lift, '07:43:21'], [T.lift + T.burn, '+53 S']], (v) => vn(v, 3), true),
    home: chartOf([T.entry - 2, T.entry + 40], (c) => entryAt(c - T.entry).v / 1000, 11.5, [V_ENTRY / 1000], [[T.entry, '05:10'], [T.entry + 20, '+20 S']], (v) => vn(v, 2), true),
  };
  const CHT = {desc: 'ĐỘ CAO · KM (ĐƯỜNG CONG MÔ HÌNH)', drill: 'ĐỘ SÂU MŨI KHOAN · CM', lift: 'TỐC ĐỘ · KM/S (ĐƯỜNG CONG MÔ HÌNH)', home: 'TỐC ĐỘ KHI VÀO KHÍ QUYỂN · KM/S (MÔ HÌNH)'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(${x > TL.x + TL.w - 60 ? -100 : x < TL.x + 40 ? 0 : -50}%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  // the home range spans 3.5 h: the timeline is drawn piecewise (separation | entry | chutes | landing)
  const TICKS = {
    desc: tickSet([[T.brake, 'HÃM 05:12'], [T.cut1, 'TẮT 2,45 KM'], [T.relight, '600 M'], [T.td, 'CHẠM 05:18']], RANGES.desc),
    drill: tickSet([[T.lamps, 'ĐÈN'], [T.drill0, 'KHOAN 06:03'], [T.drill1, '06:10'], [T.insert1, 'VÀO KHOANG']], RANGES.drill),
    lift: tickSet([[T.lift, 'ĐÁNH LỬA 07:43:21'], [T.lift + T.burn, 'TẮT MÁY +53 S']], RANGES.lift),
    home: tickSet([[T.capSep, 'TÁCH 01:50'], [T.entry, 'KHÍ QUYỂN 05:10'], [T.land, 'CHẠM ĐẤT 05:26']], RANGES.home),
  };
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = RANGES[seq];
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);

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
      clock.textContent = `${x.clock} UT · GIỜ MATXCƠVA ${hms(x.t + 3 * 3600).slice(0, 5)}`;
      const [list, nowF, footN] = STEPS[seq];
      const now = nowF(x);
      phase.textContent = list[now][0];
      let rows;
      if (seq === 'desc') {
        const d = x.desc;
        const eng = {main: 'BUỒNG CHÍNH', vern: '2 ĐỘNG CƠ NHỎ', off: x.landed ? 'TẮT' : 'TẮT · RƠI TỰ DO'}[d.engine];
        rows = [
          ['ĐỘ CAO', d.h / 13280, km(d.h, 2)],
          ['TỐC ĐỘ NGANG', d.vh / 1695, `${vn(d.vh)} m/s`],
          ['TỐC ĐỘ RƠI', Math.min(1, -d.vv / 80), `${vn(-d.vv, 1)} m/s`],
          ['CÒN CÁCH BÃI', d.x / RANGE, km(d.x)],
          ['ĐỘNG CƠ', d.engine === 'off' ? 0 : d.engine === 'vern' ? 0.3 : 1, eng],
          ['NGHIÊNG', Math.min(1, d.pitch / 1.6), `${vn((d.pitch * 180) / Math.PI)}°`],
        ];
      } else if (seq === 'drill') {
        rows = [
          ['ĐỘ SÂU', x.depth / DRILL.depth, `${vn(x.depth * 100)} cm`],
          ['LÕI ĐẤT', x.cored / DRILL.depth, x.coreIn ? 'TRONG KHOANG' : `${vn(x.cored * 100)} cm`],
          ['GIỜ KHOAN', Math.min(1, Math.max(0, x.t - T.drill0) / 420), mmss(Math.min(420, Math.max(0, x.t - T.drill0)))],
          ['ĐÈN', x.lamps, x.lamps ? 'BẬT' : 'TẮT'],
          ['MẶT TRỜI', 0, '−22,5° · ĐÊM'],
          ['TRÁI ĐẤT', 0.28, '40,8° · SÁNG 28%'],
        ];
      } else if (seq === 'lift') {
        const a = x.asc;
        rows = [
          ['ĐỘ CAO', Math.min(1, a.h / 62000), km(a.h)],
          ['TỐC ĐỘ', a.v / V_CUT, `${vn(a.v / 1000, 3)} km/s`],
          ['ĐỘNG CƠ', a.burning ? 1 : 0, a.burning ? 'ĐANG ĐỐT' : x.t < T.lift ? 'CHỜ' : 'ĐÃ TẮT'],
          ['THỜI GIAN ĐỐT', Math.min(1, Math.max(0, x.t - T.lift) / T.burn), `${vn(Math.min(T.burn, Math.max(0, x.t - T.lift)))} s`],
          ['TỐC ĐỘ THOÁT', 2376 / V_CUT, '2,376 km/s'],
          ['KHỐI LƯỢNG', 0.6, '512 kg (KHI PHÓNG)'],
        ];
      } else {
        const e = x.ent;
        const sep = x.t < T.entry - 60;
        rows = sep
          ? [
              ['CÁCH TRÁI ĐẤT', 0.9, '≈48.000 km'],
              ['KHOANG', 1, '35 kg · Ø 0,5 m'],
              ['MẪU ĐẤT', 1, '101 g'],
              ['ĐẾN KHÍ QUYỂN', 0.5, '≈3 h 20 ph'],
              ['TỪ MẶT TRĂNG', 0.8, '≈66 giờ'],
              ['DÙ', 0, 'CHƯA MỞ'],
            ]
          : [
              ['ĐỘ CAO', Math.min(1, e.h / 120000), km(e.h)],
              ['TỐC ĐỘ', e.v / V_ENTRY, e.v > 1000 ? `${vn(e.v / 1000, 2)} km/s` : `${vn(e.v)} m/s`],
              ['TẢI LỚN NHẤT', 1, '350 g'],
              ['DÙ', x.main > 0 ? 1 : x.drogue > 0 ? 0.4 : 0, x.main > 0 ? 'DÙ CHÍNH 10 M²' : x.drogue > 0 ? 'DÙ HÃM' : 'CHƯA MỞ'],
              ['ĐẾN CHẠM ĐẤT', Math.max(0, (T.land - x.t) / 960), mmss(Math.max(0, T.land - x.t))],
              ['ĐIỂM ĐÁP', 1, '≈47,3°B 68,5°Đ'],
            ];
      }
      dia.innerHTML = stepsDia(list, now, footN);
      tag02.innerHTML = {desc: 'HẠ CÁNH<span class="tag">MÔ HÌNH</span>', drill: 'KHOAN<span class="tag">BAN ĐÊM</span>', lift: 'CẤT CÁNH<span class="tag">21/09</span>', home: 'VỀ ĐẤT<span class="tag">MÔ HÌNH</span>'}[seq];
      const ck = seq;
      const c = CH[ck];
      const val = c.f(Math.max(c.R[0], Math.min(c.R[1], x.t)));
      const px = c.px(Math.max(c.R[0], Math.min(c.R[1], x.t)));
      tlTime.textContent = {
        desc: '20/09/1970 · HÃM 05:12 UT TỪ 13,28 KM · CHẠM ĐẤT 05:18 UT · BIỂN FECUNDITATIS · BAN ĐÊM, CHỈ CÓ ÁNH SÁNG TRÁI ĐẤT',
        drill: '20/09/1970 · KHOAN 06:03 UT · 7 PHÚT · 35 CM · ĐẤT ĐỔ RƠI MỘT ÍT KHI ĐƯA LÊN · 101 G ĐẾN ĐƯỢC TRÁI ĐẤT',
        lift: '21/09/1970 · CẤT CÁNH 07:43:21 UT SAU 26 GIỜ 25 PHÚT TRÊN MẶT TRĂNG · ĐỐT ≈53 S · 2,708 KM/S',
        home: '24/09/1970 · TÁCH 01:50 · VÀO KHÍ QUYỂN 05:10 · CHẠM ĐẤT 05:26 UT · ≈80 KM ĐÔNG NAM DZHEZKAZGAN, KAZAKHSTAN',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 66).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[ck];
      chart.innerHTML = c.base + `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(val).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      {
        const cd = CARD[s.focus || 'all'];
        cardT.textContent = cd.t;
        cardD.textContent = cd.d;
        cardS.forEach((o, i) => {
          o.v.textContent = cd.s[i][0];
          o.n.textContent = cd.s[i][1];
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
      const k = xOf(seq, x.t);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      cap.textContent = s.caption?.text ?? '';
      cap.style.opacity = String(s.caption?.o ?? 0);
      const moon = seq !== 'home';
      note.textContent = !s.dark
        ? ''
        : s.display?.section
          ? 'CẮT DỌC QUA TRỤC TÀU VÀ MŨI KHOAN · KHỐI ĐẤT 1 M: MINH HỌA'
          : moon
            ? 'ĐÊM TRÊN MẶT TRĂNG: ĐỘ SÁNG ĐÃ TĂNG ĐỂ NHÌN THẤY (MINH HỌA) · NGUỒN SÁNG: TRÁI ĐẤT VÀ 2 ĐÈN CỦA TÀU'
            : 'LỚP PLASMA, MÀU DÙ: MINH HỌA · GÓC VÀO KHÍ QUYỂN, ĐƯỜNG BAY: MÔ HÌNH';
      let lh = '';
      let ch = '';
      for (const c2 of s.callouts) {
        if (c2.o < 0.02 || !c2.at) continue;
        const [ax, ay] = c2.at;
        const [lx, ly] = c2.label;
        const right = lx > ax;
        const exx = right ? lx - 6 : lx + c2.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${exx.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c2.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c2.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c2.o.toFixed(2)}"><b><i></i>${c2.name}</b><span>${c2.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
