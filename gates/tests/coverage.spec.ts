import { expect, test } from '@playwright/test';
import { attachData } from '../gate-data.ts';
import { keyAt, record } from '../record.ts';
import { discover } from '../registry.ts';

for (const component of await discover()) {
  test(`G5 coverage: ${component.name}`, async () => {
    const info = test.info();
    const check = {
      gate: 'G5 coverage',
      component: component.name,
      rendering: '-',
      theme: '-',
      scheme: '-',
    } as const;
    record(info, check);
    const problems = component.kind === 'broken' ? component.problems : [];
    await attachData(info, keyAt(info, check), {
      kind: 'source',
      what: 'coverage',
      looks: [
        'a gates file',
        'a fixture or a reason, the Default and AllVariants stories, the export line',
      ],
      found: problems.length,
    });
    expect(problems.join('; '), `G5 coverage | ${component.name}`).toBe('');
  });
}
