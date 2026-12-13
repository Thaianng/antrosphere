// Luna 16 as a page you drive: the film's craft and console in real time. Four sequences (the night landing on
// 20/9/1970; the drill and the core into the capsule; the lift-off on 21/9; the capsule's return on 24/9); play pauses, the
// timeline scrubs, TỐC ĐỘ sets the pace; four part buttons isolate a part in the studio and fly the camera to it, four
// studio views, three display toggles (labels, section, orbit), a drag orbit and a wheel zoom. Left alone it
// plays the film's script as an auto tour; a click, drag, wheel or key hands control over, 25 s of quiet hands it back.
import {warmComposer} from 'teardown-kit/warm.js';
import {createConsole, DISPLAY, PARTS, RANGES, SEQS, VIEWS} from './console.js';
import {camAt, camBlend, captionAt, craftState, displayAt, DURATION, focusAt, makeConsoleFrame, missionAt, missionGeom, rateAt, resolveCam, SEQ, seqAt, SPACE_VIEWS, tauOf, viewAt, VIEW_FN} from './film.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createStage} from './stage.js';
import {CHUTE, T as MT} from './mission.js';
import DAY_2K from './earth-june-2k.js';
import * as THREE from 'three';

const FREE = {};

const W = 1600;
const H = 900;
const IDLE = 25;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const SPEED = [0.25, 3];
const speedK = (v) => (v - SPEED[0]) / (SPEED[1] - SPEED[0]);

const CSS = `
html,body{background:#e7eaec;overflow:hidden}
#app{position:fixed!important;inset:auto!important;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0}
#gl{touch-action:none;cursor:grab}
#gl.drag{cursor:grabbing}
.bt{pointer-events:auto;cursor:pointer}
.bt:hover{filter:brightness(.96)}
.hit{position:absolute;pointer-events:auto;cursor:ew-resize}
.tourchip{position:absolute;left:800px;top:150px;transform:translateX(-50%);display:flex;align-items:center;gap:7px;height:22px;padding:0 11px;border:1px solid #dfe4e8;border-radius:4px;background:rgba(250,251,252,.95);color:#1f2428;font:700 9px 'JetBrains Mono',monospace;letter-spacing:1.1px;white-space:nowrap;cursor:pointer;pointer-events:auto}
.tourchip i{display:block;width:6px;height:6px;border-radius:50%;background:#e3562a}
.tourchip.on i{animation:blink 1.2s steps(2) infinite}
@keyframes blink{50%{opacity:.15}}
.turn{position:fixed;left:0;right:0;bottom:18px;text-align:center;font:600 12px/1.4 'JetBrains Mono',monospace;letter-spacing:1px;color:#86909a;text-transform:uppercase;display:none}
@media (orientation:portrait) and (max-width:820px){.turn{display:block}}
`;

/** the space view that fits a sequence's clock (the live page picks it as the clock runs) */
const seqView = (seq, c) => {
  if (seq === 'desc') return c < MT.pdi + 700 ? 'descHigh' : c < MT.pdi + 812 ? 'hover' : 'touch';
  if (seq === 'work') return c < MT.drill0 - 60 ? 'siteWide' : c < MT.drill1 + 600 ? 'drillCut' : c < MT.seal ? 'scoop' : 'jinchan';
  if (seq === 'lift') return c < MT.lift + 6 ? 'liftPad' : 'liftFollow';
  if (seq === 'dock') return c < MT.dock + MT.claws ? 'dockClose' : c < MT.moved + 30 ? 'dockClaws' : 'dockDrop';
  return c < MT.entry - 60 ? 'sepView' : c < CHUTE.drogue ? 'entryView' : 'chuteView';
};
void tauOf;
// views reached by a cut (the camera does not glide into them)
const CUTV = new Set(['hover', 'touch', 'drillCut', 'jinchan', 'dockClaws', 'sepView', 'entryView', 'chuteView']);

