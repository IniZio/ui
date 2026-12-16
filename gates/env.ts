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

export type ThemePair = { theme: Theme; scheme: Scheme };

export const MATRIX: readonly ThemePair[] = THEMES.flatMap((theme) =>
  SCHEMES.map((scheme) => ({ theme, scheme })),
);

/**
 * The knobs a theme sets, by what they can move. A geometry knob changes a font family, a type
 * size or a row height, so it can move a measured size. A colour knob changes colours only. Every knob in
 * public-api.lock is in one list, and test/geometry-pairs.test.mjs fails for one in neither.
 */
export const KNOBS = {
  geometry: [
    '--k-font-text',
    '--k-font-title',
    '--k-title-serif',
    '--k-density',
    '--k-font-mono',
    '--k-radius',
    '--k-title-size',
    '--k-title-weight',
    '--k-weight-text',
    '--k-weight-strong',
  ],
  colour: [
    '--k-hue',
    '--k-chroma',
    '--k-accent-hue',
    '--k-primary',
    '--k-canvas-chroma',
    '--k-accent-chroma',
  ],
} as const;

/**
 * The pairs that measure geometry. Only moor sets geometry knobs, the title face and the serif
 * title scale, so moor runs in both schemes. The default theme leaves every knob at its default
 * and is the reference the density rows are written against. Light and dark differ only in colour.
 */
export const GEOMETRY_PAIRS = [
  { theme: 'default', scheme: 'light' },
  { theme: 'moor', scheme: 'light' },
  { theme: 'moor', scheme: 'dark' },
] as const satisfies readonly ThemePair[];

/** Which pairs a gate walks: every pair of the viewport, or the pairs that cover geometry. */
export type PairScope = 'every' | 'geometry';

const DEFAULT_PAIRS = MATRIX.filter(({ theme }) => theme === 'default');

/**
 * The viewports the gates run at. Desktop takes a mouse and the full theme matrix, with geometry
 * measured on GEOMETRY_PAIRS. Tablet and phone take a finger, so (pointer: coarse) matches, and the
 * default theme in both schemes for every gate.
 */
export const VIEWPORTS = [
  {
    name: 'desktop',
    width: 1280,
    height: 900,
    coarse: false,
    pairs: { every: MATRIX, geometry: GEOMETRY_PAIRS },
  },
  {
    name: 'tablet',
    width: 820,
    height: 1180,
    coarse: true,
    pairs: { every: DEFAULT_PAIRS, geometry: DEFAULT_PAIRS },
  },
  {
    name: 'phone',
    width: 390,
    height: 844,
    coarse: true,
    pairs: { every: DEFAULT_PAIRS, geometry: DEFAULT_PAIRS },
  },
] as const satisfies readonly {
  name: string;
  width: number;
  height: number;
  coarse: boolean;
  pairs: Record<PairScope, readonly ThemePair[]>;
}[];
export const DESKTOP = VIEWPORTS[0];
export type Viewport = (typeof VIEWPORTS)[number];
export type ViewportName = Viewport['name'];

/** The viewport of the Playwright project running a test. Projects are named after viewports. */
export function viewportOf(info: { project: { name: string } }): Viewport {
  const found = VIEWPORTS.find((v) => v.name === info.project.name);
  if (!found) throw new Error(`no viewport named ${info.project.name} in gates/env.ts`);
  return found;
}

/** The theme and scheme pairs a viewport walks for one scope. */
export const pairsAt = (viewport: Viewport, scope: PairScope): readonly ThemePair[] =>
  viewport.pairs[scope];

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
