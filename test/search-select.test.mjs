import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import postcss from 'postcss';
import { bundle } from './support/react-page.mjs';
import { launch, open } from './support/styled-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// SearchSelect: a button that shows the current choice and opens a searchable list. This file covers the
// plain-HTML form: the phone rules of the built stylesheet, the public classes, the docs section, and the
// behaviour in dist/os.js (the highlight, the keys, focus on close, and rows the product swaps while open).

const dir = (path) => fileURLToPath(new URL(path, import.meta.url));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const lock = await readFile(dir('../public-api.lock'), 'utf8');
const docs = await readFile(dir('../docs/plain-html.md'), 'utf8');

const CLASSES = [
  'os-search-select',
  'os-search-select-trigger',
  'os-search-select-popup',
  'os-search-select-search',
  'os-search-select-list',
  'os-search-select-item',
  'os-search-select-tick',
  'os-search-select-label',
  'os-search-select-note',
  'os-search-select-status',
  'os-search-select-empty',
  'os-search-select-foot',
];

const phone = (selector) => {
  const found = [];
  postcss.parse(css).walkAtRules('media', (media) => {
    if (!/width\s*<\s*640px/.test(media.params)) return;
    media.walkRules((rule) => {
      if (rule.selectors.some((s) => s.includes(selector))) found.push(rule);
    });
  });
  return found;
};
const declared = (rules, prop) =>
  rules.flatMap((rule) => {
    const out = [];
    rule.walkDecls(prop, (decl) => out.push(decl.value));
    return out;
  });

describe('built stylesheet and docs', () => {
  test('below 640px the rows and the search field are 44px and the field is 16px', () => {
    assert.ok(declared(phone('.os-search-select-item'), 'height').includes('44px'));
    const search = phone('.os-search-select-search');
    assert.ok(declared(search, 'height').includes('44px'), 'the search field is 44px high');
    assert.ok(declared(search, 'font-size').includes('16px'), 'its text is 16px');
  });

  test('below 640px the popup is a sheet on the bottom edge, at most 62dvh, and full height while searching', () => {
    const popup = phone('.os-search-select-popup');
    assert.ok(declared(popup, 'position').includes('fixed'));
    assert.ok(declared(popup, 'inset').some((v) => /^auto 0 0\b/.test(v)));
    assert.ok(declared(popup, 'max-height').includes('62dvh'));
    const searching = popup.filter((rule) => rule.selector.includes(':has('));
    assert.ok(
      declared(searching, 'max-height').some((v) => v.includes('var(--os-sheet-gap)')),
      'a focused search field lifts the sheet to var(--os-sheet-gap) from the top',
    );
    assert.ok(declared(phone('.os-search-select-backdrop'), 'display').includes('block'));
  });

  test('the plain classes are in the public API lock', () => {
    const classes = new Set(lock.split('\n'));
    for (const name of CLASSES) assert.ok(classes.has(name), name + ' is in public-api.lock');
  });

  test('plain-html.md has a Search select section naming each class', () => {
    const at = docs.indexOf('\n## Search select\n');
    assert.ok(at >= 0, 'a "## Search select" heading');
    const end = docs.indexOf('\n## ', at + 1);
    const section = docs.slice(at, end < 0 ? undefined : end);
    for (const name of CLASSES) assert.ok(section.includes(name), name + ' is in the section');
    assert.match(section, /popovertarget/);
    assert.match(section, /aria-activedescendant/);
  });
});

const row = (id, label, extra = '', note = '') =>
  '<button type="button" tabindex="-1" role="option" class="os-search-select-item" id="' +
  id +
  '" aria-selected="false"' +
  extra +
  '><span class="os-search-select-tick" aria-hidden="true"></span><span class="os-search-select-label">' +
  label +
  '</span>' +
  note +
  '</button>';

const rows = (n, prefix = 'repo') =>
  Array.from({ length: n }, (_, i) =>
    row(prefix + '-' + i, 'example-org/' + prefix + '-' + i),
  ).join('');

const list = (inner) =>
  '<div id="list" class="os-search-select-list" role="listbox" aria-label="Repository" tabindex="-1">' +
  inner +
  '</div>';

