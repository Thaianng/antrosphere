// Mir (1986-2001) as a page you drive: the film's station and console in real time. Four sequences (one orbit over
// Vietnam with day and night, the assembly 1986-1996 module by module with the Lyappa arm's swings, the walk through
// the Core from the aft tunnel to the node, the Progress M-34 collision of 25 June 1997); play pauses, the timeline
// scrubs, TỐC ĐỘ sets the pace; seven part buttons isolate a module in the studio and fly the camera to it, four studio
// views, four display toggles (labels, the section = the Core's floor plan, Việt Nam = the pass over Vietnam, orbit),
// a drag orbit (inside: a drag looks round) and a wheel zoom. Left alone it plays the film's script as an auto tour; a
// click, drag, wheel or key hands control over, 25 s of quiet hands it back.
import {warmComposer} from 'teardown-kit/warm.js';
import {createConsole, DISPLAY, PARTS, RANGES, SEQS, VIEWS} from './console.js';
import {camAt, camBlend, captionAt, craftState, displayAt, DURATION, EYE_VIEWS, eyeBlend, eyeCam, focusAt, makeConsoleFrame, missionAt, missionGeom, resolveCam, SEQ, seqAt, setPositions, SPACE_VIEWS, tauOf, viewAt, VIEW_FN, WALK_LEN, ZONE_AT} from './film.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {createStage} from './stage.js';
import DAY_2K from '../soyuz37-shared/earth-day-2k.js';
import * as THREE from 'three';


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
  if (seq === 'orbit') return Math.abs(c) < 5 ? 'orbitVN' : 'orbitSide';
  if (seq === 'build') return 'build';
  if (seq === 'tour') return 'walk';
  return c < -14 ? 'crashWide' : c < 50 ? 'crashClose' : 'crashAfter';
};
// a drag inside turns the look (yaw, pitch in degrees) about the eye; inside the Core "up" is the page's +z (Mir +Y)
const UP_IN = new THREE.Vector3(0, 0, 1);
const turnEye = (cam, yaw, pitch, k) => {
  const e = new THREE.Vector3(...cam.eye);
  const up = cam.up ? new THREE.Vector3(...cam.up) : UP_IN;
  const d = new THREE.Vector3(...cam.look).sub(e).normalize();
  d.applyAxisAngle(up, (yaw * Math.PI) / 180);
  const right = d.clone().cross(up).normalize();
  d.applyAxisAngle(right, (pitch * Math.PI) / 180);
  return {eye: cam.eye, look: e.add(d).toArray(), fov: clamp(cam.fov * Math.sqrt(k), 30, 95), up: up.toArray()};
};

export async function runLive() {
  await installFonts();
  const top = Number(document.body.dataset.top || 0);
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  document.title = 'Trạm vũ trụ Mir · lắp ghép, bên trong, vụ va chạm 1997 · Mổ xẻ tàu vũ trụ · Một Chút Vũ Trụ';
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);
  const st = createStage({canvas, dayUrl: DAY_2K});
  setPositions(st);
  const ui = createConsole(app);
  ui.setTour(WALK_LEN, ZONE_AT);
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
  let seq = 'orbit';
  let tau = 0;
  let cOverride = null;
  let speed = 1;
  let paused = false;
  let view = 'orbitVN';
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
      // the section is the floor plan, seen from above in the studio; Việt Nam is the Cupola over the country
      if (k === 'section' && disp[k].on) {
        studio = true;
        setFocus(null);
        goView('plan');
      }
      if (k === 'vn' && disp[k].on) {
        studio = false;
        seq = 'orbit';
        tau = tauOf('orbit', -1.5);
        cOverride = null;
        paused = false;
        setFocus(null);
        goView('orbitVN');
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
    const k = {l: 'labels', s: 'section', v: 'vn', o: 'orbit'}[key];
    if (v) ui.btn[v]?.click();
    else if (k) ui.btn[k]?.click();
    else if (key === ' ') ui.btn.play?.click();
    else if (key === 'q') ui.btn['seq:orbit']?.click();
    else if (key === 'b') ui.btn['seq:build']?.click();
    else if (key === 'w') ui.btn['seq:tour']?.click();
    else if (key === 'c') ui.btn['seq:crash']?.click();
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
    off.el = clamp(off.el + ((e.clientY - drag.y) / scale) * 0.2, EYE_VIEWS.has(view) ? -70 : -60, 70);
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
    let mx;
    let g;
    if (AP.on) {
      const c = T - AP.t0;
      const cyc = c % DURATION;
      const s = seqAt(cyc);
      seq = s.seq;
      tau = s.tau;
      syncTour(cyc);
      mx = missionAt(seq, SEQ[seq].m(tau));
      g = missionGeom(seq, mx);
      tgt = camAt(cyc, displayAt(cyc).orbit, mx, g);
      const [t0, v] = viewAt(cyc);
      view = v;
      since = cyc - t0;
    } else {
      if (T - lastInput > IDLE) startTour();
      if (!paused && cOverride === null) tau = Math.min(SEQ[seq].dur, tau + dt * speed);
      mx = missionAt(seq, curC());
      g = missionGeom(seq, mx);
      if (!studio) {
        const want = seqView(seq, curC());
        if (want !== view) goView(want);
      }
      since = T - viewAt0;
      if (EYE_VIEWS.has(view)) tgt = turnEye(eyeCam(view, mx, g), off.az, -off.el, off.k);
      else {
        tgt = {...VIEW_FN[view](since, mx)};
        tgt.az += off.az + (disp.orbit.on ? 12 * (T - disp.orbit.t) : 0);
        tgt.el = clamp(tgt.el + off.el, -80, 89.5);
        tgt.d *= off.k;
      }
    }
    // the camera chases its target (degrees, log distance; eye and look inside); a change of kind cuts
    const kind = tgt.eye ? `eye:${seq}` : `${SPACE_VIEWS.has(view) ? 's' : 'st'}:${seq}`;
    if (!cam || kind !== lastKind) cam = {...tgt};
    else {
      const k = 1 - Math.exp(-dt / (AP.on ? 0.18 : tgt.eye ? 0.25 : 0.45));
      if (tgt.eye) cam = eyeBlend(cam, tgt, k);
      else {
        const nc = camBlend(cam, tgt, k);
        nc.az = cam.az + wrap(tgt.az - cam.az) * k;
        cam = {...tgt, ...nc};
      }
    }
    lastKind = kind;
    const fk = focus ? ss(focusT, focusT + 0.7, T) : 1 - ss(focusT, focusT + 0.7, T);
    st.frame(craftState(seq, g, {T, section: eased('section', 0.9), focus: focus || focusPrev, focusK: fk}, view, since), resolveCam(cam));
    const display = Object.fromEntries(DISPLAY.map((q) => [q, disp[q].on]));
    const rk = Math.max(0, 1 - (T - ring.t) / 0.55);
    frameConsole({
      mission: mx,
      seq,
      focus,
      view,
      display,
      labels: eased('labels', 0.5) * ss(1.1, 1.7, since) * (view === 'plan' ? eased('section', 0.9) : 1),
      cursor: AP.on ? noCursor : {...noCursor, ring: rk, ringX: ring.x, ringY: ring.y},
      paused: AP.on ? false : paused || cOverride !== null,
      speed: AP.on ? 1 : speed,
      speedK: speedK(AP.on ? 1 : speed),
      fade: 0,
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
