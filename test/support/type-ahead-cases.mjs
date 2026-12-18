import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

/** The items every type-ahead fixture shows, in order. The fixtures put a handler that calls preventDefault on k, the first letter of Kickoff, and give Archive the textValue omega. */
export const ITEMS = [
  'Budget',
  'readme.md',
  'Release notes',
  'Report',
  'report-final',
  'Roadmap',
  'Kickoff',
  'Quarterly',
  'Zebra',
  'Archive',
];

const PAUSE = 800;

/** Sends each character as a keydown to the focused item within one evaluate, so a busy host cannot stretch the gap between keys past 700 ms. */
export const typeKeys = (page, text) =>
  page.evaluate(
    (keys) => {
      for (const key of keys) {
        const event = new globalThis.KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
          shiftKey: key !== key.toLowerCase(),
        });
        globalThis.document.activeElement.dispatchEvent(event);
      }
    },
    [...text],
  );

/**
 * The type-ahead contract, run against one product part in both renderings. A fixture is the adapter:
 * open() shows it with Budget selected and the focus stop, selected() lists the selected titles,
 * focused() the title of the item holding focus, picks() the selections the product was called with
 * (undefined in plain HTML, where nothing is called), press(name) a mouse press on an item,
 * and inside(kind) focuses a control inside the Budget item.
 */
export function defineTypeAhead(label, page, fixtures) {
  for (const fixture of fixtures) {
    const { rendering, open, selected, focused, picks, press, inside } = fixture;
    describe(label + ': ' + rendering, () => {
      const type = (text) => typeKeys(page(), text);
      const pause = () => page().waitForTimeout(PAUSE);
      const alone = async (name, message) => {
        assert.deepEqual(await selected(), [name], message);
        assert.equal(await focused(), name, message);
      };

      test('1. a letter moves to the next item that starts with it and selects it alone, as an arrow does', async () => {
        await open();
        await page().keyboard.press('ArrowDown');
        const arrow = await picks();
        await open();
        await type('r');
        await alone('readme.md');
        const typed = await picks();
        assert.equal(typed?.length, arrow?.length);
        assert.ok(typed === undefined || (typed[0].length === 1 && arrow[0].length === 1));
      });

      test('0. real key presses in a burst give the same result', async () => {
        let longest = Infinity;
        for (let attempt = 0; attempt < 3 && longest > 400; attempt += 1) {
          await open();
          await page().evaluate(() => {
            globalThis.gaps = [];
            globalThis.document.addEventListener(
              'keydown',
              (event) => globalThis.gaps.push(event.timeStamp),
              true,
            );
          });
          await page().keyboard.type('rep');
          const stamps = await page().evaluate(() => globalThis.gaps);
          longest = Math.max(...stamps.slice(1).map((at, i) => at - stamps[i]));
        }
        assert.ok(longest <= 400, 'the host kept the keys apart: ' + longest);
        await alone('Report');
      });

      test('2. it is case-insensitive, ignores leading whitespace and wraps past the end', async () => {
        await open();
        await type('RO');
        await alone('Roadmap');
        await pause();
        await type('z');
        await alone('Zebra');
        await pause();
        await type('b');
        await alone('Budget');
      });

      test('3. keys within 700 ms extend the word from the current item, which stays while it matches', async () => {
        await open();
        await type('rep');
        await alone('Report');
        const before = await picks();
        await type('o');
        await alone('Report');
        assert.deepEqual(await picks(), before, 'staying on the item calls nothing');
        await type('rt-');
        await alone('report-final');
      });

      test('4. after 700 ms a new word starts', async () => {
        await open();
        await type('r');
        await alone('readme.md');
        await pause();
        await type('q');
        await alone('Quarterly');
      });

      test('5. one letter typed again cycles through the items that start with it', async () => {
        await open();
        await type('r');
        await alone('readme.md');
        await type('r');
        await alone('Release notes');
        await type('r');
        await alone('Report');
        await type('rr');
        await alone('Roadmap');
        await type('r');
        await alone('readme.md');
      });

      test('6. the title is the item name, or its textValue when it has one', async () => {
        await open();
        await type('Ω');
        await alone('Budget');
        await pause();
        await type('om');
        await alone('Archive');
      });

      test('7. Space joins a word once it has started', async () => {
        await open();
        await type('release n');
        await alone('Release notes');
      });

      test('8. no match moves nothing, calls nothing, and the word keeps growing until the pause', async () => {
        await open();
        const before = await picks();
        await type('x');
        await type('r');
        await alone('Budget');
        assert.deepEqual(await picks(), before);
        await pause();
        await type('r');
        await alone('readme.md');
      });

      for (const key of ['Escape', 'ArrowDown', 'ArrowUp', 'Home', 'End']) {
        test('9. ' + key + ' ends the word', async () => {
          await open();
          await type('r');
          await page().keyboard.press(key);
          await type('q');
          assert.deepEqual(await selected(), ['Quarterly'], key);
        });
      }

      test('9. a press on an item ends the word', async () => {
        await open();
        await type('r');
        await press('Zebra');
        await type('q');
        assert.deepEqual(await selected(), ['Quarterly']);
      });

      test("10. nothing moves with Cmd, Ctrl or Alt held, and Shift is a letter's", async () => {
        await open();
        for (const chord of ['Control+z', 'Alt+z', 'Meta+z']) {
          await page().keyboard.press(chord);
          await alone('Budget', chord);
        }
        await type('Z');
        await alone('Zebra');
      });

      test("11. a key typed in a control inside the item is the control's", async () => {
        await open();
        for (const kind of ['button', 'input']) {
          await inside(kind);
          await page().keyboard.type('z');
          assert.deepEqual(await selected(), ['Budget'], kind);
          assert.notEqual(await focused(), 'Zebra', kind);
        }
        assert.equal(await page().evaluate(() => globalThis.document.activeElement.value), 'z');
      });

      test('12. nothing happens while a menu is open', async () => {
        await open();
        await page().evaluate(() => {
          const menu = globalThis.document.createElement('div');
          menu.setAttribute('role', 'menu');
          menu.setAttribute('popover', 'manual');
          menu.id = 'open-menu';
          globalThis.document.body.append(menu);
          menu.showPopover();
        });
        await type('z');
        assert.deepEqual(await selected(), ['Budget']);
      });

      test('13. a product handler on the item that calls preventDefault first wins', async () => {
        await open();
        await type('k');
        await alone('Budget');
      });

      test('14. the item scrolls into view', async () => {
        await open();
        await type('om');
        const visible = await page().evaluate(() => {
          const area = globalThis.document.getElementById('area').getBoundingClientRect();
          const item = globalThis.document.activeElement.getBoundingClientRect();
          return item.top >= area.top - 1 && item.bottom <= area.bottom + 1;
        });
        assert.equal(visible, true);
      });
    });
  }
}
