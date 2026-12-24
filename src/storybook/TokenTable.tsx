import { useEffect, useState, type ReactNode } from 'react';
import { Table, TableCell, TableRow } from '../components/Table';

type Props = {
  /** Custom property names, such as --os-text. */
  tokens: readonly string[];
  /** Renders a live sample that reads the token through var(). */
  sample?: (token: string) => ReactNode;
};

const read = (tokens: readonly string[]) => {
  const root = getComputedStyle(document.documentElement);
  return Object.fromEntries(tokens.map((t) => [t, root.getPropertyValue(t).trim()]));
};

/** Lists tokens with the value the browser resolves now, so the page never copies a value. */
export function TokenTable({ tokens, sample }: Props) {
  const [values, setValues] = useState(() => read(tokens));
  useEffect(() => {
    const observer = new MutationObserver(() => setValues(read(tokens)));
    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, [tokens]);
  return (
    <div className="sb-unstyled token-table">
      <Table
        rows="lined"
        phone="list"
        columns={[{ width: 240 }, ...(sample ? [{ width: 240 }] : []), {}]}
      >
        <thead>
          <tr>
            <TableCell header>Token</TableCell>
            {sample && <TableCell header>Sample</TableCell>}
            <TableCell header>Value now</TableCell>
          </tr>
        </thead>
        <tbody>
          {tokens.map((t) => (
            <TableRow key={t}>
              <TableCell part="title">
                <code>{t}</code>
              </TableCell>
              {sample && <TableCell part="line">{sample(t)}</TableCell>}
              <TableCell kind="muted" part="line">
                <code className="token-value">{values[t] || 'not set'}</code>
              </TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
