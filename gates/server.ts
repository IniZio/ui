import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { FIXTURE_CSP, PATHS, PORT, SCHEMES, THEMES } from './env.ts';
import { GUEST_ORDERS, HOST_CONTENT, HOST_MARKUP, HOST_ONLY } from './guest.ts';
import { fixturePath } from './registry.ts';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
} as const satisfies Record<string, string>;

/** URL prefix to directory. Longest prefix wins; storybook-static answers everything else. */
const MOUNTS = [
  { prefix: '/dist/', dir: PATHS.dist, only: null },
  { prefix: '/themes/', dir: PATHS.themes, only: ['.css'] },
  { prefix: '/specimen/', dir: PATHS.specimen, only: ['.css'] },
  { prefix: '/fonts/', dir: PATHS.fonts, only: ['.css', '.woff2', '.woff'] },
  { prefix: '/guest-host/', dir: PATHS.guest, only: ['.css'] },
  { prefix: '/', dir: PATHS.storybook, only: null },
];

const fontImports = (source: string) =>
  [...source.matchAll(/import '@fontsource\/([^']+)\/(\d+)\.css';/g)].map(
    (m) => `/fonts/${m[1]}/${m[2]}.css`,
  );
const themeImports = (source: string) =>
  [...source.matchAll(/import '\.\.\/fixtures\/themes\/([^']+\.css)';/g)].map(
    (m) => `/themes/${m[1]}`,
  );

const packageImports = (source: string) =>
  [...source.matchAll(/import '@inizio\/design-system\/([^']+\.css)';/g)].map(
    (m) => `/dist/${m[1]}`,
  );

/** Fonts and themes come from the Storybook preview, so both renderings load the same set. */
function stylesheets(): string[] {
  const preview = readFileSync(PATHS.preview, 'utf8');
  return [
    ...fontImports(preview),
    ...packageImports(preview),
    '/dist/os.css',
    '/specimen/specimen.css',
    ...themeImports(preview),
  ];
}

/**
 * The hostile host of gates/guest with os.css and no base.css, or the host alone. specimen.css
 * matches only the fixtures' layout classes, so the fixture lays out as it does on its own page.
 */
function guestStylesheets(mode: string): string[] {
  const preview = readFileSync(PATHS.preview, 'utf8');
  const fonts = [...fontImports(preview), '/dist/fonts.css'];
  const host = '/guest-host/host.css';
  const order = { 'host-first': [host, '/dist/os.css'], 'os-first': ['/dist/os.css', host] };
  const sheets = mode === HOST_ONLY ? [host] : order[mode as keyof typeof order];
  return [
    ...fonts,
    '/guest-host/layers.css',
    ...sheets,
    '/specimen/specimen.css',
    ...themeImports(preview),
  ];
}

function hostPage(
  title: string,
  theme: string,
  scheme: string,
  fragment: string,
  sheets = stylesheets(),
): string {
  const links = sheets.map((href) => `<link rel="stylesheet" href="${href}">`);
  return [
    '<!doctype html>',
    `<html lang="en" data-theme="${theme}" data-scheme="${scheme}">`,
    '<head>',
    '<meta charset="utf-8">',
    `<title>${title}</title>`,
    ...links,
    '<script src="/dist/os.js" defer></script>',
    '</head>',
    `<body>${fragment}</body>`,
    '</html>',
    '',
  ].join('\n');
}

function send(
  res: ServerResponse,
  status: number,
  headers: Record<string, string> = {},
  body = '',
) {
  res.writeHead(status, { 'cache-control': 'no-store', ...headers });
  res.end(body);
}

function sendHost(res: ServerResponse, url: URL, name: string | null, guest?: string) {
  const theme = url.searchParams.get('theme') ?? '';
  const scheme = url.searchParams.get('scheme') ?? '';
  if (
    !(THEMES as readonly string[]).includes(theme) ||
    !(SCHEMES as readonly string[]).includes(scheme)
  ) {
    return send(res, 400, {}, 'theme or scheme not in the matrix');
  }
  let fragment = '';
  if (name !== null) {
    const file = fixturePath(name);
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(name) || !existsSync(file)) {
      return send(res, 404, {}, `no fixture for ${name}`);
    }
    fragment = readFileSync(file, 'utf8');
  }
  send(
    res,
    200,
    { 'content-type': MIME['.html'], 'content-security-policy': FIXTURE_CSP },
    guest === undefined
      ? hostPage(name ?? 'tokens', theme, scheme, fragment)
      : hostPage(
          name ?? 'guest',
          theme,
          scheme,
          fragment + HOST_MARKUP + HOST_CONTENT,
          guestStylesheets(guest),
        ),
  );
}

function sendFile(res: ServerResponse, pathname: string) {
  const mount = MOUNTS.find((m) => pathname.startsWith(m.prefix));
  if (!mount) return send(res, 404);
  const target = pathname === '/' ? 'index.html' : pathname.slice(mount.prefix.length);
  const file = resolve(mount.dir, decodeURIComponent(target));
  const ext = extname(file);
  const allowed = mount.only === null || mount.only.includes(ext);
  if (
    !file.startsWith(mount.dir + sep) ||
    !allowed ||
    !existsSync(file) ||
    !statSync(file).isFile()
  ) {
    return send(res, 404, {}, 'not found');
  }
  res.writeHead(200, {
    'cache-control': 'no-store',
    'content-type': MIME[ext as keyof typeof MIME] ?? 'application/octet-stream',
  });
  createReadStream(file).pipe(res);
}

const REQUIRED = [
  join(PATHS.dist, 'os.css'),
  join(PATHS.dist, 'os.js'),
  join(PATHS.storybook, 'index.json'),
];
for (const required of REQUIRED) {
  if (!existsSync(required)) {
    console.error(`${required} is missing. Run make build and make storybook-build first.`);
    process.exit(1);
  }
}

/** The gates server is the runner's child. It exits when the runner is gone, even a killed one. */
function runnerIsGone(pid: number): boolean {
  try {
    process.kill(pid, 0);
  } catch {
    return true;
  }
  try {
    return /^\d+ \(.*\) Z/s.test(readFileSync(`/proc/${pid}/stat`, 'utf8'));
  } catch {
    return false;
  }
}
const runner = Number(process.env.GATES_OWNER_PID);
if (Number.isInteger(runner) && runner > 0) {
  setInterval(() => {
    if (runnerIsGone(runner)) process.exit(0);
  }, 500);
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
  if (url.pathname === '/favicon.ico') return send(res, 204);
  if (url.pathname === '/tokens') return sendHost(res, url, null);
  const fixture = /^\/fixture\/([^/]+)$/.exec(url.pathname);
  if (fixture?.[1]) return sendHost(res, url, fixture[1]);
  const guest = /^\/guest\/([a-z-]+)\/([^/]+)$/.exec(url.pathname);
  if (guest?.[1] && guest[2] && [HOST_ONLY, ...GUEST_ORDERS].includes(guest[1] as never)) {
    return sendHost(res, url, guest[2], guest[1]);
  }
  sendFile(res, url.pathname);
}).listen(PORT, '127.0.0.1');
