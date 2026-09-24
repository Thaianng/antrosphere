import { defineConfig } from 'vite'

// satellite.js ships optional WASM/pthread workers that use top-level await.
// host 0.0.0.0: reachable from Windows / phones on the LAN, not just WSL's localhost.
export default defineConfig({ worker: { format: 'es' }, build: { target: 'es2022' }, server: { host: '0.0.0.0' }, preview: { host: '0.0.0.0' } })
