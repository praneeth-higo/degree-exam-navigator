import { useState, type ChangeEvent, type ReactNode } from 'react';
import type { z } from 'zod';
import { DownloadSimple, FileCsv, UploadSimple } from '@phosphor-icons/react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { parseCsvText, maxImportRows } from '@/lib/csv';
import { ImportPreview } from './ImportPreview';
import { SummaryStrip } from './SummaryStrip';
import { checkRows, type CheckedRow, type ImportSummary } from './import-types';

interface ImportWizardProps<T> {
  open: boolean; onOpenChange: (open: boolean) => void;
  title: string; templateUrl: string; columns: readonly string[];
  schema: z.ZodType<T>;
  /** Sends the valid rows to the server, which re-validates and saves them. */
  run: (rows: (T & { row: number })[]) => Promise<ImportSummary>;
  onDone?: () => void;
  /** Row limit for this import; defaults to the shared limit. */
  maxRows?: number;
  /** Extra inputs shown on the confirm step (for example a temporary password); `ready` must be true to confirm. */
  fields?: ReactNode; ready?: boolean;
  hint?: string; rejectedLabel?: string;
  /** Columns the file may leave out; read only when present. */
  optionalColumns?: readonly string[];
}
type Stage<T> =
  | { step: 'choose' }
  | { step: 'preview'; fileName: string; checked: CheckedRow[]; valid: (T & { row: number })[] }
  | { step: 'done'; summary: ImportSummary; skipped: CheckedRow[] };

export function ImportWizard<T>({ open, onOpenChange, title, templateUrl, columns, schema, run, onDone, maxRows = maxImportRows, fields, ready = true, hint = 'Rows that already exist are updated, never duplicated.', rejectedLabel = 'Rejected', optionalColumns = [] }: ImportWizardProps<T>) {
  const [stage, setStage] = useState<Stage<T>>({ step: 'choose' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function close(next: boolean) { if (!next) { setStage({ step: 'choose' }); setError(''); } onOpenChange(next); }
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    setError('');
    if (!/\.csv$/i.test(file.name)) { setError('Choose a CSV file (.csv).'); return; }
    const parsed = parseCsvText(await file.text(), columns, maxRows, optionalColumns);
    if (parsed.error) { setError(parsed.error); return; }
    setStage({ step: 'preview', fileName: file.name, ...checkRows(parsed.rows, schema) });
  }
  async function confirm() {
    if (stage.step !== 'preview') return;
    setBusy(true); setError('');
    try {
      const summary = await run(stage.valid);
      setStage({ step: 'done', summary, skipped: stage.checked.filter(row => row.error) });
      onDone?.();
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'The import could not be completed. Nothing was saved.'); }
    finally { setBusy(false); }
  }
  const problems = stage.step === 'done'
    ? [...stage.skipped.map(row => ({ row: row.line, reason: row.error ?? '' })), ...stage.summary.rejected].sort((a, b) => a.row - b.row) : [];
  return <Dialog open={open} onOpenChange={close}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
    <DialogTitle>{title}</DialogTitle>
    <DialogDescription>{stage.step === 'choose' ? `Step 1 of 3 · Choose a CSV file with up to ${maxRows} rows.` : stage.step === 'preview' ? 'Step 2 of 3 · Check the rows, then confirm.' : 'Step 3 of 3 · Import summary.'}</DialogDescription>
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    {stage.step === 'choose' && <div className="grid gap-4">
      <p className="text-xs leading-6 text-muted-foreground">Columns: <span className="font-medium text-foreground">{columns.join(', ')}</span>.{optionalColumns.length > 0 && ` Optional: ${optionalColumns.join(', ')}.`} {hint}</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" asChild><a href={templateUrl} download><DownloadSimple weight="fill" />Download template</a></Button>
        <Button asChild><label className="cursor-pointer"><FileCsv weight="fill" />Choose CSV file<input className="sr-only" type="file" accept=".csv,text/csv" aria-label="CSV file" onChange={choose} /></label></Button>
      </div>
    </div>}
    {stage.step === 'preview' && <>
      <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">{stage.fileName}</span> · {stage.valid.length} ready · {stage.checked.length - stage.valid.length} with errors (these will be skipped)</p>
      <ImportPreview columns={[...columns, ...optionalColumns]} rows={stage.checked} />
      {fields}
      <div className="mt-2 flex justify-end gap-2">
        <Button variant="outline" disabled={busy} onClick={() => { setStage({ step: 'choose' }); setError(''); }}>Choose another file</Button>
        <Button disabled={busy || !ready || stage.valid.length === 0} onClick={confirm}><UploadSimple weight="fill" />{busy ? 'Importing…' : `Import ${stage.valid.length} rows`}</Button>
      </div>
    </>}
    {stage.step === 'done' && <>
      {stage.summary.counts ? <SummaryStrip label="Import summary" items={[...stage.summary.counts, { label: rejectedLabel, value: problems.length }]} /> : <dl className="summary-grid" aria-label="Import summary">
        <div><dt>Added</dt><dd>{stage.summary.inserted}</dd></div>
        <div><dt>Updated</dt><dd>{stage.summary.updated}</dd></div>
        <div><dt>Rejected</dt><dd>{problems.length}</dd></div>
      </dl>}
      {stage.summary.notes && stage.summary.notes.length > 0 && <ul aria-label="Row results" className="max-h-56 overflow-y-auto rounded-lg border p-3 text-xs leading-6">
        {stage.summary.notes.map(note => <li key={note.row}><span className="font-medium">Line {note.row}:</span> {note.text}</li>)}
      </ul>}
      {problems.length > 0 && <ul aria-label="Rejected rows" className="max-h-56 overflow-y-auto rounded-lg border p-3 text-xs leading-6">
        {problems.map(problem => <li key={`${problem.row}-${problem.reason}`}><span className="font-medium">Line {problem.row}:</span> {problem.reason}</li>)}
      </ul>}
      <div className="flex justify-end"><Button onClick={() => close(false)}>Done</Button></div>
    </>}
  </DialogContent></Dialog>;
}
