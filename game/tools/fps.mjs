#!/usr/bin/env node
// Frames per second in real time, at the title, in powered flight and at the test stand: node game/tools/fps.mjs [--w 1920 --h 1080]
import { createServer } from 'vite'
import { launch } from './cdp.mjs'
const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1] }
const server = await createServer({ configFile: 'vite.game.config.ts', logLevel: 'error', server: { port: 5450 } }); await server.listen()
const b = await launch(['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=d3d11', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-vsync', '--disable-frame-rate-limit'])
try {
  await b.page.send('Emulation.setDeviceMetricsOverride', { width: +arg('w', 1920), height: +arg('h', 1080), deviceScaleFactor: 1, mobile: false }); await b.page.send('Page.navigate', { url: `${server.resolvedUrls.local[0]}?new` })
  await b.evaluate('new Promise((ok,no)=>{let n=0;const p=setInterval(()=>{if(window.game){clearInterval(p);ok(1)}else if(++n>600){clearInterval(p);no(Error("not loaded"))}},100)})', 90000)
  const fps = name => b.evaluate(`new Promise(ok=>{let n=0,t0=0,last=0,worst=0;const f=t=>{if(!t0)t0=last=t;worst=Math.max(worst,t-last);last=t;n++;if(t-t0>4000)ok(${JSON.stringify(name)}+': '+Math.round((n-1)/(t-t0)*1000)+' fps, slowest frame '+Math.round(worst)+' ms');else requestAnimationFrame(f)};requestAnimationFrame(f)})`, 60000)
  const js = x => b.evaluate(x)
  console.log(await fps('title')); await js(`document.querySelector('#go').click();game.S.q.bp=1;document.querySelector('[data-t="3"]').click();document.querySelector('#launch').click()`); await new Promise(r => setTimeout(r, 3600)); console.log(await fps('lift-off')); console.log(await fps('ascent'))
} finally { await b.close(); await server.close() }
