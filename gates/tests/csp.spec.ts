import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { attachData } from '../gate-data.ts';
import { keyAt, record } from '../record.ts';
import { discover, duals } from '../registry.ts';

const FORBIDDEN = [
  { what: 'a style attribute', pattern: /<[a-z][^>]*\sstyle\s*=/i },
  { what: 'a style element', pattern: /<style[\s>]/i },
  { what: 'a script element', pattern: /<script[\s>]/i },
];

for (const component of duals(await discover())) {
  test(`G3 csp: ${component.name} fixture has no style or script`, async () => {
    const info = test.info();
    const check = {
      gate: 'G3 csp-source',
      component: component.name,
      rendering: 'html',
      theme: '-',
      scheme: '-',
    } as const;
    record(info, check);
    const source = readFileSync(component.fixture, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const found = FORBIDDEN.flatMap((f) => (f.pattern.test(source) ? [f.what] : []));
    await attachData(info, keyAt(info, check), {
      kind: 'source',
      what: 'csp-source',
      looks: FORBIDDEN.map((f) => f.what),
      scanned: source.length,
      found: found.length,
    });
    expect(
      found,
      `G3 csp-source | ${component.name} | html: ${component.name}.html contains`,
    ).toEqual([]);
  });
}
