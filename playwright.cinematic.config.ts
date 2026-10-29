import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './scripts', testMatch: ['cinematic-experience.spec.ts', 'physics-experience.spec.ts', 'header-experience.spec.ts', 'planet-visuals.spec.ts', 'solar-experience.spec.ts', 'system-experience.spec.ts', 'mercury-experience.spec.ts', 'spacecraft-experience.spec.ts', 'observatory-experience.spec.ts'], workers: 1, timeout: 240000,
  expect: { timeout: 45000 }, outputDir: '/tmp/antrosphere-cinematic-tests', reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:5188', viewport: { width: 960, height: 720 }, locale: 'vi-VN',
    channel: 'chromium', launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
    storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:5188', localStorage: [{ name: 'lite', value: '1' }, { name: 'lang', value: 'vi' }] }] },
  },
  webServer: { command: 'npm run build && node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5188 --strictPort', url: 'http://127.0.0.1:5188', reuseExistingServer: false, timeout: 120000 },
})
