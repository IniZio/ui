import { useEffect, useState, type ReactNode } from 'react';

type Props = {
  /** Custom property names without the leading dashes. */
  tokens: readonly string[];
  /** Renders a live sample that reads the token through var(). */
  sample?: (token: string) => ReactNode;
};

const read = (tokens: readonly string[]) => {
  const root = getComputedStyle(document.documentElement);
  return Object.fromEntries(tokens.map((t) => [t, root.getPropertyValue(`--${t}`).trim()]));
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
    <table className="token-table">
      <thead>
        <tr>
          <th scope="col">Token</th>
          <th scope="col">Value now</th>
          {sample && <th scope="col">Sample</th>}
        </tr>
      </thead>
      <tbody>
        {tokens.map((t) => (
          <tr key={t}>
            <td>
              <code>--{t}</code>
            </td>
            <td>
              <code>{values[t] || 'not set'}</code>
            </td>
            {sample && <td>{sample(t)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
