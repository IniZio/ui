import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GroupHeader, Table, TableCell, TableRow } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// A row head's cell has no padding of its own at either density, so its name starts where it does
// at the default density, in the React form and in the plain HTML form.

const react = (density) =>
  renderToStaticMarkup(
    h(
      Table,
      { density, 'aria-label': 'Runs' },
      h(
        'tbody',
        null,
        h(GroupHeader, {
          as: 'row',
          colSpan: 2,
          collapsible: false,
          surface: 'plain',
          name: 'Runs',
        }),
        h(TableRow, null, h(TableCell, null, 'Nightly'), h(TableCell, null, 'Passed')),
      ),
    ),
  );

const html = (density) =>
  `<table class="os-table"${density ? ` data-density="${density}"` : ''} aria-label="Runs"><tbody><tr class="os-group-header-row"><th class="os-group-header-cell" scope="rowgroup" colspan="2"><div class="os-group-header" data-collapsible="false" data-surface="plain"><span class="os-group-header-label"><span class="os-group-header-name">Runs</span></span></div></th></tr><tr><td>Nightly</td><td>Passed</td></tr></tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const measure = async (body) => {
  const page = await open(browser, body);
  return page.locator('.os-group-header-cell').evaluate((cell) => {
    const cs = globalThis.getComputedStyle(cell);
    return {
      padding: [cs.paddingLeft, cs.paddingRight],
      name: cell.querySelector('.os-group-header-name').getBoundingClientRect().x,
    };
  });
};

for (const [form, markup] of [
  ['React', react],
  ['HTML', html],
]) {
  test(`${form}: a row head's cell has no padding at either density, and its name does not move`, async () => {
    const plain = await measure(markup(form === 'React' ? 'default' : undefined));
    const compact = await measure(markup('compact'));
    assert.deepEqual(plain.padding, ['0px', '0px']);
    assert.deepEqual(compact.padding, ['0px', '0px']);
    assert.equal(compact.name, plain.name);
  });
}
