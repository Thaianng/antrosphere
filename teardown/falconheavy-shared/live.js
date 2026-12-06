// Falcon Heavy (Demo, 06/02/2018) as a page you drive: the film's three cores, pad, landing zones, drone ship and console in
// real time. PHÓNG plays the count from the strongback backing off through both separations and the fairing, BOOSTER VỀ the
// two side boosters' entry burns and the double landing on LZ-1 and LZ-2, LÕI GIỮA the centre core's fall into the sea
// beside OCISLY, CHIẾC XE the Roadster and Starman. Play pauses, the timeline scrubs the whole flight, TỐC ĐỘ sets the pace;
// eight part buttons (centre, sides, struts, engines, legs, Roadster in the studio; the pad and the zones in the world),
// four views, four display toggles, an orbit you drag and a zoom on the wheel. Left alone it plays the film's script as an
// auto tour; a click, drag, wheel or key hands control over, 25 s of quiet hands it back.
import * as THREE from 'three';
import {warmComposer} from 'teardown-kit/warm.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createConsole, DISPLAY, PARTS, SEQS, VIEWS} from './console.js';
import {camAt, camBlend, displayAt, DURATION, filmWorld, focusAt, makeConsoleFrame, SEQ, tauOf, viewAt, VIEW_FN, worldAt} from './film.js';
import {EV, LZ1, LZ2, stateAt, T_START, tOfU} from './flight.js';
import {createStage, SHIP_X} from './stage.js';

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
const STUDIO_PARTS = new Set(['centre', 'sides', 'struts', 'engines', 'legs', 'roadster']);
const LAUNCH_TAU = 20.21; // the film's studio hold ends here: the live count starts at the strongback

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
  if (t <= end('return')) return 'return';
  return 'core';
};

// the four free views, working in any sequence: the stack, the pair of side boosters, the centre core or the car
const axisOf = (tilt) => new V3(Math.sin(tilt), Math.cos(tilt), 0);
const subject = (w, seq) => {
  if (seq === 'return') return w.sides[0].pos.clone().lerp(w.sides[1].pos, 0.5).addScaledVector(axisOf(w.sides[0].tilt), 22);
  if (seq === 'roadster') return w.s2.pos.clone().add(new V3(0, 10, 0).applyQuaternion(w.s2.quat));
  return w.centre.pos.clone().addScaledVector(axisOf(w.centre.tilt), 22);
};
const spread = (w, seq) => (seq === 'return' ? w.sides[0].pos.distanceTo(w.sides[1].pos) : 0);
const low = (x, seq) => (seq === 'return' ? x.sides[0].h < 1500 : seq === 'launch' && x.core.h < 300 && x.t < 200);
const orb = (T, az, el, d, fov = 30) => ({tx: T.x, ty: T.y, tz: T.z, az, el, d, fov, sx: 0, sy: -10, roll: 0});
const LZCAM = new V3(LZ1.x - 900, 6, LZ1.z + 520);
/** which camera rig the hero view uses: a change of rig is a cut (a fixed ground camera can't be blended into an orbit) */
const heroMode = (seq, x) => {
  if (seq === 'roadster') return 'starman';
  if (seq === 'return') return 'landing';
  if (seq === 'core' && x.t > 476) return 'coreFall';
  return low(x, seq) ? 'pad' : 'orbit';
};
const LIVE_VIEWS = {
  hero: (u, w, seq, x) => {
    const m = heroMode(seq, x);
    // a camera standing on the ground (or the deck) follows its subject without lag: a lagging angle would sink it
    if (m === 'landing' || m === 'coreFall') return {...VIEW_FN[m](u, w), fixed: true};
    if (m !== 'orbit') return VIEW_FN[m](u, w);
    const h = seq === 'return' ? x.sides[0].h : x.core.h;
    return orb(subject(w, seq), 300 + 1.2 * u, 8, 200 + spread(w, seq) * 1.6 + Math.min(900, h * 0.015), 30);
  },
  side: (u, w, seq, x) => (seq === 'roadster' ? VIEW_FN.carclose(u, w) : orb(subject(w, seq), 90 + 1.5 * u, 4, (low(x, seq) ? 220 : 150) + spread(w, seq) * 1.6, 30)),
  base: (u, w, seq) => orb(subject(w, seq).add(new V3(0, -20, 0)), 20 + 2 * u, -40, 110 + spread(w, seq) * 1.4, 34),
  top: (u, w, seq) => {
    // from the ground beside the landing zones (the drone ship's deck for the centre core), looking up at the subject
    const P = seq === 'core' ? new V3(SHIP_X + 600, 12, 2600) : LZCAM;
    const T = subject(w, seq);
    const dx = P.x - T.x;
    const dy = P.y - T.y;
    const dz = P.z - T.z;
    const d = Math.max(1, Math.hypot(dx, dy, dz));
    const fov = clamp((2 * Math.atan((70 + spread(w, seq) * 0.7) / d)) / D2R, 2, 60);
    return {tx: T.x, ty: T.y, tz: T.z, az: Math.atan2(dx, dz) / D2R, el: Math.asin(dy / d) / D2R, d, fov, sx: 0, sy: 0, roll: 0, fixed: true};
  },
};
const viewFn = (v) => LIVE_VIEWS[v] || ((u, w) => VIEW_FN[v](u, w));

