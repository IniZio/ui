import { resolve } from 'node:path';

export const PORT = 4830;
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
  reactOnly: resolve(ROOT, 'gates/react-only.json'),
  out: resolve(ROOT, 'gates/.out'),
} as const;

export const THEMES = ['default', 'review', 'host', 'moor', 'authgear', 'workflow'] as const;
export const SCHEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
export type Scheme = (typeof SCHEMES)[number];

export const MATRIX = THEMES.flatMap((theme) => SCHEMES.map((scheme) => ({ theme, scheme })));

export const VIEWPORT = { width: 1280, height: 900 } as const;

/** The only policy a plain-HTML product page gets in these gates. */
export const FIXTURE_CSP = "default-src 'self'; style-src 'self'; font-src 'self'";

export const storyUrl = (id: string, theme: Theme, scheme: Scheme) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${theme};scheme:${scheme}`;

export const fixtureUrl = (name: string, theme: Theme, scheme: Scheme) =>
  `/fixture/${name}?theme=${theme}&scheme=${scheme}`;

/** A host page with no fixture inside it: only the stylesheets and the theme attributes. */
export const tokensUrl = (theme: Theme, scheme: Scheme) =>
  `/tokens?theme=${theme}&scheme=${scheme}`;
