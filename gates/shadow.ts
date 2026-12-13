/** One layer of a computed box-shadow. */
export type ShadowLayer = {
  colour: string;
  x: number;
  y: number;
  blur: number;
  spread: number;
  inset: boolean;
};

/** Splits at the separator wherever it is outside parentheses. */
function splitOutside(text: string, separator: ',' | ' '): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const char = text.charAt(i);
    if (char === '(') depth += 1;
    else if (char === ')') depth -= 1;
    else if (char === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.flatMap((part) => (part.trim() === '' ? [] : [part.trim()]));
}

const LENGTH = /^-?\d*\.?\d+(?:px)?$/;

function parseLayer(text: string): ShadowLayer {
  const lengths: number[] = [];
  const colours: string[] = [];
  let inset = false;
  for (const token of splitOutside(text, ' ')) {
    if (token === 'inset') inset = true;
    else if (LENGTH.test(token)) lengths.push(Number.parseFloat(token));
    else colours.push(token);
  }
  const [x, y, blur = 0, spread = 0] = lengths;
  const [colour] = colours;
  if (x === undefined || y === undefined || lengths.length > 4 || colours.length !== 1) {
    throw new Error(`box-shadow layer not understood: ${text}`);
  }
  return { colour: colour ?? '', x, y, blur, spread, inset };
}

/** The layers of a computed box-shadow, as getComputedStyle reports it. */
export const parseShadow = (computed: string): ShadowLayer[] =>
  computed === 'none' ? [] : splitOutside(computed, ',').map(parseLayer);

/** The colours of the layers that are rings: no offset, no blur, a spread above zero. */
export const ringColours = (computed: string): string[] =>
  parseShadow(computed).flatMap((layer) =>
    layer.x === 0 && layer.y === 0 && layer.blur === 0 && layer.spread > 0 ? [layer.colour] : [],
  );

/** The colour a row wants when a ring has it, otherwise the colours the rings do have. */
export function edgeOf(computed: string, want: string): string {
  const rings = ringColours(computed);
  if (rings.includes(want)) return want;
  return rings.length === 0 ? 'no ring' : `rings: ${rings.join(' | ')}`;
}
