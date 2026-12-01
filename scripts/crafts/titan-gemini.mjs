// Titan II GLV (GLV-6) with Gemini spacecraft No. 6 on top, and Gemini No. 7 alone; shared by Antrosphere and the teardown
// page (browser-safe: three.js only). Metres; +y up, y = 0 at the stage I nozzle exits. Numbers: teardown/gemini-shared/
// FACTS.md (section 1a station table: y = 32.80 - d, d = metres below the spacecraft nose).
//  - one 3.05 m diameter over both stages; integral welded tanks, N2O4 forward and Aerozine-50 aft in each stage, each
//    tank with its own domes and an intertank between [S]; the OXIDIZER LINE RUNS INSIDE THE FUEL TANK (stage I a 10 in duct
//    splitting into two 7 in lines, stage II a 6 in line); only wiring raceways run outside [S];
//  - stage I: the LR87 with two chambers on one frame (10 ft 3 in tall, 8 ft 11 in wide), exits sticking out ~1.7 m below
//    the aft skirt [S]; stage II: one LR91 (9 ft 2 in) hanging inside the SKINNED interstage, with exhaust ports for the
//    fire-in-the-hole start, and a swivelling roll nozzle on the turbine exhaust [S];
//  - Gemini: a black reentry module (R&R nose 0.746 -> 0.982 m, the RCS cylinder, the beaded cabin cone to the 2.286 m heat
//    shield), two hatches with windows on +z; the white adapter cone (3.048 m base -> 2.286 m top, 2.286 m tall) holding
//    the retro section (4 spherical solid retros on a cruciform) and the equipment section, 16 OAMS thrusters flush with
//    the skin [S]. No escape tower: two ejection seats [S]. No. 6 carries the rendezvous radar in its nose; No. 7 the
//    transponder, its spiral antenna and the acquisition lights, and fuel cells in place of batteries [S].
// Paint from the GT-6 launch photo (GPN-2000-000612, GLV-6 = 62-12561): stage I white at the aft end ("12561"), a black
// roll-pattern band with four white tabs, white over the intertank, BARE ALUMINIUM over the oxidizer tank, a white ring
// at the forward end; the interstage white with round vents, then black with white tabs over the fire-in-the-hole
// ports; stage II bare aluminium; the adapter white with rows of short dark radiator lines; the reentry module black with
// UNITED STATES and the flag. Band heights read off the photo [E, +-0.3 m].
// buildTitanGemini() / buildGemini() return named groups; nothing moves by itself.
import * as T from 'three'
import { finish, markPivot, markCutaway, pivot, metresTex, foilTex } from './finish.mjs'
import { tilePair, tileTextures, OWN_RELIEF, applyOwnRelief, latheDecal, drawText, drawFlag } from './mercury.mjs'

export const TG = {
  H: 32.8, r: 1.525,
  noz: 0, skirt1: 1.73, mount1: 3.0, // stage I nozzle exits, aft skirt bottom, engine top (thrust mount) [S/D]
  fuel1: [3.0, 9.14], ox1: [11.55, 17.59], inter1: 10.4, // tank barrels (domes beyond) [S/D]
  isBase: 18.3, sep: 21.395, noz2: 19.28, // interstage bottom, separation plane, LR91 exit [S/D]
  fuel2: [21.75, 23.17], ox2: [24.33, 25.98], top2: 27.064, // stage II tanks, interface (adapter base ring) [S/D/E]
  ad: [27.064, 29.35], rAd0: 1.524, rAd1: 1.143, retroJoint: 28.55, // adapter: base, top; retro/equipment joint [S/E]
  rm: {base: 29.35, cone: 31.85, rcs: 32.25, tip: 32.8, rBase: 1.143, rCone: 0.491, rTip: 0.373, dish: 0.183}, // [S/E]
  lr87: {x: 0.68, rExit: 0.56, len: 1.95, rT: 0.17}, // two chambers 1.36 m apart [E from 8 ft 11 in width]
  lr91: {rExit: 0.8, len: 1.4, rT: 0.15}, // ablative skirt 1.40 m long; exit dia ~1.6 m [?]
}
/** body radius at height y */
export const tgR = (y) => {
  const {rm, ad} = TG
  if (y < ad[0]) return TG.r
  if (y < ad[1]) return TG.rAd0 + (TG.rAd1 - TG.rAd0) * (y - ad[0]) / (ad[1] - ad[0])
  if (y < rm.base + 0.12) return rm.rBase
  if (y < rm.cone) return rm.rBase + (rm.rCone - rm.rBase) * (y - rm.base - 0.12) / (rm.cone - rm.base - 0.12)
  if (y < rm.rcs) return rm.rCone
  return rm.rCone + (rm.rTip - rm.rCone) * (y - rm.rcs) / (rm.tip - rm.rcs)
}

function canvasTex(w, h, draw, srgb = true) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}

