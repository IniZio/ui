import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';
import { ORIGIN, PATHS, VIEWPORTS, WORKERS } from './env.ts';

/** Gates that do not depend on the viewport run once, on desktop. The hit-area gate needs a finger. */
const DESKTOP_ONLY = /\/(contrast|coverage|csp|keyboard)\.spec\.ts$/;
const COARSE_ONLY = /\/hit-area\.spec\.ts$/;

export default defineConfig({
  testDir: resolve(import.meta.dirname, 'tests'),
  outputDir: resolve(PATHS.out, 'results'),
  fullyParallel: true,
  workers: WORKERS,
  retries: 0,
  timeout: 60_000,
  reporter: [
    ['list'],
    ['html', { outputFolder: resolve(PATHS.out, 'report'), open: 'never' }],
    ['json', { outputFile: resolve(PATHS.out, 'results.json') }],
  ],
  use: {
    baseURL: ORIGIN,
    channel: 'chrome',
    headless: true,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  },
  projects: VIEWPORTS.map((v) => ({
    name: v.name,
    testIgnore: v.coarse ? DESKTOP_ONLY : COARSE_ONLY,
    use: { viewport: { width: v.width, height: v.height }, hasTouch: v.coarse },
  })),
  webServer: {
    command: `node ${resolve(import.meta.dirname, 'server.ts')}`,
    url: `${ORIGIN}/index.json`,
    reuseExistingServer: false,
    env: { GATES_OWNER_PID: String(process.pid) },
    timeout: 30_000,
  },
});
