import { ANNOTATION, tagOf, type Check } from '../checks.ts';
import { DATA, IMAGE, type GateData } from '../gate-data.ts';

/** The parts of Playwright's JSON report the map reads. */
type Step = { title: string; duration: number; steps?: Step[] };
type Attachment = { name: string; contentType: string; body?: string; path?: string };
type Result = {
  duration: number;
  startTime: string;
  status?: string;
  errors?: { message?: string }[];
  steps?: Step[];
  attachments?: Attachment[];
};
type TestEntry = {
  projectName: string;
  status: string;
  annotations?: { type: string; description?: string }[];
  results: Result[];
};
type Spec = { title: string; tests?: TestEntry[] };
type Suite = { title: string; specs?: Spec[]; suites?: Suite[] };
export type Report = {
  suites: Suite[];
  stats: { startTime: string; duration: number };
  config: { workers: number };
};

export type CheckState = 'pass' | 'fail' | 'pending';

/** What one finished check left in a run. */
export type CheckRun = {
  key: string;
  state: CheckState;
  seconds: number;
  data?: GateData;
  /** For a check on the pending list: how many things it found wrong. */
  found?: number;
  /** The first lines of what failed. */
  errors: string[];
  /** Pictures the check attached: role to the file Playwright kept. */
  images: Record<string, string>;
};

export type RunSummary = {
  id: string;
  start: string;
  wallSeconds: number;
  workers: number;
  tests: number;
  testSeconds: number;
  /** Seconds by gate, from the step titles, and time spent outside any step. */
  byGate: Record<string, number>;
  checks: CheckRun[];
};

const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
const clean = (text: string) => text.replace(ANSI, '');

const walk = (suite: Suite): Spec[] => [
  ...(suite.specs ?? []),
  ...(suite.suites ?? []).flatMap(walk),
];

const stepsOf = (steps: Step[] | undefined): Step[] =>
  (steps ?? []).flatMap((s) => [s, ...stepsOf(s.steps)]);

/** The check a key names. */
export function checkOf(key: string): Check {
  const [gate, component, rendering, theme, scheme, viewport] = key.split(' | ');
  return { gate, component, rendering, theme, scheme, viewport } as Check;
}

const GATE_DATA_KINDS = [
  'density',
  'align',
  'parity',
  'hit-area',
  'axe',
  'keyboard',
  'contrast',
  'guest',
  'source',
] as const satisfies readonly GateData['kind'][];

/** The boundary for what a gate attached: JSON of one of the shapes in gates/gate-data.ts. */
export function parseGateData(text: string): GateData {
  const data: GateData = JSON.parse(text);
  if (!GATE_DATA_KINDS.includes(data.kind))
    throw new Error(`gate data of unknown kind: ${data.kind}`);
  return data;
}

/** The boundary for Playwright's JSON report: the parts the map reads must be there. */
export function parseReport(text: string): Report {
  const report: Report = JSON.parse(text);
  if (!Array.isArray(report.suites) || !report.stats || !report.config) {
    throw new Error('not a Playwright JSON report: suites, stats or config is missing');
  }
  return report;
}

const decode = (a: Attachment): GateData | undefined =>
  a.body ? parseGateData(Buffer.from(a.body, 'base64').toString('utf8')) : undefined;

/** One finished test: the test and its last result. */
type Finished = { test: TestEntry; result: Result };

const finishedTests = (report: Report): Finished[] =>
  report.suites
    .flatMap((top) => walk(top))
    .flatMap((spec) =>
      (spec.tests ?? []).flatMap((test) => {
        const result = test.results[test.results.length - 1];
        return result && test.status !== 'skipped' ? [{ test, result }] : [];
      }),
    );

/** Time in the steps of a result: by gate kind, by step title, and the total. */
function stepTimes(result: Result) {
  const byGate: Record<string, number> = {};
  let inSteps = 0;
  for (const step of result.steps ?? []) {
    const gate = /^(G\d+ [\w-]+)/.exec(step.title)?.[1] ?? 'other step';
    byGate[gate] = (byGate[gate] ?? 0) + step.duration / 1000;
    inSteps += step.duration;
  }
  const byTitle = new Map(stepsOf(result.steps).map((s) => [s.title, s.duration / 1000]));
  return { byGate, byTitle, outside: Math.max(0, result.duration - inSteps) / 1000 };
}

const imagesOf = (attached: Attachment[], key: string) => {
  const prefix = `${IMAGE} ${key} `;
  const images: Record<string, string> = {};
  for (const a of attached) {
    if (a.name.startsWith(prefix) && a.path) images[a.name.slice(prefix.length)] = a.path;
  }
  return images;
};

const firstLines = (m: string) => m.split('\n').slice(0, 6).join('\n').slice(0, 600);

/** What went wrong for one check: the messages naming it, or a note that the test ended first. */
function problemsOf(tag: string, finished: Finished, keys: number, seen: boolean): string[] {
  const messages = (finished.result.errors ?? []).map((e) => clean(e.message ?? ''));
  const mine = keys === 1 ? messages : messages.filter((m) => m.includes(tag));
  const ended = ['unexpected', 'timedOut'].includes(finished.test.status);
  return mine.length === 0 && ended && !seen && keys > 1
    ? [`${tag}: the test ended before this check ran`]
    : mine;
}

function checkRun(
  key: string,
  finished: Finished,
  keys: number,
  times: ReturnType<typeof stepTimes>,
): CheckRun {
  const { test, result } = finished;
  const tag = tagOf(checkOf(key));
  const errors = problemsOf(tag, finished, keys, times.byTitle.has(tag));
  const expected = (test.annotations ?? []).find(
    (a) => a.type === 'expected failure' && a.description?.startsWith(tag),
  );
  const attached = result.attachments ?? [];
  const dataOf = attached.find((a) => a.name === `${DATA} ${key}`);
  const state: CheckState = errors.length > 0 ? 'fail' : expected ? 'pending' : 'pass';
  return {
    key,
    state,
    seconds: times.byTitle.get(tag) ?? (keys === 1 ? result.duration / 1000 : 0),
    data: dataOf ? decode(dataOf) : undefined,
    found: expected ? Number(/: (\d+) found/.exec(expected.description ?? '')?.[1]) : undefined,
    errors: errors.map(firstLines),
    images: imagesOf(attached, key),
  };
}

const keysOf = (test: TestEntry) =>
  (test.annotations ?? []).flatMap((a) =>
    a.type === ANNOTATION && a.description ? [a.description] : [],
  );

/** Reads a finished run: for every check it recorded, its outcome, time, data and pictures. */
export function readRun(id: string, report: Report): RunSummary {
  const checks: CheckRun[] = [];
  const byGate: Record<string, number> = {};
  const finished = finishedTests(report);
  for (const item of finished) {
    const times = stepTimes(item.result);
    for (const [gate, seconds] of Object.entries(times.byGate))
      byGate[gate] = (byGate[gate] ?? 0) + seconds;
    byGate['outside steps'] = (byGate['outside steps'] ?? 0) + times.outside;
    const keys = keysOf(item.test);
    for (const key of keys) checks.push(checkRun(key, item, keys.length, times));
  }
  return {
    id,
    start: report.stats.startTime,
    wallSeconds: report.stats.duration / 1000,
    workers: report.config.workers,
    tests: finished.length,
    testSeconds: finished.reduce((sum, f) => sum + f.result.duration / 1000, 0),
    byGate,
    checks,
  };
}
