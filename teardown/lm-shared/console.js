// The Apollo 11 LM console at 1600 x 900, in Vietnamese (the Voyager/Cassini/V-2/R-7 layout): header; 01 the GET
// clock, the phase and the descent and ascent profiles; 02 the readouts with the throttle (descent) or speed (ascent)
// chart; 03 the part card; 04 sequence; 05 parts; 06 views; 07 display; the timeline; labels with leaders.
import {ALARMS, ASC, CALLS, DESC, GET, INSERTION, M_LAND, P, SEQ_RANGE, T_RECOVER} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['dps', 'tanks', 'gear', 'cabin', 'aps', 'rcs'];
export const PART_LABEL = {dps: 'ĐỘNG CƠ HẠ', tanks: 'BÌNH NHIÊN LIỆU', gear: 'CHÂN ĐỠ', cabin: 'BUỒNG LÁI', aps: 'ĐỘNG CƠ LÊN', rcs: 'RCS'};
export const VIEWS = ['hero', 'wide', 'below', 'top'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', below: 'DƯỚI GẦM', top: 'TỪ TRÊN'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['land', 'surf', 'lift'];
export const SEQ_LABEL = {land: 'HẠ CÁNH', surf: 'TRÊN MẶT TRĂNG', lift: 'CẤT CÁNH'};

const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const landKg = Math.round(M_LAND);
export const CARD = {
  all: {t: 'Apollo 11 · Eagle (LM-5)', d: 'Tàu đổ bộ hai tầng của Grumman. Tầng hạ có động cơ điều tiết được để hạ cánh, rồi ở lại làm bệ phóng; tầng lên đưa hai phi hành gia về quỹ đạo gặp tàu Columbia. Vỏ chỉ dày 0,1–0,2 mm vì tàu không bao giờ bay trong khí quyển.', s: [['7,0 m', 'CAO'], ['15,1 t', 'LÚC TÁCH'], ['2', 'NGƯỜI']]},
  dps: {t: 'Động cơ hạ (DPS)', d: 'Động cơ tên lửa điều tiết được đầu tiên bay vào vũ trụ: từ 10 % tới 60 % lực đẩy, hoặc một mức cố định 92,5 %. Treo trên khớp cardan ±6° để luồng đẩy luôn đi qua trọng tâm. Phần loa bằng niobi ở đuôi được làm để bẹp lại nếu chạm đá.', s: [['43,9 kN', 'MỨC CỐ ĐỊNH'], ['10–60 %', 'ĐIỀU TIẾT'], ['756 s', 'ĐỐT HÃM']]},
  tanks: {t: 'Bốn bình tầng hạ', d: 'Hai bình chất oxy hoá N₂O₄ ở trước và sau, hai bình nhiên liệu Aerozine 50 ở hai bên, xếp đối xứng quanh động cơ để trọng tâm không lệch khi cạn dần. Hai chất tự bốc cháy khi gặp nhau, không cần đánh lửa. Lúc chạm đất còn khoảng 45 giây.', s: [['8,2 t', 'ĐÃ NẠP'], ['1,9 m³', 'MỖI BÌNH'], ['349 kg', 'CÒN LẠI']]},
  gear: {t: 'Bốn chân đỡ', d: 'Ống chính của mỗi chân nhồi tổ ong nhôm, bẹp đi để đỡ cú chạm. Ba chân có thanh dò dài 1,71 m: thanh chạm đất thì đèn “contact light” bật để phi công tắt máy. Chân trước mang thang 9 bậc và không có thanh dò.', s: [['9,45 m', 'SẢI CHÂN'], ['0,94 m', 'ĐẾ CHÂN'], ['1,71 m', 'THANH DÒ']]},
  cabin: {t: 'Buồng lái', d: 'Một ống trụ rộng 2,34 m mà chỉ sâu 1,07 m. Không có ghế: hai người đứng, đeo dây giữ, nhìn xuống qua hai ô cửa tam giác. Cửa trước vuông 0,81 m để ra thang; cửa trên dẫn vào ống ghép nối với Columbia.', s: [['2,34 m', 'ĐƯỜNG KÍNH'], ['4,5 m³', 'CHỖ Ở'], ['0,81 m', 'CỬA TRƯỚC']]},
  aps: {t: 'Động cơ lên (APS)', d: 'Làm đơn giản hết mức vì không được phép hỏng: không điều tiết, không xoay, chỉ bật và tắt. Khí heli ép nhiên liệu vào buồng đốt, không có bơm. Hai bình cầu nằm ở hai bên, ngoài buồng lái. Trục động cơ nghiêng 1,5° về phía trước.', s: [['15,6 kN', 'LỰC ĐẨY'], ['435 s', 'ĐỐT'], ['2,4 t', 'NHIÊN LIỆU']]},
  rcs: {t: 'Hệ điều khiển tư thế (RCS)', d: 'Bốn cụm ở bốn góc, mỗi cụm bốn động cơ nhỏ 445 N phun lên, xuống và sang hai bên. Chúng xoay tàu trong lúc hạ cánh, như cú xoay ngửa cửa sổ lên trời ở phút thứ tư. Dưới các vòi phun xuống có tấm chắn gắn trên tầng hạ.', s: [['16', 'ĐỘNG CƠ'], ['445 N', 'MỖI CHIẾC'], ['288 kg', 'NHIÊN LIỆU']]},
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
.call b{display:flex;align-items:center;gap:6px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1px;color:#f4f6f8;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 8px rgba(0,0,0,.7)}
.call b i{display:block;width:6px;height:6px;background:${C.or}}
.call span{display:block;font:600 8.6px 'JetBrains Mono',monospace;letter-spacing:.8px;color:#cdd5dc;margin-top:2px;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 8px rgba(0,0,0,.7)}
.hd{color:#eef2f5!important;text-shadow:0 1px 4px rgba(0,0,0,.8)}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
.tag{display:inline-block;margin-left:6px;padding:0 4px;border:1px solid ${C.faint};border-radius:3px;font:700 7.4px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};vertical-align:1px}
.alarm{position:absolute;left:800px;top:176px;transform:translateX(-50%);padding:6px 14px;border-radius:4px;background:rgba(190,30,20,.9);color:#fff;font:700 15px 'JetBrains Mono',monospace;letter-spacing:2px;white-space:nowrap;opacity:0}
.film .ctl{display:none!important}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const pad2 = (n) => String(Math.floor(n)).padStart(2, '0');
/** mission elapsed time (GET) as hhh:mm:ss */
export const getClock = (g) => `${pad2(g / 3600)}:${pad2((g % 3600) / 60)}:${pad2(g % 60)}`;
/** GET 0 = 16 Jul 1969, 13:32:00 UTC */
export const utcOf = (g) => {
  const t = Date.UTC(1969, 6, 16, 13, 32, 0) + g * 1000;
  const d = new Date(t);
  return `${pad2(d.getUTCDate())}/07/1969 · ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())} UTC`;
};

/** what is happening (the orange line in panel 01) */
export function phaseText(f) {
  const t = f.t;
  if (f.seq === 'land') {
    if (f.alarm) return `BÁO ĐỘNG ${f.alarm}: MÁY TÍNH QUÁ TẢI, TỰ KHỞI ĐỘNG LẠI, GIỮ VIỆC QUAN TRỌNG · HOUSTON: CỨ TIẾP TỤC`;
    if (t < P.tStart) return 'PDI: ĐỘNG CƠ HẠ BẬT Ở 13 % TRONG 26 GIÂY · CAO 15 KM, BAY 1,7 KM/S';
    if (t < P.yaw0) return 'HÃM Ở MỨC CỐ ĐỊNH 92,5 % · TÀU NẰM NGỬA, CỬA SỔ ÚP XUỐNG MẶT TRĂNG';
    if (t < P.yaw1) return 'XOAY CHẬM 180°: CỬA SỔ NGỬA LÊN TRỜI, RA-ĐA HẠ CÁNH QUAY XUỐNG ĐẤT';
    if (t < T_RECOVER) return 'VẪN HÃM Ở 92,5 % · RA-ĐA BẮT ĐẦU ĐO ĐỘ CAO THẬT';
    if (t < P.tHG) return 'LỰC ĐẨY GIẢM XUỐNG DƯỚI 60 % · MÁY TÍNH ĐIỀU TIẾT TỪNG GIÂY';
    if (t < P.tLG) return 'HIGH GATE 2,2 KM: TÀU DỰNG LÊN · ĐÍCH HẠ NẰM GIỮA BÃI ĐÁ CẠNH HỐ WEST';
    if (t < CALLS.sixty) return 'P66: ARMSTRONG LÁI TAY, BAY VƯỢT BÃI ĐÁ ĐỂ TÌM CHỖ PHẲNG';
    if (t < 732) return '“60 GIÂY”: CÒN 60 GIÂY TỚI MỐC BINGO (PHẢI HẠ NGAY HOẶC BỎ CUỘC)';
    if (t < P.tContact) return 'BỤI BẮT ĐẦU BAY · 12 M, XUỐNG 0,8 M/S, LỆCH TRÁI MỘT CHÚT';
    if (t < P.tStop) return 'CONTACT LIGHT: THANH DÒ CHẠM ĐẤT · TẮT MÁY';
    return '“HOUSTON, TRANQUILITY BASE HERE. THE EAGLE HAS LANDED.”';
  }
  if (f.seq === 'surf') return `BIỂN TĨNH LẶNG · 21 GIỜ 36 PHÚT TRÊN MẶT TRĂNG · MẶT TRỜI CAO ${vn(f.sunEl, 1)}°`;
  if (t < 0) return 'CHUẨN BỊ CẤT CÁNH · TẦNG HẠ Ở LẠI LÀM BỆ PHÓNG';
  if (t < 2) return 'NỔ BU-LÔNG, DAO CẮT DÂY · APS BẬT KHI HAI TẦNG CÒN CHẠM NHAU';
  if (t < P.tVert) return 'BAY THẲNG LÊN 10 GIÂY · LỚP VỎ GIẤY BẠC BONG RA BAY TỨ TUNG';
  if (t < 300) return 'NGHIÊNG HƠN 50° VỀ PHÍA TÂY · CÀNG NHẸ CÀNG TĂNG TỐC';
  if (t < ASC.tCut) return `SẮP ĐỦ TỐC ĐỘ QUỸ ĐẠO ${vn(INSERTION.vx / 1000, 2)} KM/S`;
  return `TẮT MÁY · QUỸ ĐẠO ${vn(INSERTION.apo, 0)} × ${vn(INSERTION.per, 0)} KM · GẶP COLUMBIA SAU 3 GIỜ 41 PHÚT`;
}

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
  add(`<div style="position:absolute;left:0;top:0;width:1600px;height:150px;background:linear-gradient(rgba(0,0,0,.78),rgba(0,0,0,.4) 60%,rgba(0,0,0,0))"></div>`);
  add(`<div style="position:absolute;left:0;top:850px;width:1600px;height:50px;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.7))"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:22px;top:20px" width="44" height="48" viewBox="0 0 44 48"><path d="M12 6h20l5 8v10H7V14z" fill="#fff"/><path d="M6 26h32v8H6z" fill="#fff" opacity=".85"/><path d="M9 34l-6 11M35 34l6 11M17 34l-2 11M27 34l2 11" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M0 46h8M36 46h8" stroke="#fff" stroke-width="2.4"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:76px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">LM-5</div>`);
  add(`<div class="sm hd" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU ĐỔ BỘ</div>`);
  add(`<div class="hd" style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Apollo 11 · Eagle <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#b9c3cc">MỸ · BIỂN TĨNH LẶNG · 20/07/1969, 20:17:40 UTC · LẦN ĐẦU CON NGƯỜI HẠ CÁNH LÊN MẶT TRĂNG</div>`);
  add(`<div class="sm hd" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1386px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">7 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm hd" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">CAO<br>15,1 TẤN<br>LÚC TÁCH</div>`);
  {
    let h = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) h += `<path d="M${c * 25.5 + 4} ${r * 25.5}v8M${c * 25.5} ${r * 25.5 + 4}h8" stroke="${C.or}" stroke-width="1.1" opacity=".6"/>`;
    add(`<svg style="position:absolute;left:808px;top:80px" width="300" height="64">${h}</svg>`);
  }
  const alarm = add(`<div class="alarm"></div>`);

  // ------------------------------------------------------------ 01 clock, phase, profiles
  panel(28, 112, 282, 318, 'NHIỆM VỤ', '01');
  const date = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const clock = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:236px;width:254px;height:1px;background:${C.line}"></div>`);
  const dia = add(`<svg style="position:absolute;left:42px;top:242px" width="254" height="182"></svg>`);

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

  // ------------------------------------------------------------ 04-07 buttons
  const btn = {};
  CTL = true;
  panel(1313, 346, 258, 78, 'CHUỖI', '04');
  add(`<div style="position:absolute;left:1327px;top:381px;width:230px;height:30px;border-radius:5px;background:#e9edf0"></div>`);
  btn.land = add(`<div class="bt" style="left:1330px;top:384px;width:66px;height:24px;border:none;background:transparent">${SEQ_LABEL.land}</div>`);
  btn.surf = add(`<div class="bt" style="left:1396px;top:384px;width:96px;height:24px;border:none;background:transparent">${SEQ_LABEL.surf}</div>`);
  btn.lift = add(`<div class="bt" style="left:1492px;top:384px;width:62px;height:24px;border:none;background:transparent">${SEQ_LABEL.lift}</div>`);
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

  // ------------------------------------------------------------ footer
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px;color:#aeb8c2">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: APOLLO 11 MISSION REPORT · GRUMMAN LM NEWS REFERENCE · ALSJ · QUỸ ĐẠO: MÔ HÌNH KHỚP CÁC MỐC THẬT · ĐÁ, HỐ NHỎ: MINH HOẠ</div>`);
  add(`<div class="sm hd" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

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

  // ------------------------------------------------------------ 01 diagram: the descent and the ascent, height exaggerated
  const PD = {x0: 6, x1: 248, y0: 120, y1: 22};
  const XR = [-500, 320]; // km along the track, touchdown at 0
  const HR = 20; // km
  const pdx = (xkm) => PD.x0 + ((xkm - XR[0]) / (XR[1] - XR[0])) * (PD.x1 - PD.x0);
  const pdy = (hkm) => PD.y0 - (hkm / HR) * (PD.y0 - PD.y1);
  let profBase = '';
  {
    profBase += `<line x1="${PD.x0}" x2="${PD.x1}" y1="${PD.y0}" y2="${PD.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const h of [5, 10, 15]) profBase += `<line x1="${PD.x0}" x2="${PD.x1}" y1="${pdy(h).toFixed(1)}" y2="${pdy(h).toFixed(1)}" stroke="${C.line}"/><text x="${PD.x1 - 26}" y="${(pdy(h) - 2).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${h} KM</text>`;
    let d = '';
    DESC.rows.forEach((r, i) => {
      if (i % 40) return;
      d += `${d ? 'L' : 'M'}${pdx(r[1] / 1000).toFixed(1)} ${pdy(r[2] / 1000).toFixed(1)}`;
    });
    profBase += `<path d="${d}" fill="none" stroke="${C.or}" stroke-width="2.6" opacity=".5"/>`;
    let a = '';
    ASC.rows.forEach((r, i) => {
      if (i % 40 || r[0] > ASC.tCut) return;
      a += `${a ? 'L' : 'M'}${pdx(r[1] / 1000).toFixed(1)} ${pdy(r[2] / 1000).toFixed(1)}`;
    });
    profBase += `<path d="${a}" fill="none" stroke="${C.ink}" stroke-width="1.2" stroke-dasharray="3 2"/>`;
    const mark = (xkm, hkm, txt, dx, dy) => `<circle cx="${pdx(xkm).toFixed(1)}" cy="${pdy(hkm).toFixed(1)}" r="2" fill="${C.ink}"/><text x="${(pdx(xkm) + dx).toFixed(1)}" y="${(pdy(hkm) + dy).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${txt}</text>`;
    profBase += mark(DESC.xPDI / 1000, P.h0 / 1000, 'PDI', -2, -5);
    const hg = DESC.rows[Math.round(P.tHG / 0.05)];
    profBase += mark(hg[1] / 1000, hg[2] / 1000, 'HIGH GATE', -46, -4);
    profBase += mark(INSERTION.x / 1000, INSERTION.h / 1000, 'VÀO QUỸ ĐẠO', -60, -5);
    profBase += `<text x="${(pdx(0) - 34).toFixed(1)}" y="${PD.y0 + 11}" font-size="6.8" fill="${C.ink}" font-family="JetBrains Mono" font-weight="700">BIỂN TĨNH LẶNG</text>`;
    profBase += `<text x="0" y="${PD.y0 + 11}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">← ĐÔNG</text><text x="${PD.x1 - 22}" y="${PD.y0 + 11}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">TÂY →</text>`;
    profBase += `<text x="0" y="152" font-size="6.8" fill="${C.ink}" font-family="JetBrains Mono" font-weight="700">HẠ: ${vn(-DESC.xPDI / 1000, 0)} KM TRONG ${vn(P.tContact, 0)} S · LÊN: ${vn(INSERTION.x / 1000, 0)} KM TRONG ${vn(ASC.tCut, 0)} S</text>`;
    profBase += `<text x="0" y="165" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">ĐỘ CAO PHÓNG ĐẠI ×${vn((((XR[1] - XR[0]) / (PD.x1 - PD.x0)) * (PD.y0 - PD.y1)) / HR, 0)} · MÔ HÌNH, KHỚP CÁC MỐC THẬT</text>`;
  }

  // ------------------------------------------------------------ 02 charts: throttle in the descent; speed in the ascent
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const thrChart = (() => {
    const px = (t) => PC.x0 + (t / 760) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - v * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    b += `<rect x="${PC.x0}" width="${PC.x1 - PC.x0}" y="${py(0.925).toFixed(1)}" height="${(py(0.6) - py(0.925)).toFixed(1)}" fill="#f3e3dc" opacity=".6"/>`;
    for (const v of [0.1, 0.6, 0.925]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/><text x="0" y="${(py(v) + 3).toFixed(1)}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${vn(v * 100, v === 0.925 ? 1 : 0)}</text>`;
    for (const t of [0, 200, 400, 600]) b += `<text x="${(px(t) - 6).toFixed(1)}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${t} s</text>`;
    let d = '';
    DESC.rows.forEach((r, i) => {
      if (i % 20 || r[0] > P.tStop) return;
      d += `${d ? 'L' : 'M'}${px(r[0]).toFixed(1)} ${py(r[8]).toFixed(1)}`;
    });
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    for (const a of ALARMS) b += `<line x1="${px(a.t).toFixed(1)}" x2="${px(a.t).toFixed(1)}" y1="${PC.y0}" y2="${PC.y0 - 6}" stroke="#c0281e" stroke-width="1.2"/>`;
    return {base: b, px, py};
  })();
  const vChart = (() => {
    const px = (t) => PC.x0 + (t / 445) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (v / 1800) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [0.5, 1, 1.5]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v * 1000).toFixed(1)}" y2="${py(v * 1000).toFixed(1)}" stroke="${C.line}"/><text x="0" y="${(py(v * 1000) + 3).toFixed(1)}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${vn(v, 1)}</text>`;
    for (const t of [0, 100, 200, 300, 400]) b += `<text x="${(px(t) - 6).toFixed(1)}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${t} s</text>`;
    let d = '';
    ASC.rows.forEach((r, i) => {
      if (i % 20 || r[0] > ASC.tCut + 5) return;
      d += `${d ? 'L' : 'M'}${px(r[0]).toFixed(1)} ${py(Math.hypot(r[3], r[4])).toFixed(1)}`;
    });
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py};
  })();

  // ------------------------------------------------------------ timeline ticks per sequence
  const tickSet = (list, xOf) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + xOf(v) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  const xOf = (seq) => (c) => (c - SEQ_RANGE[seq][0]) / (SEQ_RANGE[seq][1] - SEQ_RANGE[seq][0]);
  const H = (h, m, s) => h * 3600 + m * 60 + s;
  const TICKS = {
    land: tickSet([[P.tStart, 'FTP'], [ALARMS[0].t, '1202'], [P.tHG, 'HIGH GATE'], [P.tLG, 'P66'], [P.tContact, 'CHẠM ĐẤT']], xOf('land')),
    surf: tickSet([[H(109, 7, 33), 'MỞ CỬA'], [H(111, 39, 13), 'VÀO LẠI'], [H(118, 0, 0), 'NGỦ']], xOf('surf')),
    lift: tickSet([[0, 'CẤT CÁNH'], [P.tVert, 'NGHIÊNG'], [ASC.tCut, 'TẮT MÁY']], xOf('lift')),
  };
  let tickMode = '';

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    xOf,
    update(s) {
      const f = s.mission;
      // 01
      date.textContent = `GET ${getClock(f.get)}`;
      clock.textContent = utcOf(f.get);
      phase.textContent = phaseText(f);
      {
        const xk = f.x / 1000;
        const hk = Math.max(0, f.h) / 1000;
        dia.innerHTML = profBase + `<circle cx="${pdx(xk).toFixed(1)}" cy="${pdy(hk).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      }
      // alarm banner
      alarm.textContent = f.alarm ? `PROGRAM ALARM ${f.alarm}` : '';
      alarm.style.opacity = f.alarm && s.seq === 'land' ? String(0.65 + 0.35 * (Math.sin((s.clock ?? 0) * 9) > 0 ? 1 : 0)) : '0';
      // 02
      const lift = s.seq === 'lift';
      tag02.innerHTML = `${lift ? 'TẦNG LÊN' : 'CẢ TÀU'}<span class="tag">QUỸ ĐẠO: MÔ HÌNH</span>`;
      const Fk = f.thrust / 1000;
      const rows = [
        ['LỰC ĐẨY', lift ? f.thrust / P.Fa : f.thrust / P.Fmax, f.thrust > 10 ? `${vn(Fk, 1)} kN · ${vn((lift ? 1 : f.throttle) * 100, 0)} %` : '—'],
        ['ĐỘ CAO', Math.max(0, f.h) / 18500, f.h < 1000 ? `${vn(Math.max(0, f.h), f.h < 30 ? 1 : 0)} m` : `${vn(f.h / 1000, 2)} km`],
        ['TỐC ĐỘ NGANG', Math.abs(f.vx) / 1700, Math.abs(f.vx) < 100 ? `${vn(Math.abs(f.vx), 1)} m/s` : `${vn(f.vx, 0)} m/s`],
        ['TỐC ĐỘ ĐỨNG', Math.abs(f.vz) / 80, `${f.vz < -0.05 ? 'XUỐNG' : f.vz > 0.05 ? 'LÊN' : ''} ${vn(Math.abs(f.vz), Math.abs(f.vz) < 10 ? 2 : 1)} m/s`],
        ['KHỐI LƯỢNG', f.m / 15300, `${vn(f.m, 0)} kg`],
        lift ? ['NHIÊN LIỆU APS', f.apsFill, `${vn(f.apsKg, 0)} kg`] : ['NHIÊN LIỆU HẠ', f.dpsFill, `${vn(f.dpsKg, 0)} kg · ${vn(f.fuelS, 0)} s`],
      ];
      if (!lift) {
        chartT.textContent = 'LỰC ĐẨY ĐỘNG CƠ HẠ · % (VẠCH ĐỎ: BÁO ĐỘNG)';
        const tt = s.seq === 'land' ? Math.min(P.tStop, Math.max(0, f.t)) : P.tStop;
        const mx = thrChart.px(tt);
        const my = thrChart.py(s.seq === 'land' ? f.throttle : 0);
        chart.innerHTML = thrChart.base + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      } else {
        chartT.textContent = 'VẬN TỐC TẦNG LÊN · KM/S';
        const tt = Math.max(0, Math.min(445, f.t));
        const mx = vChart.px(tt);
        const my = vChart.py(f.v);
        chart.innerHTML = vChart.base + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${C.or}"/>`;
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
      const R = SEQ_RANGE[s.seq];
      const cc = s.seq === 'surf' ? f.get : f.t;
      const k = Math.max(0, Math.min(1, (cc - R[0]) / (R[1] - R[0])));
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent =
        s.seq === 'land' ? `PDI → CHẠM ĐẤT · ${vn(Math.max(0, f.t), 0)} S SAU PDI · CÁCH ĐIỂM HẠ ${vn(Math.abs(f.x) / 1000, f.x > -10000 ? 2 : 0)} KM` : s.seq === 'surf' ? `CHẠM ĐẤT → CẤT CÁNH · GET ${getClock(f.get)}` : `CẤT CÁNH → QUỸ ĐẠO · T ${f.t < 0 ? '−' : '+'} ${vn(Math.abs(f.t), 1)} S · CÁCH BỆ ${vn(f.x / 1000, 1)} KM`;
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
