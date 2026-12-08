import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { record } from '../record.ts';
import { discover, duals } from '../registry.ts';

const FORBIDDEN = [
  { what: 'a style attribute', pattern: /<[a-z][^>]*\sstyle\s*=/i },
  { what: 'a style element', pattern: /<style[\s>]/i },
  { what: 'a script element', pattern: /<script[\s>]/i },
];

// The story and load halves of G3 run on the pages in components.spec.ts.
for (const component of duals(await discover())) {
  test(`G3 csp: ${component.name} fixture has no style or script`, () => {
    const info = test.info();
    record(info, {
      gate: 'G3 csp-source',
      component: component.name,
      rendering: 'html',
      theme: '-',
      scheme: '-',
    });
    const source = readFileSync(component.fixture, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const found = FORBIDDEN.flatMap((f) => (f.pattern.test(source) ? [f.what] : []));
    expect(
      found,
      `G3 csp-source | ${component.name} | html: ${component.name}.html contains`,
    ).toEqual([]);
  });
}
