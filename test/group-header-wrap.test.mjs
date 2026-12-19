import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GroupHeader, IconButton, Table, TableCell, TableRow } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// wrap lets a head's note wrap below 640px wide and puts the actions on a line of their own under it,
// at the start edge. Without it, and from 640px wide, the note still ends in an ellipsis on one line.

const NOTE =
  '2 need review · the last run failed at step 4 of 6 on db-eu-02.internal with exit code 1 after three retries';
const head = (wrap, as) =>
  h(GroupHeader, {
    name: 'Failed',
    count: 3,
    note: NOTE,
    wrap,
    as,
    colSpan: 1,
    collapsible: false,
    actions: h(IconButton, { icon: 'plus', label: 'Add run', size: 'sm' }),
  });
const markup = (wrap, as) =>
  renderToStaticMarkup(
    as === 'row'
      ? h(
          Table,
          { phone: 'list', 'aria-label': 'Runs' },
          h(
            'tbody',
            null,
            head(wrap, 'row'),
            h(TableRow, null, h(TableCell, { part: 'title' }, 'Nightly')),
          ),
        )
      : head(wrap, 'div'),
  );

test('wrap renders data-wrap on the band, and leaving it out renders nothing', () => {
  assert.match(
    markup(true, 'div'),
    /<div class="os-group-header" data-collapsible="false" data-wrap="">/,
  );
  assert.doesNotMatch(markup(false, 'div'), /data-wrap/);
  assert.match(
    markup(true, 'row'),
    /<div class="os-group-header" data-collapsible="false" data-wrap="">/,
  );
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const measure = async (width, wrap, as) => {
  const page = await open(browser, markup(wrap, as), { width, touch: width < 640 });
  return page.locator('.os-group-header').evaluate((band) => {
    const box = (selector) => band.querySelector(selector).getBoundingClientRect();
    const note = band.querySelector('.os-group-header-note');
    const cs = globalThis.getComputedStyle(note);
    const bandBox = band.getBoundingClientRect();
    return {
      band: bandBox.height,
      noteHeight: note.getBoundingClientRect().height,
      noteLine: Number.parseFloat(cs.lineHeight),
      noteOverflow: note.scrollWidth - note.clientWidth,
      whiteSpace: cs.whiteSpace,
      textOverflow: cs.textOverflow,
      actionTop: box('.os-icon-button').top,
      actionLeft: box('.os-icon-button').left,
      noteBottom: note.getBoundingClientRect().bottom,
      startEdge: bandBox.left + Number.parseFloat(globalThis.getComputedStyle(band).paddingLeft),
      right: bandBox.right,
      toggles: band.querySelectorAll('.os-group-header-toggle').length,
    };
  });
};

for (const as of ['div', 'row']) {
  test(`390px, ${as}: the note wraps, the head grows and the action sits under the note at the start edge`, async () => {
    const [wrapped, plain] = await Promise.all([measure(390, true, as), measure(390, false, as)]);
    assert.ok(wrapped.noteHeight >= wrapped.noteLine * 2 - 1, `${wrapped.noteHeight} for a note`);
    assert.equal(wrapped.whiteSpace, 'normal');
    assert.equal(wrapped.noteOverflow, 0);
    assert.ok(wrapped.band > plain.band, `${wrapped.band} against ${plain.band}`);
    assert.ok(
      wrapped.actionTop >= wrapped.noteBottom - 0.5,
      `${wrapped.actionTop} under ${wrapped.noteBottom}`,
    );
    assert.ok(
      Math.abs(wrapped.actionLeft - wrapped.startEdge) <= 1,
      `${wrapped.actionLeft} at ${wrapped.startEdge}`,
    );
  });

  test(`390px, ${as}: without wrap the note still clips on one line`, async () => {
    const plain = await measure(390, false, as);
    assert.equal(plain.whiteSpace, 'nowrap');
    assert.equal(plain.textOverflow, 'ellipsis');
    assert.ok(plain.noteHeight <= plain.noteLine + 1, `${plain.noteHeight} is one line`);
  });

  test(`640px, ${as}: wrap changes nothing`, async () => {
    const [wrapped, plain] = await Promise.all([measure(640, true, as), measure(640, false, as)]);
    assert.deepEqual(wrapped, plain);
  });
}
