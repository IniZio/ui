import { Button } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { Input } from '../../components/Input';
import { PageHead } from '../../components/PageHead';
import { SaveBar } from '../../components/SaveBar';
import { Section } from '../../components/Section';
import { Select } from '../../components/Select';
import { SettingRow } from '../../components/SettingRow';
import { Switch } from '../../components/Switch';
import { Tabs, TabsList, TabsTab } from '../../components/Tabs';
import { Workspace } from './Workspace';

function WorkspaceSection() {
  return (
    <Section level={2} title="Workspace" description="How the workspace appears to your team.">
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
        error="No underscores allowed."
        controlSize="field"
      >
        <Input defaultValue="northwind_labs" invalid />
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
  );
}

function NotificationsSection() {
  return (
    <Section level={2} title="Notifications">
      <SettingRow
        label="Email me when a run fails"
        description="One email per failed run, with the first failing test."
      >
        <Checkbox defaultChecked />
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
      <SettingRow label="Single sign-on" description="Available on the Business plan." disabled>
        <Switch />
      </SettingRow>
    </Section>
  );
}

function DangerSection() {
  return (
    <Section level={2} title="Danger zone" tone="danger">
      <SettingRow
        label="Delete workspace"
        description="Removes 36 runs, their artifacts and all members. This cannot be undone."
      >
        <Button variant="danger">Delete workspace…</Button>
      </SettingRow>
    </Section>
  );
}

/** Workspace settings in nested sections: a frame with a raised card of setting rows, a danger section and the bar for unsaved changes. */
export function SettingsSectionsScreen() {
  return (
    <Workspace current="Settings" width="wide">
      <div className="scr-settings">
        <PageHead className="scr-head" title="Settings" />
        <Tabs defaultValue="general" className="scr-tabs">
          <TabsList label="Settings section">
            <TabsTab value="general">General</TabsTab>
            <TabsTab value="members">Members</TabsTab>
            <TabsTab value="billing">Billing</TabsTab>
          </TabsList>
        </Tabs>
        <WorkspaceSection />
        <NotificationsSection />
        <DangerSection />
        <SaveBar
          message="Unsaved changes"
          actions={
            <>
              <Button>Discard</Button>
              <Button variant="primary">Save changes</Button>
            </>
          }
        />
      </div>
    </Workspace>
  );
}
