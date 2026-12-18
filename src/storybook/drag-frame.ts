/**
 * Presses the mouse on one element and moves it to another without letting go, as a story's play does
 * to hold a selection frame mid-drag for its look. It runs from a quarter into the first element to
 * three quarters into the second, so a frame down one column still has a width.
 */
export function holdFrame(from: Element, to: Element, keys: { shiftKey?: boolean } = {}) {
  const at = (element: Element, share: number) => {
    const box = element.getBoundingClientRect();
    return { clientX: box.left + box.width * share, clientY: box.top + box.height * share };
  };
  const init = {
    bubbles: true,
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
    button: 0,
    buttons: 1,
    ...keys,
  };
  from.dispatchEvent(new PointerEvent('pointerdown', { ...init, ...at(from, 0.25) }));
  window.dispatchEvent(new PointerEvent('pointermove', { ...init, ...at(to, 0.75) }));
}
