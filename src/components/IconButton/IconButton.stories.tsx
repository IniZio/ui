import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { GLYPH_NAMES } from '../../icons/glyphs';
import { IconButton } from './IconButton';

const ROWS = [
  { label: 'sm', size: 'sm' },
  { label: 'md', size: 'md' },
  { label: 'accent', size: 'md', variant: 'accent' },
  { label: 'round', size: 'md', variant: 'accent', shape: 'round' },
] as const;
const SIZES = ['sm', 'md'] as const;
const VARIANTS = ['default', 'accent'] as const;
const SHAPES = ['default', 'round'] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled', 'on'] as const;

const meta = {
  title: 'Base Components/Forms/IconButton',
  component: IconButton,
  args: {
    label: 'Notifications',
    icon: 'bell',
    size: 'md',
    variant: 'default',
    shape: 'default',
    disabled: false,
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Accessible name, shown as a tooltip on hover and keyboard focus.',
    },
    icon: { control: 'select', options: GLYPH_NAMES },
    size: { control: 'inline-radio', options: SIZES },
    variant: { control: 'inline-radio', options: VARIANTS },
    shape: { control: 'inline-radio', options: SHAPES },
    disabled: { control: 'boolean', description: 'Blocks interaction and dims the glyph.' },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every size in rest, hover, pressed, focus, disabled and toggled-on states, then the accent fill and the round accent send. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid" data-cols="7">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {ROWS.flatMap((row) => [
        <span key={row.label}>{row.label}</span>,
        ...STATES.map((state) =>
          state === 'on' && row.label !== 'sm' && row.label !== 'md' ? (
            <span key={`${row.label}-${state}`} />
          ) : (
            <IconButton
              key={`${row.label}-${state}`}
              {...args}
              size={row.size}
              variant={'variant' in row ? row.variant : 'default'}
              shape={'shape' in row ? row.shape : 'default'}
              {...(row.label === 'round' ? { icon: 'arrow-up', label: 'Send' } : {})}
              disabled={state === 'disabled'}
              aria-pressed={state === 'on' ? true : undefined}
              data-state={state}
            />
          ),
        ),
      ])}
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      active: '[data-state="pressed"]',
      focusVisible: '[data-state="focus"]',
    },
  },
};
