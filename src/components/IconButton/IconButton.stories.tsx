import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { GLYPH_NAMES } from '../../icons/glyphs';
import { IconButton } from './IconButton';

const ROWS = [
  { label: 'sm', size: 'sm' },
  { label: 'md', size: 'md' },
  { label: 'accent', size: 'md', variant: 'accent' },
  { label: 'round', size: 'md', variant: 'accent', round: true },
] as const;
const SIZES = ['sm', 'md'] as const;
const VARIANTS = ['default', 'accent'] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled', 'on'] as const;

const meta = {
  title: 'Base Components/Forms/IconButton',
  component: IconButton,
  args: {
    label: 'Notifications',
    icon: 'bell',
    size: 'md',
    variant: 'default',
    round: false,
    busy: false,
    disabled: false,
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Accessible name, shown as a tooltip on hover and keyboard focus.',
    },
    description: {
      control: 'text',
      description:
        'What the tooltip says in place of the name, such as why the button is unavailable. The name stays the label; this text describes the button for assistive technology.',
    },
    icon: { control: 'select', options: GLYPH_NAMES },
    size: { control: 'inline-radio', options: SIZES },
    variant: { control: 'inline-radio', options: VARIANTS },
    round: {
      control: 'boolean',
      description: 'A full circle, 8px larger than the control square.',
    },
    busy: {
      control: 'boolean',
      description:
        'An action is running. Shows a turning glyph and ignores presses, and the button keeps focus.',
    },
    disabled: { control: 'boolean', description: 'Blocks interaction and dims the glyph.' },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** An unavailable button keeps its name and gives the reason as the tooltip and the description. It stays focusable, so the reason shows on hover and on keyboard focus. */
export const Unavailable: Story = {
  args: {
    label: 'Add comment',
    description: 'New comments can’t be added to this kind of file.',
    icon: 'message-square-plus',
    'aria-disabled': true,
  },
};

/** A request is in flight: the turning glyph replaces the button's own, and the fill, size and form stay. Default, accent and the round accent send. */
export const Busy: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <IconButton {...args} busy />
      <IconButton {...args} variant="accent" busy />
      <IconButton {...args} variant="accent" round icon="arrow-up" label="Send" busy />
    </div>
  ),
  parameters: { controls: { disable: true } },
};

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
              round={'round' in row}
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