const SEARCH =
  '<div class="os-search-select-search"><input id="q" class="os-input" data-size="sm" type="text" role="combobox" aria-expanded="true" aria-controls="list" aria-autocomplete="list" aria-label="Search repositories" placeholder="Search"></div>';

const select = (inner, { search = true } = {}) =>
  '<span class="os-search-select">' +
  '<button type="button" id="trigger" class="os-button os-search-select-trigger" data-variant="quiet" data-size="md" popovertarget="popup" aria-haspopup="dialog" aria-expanded="false">Repository</button>' +
  '<div id="popup" class="os-search-select-popup" popover role="dialog" aria-label="Repository" tabindex="-1">' +
  (search ? SEARCH : '') +
  list(inner) +
  '</div></span><button id="after" type="button">After</button>';

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const load = async (markup, { width = 1280, touch = false } = {}) => {
  const page = await open(browser, markup, { width, touch });
  await page.addStyleTag({ content: 'body{margin:0}' });
  await page.addScriptTag({ content: script });
  await page.evaluate(() => {
    globalThis.picked = [];
    globalThis.document.addEventListener('click', (event) => {
      const item = event.target.closest?.('.os-search-select-item');
      if (item) globalThis.picked.push(item.id);
    });
  });
  return page;
};

const active = (page) => page.evaluate(() => globalThis.document.activeElement?.id ?? '');
const highlighted = (page) =>
  page.evaluate(() =>
    [...globalThis.document.querySelectorAll('[data-highlighted]')].map((el) => el.id),
  );
const described = (page, owner) =>
  page.locator(owner).evaluate((el) => el.getAttribute('aria-activedescendant'));
// os.js puts focus back in the toggle event, a task after the popover closes.
const onTrigger = (page) =>
  page.waitForFunction(() => globalThis.document.activeElement?.id === 'trigger');
const shown = (page) => page.locator('#popup').evaluate((el) => el.matches(':popover-open'));
const opened = async (page, { settle = true } = {}) => {
  await page.locator('#trigger').click();
  await page.locator('#popup:popover-open').waitFor();
  await page.evaluate(() =>
    Promise.all(globalThis.document.getAnimations().map((a) => a.finished)),
  );
  // os.js moves focus in the toggle event, a task after the popover opens.
  if (settle)
    await page.waitForFunction(() =>
      globalThis.document.getElementById('popup').contains(globalThis.document.activeElement),
    );
};

