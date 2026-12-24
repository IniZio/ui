import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { FilterChip, type FilterChipProps } from '../FilterChip';
import { Icon } from '../Icon';
import { Select } from '../Select';
import { FilterBar } from './FilterBar';

const meta = {
  title: 'Base Components/Data Display/FilterBar',
  component: FilterBar,
  args: { label: 'Filters', count: 14, countLabel: 'results' },
  argTypes: {
    label: { control: 'text', description: 'Accessible name of the toolbar.' },
    count: { control: 'number' },
    countLabel: { control: 'text' },
    add: { control: false },
    mode: { control: false },
    children: { control: false, description: 'The filter chips, in order.' },
  },
} satisfies Meta<typeof FilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

type Chip = Pick<FilterChipProps, 'property' | 'glyph' | 'operator' | 'value'>;

const CHIPS: readonly Chip[] = [
  { property: 'Status', glyph: 'circle-dot', operator: 'is', value: 'Failed' },
  { property: 'Branch', glyph: 'git-branch', operator: 'is not', value: 'main' },
  { property: 'Author', glyph: 'user', operator: 'matches', value: 'kim' },
];

/** Play with every prop via controls. */
export const Default: Story = {
  render: (args) => (
    <FilterBar
      {...args}
      add={
        <Button variant="quiet" size="sm">
          <Icon name="plus" />
          Add filter
        </Button>
      }
      mode={
        <Select size="sm" aria-label="Match filters" defaultValue="all">
          <option value="all">Match all</option>
          <option value="any">Match any</option>
        </Select>
      }
    >
      {CHIPS.map((chip) => (
        <FilterChip key={chip.property} {...chip} onRemove={() => {}} />
      ))}
    </FilterBar>
  ),
};

type BarSpec = {
  key: string;
  label: string;
  className?: string;
  add: string;
  /** The label of the match mode Select. A bar with no chips has none to set. */
  match?: string;
  count: number;
  chips: readonly Chip[];
};

const BARS: readonly BarSpec[] = [
  {
    key: 'wide',
    label: 'Filters',
    add: 'Add filter',
    match: 'Match filters',
    count: 14,
    chips: CHIPS,
  },
  {
    key: 'narrow',
    label: 'Filters, narrow',
    className: 'specimen-narrow',
    add: 'Add condition',
    match: 'Match conditions',
    count: 6,
    chips: [
      { property: 'Priority', glyph: 'pr-3', operator: 'is', value: 'High' },
      { property: 'Label', glyph: 'tag', operator: 'is', value: 'flaky' },
      { property: 'Runner', glyph: 'bot', operator: 'equals', value: 'linux' },
      { property: 'Owner', glyph: 'user', operator: 'is', value: 'sam' },
    ],
  },
  {
    key: 'rest',
    label: 'Filters, at rest',
    add: 'Add a filter',
    count: 128,
    chips: [],
  },
];

function Bar({ spec }: { spec: BarSpec }) {
  const [removed, setRemoved] = useState<readonly string[]>([]);
  const bar = (
    <FilterBar
      label={spec.label}
      count={spec.count}
      add={
        <Button variant="quiet" size="sm">
          <Icon name="plus" />
          {spec.add}
        </Button>
      }
      mode={
        spec.match && (
          <Select size="sm" aria-label={spec.match} defaultValue="all">
            <option value="all">Match all</option>
            <option value="any">Match any</option>
          </Select>
        )
      }
    >
      {spec.chips.flatMap((chip) =>
        removed.includes(chip.property)
          ? []
          : [
              <FilterChip
                key={chip.property}
                {...chip}
                onRemove={() => setRemoved((now) => [...now, chip.property])}
              />,
            ],
      )}
    </FilterBar>
  );
  return spec.className ? <div className={spec.className}>{bar}</div> : bar;
}

/** A bar on a wide row, one on a narrow row where the chips wrap and the count stays at the end of its line, and one at rest with no filter set. On a phone each row is a Filter button with the number of chips (none at rest) and the count, and the chips open in a bottom sheet. Arrow keys move between the chips and the controls. Backspace removes a focused chip. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-stack">
      {BARS.map((spec) => (
        <Bar key={spec.key} spec={spec} />
      ))}
    </div>
  ),
  parameters: { controls: { disable: true } },
};
