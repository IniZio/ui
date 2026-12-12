import { readFileSync } from 'node:fs';
import { ANNOTATION, keyOf, plan } from './checks.ts';
import { discover } from './registry.ts';

/**
 * Lists every (gate, component, rendering, theme, scheme, viewport) the suite checks, one per line, sorted.
 *   node gates/list-checks.ts                    what the suite plans to check
 *   node gates/list-checks.ts --titles FILE      the same list read from "playwright test --list --reporter=json"
 *                                                of the older suite, whose test titles carry the tuple
 *   node gates/list-checks.ts --ran FILE         what a finished run recorded, from its JSON report
 *   node gates/list-checks.ts --verify FILE      exit 1 unless the run recorded exactly the plan
 */

type Spec = { title: string; tests?: { annotations?: { type: string; description?: string }[] }[] };
type Suite = { specs?: Spec[]; suites?: Suite[] };

function specsOf(file: string): Spec[] {
  const walk = (s: Suite): Spec[] => [...(s.specs ?? []), ...(s.suites ?? []).flatMap(walk)];
  return walk(JSON.parse(readFileSync(file, 'utf8')) as Suite);
}

const PAIR = '(\\w+)/(\\w+)';
const TITLES: { re: RegExp; make: (m: string[]) => string }[] = [
  {
    re: new RegExp(`^G1 parity: (\\S+) ${PAIR}$`),
    make: (m) => k('G1 parity', m[1], 'react+html', m[2], m[3]),
  },
  {
    re: new RegExp(`^G2 axe (react|html): (\\S+)(?: open)? ${PAIR}$`),
    make: (m) => k('G2 axe', m[2], m[1], m[3], m[4]),
  },
  {
    re: /^G3 csp: (\S+) fixture has no style or script$/,
    make: (m) => k('G3 csp-source', m[1], 'html', '-', '-'),
  },
  {
    re: /^G3 csp: (\S+) AllVariants story has no inline style$/,
    make: (m) => k('G3 csp-story', m[1], 'react', 'default', 'light'),
  },
  {
    re: new RegExp(`^G3 csp: (\\S+) ${PAIR} loads clean$`),
    make: (m) => k('G3 csp-load', m[1], 'html', m[2], m[3]),
  },
  { re: new RegExp(`^G4 contrast: ${PAIR}$`), make: (m) => k('G4 contrast', '-', '-', m[1], m[2]) },
  { re: /^G5 coverage: (\S+)$/, make: (m) => k('G5 coverage', m[1], '-', '-', '-') },
  {
    re: new RegExp(`^G6 density: (\\S+) (react|html) ${PAIR}$`),
    make: (m) => k('G6 density', m[1], m[2], m[3], m[4]),
  },
  {
    re: /^G7 keyboard (react|html): (\S+)$/,
    make: (m) => k('G7 keyboard', m[2], m[1], 'default', 'light'),
  },
  {
    re: /^G7 keyboard html inserted after load: (\S+)$/,
    make: (m) => k('G7 keyboard', m[1], 'html inserted', 'default', 'light'),
  },
];

/** The older suite ran at one viewport, the desktop one. */
function k(...parts: (string | undefined)[]) {
  return [...parts, 'desktop'].map((p) => p ?? '').join(' | ');
}

function fromTitles(file: string): string[] {
  return specsOf(file).map((spec) => {
    for (const { re, make } of TITLES) {
      const m = re.exec(spec.title);
      if (m) return make(m);
    }
    throw new Error(`test title not understood: ${spec.title}`);
  });
}

const fromRun = (file: string): string[] =>
  specsOf(file).flatMap((spec) =>
    (spec.tests ?? []).flatMap((t) =>
      (t.annotations ?? []).flatMap((a) =>
        a.type === ANNOTATION && a.description ? [a.description] : [],
      ),
    ),
  );

const planned = async () => plan(await discover()).map(keyOf);
const unique = (keys: string[]) => [...new Set(keys)].sort();

function duplicates(keys: string[]): string[] {
  const seen = new Set<string>();
  return keys.filter((key) => (seen.has(key) ? true : (seen.add(key), false)));
}

const [mode, file] = process.argv.slice(2);
if (mode === '--titles' && file) {
  console.log(unique(fromTitles(file)).join('\n'));
} else if (mode === '--ran' && file) {
  console.log(unique(fromRun(file)).join('\n'));
} else if (mode === '--verify' && file) {
  const want = unique(await planned());
  const rawRan = fromRun(file);
  const ran = unique(rawRan);
  const missing = want.filter((x) => !ran.includes(x));
  const extra = ran.filter((x) => !want.includes(x));
  const twice = duplicates(rawRan);
  for (const x of missing) console.log(`not run: ${x}`);
  for (const x of extra) console.log(`not planned: ${x}`);
  for (const x of twice) console.log(`run twice: ${x}`);
  console.log(
    `planned ${want.length}, recorded ${ran.length}, missing ${missing.length}, extra ${extra.length}, repeated ${twice.length}`,
  );
  process.exit(missing.length + extra.length + twice.length === 0 ? 0 : 1);
} else if (mode === undefined) {
  console.log(unique(await planned()).join('\n'));
} else {
  console.error('usage: list-checks.ts [--titles FILE | --ran FILE | --verify FILE]');
  process.exit(2);
}
