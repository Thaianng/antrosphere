// The Gemini 6A console at 1600 x 900, in Vietnamese (the Friendship 7 layout): header; 01 the clock with Florida and Hà
// Nội time, the phase and a diagram (the 12 Dec thrust trace; the climb to scale, altitude over the ground; the last
// kilometre of the rendezvous on a log scale); 02 the readouts with a chart; 03 the part card; 04 sequence; 05 parts;
// 06 views; 07 display; the timeline; labels.
import {abortAt, MARKS, P, rangeAt, RDV, ROWS, stateAt, T0, T0_ABORT, wall} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['gemini', 'adapter', 'stage2', 'interstage', 'stage1', 'engine1', 'pad'];
export const PART_LABEL = {gemini: 'KHOANG TÀU', adapter: 'KHỐI ADAPTER', stage2: 'TẦNG 2', interstage: 'GIÀN NỐI', stage1: 'TẦNG 1', engine1: 'ĐỘNG CƠ LR87', pad: 'BỆ LC-19'};
export const VIEWS = ['hero', 'wide', 'tail', 'chase'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', tail: 'ĐUÔI', chase: 'BAY THEO'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['abort', 'climb', 'rdv'];
export const SEQ_LABEL = {abort: '12/12', climb: 'LÊN QUỸ ĐẠO', rdv: 'GẶP NHAU'};
export const SEQ_W = {abort: 54, climb: 96, rdv: 80};
export const ABORT_RANGE = [-2, 6];
export const CLIMB_RANGE = [-20, 380];
export const RDV_RANGE = [RDV.s0 - 240, RDV.sEnd];
export const RANGES = {abort: ABORT_RANGE, climb: CLIMB_RANGE, rdv: RDV_RANGE};

const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
export const CARD = {
  all: {t: 'Gemini 6A · Titan II', d: 'Tên lửa đạn đạo Titan II sửa lại để chở hai người, trên đỉnh là con tàu Gemini. Ba ngày sau một lần tắt máy ngay trên bệ, Schirra và Stafford bay lên, đuổi kịp Gemini 7 đã bay 11 ngày, và lần đầu hai tàu vũ trụ gặp nhau trên quỹ đạo.', s: [['32,8 m', 'CHIỀU CAO'], ['≈155 t', 'LÚC PHÓNG'], ['30 cm', 'GẦN NHẤT']]},
  gemini: {t: 'Con tàu Gemini số 6', d: 'Khoang đen (vỏ hợp kim Rene 41 có gân) cho hai người ngồi cạnh nhau, mỗi người một cửa sập có cửa sổ. Không có tháp thoát hiểm: mỗi ghế là một ghế phóng có rocket đẩy. Mũi tàu số 6 mang radar để tìm Gemini 7.', s: [['3,45 m', 'KHOANG VỀ'], ['2,29 m', 'TẤM CHẮN NHIỆT'], ['3.546 kg', 'CẢ TÀU']]},
  adapter: {t: 'Khối adapter (màu trắng)', d: 'Hình nón cụt cao 2,29 m, vỏ magie có gân dẫn chất làm mát (cả khối là bộ tản nhiệt). Phần dưới chứa nhiên liệu, oxy, pin; phần trên giữ 4 tên lửa hãm hình cầu. 16 động cơ nhỏ OAMS nằm phẳng trên vỏ để lái tàu trên quỹ đạo.', s: [['16', 'ĐỘNG CƠ OAMS'], ['4 × 11 kN', 'TÊN LỬA HÃM'], ['3,05 m', 'ĐÁY']]},
  stage2: {t: 'Tầng 2', d: 'Bình chất oxy hoá N₂O₄ ở trên, bình nhiên liệu Aerozine-50 ở dưới. Ống dẫn chất oxy hoá chạy XUYÊN QUA bình nhiên liệu, không chạy ngoài vỏ. Một động cơ LR91 cháy 185 giây đưa tàu lên quỹ đạo.', s: [['445 kN', 'CHÂN KHÔNG'], ['≈185 s', 'ĐỐT'], ['27 t', 'NHIÊN LIỆU']]},
  interstage: {t: 'Giàn nối có lỗ thoát lửa', d: 'Một ống kín (không phải giàn mắt cáo) ôm lấy động cơ tầng 2. Tầng 2 châm lửa khi vẫn còn dính vào tầng 1 (“bắn trong lỗ”): lửa phụt ra ngoài qua các lỗ trên giàn nối, rồi các bu lông nổ cắt tầng 1 ra.', s: [['3,1 m', 'CAO'], ['≈0,6 s', 'LỬA TRƯỚC KHI TÁCH'], ['T+154 s', 'TÁCH TẦNG']]},
  stage1: {t: 'Tầng 1: hai bình, một ống xuyên', d: 'Cùng đường kính 3,05 m từ đáy lên đỉnh. Hai chất tự bốc cháy khi chạm nhau nên không cần bộ đánh lửa, và nếu hỏng thì cháy chứ không nổ tung: vì thế ghế phóng là đủ. Ống oxy hoá 10 inch chạy xuyên qua bình nhiên liệu.', s: [['3,05 m', 'ĐƯỜNG KÍNH'], ['115 t', 'NHIÊN LIỆU'], ['≈154 s', 'ĐỐT']]},
  engine1: {t: 'LR87: hai buồng đốt', d: 'Hai buồng đốt trên một khung, mỗi buồng có bơm tua-bin riêng và tự xoay để lái. Ngày 12/12 máy chỉ chạy 1,2 giây: một phích điện tuột ra sớm và hệ theo dõi MDS tắt máy; sau mới tìm ra một nắp nhựa che bụi bị bỏ quên trong buồng sinh khí.', s: [['2 × 947 kN', 'MẶT ĐẤT'], ['1,89 MN', 'TỔNG'], ['258 s', 'ISP MẶT ĐẤT']]},
  pad: {t: 'Bệ phóng số 19, Cape Kennedy', d: 'Cả 12 chuyến Gemini phóng từ đây. Giàn dựng nặng 127 tấn dựng thẳng quanh tên lửa, trên đỉnh là “phòng trắng” 4 tầng; trước giờ phóng nó được hạ nằm xuống. Tháp cáp cao 31 m với 7 cần. Gemini 7 phóng cũng từ bệ này 11 ngày trước.', s: [['08:37', 'GIỜ FLORIDA'], ['127 t', 'GIÀN DỰNG'], ['31 m', 'THÁP CÁP']]},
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
.call span{display:block;font:600 8.6px 'JetBrains Mono',monospace;letter-spacing:.8px;color:#dde3e8;margin-top:2px;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 8px rgba(0,0,0,.7)}
.hd{color:#eef2f5!important;text-shadow:0 1px 4px rgba(0,0,0,.8)}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
.tag{display:inline-block;margin-left:6px;padding:0 4px;border:1px solid ${C.faint};border-radius:3px;font:700 7.4px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};vertical-align:1px}

.film .ctl{display:none!important}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const mmss = (s) => {
  const a = Math.abs(s);
  if (a >= 3600) {
    const h = Math.floor(a / 3600);
    const m = Math.floor((a - h * 3600) / 60);
    const x = Math.floor(a - h * 3600 - m * 60);
    return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`;
  }
  const m = Math.floor(a / 60);
  const x = a - m * 60;
  return `${String(m).padStart(2, '0')}:${x.toFixed(1).padStart(4, '0').replace('.', ',')}`;
};
export const xClock = (t) => `T ${t < 0 ? '−' : '+'} ${mmss(t)}`;

const getClock = (s) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = Math.floor(s % 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`;
};

/** what is happening (the orange line in panel 01); m = {mode, t | s, ...} */
export function phaseText(m) {
  if (m.mode === 'abort') {
    const t = m.t;
    if (t < 0) return '12/12/1965, 09:54 GIỜ FLORIDA · LẦN PHÓNG ĐẦU TIÊN';
    if (t < 1.2) return 'HAI BUỒNG ĐỐT LÊN 77 % LỰC ĐẨY · BU LÔNG GIỮ CHƯA NỔ';
    if (t < 2.6) return '1,2 GIÂY: MỘT PHÍCH ĐIỆN Ở ĐUÔI TUỘT RA SỚM · HỆ MDS TẮT MÁY';
    if (t < 4.2) return 'SCHIRRA KHÔNG KÉO VÒNG GHẾ PHÓNG: ÔNG BIẾT TÊN LỬA CHƯA NHÚC NHÍCH';
    return 'SAU MỚI THẤY: MỘT NẮP NHỰA CHE BỤI BỊ BỎ QUÊN TRONG BUỒNG SINH KHÍ';
  }
  if (m.mode === 'rdv') {
    const s = m.s;
    if (s < RDV.sunrise) return 'ĐÊM TRÊN QUỸ ĐẠO · CHỈ THẤY ĐÈN NHÁY CỦA GEMINI 7';
    if (s < RDV.s0) return 'BÌNH MINH: GEMINI 7 BỖNG SÁNG LÊN, CÁCH CHƯA ĐẦY 1,5 KM';
    if (s < RDV.sBrake) return 'HÃM: TỐC ĐỘ TIẾN LẠI 12,5 → 1,8 M/S TRONG 80 GIÂY';
    if (s < RDV.sStop) return 'TIẾN LÊN TỪ BÊN DƯỚI, NỀN LÀ CÁC VÌ SAO';
    if (s < RDV.sStop + 100) return '5:55: ĐỨNG YÊN NGAY DƯỚI GEMINI 7, CÁCH 37 M · LẦN ĐẦU HAI TÀU GẶP NHAU';
    if (s < RDV.sClose - 40) return 'BAY KÈM 5 GIỜ 19 PHÚT · KHÔNG GHÉP NỐI: TÀU KHÔNG CÓ CỔNG';
    return 'GẦN NHẤT CHỈ 30 CM · CẢ CUỘC ĐUỔI TỐN 51 KG NHIÊN LIỆU';
  }
  const t = m.t;
  if (t < -3) return 'SCHIRRA VÀ STAFFORD NẰM TRONG TÀU · GIÀN DỰNG ĐÃ HẠ XUỐNG';
  if (t < 0) return 'HAI CHẤT TỰ BỐC CHÁY KHI GẶP NHAU: KHÔNG CẦN BỘ ĐÁNH LỬA';
  if (t < 4) return 'RỜI BỆ 08:37:26 GIỜ FLORIDA · 3 NGÀY SAU LẦN TẮT MÁY';
  if (t < P.tRoll1) return 'XOAY VỀ HƯỚNG BAY ĐỂ ĐUỔI THEO MẶT PHẲNG QUỸ ĐẠO CỦA GEMINI 7';
  if (t < MARKS.maxq.t - 12) return 'NGHIÊNG DẦN RA ĐẠI TÂY DƯƠNG';
  if (t < MARKS.maxq.t + 15) return 'QUA VÙNG ÁP SUẤT ĐỘNG LỚN NHẤT';
  if (t < P.beco - 0.6) return 'TẦNG 1 CHÁY TỚI CẠN · GIA TỐC TĂNG DẦN TỚI GẦN 6 g';
  if (t < P.beco + 3) return '“BẮN TRONG LỖ”: TẦNG 2 CHÂM LỬA KHI CÒN DÍNH · LỬA PHỤT RA LỖ GIÀN NỐI';
  if (t < P.seco - 25) return 'MỘT ĐỘNG CƠ LR91 · MẶT ĐẤT LÁI BẰNG SÓNG VÔ TUYẾN';
  if (t < P.seco) return 'GIA TỐC LÊN GẦN 7 g KHI BÌNH GẦN CẠN';
  if (t < P.tSep) return 'GIÂY 338,7: TẮT MÁY Ở 161 KM · VÀO QUỸ ĐẠO';
  return 'TÀU TÁCH KHỎI TẦNG 2 · QUỸ ĐẠO 161 × 259 KM, SAU GEMINI 7 GẦN 2.000 KM';
}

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
  add(`<div style="position:absolute;left:0;top:0;width:1600px;height:150px;background:linear-gradient(rgba(5,9,16,.7),rgba(5,9,16,.35) 60%,rgba(5,9,16,0))"></div>`);
  add(`<div style="position:absolute;left:0;top:850px;width:1600px;height:50px;background:linear-gradient(rgba(5,9,16,0),rgba(5,9,16,.55))"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:24px;top:14px" width="40" height="60" viewBox="0 0 40 60"><path d="M20 2v14" stroke="#fff" stroke-width="2"/><path d="M15 16h10l2 10H13z" fill="#fff"/><path d="M13 26h14l7 24H6z" fill="#fff"/><path d="M6 50h28v3H6z" fill="#fff" opacity=".8"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:66px;top:34px;color:#fff;font-size:12.5px;font-weight:700;letter-spacing:2px">GEMINI</div>`);
  add(`<div class="sm hd" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÊN LỬA</div>`);
  add(`<div class="hd" style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Gemini 6A · Titan II <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#d3dbe2">MỸ · CAPE KENNEDY · 15/12/1965, 08:37 GIỜ FLORIDA (20:37 HÀ NỘI) · LẦN ĐẦU HAI TÀU GẶP NHAU TRÊN QUỸ ĐẠO</div>`);
  add(`<div class="sm hd" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1376px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">33 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm hd" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">CAO<br>≈155 TẤN<br>LÚC PHÓNG</div>`);
  {
    let h = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) h += `<path d="M${c * 25.5 + 4} ${r * 25.5}v8M${c * 25.5} ${r * 25.5 + 4}h8" stroke="${C.or}" stroke-width="1.1" opacity=".6"/>`;
    add(`<svg style="position:absolute;left:808px;top:80px" width="300" height="64">${h}</svg>`);
  }

  // ------------------------------------------------------------ 01 clock, phase, diagram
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
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.4px;line-height:1.48;color:#4b555e"></div>`);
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
    let x = 1330;
    for (const k of SEQS) {
      btn[k] = add(`<div class="bt" style="left:${x}px;top:384px;width:${SEQ_W[k]}px;height:24px;padding:0;border:none;background:transparent">${SEQ_LABEL[k]}</div>`);
      x += SEQ_W[k];
    }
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

  // ------------------------------------------------------------ footer
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.6px;color:#c3ccd4">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: NASA SP-121 (1966), SP-4203, MCDONNELL SEDR 300, IBM GT-6A · ĐƯỜNG BAY: MÔ HÌNH, KHỚP CÁC MỐC ĐÃ CÔNG BỐ</div>`);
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
  const txt = (x, y, s, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.size ?? 6.8}" fill="${o.fill ?? C.mute}" font-family="JetBrains Mono"${o.bold ? ' font-weight="700"' : ''}${o.end ? ' text-anchor="end"' : ''}>${s}</text>`;

  // ------------------------------------------------------------ 01 diagrams
  // climb: altitude over the ground to scale up to SECO (x 0..1,000 km, y 0..180 km, vertical stretched ~3x)
  const DG = {x0: 18, x1: 248, y0: 150, y1: 18};
  const climbDia = (() => {
    const X = 1000e3, Hm = 180e3;
    const px = (x) => DG.x0 + (x / X) * (DG.x1 - DG.x0);
    const py = (h) => DG.y0 - (h / Hm) * (DG.y0 - DG.y1);
    let b = `<line x1="${DG.x0}" x2="${DG.x1}" y1="${DG.y0}" y2="${DG.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const h of [50, 100, 150]) b += `<line x1="${DG.x0}" x2="${DG.x1}" y1="${py(h * 1000).toFixed(1)}" y2="${py(h * 1000).toFixed(1)}" stroke="${C.line}"/>` + txt(DG.x1 - 34, py(h * 1000) - 2, `${h} KM`, {size: 6.5});
    for (const x of [0, 250, 500, 750]) b += txt(px(x * 1000) - 6, DG.y0 + 10, `${x}`, {size: 6.5});
    let d = '';
    for (const r of ROWS) if (r[0] <= P.seco && Math.round(r[0] * 10) % 20 === 0) d += `${d ? 'L' : 'M'}${px(r[1]).toFixed(1)} ${py(r[2]).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${C.or}" stroke-width="2"/>`;
    const mk = (t, s3, dx, dy) => {
      const f = stateAt(t);
      return `<circle cx="${px(f.x).toFixed(1)}" cy="${py(f.h).toFixed(1)}" r="2" fill="${C.ink}"/>` + txt(px(f.x) + dx, py(f.h) + dy, s3);
    };
    b += mk(P.beco, `TÁCH TẦNG ${vn(MARKS.beco.h / 1000, 0)} KM`, 5, 8);
    b += mk(P.seco - 0.1, 'TẮT MÁY 161 KM', -60, -6);
    b += txt(0, 174, 'ĐỘ CAO THEO QUÃNG ĐƯỜNG (KM) · CHIỀU ĐỨNG PHÓNG ~3× · MÔ HÌNH', {size: 6.5});
    return {b, at: (f) => [px(f.x), py(f.h)]};
  })();
  // rendezvous: Gemini 7 at the top, Gemini 6A below on the radial, the range on a log scale (1 km .. 0.3 m)
  const rdvDia = (() => {
    const cx = 127, yT = 22, yB = 150;
    const py = (r) => yT + ((Math.log10(Math.max(0.3, r)) - Math.log10(0.3)) / (Math.log10(2000) - Math.log10(0.3))) * (yB - yT);
    let b = `<line x1="${cx}" x2="${cx}" y1="${yT}" y2="${yB}" stroke="${C.faint}" stroke-width="1"/>`;
    for (const [r, n] of [[1000, '1 KM'], [100, '100 M'], [37, '37 M'], [10, '10 M'], [1, '1 M']]) b += `<line x1="${cx - 30}" x2="${cx + 30}" y1="${py(r).toFixed(1)}" y2="${py(r).toFixed(1)}" stroke="${C.line}"/>` + txt(cx + 36, py(r) + 3, n, {size: 6.8});
    b += `<rect x="${cx - 5}" y="${yT - 14}" width="10" height="12" fill="${C.ink}"/>` + txt(cx - 74, yT - 5, 'GEMINI 7', {bold: true, fill: C.ink});
    b += txt(cx - 120, yB + 14, 'KHOẢNG CÁCH (THANG LOG) · GEMINI 6A Ở NGAY BÊN DƯỚI', {size: 6.5});
    b += txt(cx - 120, yB + 26, `${'TRÁI ĐẤT ↓'} · CÁCH MẶT ĐẤT ≈300 KM`, {size: 6.5});
    return {b, at: (r) => [cx, py(r)]};
  })();
  // 12 Dec: the thrust trace (77 % at ~1.1 s, the cut at 1.2 s)
  const abortDia = (() => {
    const px = (t) => DG.x0 + ((t - ABORT_RANGE[0]) / (ABORT_RANGE[1] - ABORT_RANGE[0])) * (DG.x1 - DG.x0);
    const py = (k) => DG.y0 - k * (DG.y0 - DG.y1);
    let b = `<line x1="${DG.x0}" x2="${DG.x1}" y1="${DG.y0}" y2="${DG.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    b += `<line x1="${DG.x0}" x2="${DG.x1}" y1="${py(1).toFixed(1)}" y2="${py(1).toFixed(1)}" stroke="${C.line}"/>` + txt(DG.x0 + 2, py(1) - 3, '100 % · ĐỦ LỰC RỜI BỆ', {size: 6.5});
    b += `<line x1="${DG.x0}" x2="${DG.x1}" y1="${py(0.77).toFixed(1)}" y2="${py(0.77).toFixed(1)}" stroke="${C.line}" stroke-dasharray="2 2"/>` + txt(DG.x1 - 28, py(0.77) - 3, '77 %', {size: 6.5});
    let d = '';
    for (let t = ABORT_RANGE[0]; t <= ABORT_RANGE[1]; t += 0.02) d += `${d ? 'L' : 'M'}${px(t).toFixed(1)} ${py(abortAt(t).k1).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${C.or}" stroke-width="2"/>`;
    b += `<line x1="${px(1.2).toFixed(1)}" x2="${px(1.2).toFixed(1)}" y1="${DG.y1}" y2="${DG.y0}" stroke="${C.ink}" stroke-dasharray="2 2"/>` + txt(px(1.2) + 4, DG.y1 + 30, '1,2 S: MDS TẮT MÁY', {fill: C.ink, bold: true});
    for (const t of [0, 2, 4, 6]) b += txt(px(t) - 3, DG.y0 + 10, `${t}`, {size: 6.5});
    b += txt(0, 174, 'LỰC ĐẨY TẦNG 1 THEO GIÂY TỪ LÚC CHÂM LỬA · 12/12/1965', {size: 6.5});
    return {b, at: (m) => [px(Math.max(ABORT_RANGE[0], Math.min(ABORT_RANGE[1], m.t))), py(abortAt(m.t).k1)]};
  })();

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const vChart = (() => {
    const px = (t) => PC.x0 + (Math.max(0, t) / CLIMB_RANGE[1]) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (v / 8000) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [2, 4, 6, 8]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v * 1000).toFixed(1)}" y2="${py(v * 1000).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(v * 1000) + 3, `${v}`, {size: 7.5});
    for (const t of [0, 100, 200, 300]) b += txt(px(t) - 6, PC.y0 + 12, `${t} s`, {size: 7.5});
    let d = '';
    for (const r of ROWS) if (r[0] <= CLIMB_RANGE[1] && Math.round(r[0] * 10) % 20 === 0) d += `${d ? 'L' : 'M'}${px(r[0]).toFixed(1)} ${py(r[4]).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (m) => Math.max(0, Math.min(CLIMB_RANGE[1], m.t)), y: (m) => m.f.vi};
  })();
  const rChart = (() => {
    const px = (s) => PC.x0 + ((s - RDV_RANGE[0]) / (RDV_RANGE[1] - RDV_RANGE[0])) * (PC.x1 - PC.x0);
    const ly = (r) => (Math.log10(Math.max(0.3, r)) - Math.log10(0.3)) / (Math.log10(3000) - Math.log10(0.3));
    const py = (r) => PC.y0 - ly(r) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const [r, n] of [[1000, '1 km'], [100, '100'], [10, '10'], [1, '1']]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(r).toFixed(1)}" y2="${py(r).toFixed(1)}" stroke="${C.line}"/>` + txt(0, py(r) + 3, n, {size: 7.5});
    for (const [s, n] of [[RDV.s0, '5:48'], [RDV.sStop, '5:55'], [RDV.sClose, '5:59']]) b += txt(px(s) - 8, PC.y0 + 12, n, {size: 7.5});
    let d = '';
    for (let s = RDV_RANGE[0]; s <= RDV_RANGE[1]; s += 10) d += `${d ? 'L' : 'M'}${px(s).toFixed(1)} ${py(rangeAt(s).r).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (m) => Math.max(RDV_RANGE[0], Math.min(RDV_RANGE[1], m.s)), y: (m) => m.r.r};
  })();
  const aChart = (() => {
    const px = (t) => PC.x0 + ((t - ABORT_RANGE[0]) / (ABORT_RANGE[1] - ABORT_RANGE[0])) * (PC.x1 - PC.x0);
    const py = (F) => PC.y0 - (F / 200) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [100, 155, 200]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${v === 155 ? C.mute : C.line}" ${v === 155 ? 'stroke-dasharray="2 2"' : ''}/>` + txt(0, py(v) + 3, `${v}`, {size: 7.5});
    let d = '';
    for (let t = ABORT_RANGE[0]; t <= ABORT_RANGE[1]; t += 0.02) d += `${d ? 'L' : 'M'}${px(t).toFixed(1)} ${py((abortAt(t).k1 * P.s1.Fsl) / 9806.65).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, x: (m) => Math.max(ABORT_RANGE[0], Math.min(ABORT_RANGE[1], m.t)), y: (m) => (m.f.k1 * P.s1.Fsl) / 9806.65};
  })();
  const CHARTS = {abort: [aChart, 'LỰC ĐẨY · TẤN (NÉT ĐỨT: TRỌNG LƯỢNG 155 T)'], climb: [vChart, 'VẬN TỐC SO VỚI TÂM TRÁI ĐẤT · KM/S'], rdv: [rChart, 'KHOẢNG CÁCH TỚI GEMINI 7 · M (THANG LOG)']};

  // ------------------------------------------------------------ timeline ticks per sequence
  const tickSet = (list, R) => {
    let h = '';
    const rowEnd = [-1e9, -1e9];
    for (const [v, n] of list) {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      const w = n.length * 5.2;
      const a = Math.min(Math.max(x - w / 2, TL.x - 6), TL.x + TL.w - w);
      const r = rowEnd.findIndex((end) => a > end + 6);
      if (r < 0) continue;
      rowEnd[r] = a + w;
      h += `<div class="sm" style="position:absolute;left:${a}px;top:${r ? 802 : 790}px;font-size:7.4px;letter-spacing:.5px">${n}</div>`;
    }
    return h;
  };
  const TICKS = {
    abort: tickSet([[0, 'CHÂM LỬA'], [1.2, 'MDS TẮT MÁY']], ABORT_RANGE),
    climb: tickSet([[-3, 'CHÂM LỬA'], [0, 'RỜI BỆ'], [MARKS.maxq.t, 'MAX Q'], [P.beco, 'TÁCH TẦNG'], [P.seco, 'TẮT MÁY'], [P.tSep, 'TÀU TÁCH']], CLIMB_RANGE),
    rdv: tickSet([[RDV.sunrise, 'BÌNH MINH'], [RDV.s0, 'HÃM'], [RDV.sStop, '37 M'], [RDV.sClose, '30 CM']], RDV_RANGE),
  };
  let tickMode = '';
  const keyOf = (m) => (m.mode === 'rdv' ? m.s : m.t);
  const xOf = (seq, v) => {
    const R = RANGES[seq];
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => {
    const R = RANGES[seq];
    return R[0] + k * (R[1] - R[0]);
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
      const m = s.mission;
      const seq = m.mode;
      const f = m.f;
      // 01
      if (seq === 'rdv') {
        date.textContent = `GET ${getClock(m.s)}`;
        clock.textContent = `FLORIDA ${wall(T0 + m.s, -5)} · HÀ NỘI ${wall(T0 + m.s, 7)}`;
      } else if (seq === 'abort') {
        date.textContent = `12/12 · ${xClock(m.t)}`;
        clock.textContent = `FLORIDA ${wall(T0_ABORT + m.t, -5)} · HÀ NỘI ${wall(T0_ABORT + m.t, 7)}`;
      } else {
        date.textContent = xClock(m.t);
        clock.textContent = `FLORIDA ${wall(T0 + m.t, -5)} · HÀ NỘI ${wall(T0 + m.t, 7)}`;
      }
      phase.textContent = phaseText(m);
      {
        let h;
        if (seq === 'rdv') {
          const [x, y] = rdvDia.at(m.r.r);
          h = rdvDia.b + `<rect x="${x - 5}" y="${y.toFixed(1)}" width="10" height="12" fill="${C.or}"/>` + txt(x - 74, y + 9, 'GEMINI 6A', {bold: true, fill: C.or}) + txt(x + 36, y + 9, m.r.r < 1 ? `${vn(m.r.r * 100, 0)} CM` : `${vn(m.r.r, 0)} M`, {bold: true, fill: C.or, size: 8});
        } else if (seq === 'abort') {
          const [x, y] = abortDia.at(m);
          h = abortDia.b + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        } else {
          const [x, y] = climbDia.at(f);
          h = climbDia.b + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        }
        dia.innerHTML = h;
      }
      // 02
      let rows;
      if (seq === 'rdv') {
        tag02.innerHTML = 'HAI CON TÀU<span class="tag">NỘI SUY GIỮA MỐC</span>';
        rows = [
          ['KHOẢNG CÁCH', Math.log10(Math.max(1, m.r.r)) / 3, m.r.r < 1 ? `${vn(m.r.r * 100, 0)} cm` : `${vn(m.r.r, 0)} m`],
          ['TIẾN LẠI', m.r.v / 13, `${vn(m.r.v, 1)} m/s`],
          ['ĐỘ CAO', 300 / 320, '≈300 km'],
          ['VẬN TỐC', 7.73 / 8, '7,73 km/s'],
          ['MẶT TRỜI', Math.max(0, m.sunEl) / 45, `${vn(m.sunEl, 0)}°`],
          ['OAMS CÒN', 0.62, '62 %'],
        ];
      } else if (seq === 'abort') {
        tag02.innerHTML = 'TÊN LỬA · 12/12<span class="tag">TRÊN BỆ</span>';
        const F = (f.k1 * P.s1.Fsl) / 9806.65;
        rows = [
          ['LỰC ĐẨY', f.k1, `${vn(F, 0)} tấn`],
          ['SO VỚI TRỌNG LƯỢNG', F / 155, `${vn(F / 154.5, 2)}`],
          ['BU LÔNG GIỮ', 1, 'CHƯA NỔ'],
          ['PHÍCH ĐUÔI', f.plug ? 1 : 0, f.plug ? 'TUỘT RA' : 'CẮM'],
          ['ĐỘ CAO', 0, '0 m'],
          ['GHẾ PHÓNG', 0, 'KHÔNG KÉO'],
        ];
      } else {
        tag02.innerHTML = f.sepT > 0 ? 'CON TÀU<span class="tag">ĐƯỜNG BAY: MÔ HÌNH</span>' : 'TÊN LỬA<span class="tag">ĐƯỜNG BAY: MÔ HÌNH</span>';
        rows = [
          ['LỰC ĐẨY', f.F / 2.2e6, f.F > 100 ? `${vn(f.F / 9806.65, 1)} tấn` : '—'],
          ['VẬN TỐC', f.vi / 8000, f.v < 1 ? '0 m/s' : f.mach > 0.2 && f.h < 40000 ? `${vn(f.v, 0)} m/s · M${vn(f.mach, 1)}` : `${vn(f.vi, 0)} m/s`],
          ['ĐỘ CAO', f.h / 170000, f.h < 1000 ? `${vn(f.h, 0)} m` : `${vn(f.h / 1000, 1)} km`],
          ['GIA TỐC', f.acc / 8, f.lifted ? `${vn(f.acc, 1)} g` : '1,0 g'],
          ['KHỐI LƯỢNG', f.m / P.m0, `${vn(f.m / 1000, 1)} t`],
          [f.t < P.beco ? 'NHIÊN LIỆU T1' : 'NHIÊN LIỆU T2', f.t < P.beco ? f.fill1 : f.fill2, `${vn((f.t < P.beco ? f.fill1 : f.fill2) * 100, 0)} %`],
        ];
      }
      {
        const [ch, title] = CHARTS[seq];
        chartT.textContent = title;
        const mx = ch.px(ch.x(m));
        const my = ch.py(ch.y(m));
        chart.innerHTML = ch.base + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${Math.max(PC.y1, my).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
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
        const on = seq === k;
        btn[k].style.background = on ? C.or : 'transparent';
        btn[k].style.color = on ? '#fff' : '#7d8892';
        btn[k].style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      // 08
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      if (tickMode !== seq) {
        tickMode = seq;
        ticks.innerHTML = TICKS[seq];
      }
      const k = xOf(seq, keyOf(m));
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = seq === 'rdv' ? `ĐUỔI KỊP GEMINI 7 · GET ${getClock(m.s)}` : seq === 'abort' ? `12/12/1965 · TẮT MÁY TRÊN BỆ · ${xClock(m.t)}` : `15/12/1965 · RỜI BỆ → QUỸ ĐẠO · ${xClock(m.t)}`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      // labels
      let lh = '';
      let chh = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const ex = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        chh += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = chh;
      pointer(s.cursor ?? {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0});
    },
    pointer,
  };
}