export const TG_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  let s = 19
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const tex = (W, H, tile, draw) => { const t = canvasTex(W, H, draw); return t ? metresTex(t, tile) : null }
  // white paint over the welded skin: smooth, faint streaks (1.2 m tile)
  const paint = tex(1024, 1024, [1.2, 1.2], (g, w, h) => {
    g.fillStyle = '#eceae4'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '120,118,110'},${0.015 + 0.03 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 30, 40 + rnd() * 300) }
  })
  // bare aluminium (stage II, stage I oxidizer tank): milled skin, a weld seam and a fainter stringer line per tile, eight
  // tiles round; circumferential weld every 2 m
  const bare = tex(1024, 1710, [2 * Math.PI * TG.r / 8, 2.0], (g, w, h) => {
    g.fillStyle = '#b9bdc1'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '70,74,80'},${0.02 + 0.035 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.5, 60 + rnd() * 500) }
    for (let i = 0; i < 40; i++) { const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 120; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(110,104,92,${0.04 + 0.05 * rnd()})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r) }
    g.fillStyle = 'rgba(80,82,86,0.55)'; g.fillRect(w * 0.5 - 3, 0, 6, h)
    g.fillStyle = 'rgba(230,232,235,0.4)'; g.fillRect(w * 0.5 + 3, 0, 2, h)
    g.fillStyle = 'rgba(80,82,86,0.25)'; g.fillRect(w * 0.13, 0, 2, h)
    g.fillStyle = 'rgba(80,82,86,0.5)'; g.fillRect(0, 0, w, 5); g.fillStyle = 'rgba(230,232,235,0.35)'; g.fillRect(0, 5, w, 2)
  })
  // the reentry module's Rene 41 shingles: 24 round, 4 rows up; fine beads along the slant, screws on the seams
  const cab = (() => {
    const rm = TG.rm
    const slant = 0.1 + Math.hypot(rm.rBase - rm.rCone, rm.cone - rm.base - 0.12)
    const Uu = Math.PI * (rm.rBase + rm.rCone) / 24
    const W = 512, H = 4096
    const pair = tilePair(W, H, (g, h) => {
      const pv = H / slant, pu = W / Uu
      g.fillStyle = '#1c1d20'; g.fillRect(0, 0, W, H)
      for (let i = 0; i < 160; i++) { const x = rnd() * W, y = rnd() * H, r = 20 + rnd() * 90; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rnd() < 0.6 ? '55,57,62' : '15,15,16'},${0.06 + 0.08 * rnd()})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r) }
      // beads: 11 per shingle, raised
      const nb = 11, bw = W / (nb + 1) * 0.5
      for (let i = 1; i <= nb; i++) {
        const x = i / (nb + 1) * W
        const gh = h.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0)
        gh.addColorStop(0, 'rgb(128,128,128)'); gh.addColorStop(0.5, 'rgb(240,240,240)'); gh.addColorStop(1, 'rgb(128,128,128)')
        h.fillStyle = gh; h.fillRect(x - bw / 2, 0, bw, H)
        g.fillStyle = 'rgba(70,72,78,0.25)'; g.fillRect(x - bw / 2, 0, bw * 0.4, H)
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + bw * 0.1, 0, bw * 0.4, H)
      }
      // seams: shingle edges (u = 0), four rows
      for (const x of [0, W]) { g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(x - 3, 0, 6, H); h.fillStyle = 'rgb(70,70,70)'; h.fillRect(x - 3, 0, 6, H) }
      for (let j = 0; j <= 4; j++) {
        const y = H - (0.1 + j * (slant - 0.1) / 4) * pv
        g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(0, y - 3, W, 6); h.fillStyle = 'rgb(60,60,60)'; h.fillRect(0, y - 3, W, 6)
        h.fillStyle = 'rgb(150,150,150)'; h.fillRect(0, y + 3, W, 6)
      }
      const screw = (x, y, rad) => { for (const dx of [0, -W, W]) { const xx = x + dx; if (xx < -rad || xx > W + rad) continue; const gh = h.createRadialGradient(xx, y, 0, xx, y, rad); gh.addColorStop(0, 'rgb(210,210,210)'); gh.addColorStop(1, 'rgb(128,128,128)'); h.fillStyle = gh; h.beginPath(); h.arc(xx, y, rad, 0, 7); h.fill(); g.fillStyle = '#3a3c40'; g.beginPath(); g.arc(xx, y, rad, 0, 7); g.fill() } }
      for (let y = 0.03 * pv; y < H; y += 0.06 * pv) screw(0, y, 0.0045 * pv)
      void pu
    })
    return tileTextures(pair, Uu, slant, 0.0015)
  })()
  // the adapter: white, rows of short dark lines (the coolant tubes under the skin), staggered (Gemini 7 from 6A)
  const stripes = tex(512, 1228, [0.25, 0.6], (g, w, h) => {
    g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '150,148,140'},${0.02 + 0.03 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 10 + rnd() * 80, 40 + rnd() * 300) }
    const lw = Math.max(2, 0.006 / 0.25 * w)
    for (let k = 0; k < 3; k++) {
      const x = (k + 0.5) / 3 * w
      for (let j = 0; j < 4; j++) {
        const y0 = ((j + (k % 2) * 0.5) / 4) * h
        g.fillStyle = 'rgba(45,45,48,0.85)'
        for (const yy of [y0, y0 - h]) g.fillRect(x - lw / 2, yy + 0.02 * h, lw, h / 4 * 0.62)
      }
    }
    g.fillStyle = 'rgba(80,80,80,0.18)'; g.fillRect(0, 0, w, 2)
  })
  const gold = foilTex({ base: '#c99b3d', seed: 7, tileM: 1.2 })
  return {
    paint: std('GLV white paint', 0xffffff, 0.5, 0.1, { map: paint }),
    bare: std('GLV bare aluminium', bare ? 0xffffff : 0xb9bdc1, 0.34, 0.8, { map: bare }),
    dark: std('GLV black paint', 0x26272a, 0.6, 0.15),
    inside: std('Tank inside', 0x9ea3a6, 0.5, 0.6, { side: T.BackSide }),
    dome: std('Tank dome', 0xb5babd, 0.4, 0.7, { side: T.DoubleSide }),
    ox: std('N2O4 (oxidizer)', 0xc76a3a, 0.15, 0.0, { transparent: true, opacity: 0.6, side: T.DoubleSide }),
    fuel: std('Aerozine-50 (fuel)', 0xe3dfb6, 0.15, 0.0, { transparent: true, opacity: 0.5, side: T.DoubleSide }),
    engine: std('Engine', 0x2f3033, 0.45, 0.75),
    ablative: std('LR91 ablative skirt', 0x5a4a3c, 0.8, 0.1),
    nozzleIn: std('Nozzle (inside)', 0x3a2c22, 0.6, 0.6, { side: T.DoubleSide }),
    pipe: std('Line', 0x9aa0a4, 0.35, 0.85),
    raceway: std('Wiring raceway', 0xd8d6cf, 0.5, 0.2),
    box: std('Equipment', 0x5d665c, 0.6, 0.3),
    shingle: (() => { const m = std('Reentry module shingles (black)', cab.map ? 0xffffff : 0x1c1d20, 0.55, 0.35, { map: cab.map }); OWN_RELIEF.set(m, cab.normal); return m })(),
    beryl: std('Beryllium shingles (black)', 0x202124, 0.45, 0.45),
    adapter: std('Adapter (white, striped)', 0xffffff, 0.55, 0.1, { map: stripes }),
    adapterIn: std('Adapter inside (gold foil)', gold ? 0xffffff : 0xc99b3d, 0.3, 0.9, { side: T.BackSide, map: gold }),
    shield: std('Heat shield (ablator)', 0x8a6a48, 0.85, 0.0),
    retro: std('Retro motor (solid)', 0x8d8f92, 0.4, 0.7),
    tankS: std('OAMS / ECS tank', 0xb9bdc0, 0.35, 0.8),
    window: std('Window', 0x0c1a24, 0.05, 0.2, { emissive: 0x05090c }),
    seat: std('Ejection seat', 0x7b7e80, 0.5, 0.6),
    suit: std('G4C pressure suit', 0xeae6da, 0.8, 0.0),
    visor: std('Helmet visor', 0x2a2015, 0.1, 0.6),
    panel: std('Instrument panel', 0x2d2f33, 0.6, 0.3),
    fairing: std('Nose fairing (fiberglass)', 0xe9e6dc, 0.6, 0.0),
    radar: std('Rendezvous radar', 0xd3c9a8, 0.5, 0.3),
    gold: std('Gold film', 0xc9a24a, 0.35, 0.9),
    lightG: std('Acquisition light', 0xfff6d0, 0.3, 0.0, { emissive: 0xfff2c0, emissiveIntensity: 0 }),
  }
}

