import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';
import { ORIGIN, PATHS, VIEWPORTS, WORKERS } from './env.ts';

/** Gates that do not depend on the viewport run once, on desktop, as does the alignment gate's self-test. The hit-area gate needs a finger. The keyboard gate runs on desktop and, for the phone tables, on phone. */
const DESKTOP_ONLY = /\/(align|contrast|coverage|csp)\.spec\.ts$/;
const COARSE_ONLY = /\/hit-area\.spec\.ts$/;
const KEYBOARD = /\/keyboard\.spec\.ts$/;
const IGNORE = {
  desktop: [COARSE_ONLY],
  tablet: [DESKTOP_ONLY, KEYBOARD],
  phone: [DESKTOP_ONLY],
} as const;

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
    testIgnore: [...IGNORE[v.name]],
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
