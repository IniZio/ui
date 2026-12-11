import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { Dialog, DialogClose, DialogTrigger } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { InputGroup } from '../../components/InputGroup';
import { PageHead } from '../../components/PageHead';
import { Panel } from '../../components/Panel';
import { SaveBar } from '../../components/SaveBar';
import { Select } from '../../components/Select';
import { Switch } from '../../components/Switch';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { Tabs, TabsList, TabsTab } from '../../components/Tabs';
import { Text } from '../../components/Text';
import { Textarea } from '../../components/Textarea';
import { ToastProvider, useToast } from '../../components/Toast';
import { Workspace } from './Workspace';

function Workspaces() {
  return (
    <Panel variant="well" title="Workspace">
      <div className="scr-card-rows">
        <Field label="Name" help="Shown in the sidebar and in emails.">
          <Input defaultValue="Northwind" />
        </Field>
        <Field label="URL" error="Use lowercase letters, numbers and dashes.">
          <InputGroup start="runs.app/" defaultValue="northwind_labs" />
        </Field>
        <Field label="Region" help="Runs and artifacts stay in this region.">
          <Select defaultValue="eu-central-1">
            <option value="eu-central-1">Frankfurt, eu-central-1</option>
            <option value="eu-west-1">Dublin, eu-west-1</option>
            <option value="us-east-1">Virginia, us-east-1</option>
          </Select>
        </Field>
        <Field label="Description" help="Optional. Markdown is fine.">
          <Textarea rows={3} defaultValue="Test runs and reviews for the payments team." />
        </Field>
      </div>
    </Panel>
  );
}

function Notifications() {
  return (
    <Panel
      variant="well"
      title={
        <>
          Notifications<VisuallyHidden> settings</VisuallyHidden>
        </>
      }
    >
      <div className="scr-card-rows">
        <Checkbox
          defaultChecked
          description="One email per failed run, with the first failing test."
        >
          Email me when a run fails
        </Checkbox>
        <Checkbox description="Pass rate, slowest tests and coverage, every Monday.">
          Weekly summary
        </Checkbox>
        <Switch
          defaultChecked
          description="A test that fails and then passes is marked flaky, not failed."
        >
          Rerun flaky tests once
        </Switch>
        <Switch description="A single comment, updated in place on each run.">
          Post results on pull requests
        </Switch>
        <Switch disabled description="Available on the Business plan.">
          Single sign-on
        </Switch>
      </div>
    </Panel>
  );
}

function DeleteWorkspace({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Panel variant="well" aria-label="Delete workspace">
      <div className="scr-between">
        <div className="scr-stack-1">
          <Text as="h2" size="section" weight="head">
            Delete workspace
          </Text>
          <Text tone="muted" size="small" className="scr-help">
            Removes 86 runs, their artifacts and all members. This cannot be undone.
          </Text>
        </div>
        <Dialog
          open={open}
          onOpenChange={onOpenChange}
          title="Delete Northwind?"
          text="86 runs, their artifacts and 6 members lose access at once. This cannot be undone."
          trigger={
            <DialogTrigger render={<Button variant="danger" />}>Delete workspace…</DialogTrigger>
          }
          actions={
            <>
              <DialogClose render={<Button />}>Cancel</DialogClose>
              <DialogClose render={<Button variant="destructive" />}>Delete workspace</DialogClose>
            </>
          }
        />
      </div>
    </Panel>
  );
}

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

type SettingsPageProps = {
  /** Opens the delete confirmation on load. */
  confirm?: boolean;
  /** Shows the saved toast on load. */
  saved?: boolean;
};

/** Workspace settings: tabs, three cards and a bar for the unsaved changes. */
export function SettingsPage({ confirm = false, saved = false }: SettingsPageProps) {
  const [open, setOpen] = useState(confirm);
  const page = (
    <Workspace current="Settings" width="wide">
      <div className="scr-settings">
        <PageHead className="scr-head" title="Settings" />
        <Tabs defaultValue="general" className="scr-tabs">
          <TabsList label="Settings section">
            <TabsTab value="general">General</TabsTab>
            <TabsTab value="members">Members</TabsTab>
            <TabsTab value="billing">Billing</TabsTab>
            <TabsTab value="integrations">Integrations</TabsTab>
          </TabsList>
        </Tabs>
        <Workspaces />
        <Notifications />
        <DeleteWorkspace open={open} onOpenChange={setOpen} />
        {saved ? null : (
          <SaveBar
            message="Unsaved changes"
            actions={
              <>
                <Button>Discard</Button>
                <Button variant="primary">Save changes</Button>
              </>
            }
          />
        )}
      </div>
    </Workspace>
  );
  return saved ? (
    <ToastProvider>
      {page}
      <SavedToast />
    </ToastProvider>
  ) : (
    page
  );
}
