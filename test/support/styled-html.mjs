/**
 * Returns the page html with the stylesheet inside its head, after any styles already there.
 * Tests load it with setContent, so the css is in place from the first render, as on a real
 * page. Added with addStyleTag after the content, it would fade every filled element in from
 * transparent over --os-dur-state, and an early read lands mid-fade.
 */
export const withStyles = (html, css) => {
  const style = `<style>${css}</style>`;
  if (html.includes('</head>')) return html.replace('</head>', () => style + '</head>');
  return html.replace(/<html[^>]*>/, (open) => `${open}<head>${style}</head>`);
};
