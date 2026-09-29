import { defineConfig } from 'vite'

// The sky calendar side site (lunar calendar, solar terms, the sky on your birthday): its own page and build, sharing src/.
export default defineConfig({ root: 'lich', publicDir: 'public', build: { outDir: '../dist-lich', emptyOutDir: true, target: 'es2022' }, server: { host: '0.0.0.0', port: 5301 }, preview: { host: '0.0.0.0', port: 5302 } })