describe('behaviour on a wide window', () => {
  test('opening puts focus in the search field, and a key moves the highlight with aria-activedescendant', async () => {
    const page = await load(select(rows(4)));
    try {
      await opened(page);
      assert.equal(await active(page), 'q');
      await page.keyboard.press('ArrowDown');
      assert.deepEqual(await highlighted(page), ['repo-0']);
      assert.equal(await described(page, '#q'), 'repo-0');
      await page.keyboard.press('ArrowDown');
      assert.deepEqual(await highlighted(page), ['repo-1']);
      assert.equal(await described(page, '#q'), 'repo-1');
      assert.equal(await active(page), 'q', 'focus stays in the search field');
    } finally {
      await page.close();
    }
  });

  test('ArrowDown wraps from the last row to the first, ArrowUp from the first to the last', async () => {
    const page = await load(select(rows(3)));
    try {
      await opened(page);
      await page.keyboard.press('ArrowUp');
      assert.deepEqual(
        await highlighted(page),
        ['repo-2'],
        'ArrowUp with nothing highlighted lands on the last row',
      );
      await page.keyboard.press('ArrowDown');
      assert.deepEqual(await highlighted(page), ['repo-0'], 'ArrowDown at the end wraps');
      await page.keyboard.press('ArrowUp');
      assert.deepEqual(await highlighted(page), ['repo-2'], 'ArrowUp at the start wraps');
    } finally {
      await page.close();
    }
  });

  test('Home and End jump to the first and the last row, and a disabled row takes the highlight too', async () => {
    const page = await load(select(rows(3) + row('z', 'Zulu', ' aria-disabled="true"')));
    try {
      await opened(page);
      await page.keyboard.press('End');
      assert.deepEqual(await highlighted(page), ['z']);
      await page.keyboard.press('Home');
      assert.deepEqual(await highlighted(page), ['repo-0']);
      await page.keyboard.press('ArrowUp');
      assert.deepEqual(
        await highlighted(page),
        ['z'],
        'ArrowUp from the first row wraps to the last',
      );
      await page.keyboard.press('Enter');
      assert.deepEqual(
        await page.evaluate(() => globalThis.picked),
        [],
        'Enter on a disabled row picks nothing',
      );
      assert.equal(await shown(page), true);
    } finally {
      await page.close();
    }
  });

  test('opening highlights the chosen row, and closing clears the highlight', async () => {
    const chosen = row('on', 'Chosen').replace('aria-selected="false"', 'aria-selected="true"');
    const page = await load(select(rows(2) + chosen + rows(2, 'tail')));
    try {
      await opened(page);
      assert.deepEqual(await highlighted(page), ['on']);
      assert.equal(await described(page, '#q'), 'on');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !globalThis.document.querySelector('[data-highlighted]'));
      assert.deepEqual(await highlighted(page), []);
      assert.equal(await described(page, '#q'), null);
    } finally {
      await page.close();
    }
  });

  test('the row under the pointer takes the highlight', async () => {
    const page = await load(select(rows(4)));
    try {
      await opened(page);
      await page.locator('#repo-2').hover();
      assert.deepEqual(await highlighted(page), ['repo-2']);
    } finally {
      await page.close();
    }
  });

  test('Enter clicks the highlighted row, closes the popup and returns focus to the trigger', async () => {
    const page = await load(select(rows(4)));
    try {
      await opened(page);
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      assert.deepEqual(await page.evaluate(() => globalThis.picked), ['repo-1']);
      assert.equal(await shown(page), false);
      await onTrigger(page);
    } finally {
      await page.close();
    }
  });

  test('Enter with nothing highlighted does nothing, and a disabled row takes neither a hover nor a click', async () => {
    const page = await load(select(row('off', 'Archived', ' aria-disabled="true"') + rows(2)));
    try {
      await opened(page);
      await page.keyboard.press('Enter');
      assert.deepEqual(await page.evaluate(() => globalThis.picked), []);
      assert.equal(await shown(page), true, 'the popup stays open');
      await page.locator('#off').hover();
      assert.deepEqual(await highlighted(page), [], 'a disabled row takes no highlight');
      await page.locator('#off').click({ force: true });
      assert.deepEqual(await page.evaluate(() => globalThis.picked), []);
      assert.equal(await shown(page), true, 'a click on a disabled row does not close the popup');
    } finally {
      await page.close();
    }
  });

  test('Escape closes the popup and focus returns to the trigger', async () => {
    const page = await load(select(rows(4)));
    try {
      await opened(page);
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Escape');
      assert.equal(await shown(page), false);
      await onTrigger(page);
      assert.deepEqual(await page.evaluate(() => globalThis.picked), []);
    } finally {
      await page.close();
    }
  });

  test('Tab from the search field closes the popup and leaves focus where Tab put it', async () => {
    const page = await load(select(rows(4)));
    try {
      await opened(page);
      await page.keyboard.press('Tab');
      await page.waitForFunction(
        () => !globalThis.document.getElementById('popup').matches(':popover-open'),
      );
      assert.equal(await active(page), 'after');
    } finally {
      await page.close();
    }
  });

  test('a popup with no search field takes focus on its list, which holds aria-activedescendant', async () => {
    const page = await load(select(rows(3), { search: false }));
    try {
      await opened(page);
      assert.equal(await active(page), 'list');
      await page.keyboard.press('ArrowDown');
      assert.deepEqual(await highlighted(page), ['repo-0']);
      assert.equal(await described(page, '#list'), 'repo-0');
      await page.keyboard.press('Enter');
      assert.deepEqual(await page.evaluate(() => globalThis.picked), ['repo-0']);
      await onTrigger(page);
    } finally {
      await page.close();
    }
  });

  test('the trigger opens on ArrowDown and keeps aria-expanded in step', async () => {
    const page = await load(select(rows(3)));
    try {
      await page.locator('#trigger').focus();
      await page.keyboard.press('ArrowDown');
      await page.locator('#popup:popover-open').waitFor();
      await page.waitForFunction(
        () =>
          globalThis.document.getElementById('trigger').getAttribute('aria-expanded') === 'true',
      );
      assert.equal(await page.locator('#trigger').getAttribute('aria-expanded'), 'true');
      await page.waitForFunction(() => globalThis.document.activeElement?.id === 'q');
      assert.equal(await active(page), 'q');
      await page.keyboard.press('Escape');
      await page.waitForFunction(
        () =>
          globalThis.document.getElementById('trigger').getAttribute('aria-expanded') === 'false',
      );
    } finally {
      await page.close();
    }
  });
});

