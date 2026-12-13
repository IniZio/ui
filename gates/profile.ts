import { readFileSync } from 'node:fs';
import { PATHS } from './env.ts';

/**
 * Where the gates' time goes, read from the Playwright JSON report of a finished run.
 *   node gates/profile.ts [RESULTS.json] [--log MAKE.log]
 * Without arguments it reads gates/.out/results.json. With --log it also reads the build, Storybook
 * build and gate phases from a make log made with: make ci SHELL=$PWD/scripts/timed-shell.sh
 * Times are summed test time in seconds. Two workers run at once, so the sum is about twice the wall time.
 */

type Step = { title: string; duration: number };
type Result = { duration: number; startTime: string; steps?: Step[] };
type Test = {
  projectName: string;
  results: Result[];
  annotations?: { type: string; description?: string }[];
};
type Spec = { title: string; tests?: Test[] };
type Suite = { title: string; specs?: Spec[]; suites?: Suite[] };
type Report = {
  suites: Suite[];
  stats: { startTime: string; duration: number };
  config: { workers: number };
};

const args = process.argv.slice(2);
const logAt = args.indexOf('--log');
const logFile = logAt >= 0 ? args.splice(logAt, 2)[1] : undefined;
const resultsFile = args[0] ?? `${PATHS.out}/results.json`;
const report = JSON.parse(readFileSync(resultsFile, 'utf8')) as Report;

type Row = {
  project: string;
  spec: string;
  title: string;
  component: string;
  seconds: number;
  start: number;
  end: number;
  gates: Map<string, number>;
};

const walk = (suite: Suite, file: string): { spec: Spec; file: string }[] => [
  ...(suite.specs ?? []).map((spec) => ({ spec, file })),
  ...(suite.suites ?? []).flatMap((s) => walk(s, file)),
];

const rows: Row[] = report.suites.flatMap((top) =>
  walk(top, top.title).flatMap(({ spec, file }) =>
    (spec.tests ?? []).flatMap((test) =>
      test.results.map((result): Row => {
        const checks = (test.annotations ?? []).filter((a) => a.type === 'check');
        const component = checks[0]?.description?.split(' | ')[1] ?? '-';
        const gates = new Map<string, number>();
        let inSteps = 0;
        for (const step of result.steps ?? []) {
          const gate = /^(G\d+ [\w-]+)/.exec(step.title)?.[1] ?? 'other step';
          gates.set(gate, (gates.get(gate) ?? 0) + step.duration);
          inSteps += step.duration;
        }
        gates.set('outside steps', Math.max(0, result.duration - inSteps));
        const start = Date.parse(result.startTime);
        return {
          project: test.projectName,
          spec: file,
          title: spec.title,
          component:
            component === '-'
              ? spec.title.replace(/^(Screens axe|viewport|G4 contrast): .*/, '$1')
              : component,
          seconds: result.duration / 1000,
          start,
          end: start + result.duration,
          gates,
        };
      }),
    ),
  ),
);

const by = (key: (r: Row) => string) => {
  const sums = new Map<string, { s: number; n: number }>();
  for (const r of rows) {
    const k = key(r);
    const cur = sums.get(k) ?? { s: 0, n: 0 };
    sums.set(k, { s: cur.s + r.seconds, n: cur.n + 1 });
  }
  return [...sums].sort((a, b) => b[1].s - a[1].s);
};

const total = rows.reduce((s, r) => s + r.seconds, 0);
const fmt = (n: number) => n.toFixed(1).padStart(8);
const pct = (n: number) => `${((100 * n) / total).toFixed(1).padStart(5)}%`;

function table(title: string, entries: [string, { s: number; n: number }][], limit = Infinity) {
  console.log(`\n${title}`);
  for (const [name, { s, n }] of entries.slice(0, limit)) {
    console.log(`${fmt(s)} s ${pct(s)} ${String(n).padStart(4)} tests  ${name}`);
  }
}

table(
  'by project',
  by((r) => r.project),
);
table(
  'by spec',
  by((r) => r.spec),
);

const gateSums = new Map<string, number>();
for (const r of rows)
  for (const [g, s] of r.gates) gateSums.set(g, (gateSums.get(g) ?? 0) + s / 1000);
console.log(
  '\nby gate (step time inside tests; a page load counts for the first gate that needs it)',
);
for (const [g, s] of [...gateSums].sort((a, b) => b[1] - a[1])) {
  console.log(`${fmt(s)} s ${pct(s)}  ${g}`);
}

table(
  'by component (top 25)',
  by((r) => r.component),
  25,
);
console.log('\nslowest 20 tests');
for (const r of [...rows].sort((a, b) => b.seconds - a.seconds).slice(0, 20)) {
  console.log(`${fmt(r.seconds)} s  [${r.project}] ${r.spec} > ${r.title}`);
}

const wall = report.stats.duration / 1000;
const first = Math.min(...rows.map((r) => r.start));
const last = Math.max(...rows.map((r) => r.end));
const runStart = Date.parse(report.stats.startTime);
const workers = report.config.workers;
console.log('\nfixed costs outside tests');
console.log(
  `${fmt((first - runStart) / 1000)} s  from run start to the first test (web server, browser launch)`,
);
console.log(
  `${fmt((runStart + report.stats.duration - last) / 1000)} s  from the last test to the end of the run`,
);
console.log(`${fmt(wall)} s  run wall time, ${workers} workers, ${rows.length} tests`);
console.log(
  `${fmt(total)} s  summed test time, ${((100 * total) / (wall * workers)).toFixed(1)}% of the worker time`,
);

if (logFile) {
  console.log('\nmake phases');
  const phases = readFileSync(logFile, 'utf8')
    .split('\n')
    .flatMap((line) => {
      const m = /^timed ([\d.]+)s (.*)$/.exec(line);
      return m ? [{ s: Number(m[1]), what: m[2]!.split('\n')[0]!.slice(0, 80) }] : [];
    });
  for (const p of phases) console.log(`${fmt(p.s)} s  ${p.what}`);
}
