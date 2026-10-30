import { defineConfig, type Plugin } from 'vite'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { join, normalize } from 'node:path'

// Dev only: serve locally built tile packs (.tiles/out, see scripts/tiles/build.py) at /tiles/, with HTTP range support.
const localTiles = (): Plugin => ({
  name: 'local-tiles',
  configureServer(server) {
    const root = join(process.cwd(), '.tiles/out')
    server.middlewares.use('/tiles', (req, res, next) => {
      const file = normalize(join(root, decodeURIComponent((req.url ?? '').split('?')[0])))
      if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return next()
      const size = statSync(file).size, m = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '')
      res.setHeader('Accept-Ranges', 'bytes'); res.setHeader('Access-Control-Allow-Origin', '*')
      if (!m) { res.setHeader('Content-Length', size); createReadStream(file).pipe(res); return }
      const start = +m[1], end = Math.min(m[2] ? +m[2] : size - 1, size - 1)
      res.statusCode = 206; res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`); res.setHeader('Content-Length', end - start + 1)
      createReadStream(file, { start, end }).pipe(res)
    })
  },
})

// satellite.js ships optional WASM/pthread workers that use top-level await.
// host 0.0.0.0: reachable from Windows / phones on the LAN, not just WSL's localhost.
export default defineConfig({ plugins: [localTiles()], worker: { format: 'es' }, build: { target: 'es2022' }, server: { host: '0.0.0.0' }, preview: { host: '0.0.0.0' } })