describe('inside details open', () => {
  const inDetails = (inner, options) =>
    '<button id="before" type="button">Before</button><details open><summary id="summary">Run</summary><div>' +
    select(inner, options) +
    '<button id="start" type="button">Start</button></div></details>';

  test('Shift+Tab from the search field closes the popup and puts focus on the trigger', async () => {
    const page = await load(inDetails(rows(4)));
    try {
      await opened(page);
      assert.equal(await active(page), 'q');
      await page.keyboard.press('Shift+Tab');
      await onTrigger(page);
      assert.equal(await shown(page), false);
    } finally {
      await page.close();
    }
  });

  test('Shift+Tab from the list with no search field closes the popup and puts focus on the trigger', async () => {
    const page = await load(inDetails(rows(3), { search: false }));
    try {
      await opened(page);
      assert.equal(await active(page), 'list');
      await page.keyboard.press('Shift+Tab');
      await onTrigger(page);
      assert.equal(await shown(page), false);
    } finally {
      await page.close();
    }
  });

  test('Tab from the search field closes the popup and moves focus out of it', async () => {
    const page = await load(inDetails(rows(4)));
    try {
      await opened(page);
      await page.keyboard.press('Tab');
      await page.waitForFunction(
        () => !globalThis.document.getElementById('popup').matches(':popover-open'),
      );
      const at = await page.evaluate(() => {
        const focused = globalThis.document.activeElement;
        return {
          id: focused?.id ?? '',
          inside: globalThis.document.getElementById('popup').contains(focused),
        };
      });
      assert.equal(at.inside, false);
      assert.equal(at.id, 'after');
    } finally {
      await page.close();
    }
  });
});

describe('rows the product swaps while the popup is open', () => {
  const swap = (page, inner) =>
    page.evaluate((html) => {
      globalThis.document.getElementById('list').innerHTML = html;
    }, inner);

  test('after the rows are replaced the highlight is on the first enabled row and keys keep working', async () => {
    const page = await load(select(rows(4)));
    try {
      await opened(page);
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await swap(page, row('x-off', 'Archived', ' aria-disabled="true"') + rows(3, 'new'));
      await page.waitForFunction(() => globalThis.document.querySelector('[data-highlighted]'));
      assert.deepEqual(await highlighted(page), ['new-0']);
      assert.equal(await described(page, '#q'), 'new-0');
      await page.keyboard.press('ArrowDown');
      assert.deepEqual(await highlighted(page), ['new-1']);
      await page.keyboard.press('Enter');
      assert.deepEqual(await page.evaluate(() => globalThis.picked), ['new-1']);
    } finally {
      await page.close();
    }
  });

  test('a row swapped in after typing is reached by the keys, with the old highlight gone', async () => {
    const page = await load(select(rows(4)));
    try {
      await opened(page);
      await page.keyboard.press('End');
      await page.keyboard.type('shop');
      await swap(page, row('only', 'example-org/shop-web'));
      await page.waitForFunction(() =>
        globalThis.document.getElementById('only')?.hasAttribute('data-highlighted'),
      );
      assert.deepEqual(await highlighted(page), ['only']);
      await page.keyboard.press('Enter');
      assert.deepEqual(await page.evaluate(() => globalThis.picked), ['only']);
    } finally {
      await page.close();
    }
  });

  test('replacing the whole popup content keeps focus in the new search field and the keys working', async () => {
    const page = await load(select(rows(3)));
    try {
      await opened(page);
      await page.evaluate(
        ([search, inner]) => {
          globalThis.document.getElementById('popup').innerHTML = search + inner;
        },
        [SEARCH, list(rows(2, 'fresh'))],
      );
      await page.waitForFunction(() => globalThis.document.querySelector('[data-highlighted]'));
      assert.deepEqual(await highlighted(page), ['fresh-0']);
      assert.equal(await active(page), 'q', 'focus is back in the new search field');
      await page.keyboard.press('ArrowDown');
      assert.deepEqual(await highlighted(page), ['fresh-1']);
      await page.keyboard.press('Escape');
      await onTrigger(page);
    } finally {
      await page.close();
    }
  });

  test('swapped rows still close the popup on a click', async () => {
    const page = await load(select(rows(2)));
    try {
      await opened(page);
      await swap(page, rows(2, 'again'));
      await page.locator('#again-1').click();
      assert.deepEqual(await page.evaluate(() => globalThis.picked), ['again-1']);
      assert.equal(await shown(page), false);
      await onTrigger(page);
    } finally {
      await page.close();
    }
  });
});

