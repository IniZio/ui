const doc = globalThis.document;
for (const group of doc.querySelectorAll('[data-group]')) {
  const items = group.querySelectorAll('[data-row]');
  const set = (row, on) => {
    group.classList.toggle('hot', on);
    for (const el of group.querySelectorAll('[data-row="' + row + '"]'))
      el.classList.toggle('on', on);
  };
  for (const item of items) {
    item.addEventListener('mouseenter', () => set(item.dataset.row, true));
    item.addEventListener('mouseleave', () => set(item.dataset.row, false));
  }
}
for (const button of doc.querySelectorAll('[data-scheme]')) {
  button.addEventListener('click', () =>
    doc.body.classList.toggle('dark', button.dataset.scheme === 'dark'),
  );
}
