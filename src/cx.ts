/** Joins a component's own class with the one the host passed. The own class comes first. */
export function cx(own: string | undefined, host?: string): string | undefined {
  return host && own ? `${own} ${host}` : (host ?? own);
}