const gap = (page, field, line) =>
  page.evaluate(
    ([f, l]) =>
      globalThis.document.querySelector(l).getBoundingClientRect().top -
      globalThis.document.querySelector(f).getBoundingClientRect().bottom,
    [field, line],
  );

describe('on a phone', () => {
  const PHONE = { width: 390, touch: true };

  test('the sheet sits on the bottom edge, its rows are 44px, and the search field is not focused', async () => {
    const page = await load(select(rows(6)), PHONE);
    try {
      await opened(page, { settle: false });
      assert.notEqual(await active(page), 'q', 'the keyboard does not rise on open');
      const box = await page.locator('#popup').evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, bottom: r.bottom, vh: globalThis.innerHeight };
      });
      assert.equal(box.left, 0);
      assert.equal(box.right, 390);
      assert.equal(box.bottom, box.vh);
      const heights = await page
        .locator('.os-search-select-item')
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
      assert.deepEqual([...new Set(heights)], [44]);
      const field = await page.locator('#q').evaluate((el) => {
        const cs = globalThis.getComputedStyle(el);
        return { height: el.getBoundingClientRect().height, size: cs.fontSize };
      });
      assert.deepEqual(field, { height: 44, size: '16px' });
    } finally {
      await page.close();
    }
  });

  test('at rest the sheet is at most 62dvh, and while the search field has focus its top is var(--os-sheet-gap) from the top', async () => {
    const page = await load(select(rows(60)), PHONE);
    try {
      await opened(page, { settle: false });
      const vh = await page.evaluate(() => globalThis.innerHeight);
      const rest = await page.locator('#popup').evaluate((el) => el.getBoundingClientRect());
      assert.ok(Math.abs(rest.height - vh * 0.62) <= 1, 'rest height ' + rest.height + ' of ' + vh);
      await page.locator('#q').focus();
      await page.waitForFunction(() => {
        const top = globalThis.document.getElementById('popup').getBoundingClientRect().top;
        return top <= 48.5;
      });
      const top = await page.locator('#popup').evaluate((el) => el.getBoundingClientRect().top);
      assert.ok(Math.abs(top - 48) <= 0.5, 'top ' + top);
      const scrolls = await page
        .locator('#list')
        .evaluate((el) => el.scrollHeight > el.clientHeight);
      assert.ok(scrolls, 'the list scrolls inside the sheet');
    } finally {
      await page.close();
    }
  });

  test('with no rows the empty line sits under the focused search field', async () => {
    const markup = select(' \n ').replace(
      '</div></div></span>',
      '</div><div class="os-search-select-empty">No matches.</div></div></span>',
    );
    const page = await load(markup, PHONE);
    try {
      await opened(page, { settle: false });
      await page.locator('#q').focus();
      await page.waitForFunction(
        () => globalThis.document.getElementById('popup').getBoundingClientRect().top <= 48.5,
      );
      const between = await gap(page, '#q', '.os-search-select-empty');
      assert.ok(between >= 0 && between <= 16, 'gap ' + between);
    } finally {
      await page.close();
    }
  });

  test('a scrim above the sheet is drawn, and Escape still returns focus to the trigger', async () => {
    const page = await load(select(rows(3)), PHONE);
    try {
      await opened(page, { settle: false });
      const scrim = await page.evaluate(() => {
        const cs = globalThis.getComputedStyle(
          globalThis.document.getElementById('popup'),
          '::backdrop',
        );
        return cs.backgroundColor;
      });
      assert.notEqual(scrim, 'rgba(0, 0, 0, 0)');
      await page.keyboard.press('Escape');
      assert.equal(await shown(page), false);
      await onTrigger(page);
    } finally {
      await page.close();
    }
  });
});

