import { useState } from 'react';
import { Breadcrumb } from '../../components/Breadcrumb';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Input } from '../../components/Input';
import { PageHead } from '../../components/PageHead';
import { Panel } from '../../components/Panel';
import { Select } from '../../components/Select';
import { Sheet, SheetTrigger } from '../../components/Sheet';
import { Skeleton } from '../../components/Skeleton';
import { Status } from '../../components/Status';
import { Tabs, TabsList, TabsPanel, TabsTab } from '../../components/Tabs';
import { CommentList } from './Comments';
import { OPEN_COMMENTS, RESOLVED_COMMENTS } from './data';
import { PlainShell } from './Shell';

const SHOTS = ['1. Guest, before', '2. Saved as guest', '3. Still there, merged'];

const NOT_DONE = [
  'The mobile app keeps its own list. This page covers the website only.',
  'Guest items older than 30 days are dropped at sign-in, as the cart does today.',
];

function Evidence() {
  return (
    <Panel
      variant="well"
      title="Saved items now survive sign-in, and merge with the account's list."
    >
      <div className="scr-stack-3">
        <p>
          Guests tap the bookmark on any product tile. After sign-in their saved items join the ones
          already on the account. Tried on staging as a guest and signed in, on desktop and a 390px
          phone.
        </p>
        <div className="scr-grid-3">
          {SHOTS.map((caption) => (
            <figure key={caption} className="scr-stack-1">
              <div className="scr-thumb">
                <Skeleton length="short" />
                <div className="scr-grid-3">
                  <Skeleton variant="control" className="scr-tile" />
                  <Skeleton variant="control" className="scr-tile" />
                  <Skeleton variant="control" className="scr-tile" />
                </div>
                <Skeleton length="long" />
                <Skeleton length="short" />
              </div>
              <figcaption>{caption}</figcaption>
            </figure>
          ))}
        </div>
        <div className="scr-cluster">
          <Status tone="ok">142 tests pass</Status>
          <Status tone="ok">Sign-in merge, 3 cases</Status>
          <Status tone="ok">44px tap target on a phone</Status>
          <Status tone="warn">2 visual changes, both expected</Status>
        </div>
        <Panel title="Not done yet" headingLevel={3}>
          <ul className="scr-stack-1">
            {NOT_DONE.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Panel>
      </div>
    </Panel>
  );
}

type SheetState = { open: boolean; onOpenChange: (open: boolean) => void };

function CommentsPanel({ open, onOpenChange }: SheetState) {
  return (
    <Panel
      title="Comments"
      actions={
        <>
          <Sheet
            open={open}
            onOpenChange={onOpenChange}
            title="Comments"
            trigger={<SheetTrigger render={<Button size="sm" />}>Open in side sheet</SheetTrigger>}
          >
            <CommentTabs />
          </Sheet>
          <Button variant="primary" size="sm">
            Send 2 comments
          </Button>
        </>
      }
      foot={<Input placeholder="Comment, or select part of a screenshot…" aria-label="Comment" />}
    >
      <CommentList items={OPEN_COMMENTS} />
    </Panel>
  );
}

function CommentTabs() {
  return (
    <Tabs defaultValue="open">
      <TabsList label="Comments by state">
        <TabsTab value="open">Open</TabsTab>
        <TabsTab value="resolved">Resolved 4</TabsTab>
      </TabsList>
      <TabsPanel value="open">
        <CommentList items={OPEN_COMMENTS} />
      </TabsPanel>
      <TabsPanel value="resolved">
        <CommentList items={RESOLVED_COMMENTS} />
      </TabsPanel>
    </Tabs>
  );
}

/** One finished piece of work: summary, evidence, checks and the thread under it. */
export function ResultPage({ sheet = false }: { sheet?: boolean }) {
  const [open, setOpen] = useState(sheet);
  return (
    <PlainShell width="wide">
      <Breadcrumb
        items={[
          { label: 'Home', href: '#home' },
          { label: 'Harbor shop', href: '#project' },
        ]}
        current="Wishlist button, kept after sign-in"
      />
      <PageHead
        title="Wishlist button, kept after sign-in"
        subtitle="Harbor shop · shop-web · you started it Mon 1 Dec"
        actions={
          <>
            <Select aria-label="Version" defaultValue="v3">
              <option value="v3">v3 · from Mei's answer</option>
              <option value="v2">v2 · after review</option>
              <option value="v1">v1 · first try</option>
            </Select>
            <Button>
              <Icon name="external-link" />
              Pull request #482
            </Button>
          </>
        }
      />
      <Evidence />
      <CommentsPanel open={open} onOpenChange={setOpen} />
    </PlainShell>
  );
}
