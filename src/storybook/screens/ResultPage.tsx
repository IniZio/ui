import { useState } from 'react';
import { Badge } from '../../components/Badge';
import { Breadcrumb } from '../../components/Breadcrumb';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Input } from '../../components/Input';
import { PageHead } from '../../components/PageHead';
import { Panel } from '../../components/Panel';
import { Select } from '../../components/Select';
import { Sheet, SheetTrigger } from '../../components/Sheet';
import { Status } from '../../components/Status';
import { Tabs, TabsList, TabsPanel, TabsTab } from '../../components/Tabs';
import { Text } from '../../components/Text';
import { CommentList } from './Comments';
import { OPEN_COMMENTS, RESOLVED_COMMENTS } from './data';
import { Workspace } from './Workspace';

type Shot = { caption: string; saved: number; marked: readonly boolean[] };

const SHOTS: Shot[] = [
  { caption: '1. Guest, before', saved: 0, marked: [false, false, false] },
  { caption: '2. Saved as guest', saved: 1, marked: [false, false, true] },
  { caption: '3. Still there, merged', saved: 3, marked: [true, true, false] },
];

const NOT_DONE = [
  'The mobile app keeps its own list. This page covers the website only.',
  'Guest items older than 30 days are dropped at sign-in, as the cart does today.',
];

/** A small composed mock of the storefront, in a framed sheet. It stands in for a real screenshot. */
function Thumbnail({ shot }: { shot: Shot }) {
  return (
    <figure className="scr-stack-1">
      <div
        className="os-panel"
        data-variant="well"
        role="img"
        aria-label={`Screenshot of the storefront, ${shot.caption.slice(3).toLowerCase()}`}
      >
        <div className="os-panel-body scr-stack-2">
          <div className="scr-between">
            <Text size="small" weight="strong">
              Harbor &amp; Co.
            </Text>
            <Text size="small" tone="muted">
              Saved {shot.saved}
            </Text>
          </div>
          <div className="scr-grid-3">
            {shot.marked.map((saved, i) => (
              <div key={i} className="scr-tile">
                <Badge tone={saved ? 'accent' : 'neutral'}>{saved ? 'Saved' : 'Save'}</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption>
        <Text size="small" tone="muted">
          {shot.caption}
        </Text>
      </figcaption>
    </figure>
  );
}

function Evidence() {
  return (
    <Panel
      variant="well"
      title="Saved items now survive sign-in, and merge with the account's list."
    >
      <div className="scr-stack-4">
        <Text as="p" tone="muted">
          Guests tap the bookmark on any product tile. After sign-in their saved items join the ones
          already on the account. Tried on staging as a guest and signed in, on desktop and a 390px
          phone.
        </Text>
        <div className="scr-grid-3">
          {SHOTS.map((shot) => (
            <Thumbnail key={shot.caption} shot={shot} />
          ))}
        </div>
        <div className="scr-cluster">
          <Status tone="ok">142 tests pass</Status>
          <Status tone="ok">Sign-in merge, 3 cases</Status>
          <Status tone="ok">44px tap target on a phone</Status>
          <Status tone="warn">2 visual changes, both expected</Status>
        </div>
        <div className="scr-stack-1">
          <Text as="p" weight="strong">
            Not done yet
          </Text>
          <ul className="scr-bullets">
            {NOT_DONE.map((line) => (
              <li key={line}>
                <Text>{line}</Text>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}

type SheetState = { open: boolean; onOpenChange: (open: boolean) => void };

function CommentsPanel({ open, onOpenChange }: SheetState) {
  return (
    <Panel
      variant="well"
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
      <CommentList items={OPEN_COMMENTS} label="Open comments" />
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
        <CommentList items={OPEN_COMMENTS} label="Open comments" />
      </TabsPanel>
      <TabsPanel value="resolved">
        <CommentList items={RESOLVED_COMMENTS} label="Resolved comments" />
      </TabsPanel>
    </Tabs>
  );
}

/** One finished piece of work: summary, evidence, checks and the thread under it. */
export function ResultPage({ sheet = false }: { sheet?: boolean }) {
  const [open, setOpen] = useState(sheet);
  return (
    <Workspace>
      <Breadcrumb
        items={[
          { label: 'Home', href: '#home' },
          { label: 'Harbor shop', href: '#project' },
        ]}
        current="Wishlist button, kept after sign-in"
      />
      <PageHead
        title="Wishlist button, kept after sign-in"
        subtitle="Harbor shop · shop-web"
        description="You started it Mon 1 Dec. Three versions so far, the latest from Mei's answer."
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
    </Workspace>
  );
}