export async function runLive() {
  await installFonts();
  const top = Number(document.body.dataset.top || 0);
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  document.title = 'Falcon Heavy · Hai booster về bờ · Mổ xẻ tên lửa · Một Chút Vũ Trụ';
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
  void EV;
  void LZ2;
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
      tau = s === 'launch' ? LAUNCH_TAU : 0;
      mOverride = null;
      paused = false;
      goView('hero');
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
        // the vehicle parts open up in the studio, the tanks cut for the stage
        setFocus(p);
        setDisp('exploded', 1);
        setDisp('section', p === 'centre' ? 1 : 0);
        goView(p);
      } else {
        leaveStudio();
        setFocus(p);
        // the pad before launch, the zones as the side boosters come down
        seq = p === 'pad' ? 'launch' : 'return';
        tau = p === 'pad' ? LAUNCH_TAU : 7.5;
        mOverride = null;
        paused = false;
        goView(p === 'pad' ? 'te' : 'landing');
      }
    });
  for (const k of DISPLAY)
    ui.btn[k].addEventListener('click', () => {
      takeOver();
      pulse(k);
      setDisp(k, disp[k].on ? 0 : 1);
      if (k === 'exploded' && disp.exploded.on) goView(focus && STUDIO_PARTS.has(focus) ? focus : 'centre');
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
    const q = {p: 'launch', b: 'return', c: 'core', r: 'roadster'}[key];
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
  let lastMode = '';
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
      const s = filmWorld(cyc);
      seq = s.seq;
      tau = s.tau;
      syncTour(cyc);
      ({x, w} = filmWorld(cyc));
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
      w = worldAt(x, {seq: studio > 0.5 ? 'launch' : seq, explode: 0, section: eased('section', 0.9), focus: focus || focusPrev, focusK: fk, focusAge: T - focusT, studio});
      tgt = viewFn(view)(since, w, seq, x);
      tgt.az += off.az + (disp.orbit.on ? 12 * (T - disp.orbit.t) : 0);
      tgt.el = clamp(tgt.el + off.el, -80, 85);
      tgt.d *= off.k;
      if (tgt.roll === undefined) tgt.roll = 0;
      const mode = view === 'hero' ? heroMode(seq, x) : view;
      snap = seq !== lastSeq || mode !== lastMode;
      lastMode = mode;
    }
    lastSeq = seq;
    // the camera chases its target (a log-scale distance so a long fly-out stays smooth); cuts snap
    const fixed = !AP.on && tgt.fixed && !drag && off.k === 1;
    delete tgt.fixed;
    const k = snap || fixed ? 1 : 1 - Math.exp(-dt / (AP.on ? 0.18 : 0.45));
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
