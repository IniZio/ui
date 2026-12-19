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

// A wrapped head is as tall as what it holds in every form below 640px, so it never overlaps the row
// under it, and the fine head height of a row without a toggle or actions holds from 640px.

const SHORT_NOTE = 'Two need review after the last run of the nightly job, three ran clean';
const formHead = ({ as, actions, collapsible, wrap = true }) => {
  const props = { name: 'Failed', note: SHORT_NOTE, wrap, as, colSpan: 1, collapsible: false };
  if (collapsible) Object.assign(props, { collapsible: true, expanded: true, controls: 'rows' });
  if (actions) props.actions = h(IconButton, { icon: 'plus', label: 'Add run', size: 'sm' });
  return h(GroupHeader, props);
};
const formMarkup = (form) =>
  renderToStaticMarkup(
    form.as === 'row'
      ? h(
          Table,
          { phone: 'list', 'aria-label': 'Runs' },
          h(
            'tbody',
            { id: 'rows' },
            formHead(form),
            h(TableRow, null, h(TableCell, { part: 'title' }, 'Nightly')),
          ),
        )
      : h('div', null, formHead(form), h('p', { id: 'next', style: { margin: 0 } }, 'Next')),
  );
const measureForm = async (width, form) => {
  const page = await open(browser, formMarkup(form), { width, touch: width < 640 });
  return page.locator('.os-group-header').evaluate((band) => {
    const outer = band.closest('th') ?? band;
    // A row head sticks below the title bar, so its box is read against the start of its tbody.
    const start = (band.closest('tbody') ?? band).getBoundingClientRect().top;
    const outerTop = outer.getBoundingClientRect().top;
    const next =
      outer.closest('tr')?.nextElementSibling ?? band.parentElement.querySelector('#next');
    const parts = [...band.querySelectorAll('.os-group-header-label, .os-icon-button, button')];
    const name = band.querySelector('.os-group-header-name');
    const note = band.querySelector('.os-group-header-note');
    const nameCs = globalThis.getComputedStyle(name);
    const noteCs = globalThis.getComputedStyle(note);
    return {
      head: outer.getBoundingClientRect().height,
      band: band.getBoundingClientRect().height,
      headBottom: start + outer.getBoundingClientRect().height,
      contentBottom:
        start + Math.max(...parts.map((p) => p.getBoundingClientRect().bottom)) - outerTop,
      nextTop: next.getBoundingClientRect().top,
      nameLine: nameCs.lineHeight,
      nameBottom: name.getBoundingClientRect().bottom,
      noteTop: note.getBoundingClientRect().top,
      noteHeight: note.getBoundingClientRect().height,
      noteSize: noteCs.fontSize,
      noteLine: noteCs.lineHeight,
    };
  });
};
const FORMS = ['div', 'row'].flatMap((as) =>
  [false, true].flatMap((actions) =>
    [false, true].map((collapsible) => ({ as, actions, collapsible })),
  ),
);
const formName = ({ as, actions, collapsible }) =>
  `${as}${actions ? ' with actions' : ''}${collapsible ? ' with a toggle' : ''}`;

for (const form of FORMS) {
  test(`390px, ${formName(form)}: a wrapped head holds its content and ends above the next row`, async () => {
    const m = await measureForm(390, form);
    assert.ok(m.contentBottom <= m.headBottom + 0.5, `${m.contentBottom} inside ${m.headBottom}`);
    assert.ok(m.headBottom <= m.nextTop + 0.5, `${m.headBottom} above ${m.nextTop}`);
  });
}

test('1024px: a wrapped row head without a toggle or actions keeps the fine head height', async () => {
  const form = { as: 'row', actions: false, collapsible: false };
  const [wrapped, plain] = await Promise.all([
    measureForm(1024, form),
    measureForm(1024, { ...form, wrap: false }),
  ]);
  assert.deepEqual(wrapped, plain);
});

test('390px: a name over a two-line note with no toggle or actions is the text and its padding', async () => {
  const m = await measureForm(390, { as: 'row', actions: false, collapsible: false });
  const line = Number.parseFloat(m.noteLine);
  assert.equal(m.noteHeight, line * 2, `${m.noteHeight} is two lines of ${line}`);
  assert.equal(m.nameLine, '20px');
  assert.equal(m.noteSize, '13px');
  assert.equal(m.noteLine, '18px');
  assert.ok(m.noteTop - m.nameBottom <= 2, `${m.noteTop - m.nameBottom}px between the lines`);
  assert.ok(m.head <= 66, `${m.head}px tall`);
});

test('390px: with a toggle the name line still holds the toggle box', async () => {
  const m = await measureForm(390, { as: 'row', actions: false, collapsible: true });
  assert.equal(m.nameLine, '36px');
});

test('390px: the actions keep a line of their own under a tight note', async () => {
  const page = await open(browser, formMarkup({ as: 'row', actions: true, collapsible: false }), {
    width: 390,
    touch: true,
  });
  const [note, action] = await Promise.all([
    page.locator('.os-group-header-note').boundingBox(),
    page.locator('.os-group-header .os-icon-button').boundingBox(),
  ]);
  assert.ok(action.y >= note.y + note.height - 0.5, `${action.y} under ${note.y + note.height}`);
});

test('1024px: a wrapped head with a note keeps its one-line form', async () => {
  for (const form of [
    { as: 'row', actions: false, collapsible: false },
    { as: 'div', actions: true, collapsible: true },
  ]) {
    const [wrapped, plain] = await Promise.all([
      measureForm(1024, form),
      measureForm(1024, { ...form, wrap: false }),
    ]);
    assert.deepEqual(wrapped, plain);
  }
});
