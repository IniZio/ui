import { chromium } from '@playwright/test';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import console from 'node:console';
import process from 'node:process';
import { URL } from 'node:url';
import { ORIGIN, PATHS, PORT, ROOT, SCHEMES, THEMES } from '../gates/env.ts';
import { openStory } from '../gates/pages.ts';

const USAGE = `Usage: node scripts/shoot-screens.mjs [--themes a,b] [--schemes light,dark] [--stories text,text]
  --themes   limit to these themes (default: all of ${THEMES.join(', ')})
  --schemes  limit to these schemes (default: light,dark)
  --stories  keep stories whose id contains one of these texts (default: every Screens story)
Expects storybook-static (make storybook-build). GATES_PORT picks the port (default 4830).`;

const OUT = resolve(ROOT, '.local-shots', 'screens');
const SIZE = { width: 1280, height: 900 };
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
};

function options(argv) {
  const picked = { themes: [...THEMES], schemes: [...SCHEMES], stories: [] };
  for (const arg of argv) {
    const m = /^--(themes|schemes|stories)=(.+)$/.exec(arg);
    if (!m) throw new Error(`unknown argument ${arg}\n${USAGE}`);
    const values = m[2].split(',').filter(Boolean);
    const allowed = { themes: THEMES, schemes: SCHEMES }[m[1]];
    const bad = allowed ? values.filter((v) => !allowed.includes(v)) : [];
    if (bad.length > 0) throw new Error(`${m[1]}: ${bad.join(', ')} not in ${allowed.join(', ')}`);
    picked[m[1]] = values;
  }
  return picked;
}

function screenStories(only) {
  const index = join(PATHS.storybook, 'index.json');
  if (!existsSync(index)) throw new Error(`${index} is missing. Run make storybook-build first.`);
  const { entries } = JSON.parse(readFileSync(index, 'utf8'));
  const all = Object.values(entries).filter(
    (e) => e.type === 'story' && e.title.startsWith('Screens/'),
  );
  const kept = all.filter((e) => only.length === 0 || only.some((text) => e.id.includes(text)));
  if (kept.length === 0) throw new Error('no Screens story matches');
  return kept;
}

function serve() {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', ORIGIN);
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = resolve(PATHS.storybook, rel);
    if (!file.startsWith(PATHS.storybook + sep) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  return new Promise((done, fail) => {
    server.once('error', fail);
    server.listen(PORT, '127.0.0.1', () => done(server));
  });
}

const cell = (story, theme, scheme) => `${story.id}-${theme}-${scheme}.png`;

function indexPage(stories, themes, schemes) {
  const groups = Map.groupBy(stories, (s) => s.title);
  const sections = [...groups].map(([title, members]) => {
    const rows = members.map((story) => {
      const head = themes.map((t) => `<th>${t}</th>`).join('');
      const lines = schemes.map((scheme) => {
        const cells = themes
          .map((t) => {
            const file = cell(story, t, scheme);
            return `<td><a href="${file}"><img src="${file}" loading="lazy" alt="${story.title}, ${story.name}, ${t} ${scheme}"></a></td>`;
          })
          .join('');
        return `<tr><th scope="row">${scheme}</th>${cells}</tr>`;
      });
      return `<h3>${story.name}</h3><table><thead><tr><th></th>${head}</tr></thead><tbody>${lines.join('')}</tbody></table>`;
    });
    return `<section><h2>${title}</h2>${rows.join('')}</section>`;
  });
  return [
    '<!doctype html><html lang="en"><meta charset="utf-8"><title>Screens</title>',
    '<style>',
    'body{margin:24px;font:14px system-ui,sans-serif;background:#f4f4f2;color:#1b1b1b}',
    'h2{margin:40px 0 4px;font-size:20px}h3{margin:20px 0 8px;font-size:14px;color:#555}',
    'table{border-collapse:separate;border-spacing:8px}th{font-weight:600;text-align:left;padding:2px}',
    'img{display:block;width:420px;height:auto;border:1px solid #bbb;background:#fff}',
    '</style>',
    `<h1>Screens: ${stories.length} stories, ${themes.length} themes, ${schemes.length} schemes</h1>`,
    ...sections,
    '</html>',
  ].join('\n');
}

async function shoot(stories, themes, schemes) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext({
      baseURL: ORIGIN,
      viewport: SIZE,
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    let count = 0;
    for (const story of stories) {
      for (const theme of themes) {
        for (const scheme of schemes) {
          await openStory(page, story.id, theme, scheme);
          await page.screenshot({ path: join(OUT, cell(story, theme, scheme)) });
          count += 1;
        }
      }
    }
    return count;
  } finally {
    await browser.close();
  }
}

const picked = options(process.argv.slice(2));
const stories = screenStories(picked.stories);
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const server = await serve();
const started = Date.now();
try {
  const count = await shoot(stories, picked.themes, picked.schemes);
  await writeFile(join(OUT, 'index.html'), indexPage(stories, picked.themes, picked.schemes));
  const seconds = Math.round((Date.now() - started) / 1000);
  console.log(`${count} screenshots in ${seconds}s: ${join(OUT, 'index.html')}`);
} finally {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
}
