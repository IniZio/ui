import { Avatar } from '../../components/Avatar';
import { List, ListItem } from '../../components/List';
import { Text } from '../../components/Text';
import type { Comment } from './data';

/** A thread of comments: the author and the time on the first line, the text under them. */
export function CommentList({ items, label }: { items: Comment[]; label: string }) {
  return (
    <List aria-label={label}>
      {items.map((c) => (
        <ListItem
          key={`${c.who}-${c.when}-${c.on}`}
          layout="stacked"
          leading={<Avatar name={c.who} size="sm" />}
          title={
            <>
              {c.who}{' '}
              <Text tone="muted" weight="normal">
                on {c.on}
              </Text>
            </>
          }
          summary={c.text}
          meta={c.when}
        />
      ))}
    </List>
  );
}
