/** One cell of tab-separated text. Quotes go round a cell that holds a tab, a line break or a quote, as spreadsheets read it. */
const cell = (text: string) => (/["\t\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);

/** Rows as tab-separated text, which every spreadsheet pastes into cells. */
export const toTsv = (rows: readonly (readonly string[])[]) =>
  rows.map((row) => row.map(cell).join('\t')).join('\n');
