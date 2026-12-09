import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { Dialog, DialogClose, DialogTrigger } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { PageHead } from '../../components/PageHead';
import { Panel } from '../../components/Panel';
import { Select } from '../../components/Select';
import { Separator } from '../../components/Separator';
import { Switch } from '../../components/Switch';
import { Textarea } from '../../components/Textarea';
import { ToastProvider, useToast } from '../../components/Toast';
import { AppShell } from './Shell';

const NOTIFY = [
  ['A run fails', true],
  ['A run needs review', true],
  ['Someone mentions me in a comment', true],
] as const;

const DELIVERY = [
  ['Weekly digest', 'Every Monday at 08:00, one email with the runs that need a decision.', true],
  ['Quiet hours', 'Hold notifications between 20:00 and 08:00 in your time zone.', false],
] as const;

function General() {
  return (
    <Panel title="General">
      <div className="scr-stack-3">
        <Field label="Name" help="Shown in the title bar and in every email about this project.">
          <Input defaultValue="Harbor shop" />
        </Field>
        <Field label="Slug" error="harbor-shop is already used by another project in example-org.">
          <Input defaultValue="harbor-shop" />
        </Field>
        <Field label="Branch" help="Runs start from this branch unless a recipe says otherwise.">
          <Select defaultValue="main">
            <option value="main">main</option>
            <option value="develop">develop</option>
            <option value="release/2026-12">release/2026-12</option>
          </Select>
        </Field>
        <Field label="About">
          <Textarea
            rows={2}
            defaultValue="The storefront for Harbor & Co. Guests browse and save items, sign-in merges their list with the account, and checkout hands over to the payment provider."
          />
        </Field>
      </div>
    </Panel>
  );
}

function Notifications() {
  return (
    <Panel title="Alerts">
      <div className="scr-stack-3">
        <Field label="Notify when">
          <div role="group" aria-label="Notify when" className="scr-field-group">
            {NOTIFY.map(([label, on]) => (
              <Checkbox key={label} defaultChecked={on}>
                {label}
              </Checkbox>
            ))}
          </div>
        </Field>
        <Field label="Delivery">
          <div role="group" aria-label="Delivery" className="scr-stack-2">
            {DELIVERY.map(([title, text, on]) => (
              <Switch key={title} defaultChecked={on}>
                <span className="scr-stack-1">
                  <strong>{title}</strong>
                  <span className="scr-muted">{text}</span>
                </span>
              </Switch>
            ))}
          </div>
        </Field>
      </div>
    </Panel>
  );
}

function DeleteProject({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete Harbor shop?"
      text="This removes 126 runs, 9 recipes and 48 comments. Members lose access at once. You cannot undo it."
      trigger={<DialogTrigger render={<Button variant="danger" />}>Delete project</DialogTrigger>}
      actions={
        <>
          <DialogClose render={<Button />}>Cancel</DialogClose>
          <DialogClose render={<Button variant="destructive" />}>Delete project</DialogClose>
        </>
      }
    />
  );
}

function SavedToast() {
  const toast = useToast();
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    toast.add({
      text: 'Settings saved. They apply from the next run.',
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

/** Project settings: three sections and a footer that stays in view. */
export function SettingsPage({ confirm = false, saved = false }: SettingsPageProps) {
  const [open, setOpen] = useState(confirm);
  const page = (
    <AppShell current="Settings">
      <div className="scr-page scr-form">
        <PageHead title="Project settings" subtitle="Harbor shop · example-org" />
        <General />
        <Notifications />
        <div className="scr-footer">
          <Separator />
          <div className="scr-between">
            <DeleteProject open={open} onOpenChange={setOpen} />
            <div className="scr-end">
              <Button>Cancel</Button>
              <Button variant="primary">Save changes</Button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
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
