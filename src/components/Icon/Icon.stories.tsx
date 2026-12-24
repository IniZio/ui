import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { GLYPH_NAMES } from '../../icons/glyphs';
import { Icon } from './Icon';

const meta = {
  title: 'Base Components/Data Display/Icon',
  component: Icon,
  args: { name: 'bell' },
  argTypes: {
    name: { control: 'select', options: GLYPH_NAMES, description: 'Which glyph to draw.' },
    label: { control: 'text' },
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every glyph at --os-glyph and at 48px, so the parity gate sees a changed stroke. No interactive states. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid">
      {GLYPH_NAMES.map((name) => (
        <span key={name} className="specimen-cell">
          <Icon name={name} />
          <span className="specimen-zoom">
            <Icon name={name} />
          </span>
          {name}
        </span>
      ))}
    </div>
  ),
  parameters: { controls: { disable: true } },
};

const sheet = (
  <div className="specimen-sheet">
    {GLYPH_NAMES.map((name) => (
      <span key={name} className="specimen-cell">
        <Icon name={name} className="specimen-px-14" />
        <Icon name={name} className="specimen-px-16" />
        {name}
      </span>
    ))}
  </div>
);

/** Every glyph at 14 and 16 px in the light scheme. Not part of the parity grid. */
export const SheetLight: Story = {
  render: () => sheet,
  globals: { scheme: 'light' },
  parameters: { controls: { disable: true }, layout: 'padded' },
};

/** Every glyph at 14 and 16 px in the dark scheme. Not part of the parity grid. */
export const SheetDark: Story = {
  render: () => sheet,
  globals: { scheme: 'dark' },
  parameters: { controls: { disable: true }, layout: 'padded' },
};
