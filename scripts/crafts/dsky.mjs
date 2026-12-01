// Apollo Guidance Computer DSKY (display and keyboard), Block II, as a filming prop for the CDKG-05 Apollo 11 film and the
// interior of scripts/crafts/apollo-csm.mjs (browser-safe: three.js only). Metres. Numbers and tags:
// scripts/crafts/APOLLO-CSM-FACTS.md §DSKY ([S] sourced, [D] derived, [E] read off photos, [M] MODEL).
// Frame: origin on the centre of the back face, +z out of the face (toward the crew), +y up.
//  - housing 0.203 x 0.206 x 0.171 m [S NASM A19720317000: 8 x 8 1/8 x 6 3/4 in]; front panel with the screws;
//  - upper left: the caution/status lamp panel, 2 columns x 7 lenses (CM legends; opts.vehicle 'LM' adds ALT and VEL)
//    [S legends, E sizes]; lit lenses glow white or amber with black legends;
//  - upper right: the electroluminescent display behind its window: COMP ACTY, PROG, VERB, NOUN (green legend tags)
//    with two digits each, three registers R1-R3 (sign + 5 digits), green separator bars; every 7-segment digit is
//    seven separate meshes (lit: material "DSKY EL segment, lit (emissive)", unlit: "DSKY EL segment, off");
//  - lower half: the 19 keys (VERB NOUN + - 0-9 CLR PRO KEY REL ENTR RSET) [S], light grey caps, black legends.
// buildDSKY(opts) -> {root, setDisplay, display, lamps, keys}. opts: vehicle ('CM' | 'LM'), alarm ('1202' | '1201' |
// null: V05 N09, R1 = 0120x, PROG lamp on, P63), prog/verb/noun/r1/r2/r3/lights (initial display), compActy, finish.
// setDisplay({prog, verb, noun, r1, r2, r3, lights, compActy}): strings of digits ('' or null = blank); registers are
// a sign ('+', '-' or ' ') and up to 5 digits, right-aligned; lights = {NAME: true} or an array of names (others off).
import * as T from 'three'
import { finish } from './finish.mjs'
import { drawText } from './mercury.mjs'

export const DS = {
  W: 0.203, H: 0.206, D: 0.171, // [S]
  face: 0.008, // front panel thickness [E]
  status: { x0: -0.093, x1: -0.010, y0: 0.006, y1: 0.095 }, // lamp panel [E]
  el: { x0: 0.002, x1: 0.094, y0: 0.006, y1: 0.095 }, // EL window [E]
  keys: { x0: -0.093, x1: 0.093, yTop: -0.012, pitchY: 0.0275, cap: 0.0195, h: 0.009 }, // [E]
}
const LAMPS_CM = [['UPLINK ACTY', 'TEMP'], ['NO ATT', 'GIMBAL LOCK'], ['STBY', 'PROG'], ['KEY REL', 'RESTART'], ['OPR ERR', 'TRACKER'], ['', ''], ['', '']]
const LAMPS_LM = [['UPLINK ACTY', 'TEMP'], ['NO ATT', 'GIMBAL LOCK'], ['STBY', 'PROG'], ['KEY REL', 'RESTART'], ['OPR ERR', 'TRACKER'], ['', 'ALT'], ['', 'VEL']]
const WHITE = new Set(['UPLINK ACTY', 'NO ATT', 'STBY', 'KEY REL', 'OPR ERR'])
// keys: [label, column, row]; columns 0..6, rows 0..2 (half rows for the outer columns) [S layout]
const KEYS = [
  ['VERB', 0, 0.5], ['NOUN', 0, 1.5],
  ['+', 1, 0], ['-', 1, 1], ['0', 1, 2],
  ['7', 2, 0], ['4', 2, 1], ['1', 2, 2],
  ['8', 3, 0], ['5', 3, 1], ['2', 3, 2],
  ['9', 4, 0], ['6', 4, 1], ['3', 4, 2],
  ['CLR', 5, 0], ['PRO', 5, 1], ['KEY\nREL', 5, 2],
  ['ENTR', 6, 0.5], ['RSET', 6, 1.5],
]
// 7-segment: which segments (a b c d e f g) each character lights
const SEG = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', ' ': '', '': '' }
const hasDOM = () => typeof document !== 'undefined'

function canvasMap(W, H, draw) {
  if (!hasDOM()) return null
  const c = document.createElement('canvas'); c.width = W; c.height = H
  draw(c.getContext('2d'), W, H)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  return t
}

