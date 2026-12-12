import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { PATHS } from '../env.ts';
import { collectInputs } from './inputs.ts';
import { buildModel } from './model.ts';
import { renderMap } from './render.ts';
import { readRun, type Report, type RunSummary } from './run.ts';

/**
 * Builds gates/.out/map from the last gate run.
 *   node gates/map/build.ts [--fresh] [RESULTS.json]
 * The run in gates/.out/results.json is kept in gates/.out/map/runs, with its pictures, since the next run
 * clears gates/.out/results. Every kept run joins the map, a later run replacing an earlier one check by check,
 * so named runs at different viewports make one map. --fresh forgets the kept runs first.
 */
const out = join(PATHS.out, 'map');
const runs = join(out, 'runs');
const args = process.argv.slice(2);
const fresh = args.includes('--fresh');
const results = args.find((a) => !a.startsWith('--')) ?? join(PATHS.out, 'results.json');

if (fresh) rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'img'), { recursive: true });
mkdirSync(runs, { recursive: true });

function keep(file: string) {
  const report = JSON.parse(readFileSync(file, 'utf8')) as Report;
  const id = report.stats.startTime.replace(/[^0-9]/g, '');
  const run = readRun(id, report);
  for (const check of run.checks) {
    for (const [role, path] of Object.entries(check.images)) {
      const digest = createHash('sha1').update(readFileSync(path)).digest('hex').slice(0, 16);
      copyFileSync(path, join(out, 'img', `${digest}.png`));
      check.images[role] = `img/${digest}.png`;
    }
  }
  writeFileSync(join(runs, `${id}.json`), JSON.stringify(run));
  return id;
}

if (existsSync(results)) console.log(`kept run ${keep(results)} from ${results}`);
else if (readdirSync(runs).length === 0)
  throw new Error(`no gate run found: ${results} is missing. Run make gates first.`);

const kept = readdirSync(runs)
  .sort()
  .map((f) => JSON.parse(readFileSync(join(runs, f), 'utf8')) as RunSummary);
const model = buildModel(await collectInputs(), kept);
writeFileSync(join(out, 'model.json'), JSON.stringify(model));
for (const [path, html] of renderMap(model)) {
  mkdirSync(dirname(join(out, path)), { recursive: true });
  writeFileSync(join(out, path), html);
}
mkdirSync(join(out, 'assets'), { recursive: true });
for (const asset of ['style.css', 'map.js']) {
  copyFileSync(join(import.meta.dirname, 'assets', asset), join(out, 'assets', asset));
}
const { scope } = model;
console.log(`gate map: ${scope.ran} of ${scope.planned} planned checks from ${kept.length} run(s)`);
console.log(`open ${join(out, 'index.html')}`);
