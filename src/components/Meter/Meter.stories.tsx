import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Meter } from './Meter';

const meta = {
  title: 'Base Components/Data Display/Meter',
  component: Meter,
  args: {
    kind: 'measure',
    value: 82,
    label: 'Test coverage',
    valueText: '82% covered',
    showValue: true,
    tone: 'default',
  },
  argTypes: {
    kind: {
      control: 'inline-radio',
      options: ['measure', 'progress'],
      description: 'A reading within a range, or progress of a task.',
    },
    value: {
      control: 'number',
      description: 'Reading. Leave it out for progress of unknown size.',
    },
    min: { control: 'number', description: 'Bottom of the range of a measurement. Defaults to 0.' },
    max: { control: 'number', description: 'Top of the range. Defaults to 100 for a measurement.' },
    tone: { control: 'inline-radio', options: ['default', 'ok', 'warn', 'bad'] },
    label: { control: 'text', description: 'Accessible name. Or pass aria-labelledby.' },
    'aria-labelledby': {
      control: 'text',
      description: 'Id of the element that names the meter, in place of label.',
    },
    valueText: {
      control: 'text',
      description: 'The value in your words, read by assistive technology.',
    },
    showValue: { control: 'boolean', description: 'Shows the value text beside the bar.' },
    fill: { control: 'boolean', description: 'Stretches the bar to the width of its parent.' },
  },
} satisfies Meta<typeof Meter>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  decorators: [
    (Story) => (
      <div className="specimen-stack">
        <Story />
      </div>
    ),
  ],
};

/** Each tone, the empty and full ends, progress with a count, progress of unknown size, and a bar with no text, at rest and on a selected row. Unknown size shows a still segment in the middle when motion is reduced. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid" data-columns="3">
      <span />
      <span>rest</span>
      <span>on selected row</span>
      <span>default tone</span>
      <span className="specimen-cell">
        <Meter kind="measure" value={82} label="Test coverage" valueText="82% covered" showValue />
      </span>
      <span className="specimen-cell specimen-selected" data-selected>
        <Meter kind="measure" value={82} label="Test coverage" valueText="82% covered" showValue />
      </span>
      <span>ok</span>
      <span className="specimen-cell">
        <Meter
          kind="measure"
          value={96}
          tone="ok"
          label="Branch coverage"
          valueText="96% covered"
          showValue
        />
      </span>
      <span className="specimen-cell specimen-selected" data-selected>
        <Meter
          kind="measure"
          value={96}
          tone="ok"
          label="Branch coverage"
          valueText="96% covered"
          showValue
        />
      </span>
      <span>warn</span>
      <span className="specimen-cell">
        <Meter
          kind="measure"
          value={54}
          tone="warn"
          label="Docs coverage"
          valueText="54% covered"
          showValue
        />
      </span>
      <span className="specimen-cell specimen-selected" data-selected>
        <Meter
          kind="measure"
          value={54}
          tone="warn"
          label="Docs coverage"
          valueText="54% covered"
          showValue
        />
      </span>
      <span>bad</span>
      <span className="specimen-cell">
        <Meter
          kind="measure"
          value={12}
          tone="bad"
          label="Type coverage"
          valueText="12% covered"
          showValue
        />
      </span>
      <span className="specimen-cell specimen-selected" data-selected>
        <Meter
          kind="measure"
          value={12}
          tone="bad"
          label="Type coverage"
          valueText="12% covered"
          showValue
        />
      </span>
      <span>empty</span>
      <span className="specimen-cell">
        <Meter
          kind="measure"
          value={0}
          tone="bad"
          label="Mutation coverage"
          valueText="0% covered"
          showValue
        />
      </span>
      <span className="specimen-cell specimen-selected" data-selected>
        <Meter
          kind="measure"
          value={0}
          tone="bad"
          label="Mutation coverage"
          valueText="0% covered"
          showValue
        />
      </span>
      <span>full</span>
      <span className="specimen-cell">
        <Meter
          kind="measure"
          value={100}
          tone="ok"
          label="Lint coverage"
          valueText="100% covered"
          showValue
        />
      </span>
      <span className="specimen-cell specimen-selected" data-selected>
        <Meter
          kind="measure"
          value={100}
          tone="ok"
          label="Lint coverage"
          valueText="100% covered"
          showValue
        />
      </span>
      <span>progress</span>
      <span className="specimen-cell">
        <Meter kind="progress" value={3} max={12} label="Files reviewed" showValue />
      </span>
      <span className="specimen-cell specimen-selected" data-selected>
        <Meter kind="progress" value={3} max={12} label="Files reviewed" showValue />
      </span>
      <span>unknown size</span>
      <span className="specimen-cell">
        <Meter kind="progress" valueText="Working" label="Indexing" showValue />
      </span>
      <span className="specimen-cell specimen-selected" data-selected>
        <Meter kind="progress" valueText="Working" label="Indexing" showValue />
      </span>
      <span>bar only</span>
      <span className="specimen-cell">
        <Meter kind="measure" value={82} label="Plain coverage" valueText="82% covered" />
      </span>
      <span className="specimen-cell specimen-selected" data-selected>
        <Meter kind="measure" value={82} label="Plain coverage" valueText="82% covered" />
      </span>
      <span>full width</span>
      <span className="specimen-cell">
        <Meter
          kind="measure"
          value={82}
          label="Wide coverage"
          valueText="82% covered"
          showValue
          fill
        />
      </span>
      <span className="specimen-cell specimen-selected" data-selected>
        <Meter
          kind="measure"
          value={82}
          label="Wide coverage"
          valueText="82% covered"
          showValue
          fill
        />
      </span>
    </div>
  ),
  parameters: { controls: { disable: true } },
};
