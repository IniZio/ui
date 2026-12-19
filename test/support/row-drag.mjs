// What the row drag tests record in the page, so each reads back what a product's own handlers saw.
export const RECORD = `
globalThis.rec = { starts: [], images: [], overs: [], changes: [], data: [], accepts: [], drops: [], ends: 0 };
const setImage = DataTransfer.prototype.setDragImage;
DataTransfer.prototype.setDragImage = function (element, x, y) {
  globalThis.rec.images.push({ text: element.textContent, element });
  return setImage.call(this, element, x, y);
};
const label = (target) =>
  target.closest('tr, [role="gridcell"]')?.querySelector('.os-table-title-text, .os-tile-name')?.textContent;
addEventListener('dragstart', (event) =>
  globalThis.rec.starts.push({
    effectAllowed: event.dataTransfer.effectAllowed,
    types: [...event.dataTransfer.types],
    prevented: event.defaultPrevented,
  }),
);
addEventListener('dragover', (event) =>
  globalThis.rec.overs.push({ over: label(event.target), effect: event.dataTransfer.dropEffect, prevented: event.defaultPrevented }),
);
`;

export const recorded = (page) =>
  page.evaluate(() => {
    const { images, ...rest } = globalThis.rec;
    return {
      ...rest,
      images: images.map(({ text, element }) => ({ text, connected: element.isConnected })),
    };
  });

export async function drag(page, from, to, { release = false } = {}) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  if (release) await page.mouse.up();
}

/** Holds :hover on the element, as Chrome does on a pressed link for the whole of a drag it starts. */
export async function holdHover(locator) {
  const page = locator.page();
  await locator.evaluate((element) => element.setAttribute('data-held-hover', ''));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', {
    nodeId: root.nodeId,
    selector: '[data-held-hover]',
  });
  await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover'] });
}

export const centre = async (locator) => {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** Moves the held mouse to a point and a pixel beside it, which makes the browser send a dragover on what is there, and waits for it. */
export async function over(page, to) {
  const seen = await page.evaluate(() => globalThis.rec.overs.length);
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.move(to.x + 1, to.y);
  await page.waitForFunction((n) => globalThis.rec.overs.length > n, seen);
}
