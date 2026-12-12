import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { Composer } from '../../components/Composer';
import { IconButton } from '../../components/IconButton';
import { Input } from '../../components/Input';
import { InputGroup } from '../../components/InputGroup';
import { Kbd } from '../../components/Kbd';
import { Meter } from '../../components/Meter';
import { Select } from '../../components/Select';
import { Switch } from '../../components/Switch';
import { Tabs, TabsList, TabsTab } from '../../components/Tabs';
import { Text } from '../../components/Text';
import { Textarea } from '../../components/Textarea';
import './screens.css';

const meta = {
  title: 'Screens/Controls',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled'] as const;
type State = (typeof STATES)[number];

const FORCED = ':is(button, select, input, textarea, [role="tab"])';

function Grid({ rows }: { rows: [string, (state: State) => ReactNode][] }) {
  return (
    <div className="scr-states">
      <span />
      {STATES.map((state) => (
        <Text key={state} tone="muted" size="small">
          {state}
        </Text>
      ))}
      {rows.flatMap(([label, cell]) => [
        <Text key={label} tone="muted" size="small">
          {label}
        </Text>,
        ...STATES.map((state) => (
          <div key={`${label}-${state}`} data-st={state} className="scr-cluster">
            {cell(state)}
          </div>
        )),
      ])}
    </div>
  );
}

const off = (s: State) => s === 'disabled';

/** Every raised and recessed control in every state: rest, hover, pressed, keyboard focus and disabled. */
export const AllStates: Story = {
  render: () => (
    <main className="scr-stack-5 scr-states-page">
      <Grid
        rows={[
          ['Default', (s) => <Button disabled={off(s)}>Export</Button>],
          [
            'Primary',
            (s) => (
              <Button variant="primary" disabled={off(s)}>
                Save
              </Button>
            ),
          ],
          [
            'Danger',
            (s) => (
              <Button variant="danger" disabled={off(s)}>
                Remove
              </Button>
            ),
          ],
          [
            'Destructive',
            (s) => (
              <Button variant="destructive" disabled={off(s)}>
                Delete
              </Button>
            ),
          ],
          [
            'Quiet',
            (s) => (
              <Button variant="quiet" disabled={off(s)}>
                Cancel
              </Button>
            ),
          ],
          ['Icon', (s) => <IconButton icon="settings" label={`Settings ${s}`} disabled={off(s)} />],
          [
            'Select',
            (s) => (
              <Select aria-label={`Status ${s}`} disabled={off(s)} defaultValue="all">
                <option value="all">All statuses</option>
                <option value="failed">Failed</option>
              </Select>
            ),
          ],
          [
            'Select invalid',
            (s) => (
              <Select aria-label={`Owner ${s}`} invalid disabled={off(s)} defaultValue="">
                <option value="">Pick an owner</option>
              </Select>
            ),
          ],
          [
            'Input',
            (s) => <Input aria-label={`Search ${s}`} placeholder="Search runs" disabled={off(s)} />,
          ],
          [
            'Input invalid',
            (s) => (
              <Input aria-label={`Name ${s}`} defaultValue="run 8f3a" invalid disabled={off(s)} />
            ),
          ],
          [
            'Input group',
            (s) => (
              <InputGroup
                aria-label={`Filter ${s}`}
                placeholder="Filter"
                end={<Kbd>/</Kbd>}
                disabled={off(s)}
              />
            ),
          ],
          [
            'Textarea',
            (s) => (
              <Textarea
                aria-label={`Note ${s}`}
                rows={2}
                placeholder="Add a note"
                disabled={off(s)}
              />
            ),
          ],
          ['Checkbox off', (s) => <Checkbox disabled={off(s)}>Notify</Checkbox>],
          [
            'Checkbox on',
            (s) => (
              <Checkbox defaultChecked disabled={off(s)}>
                Notify
              </Checkbox>
            ),
          ],
          ['Switch off', (s) => <Switch disabled={off(s)}>Retry</Switch>],
          [
            'Switch on',
            (s) => (
              <Switch defaultChecked disabled={off(s)}>
                Retry
              </Switch>
            ),
          ],
          [
            'Segmented',
            (s) => (
              <Tabs variant="segmented" defaultValue="day">
                <TabsList label={`Range ${s}`}>
                  <TabsTab value="day">Day</TabsTab>
                  <TabsTab value="week" disabled={off(s)}>
                    Week
                  </TabsTab>
                </TabsList>
              </Tabs>
            ),
          ],
        ]}
      />
      <div className="scr-cluster">
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
        <Avatar name="Ada Lovelace" />
        <Avatar name="Clara Hutton" size="lg" />
        <Badge>Draft</Badge>
        <Badge tone="ok">Passed</Badge>
        <Badge tone="bad">Failed</Badge>
        <Badge tone="accent">New</Badge>
        <div className="scr-states-meter">
          <Meter kind="measure" value={62} max={100} valueText="62%" label="Usage" />
        </div>
      </div>
      <div className="scr-states-composer">
        <Composer label="Ask about this run" placeholder="Ask about this run" />
      </div>
    </main>
  ),
  parameters: {
    pseudo: {
      hover: `[data-st="hover"] ${FORCED}`,
      active: `[data-st="pressed"] ${FORCED}`,
      focusVisible: `[data-st="focus"] ${FORCED}`,
    },
  },
};
