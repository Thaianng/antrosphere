import { defineConfig } from '@playwright/test'

// GPU is opt-in so CI can use the existing deterministic software path.
const gpu = process.env.GRAPHICS_TEST_USE_GPU === '1'
export default defineConfig({
  testDir: './scripts', testMatch: ['planet-visuals.spec.ts', 'system-experience.spec.ts'], workers: 1, timeout: 240000,
  expect: { timeout: 45000 }, outputDir: '/tmp/antrosphere-graphics-tests', reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:5192', viewport: { width: 960, height: 720 }, locale: 'vi-VN',
    channel: 'chromium', launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
      args: gpu ? ['--enable-gpu', '--use-gl=angle', '--use-angle=gl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
    storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:5192', localStorage: [{ name: 'lite', value: '1' }, { name: 'lang', value: 'vi' }] }] },
  },
  webServer: { command: 'npm run build && node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5192 --strictPort', url: 'http://127.0.0.1:5192', reuseExistingServer: false, timeout: 120000 },
})