/** one 7-segment digit's segment shapes (digit centred at 0,0; w x h; bar thickness k), slanted like the DSKY's [E] */
function segShapes(w, h, k, slant = 0.08) {
  const hw = w / 2, hh = h / 2, g = k * 0.12
  const sk = (x, y) => new T.Vector2(x + y * slant, y)
  const hbar = (y) => { const s = new T.Shape(); const x0 = -hw + g, x1 = hw - g; s.moveTo(...sk(x0, y).toArray()); s.lineTo(...sk(x0 + k / 2, y + k / 2).toArray()); s.lineTo(...sk(x1 - k / 2, y + k / 2).toArray()); s.lineTo(...sk(x1, y).toArray()); s.lineTo(...sk(x1 - k / 2, y - k / 2).toArray()); s.lineTo(...sk(x0 + k / 2, y - k / 2).toArray()); s.closePath(); return s }
  const vbar = (x, y0, y1) => { const s = new T.Shape(); y0 += g; y1 -= g; s.moveTo(...sk(x, y0).toArray()); s.lineTo(...sk(x + k / 2, y0 + k / 2).toArray()); s.lineTo(...sk(x + k / 2, y1 - k / 2).toArray()); s.lineTo(...sk(x, y1).toArray()); s.lineTo(...sk(x - k / 2, y1 - k / 2).toArray()); s.lineTo(...sk(x - k / 2, y0 + k / 2).toArray()); s.closePath(); return s }
  return { a: hbar(hh), g: hbar(0), d: hbar(-hh), b: vbar(hw, 0, hh), c: vbar(hw, -hh, 0), f: vbar(-hw, 0, hh), e: vbar(-hw, -hh, 0) }
}

export const DSKY_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}, kind) => {
    const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
    if (kind !== undefined) m.userData.kind = kind
    return m
  }
  return {
    housing: std('DSKY housing (grey paint)', 0x7b7f82, 0.55, 0.25, {}, 'paint'),
    face: std('DSKY front panel (grey paint)', 0x8a8e91, 0.5, 0.2, {}, 'paint'),
    frame: std('DSKY window frame (dark grey paint)', 0x3a3d40, 0.5, 0.3, {}, 'paint'),
    screw: std('DSKY screw (cadmium-plated steel)', 0xb8b6ae, 0.35, 0.9, {}, 'brushed'),
    elBack: std('DSKY EL panel backing (dark glass)', 0x0b0f0c, 0.25, 0.1, {}, null),
    glass: std('DSKY display window (glass)', 0x223028, 0.04, 0.0, { transparent: true, opacity: 0.18, depthWrite: false }, null),
    segOn: std('DSKY EL segment, lit (emissive)', 0x1a3a12, 0.4, 0.0, { emissive: 0x63ff3c, emissiveIntensity: 1.0 }, null),
    segOff: std('DSKY EL segment, off', 0x141b14, 0.45, 0.0, {}, null),
    bar: std('DSKY EL separator bar, lit (emissive)', 0x1a3a12, 0.4, 0.0, { emissive: 0x52d832, emissiveIntensity: 1.0 }, null),
    key: std('DSKY key cap (light grey plastic)', 0xd3d3ce, 0.45, 0.0, {}, 'paint'),
    keyPlate: std('DSKY key plate (grey paint)', 0x6e7275, 0.55, 0.2, {}, 'paint'),
  }
}

