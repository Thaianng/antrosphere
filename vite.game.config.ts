import { defineConfig } from 'vite'

// The space game (game/): its own page and build. film.html renders recorded flights frame by frame for videos.
export default defineConfig({ root: 'game', base: './', publicDir: 'public', build: { outDir: '../dist-game', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 1200 }, server: { port: 5311 }, preview: { port: 5312 } })
