import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import '../../storybook/specimen.css';
import { MenuItem } from '../Menu';
import { FilterChip, type FilterChipProps } from './FilterChip';

const meta = {
  title: 'Base Components/Data Display/FilterChip',
  component: FilterChip,
  args: {
    property: 'Status',
    glyph: 'circle-dot',
    operator: 'is',
    value: 'Failed',
    disabled: false,
    onRemove: () => {},
  },
  argTypes: {
    property: { control: 'text', description: 'Property name.' },
    glyph: { control: false },
    operator: { control: 'text' },
    value: { control: 'text' },
    disabled: { control: 'boolean' },
    onRemove: { control: false },
    propertyMenu: { control: false },
    operatorMenu: { control: false },
    valueMenu: { control: false },
    propertyProps: { control: false },
    operatorProps: { control: false },
    valueProps: { control: false },
    removeProps: { control: false },
  },
} satisfies Meta<typeof FilterChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

type Chip = Pick<
  FilterChipProps,
  'property' | 'glyph' | 'operator' | 'value' | 'disabled' | 'operatorProps' | 'valueProps'
> & { id: string; label: string; remove: boolean; menu?: boolean };

const CHIPS: readonly Chip[] = [
  {
    id: 'full',
    label: 'full',
    property: 'Status',
    glyph: 'circle-dot',
    operator: 'is',
    value: 'Failed',
    remove: true,
  },
  {
    id: 'hover',
    label: 'hover',
    property: 'Branch',
    glyph: 'git-branch',
    operator: 'is not',
    value: 'main',
    remove: true,
    operatorProps: { 'data-state': 'hover' },
  },
  {
    id: 'pressed',
    label: 'pressed',
    property: 'Author',
    glyph: 'user',
    operator: 'matches',
    value: 'kim',
    remove: true,
    operatorProps: { 'data-state': 'pressed' },
  },
  {
    id: 'focus',
    label: 'focus',
    property: 'Created',
    glyph: 'calendar',
    operator: 'after',
    value: 'Mon',
    remove: true,
    valueProps: { 'data-state': 'focus' },
  },
  {
    id: 'disabled',
    label: 'disabled',
    property: 'Runner',
    glyph: 'bot',
    operator: 'equals',
    value: 'linux',
    remove: true,
    disabled: true,
  },
  {
    id: 'novalue',
    label: 'no operator',
    property: 'Label',
    glyph: 'tag',
    value: 'flaky',
    remove: true,
  },
  { id: 'bare', label: 'property only', property: 'Has coverage', remove: false },
  {
    id: 'menu',
    label: 'with menu',
    property: 'Assignee',
    glyph: 'users',
    operator: 'is any of',
    value: 'Sam',
    remove: true,
    menu: true,
  },
];

function Chips() {
  const [removed, setRemoved] = useState<readonly string[]>([]);
  return (
    <div className="specimen-grid" data-columns="2">
      {CHIPS.filter((chip) => !removed.includes(chip.id)).flatMap(
        ({ id, label, remove, menu, ...chip }) => [
          <span key={`${id}-name`}>{label}</span>,
          <span key={id} className="specimen-cell">
            <FilterChip
              {...chip}
              onRemove={remove ? () => setRemoved((now) => [...now, id]) : undefined}
              valueMenu={
                menu ? (
                  <>
                    <MenuItem>Assigned to me</MenuItem>
                    <MenuItem>Unassigned</MenuItem>
                  </>
                ) : undefined
              }
            />
          </span>,
        ],
      )}
    </div>
  );
}

/** Rest, hover, pressed, focus and disabled, a chip with no operator, one with the property alone, and one whose value opens a menu. Backspace or Delete removes a chip that has a remove segment. */
export const AllVariants: Story = {
  render: () => <Chips />,
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      active: '[data-state="pressed"]',
      focusVisible: '[data-state="focus"]',
    },
  },
};