/** opts: see the header */
export function buildDSKY(opts = {}) {
  const M = opts.mat ?? DSKY_MAT()
  const vehicle = opts.vehicle ?? (opts.alarm ? 'LM' : 'CM')
  const root = new T.Group()
  root.name = `DSKY (Apollo Block II, ${vehicle})`
  root.userData = { units: 'metres', origin: 'centre of the back face', front: '+z', facts: 'scripts/crafts/APOLLO-CSM-FACTS.md' }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => {
    const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); m.castShadow = m.receiveShadow = true; g.add(m); return m
  }
  const { W, H, D } = DS
  const Z = D // the face plane
  // ---- housing and front panel
  add(root, 'DSKY housing', new T.BoxGeometry(W - 0.004, H - 0.004, D - DS.face), M.housing, [0, 0, (D - DS.face) / 2])
  add(root, 'DSKY front panel', new T.BoxGeometry(W, H, DS.face), M.face, [0, 0, D - DS.face / 2])
  // rear connector and mounting lugs (the DSKY plugs into the panel from the front; lugs at the corners) [E]
  add(root, 'DSKY rear connector shell', new T.CylinderGeometry(0.022, 0.022, 0.02, 32).rotateX(Math.PI / 2), M.frame, [0, -0.04, -0.01])
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    add(root, 'DSKY captive mounting screw', new T.CylinderGeometry(0.0034, 0.0034, 0.0016, 20).rotateX(Math.PI / 2), M.screw, [sx * (W / 2 - 0.0065), sy * (H / 2 - 0.0065), Z + 0.0008])
    add(root, 'DSKY screw slot', new T.BoxGeometry(0.0052, 0.0008, 0.0006), M.frame, [sx * (W / 2 - 0.0065), sy * (H / 2 - 0.0065), Z + 0.0017]).rotation.z = 0.5 * sx * sy
  }
  for (const [x, y] of [[0, H / 2 - 0.0055], [0, -H / 2 + 0.0055], [-W / 2 + 0.0055, 0.0], [W / 2 - 0.0055, 0.0], [-W / 2 + 0.0055, -0.055], [W / 2 - 0.0055, -0.055]]) {
    add(root, 'DSKY panel screw', new T.CylinderGeometry(0.0024, 0.0024, 0.0012, 16).rotateX(Math.PI / 2), M.screw, [x, y, Z + 0.0006])
    add(root, 'DSKY screw slot', new T.BoxGeometry(0.0038, 0.0006, 0.0005), M.frame, [x, y, Z + 0.00135]).rotation.z = 0.8
  }
  // a window frame (four bars, raised 3 mm) round a rectangle
  const frame = (name, x0, x1, y0, y1, b = 0.0035) => {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0
    add(root, name, new T.BoxGeometry(w + 2 * b, b, 0.003), M.frame, [cx, y1 + b / 2, Z + 0.0015])
    add(root, name, new T.BoxGeometry(w + 2 * b, b, 0.003), M.frame, [cx, y0 - b / 2, Z + 0.0015])
    add(root, name, new T.BoxGeometry(b, h, 0.003), M.frame, [x0 - b / 2, cy, Z + 0.0015])
    add(root, name, new T.BoxGeometry(b, h, 0.003), M.frame, [x1 + b / 2, cy, Z + 0.0015])
  }

  // ---- status lamps
  const S = DS.status
  frame('DSKY lamp panel frame', S.x0, S.x1, S.y0, S.y1)
  add(root, 'DSKY lamp panel backing', new T.BoxGeometry(S.x1 - S.x0, S.y1 - S.y0, 0.0012), M.frame, [(S.x0 + S.x1) / 2, (S.y0 + S.y1) / 2, Z + 0.0006])
  const layout = vehicle === 'LM' ? LAMPS_LM : LAMPS_CM
  const lamps = {}
  const lw = (S.x1 - S.x0 - 0.006) / 2, lh = (S.y1 - S.y0 - 0.008) / 7
  layout.forEach((row, j) => row.forEach((label, i) => {
    const x = S.x0 + 0.002 + lw / 2 + i * (lw + 0.002), y = S.y1 - 0.001 - lh / 2 - j * (lh + 0.001)
    const legend = canvasMap(256, 96, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h)
      if (label) {
        const two = label.split(' ')
        if (label.length > 9 && two.length > 1) { drawText(g, two[0], w / 2, h * 0.3, 34, { color: '#111', maxW: w * 0.9 }); drawText(g, two.slice(1).join(' '), w / 2, h * 0.72, 34, { color: '#111', maxW: w * 0.9 }) }
        else drawText(g, label, w / 2, h / 2, 40, { color: '#111', maxW: w * 0.9 })
      }
    })
    const white = WHITE.has(label)
    const mat = new T.MeshStandardMaterial({ name: `DSKY lamp ${label || 'blank'} ${j}${i} (emissive)`, color: 0xc9c8c2, map: legend, roughness: 0.35, metalness: 0, emissive: 0x000000, emissiveMap: legend })
    mat.userData.kind = null
    mat.userData.on = white ? 0xfff1d8 : 0xffa51e
    const m = add(root, `DSKY lamp lens ${label || 'blank'}`, new T.PlaneGeometry(lw, lh), mat, [x, y, Z + 0.00125])
    if (label) lamps[label] = m
  }))

  // ---- the EL display
  const E = DS.el
  frame('DSKY display window frame', E.x0, E.x1, E.y0, E.y1)
  add(root, 'DSKY EL panel backing', new T.BoxGeometry(E.x1 - E.x0, E.y1 - E.y0, 0.0012), M.elBack, [(E.x0 + E.x1) / 2, (E.y0 + E.y1) / 2, Z + 0.0006])
  add(root, 'DSKY display window glass', new T.PlaneGeometry(E.x1 - E.x0, E.y1 - E.y0), M.glass, [(E.x0 + E.x1) / 2, (E.y0 + E.y1) / 2, Z + 0.0029])
  const zs = Z + 0.00125
  const tag = (text, x, y, w, h, lit = true) => {
    const map = canvasMap(256, Math.round(256 * h / w), (g, cw, ch) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, cw, ch); const lines = text.split('\n'); lines.forEach((t, k) => drawText(g, t, cw / 2, ch * (k + 0.5) / lines.length, ch * 0.62 / lines.length, { color: '#0c120c', maxW: cw * 0.9 })) })
    const mat = new T.MeshStandardMaterial({ name: `DSKY EL legend ${text.replace('\n', ' ')} (emissive)`, color: 0x24331f, map, roughness: 0.4, emissive: lit ? 0x5ee83a : 0x000000, emissiveMap: map })
    mat.userData.kind = null
    mat.userData.on = 0x5ee83a
    return add(root, `DSKY EL legend ${text.replace('\n', ' ')}`, new T.PlaneGeometry(w, h), mat, [x, y, zs])
  }
  const dw = 0.0062, dh = 0.0105, dk = 0.0014, pitch = 0.0078
  const shapes = segShapes(dw, dh, dk)
  const geos = Object.fromEntries(Object.entries(shapes).map(([k, s]) => [k, new T.ShapeGeometry(s)]))
  const digits = {}
  const digit = (key, x, y) => {
    const g = new T.Group(); g.name = `DSKY digit ${key}`; g.position.set(x, y, zs); root.add(g)
    const segs = {}
    for (const k of 'abcdefg') segs[k] = add(g, `DSKY segment ${key}${k}`, geos[k], M.segOff)
    digits[key] = segs
    return g
  }
  const signs = {}
  const sign = (key, x, y) => {
    const g = new T.Group(); g.name = `DSKY sign ${key}`; g.position.set(x, y, zs); root.add(g)
    const hbar = add(g, `DSKY sign ${key} bar`, new T.PlaneGeometry(dw * 0.95, dk), M.segOff)
    const vbar = add(g, `DSKY sign ${key} upright`, new T.PlaneGeometry(dk, dh * 0.62), M.segOff)
    signs[key] = { hbar, vbar }
  }
  // rows: COMP ACTY + PROG; VERB + NOUN; R1; R2; R3 (top to bottom) [S layout, E sizes]
  const xL = E.x0 + 0.004, xR = E.x1 - 0.003
  tag('COMP\nACTY', xL + 0.0105, E.y1 - 0.0125, 0.020, 0.019, !!opts.compActy)
  const compActy = root.children[root.children.length - 1]
  tag('PROG', xR - 0.0115, E.y1 - 0.0065, 0.019, 0.0055)
  digit('P1', xR - 0.0115 - pitch / 2, E.y1 - 0.0170); digit('P2', xR - 0.0115 + pitch / 2, E.y1 - 0.0170)
  const y2 = E.y1 - 0.0305
  tag('VERB', xL + 0.0105, y2 + 0.0055, 0.019, 0.0055)
  digit('V1', xL + 0.0105 - pitch / 2, y2 - 0.0050); digit('V2', xL + 0.0105 + pitch / 2, y2 - 0.0050)
  tag('NOUN', xR - 0.0115, y2 + 0.0055, 0.019, 0.0055)
  digit('N1', xR - 0.0115 - pitch / 2, y2 - 0.0050); digit('N2', xR - 0.0115 + pitch / 2, y2 - 0.0050)
  const regY = [E.y1 - 0.0525, E.y1 - 0.0680, E.y1 - 0.0835]
  for (let r = 0; r < 3; r++) {
    // the separator bar above each register
    add(root, 'DSKY EL separator bar', new T.PlaneGeometry(xR - xL - 0.006, 0.0011), M.bar, [(xL + xR) / 2 + 0.002, regY[r] + 0.0082, zs])
    const x5 = xR - 0.0045
    for (let k = 0; k < 5; k++) digit(`R${r + 1}${k + 1}`, x5 - (4 - k) * pitch, regY[r])
    sign(`R${r + 1}`, x5 - 5 * pitch - 0.0005, regY[r])
  }

  // ---- keyboard
  const K = DS.keys
  const colPitch = (K.x1 - K.x0 - K.cap) / 6
  add(root, 'DSKY key plate', new T.BoxGeometry(K.x1 - K.x0 + 0.006, 3 * K.pitchY + 0.004, 0.0015), M.keyPlate, [(K.x0 + K.x1) / 2, K.yTop - 1.5 * K.pitchY + K.pitchY / 2 - 0.002 + 0.0005, Z + 0.00075])
  const keys = {}
  for (const [label, c, r] of KEYS) {
    const x = K.x0 + K.cap / 2 + c * colPitch, y = K.yTop - K.cap / 2 - r * K.pitchY
    const key = new T.Group(); key.name = `DSKY key ${label.replace('\n', ' ')}`; key.position.set(x, y, Z + 0.0015); root.add(key)
    add(key, 'DSKY key cap', new T.BoxGeometry(K.cap, K.cap, K.h), M.key, [0, 0, K.h / 2])
    const legend = canvasMap(128, 128, (g, w, h) => {
      g.fillStyle = '#d6d6d1'; g.fillRect(0, 0, w, h)
      const lines = label.split('\n')
      const px = label.length <= 1 ? 74 : lines.length > 1 ? 34 : 36
      lines.forEach((t, k) => drawText(g, t === '-' ? '−' : t, w / 2, h * (k + 0.5) / lines.length + (lines.length > 1 ? (k ? -8 : 8) : 0), px, { color: '#151515', maxW: w * 0.86 }))
    })
    const lm = new T.MeshStandardMaterial({ name: `DSKY key legend ${label.replace('\n', ' ')}`, color: 0xffffff, map: legend, roughness: 0.45, alphaTest: 0 })
    lm.userData.kind = null
    add(key, 'DSKY key legend', new T.PlaneGeometry(K.cap * 0.86, K.cap * 0.86), legend ? lm : M.key, [0, 0, K.h + 0.0002])
    keys[label.replace('\n', ' ')] = key
  }

  // ---- display state
  const display = { prog: '', verb: '', noun: '', r1: '', r2: '', r3: '', lights: {}, compActy: !!opts.compActy }
  const setDigit = (key, ch) => { const on = SEG[ch] ?? ''; for (const k of 'abcdefg') digits[key][k].material = on.includes(k) ? M.segOn : M.segOff }
  const setPair = (keys2, s) => { s = s == null ? '' : String(s); const t = s.padStart(2, ' ').slice(-2); setDigit(keys2[0], s === '' ? ' ' : t[0]); setDigit(keys2[1], s === '' ? ' ' : t[1]) }
  const setReg = (n, s) => {
    s = s == null ? '' : String(s)
    let sg = ' '
    if (/^[+\- ]/.test(s)) { sg = s[0]; s = s.slice(1) }
    const t = s.padStart(5, ' ').slice(-5)
    for (let k = 0; k < 5; k++) setDigit(`R${n}${k + 1}`, t[k])
    signs[`R${n}`].hbar.material = sg === '+' || sg === '-' ? M.segOn : M.segOff
    signs[`R${n}`].vbar.material = sg === '+' ? M.segOn : M.segOff
  }
  const setDisplay = (d = {}) => {
    Object.assign(display, d)
    if ('prog' in d) setPair(['P1', 'P2'], d.prog)
    if ('verb' in d) setPair(['V1', 'V2'], d.verb)
    if ('noun' in d) setPair(['N1', 'N2'], d.noun)
    for (const n of [1, 2, 3]) if (`r${n}` in d) setReg(n, d[`r${n}`])
    if ('lights' in d) {
      const want = Array.isArray(d.lights) ? Object.fromEntries(d.lights.map((k) => [k, true])) : (d.lights || {})
      display.lights = want
      for (const [name, m] of Object.entries(lamps)) m.material.emissive.setHex(want[name] ? m.material.userData.on : 0x000000)
    }
    if ('compActy' in d) compActy.material.emissive.setHex(d.compActy ? compActy.material.userData.on : 0x000000)
    return display
  }
  setDisplay({ prog: '', verb: '', noun: '', r1: '', r2: '', r3: '', lights: {} })
  if (opts.alarm) {
    // the program alarm as seen in Eagle at PDI + 5 min: V05 N09 (alarm codes), R1 = 01202, PROG lit, P63 [S];
    // R2 (second alarm) 00000 and R3 (latest alarm) = the same code [E: FAILREG convention]
    setDisplay({ prog: '63', verb: '05', noun: '09', r1: ` 0${opts.alarm}`, r2: ' 00000', r3: ` 0${opts.alarm}`, lights: ['PROG'] })
  }
  const init = {}
  for (const k of ['prog', 'verb', 'noun', 'r1', 'r2', 'r3', 'lights', 'compActy']) if (k in opts) init[k] = opts[k]
  if (Object.keys(init).length) setDisplay(init)
  if (opts.finish !== false) finish(root, opts.finish)
  return { root, setDisplay, display, lamps, keys, digits, mat: M }
}

/** the GLB prop: the LM DSKY showing the 1202 program alarm (V05 N09, R1 01202, PROG lamp, P63) */
export const buildDSKY1202 = (opts = {}) => buildDSKY({ alarm: '1202', ...opts })
