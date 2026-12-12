import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Tag, type TagHue } from './Tag';

const HUES: readonly { hue: TagHue; label: string }[] = [
  { hue: 'neutral', label: 'Docs' },
  { hue: 'red', label: 'Regression' },
  { hue: 'amber', label: 'Flaky' },
  { hue: 'green', label: 'Infra' },
  { hue: 'blue', label: 'Perf' },
  { hue: 'purple', label: 'Security' },
  { hue: 'teal', label: 'Mobile' },
];

const BRANCH = 'release/4.2';
const LONG = 'Needs design review before the release train departs';
const NOOP = () => {};

const meta = {
  title: 'Base Components/Data Display/Tag',
  component: Tag,
  args: { children: 'Regression', hue: 'red' },
  argTypes: {
    children: { control: 'text', description: 'Tag label.' },
    hue: { control: 'inline-radio', options: HUES.map((h) => h.hue) },
    glyph: {
      control: 'select',
      options: [undefined, 'git-branch', 'tag'],
      description: 'A leading glyph in place of the dot.',
    },
    onRemove: { control: false },
    removeProps: { control: false },
  },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Each hue as a plain label and with a remove button, the remove button's hover, pressed and focus states, the glyph form and a label too long to fit. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="3">
      <span />
      <span>label</span>
      <span>with remove</span>
      {HUES.flatMap(({ hue, label }) => [
        <span key={`${hue}-name`}>{hue}</span>,
        <span key={`${hue}-plain`} className="specimen-cell">
          <Tag hue={hue}>{label}</Tag>
        </span>,
        <span key={`${hue}-remove`} className="specimen-cell">
          <Tag hue={hue} onRemove={NOOP}>
            {label}
          </Tag>
        </span>,
      ])}
      {(['hover', 'pressed', 'focus'] as const).flatMap((state) => [
        <span key={`${state}-name`}>remove {state}</span>,
        <span key={`${state}-none`} />,
        <span key={`${state}-tag`} className="specimen-cell">
          <Tag hue="blue" onRemove={NOOP} removeProps={{ 'data-state': state }}>
            Release
          </Tag>
        </span>,
      ])}
      <span>glyph</span>
      <span className="specimen-cell">
        <Tag glyph="git-branch">{BRANCH}</Tag>
      </span>
      <span className="specimen-cell">
        <Tag glyph="git-branch" onRemove={NOOP}>
          {BRANCH}
        </Tag>
      </span>
      <span>truncated</span>
      <span className="specimen-cell">
        <Tag hue="purple">{LONG}</Tag>
      </span>
      <span className="specimen-cell">
        <Tag hue="purple" onRemove={NOOP}>
          {LONG}
        </Tag>
      </span>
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
