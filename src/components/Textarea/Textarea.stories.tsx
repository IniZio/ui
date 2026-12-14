import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Textarea } from './Textarea';

const STATES = ['rest', 'hover', 'focus', 'invalid', 'disabled'] as const;
const ROWS = [
  { label: 'value', value: 'Rerun after the cache was cleared.\nOwner is on leave.', bare: false },
  { label: 'placeholder', value: '', bare: false },
  { label: 'bare', value: 'Rerun after the cache was cleared.\nOwner is on leave.', bare: true },
] as const;

const meta = {
  title: 'Base Components/Forms/Textarea',
  component: Textarea,
  args: {
    invalid: false,
    disabled: false,
    autoGrow: false,
    bare: false,
    rows: 3,
    placeholder: 'Why this run?',
  },
  argTypes: {
    invalid: { control: 'boolean', description: 'Marks the value as wrong.' },
    disabled: { control: 'boolean', description: 'Blocks interaction and dims the textarea.' },
    rows: { control: 'number', description: 'Visible lines.' },
    autoGrow: { control: 'boolean', description: 'Grows with its text, up to maxRows.' },
    maxRows: {
      control: 'number',
      description: 'With autoGrow, the most lines to grow to (1 to 12).',
    },
    bare: {
      control: 'boolean',
      description: 'No fill or ring until focus, for an editor that fills a sheet.',
    },
    placeholder: { description: 'Hint shown while the textarea is empty.' },
  },
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Rest, hover, focus, invalid and disabled states, with and without a value, then bare. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid specimen-fields">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {ROWS.flatMap(({ label, value, bare }) => [
        <span key={label}>{label}</span>,
        ...STATES.map((state) => (
          <Textarea
            key={`${label}-${state}`}
            aria-label={`${label} ${state}`}
            rows={3}
            bare={bare}
            invalid={state === 'invalid'}
            disabled={state === 'disabled'}
            defaultValue={value}
            placeholder="Why this run?"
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