const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const Y = new T.Vector3(0, 1, 0)

/** the Gemini spacecraft, y = 0 at the adapter base ring. opts {flight: '6' | '7', mat} -> groups adapter, retro, equipment,
 *  shield, cabin, rcs, nose, crew; hatches; lights; anchors (in its own frame) */
export function buildGemini(opts = {}) {
  const M = opts.mat ?? TG_MAT()
  const fl = opts.flight ?? '6'
  const y0 = TG.ad[0]
  const Y0 = (y) => y - y0
  const rm = TG.rm
  const root = new T.Group(); root.name = `Gemini spacecraft No. ${fl}`
  const G = {}
  const grp = (k, name, parent = root) => { const g = new T.Group(); g.name = name; parent.add(g); G[k] = g; return g }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o }
  const rA = (y) => tgR(y + y0)
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const nozzle = (g, name, at, dir, r = 0.035, len = 0.09) => {
    const m = add(g, name, new T.CylinderGeometry(r * 0.5, r, len, 12, 1, true), M.engine)
    m.position.set(...at)
    m.quaternion.setFromUnitVectors(Y, new T.Vector3(...dir).normalize())
    return m
  }

  // ======================================================================= equipment section (bottom of the adapter)
  const eq = grp('equipment', 'Equipment section')
  const yJ = Y0(TG.retroJoint)
  add(eq, 'Adapter skin (equipment section)', lathe([[rA(0), 0], [rA(yJ), yJ]], 128), M.adapter)
  add(eq, 'Adapter inside', lathe([[rA(0) - 0.02, 0], [rA(yJ) - 0.02, yJ]], 64), M.adapterIn)
  add(eq, 'Adapter base ring', new T.TorusGeometry(rA(0), 0.03, 8, 96).rotateX(Math.PI / 2), M.pipe, [0, 0.02, 0])
  add(eq, 'Blast shield (fiberglass honeycomb)', new T.CircleGeometry(rA(yJ - 0.03) - 0.021, 64).rotateX(-Math.PI / 2), M.fairing, [0, yJ - 0.03, 0])
  // OAMS propellant tanks round the axis, the ECS primary oxygen, power: batteries on No. 6, fuel cells on No. 7 [S]
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4
    add(eq, 'OAMS propellant tank', new T.CapsuleGeometry(0.17, 0.55, 6, 16), M.tankS, [0.75 * Math.cos(a), 0.55, 0.75 * Math.sin(a)])
    // strapped to the adapter's frame outboard, tied to the oxygen sphere inboard
    for (const y of [0.4, 0.7]) tube(eq, 'OAMS tank mounting strut', [0.9 * Math.cos(a), y, 0.9 * Math.sin(a)], [(rA(y) - 0.015) * Math.cos(a), y, (rA(y) - 0.015) * Math.sin(a)], 0.022, M.pipe, 8)
    tube(eq, 'Oxygen sphere strut', [0.28 * Math.cos(a), 0.6, 0.28 * Math.sin(a)], [0.6 * Math.cos(a), 0.6, 0.6 * Math.sin(a)], 0.022, M.pipe, 8)
  }
  add(eq, 'ECS primary oxygen (sphere)', new T.SphereGeometry(0.3, 24, 16), M.tankS, [0, 0.6, 0])
  if (fl === '7') {
    for (const sx of [1, -1]) add(eq, 'Fuel cell stack', new T.CylinderGeometry(0.16, 0.16, 0.6, 16), M.box, [sx * 0.42, 0.55, -0.9])
    add(eq, 'OAMS reserve fuel tank', new T.CapsuleGeometry(0.14, 0.4, 6, 14), M.tankS, [0, 0.55, 0.95])
  } else for (let k = 0; k < 3; k++) {
    const x = (k - 1) * 0.34
    add(eq, 'Silver-zinc battery', new T.BoxGeometry(0.28, 0.22, 0.36), M.box, [x, 0.25, -0.95])
    for (const dx of [-0.08, 0.08]) tube(eq, 'Battery mounting rail', [x + dx, 0.18, -1.12], [x + dx, 0.18, -Math.sqrt((rA(0.18) - 0.015) ** 2 - (x + dx) ** 2)], 0.018, M.pipe, 6)
  }
  // 10 OAMS on the base rim: 2 x 95 lbf aft-firing (push forward), 8 x 23 lbf attitude [S, clock angles ?]
  const yR = 0.22
  const oamsAft = []
  for (const sx of [1, -1]) oamsAft.push(nozzle(eq, 'OAMS 100 lbf aft thruster', [sx * 0.5 * rA(yR), yR - 0.15, 0.85 * rA(yR)], [0, -1, 0], 0.07, 0.18))
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8
    nozzle(eq, 'OAMS 25 lbf attitude thruster', [Math.cos(a) * rA(yR), yR, Math.sin(a) * rA(yR)], [Math.cos(a) * 0.3, k % 2 ? 1 : -1, Math.sin(a) * 0.3])
  }
  anchor('equipment', eq, 0, 0.6, rA(0.6))
  // the equipment section is cut off at its joint with the retro section before retrofire
  markPivot(eq, 'equipment_section', [0, yJ, 0], [0, -1, 0])
  anchor('oams', eq, 0.5 * rA(yR), yR, 0.85 * rA(yR))

  // ======================================================================= retro section (top of the adapter)
  const retro = grp('retro', 'Retro section')
  const yT = Y0(TG.ad[1])
  add(retro, 'Adapter skin (retro section)', lathe([[rA(yJ), yJ], [rA(yT), yT]], 128), M.adapter)
  add(retro, 'Adapter inside', lathe([[rA(yJ) - 0.02, yJ], [rA(yT) - 0.02, yT]], 64), M.adapterIn)
  // the cruciform with the 4 spherical retros, one per quadrant [S]
  const yC = yJ + 0.32
  for (let k = 0; k < 2; k++) add(retro, 'Retro cruciform beam', new T.BoxGeometry(2 * rA(yC) - 0.08, 0.14, 0.08), M.pipe, [0, yC, 0]).rotation.y = (k * Math.PI) / 2
  const retros = []
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4
    const g = new T.Group(); g.name = 'Retro motor (TE-M-385)'; g.position.set(0.48 * Math.cos(a), yC + 0.08, 0.48 * Math.sin(a)); retro.add(g)
    add(g, 'Retro motor case', new T.SphereGeometry(0.2, 24, 16), M.retro)
    add(g, 'Retro nozzle', lathe([[0.08, -0.34], [0.05, -0.22], [0.04, -0.15], [0, -0.14]], 20), M.engine)
    retros.push(g)
  }
  // 6 OAMS at the front of the adapter: 2 x 79 lbf forward-firing (push aft), 4 x 95 lbf radial [S]
  const yF = yT - 0.25
  for (const sx of [1, -1]) nozzle(retro, 'OAMS 85 lbf forward thruster', [sx * 0.5 * rA(yF), yF, -0.85 * rA(yF)], [0, 1, 0], 0.06, 0.15)
  const oamsRad = []
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2
    oamsRad.push(nozzle(retro, 'OAMS 100 lbf translation thruster', [Math.cos(a) * rA(yF), yF, Math.sin(a) * rA(yF)], [Math.cos(a), 0, Math.sin(a)], 0.07, 0.16))
  }
  add(retro, 'Titanium straps to the heat shield', new T.TorusGeometry(rA(yT) - 0.02, 0.02, 6, 96).rotateX(Math.PI / 2), M.pipe, [0, yT - 0.01, 0])
  anchor('retro', retro, 0.48 * Math.cos(Math.PI / 4), yC + 0.1, 0.48 * Math.sin(Math.PI / 4) + 0.2)
  // the retro section leaves the heat shield after retrofire
  markPivot(retro, 'retro_section', [0, yT, 0], [0, -1, 0])

  // ======================================================================= the reentry module
  const yB = Y0(rm.base)
  const shield = grp('shield', 'Heat shield')
  // spherical radius 144 in, dish depth 0.183 m [S], bulging aft into the adapter
  {
    const R = 3.658
    const pts = []
    for (let i = 0; i <= 16; i++) {
      const r = (rm.rBase * i) / 16
      pts.push([r, yB - (rm.dish - (R - Math.sqrt(R * R - r * r)))])
    }
    pts.push([rm.rBase, yB + 0.02])
    add(shield, 'Ablative heat shield (silicone elastomer in honeycomb)', lathe(pts, 96), M.shield)
  }
  anchor('shield', shield, 0.6, yB - 0.1, 0.6)
  const cabin = grp('cabin', 'Cabin')
  const yCn = Y0(rm.cone)
  const cabPts = [[rm.rBase, yB + 0.02], [rm.rBase, yB + 0.12], [rm.rCone, yCn]]
  add(cabin, 'Cabin shingles (Rene 41, beaded)', lathe(cabPts, 128), M.shingle)
  markCutaway(add(cabin, 'Pressure vessel', lathe(cabPts.map(([r, y]) => [r - 0.1, y]), 64), M.inside))
  // UNITED STATES and the flag on the side away from the hatches (GT-6 launch photo)
  {
    const rC = (y) => tgR(y + y0)
    cabin.add(latheDecal('Lettering UNITED STATES (white paint)', rC, yB + 0.62, yB + 0.98, Math.PI, 0.9 / rC(yB + 0.8), 0.004, 2048, 820, (g, W, H) => {
      drawText(g, 'UNITED', W / 2, H * 0.26, H * 0.4, { maxW: W * 0.9, spacing: 6 })
      drawText(g, 'STATES', W / 2, H * 0.74, H * 0.4, { maxW: W * 0.9, spacing: 6 })
    }))
    cabin.add(latheDecal('US flag (paint)', rC, yB + 0.34, yB + 0.52, Math.PI, 0.3 / rC(yB + 0.43), 0.004, 1024, 620, (g, W, H) => drawFlag(g, 4, 4, W - 8, H - 8)))
  }
  add(cabin, 'Cabin floor (large-end bulkhead)', new T.CircleGeometry(rm.rBase - 0.04, 64).rotateX(-Math.PI / 2), M.panel, [0, yB + 0.05, 0])
  // the two hatches on +z, side by side, hinged outboard, each with a window [S]
  const hatches = []
  const slope = Math.atan2(rm.rBase - rm.rCone, yCn - yB - 0.12)
  for (const sx of [1, -1]) {
    // each hatch sits on the cone at x = +-0.32, facing out along the surface normal, leaning back with the cone
    const yh = yB + 0.95
    const rh = tgR(yh + y0)
    const xh = sx * 0.32
    const pivot = new T.Group(); pivot.name = 'Hatch'
    pivot.position.set(xh, yh, Math.sqrt(Math.max(0, rh * rh - xh * xh)) - 0.035)
    pivot.rotation.set(0, Math.atan2(xh, pivot.position.z), 0)
    cabin.add(pivot)
    markPivot(pivot, `hatch_${sx > 0 ? 'right' : 'left'}`)
    const h = new T.Group(); h.name = 'Hatch panel'; h.rotation.x = -slope; pivot.add(h)
    const sh = new T.Shape()
    sh.moveTo(-0.27, -0.62); sh.lineTo(0.27, -0.62); sh.lineTo(0.2, 0.55); sh.quadraticCurveTo(0, 0.66, -0.2, 0.55); sh.lineTo(-0.27, -0.62)
    add(h, 'Hatch (black shingles)', new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }), M.beryl)
    const wg = new T.Shape()
    wg.moveTo(-0.12, -0.02); wg.lineTo(0.12, -0.02); wg.lineTo(0.09, 0.38); wg.quadraticCurveTo(0, 0.44, -0.09, 0.38); wg.lineTo(-0.12, -0.02)
    add(h, 'Window (Vycor)', new T.ExtrudeGeometry(wg, { depth: 0.012, bevelEnabled: false }), M.window, [-sx * 0.03, 0, 0.062])
    hatches.push({ pivot, sx })
  }
  // crew: two G4C suits on Weber ejection seats, backs to the heat shield, canted 12 deg outboard [S]
  const crew = grp('crew', 'Crew (Schirra, Stafford)')
  const seats = []
  for (const sx of [1, -1]) {
    const s = new T.Group(); s.name = sx > 0 ? 'Left seat (command pilot)' : 'Right seat (pilot)'
    s.position.set(sx * 0.36, yB + 0.55, 0.15); s.rotation.set(-0.5, 0, -sx * 12 * Math.PI / 180); crew.add(s)
    add(s, 'Ejection seat back', new T.BoxGeometry(0.5, 1.15, 0.08), M.seat, [0, 0.25, -0.24])
    add(s, 'Seat pan', new T.BoxGeometry(0.5, 0.08, 0.45), M.seat, [0, -0.3, -0.02])
    add(s, 'Rocat catapult', new T.CylinderGeometry(0.05, 0.05, 0.9, 10), M.pipe, [0, 0.2, -0.32])
    add(s, 'Torso', new T.CapsuleGeometry(0.17, 0.42, 6, 14), M.suit, [0, 0.28, -0.08])
    add(s, 'Helmet', new T.SphereGeometry(0.15, 20, 14), M.suit, [0, 0.82, -0.06])
    add(s, 'Visor', new T.SphereGeometry(0.135, 20, 14, -0.9, 1.8, 0.6, 1.2), M.visor, [0, 0.82, -0.02]).rotation.y = Math.PI
    add(s, 'Thighs', new T.CapsuleGeometry(0.08, 0.38, 4, 10), M.suit, [0.1, -0.18, 0.22]).rotation.x = Math.PI / 2
    add(s, 'Thighs', new T.CapsuleGeometry(0.08, 0.38, 4, 10), M.suit, [-0.1, -0.18, 0.22]).rotation.x = Math.PI / 2
    seats.push(s)
  }
  add(crew, 'Instrument panel', new T.BoxGeometry(1.1, 0.06, 0.5), M.panel, [0, yB + 1.55, 0.25]).rotation.x = -0.9
  anchor('crew', crew, 0.36, yB + 0.95, 0.3)
  anchor('hatch', cabin, 0.62, yB + 1.0, tgR(rm.base + 1.0) * 0.95)
  // the RCS cylinder: two rings of 8 x 25 lbf [S]
  const rcs = grp('rcs', 'RCS section')
  const yRc = Y0(rm.rcs)
  add(rcs, 'RCS section (beryllium shingles)', lathe([[rm.rCone, yCn], [rm.rCone, yRc]], 96), M.beryl)
  for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + ring * 0.2
    nozzle(rcs, 'RCS thruster', [Math.cos(a) * rm.rCone, yCn + 0.12 + ring * 0.16, Math.sin(a) * rm.rCone], [Math.cos(a), 0, Math.sin(a)], 0.025, 0.05)
  }
  anchor('rcs', rcs, 0, yCn + 0.2, rm.rCone)
  // the R&R nose: a frustum with a flat top; No. 6 carries the radar dish under the fiberglass fairing [S]
  const nose = grp('nose', 'Rendezvous & recovery section')
  const yTip = Y0(rm.tip)
  add(nose, 'R&R section (beryllium)', lathe([[rm.rCone, yRc], [rm.rTip, yTip], [0, yTip]], 96), M.beryl)
  const fairing = add(pivot(nose, 'nose_fairing', [0, yTip, 0], [0, 1, 0]), 'Nose fairing (ejected in orbit)', lathe([[rm.rTip + 0.01, yTip - 0.02], [rm.rTip * 0.75, yTip + 0.32], [0.12, yTip + 0.42], [0, yTip + 0.44]], 48), M.fairing)
  fairing.position.y = -yTip
  const lights = []
  if (fl === '6') {
    add(nose, 'Rendezvous radar antenna', lathe([[0.22, 0], [0.18, 0.06], [0, 0.08]], 32), M.radar, [0, yTip + 0.01, 0])
  } else {
    // the transponder's spiral antenna and the acquisition lights (and a docking light) [S]
    add(nose, 'Radar transponder spiral antenna', new T.CylinderGeometry(0.1, 0.12, 0.08, 24), M.gold, [0.12, yTip + 0.04, 0])
    for (const [x, z] of [[-0.2, 0.1], [-0.2, -0.1]]) lights.push(add(nose, 'Acquisition light', new T.SphereGeometry(0.04, 12, 8), M.lightG, [x, yTip + 0.03, z]))
  }
  anchor('nose', nose, 0, yTip - 0.15, rm.rTip)
  // the R&R section (with the main chute) comes off at its joint with the RCS section
  markPivot(nose, 'rr_section', [0, yRc, 0], [0, 1, 0])
  finish(root, opts.finish)
  applyOwnRelief(root)
  return { root, groups: G, anchors, hatches, seats, retros, oamsAft, oamsRad, fairing, lights, mats: M }
}

