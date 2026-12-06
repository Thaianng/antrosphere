// The N1 as a page you drive: the film's rocket, pad and console in real time. The four flight buttons (3L, 5L, 6L, 7L)
// put that rocket on Site 110 and play its flight from T-3 s to its end, each with its own camera; play pauses, the
// timeline scrubs the flight, TỐC ĐỘ sets the pace; six part buttons open the rocket in the studio and fly the camera to
// it, four views, four display toggles, an orbit you drag and a zoom on the wheel. Left alone it plays the film's script
// as an auto tour; a click, drag, wheel or key hands control over, 25 s of quiet hands it back.
import {warmComposer} from 'teardown-kit/warm.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS, SEQS, TL_RANGE, VIEWS} from './console.js';
import {camAt, camBlend, darkOf, displayAt, DURATION, focusAt, makeConsoleFrame, missionAt, rocketState, SEQ, seqAt, viewAt, VIEW_FN} from './film.js';
import {stateAt} from './flight.js';
import {createN1Stage} from './stage.js';

const W = 1600;
const H = 900;
const IDLE = 25;
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const SPEED = [0.25, 3];
const speedK = (v) => (v - SPEED[0]) / (SPEED[1] - SPEED[0]);
// each flight's own camera when its button is pressed
const FLIGHT_VIEW = {'7L': 'lift', '3L': 'tail3', '5L': 'pad5', '6L': 'roll6'};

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