describe('look', () => {
  test('a wide popup is at least 280px and at most 400px wide, and the tick column is 14px', async () => {
    const page = await load(select(rows(3)));
    try {
      await opened(page);
      const popup = await page.locator('#popup').evaluate((el) => el.getBoundingClientRect().width);
      assert.ok(popup >= 280 && popup <= 400, 'popup width ' + popup);
      const tick = await page
        .locator('.os-search-select-tick')
        .first()
        .evaluate((el) => el.getBoundingClientRect().width);
      assert.equal(tick, 14);
    } finally {
      await page.close();
    }
  });
});

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const names = (n) =>
  JSON.stringify(
    Array.from({ length: n }, (_, i) => ({ value: 'v' + i, label: 'example-org/repo-' + i })),
  );
const app = (n, props = '') => `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SearchSelect } from ${entry};
globalThis.picks = [];
globalThis.queries = [];
function App() {
  const [value, setValue] = useState(null);
  const pick = (next) => { globalThis.picks.push(next); setValue(next); };
  const box = h(SearchSelect, { label: 'Repository', items: ${names(n)}, value, onValueChange: pick, ${props} });
  return h('div', null, h('div', { id: 'box', style: { width: '160px' } }, box), h('button', { id: 'after', type: 'button' }, 'After'));
}
createRoot(globalThis.document.getElementById('root')).render(h(App));`;

