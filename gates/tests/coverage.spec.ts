import { expect, test } from '@playwright/test';
import { record } from '../record.ts';
import { discover } from '../registry.ts';

for (const component of await discover()) {
  test(`G5 coverage: ${component.name}`, () => {
    const info = test.info();
    record(info, {
      gate: 'G5 coverage',
      component: component.name,
      rendering: '-',
      theme: '-',
      scheme: '-',
    });
    const problems = component.kind === 'broken' ? component.problems : [];
    expect(problems.join('; '), `G5 coverage | ${component.name}`).toBe('');
  });
}
