#!/usr/bin/env node
// Stills or frame sequences from film.html on the GPU.
//   node game/tools/shoot.mjs "idle:ker@2,at:ker@5,fly:ker@30" [--w 1280 --h 720] [--query zoom=1.2] [--out game/out/test]
//   node game/tools/shoot.mjs fly:ker --from 0 --to 60 --fps 30 --out game/out/ker        -> n%05d.jpg
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { launch } from './cdp.mjs'
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1] }, W = +arg('w', 1280), H = +arg('h', 720), out = arg('out', 'game/out/test')
const server = await createServer({ configFile: 'vite.game.config.ts', logLevel: 'error', server: { port: 5320 + Math.floor(Math.random() * 60) } }); await server.listen()
const b = await launch(['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=d3d11', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'])
try {
  await b.page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false }); await b.page.send('Page.navigate', { url: `${server.resolvedUrls.local[0]}film.html?w=${W}&h=${H}&${arg('query', '')}` })
  const gpu = await b.evaluate('new Promise((ok,no)=>{let n=0;const p=setInterval(()=>{if(window.tt){clearInterval(p);tt.ready.then(ok,e=>no(e))}else if(++n>300){clearInterval(p);no(Error("tt missing"))}},100)})', 120000); console.log('gpu', gpu)
  await mkdir(out, { recursive: true }); const grab = async () => Buffer.from((await b.page.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 }, 120000)).data, 'base64')
  if (arg('to')) { const fps = +arg('fps', 30), n0 = Math.round(+arg('from', 0) * fps), n1 = Math.round(+arg('to') * fps), T0 = Date.now(); for (let n = n0; n < n1; n++) { await b.evaluate(`tt.render(${JSON.stringify(a[0])},${n / fps})`, 120000); await writeFile(`${out}/n${String(n + 1).padStart(5, '0')}.jpg`, await grab()) } console.log(n1 - n0, 'frames', ((Date.now() - T0) / 1000).toFixed(0) + 's') }
  else for (const s of a[0].split(',')) { const [sh, t] = s.split('@'), T0 = Date.now(), r = await b.evaluate(`tt.render(${JSON.stringify(sh)},${+t})`, 120000), f = `${out}/${sh.replace(/:/g, '_')}_${t}.jpg`; await writeFile(f, await grab()); console.log(f, r.cam, Date.now() - T0 + 'ms') }
} catch (e) { console.error(String(e)); process.exitCode = 1 } finally {
  const errs = b.page.events.filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && /error|warning/.test(e.params.type))); for (const e of errs.slice(0, 4)) console.log('CONSOLE', JSON.stringify(e.params).slice(0, 1800)); await b.close(); await server.close() }
