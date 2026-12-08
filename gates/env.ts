import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';

/** GATES_PORT lets several worktrees run the gates at once. */
export const PORT = Number(process.env.GATES_PORT ?? 4830);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error(`GATES_PORT must be a port number, got ${process.env.GATES_PORT}`);
}

/** Chrome is the heavy process here, so one worker per two cores. GATES_WORKERS overrides. */
export const WORKERS = Number(
  process.env.GATES_WORKERS ?? Math.max(1, availableParallelism() >> 1),
);
if (!Number.isInteger(WORKERS) || WORKERS < 1) {
  throw new Error(`GATES_WORKERS must be a positive integer, got ${process.env.GATES_WORKERS}`);
}

export const ORIGIN = `http://127.0.0.1:${PORT}`;

export const ROOT = resolve(import.meta.dirname, '..');
export const PATHS = {
  components: resolve(ROOT, 'src/components'),
  dist: resolve(ROOT, 'dist'),
  storybook: resolve(ROOT, 'storybook-static'),
  themes: resolve(ROOT, 'fixtures/themes'),
  specimen: resolve(ROOT, 'src/storybook'),
  fonts: resolve(ROOT, 'node_modules/@fontsource'),
  preview: resolve(ROOT, '.storybook/preview.tsx'),
  out: resolve(ROOT, 'gates/.out'),
  index: resolve(ROOT, 'src/index.ts'),
  guest: resolve(ROOT, 'gates/guest'),
} as const;

export const THEMES = ['default', 'review', 'host', 'moor', 'authgear', 'workflow'] as const;
export const SCHEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
export type Scheme = (typeof SCHEMES)[number];

export const MATRIX = THEMES.flatMap((theme) => SCHEMES.map((scheme) => ({ theme, scheme })));

export const VIEWPORT = { width: 1280, height: 900 } as const;

/** The only policy a plain-HTML product page gets in these gates. */
export const FIXTURE_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'";

export const storyUrl = (id: string, theme: Theme, scheme: Scheme) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${theme};scheme:${scheme}`;

export const fixtureUrl = (name: string, theme: Theme, scheme: Scheme) =>
  `/fixture/${name}?theme=${theme}&scheme=${scheme}`;

/** A fixture inside the hostile host of gates/guest, in one load order or with the host alone. */
export const guestUrl = (mode: string, name: string) =>
  `/guest/${mode}/${name}?theme=default&scheme=light`;

/** A host page with no fixture inside it: only the stylesheets and the theme attributes. */
export const tokensUrl = (theme: Theme, scheme: Scheme) =>
  `/tokens?theme=${theme}&scheme=${scheme}`;
