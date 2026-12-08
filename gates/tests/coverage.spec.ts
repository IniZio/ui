import { expect, test } from '@playwright/test';
import { discover } from '../registry.ts';

for (const component of await discover()) {
  test(`G5 coverage: ${component.name}`, () => {
    const problems = component.kind === 'broken' ? component.problems : [];
    expect(problems.join('; ')).toBe('');
  });
}
