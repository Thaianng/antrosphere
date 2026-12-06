// Starship IFT-5 as a page you drive: the film's stack, tower and console in real time. PHÓNG plays the count from
// T−12 s to hot staging, ĐÓN BOOSTER the boostback, the fall and the catch, THÁP & BỆ holds the caught booster for a
// walk round the tower, TÀU VỀ the ship's entry, flip and splashdown at night. Play pauses, the timeline scrubs the whole
// flight, TỐC ĐỘ sets the pace; six part buttons (booster, engines, fins, ship in the studio; the tower and the mount on
// the pad), four views, four display toggles, an orbit you drag and a zoom on the wheel. Left alone it plays the film's
// script as an auto tour; a click, drag, wheel or key hands control over, 25 s of quiet hands it back.
import * as THREE from 'three';
import {warmComposer} from 'teardown-kit/warm.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS, SEQS, VIEWS} from './console.js';
import {camAt, camBlend, displayAt, DURATION, easedDisplay, focusAt, makeConsoleFrame, SEQ, seqAt, tauOf, viewAt, VIEW_FN, worldAt} from './film.js';
import {EV, stateAt, T_START, tOfU} from './flight.js';
import {createStage} from './stage.js';
import {P as PAD} from '../../scripts/crafts/starbase-pad.mjs';

const V3 = THREE.Vector3;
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
const STUDIO_PARTS = new Set(['booster', 'engines', 'fins', 'ship']);
const PAD_PART_VIEW = {tower: 'towerwide', olm: 'olm'};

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

/** which sequence a flight time belongs to (for a scrub, then play) */
const seqOfT = (t) => {
  const end = (s) => SEQ[s].t(SEQ[s].dur);
  if (t <= end('launch')) return 'launch';
  if (t <= end('catch')) return 'catch';
  if (t >= SEQ.ship.from) return 'ship';
  return 'tower';
};

// the four free views, working in any sequence: the vehicle that matters is the booster on the pad side, the ship at sea
const subject = (w, seq) => (seq === 'ship' ? w.ship.pos.clone().add(new V3(0, 25, 0)) : w.booster.pos.clone().add(new V3(Math.sin(w.booster.tilt) * 35, Math.cos(w.booster.tilt) * 35, 0)));
const orb = (T, az, el, d, fov = 30) => ({tx: T.x, ty: T.y, tz: T.z, az, el, d, fov, sx: 0, sy: -10, roll: 0});
const LIVE_VIEWS = {
  hero: (u, w, seq, x) => {
    if (seq === 'ship') return VIEW_FN.entry(u, w);
    // near the pad: the stack and the tower together; once it has flown, follow it from far enough to see the sky
    if (x.b.h < 400) return VIEW_FN.pad(u, w);
    return orb(subject(w, seq), 300 + 1.2 * u, 8, 260 + Math.min(1200, x.b.h * 0.02), 30);
  },
  side: (u, w, seq, x) => orb(subject(w, seq), 90 + 1.5 * u, 4, seq === 'ship' ? 170 : x.b.h < 300 ? 300 : 220, 30),
  base: (u, w, seq) => orb(subject(w, seq).add(new V3(0, -30, 0)), 20 + 2 * u, -40, seq === 'ship' ? 120 : 150, 34),
  top: (u, w, seq, x) => {
    // at sea: the buoy camera once the ship is low enough to see from it, from above it before that
    if (seq === 'ship') return x.s.h < 12000 ? VIEW_FN.buoy(u, w) : orb(subject(w, seq), 20 + 2 * u, 62, 190, 32);
    // from the top of the tower, looking at the booster wherever it is
    // clear of the crane and the lightning mast at the top (from 3 m up the mast filled the left of the frame)
    const P = new V3(-14, PAD.tower.H + 12, PAD.tower.z);
    const T = subject(w, seq);
    const dx = P.x - T.x;
    const dy = P.y - T.y;
    const dz = P.z - T.z;
    const d = Math.max(1, Math.hypot(dx, dy, dz));
    const fov = clamp((2 * Math.atan(90 / d)) / D2R, 3, 60);
    return {tx: T.x, ty: T.y, tz: T.z, az: Math.atan2(dx, dz) / D2R, el: Math.asin(dy / d) / D2R, d, fov, sx: 0, sy: 0, roll: 0};
  },
};
const viewFn = (v) => LIVE_VIEWS[v] || ((u, w) => VIEW_FN[v](u, w));

