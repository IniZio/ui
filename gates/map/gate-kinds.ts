/** The ten gate kinds in plain words: what each asserts and what it stands on. */
export type GateKind = { id: string; title: string; says: string; stands: string };

export const GATE_KINDS: readonly GateKind[] = [
  {
    id: 'G1',
    title: 'Parity',
    says: 'The React story and the plain HTML fixture of a component must look the same.',
    stands: 'Pixel comparison of two screenshots (pixelmatch), at most 0.1% of pixels may differ.',
  },
  {
    id: 'G2',
    title: 'Accessibility',
    says: 'The story and the fixture have no accessibility violations.',
    stands:
      'axe-core run inside the page, with three page-level rules switched off. The rules that read colour run on every theme and scheme, the others on the geometry pairs.',
  },
  {
    id: 'G3',
    title: 'Content security',
    says: 'A fixture holds no inline style or script, a story sets no inline style, and a fixture loads clean under a strict policy.',
    stands:
      'A scan of the fixture source, a scan of the story DOM, and the browser console and network of the page load.',
  },
  {
    id: 'G4',
    title: 'Contrast',
    says: 'Every text and boundary colour pair of the tokens meets its WCAG ratio in every theme and scheme.',
    stands: 'Colours resolved by the browser, then contrast computed with culori.',
  },
  {
    id: 'G5',
    title: 'Coverage',
    says: 'Every component folder has its gates file, stories, export and fixture, or a reason it has none.',
    stands: 'A scan of the files and of the Storybook index.',
  },
  {
    id: 'G6',
    title: 'Density',
    says: 'Elements have the fixed sizes the design language names: height, padding, radius, type size.',
    stands: 'Computed styles and bounding boxes read with getComputedStyle, one row per size.',
  },
  {
    id: 'G7',
    title: 'Keyboard',
    says: 'Overlays and controls respond to key presses and focus as the component table says.',
    stands: 'Key presses and focus driven by Playwright, then the state of the page is read.',
  },
  {
    id: 'G8',
    title: 'Guest mode',
    says: 'Loaded beside a hostile host stylesheet, a component looks as it does alone, and it leaves host content as the host styled it.',
    stands:
      'Computed styles compared between the plain fixture and the same fixture inside a host page.',
  },
  {
    id: 'G9',
    title: 'Hit area',
    says: 'Every button, link and field has a 44 by 44 tap area on a touch screen.',
    stands:
      'Probes with elementFromPoint outwards from each target on the tablet and phone viewports.',
  },
  {
    id: 'G10',
    title: 'Alignment',
    says: 'A lone glyph sits in the centre of its control, a leading mark on the first line of its label, a bar on one centre line with gaps on the 4px scale, and a table column on one edge.',
    stands:
      'Bounding boxes of elements and text ranges, read with getBoundingClientRect, within 0.5px.',
  },
];