export async function runLive() {
  await installFonts();
  const top = Number(document.body.dataset.top || 0);
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  document.title = 'Hằng Nga 6 (2024) · Mổ xẻ tàu vũ trụ · Một Chút Vũ Trụ';
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);
  const st = createStage({canvas, dayUrl: DAY_2K});
  const ui = createConsole(app);
  const noCursor = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
  const frameConsole = makeConsoleFrame(ui, st);

  const TIERS = [
    {samples: 8, ao: true, shadow: 4096, pr: 2},
    {samples: 4, ao: false, shadow: 2048, pr: 1.5},
    {samples: 2, ao: false, shadow: 1024, pr: 1},
  ];
  const light = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
  let tier = light ? 2 : 0;
  let scale = 1;
  const fit = () => {
    const h = innerHeight - top;
    scale = Math.min(innerWidth / W, h / H);
    app.style.transform = `translate(${(innerWidth - W * scale) / 2}px, ${top + (h - H * scale) / 2}px) scale(${scale})`;
    st.resize(W, H, clamp((devicePixelRatio || 1) * scale, 0.75, TIERS[tier].pr));
  };
  const applyTier = () => {
    const {pr, ...q} = TIERS[tier];
    void pr;
    st.setQuality(q);
    fit();
  };
  applyTier();
  addEventListener('resize', fit);
  const toStage = (cx, cy) => {
    const r = app.getBoundingClientRect();
    return [(cx - r.left) / scale, (cy - r.top) / scale];
  };
  const tourChip = document.createElement('div');
  tourChip.className = 'tourchip';
  ui.root.appendChild(tourChip);
  const note = document.createElement('div');
  note.className = 'turn';
  note.textContent = 'Xoay ngang điện thoại để xem đủ bảng điều khiển';
  document.body.appendChild(note);

  // ------------------------------------------------------------ state
  let T = 0;
  let seq = 'desc';
  let tau = 0;
  let cOverride = null;
  let speed = 1;
  let paused = false;
  let view = 'descHigh';
  let viewAt0 = 0;
  let studio = false; // the user picked a studio view or a part
  let focus = null;
  let focusPrev = null;
  let focusT = -9;
  const disp = Object.fromEntries(DISPLAY.map((k) => [k, {on: 0, t: -9}]));
  const off = {az: 0, el: 0, k: 1};
  let cam = null;
  let ring = {t: -9, x: 0, y: 0};
  const eased = (k, dur = 0.7) => {
    const d = disp[k];
    const x = ss(d.t, d.t + dur, T);
    return d.on ? x : 1 - x;
  };
  const pulse = (k) => (ring = {t: T, x: ui.spots[k][0], y: ui.spots[k][1]});
  const setFocus = (f) => {
    if (f === focus) return;
    focusPrev = focus;
    focus = f;
    focusT = T;
  };
  const curC = () => (cOverride !== null ? cOverride : SEQ[seq].m(tau));

  const AP = {on: true, t0: 0, loop: 0};
  let lastInput = 0;
  const startTour = () => {
    AP.on = true;
    AP.t0 = T;
    AP.loop = 0;
    paused = false;
    speed = 1;
    cOverride = null;
    Object.assign(off, {az: 0, el: 0, k: 1});
  };
  const takeOver = () => {
    lastInput = T;
    if (!AP.on) return;
    AP.on = false;
    const cyc = (T - AP.t0) % DURATION;
    const [t0, v] = viewAt(cyc);
    view = v;
    studio = !SPACE_VIEWS.has(v);
    viewAt0 = T - (cyc - t0);
  };
  tourChip.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    lastInput = T;
    if (AP.on) takeOver();
    else startTour();
  });
  addEventListener('pointerdown', (e) => {
    if (e.target !== tourChip) takeOver();
  });
  const syncTour = (cyc) => {
    const want = displayAt(cyc);
    for (const k of DISPLAY) {
      if (disp[k].on !== want[k]) {
        disp[k].on = want[k];
        disp[k].t = T;
      }
    }
    setFocus(focusAt(cyc)[0]);
  };

  const goView = (v) => {
    view = v;
    viewAt0 = T;
    Object.assign(off, {az: 0, el: 0, k: 1});
  };
  for (const s of SEQS)
    ui.btn[`seq:${s}`].addEventListener('click', () => {
      takeOver();
      pulse(`seq:${s}`);
      seq = s;
      tau = 0;
      cOverride = null;
      paused = false;
      studio = false;
      setFocus(null);
      goView(seqView(s, SEQ[s].m(0)));
    });
  for (const v of VIEWS)
    ui.btn[v].addEventListener('click', () => {
      takeOver();
      pulse(v);
      studio = true;
      goView(v);
    });
  for (const p of PARTS)
    ui.btn[p].addEventListener('click', () => {
      takeOver();
      pulse(p);
      studio = true;
      if (focus === p) {
        setFocus(null);
        goView('hero');
      } else {
        setFocus(p);
        goView(p);
      }
    });
  for (const k of DISPLAY)
    ui.btn[k].addEventListener('click', () => {
      takeOver();
      pulse(k);
      disp[k].on = disp[k].on ? 0 : 1;
      disp[k].t = T;
      // the section in space only at the drill and the transfer; elsewhere it takes the page to the studio
      if (k === 'section' && disp[k].on && !studio && view !== 'drillCut' && view !== 'dockClaws') {
        studio = true;
        goView('hero');
      }
    });
  ui.btn.play.addEventListener('click', () => {
    takeOver();
    pulse('play');
    if (paused && cOverride !== null) {
      tau = tauOf(seq, cOverride);
      cOverride = null;
    } else if (tau >= SEQ[seq].dur - 1e-3) tau = 0;
    paused = !paused;
  });
  const slider = (x0, w, y, apply) => {
    const d = document.createElement('div');
    d.className = 'hit';
    Object.assign(d.style, {left: `${x0 - 8}px`, top: `${y - 11}px`, width: `${w + 16}px`, height: '22px'});
    const move = (e) => {
      const [x] = toStage(e.clientX, e.clientY);
      apply(clamp((x - x0) / w, 0, 1));
      lastInput = T;
    };
    d.addEventListener('pointerdown', (e) => {
      takeOver();
      d.setPointerCapture(e.pointerId);
      const up = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      move(e);
    });
    ui.root.appendChild(d);
  };
  slider(ui.TL.x, ui.TL.w, 821, (k) => {
    paused = true;
    const R = RANGES[seq];
    cOverride = R[0] + k * (R[1] - R[0]);
  });
  slider(ui.SP.x, ui.SP.w, 824, (k) => (speed = SPEED[0] + k * (SPEED[1] - SPEED[0])));
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    const v = VIEWS[Number(key) - 1];
    const k = {l: 'labels', s: 'section', o: 'orbit'}[key];
    if (v) ui.btn[v]?.click();
    else if (k) ui.btn[k]?.click();
    else if (key === ' ') ui.btn.play?.click();
    else if (key === 'h') ui.btn['seq:desc']?.click();
    else if (key === 'k') ui.btn['seq:work']?.click();
    else if (key === 'c') ui.btn['seq:lift']?.click();
    else if (key === 'g') ui.btn['seq:dock']?.click();
    else if (key === 'v') ui.btn['seq:home']?.click();
    else return;
    e.preventDefault();
  });
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = {x: e.clientX, y: e.clientY};
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    off.az -= ((e.clientX - drag.x) / scale) * 0.3;
    off.el = clamp(off.el + ((e.clientY - drag.y) / scale) * 0.2, -60, 70);
    drag = {x: e.clientX, y: e.clientY};
    lastInput = T;
  });
  const endDrag = () => {
    drag = null;
    canvas.classList.remove('drag');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      takeOver();
      off.k = clamp(off.k * Math.exp(e.deltaY * 0.0012), 0.3, 3);
    },
    {passive: false},
  );

  startTour();
  let last = performance.now();
  const perf = {n: 0, sum: 0, slow: 0, age: 0};
  let lastKind = '';
  const frame = (now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    T += dt;
    if (tier < TIERS.length - 1) {
      perf.age += dt;
      if (perf.age > 0.6) {
        perf.sum += Math.min(dt, 0.034); // a one-off stall (a shader, an upload) is not a slow GPU: count it as two frames at most
        perf.n++;
        if (perf.sum >= 0.5 && perf.n >= 6) {
          perf.slow = perf.sum / perf.n > 0.022 ? perf.slow + 1 : 0;
          perf.sum = 0;
          perf.n = 0;
          if (perf.slow >= (perf.age < 6 ? 1 : 2)) {
            tier++;
            applyTier();
            Object.assign(perf, {age: 0, slow: 0});
          }
        }
      }
    }
    let tgt;
    let since;
    if (AP.on) {
      const c = T - AP.t0;
      const cyc = c % DURATION;
      const s = seqAt(cyc);
      seq = s.seq;
      tau = s.tau;
      syncTour(cyc);
      tgt = camAt(cyc, displayAt(cyc).orbit, missionGeom(seq, missionAt(seq, SEQ[seq].m(tau))));
      const [t0, v] = viewAt(cyc);
      view = v;
      since = cyc - t0;
    } else {
      if (T - lastInput > IDLE) startTour();
      if (!paused && cOverride === null) tau = Math.min(SEQ[seq].dur, tau + dt * speed);
      if (!studio) {
        const want = seqView(seq, curC());
        if (want !== view) goView(want);
      }
      since = T - viewAt0;
      const m0 = missionGeom(seq, missionAt(seq, curC()));
      tgt = FREE[view] ? {free: view, u: since} : {...VIEW_FN[view](since, m0)};
      if (!tgt.free) {
        tgt.az += off.az + (disp.orbit.on ? 12 * (T - disp.orbit.t) : 0);
        tgt.el = clamp(tgt.el + off.el, -80, 85);
        tgt.d *= off.k;
      }
    }
    const c = curC();
    const mx = missionAt(seq, c);
    const g = missionGeom(seq, mx);
    g.x = mx;
    // the camera chases its target (degrees, log distance); a change of kind (studio / planet-relative / local / free) cuts
    const kind = tgt.free ? `free:${tgt.free}` : `${SPACE_VIEWS.has(view) ? 's' : 'st'}:${seq}:${CUTV.has(view) ? view : ''}`;
    if (!cam || kind !== lastKind || tgt.free) cam = {...tgt};
    else {
      const k = 1 - Math.exp(-dt / (AP.on ? 0.18 : 0.45));
      const nc = camBlend(cam, tgt, k);
      nc.az = cam.az + wrap(tgt.az - cam.az) * k;
      cam = {...tgt, ...nc};
      // a moving craft: the aim point is never chased (the time-lapse moves it kilometres per second)
      if (SPACE_VIEWS.has(view)) Object.assign(cam, {tx: tgt.tx, ty: tgt.ty, tz: tgt.tz});
    }
    lastKind = kind;
    const fk = focus ? ss(focusT, focusT + 0.7, T) : 1 - ss(focusT, focusT + 0.7, T);
    // in space the section belongs to the drill view (the film's cut); in the studio it is the toggle
    const secK = AP.on || studio ? eased('section', 0.9) : view === 'drillCut' || (view === 'dockClaws' && disp.section.on) ? ss(Math.max(viewAt0, disp.section.t), Math.max(viewAt0, disp.section.t) + 0.9, T) : 0;
    const rate = AP.on ? rateAt(seq, tau) : (paused || cOverride !== null ? 0 : speed * rateAt(seq, tau));
    st.frame(craftState(seq, g, {T, section: secK, focus: focus || focusPrev, focusK: fk}, view, since, rate), resolveCam(cam));
    const display = Object.fromEntries(DISPLAY.map((q) => [q, disp[q].on]));
    const rk = Math.max(0, 1 - (T - ring.t) / 0.55);
    frameConsole({
      mission: g.x,
      seq,
      focus,
      view,
      display,
      labels: eased('labels', 0.5) * ss(1.1, 1.7, since),
      cursor: AP.on ? noCursor : {...noCursor, ring: rk, ringX: ring.x, ringY: ring.y},
      paused: AP.on ? false : paused || cOverride !== null,
      speed: AP.on ? 1 : speed,
      speedK: speedK(AP.on ? 1 : speed),
      geom: g,
      caption: AP.on ? captionAt((T - AP.t0) % DURATION) : null,
    });
    if (tourChip.classList.contains('on') !== AP.on || !tourChip.firstChild) {
      tourChip.classList.toggle('on', AP.on);
      tourChip.innerHTML = AP.on ? '<i></i>TỰ ĐỘNG THAM QUAN · BẤM ĐỂ TỰ ĐIỀU KHIỂN' : '▶ TIẾP TỤC THAM QUAN';
    }
    if (!window.SIM_SHOWN) {
      window.SIM_SHOWN = true;
      dispatchEvent(new Event('simframe'));
    }
    requestAnimationFrame(frame);
  };
  warmComposer(st.renderer, st.composer, st.scene, st.camera).then(() => requestAnimationFrame(frame));
  window.LIVE = {st, startTour, takeOver, get tier() {
    return tier;
  }, get T() {
    return T;
  }};
}
