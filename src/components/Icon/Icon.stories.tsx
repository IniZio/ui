import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { GLYPH_NAMES } from '../../icons/glyphs';
import { Icon } from './Icon';

const meta = {
  title: 'Base Components/Data Display/Icon',
  component: Icon,
  args: { name: 'bell' },
  argTypes: {
    name: { control: 'select', options: GLYPH_NAMES },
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
