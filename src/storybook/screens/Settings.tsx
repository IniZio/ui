import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { Dialog, DialogClose, DialogTrigger } from '../../components/Dialog';
import { PageHead } from '../../components/PageHead';
import { Input } from '../../components/Input';
import { InputGroup } from '../../components/InputGroup';
import { SaveBar } from '../../components/SaveBar';
import { Section } from '../../components/Section';
import { Select } from '../../components/Select';
import { SettingRow } from '../../components/SettingRow';
import { Switch } from '../../components/Switch';
import { Tabs, TabsList, TabsTab } from '../../components/Tabs';
import { ToastProvider, useToast } from '../../components/Toast';
import { SAMPLE_RUNS } from './sample';
import { Shell } from './Shell';

function SavedToast() {
  const toast = useToast();
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    toast.add({
      text: 'Settings saved',
      description: 'Changes apply to the next run.',
      tone: 'ok',
      timeout: 3_600_000,
    });
  }, [toast]);
  return null;
}

export type SettingsScreenProps = {
  /** Opens the delete confirmation on load. */
  confirm?: boolean;
  /** Shows the saved toast on load. */
  saved?: boolean;
  /** Starts with an unsaved change, so the save bar shows. Without it the bar appears after the first change. */
  unsaved?: boolean;
};

/** Workspace settings: sections of setting rows with every kind of control, an invalid field, a danger section and the bar for unsaved changes. */
export function SettingsScreen({
  confirm = false,
  saved = false,
  unsaved = false,
}: SettingsScreenProps) {
  const [open, setOpen] = useState(confirm);
  const [changes, setChanges] = useState(unsaved ? 1 : 0);
  const [slug, setSlug] = useState('northwind_labs');
  const invalid = !/^[a-z0-9-]+$/.test(slug);
  const form = useRef<HTMLDivElement>(null);
  const saved0 = useRef<readonly string[]>([]);
  const fields = () =>
    Array.from(form.current?.querySelectorAll<HTMLInputElement>('input, select') ?? [], (field) =>
      field.type === 'checkbox' ? String(field.checked) : field.value,
    );
  useEffect(() => {
    saved0.current = fields();
  }, []);
  const count = () => fields().filter((value, at) => value !== saved0.current[at]).length;
  const settle = () => {
    saved0.current = fields();
    setChanges(0);
  };

  const page = (
    <Shell
      trail={[
        { label: 'Northwind', href: '#northwind' },
        { label: 'Settings', href: '#settings' },
      ]}
      page="General"
    >
      <div className="scr-settings" ref={form} onChange={() => setChanges(count())}>
        <PageHead title="General" />
        <Section level={2} title="Workspace">
          <SettingRow
            label="Name"
            description="Shown in the sidebar and in emails."
            controlSize="field"
          >
            <Input defaultValue="Northwind" />
          </SettingRow>
          <SettingRow
            label="URL"
            description="Lowercase letters, numbers and dashes."
            error={invalid ? 'No underscores allowed.' : undefined}
            controlSize="field"
          >
            <InputGroup
              start="runs.app/"
              value={slug}
              onChange={(event) => setSlug(event.currentTarget.value)}
            />
          </SettingRow>
          <SettingRow
            label="Region"
            description="Runs and artifacts stay in this region."
            controlSize="field"
          >
            <Select defaultValue="eu-central-1">
              <option value="eu-central-1">Frankfurt, eu-central-1</option>
              <option value="eu-west-1">Dublin, eu-west-1</option>
              <option value="us-east-1">Virginia, us-east-1</option>
            </Select>
          </SettingRow>
          <SettingRow
            label="Default branch"
            description="New runs start from here unless you pick another."
            controlSize="field"
          >
            <Select defaultValue="main">
              <option>main</option>
              <option>develop</option>
              <option>release/4.2</option>
            </Select>
          </SettingRow>
          <SettingRow
            label="Time zone"
            description="Used for schedules and the weekly summary."
            controlSize="field"
          >
            <Select defaultValue="Europe/Berlin">
              <option>Europe/Berlin</option>
              <option>UTC</option>
              <option>America/New_York</option>
            </Select>
          </SettingRow>
          <SettingRow label="Theme" description="Follows your system unless you pick one." group>
            <Tabs variant="segmented" defaultValue="system">
              <TabsList label="Theme">
                <TabsTab value="light">Light</TabsTab>
                <TabsTab value="dark">Dark</TabsTab>
                <TabsTab value="system">System</TabsTab>
              </TabsList>
            </Tabs>
          </SettingRow>
        </Section>
        <Section level={2} title="Notifications">
          <SettingRow
            label="Email me when a run fails"
            description="One email per failed run, with the first failing test."
          >
            <Switch defaultChecked />
          </SettingRow>
          <SettingRow
            label="Weekly summary"
            description="Pass rate, slowest tests and coverage, every Monday."
          >
            <Switch />
          </SettingRow>
          <SettingRow
            label="Rerun flaky tests once"
            description="A test that fails and then passes is marked flaky, not failed."
          >
            <Switch defaultChecked />
          </SettingRow>
          <SettingRow
            label="Post results on pull requests"
            description="A single comment, updated in place on each run."
          >
            <Switch />
          </SettingRow>
          <SettingRow
            label="Count skipped as passed"
            description="Skipped tests no longer lower the pass rate."
          >
            <Checkbox defaultChecked />
          </SettingRow>
          <SettingRow label="Single sign-on" description="Available on the Business plan." disabled>
            <Switch />
          </SettingRow>
        </Section>
        <Section level={2} title="Danger zone" tone="danger">
          <SettingRow
            label="Delete workspace"
            description={`Removes ${SAMPLE_RUNS.length} runs, their artifacts and all members. This cannot be undone.`}
          >
            <Dialog
              open={open}
              onOpenChange={setOpen}
              title="Delete Northwind?"
              text={`${SAMPLE_RUNS.length} runs, their artifacts and 6 members lose access at once. This cannot be undone.`}
              trigger={
                <DialogTrigger render={<Button variant="danger" />}>
                  Delete workspace…
                </DialogTrigger>
              }
              actions={
                <>
                  <DialogClose render={<Button />}>Cancel</DialogClose>
                  <DialogClose render={<Button variant="destructive" />}>
                    Delete workspace
                  </DialogClose>
                </>
              }
            />
          </SettingRow>
        </Section>
        {changes > 0 && (
          <SaveBar
            message={`${changes} unsaved ${changes === 1 ? 'change' : 'changes'}`}
            actions={
              <>
                <Button onClick={settle}>Discard</Button>
                <Button
                  variant="primary"
                  shortcut={['⌘', 'S']}
                  disabled={invalid}
                  onClick={settle}
                >
                  Save changes
                </Button>
              </>
            }
          />
        )}
      </div>
    </Shell>
  );
  return saved ? (
    <ToastProvider label="Messages">
      {page}
      <SavedToast />
    </ToastProvider>
  ) : (
    page
  );
}