/** the whole stack on the pad: Titan II GLV-6 + Gemini 6. Returns {root, groups, gemini, spacecraft, levels, anchors, ports} */
export function buildTitanGemini(opts = {}) {
  const M = opts.mat ?? TG_MAT()
  const root = new T.Group(); root.name = 'Titan II GLV-6 + Gemini 6'
  root.userData = { units: 'metres', origin: 'stage I nozzle exits on the axis', up: '+y', heightMetres: TG.H }
  const G = {}
  const grp = (k, name, parent = root) => { const g = new T.Group(); g.name = name; parent.add(g); G[k] = g; return g }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o }
  const R = TG.r
  const dome = (y, rise, r, up = 1, seg = 64) => lathe(Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [r * Math.sin(u * Math.PI / 2), y + up * rise * Math.cos(u * Math.PI / 2)] }), seg)
  const levels = {}
  /** a liquid between y0 and y1 in a tank with elliptic domes of rise `rise`; set(f) moves its surface */
  const liquid = (g, k, name, mat, y0, y1, rise) => {
    const pts = [[0, y0 - rise * 0.92]]
    for (let i = 1; i <= 8; i++) { const u = i / 8; pts.push([(R - 0.03) * Math.sin(u * Math.PI / 2), y0 - rise * 0.92 * Math.cos(u * Math.PI / 2)]) }
    pts.push([R - 0.03, y1])
    for (let i = 1; i <= 8; i++) { const u = i / 8; pts.push([(R - 0.03) * Math.cos(u * Math.PI / 2), y1 + rise * 0.92 * Math.sin(u * Math.PI / 2)]) }
    const body = add(g, name, lathe(pts, 64), mat.clone())
    const lo = y0 - rise * 0.92, hi = y1 + rise * 0.92
    const plane = new T.Plane(new T.Vector3(0, -1, 0), hi)
    body.material.clippingPlanes = [plane]
    levels[k] = { y0: lo, y1: hi, plane, mesh: body, set(f) { this.plane.constant = this.y0 + (this.y1 - this.y0) * Math.max(0, Math.min(1, f)); body.visible = f > 0.002 } }
  }
  /** a bell + chamber + turbopump, exit at y0 */
  const bell = (g, name, x, z, y0, rE, len, rT, mat = M.engine) => {
    const yt = y0 + len
    add(g, `${name} nozzle`, lathe([[rE, y0], [rE * 0.8, y0 + len * 0.4], [rT * 1.7, y0 + len * 0.82], [rT, yt], [rT * 1.5, yt + 0.12], [rT * 1.6, yt + 0.5], [rT * 1.1, yt + 0.66], [0, yt + 0.68]], 48), mat, [x, 0, z])
    add(g, `${name} nozzle inside`, lathe([[rE - 0.012, y0 + 0.01], [rE * 0.8 - 0.012, y0 + len * 0.4], [rT * 1.7 - 0.012, y0 + len * 0.82], [rT - 0.012, yt]], 40), M.nozzleIn, [x, 0, z])
    return yt
  }

  // ======================================================================= stage I
  const s1 = grp('stage1', 'Stage I')
  add(s1, 'Stage I skin', lathe([[R, TG.skirt1], [R, TG.isBase]], 160), M.paint)
  markCutaway(add(s1, 'Stage I inside', lathe([[R - 0.02, TG.skirt1], [R - 0.02, TG.isBase]], 64), M.inside))
  // paint over the white skin (bands 3 mm proud): the roll pattern, the bare oxidizer tank, the serial
  const band = (g, name, y0, y1, mat, phi0 = 0, len = Math.PI * 2, r = R + 0.003) => add(g, name, new T.LatheGeometry([new T.Vector2(r, y0), new T.Vector2(r, y1)], Math.max(8, Math.ceil(len / (Math.PI * 2) * 160)), phi0, len), mat)
  const TAB = 1.2 / R // a white tab ~1.2 m wide
  const rollBand = (g, y0, yTab, y1) => {
    if (y1 > yTab) band(g, 'Roll pattern band (black paint)', yTab, y1, M.dark)
    for (let k = 0; k < 4; k++) band(g, 'Roll pattern (black paint)', y0, yTab, M.dark, k * Math.PI / 2 + TAB / 2, Math.PI / 2 - TAB)
  }
  rollBand(s1, 2.7, 7.3, 8.06)
  band(s1, 'Oxidizer tank (bare aluminium)', 11.5, 17.9, M.bare)
  for (const phi of [Math.PI / 2, -Math.PI / 2]) s1.add(latheDecal('Serial 12561 (black paint)', () => R, 1.95, 2.5, phi, 1.1 / R, 0.003, 1024, 512, (g, W, H) => drawText(g, '12561', W / 2, H / 2, H * 0.8, { color: '#16171a', maxW: W * 0.96 })))
  add(s1, 'Engine heat shield', new T.CircleGeometry(R, 64).rotateX(Math.PI / 2), M.dark, [0, TG.skirt1 + 0.02, 0])
  // the oxidizer tank forward, the fuel tank aft with its aft cone, an intertank between [S]
  markCutaway(add(s1, 'Oxidizer tank forward dome', dome(TG.ox1[1], 0.75, R - 0.02), M.dome))
  markCutaway(add(s1, 'Oxidizer tank aft dome', dome(TG.ox1[0], 0.75, R - 0.02, -1), M.dome))
  markCutaway(add(s1, 'Fuel tank forward dome', dome(TG.fuel1[1], 0.75, R - 0.02), M.dome))
  markCutaway(add(s1, 'Fuel tank aft cone', lathe([[R - 0.02, TG.fuel1[0] + 0.9], [0.35, TG.fuel1[0]], [0, TG.fuel1[0] - 0.05]], 48), M.dome))
  markCutaway(add(s1, 'Intertank ring', new T.TorusGeometry(R - 0.03, 0.04, 6, 96).rotateX(Math.PI / 2), M.pipe, [0, TG.inter1, 0]))
  liquid(s1, 'ox1', 'N2O4, stage I', M.ox, TG.ox1[0], TG.ox1[1], 0.75)
  liquid(s1, 'fuel1', 'Aerozine-50, stage I', M.fuel, TG.fuel1[0] + 0.85, TG.fuel1[1], 0.75)
  // the oxidizer duct: 10 in from the oxidizer tank's aft dome down THROUGH the fuel tank, then two 7 in lines [S]
  markCutaway(tube(s1, 'Oxidizer duct (10 in, inside the fuel tank)', [0, TG.ox1[0] - 0.75, 0], [0, TG.fuel1[0] + 0.25, 0], 0.127, M.pipe, 16))
  for (const sx of [1, -1]) tube(s1, 'Oxidizer line (7 in)', [0, TG.fuel1[0] + 0.25, 0], [sx * TG.lr87.x, TG.mount1 + 0.45, 0.12], 0.089, M.pipe, 12)
  tube(s1, 'Fuel line', [0.4, TG.fuel1[0] + 0.1, -0.2], [0.55, TG.mount1 + 0.45, -0.25], 0.08, M.pipe, 10)
  tube(s1, 'Wiring raceway (outside)', [0, TG.skirt1 + 0.4, R + 0.05], [0, TG.isBase - 0.2, R + 0.05], 0.06, M.raceway, 6)
  // the LR87: two chambers on one frame, each with its turbopump and gas generator [S]
  const eng1 = grp('engine1', 'LR87-AJ-7 (two chambers)', s1)
  const L = TG.lr87
  const chambers = []
  for (const sx of [1, -1]) {
    const c = new T.Group(); c.name = 'LR87 chamber (gimbals)'; c.position.set(sx * L.x, TG.mount1, 0); eng1.add(c)
    markPivot(c, `lr87_chamber_${sx > 0 ? 'px' : 'nx'}`, null, [1, 0, 0])
    const y0 = -TG.mount1
    bell(c, 'LR87 chamber', 0, 0, y0, L.rExit, L.len, L.rT)
    add(c, 'Turbopump', new T.CylinderGeometry(0.17, 0.17, 0.5, 16), M.engine, [sx * 0.28, y0 + L.len + 0.45, 0.3]).rotation.x = Math.PI / 2
    add(c, 'Gas generator', new T.CylinderGeometry(0.07, 0.07, 0.3, 12), M.engine, [sx * 0.35, y0 + L.len + 0.2, -0.3])
    tube(c, 'Gas generator to turbine duct', [sx * 0.35, y0 + L.len + 0.33, -0.3], [sx * 0.28, y0 + L.len + 0.45, 0.08], 0.045, M.engine, 10)
    chambers.push(c)
  }
  add(eng1, 'Thrust frame', new T.BoxGeometry(1.9, 0.14, 0.5), M.pipe, [0, TG.mount1 - 0.05, 0])
  anchor('ox1', s1, 0, 14.6, R)
  anchor('fuel1', s1, 0, 6.2, R)
  anchor('oxDuct', s1, 0, 7.5, 0.13)
  anchor('lr87', eng1, L.x + 0.5, 0.9, 0.3)
  anchor('raceway', s1, 0, 12.5, R + 0.08)
  // staging: stage I (with the interstage) drops away at the separation plane
  markPivot(s1, 'stage1', [0, TG.sep, 0], [0, -1, 0])

  // ======================================================================= interstage (skinned, with ports) [S]
  const is = grp('interstage', 'Interstage')
  add(is, 'Interstage aft ring (white)', lathe([[R, TG.isBase], [R, 18.95]], 128), M.paint)
  add(is, 'Interstage skin', lathe([[R, 18.95], [R, TG.sep]], 128), M.dark)
  markCutaway(add(is, 'Interstage inside', lathe([[R - 0.02, TG.isBase], [R - 0.02, TG.sep]], 64), M.inside))
  // the round vents in the white ring, the white tabs over the black (paint)
  is.add(latheDecal('Interstage vents (dark)', () => R, 18.5, 18.85, 0, Math.PI * 2, 0.003, 4096, 128, (g, W, H) => {
    g.fillStyle = '#121214'
    for (let k = 0; k < 24; k++) { g.beginPath(); g.ellipse((k + 0.5) / 24 * W, H / 2, H * 0.36, H * 0.42, 0, 0, 7); g.fill() }
  }, { roughness: 0.8 }))
  for (let k = 0; k < 4; k++) add(is, 'Roll pattern tab (white paint)', new T.LatheGeometry([new T.Vector2(R + 0.003, 19.95), new T.Vector2(R + 0.003, 21.3)], 12, k * Math.PI / 2 - TAB / 2, TAB), M.paint)
  markPivot(is, 'interstage', [0, TG.sep, 0], [0, -1, 0])
  const ports = []
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8
    const p = add(is, 'Exhaust port (fire in the hole)', new T.BoxGeometry(0.34, 0.7, 0.06), M.nozzleIn, [Math.cos(a) * (R + 0.01), TG.isBase + 1.05, Math.sin(a) * (R + 0.01)])
    p.rotation.y = -a + Math.PI / 2
    ports.push(p)
  }
  anchor('interstage', is, 0, TG.isBase + 1.05, R + 0.05)

  // ======================================================================= stage II
  const s2 = grp('stage2', 'Stage II')
  add(s2, 'Stage II skin', lathe([[R, TG.sep], [R, TG.top2]], 160), M.bare)
  markCutaway(add(s2, 'Stage II inside', lathe([[R - 0.02, TG.sep], [R - 0.02, TG.top2]], 64), M.inside))
  s2.add(latheDecal('Serial 2561 (black paint)', () => R, 23.0, 23.45, Math.PI / 2, 0.9 / R, 0.003, 1024, 512, (g, W, H) => drawText(g, '2561', W / 2, H / 2, H * 0.8, { color: '#16171a', maxW: W * 0.96 })))
  add(s2, 'Forward oxidizer skirt ring (120 in)', new T.TorusGeometry(R, 0.03, 6, 96).rotateX(Math.PI / 2), M.pipe, [0, TG.top2 - 0.02, 0])
  markCutaway(add(s2, 'Oxidizer tank forward dome', dome(TG.ox2[1], 0.62, R - 0.02), M.dome))
  markCutaway(add(s2, 'Oxidizer tank aft dome', dome(TG.ox2[0], 0.62, R - 0.02, -1), M.dome))
  markCutaway(add(s2, 'Fuel tank forward dome', dome(TG.fuel2[1], 0.62, R - 0.02), M.dome))
  markCutaway(add(s2, 'Fuel tank aft dome', dome(TG.fuel2[0], 0.62, R - 0.02, -1), M.dome))
  liquid(s2, 'ox2', 'N2O4, stage II', M.ox, TG.ox2[0], TG.ox2[1], 0.62)
  liquid(s2, 'fuel2', 'Aerozine-50, stage II', M.fuel, TG.fuel2[0], TG.fuel2[1], 0.62)
  markCutaway(tube(s2, 'Oxidizer line (6 in, inside the fuel tank)', [0, TG.ox2[0] - 0.62, 0], [0, TG.sep - 0.35, 0], 0.076, M.pipe, 12))
  // equipment trusses (guidance, autopilot, MDS) inside stage II's forward skirt [S]
  for (let k = 0; k < 3; k++) add(s2, 'Guidance / autopilot / MDS equipment', new T.BoxGeometry(0.42, 0.3, 0.3), M.box, [(k - 1) * 0.6, TG.top2 - 0.5, 0.9])
  const eng2 = grp('engine2', 'LR91-AJ-7', s2)
  const L2 = TG.lr91
  const yE2 = bell(eng2, 'LR91 chamber', 0, 0, TG.noz2 + 0.0, L2.rExit, TG.sep - 0.25 - TG.noz2, L2.rT)
  add(eng2, 'LR91 ablative skirt', lathe([[L2.rExit + 0.008, TG.noz2], [L2.rExit * 0.84, TG.noz2 + L2.len]], 64), M.ablative)
  add(eng2, 'Turbopump', new T.CylinderGeometry(0.13, 0.13, 0.4, 14), M.engine, [0.32, yE2 + 0.2, 0.25]).rotation.x = Math.PI / 2
  const roll = new T.Group(); roll.name = 'Roll nozzle (turbine exhaust)'; roll.position.set(-0.55, TG.sep - 0.1, 0.0); eng2.add(roll)
  markPivot(roll, 'roll_nozzle', null, [0, 1, 0])
  add(roll, 'Roll nozzle', lathe([[0.07, -0.25], [0.04, -0.08], [0.06, 0], [0, 0.05]], 16), M.engine)
  anchor('ox2', s2, 0, 25.2, R)
  anchor('fuel2', s2, 0, 22.4, R)
  anchor('lr91', eng2, L2.rExit, TG.noz2 + 0.7, 0)
  anchor('rollNoz', eng2, -0.6, TG.sep - 0.3, 0)
  anchor('mds', s2, 0, TG.top2 - 0.5, 1.1)
  markPivot(s2, 'stage2', [0, TG.sep, 0], [0, 1, 0])

  // ======================================================================= the spacecraft
  const gemini = buildGemini({ flight: '6', mat: opts.geminiMat ?? M })
  const spacecraft = new T.Group(); spacecraft.name = 'Spacecraft'; spacecraft.position.y = TG.ad[0]; root.add(spacecraft)
  spacecraft.add(gemini.root)
  // the spacecraft (adapter and all) leaves stage II at the adapter base ring
  markPivot(spacecraft, 'spacecraft', null, [0, 1, 0])
  finish(root, opts.finish)
  applyOwnRelief(root)
  return { root, groups: G, gemini, spacecraft, levels, anchors, ports, chambers, roll, mats: M }
}
