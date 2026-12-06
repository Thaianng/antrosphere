// Gemini 6A on Titan II as a page you drive: the film's rocket, pad, rendezvous and console in real time. The three
// sequence buttons play 12/12 (the 1.2 s shutdown on the pad), the climb to orbit on 15/12 (T-20 s to the spacecraft
// leaving stage II) and the rendezvous (sunrise to the 30 cm pass), each with a camera that follows the phase; play
// pauses, the timeline scrubs, TỐC ĐỘ sets the pace; seven part buttons open the stack on the pad and fly the camera to
// it, four views, four display toggles, an orbit you drag and a zoom on the wheel. Left alone it plays the film's
// script as an auto tour; a click, drag, wheel or key hands control over, 25 s of quiet hands it back.
import {warmComposer} from 'teardown-kit/warm.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS, RANGES, SEQS, VIEWS} from './console.js';
import {camAt, camBlend, CUT_INTO, displayAt, DURATION, focusAt, makeConsoleFrame, missionAt, rocketState, SEQ, seqAt, viewAt, VIEW_FN} from './film.js';
import {MARKS, P, RDV} from './flight.js';
import {createGeminiStage} from './stage.js';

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
// clock seconds per real second at 1x: the rendezvous takes a quarter of an hour, so it runs faster
const RATE = {abort: 1, climb: 1, rdv: 12};
const START = {abort: RANGES.abort[0], climb: -6, rdv: RANGES.rdv[0]};
// the camera that follows each phase when no view button is held
const autoView = (seq, c) => {
  if (seq === 'abort') return 'abortTail';
  if (seq === 'rdv') return c < RDV.sStop - 20 ? 'approach' : c < RDV.sClose - 50 ? 'side' : 'close';
  if (c < 2) return 'ignite';
  if (c < 22) return 'lift';
  if (c < MARKS.maxq.t + 25) return 'climb';
  if (c < P.beco - 6) return 'chase';
  if (c < P.beco + 14) return 'stage';
  if (c < P.tSep - 4) return 'chase2';
  return 'sep';
};
// a view button pressed during the rendezvous picks the matching shot of the two crafts
const RDV_VIEW = {hero: 'close', wide: 'side', tail: 'approach', chase: 'side'};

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
  document.title = 'Gemini 6A · Titan II · Mổ xẻ tên lửa · Một Chút Vũ Trụ';
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);
  const st = createGeminiStage({canvas});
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
  let seq = 'climb';
  let c = -20; // the sequence's clock: T seconds (abort, climb) or GET seconds (rdv)
  let speed = 1;
  let paused = true;
  let view = 'auto'; // 'auto' follows the phase
  let viewAt0 = 0;
  let focus = null;
  let focusPrev = null;
  let focusT = -9;
  const disp = Object.fromEntries(DISPLAY.map((k) => [k, {on: 0, t: -9}]));
  const off = {az: 0, el: 0, k: 1};
  let cam = {...VIEW_FN.pad(0)};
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
  };
  const end = () => RANGES[seq][1];
  const resolveView = () => {
    if (focus) return focus;
    if (view === 'auto') return c < -6 && seq === 'climb' ? 'hero' : autoView(seq, c);
    if (seq === 'rdv') return RDV_VIEW[view] ?? view;
    if (view === 'wide' && seq === 'climb' && c > 20) return 'climb'; // the pad view would lose the rocket
    return view;
  };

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
    seq = s.seq === 'pad' || s.seq === 'launch' ? 'climb' : s.seq;
    c = SEQ[s.seq].t(s.tau);
    paused = s.seq === 'pad';
    const [t0, v] = viewAt(cyc);
    view = PARTS.includes(v) || v === 'pad' ? 'hero' : VIEWS.includes(v) ? v : 'auto';
    viewAt0 = T - (cyc - t0);
    // the film's display and part on the moment of the hand-over stay as they are
    const want = displayAt(cyc);
    for (const k of DISPLAY) disp[k] = {on: want[k], t: -9};
    focus = focusAt(cyc)[0];
    focusPrev = null;
    focusT = -9;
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
      seq = s;
      c = START[s];
      paused = false;
      setFocus(null);
      for (const k of ['section', 'exploded']) if (disp[k].on) disp[k] = {on: 0, t: T};
      goView('auto');
    });
  for (const v of VIEWS)
    ui.btn[v].addEventListener('click', () => {
      takeOver();
      pulse(v);
      goView(view === v ? 'auto' : v);
    });
  for (const p of PARTS)
    ui.btn[p].addEventListener('click', () => {
      takeOver();
      pulse(p);
      if (focus === p) {
        setFocus(null);
        goView('hero');
      } else {
        // a part is looked at on the pad, before the countdown ends
        seq = 'climb';
        c = -20;
        paused = true;
        setFocus(p);
        goView('hero');
        // the parts are inside: open the cutaway as the film does (the pad has nothing to cut)
        if (p !== 'pad' && !disp.section.on) disp.section = {on: 1, t: T};
        if (!disp.labels.on) disp.labels = {on: 1, t: T};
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
    if (paused && c >= end() - 1e-3) c = START[seq];
    if (paused && focus) {
      setFocus(null);
      if (seq === 'climb' && c < -6) c = -6;
      goView('auto');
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
    c = ui.tOfX(seq, k);
    if (focus) {
      setFocus(null);
      goView('auto');
    }
  });
  slider(ui.SP.x, ui.SP.w, 824, (k) => (speed = SPEED[0] + k * (SPEED[1] - SPEED[0])));
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    const v = {1: 'hero', 2: 'wide', 3: 'tail', 4: 'chase'}[key];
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
  let lastShot = null;
  let lastMode = null;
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
    let m;
    let since;
    let shot;
    let cursor;
    if (AP.on) {
      const cyc = (T - AP.t0) % DURATION;
      const s = seqAt(cyc);
      tourSeq = s.seq;
      m = missionAt(s.seq === 'pad' || s.seq === 'launch' ? 'climb' : s.seq, SEQ[s.seq].t(s.tau));
      const want = displayAt(cyc);
      for (const k of DISPLAY)
        if (disp[k].on !== want[k]) disp[k] = {on: want[k], t: T};
      setFocus(focusAt(cyc)[0]);
      tgt = camAt(cyc, m, eased('exploded', 0.9), want.orbit);
      const [t0, v] = viewAt(cyc);
      shot = v;
      since = cyc - t0;
      cursor = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
    } else {
      if (T - lastInput > IDLE) startTour();
      if (!paused) {
        c = Math.min(end(), c + dt * speed * RATE[seq]);
        if (c >= end()) paused = true;
      }
      m = missionAt(seq, c);
      shot = resolveView();
      since = shot === lastShot ? T - viewAt0 : 0;
      if (shot !== lastShot && view === 'auto') viewAt0 = T;
      tgt = VIEW_FN[shot](T - viewAt0, m, eased('exploded', 0.9));
      if (tgt.pos) {
        // the rendezvous's look-up shot: dragging and the wheel do not move a camera fixed to Gemini 6A
      } else if (!tgt.ground) {
        tgt.az = (tgt.az ?? 0) + off.az + (disp.orbit.on ? 12 * (T - disp.orbit.t) : 0);
        tgt.el = clamp((tgt.el ?? 0) + off.el, -80, 85);
        tgt.d *= off.k;
        if (tgt.roll === undefined) tgt.roll = 0;
      } else if (off.k !== 1) tgt.fov = clamp((tgt.fov ?? 30) * off.k, 1, 60);
      const rk = Math.max(0, 1 - (T - ring.t) / 0.55);
      cursor = {x: -99, y: -99, press: false, ring: rk, ringX: ring.x, ringY: ring.y};
    }
    // the camera chases its target; a cut (ground <-> flight, the rendezvous, a new phase shot) jumps
    const kind = tgt.ground ? 'g' : tgt.pos ? 'p' : 'o';
    const mode = m.mode === 'rdv' ? 'rdv' : 'rocket';
    const cut = kind !== (cam.ground ? 'g' : cam.pos ? 'p' : 'o') || mode !== lastMode || (shot !== lastShot && CUT_INTO.has(shot));
    lastShot = shot;
    lastMode = mode;
    if (cut || kind !== 'o') cam = {...tgt};
    else {
      const k = 1 - Math.exp(-dt / (AP.on ? 0.18 : 0.45));
      const nc = camBlend(cam, tgt, k);
      nc.az = cam.az + wrap(tgt.az - cam.az) * k;
      cam = nc;
    }
    const fk = focus ? ss(focusT, focusT + 0.7, T) : 1 - ss(focusT, focusT + 0.7, T);
    const section = eased('section', 0.9);
    const explode = eased('exploded', 0.9);
    st.frame(rocketState(m, {clock: AP.on ? (m.t ?? m.s) : now / 1000, section, explode, focus: focus || focusPrev, focusK: fk}), {
      ...cam,
      az: (cam.az ?? 0) * D2R,
      el: (cam.el ?? 0) * D2R,
      roll: (cam.roll ?? 0) * D2R,
    });
    const display = Object.fromEntries(DISPLAY.map((q) => [q, disp[q].on]));
    frameConsole({
      mission: m,
      focus,
      view: AP.on ? shot : view === 'auto' ? shot : view,
      display,
      section,
      labels: eased('labels', 0.5) * ss(1.1, 1.7, since),
      cursor,
      paused: AP.on ? false : paused,
      speed: AP.on ? 1 : speed,
      speedK: speedK(AP.on ? 1 : speed),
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
      return AP.on ? tourSeq : seq;
    },
    get c() {
      return c;
    },
    set: (s, t, v) => {
      takeOver();
      seq = s;
      c = t;
      paused = true;
      setFocus(null);
      goView(v ?? 'auto');
    },
  };
}