export async function runLive() {
  await installFonts();
  const top = Number(document.body.dataset.top || 0);
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  document.title = 'Starship IFT-5 · Bắt booster · Mổ xẻ tên lửa · Một Chút Vũ Trụ';
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);
  const st = createStage({canvas});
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
  let seq = 'launch';
  let tau = 0;
  let mOverride = null; // a scrub holds the flight time here
  let speed = 1;
  let paused = false;
  let view = 'hero';
  let viewAt0 = 0;
  let focus = null;
  let focusPrev = null;
  let focusT = -9;
  const disp = Object.fromEntries(DISPLAY.map((k) => [k, {on: 0, t: -9}]));
  disp.labels.on = 1;
  const off = {az: 0, el: 0, k: 1};
  const cam = {...VIEW_FN.pad(0, worldAt(stateAt(T_START)))};
  let ring = {t: -9, x: 0, y: 0};
  const eased = (k, dur = 0.7) => {
    const d = disp[k];
    const x = ss(d.t, d.t + dur, T);
    return d.on ? x : 1 - x;
  };
  const setDisp = (k, on) => {
    if (disp[k].on === on) return;
    disp[k].on = on;
    disp[k].t = T;
  };
  const pulse = (k) => (ring = {t: T, x: ui.spots[k][0], y: ui.spots[k][1]});
  const setFocus = (f) => {
    if (f === focus) return;
    focusPrev = focus;
    focus = f;
    focusT = T;
  };
  const curM = () => (mOverride !== null ? mOverride : SEQ[seq].t(tau));

  // ------------------------------------------------------------ the tour
  const AP = {on: true, t0: 0};
  let lastInput = 0;
  const startTour = () => {
    AP.on = true;
    AP.t0 = T;
    paused = false;
    speed = 1;
    mOverride = null;
    Object.assign(off, {az: 0, el: 0, k: 1});
  };
  const takeOver = () => {
    lastInput = T;
    if (!AP.on) return;
    AP.on = false;
    const cyc = (T - AP.t0) % DURATION;
    const [t0, v] = viewAt(cyc);
    view = v;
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
    for (const k of DISPLAY) setDisp(k, want[k]);
    setFocus(focusAt(cyc)[0]);
  };

  // ------------------------------------------------------------ controls
  const goView = (v) => {
    view = v;
    viewAt0 = T;
    Object.assign(off, {az: 0, el: 0, k: 1});
  };
  const leaveStudio = () => {
    setFocus(null);
    setDisp('exploded', 0);
    setDisp('section', 0);
  };
  for (const s of SEQS)
    ui.btn['seq_' + s].addEventListener('click', () => {
      takeOver();
      pulse('seq_' + s);
      leaveStudio();
      seq = s;
      // the launch sequence opens on the film's studio hold: start the live count at T−12 itself
      tau = s === 'launch' ? 16.4 : 0;
      mOverride = null;
      paused = false;
      goView({launch: 'pad', catch: 'boostback', tower: 'towerwide', ship: 'entry'}[s]);
    });
  for (const v of VIEWS)
    ui.btn[v].addEventListener('click', () => {
      takeOver();
      pulse(v);
      if (disp.exploded.on) leaveStudio();
      goView(v);
    });
  for (const p of PARTS)
    ui.btn[p].addEventListener('click', () => {
      takeOver();
      pulse(p);
      if (focus === p) {
        leaveStudio();
        goView('hero');
        return;
      }
      if (STUDIO_PARTS.has(p)) {
        // the vehicle parts open up in the studio, the tanks cut for the booster and the ship
        setFocus(p);
        setDisp('exploded', 1);
        setDisp('section', p === 'booster' || p === 'ship' ? 1 : 0);
        goView(p);
      } else {
        leaveStudio();
        setFocus(p);
        // the tower and the mount are on the pad: show them with the booster back in the arms
        if (seq === 'ship' || seq === 'launch') {
          seq = 'tower';
          tau = 0;
          mOverride = null;
        }
        goView(PAD_PART_VIEW[p]);
      }
    });
  for (const k of DISPLAY)
    ui.btn[k].addEventListener('click', () => {
      takeOver();
      pulse(k);
      setDisp(k, disp[k].on ? 0 : 1);
      if (k === 'exploded' && disp.exploded.on) goView(focus && STUDIO_PARTS.has(focus) ? focus : 'booster');
      if (k === 'exploded' && !disp.exploded.on) {
        setFocus(null);
        goView('hero');
      }
    });
  ui.btn.play.addEventListener('click', () => {
    takeOver();
    pulse('play');
    if (paused && mOverride !== null) {
      seq = seqOfT(mOverride);
      tau = tauOf(seq, mOverride);
      mOverride = null;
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
    mOverride = tOfU(k);
    const s = seqOfT(mOverride);
    if (s !== seq) {
      seq = s;
      if (disp.exploded.on) leaveStudio();
      goView('hero');
    }
  });
  slider(ui.SP.x, ui.SP.w, 824, (k) => (speed = SPEED[0] + k * (SPEED[1] - SPEED[0])));
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    const v = {1: 'hero', 2: 'side', 3: 'base', 4: 'top'}[key];
    const k = {l: 'labels', s: 'section', e: 'exploded', o: 'orbit'}[key];
    const q = {p: 'launch', c: 'catch', t: 'tower', u: 'ship'}[key];
    if (v) ui.btn[v]?.click();
    else if (k) ui.btn[k]?.click();
    else if (q) ui.btn['seq_' + q]?.click();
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
  let lastSeq = seq;
  const aimOff = {tx: 0, ty: 0, tz: 0};
  const prevTgt = {tx: cam.tx, ty: cam.ty, tz: cam.tz};
  const perf = {n: 0, sum: 0, slow: 0, age: 0};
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
    let x;
    let w;
    let snap = false;
    const fk = focus ? ss(focusT, focusT + 0.7, T) : 1 - ss(focusT, focusT + 0.7, T);
    if (AP.on) {
      const cyc = (T - AP.t0) % DURATION;
      const s = seqAt(cyc);
      seq = s.seq;
      tau = s.tau;
      syncTour(cyc);
      x = stateAt(SEQ[seq].t(tau));
      w = worldAt(x, {seq, explode: easedDisplay('exploded', cyc, 0.9), section: easedDisplay('section', cyc, 0.9), focus: focus || focusPrev, focusK: fk, studio: easedDisplay('exploded', cyc, 0.6)});
      tgt = camAt(cyc, w, displayAt(cyc).orbit);
      const [t0, v] = viewAt(cyc);
      // the film cuts between worlds and across kilometres: the camera jumps with it
      snap = v !== view || seq !== lastSeq;
      view = v;
      since = cyc - t0;
    } else {
      if (T - lastInput > IDLE) startTour();
      if (!paused && mOverride === null) tau = Math.min(SEQ[seq].dur, tau + dt * speed);
      since = T - viewAt0;
      const studio = eased('exploded', 0.6);
      // the studio shows the stack as it stood on the pad
      x = stateAt(studio > 0.5 ? T_START : curM());
      w = worldAt(x, {seq: studio > 0.5 ? 'launch' : seq, explode: eased('exploded', 0.9), section: eased('section', 0.9), focus: focus || focusPrev, focusK: fk, studio});
      tgt = viewFn(view)(since, w, seq, x);
      tgt.az += off.az + (disp.orbit.on ? 12 * (T - disp.orbit.t) : 0);
      tgt.el = clamp(tgt.el + off.el, -80, 85);
      tgt.d *= off.k;
      if (tgt.roll === undefined) tgt.roll = 0;
      snap = seq !== lastSeq;
    }
    lastSeq = seq;
    // the camera chases its target (a log-scale distance so a long fly-out stays smooth); cuts snap
    const k = snap ? 1 : 1 - Math.exp(-dt / (AP.on ? 0.18 : 0.45));
    // the aim point rides with its subject (a booster at 1.5 km/s, a ship at 7 km/s would leave a lagging camera
    // kilometres behind); only the offset left from the previous view decays
    for (const a of ['tx', 'ty', 'tz']) aimOff[a] = snap ? 0 : (cam[a] - prevTgt[a]) * (1 - k);
    const nc = camBlend(cam, tgt, k);
    nc.az = cam.az + wrap(tgt.az - cam.az) * k;
    Object.assign(cam, nc);
    for (const a of ['tx', 'ty', 'tz']) {
      cam[a] = tgt[a] + aimOff[a];
      prevTgt[a] = tgt[a];
    }
    // never under the ground: a low view of a stage high up (el -70 deg, d 12 km) put the camera hundreds of metres
    // below the pad, looking at the dunes from underneath with no ground in sight
    const elMin = -Math.asin(clamp((cam.ty - 1) / Math.max(1, cam.d), -1, 1)) / D2R;
    st.frame({...w, clock: now / 1000}, {...cam, az: cam.az * D2R, el: Math.max(cam.el, elMin) * D2R, roll: (cam.roll ?? 0) * D2R});
    const rk = Math.max(0, 1 - (T - ring.t) / 0.55);
    const cursor = AP.on ? {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0} : {x: -99, y: -99, press: false, ring: rk, ringX: ring.x, ringY: ring.y};
    const display = Object.fromEntries(DISPLAY.map((q) => [q, disp[q].on]));
    frameConsole({flight: x, seq, focus, view, display, section: eased('section', 0.9), labels: eased('labels', 0.5) * ss(1.1, 1.7, since), cursor, paused: AP.on ? false : paused || mOverride !== null, speed: AP.on ? 1 : speed, speedK: speedK(AP.on ? 1 : speed)});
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
  window.LIVE = {st, cam, startTour, takeOver, ui, get tier() {
    return tier;
  }, get T() {
    return T;
  }, get seq() {
    return seq;
  }, get view() {
    return view;
  }};
}
