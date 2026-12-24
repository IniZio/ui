import { bandsOf, headRows, type HeadCell } from './bands.ts';
import type { ExportCell, ExportColumn, ExportTable } from './types.ts';
import { zip } from './zip.ts';

const TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const RELATIONS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

/** What one sheet and one cell of Excel can hold. */
const MOST_ROWS = 1_048_576;
const MOST_COLUMNS = 16_384;
const MOST_TEXT = 32_767;
const MOST_NAME = 31;

/** Rows written at a time, and rows measured for the widths, which are in characters. */
const PIECE = 200;
const NARROWEST = 8;
const WIDEST = 60;

/** The places of the formats in FORMATS. */
const STYLE = { plain: 0, head: 1, headEnd: 2, date: 3, total: 4, totalDate: 5 } as const;

/** XML 1.0 has no place for these characters, not even escaped. */
// eslint-disable-next-line no-control-regex
const ILLEGAL = /[\x00-\x08\x0b\x0c\x0e-\x1f\u{fffe}\u{ffff}\p{Surrogate}]/gu;
const ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
} as const;
const escaped = (text: string) =>
  text.replace(ILLEGAL, '').replace(/[&<>"]/g, (one) => ENTITIES[one as keyof typeof ENTITIES]);

/** Excel reads _x0041_ in a cell as the letter A, so the underscore that starts one is written as a code itself. */
const cellText = (text: string) =>
  escaped(
    text
      .slice(0, MOST_TEXT)
      .replace(/\r\n?/g, '\n')
      .replace(/_(?=x[\da-f]{4}_)/gi, '_x005F_'),
  );

/** A column as letters: A to Z, then AA. */
function letters(index: number): string {
  const rest = Math.floor(index / 26);
  return (rest > 0 ? letters(rest - 1) : '') + String.fromCharCode(65 + (index % 26));
}

const DAY = /^\d{4}-\d\d-\d\d$/;
/** 30 December 1899, in ms. */
const FIRST_DAY = -2_209_161_600_000;
const DAY_MS = 86_400_000;

/**
 * A day as Excel counts them, or undefined for text and for a day before 1900, where Excel has none.
 * It gives 1900 a 29 February, so the days before that one are one less.
 */
function serialOf(day: string): number | undefined {
  if (!DAY.test(day) || day < '1900') return undefined;
  const days = Math.round((Date.parse(day) - FIRST_DAY) / DAY_MS);
  return days < 61 ? days - 1 : days;
}

type Styles = { plain: number; date: number };

function cellXml(place: string, value: ExportCell, isDate: boolean, styles: Styles): string {
  const cell = (style: number, type: string, content: string) =>
    `<c r="${place}"${style ? ` s="${style}"` : ''}${type}>${content}</c>`;
  if (value === null) return '';
  if (typeof value === 'number') return cell(styles.plain, '', `<v>${value}</v>`);
  if (typeof value === 'boolean') return cell(styles.plain, ' t="b"', `<v>${Number(value)}</v>`);
  const serial = isDate ? serialOf(value) : undefined;
  if (serial !== undefined) return cell(styles.date, '', `<v>${serial}</v>`);
  const text = `<is><t xml:space="preserve">${cellText(value)}</t></is>`;
  return cell(styles.plain, ' t="inlineStr"', text);
}

type Slot = { gap: false; index: number };

/** The head rows. A band goes over its columns and a column with fewer bands down to the last head row, as merged cells. */
function headOf(columns: readonly ExportColumn[]) {
  const bands = bandsOf(columns.map((column) => ({ column, zone: 'centre' })));
  const slots = columns.map((_, index): Slot => ({ gap: false, index }));
  const merges: string[] = [];
  const cellAt = (
    from: number,
    row: number,
    to: number,
    last: number,
    text: string,
    style: number,
  ) => {
    const place = letters(from) + row;
    if (to > from || last > row) merges.push(`${place}:${letters(to)}${last}`);
    return cellXml(place, text, false, { plain: style, date: style });
  };
  const cellOf = (cell: HeadCell<Slot>, row: number) => {
    if (cell.band) {
      const { from, to, name } = cell.band;
      return cellAt(from, row, to - 1, row, name, STYLE.head);
    }
    const { index } = cell.slot;
    const { header, type } = columns[index] as ExportColumn;
    const style = type === 'number' ? STYLE.headEnd : STYLE.head;
    return cellAt(index, row, index, row + cell.rows - 1, header, style);
  };
  const rows = headRows(bands, slots).map((cells, at) => {
    const text = cells.map((cell) => cellOf(cell, at + 1)).join('');
    return `<row r="${at + 1}">${text}</row>`;
  });
  return { rows: rows.join(''), merges, count: rows.length };
}

/** Widths from the heads and the first rows, since a date that does not fit shows as signs. */
function widthsXml({ columns, rows }: ExportTable): string {
  if (columns.length === 0) return '';
  const sample = rows.slice(0, PIECE);
  const cols = columns.map(({ header }, at) => {
    const lengths = sample.map((row) => String(row[at] ?? '').length);
    const width = Math.min(
      Math.max(header.length + 2, NARROWEST, ...lengths.map((one) => one + 2)),
      WIDEST,
    );
    return `<col min="${at + 1}" max="${at + 1}" width="${width}" customWidth="1"/>`;
  });
  return `<cols>${cols.join('')}</cols>`;
}

function mergesXml(merges: readonly string[]): string {
  if (merges.length === 0) return '';
  const cells = merges.map((merge) => `<mergeCell ref="${merge}"/>`).join('');
  return `<mergeCells count="${merges.length}">${cells}</mergeCells>`;
}

/** The sheet, some rows at a time, so a long one does not hold the page. */
function* sheetXml(table: ExportTable): Generator<string> {
  const { columns, rows, totals } = table;
  const head = headOf(columns);
  const places = columns.map(({ type }, at) => ({ letters: letters(at), isDate: type === 'date' }));
  const rowXml = (row: readonly ExportCell[], at: number, styles: Styles) => {
    const cells = places.map((place, index) =>
      cellXml(`${place.letters}${at}`, row[index] ?? null, place.isDate, styles),
    );
    return `<row r="${at}">${cells.join('')}</row>`;
  };
  const first = head.count + 1;
  const pane = `<pane ySplit="${head.count}" topLeftCell="A${first}" activePane="bottomLeft" state="frozen"/>`;
  const views = `<sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews>`;
  yield `${XML}<worksheet xmlns="${MAIN}">${views}${widthsXml(table)}<sheetData>${head.rows}`;
  for (let from = 0; from < rows.length; from += PIECE) {
    const piece = rows.slice(from, from + PIECE);
    yield piece.map((row, at) => rowXml(row, first + from + at, STYLE)).join('');
  }
  if (totals)
    yield rowXml(totals, first + rows.length, { plain: STYLE.total, date: STYLE.totalDate });
  yield `</sheetData>${mergesXml(head.merges)}</worksheet>`;
}

const FONT = '<sz val="11"/><name val="Calibri"/>';
/** Format 14 is the short date of the reader's own Excel. */
const DATE = 'numFmtId="14" applyNumberFormat="1"';
const BOLD = 'fontId="1" applyFont="1"';
const FORMATS = [
  '<xf xfId="0"/>',
  `<xf xfId="0" ${BOLD}/>`,
  `<xf xfId="0" ${BOLD} applyAlignment="1"><alignment horizontal="right"/></xf>`,
  `<xf xfId="0" ${DATE}/>`,
  `<xf xfId="0" ${BOLD}/>`,
  `<xf xfId="0" ${BOLD} ${DATE}/>`,
];
const stylesXml = () => [
  `${XML}<styleSheet xmlns="${MAIN}">`,
  `<fonts count="2"><font>${FONT}</font><font><b/>${FONT}</font></fonts>`,
  '<fills count="2"><fill><patternFill patternType="none"/></fill>',
  '<fill><patternFill patternType="gray125"/></fill></fills>',
  '<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>',
  `<cellXfs count="${FORMATS.length}">`,
  ...FORMATS,
  '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',
  '</styleSheet>',
];

const part = (name: string, type: string) =>
  `<Override PartName="/xl/${name}.xml" ContentType="${TYPE}.${type}+xml"/>`;
const contentTypes = () => [
  `${XML}<Types xmlns="${PACKAGE}/content-types">`,
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
  part('workbook', 'sheet.main'),
  part('worksheets/sheet1', 'worksheet'),
  part('styles', 'styles'),
  '</Types>',
];

const relation = (type: string, target: string, at: number) =>
  `<Relationship Id="rId${at}" Type="${RELATIONS}/${type}" Target="${target}"/>`;
const relations = (...inside: readonly string[]) => [
  `${XML}<Relationships xmlns="${PACKAGE}/relationships">`,
  ...inside,
  '</Relationships>',
];

/** A sheet's name has no : \\ / ? * [ or ], does not start or end with an apostrophe, and has 31 characters at most. */
const sheetName = (label: string) =>
  label
    .replace(/[:\\/?*[\]\s]+/g, ' ')
    .slice(0, MOST_NAME)
    .replace(/^[' ]+|[' ]+$/g, '') || 'Sheet1';

const workbook = (label: string) => [
  `${XML}<workbook xmlns="${MAIN}" xmlns:r="${RELATIONS}"><sheets>`,
  `<sheet name="${escaped(sheetName(label))}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
];

/**
 * An exported table as an Excel file of one sheet. Numbers, dates and booleans are cells of their own
 * kind, bands are merged cells, and the head stays in view. Every text is a text cell, so nothing in it
 * runs. It rejects when the rows or the columns do not fit one sheet. Text past 32,767 characters, the
 * most a cell holds, is cut.
 */
export async function toXlsx(table: ExportTable): Promise<Blob> {
  const { columns, rows, totals, label } = table;
  const depth = columns.reduce((most, { band }) => Math.max(most, band.length), 0);
  if (rows.length + depth + 1 + (totals ? 1 : 0) > MOST_ROWS || columns.length > MOST_COLUMNS)
    throw new Error('An Excel sheet holds 1,048,576 rows and 16,384 columns at most');
  const sheet = relation('worksheet', 'worksheets/sheet1.xml', 1);
  return zip(
    [
      { name: '[Content_Types].xml', text: contentTypes() },
      { name: '_rels/.rels', text: relations(relation('officeDocument', 'xl/workbook.xml', 1)) },
      { name: 'xl/workbook.xml', text: workbook(label) },
      {
        name: 'xl/_rels/workbook.xml.rels',
        text: relations(sheet, relation('styles', 'styles.xml', 2)),
      },
      { name: 'xl/styles.xml', text: stylesXml() },
      { name: 'xl/worksheets/sheet1.xml', text: sheetXml(table) },
    ],
    `${TYPE}.sheet`,
  );
}
