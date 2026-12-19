// Frame-by-frame renderer for videos and for checking the picture: window.tt.render(scene, seconds).
import { World } from './world.ts'
import { Show, autoWarp, type CamKey } from './show.ts'
import { setLogo } from './rocket.ts'
import { Flight, type Build, type Cmd, type StageBuild } from './sim.ts'
import { MISSIONS, type FuelId } from './data.ts'

const q = new URLSearchParams(location.search), W = +(q.get('w') ?? innerWidth), H = +(q.get('h') ?? innerHeight)
const w = new World(document.getElementById('view') as HTMLCanvasElement, true), im = new Image(); im.src = './tex/logo.png'
const S = (fuel: FuelId, prop: number, engines: number): StageBuild => ({ fuel, prop, engines }), all = (v: number) => ({ bp: v, eth: v, ker: v, hyd: v }), T = { bp: true, eth: true, ker: true, hyd: true }
const B = (stages: StageBuild[], payload: number, tested = T): Build => ({ stages, payload, q: all(1), tested })
export const PRESETS: Record<string, { b: Build; kind: 'up' | 'orbit'; cmds?: Cmd[] }> = {
  bp: { b: B([S('bp', 20, 6)], 50), kind: 'up' }, eth: { b: B([S('eth', 8, 1)], 50), kind: 'up' }, boom: { b: B([S('eth', 8, 1)], 50, { ...T, eth: false }), kind: 'up' },
  ker: { b: B([S('ker', 60, 1), S('ker', 9, 1)], 90), kind: 'orbit' }, hyd: { b: B([S('hyd', 40, 1), S('hyd', 5, 1)], 90), kind: 'orbit' }, big: { b: B([S('eth', 150, 9), S('eth', 24, 6), S('eth', 3, 1)], 90), kind: 'orbit' },
  wind: { b: B([S('eth', 8, 1)], 50), kind: 'up', cmds: [{ t: 30, k: 'pitch', v: 80 }] }
}
let show: Show; const flights: Record<string, { f: Flight; map: number[] }> = {}
/** Screen time → flight time, with the same pacing rule as the live game. */
function pace(f: Flight, tail = 8) { const m = [0]; let t = 0, k = 1; const end = f.over ? f.t + tail : f.t; while (t < end && m.length < 60 * 60 * 12) { k += (autoWarp(f, t) - k) * 0.06; t += k / 60; m.push(t) } return m }
function flight(name: string) { if (!flights[name]) { const p = PRESETS[name], f = new Flight(p.b, p.kind, p.cmds ? p.cmds.slice() : [{ t: 0, k: 'auto', v: 1 }]); f.run(p.kind === 'up' ? 900 : 1200); flights[name] = { f, map: pace(f) } } return flights[name] }
const tt = {
  shots: { idle: 10, test: 10, balloon: 20, cannon: 20, flight: 600 }, ready: (async () => { await Promise.all([w.load('./'), document.fonts.load('700 40px "Space Grotesk"'), im.decode()]); setLogo(im); w.size(W, H, +(q.get('dpr') ?? 1)); show = new Show(w); show.portrait = H > W; return w.r.getContext().getParameter(w.r.getContext().getExtension('WEBGL_debug_renderer_info')!.UNMASKED_RENDERER_WEBGL) as string })(),
  render(shot: string, t: number) {
    const [k, a = '', cam = ''] = shot.split(':'); show.yaw = +(q.get('yaw') ?? 0); show.tilt = +(q.get('tilt') ?? 0); show.zoom = +(q.get('zoom') ?? 1); if (q.get('keep') !== '1') show.resetPose()
    if (k === 'idle') { const p = PRESETS[a || 'ker']; show.setRocket(p.b, p.kind); show.idle(t, 1) }
    else if (k === 'test') show.test((a || 'ker') as FuelId, Math.min(1, t / 2), cam ? t : -1, t, 1)
    else if (k === 'balloon') show.ride(Math.min(33000, t * 1650), t)
    else if (k === 'cannon') { const sh = [5000, 7000, 7790].map(v => ({ s: Show.shot(v), col: [0xff5a1f, 0xffc21f, 0x53e0ff][[5000, 7000, 7790].indexOf(v)] })); show.cannon(sh, t * 400, t, 1) }
    else if (k === 'at') { show.cam = (cam || 'auto') as CamKey; show.flight(flight(a).f, t, t) }   // flight seconds
    else { const F = flight(a); show.cam = (cam || 'auto') as CamKey; show.flight(F.f, F.map[Math.min(F.map.length - 1, Math.round(t * 60))], t) }   // screen seconds
    return { t, cam: show.shown }
  },
  length: (a: string) => flight(a).map.length / 60, events: (a: string) => flight(a).f.events, load(name: string, p: { b: Build; kind: 'up' | 'orbit'; cmds: Cmd[] }) { PRESETS[name] = p; delete flights[name] }
}
;(window as any).tt = tt; void MISSIONS
