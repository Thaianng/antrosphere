import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './scripts', testMatch: 'planet-experience.spec.ts', workers: 1, timeout: 240_000,
  expect: { timeout: 30_000 },
  outputDir: '/tmp/antrosphere-planets-tests', reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:5187', viewport: { width: 960, height: 640 },
    actionTimeout: 15_000,
    storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:5187', localStorage: [{ name: 'lite', value: '1' }] }] },
    // Use the full compositor; headless-shell stalls captures of tall WebGL dialogs.
    channel: 'chromium',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: { command: 'npm run build && node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5187 --strictPort', url: 'http://127.0.0.1:5187', reuseExistingServer: false },
})
