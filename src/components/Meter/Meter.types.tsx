import { Meter } from './Meter';

// Each @ts-expect-error line is an impossible state. tsc fails the lint if one of them ever compiles.
export const meters = [
  <Meter key="a" kind="measure" value={82} label="Coverage" valueText="82% covered" />,
  <Meter key="b" kind="progress" value={3} max={12} aria-labelledby="files-title" />,
  <Meter key="c" kind="progress" label="Indexing" valueText="Working" />,
  // @ts-expect-error a measurement has a value, so it cannot be indeterminate
  <Meter key="d" kind="measure" label="Coverage" />,
  // @ts-expect-error a measurement cannot be set to undefined
  <Meter key="e" kind="measure" value={undefined} label="Coverage" />,
  // @ts-expect-error progress of unknown size has no max
  <Meter key="f" kind="progress" max={12} valueText="Working" label="Indexing" />,
  // @ts-expect-error progress of unknown size needs words, because it has no number
  <Meter key="g" kind="progress" label="Indexing" showValue />,
  // @ts-expect-error progress with a count needs the total
  <Meter key="h" kind="progress" value={3} label="Files" />,
  // @ts-expect-error progress always starts at 0, so it has no min
  <Meter key="i" kind="progress" value={3} min={1} max={12} label="Files" />,
  // @ts-expect-error a meter needs a label or aria-labelledby
  <Meter key="j" kind="measure" value={82} />,
  // @ts-expect-error a label and aria-labelledby together name it twice
  <Meter key="k" kind="measure" value={82} label="Coverage" aria-labelledby="title" />,
  // @ts-expect-error unknown progress has no state to tone
  <Meter key="l" kind="progress" tone="bad" valueText="Working" label="Indexing" />,
  // @ts-expect-error info is not a meter tone
  <Meter key="m" kind="measure" value={82} tone="info" label="Coverage" />,
];
