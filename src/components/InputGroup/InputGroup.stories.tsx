import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Icon } from '../Icon';
import { Kbd } from '../Kbd';
import { InputGroup } from './InputGroup';

const STATES = ['rest', 'hover', 'focus', 'invalid', 'disabled'] as const;
const ROWS = [
  { label: 'glyph', start: <Icon name="search" />, end: undefined, size: 'md', value: '' },
  { label: 'prefix', start: 'runs.app/', end: undefined, size: 'md', value: 'northwind' },
  {
    label: 'glyph · key',
    start: <Icon name="search" />,
    end: <Kbd>⌘K</Kbd>,
    size: 'md',
    value: '',
  },
  { label: 'sm', start: <Icon name="search" />, end: undefined, size: 'sm', value: '' },
] as const;

const meta = {
  title: 'Base Components/Forms/InputGroup',
  component: InputGroup,
  args: {
    size: 'md',
    invalid: false,
    disabled: false,
    placeholder: 'Filter runs',
    'aria-label': 'Filter runs',
    start: <Icon name="search" />,
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    invalid: { control: 'boolean', description: 'Marks the value as wrong.' },
    disabled: { control: 'boolean', description: 'Blocks interaction and dims the field.' },
    placeholder: { control: 'text', description: 'Hint text the input shows while it is empty.' },
    'aria-label': {
      control: 'text',
      description: 'Accessible name of the input, when no label names it.',
    },
    start: { control: false },
    end: { control: false },
  },
} satisfies Meta<typeof InputGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** A glyph, a text prefix, a glyph with a key hint, and the small height, each at rest, hover, focus, invalid and disabled. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid specimen-fields">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {ROWS.flatMap(({ label, start, end, size, value }) => [
        <span key={label}>{label}</span>,
        ...STATES.map((state) => (
          <InputGroup
            key={`${label}-${state}`}
            aria-label={`${label} ${state}`}
            size={size}
            start={start}
            end={end}
            invalid={state === 'invalid'}
            disabled={state === 'disabled'}
            defaultValue={value}
            placeholder="Filter runs"
            data-state={state}
          />
        )),
      ])}
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      focusVisible: '[data-state="focus"]',
    },
  },
};
