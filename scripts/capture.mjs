// Render a deterministic PNG sequence from the running app (npm run dev), for video editing.
//   node scripts/capture.mjs --hash mars --seconds 4 --fps 30 --scale 2 --out out/frames/mars [--setup "atlas.go('mars')"]
// Each frame advances exactly 1/fps of app time and waits until its streamed terrain is in, so slow tiles never
// show as blur. Set CHROME to a Chrome binary and CHROME_ARGS for GPU flags (default: system GPU via ANGLE).
// Frames hold the WebGL view only (no HTML labels or panels).
// Encode: ffmpeg -framerate 30 -i out/frames/mars/%05d.png -c:v libx264 -crf 12 -pix_fmt yuv420p mars.mp4
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
const { values: o } = parseArgs({ options: { url: { type: 'string', default: 'http://localhost:5173/' }, hash: { type: 'string', default: '' }, seconds: { type: 'string', default: '4' }, fps: { type: 'string', default: '30' }, scale: { type: 'string', default: '2' }, width: { type: 'string', default: '1920' }, height: { type: 'string', default: '1080' }, quality: { type: 'string', default: 'cinematic' }, out: { type: 'string', default: 'out/frames' }, setup: { type: 'string', default: '' } } })
const fps = +o.fps, frames = Math.round(+o.seconds * fps)
mkdirSync(o.out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: (process.env.CHROME_ARGS ?? '--ignore-gpu-blocklist --enable-gpu-rasterization --use-angle=default').split(' ').filter(Boolean) })
const page = await browser.newPage({ viewport: { width: +o.width, height: +o.height } })
page.on('pageerror', (e) => console.error('page error:', e.message))
await page.addInitScript((q) => localStorage.setItem('graphics-quality', q), o.quality)
await page.goto(o.url + (o.hash ? '#' + o.hash : ''))
await page.waitForFunction(() => window.atlas && !window.atlas.state().flying, null, { timeout: 120000 })
if (o.setup) { await page.evaluate(o.setup); await page.waitForTimeout(500); await page.waitForFunction(() => !window.atlas.state().flying, null, { timeout: 120000 }) }
await page.evaluate((s) => window.atlas.capture.start(s), +o.scale)
for (let i = 0; i < frames; i++) {
  const png = await page.evaluate((dt) => window.atlas.capture.step(dt), 1 / fps)
  writeFileSync(`${o.out}/${String(i).padStart(5, '0')}.png`, Buffer.from(png.split(',')[1], 'base64'))
  process.stdout.write(`\rframe ${i + 1}/${frames}`)
}
console.log(`\n${frames} frames → ${o.out}`)
await page.evaluate(() => window.atlas.capture.stop())
await browser.close()