export async function runLive() {
  await installFonts();
  const top = Number(document.body.dataset.top || 0);
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  document.title = 'N1 · LK · Mổ xẻ tên lửa · Một Chút Vũ Trụ';
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);
  const st = createN1Stage({canvas});
  const ui = createConsole(app, {});
  const frameConsole = makeConsoleFrame(ui, st);

  // ------------------------------------------------------------ quality tiers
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
  let fl = '7L';
  let tf = -8; // flight seconds of the rocket on screen
  let speed = 1;
  let paused = true;
  let view = 'hero';
  let viewAt0 = 0;
  let focus = null;
  let focusPrev = null;
  let focusT = -9;
  let legsOn = 0;
  let legsT = -9;
  const disp = Object.fromEntries(DISPLAY.map((k) => [k, {on: 0, t: -9}]));
  const off = {az: 0, el: 0, k: 1};
  let cam = {...VIEW_FN.pad(0, stateAt('7L', -8))};
  const eased = (k, dur = 0.7) => {
    const d = disp[k];
    const x = ss(d.t, d.t + dur, T);
    return d.on ? x : 1 - x;
  };
  let ring = {t: -9, x: 0, y: 0};
  const pulse = (k) => (ring = {t: T, x: ui.spots[k][0], y: ui.spots[k][1]});
  const setFocus = (f) => {
    if (f === focus) return;
    focusPrev = focus;
    focus = f;
    focusT = T;
    const legs = f === 'lk' ? 1 : 0;
    if (legs !== legsOn) {
      legsOn = legs;
      legsT = T;
    }
  };
  const end = () => TL_RANGE(fl)[1];

  // ------------------------------------------------------------ the tour
  const AP = {on: true, t0: 0};
  let lastInput = 0;
  let tourSeq = 'pad';
  const startTour = () => {
    AP.on = true;
    AP.t0 = T;
    speed = 1;
    Object.assign(off, {az: 0, el: 0, k: 1});
  };
  const takeOver = () => {
    lastInput = T;
    if (!AP.on) return;
    AP.on = false;
    const cyc = (T - AP.t0) % DURATION;
    const s = seqAt(cyc);
    fl = SEQ[s.seq].fl;
    tf = SEQ[s.seq].t(s.tau);
    paused = s.seq === 'pad' || s.seq === 'lk';
    const [t0, v] = viewAt(cyc);
    view = v;
    viewAt0 = T - (cyc - t0);
    // the film's display and part on the moment of the hand-over stay as they are
    const want = displayAt(cyc);
    for (const k of DISPLAY) disp[k] = {on: want[k], t: -9};
    focus = focusAt(cyc)[0];
    focusPrev = null;
    focusT = -9;
    legsOn = s.seq === 'lk' ? 1 : 0;
    legsT = -9;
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

  // ------------------------------------------------------------ controls
  const goView = (v) => {
    view = v;
    viewAt0 = T;
    Object.assign(off, {az: 0, el: 0, k: 1});
  };
  for (const s of SEQS)
    ui.btn[s].addEventListener('click', () => {
      takeOver();
      pulse(s);
      fl = s;
      tf = TL_RANGE(s)[0];
      paused = false;
      setFocus(null);
      for (const k of ['section', 'exploded']) if (disp[k].on) disp[k] = {on: 0, t: T};
      goView(FLIGHT_VIEW[s]);
    });
  for (const v of VIEWS)
    ui.btn[v].addEventListener('click', () => {
      takeOver();
      pulse(v);
      goView(v);
    });
  for (const p of PARTS)
    ui.btn[p].addEventListener('click', () => {
      takeOver();
      pulse(p);
      if (focus === p) {
        setFocus(null);
        goView('hero');
      } else {
        // a part is looked at on the pad, before the flight
        if (tf > -3) tf = -8;
        paused = true;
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
    });
  ui.btn.play.addEventListener('click', () => {
    takeOver();
    pulse('play');
    if (paused && tf >= end() - 1e-3) tf = TL_RANGE(fl)[0];
    if (paused && focus) {
      setFocus(null);
      goView(FLIGHT_VIEW[fl]);
    }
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
    const [a, b] = TL_RANGE(fl);
    tf = a + k * (b - a);
  });
  slider(ui.SP.x, ui.SP.w, 824, (k) => (speed = SPEED[0] + k * (SPEED[1] - SPEED[0])));
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    const v = {1: 'hero', 2: 'side', 3: 'base', 4: 'top'}[key];
    const k = {l: 'labels', s: 'section', e: 'exploded', o: 'orbit'}[key];
    if (v) ui.btn[v]?.click();
    else if (k) ui.btn[k]?.click();
    else if (key === ' ') ui.btn.play?.click();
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

  // ------------------------------------------------------------ the frame
  startTour();
  let last = performance.now();
  const perf = {n: 0, sum: 0, slow: 0, age: 0};
  let lastView = null;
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
    let x;
    let since;
    let rs;
    let cursor;
    if (AP.on) {
      const cyc = (T - AP.t0) % DURATION;
      const s = seqAt(cyc);
      tourSeq = s.seq;
      x = missionAt(s.seq, SEQ[s.seq].t(s.tau));
      const want = displayAt(cyc);
      for (const k of DISPLAY)
        if (disp[k].on !== want[k]) disp[k] = {on: want[k], t: T};
      setFocus(focusAt(cyc)[0]);
      const ex = eased('exploded', 0.9);
      tgt = camAt(cyc, x, ex, want.orbit);
      const [t0, v] = viewAt(cyc);
      view = v;
      since = cyc - t0;
      const studio = s.seq === 'lk' || (s.seq === 'pad' && cyc >= 3.0);
      const legs = s.seq === 'lk' ? ss(1.2, 4.2, s.tau) : 0;
      rs = {studio, legs};
      cursor = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
    } else {
      if (T - lastInput > IDLE) startTour();
      if (!paused) {
        tf = Math.min(end(), tf + dt * speed);
        if (tf >= end()) paused = true;
      }
      x = stateAt(fl, tf);
      since = T - viewAt0;
      tgt = VIEW_FN[view](since, x, eased('exploded', 0.9));
      if (!tgt.ground) {
        tgt.az = (tgt.az ?? 0) + off.az + (disp.orbit.on ? 12 * (T - disp.orbit.t) : 0);
        tgt.el = clamp((tgt.el ?? 0) + off.el, -80, 85);
        tgt.d *= off.k;
        if (tgt.roll === undefined) tgt.roll = 0;
      } else if (off.k !== 1) tgt.fov = clamp((tgt.fov ?? 30) * off.k, 1, 60);
      const legs = legsOn ? ss(legsT, legsT + 3, T) : 1 - ss(legsT, legsT + 1.5, T);
      rs = {studio: !!focus, legs};
      const rk = Math.max(0, 1 - (T - ring.t) / 0.55);
      cursor = {x: -99, y: -99, press: false, ring: rk, ringX: ring.x, ringY: ring.y};
    }
    // the camera chases its target; a cut (ground <-> orbit, or a new flight shot) jumps
    const kind = tgt.ground ? 'g' : tgt.body ? 'b' : 'o';
    const cut = kind !== (cam.ground ? 'g' : cam.body ? 'b' : 'o') || (AP.on && view !== lastView && /^(pad|ignite|lift|climb|chase|under|fail|sas|base3|tail3|pad5|roll6|lkHero)$/.test(view));
    lastView = view;
    if (cut || kind === 'g') cam = {...tgt};
    else {
      const k = 1 - Math.exp(-dt / (AP.on ? 0.18 : 0.45));
      const nc = camBlend(cam, tgt, k);
      nc.az = cam.az + wrap(tgt.az - cam.az) * k;
      cam = nc;
    }
    const fk = focus ? ss(focusT, focusT + 0.7, T) : 1 - ss(focusT, focusT + 0.7, T);
    const section = eased('section', 0.9);
    const explode = eased('exploded', 0.9);
    st.frame(rocketState(x, {clock: AP.on ? x.t : now / 1000, section, explode, focus: focus || focusPrev, focusK: fk, legs: rs.legs, studio: rs.studio}), {
      ...cam,
      az: (cam.az ?? 0) * D2R,
      el: (cam.el ?? 0) * D2R,
      roll: (cam.roll ?? 0) * D2R,
    });
    const display = Object.fromEntries(DISPLAY.map((q) => [q, disp[q].on]));
    const studioNow = rs.studio || section > 0.5 || explode > 0.5;
    frameConsole({
      flight: x,
      phase: x.phase,
      focus,
      view,
      display,
      section,
      labels: eased('labels', 0.5) * ss(1.1, 1.7, since),
      cursor,
      paused: AP.on ? false : paused,
      speed: AP.on ? 1 : speed,
      speedK: speedK(AP.on ? 1 : speed),
      dark: darkOf(x, studioNow),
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
  window.LIVE = {
    st,
    get cam() {
      return cam;
    },
    startTour,
    takeOver,
    get tier() {
      return tier;
    },
    get T() {
      return T;
    },
    get seq() {
      return tourSeq;
    },
    set: (f, t, v) => {
      takeOver();
      fl = f;
      tf = t;
      paused = true;
      if (v) goView(v);
    },
  };
}
