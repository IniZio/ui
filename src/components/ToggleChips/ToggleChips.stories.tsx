import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { ToggleChip, ToggleChips } from './ToggleChips';

const STATES = ['rest', 'hover', 'pressed', 'focus'] as const;
const PROPERTIES = ['Priority', 'ID', 'Status', 'Labels', 'Branch', 'Coverage'] as const;

const meta = {
  title: 'Base Components/Forms/ToggleChips',
  component: ToggleChips,
  args: { 'aria-label': 'Display properties' },
  argTypes: { 'aria-label': { control: 'text', description: 'Accessible name of the group.' } },
} satisfies Meta<typeof ToggleChips>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A group of six chips, the first five on. */
export const Default: Story = {
  render: (args) => (
    <ToggleChips {...args}>
      {PROPERTIES.map((name, index) => (
        <ToggleChip key={name} defaultPressed={index < 5}>
          {name}
        </ToggleChip>
      ))}
    </ToggleChips>
  ),
};

/** Off and on in each forced state, then a group of six with one off. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-stack">
      {[false, true].map((on) => (
        <ToggleChips key={String(on)} aria-label={on ? 'On' : 'Off'}>
          {STATES.map((state) => (
            <ToggleChip key={state} data-state={state} pressed={on}>
              {`${on ? 'On' : 'Off'} ${state}`}
            </ToggleChip>
          ))}
        </ToggleChips>
      ))}
      <ToggleChips aria-label="Display properties">
        {PROPERTIES.map((name, index) => (
          <ToggleChip key={name} pressed={index !== 3}>
            {name}
          </ToggleChip>
        ))}
      </ToggleChips>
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
