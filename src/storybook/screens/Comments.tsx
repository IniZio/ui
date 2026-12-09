import { Avatar } from '../../components/Avatar';
import type { Comment } from './data';

/** A thread of comments, each with the author's avatar. Layout only. */
export function CommentList({ items }: { items: Comment[] }) {
  return (
    <ul className="scr-stack-3">
      {items.map((c) => (
        <li key={`${c.who}-${c.when}-${c.on}`} className="scr-comment">
          <Avatar name={c.who} size="sm" />
          <div className="scr-stack-1">
            <div className="scr-cluster">
              <strong>{c.who}</strong>
              <span className="scr-muted">
                on {c.on} · {c.when}
              </span>
            </div>
            <p>{c.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
