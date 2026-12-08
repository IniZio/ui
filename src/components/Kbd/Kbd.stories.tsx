import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Kbd } from './Kbd';

const VARIANTS = ['auto', 'plain'] as const;
const CHORDS = [
  { label: 'one key', keys: ['K'] },
  { label: 'symbol', keys: ['⌘'] },
  { label: 'word', keys: ['Esc'] },
  { label: 'two keys', keys: ['⌘', 'K'] },
  { label: 'three keys', keys: ['Ctrl', 'Shift', 'P'] },
] as const;
const MENU_STATES = ['rest', 'highlighted', 'disabled'] as const;

const meta = {
  title: 'Base Components/Data Display/Kbd',
  component: Kbd,
  args: { children: '⌘K', variant: 'auto' },
  argTypes: {
    children: { description: 'The key, as text.' },
    variant: { control: 'inline-radio', options: VARIANTS },
  },
} satisfies Meta<typeof Kbd>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Keys alone, as plain text, and inside a menu item at rest, highlighted and disabled. No interactive states. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid">
      <span />
      {CHORDS.map(({ label }) => (
        <span key={label}>{label}</span>
      ))}
      {VARIANTS.flatMap((variant) => [
        <span key={variant}>{variant}</span>,
        ...CHORDS.map(({ label, keys }) => (
          <div key={`${variant}-${label}`} className="specimen-cell">
            <span>
              {keys.map((key) => (
                <Kbd key={key} variant={variant}>
                  {key}
                </Kbd>
              ))}
            </span>
          </div>
        )),
      ])}
      <span />
      {MENU_STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      <span />
      <span />
      <span>in a menu</span>
      {MENU_STATES.map((state) => (
        <div key={state} className="specimen-cell">
          <div className="specimen-menu" role="menu">
            <div
              className="specimen-menu-item"
              role="menuitem"
              tabIndex={-1}
              aria-disabled={state === 'disabled' ? 'true' : undefined}
              data-disabled={state === 'disabled' ? '' : undefined}
              data-highlighted={state === 'highlighted' ? '' : undefined}
            >
              Copy
              <Kbd>⌘C</Kbd>
            </div>
          </div>
        </div>
      ))}
    </div>
  ),
  parameters: { controls: { disable: true } },
};
