import type { ExportCell, ExportTable } from './types.ts';

/** Marks the text as UTF-8, which Excel takes for another encoding without it. */
const BYTE_ORDER_MARK = '\u{feff}';

/** What makes a spreadsheet read a cell of text as a formula. */
const FORMULA = /^[=+\-@\t\r]/;

const quoted = (text: string) => (/[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);

/** Text that a spreadsheet would run gets an apostrophe in front, which makes it plain text there. */
const textField = (text: string) => quoted(FORMULA.test(text) ? `'${text}` : text);

function field(cell: ExportCell): string {
  if (cell === null) return '';
  if (typeof cell === 'boolean') return cell ? 'TRUE' : 'FALSE';
  return typeof cell === 'number' ? String(cell) : textField(cell);
}

/** An empty line would be lost, so a lone empty field is written as a pair of quotes. */
const line = (fields: readonly string[]) =>
  fields.length === 1 && fields[0] === '' ? '""' : fields.join(',');

/**
 * An exported table as CSV text, by RFC 4180, with a byte order mark so that Excel reads it as UTF-8.
 * It has one line of heads: a column under a band is named by both. Text that starts with =, +, -, @,
 * a tab or a carriage return gets an apostrophe in front, so no spreadsheet runs it as a formula.
 */
export function toCsv({ columns, rows, totals }: ExportTable): string {
  const heads = columns.map(({ band, header }) => textField([...band, header].join(' / ')));
  const cells = totals ? [...rows, totals] : rows;
  const lines = [heads, ...cells.map((row) => row.map(field))].map(line);
  return `${BYTE_ORDER_MARK}${lines.join('\r\n')}\r\n`;
}
