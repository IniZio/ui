import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { Panel } from './Panel';

const VARIANTS = ['section', 'well', 'terminal'] as const;

const actions = (
  <>
    <Button>
      <Icon name="funnel" />
      Filter
    </Button>
    <Button>
      <Icon name="upload" />
      Export
    </Button>
  </>
);

const foot = (
  <>
    <span>1-6 of 24</span>
    <Button size="sm">Next</Button>
  </>
);

const body = <p>Runner linux-x64. Started 2 min ago.</p>;

const output = (
  <>
    <div>$ pnpm test</div>
    <div>PASS test/panel.test.mjs</div>
  </>
);

const meta = {
  title: 'Base Components/Data Display/Panel',
  component: Panel,
  args: { title: 'Details', variant: 'section', headingLevel: 2, children: body, actions, foot },
  argTypes: {
    title: { control: 'text' },
    variant: { control: 'inline-radio', options: VARIANTS },
    headingLevel: { control: 'inline-radio', options: [2, 3, 4] },
    actions: { control: false },
    foot: { control: false },
    children: { control: false },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Panel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** The section and well variants with a bare head, with actions and with a foot, and the terminal variant bare and with both. A panel has no hover or focus state of its own. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-surfaces">
      <span>section</span>
      <Panel title="Details">{body}</Panel>
      <span>section · actions</span>
      <Panel title="Activity" actions={actions}>
        {body}
      </Panel>
      <span>section · foot</span>
      <Panel title="Artifacts" foot={foot}>
        {body}
      </Panel>
      <span>well</span>
      <Panel title="Runs" variant="well">
        {body}
      </Panel>
      <span>well · no title bar</span>
      <Panel aria-label="Summary" variant="well">
        {body}
      </Panel>
      <span>well · actions · foot</span>
      <Panel title="Jobs" variant="well" actions={actions} foot={foot}>
        {body}
      </Panel>
      <span>terminal</span>
      <Panel title="Shell" variant="terminal">
        {output}
      </Panel>
      <span>terminal · actions · foot</span>
      <Panel title="Build log" variant="terminal" actions={actions} foot={foot}>
        {output}
      </Panel>
    </div>
  ),
  parameters: { controls: { disable: true } },
};
