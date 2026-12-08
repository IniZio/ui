import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';
import { ORIGIN, PATHS, VIEWPORT } from './env.ts';

export default defineConfig({
  testDir: resolve(import.meta.dirname, 'tests'),
  outputDir: resolve(PATHS.out, 'results'),
  fullyParallel: true,
  workers: Number(process.env.GATES_WORKERS ?? 4),
  retries: 0,
  timeout: 60_000,
  reporter: [['list'], ['html', { outputFolder: resolve(PATHS.out, 'report'), open: 'never' }]],
  use: {
    baseURL: ORIGIN,
    channel: 'chrome',
    headless: true,
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  },
  webServer: {
    command: `node ${resolve(import.meta.dirname, 'server.ts')}`,
    url: `${ORIGIN}/index.json`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
