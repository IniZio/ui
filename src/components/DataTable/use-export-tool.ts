import { useRef, useState } from 'react';
import { toCsv } from './engine/csv.ts';
import type { ExportProgress, ExportTable } from './engine/types.ts';
import { toXlsx } from './engine/xlsx.ts';
import type { ExportRows } from './use-export.ts';

export type FileKind = 'csv' | 'xlsx';
type Request = { kind: FileKind; rows: 'all' | 'selected' };

/** The export under way, or the one that failed. shows is false at first, so a quick export says nothing of its progress. */
export type ExportWork =
  | { status: 'running'; shows: boolean; progress: ExportProgress | undefined }
  | { status: 'failed'; message: string; again: Request };

export type ExportTool = {
  work: ExportWork | undefined;
  start: (request: Request) => void;
  cancel: () => void;
  dismiss: () => void;
};

/** How long an export runs before its progress shows, in ms. */
const LONG = 300;
/** How long the browser gets to take the file before its address goes, in ms. */
const TAKEN = 10_000;

const nameOf = (label: string, kind: FileKind) =>
  `${label.replace(/[\\/:*?"<>|\s]+/g, ' ').trim() || 'Export'}.${kind}`;

function save(file: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), TAKEN);
}

const fileOf = (table: ExportTable, kind: FileKind) =>
  kind === 'xlsx' ? toXlsx(table) : new Blob([toCsv(table)], { type: 'text/csv;charset=utf-8' });

/** Runs one export at a time for the Export menu, from the rows to the file. */
export function useExportTool(exportRows: ExportRows, say: (text: string) => void): ExportTool {
  const [work, setWork] = useState<ExportWork | undefined>(undefined);
  const running = useRef<AbortController | undefined>(undefined);

  const run = async ({ kind, rows }: Request) => {
    const abort = new AbortController();
    const { signal } = abort;
    running.current = abort;
    /** Changes the work only while this export is still the one that runs. */
    const now = (change: (at: ExportWork | undefined) => ExportWork | undefined) =>
      signal.aborted || setWork(change);
    setWork({ status: 'running', shows: false, progress: undefined });
    const timer = window.setTimeout(
      () => now((at) => (at?.status === 'running' ? { ...at, shows: true } : at)),
      LONG,
    );
    try {
      const table = await exportRows({
        rows,
        signal,
        onProgress: (progress) =>
          now((at) => (at?.status === 'running' ? { ...at, progress } : at)),
      });
      const file = await fileOf(table, kind);
      if (signal.aborted) return;
      const name = nameOf(table.label, kind);
      save(file, name);
      now(() => undefined);
      const count = table.rows.length;
      say(`Exported ${count.toLocaleString('en')} ${count === 1 ? 'row' : 'rows'} to ${name}`);
    } catch (reason) {
      if (signal.aborted) return;
      const message = reason instanceof Error ? reason.message : String(reason);
      now(() => ({ status: 'failed', message, again: { kind, rows } }));
      say(`The export failed. ${message}`);
    } finally {
      window.clearTimeout(timer);
    }
  };

  return {
    work,
    start: (request) => void run(request),
    cancel() {
      running.current?.abort();
      setWork(undefined);
      say('Export cancelled');
    },
    dismiss: () => setWork(undefined),
  };
}