describe('React form', () => {
  const mount = async (source, { width = 1280, touch = false } = {}) => {
    const code = await bundle(source);
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      hasTouch: touch,
      isMobile: touch,
    });
    page.setDefaultTimeout(5000);
    await page.setContent(
      withStyles('<html data-scheme="light"><body><div id="root"></div></body></html>', css),
    );
    await page.addScriptTag({ content: code });
    await page.getByRole('combobox', { name: 'Repository' }).waitFor();
    return page;
  };
  const settle = (page) =>
    page.evaluate(async () => {
      const doc = globalThis.document;
      const entryBegun = () => !doc.querySelector('[data-starting-style]');
      await new Promise((resolve) => {
        if (entryBegun()) return resolve();
        const watch = new globalThis.MutationObserver(() => {
          if (!entryBegun()) return;
          watch.disconnect();
          resolve();
        });
        watch.observe(doc.body, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['data-starting-style'],
        });
      });
      let running = doc.getAnimations();
      while (running.length) {
        await Promise.allSettled(running.map((a) => a.finished));
        running = doc.getAnimations().filter((a) => a.playState !== 'finished');
      }
    });
  const picks = (page) => page.evaluate(() => globalThis.picks);
  const popup = (page) => page.getByRole('dialog', { name: 'Repository' });
  const focused = (page) => popup(page).locator('input:focus').waitFor();
  const marked = (page) =>
    page.evaluate(() =>
      [...globalThis.document.querySelectorAll('[data-highlighted]')].map((el) => el.textContent),
    );
  const trigger = (page) => page.getByRole('combobox', { name: 'Repository', exact: true });

  test('fewer items than searchFrom leave out the search field, and searchFrom brings it back', async () => {
    const few = await mount(await bundle(app(7)).then(() => app(7)));
    try {
      await trigger(few).click();
      await popup(few).waitFor();
      assert.equal(await few.locator('.os-search-select-search').count(), 0);
      assert.equal(await few.locator('input.os-input').count(), 0);
    } finally {
      await few.close();
    }
    const many = await mount(app(8));
    try {
      await trigger(many).click();
      await popup(many).waitFor();
      assert.equal(await many.locator('.os-search-select-search input.os-input').count(), 1);
    } finally {
      await many.close();
    }
    const lowered = await mount(app(3, 'searchFrom: 2'));
    try {
      await trigger(lowered).click();
      await popup(lowered).waitFor();
      assert.equal(await lowered.locator('.os-search-select-search input.os-input').count(), 1);
    } finally {
      await lowered.close();
    }
  });

  test('with onSearchChange the part does not filter: it reports the text and keeps every item', async () => {
    const page = await mount(app(3, 'onSearchChange: (q) => globalThis.queries.push(q)'));
    try {
      await trigger(page).click();
      await popup(page).waitFor();
      await page.locator('.os-search-select-search input:focus').waitFor();
      await page.keyboard.type('zzz');
      assert.deepEqual(await page.evaluate(() => globalThis.queries.at(-1)), 'zzz');
      assert.equal(await page.getByRole('option').count(), 3);
    } finally {
      await page.close();
    }
  });

  test('without onSearchChange the search field narrows the list and shows the empty line', async () => {
    const page = await mount(app(12));
    try {
      await trigger(page).click();
      await popup(page).waitFor();
      await page.locator('.os-search-select-search input:focus').waitFor();
      await page.keyboard.type('repo-11');
      assert.equal(await page.getByRole('option').count(), 1);
      await page.keyboard.type('x');
      assert.equal(await page.getByRole('option').count(), 0);
      await page.getByText('No matches.').waitFor();
    } finally {
      await page.close();
    }
  });

  test('Down and Up wrap, Enter picks the highlighted row and closes, focus returns to the trigger', async () => {
    const page = await mount(app(12));
    try {
      await trigger(page).focus();
      await page.keyboard.press('Enter');
      await popup(page).waitFor();
      await settle(page);
      await focused(page);
      await page.keyboard.press('ArrowUp');
      assert.deepEqual(
        await marked(page),
        ['example-org/repo-11'],
        'Up from nothing lands on the last row',
      );
      await page.keyboard.press('ArrowDown');
      assert.deepEqual(await marked(page), ['example-org/repo-0'], 'Down from the last row wraps');
      await page.keyboard.press('ArrowUp');
      assert.deepEqual(await marked(page), ['example-org/repo-11'], 'Up from the first row wraps');
      await page.keyboard.press('Home');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      assert.deepEqual(await picks(page), ['v1']);
      await popup(page).waitFor({ state: 'detached' });
      await page.waitForFunction(
        () => globalThis.document.activeElement?.getAttribute('role') === 'combobox',
      );
      assert.match(await trigger(page).innerText(), /example-org\/repo-1/);
    } finally {
      await page.close();
    }
  });

  test('Enter with nothing highlighted does nothing, and Escape closes with focus back on the trigger', async () => {
    const page = await mount(app(12));
    try {
      await trigger(page).click();
      await popup(page).waitFor();
      await focused(page);
      await page.keyboard.press('Enter');
      assert.equal(await popup(page).isVisible(), true);
      assert.deepEqual(await picks(page), []);
      await page.keyboard.press('Escape');
      await popup(page).waitFor({ state: 'detached' });
      await page.waitForFunction(
        () => globalThis.document.activeElement?.getAttribute('role') === 'combobox',
      );
    } finally {
      await page.close();
    }
  });

  test('a list with no search field still takes the keys', async () => {
    const page = await mount(app(4));
    try {
      await trigger(page).focus();
      await page.keyboard.press('Enter');
      await popup(page).waitFor();
      await settle(page);
      await focused(page);
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      assert.deepEqual(await picks(page), ['v1']);
    } finally {
      await page.close();
    }
  });

  test('a long choice ends in an ellipsis inside a 160px box and the chevron stays', async () => {
    const source = app(3).replace(
      'value, onValueChange',
      "value: 'v0', items: [{ value: 'v0', label: 'example-org/platform-services-deployment-config-archive-eu1' }], onValueChange",
    );
    const page = await mount(source);
    try {
      const read = await page.evaluate(() => {
        const button = globalThis.document.querySelector('[role=combobox]');
        const text = button.querySelector('[class*="value"]');
        const chevron = button.querySelector('svg');
        const box = globalThis.document.getElementById('box').getBoundingClientRect();
        return {
          buttonRight: button.getBoundingClientRect().right,
          boxRight: box.right,
          cut: text.scrollWidth > text.clientWidth,
          overflow: globalThis.getComputedStyle(text).textOverflow,
          chevron: chevron.getBoundingClientRect().width,
        };
      });
      assert.ok(read.buttonRight <= read.boxRight + 0.5, 'the trigger stays inside the box');
      assert.equal(read.cut, true);
      assert.equal(read.overflow, 'ellipsis');
      assert.equal(read.chevron, 14);
    } finally {
      await page.close();
    }
  });

  test('a chosen value is in the text colour and a placeholder is muted', async () => {
    const colour = async (source) => {
      const page = await mount(source);
      try {
        return await trigger(page).evaluate((el) => {
          const style = (node) => globalThis.getComputedStyle(node).color;
          const probe = el.appendChild(globalThis.document.createElement('i'));
          probe.style.color = 'var(--os-text)';
          return { value: style(el.querySelector('[class*="value"]')), page: style(probe) };
        });
      } finally {
        await page.close();
      }
    };
    const chosen = await colour(
      app(3).replace(
        'value, onValueChange',
        "value: 'v0', items: [{ value: 'v0', label: 'main' }], onValueChange",
      ),
    );
    const unset = await colour(
      app(3).replace('value, onValueChange', 'value: null, onValueChange'),
    );
    assert.equal(chosen.value, chosen.page);
    assert.notEqual(unset.value, chosen.value);
  });

  test('an open trigger keeps the fill of a hovered quiet button', async () => {
    const page = await mount(app(3));
    try {
      const fill = () =>
        trigger(page).evaluate((el) => globalThis.getComputedStyle(el).backgroundColor);
      const rest = await fill();
      await trigger(page).hover();
      await settle(page);
      const hovered = await fill();
      assert.notEqual(hovered, rest);
      await page.mouse.move(0, 0);
      await trigger(page).click();
      await popup(page).waitFor();
      await page.mouse.move(0, 0);
      await settle(page);
      assert.equal(await fill(), hovered);
    } finally {
      await page.close();
    }
  });

  test('below 640px the search field is not focused on open', async () => {
    const page = await mount(app(12), { width: 390, touch: true });
    try {
      await trigger(page).tap();
      await popup(page).waitFor();
      await settle(page);
      assert.equal(await page.locator('.os-search-select-search input:focus').count(), 0);
    } finally {
      await page.close();
    }
    const narrow = await mount(app(12), { width: 390 });
    try {
      await trigger(narrow).click();
      await popup(narrow).waitFor();
      await settle(narrow);
      assert.equal(await narrow.locator('.os-search-select-search input:focus').count(), 0);
    } finally {
      await narrow.close();
    }
  });
  test('Tab from the search field closes the popup and leaves focus where Tab put it', async () => {
    const page = await mount(app(12));
    try {
      await trigger(page).click();
      await popup(page).waitFor();
      await page.locator('.os-search-select-search input:focus').waitFor();
      await page.keyboard.press('Tab');
      await popup(page).waitFor({ state: 'detached' });
      await settle(page);
      assert.equal(await page.evaluate(() => globalThis.document.activeElement?.id), 'after');
    } finally {
      await page.close();
    }
  });

  for (const [count, where] of [
    [12, 'the search field'],
    [4, 'the list with no search field'],
  ]) {
    test(`Shift+Tab from ${where} closes the popup and puts focus on the trigger`, async () => {
      const page = await mount(app(count));
      try {
        await trigger(page).click();
        await popup(page).waitFor();
        await settle(page);
        await focused(page);
        await page.keyboard.press('Shift+Tab');
        await popup(page).waitFor({ state: 'detached' });
        await settle(page);
        assert.equal(
          await page.evaluate(() => globalThis.document.activeElement?.getAttribute('role')),
          'combobox',
        );
        assert.equal(await trigger(page).getAttribute('aria-expanded'), 'false');
      } finally {
        await page.close();
      }
    });
  }

  test('below 640px with no rows the empty line sits under the focused search field', async () => {
    const page = await mount(app(12), { width: 390 });
    try {
      await trigger(page).click();
      await popup(page).waitFor();
      await settle(page);
      await page.locator('.os-search-select-search input').click();
      await page.keyboard.type('zzz');
      await page.getByText('No matches.').waitFor();
      await settle(page);
      const between = await gap(page, '.os-search-select-search input', '.os-search-select-empty');
      assert.ok(between >= 0 && between <= 16, 'gap ' + between);
    } finally {
      await page.close();
    }
  });
});
