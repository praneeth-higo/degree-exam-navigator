import { useState, type DragEvent } from 'react';
import { DownloadSimple, UploadSimple } from '@phosphor-icons/react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { checkRows } from '@/components/data/import-types';
import { parseCsvText } from '@/lib/csv';
import { pdfProblem } from '../../api/files';
import type { Subject } from '../../api/master-data';
import { matchPapers, paperCsvColumns, paperCsvSchema, type PaperCsvRow } from '../../api/paper-schema';
import { uploadPaper } from '../../api/papers';

interface Props { open: boolean; onOpenChange: (open: boolean) => void; subjects: readonly Subject[]; onDone: () => void }
export function BulkPaperUpload({ open, onOpenChange, subjects, onDone }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<PaperCsvRow[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [results, setResults] = useState<{ name: string; ok: boolean; message: string }[] | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  function close(next: boolean) { if (!next) { setFiles([]); setRows([]); setProblems([]); setResults(null); } onOpenChange(next); }
  async function add(list: FileList | null) {
    const found: string[] = []; const pdfs: File[] = [];
    for (const file of Array.from(list ?? [])) {
      if (/\.csv$/i.test(file.name)) {
        const parsed = parseCsvText(await file.text(), paperCsvColumns);
        if (parsed.error) { found.push(`${file.name}: ${parsed.error}`); continue; }
        const checked = checkRows(parsed.rows, paperCsvSchema);
        setRows(checked.valid);
        found.push(...checked.checked.filter(row => row.error).map(row => `Metadata line ${row.line}: ${row.error}`));
      } else { const problem = await pdfProblem(file); if (problem) found.push(problem); else pdfs.push(file); }
    }
    setFiles(current => [...current.filter(existing => !pdfs.some(file => file.name === existing.name)), ...pdfs]);
    setProblems(found); setResults(null);
  }
  function drop(event: DragEvent<HTMLDivElement>) { event.preventDefault(); setDragging(false); void add(event.dataTransfer.files); }
  const { matched, unmatchedFiles, unmatchedRows } = matchPapers(files, rows);
  const subjectFor = (code: string) => subjects.find(subject => subject.code === code);
  const ready = matched.filter(pair => subjectFor(pair.row.subject_code));
  const unknown = matched.filter(pair => !subjectFor(pair.row.subject_code));
  async function upload() {
    setBusy(true); const done: { name: string; ok: boolean; message: string }[] = [];
    for (const { file, row } of ready) {
      const subject = subjectFor(row.subject_code);
      if (!subject) continue;
      try {
        await uploadPaper(file, { subject_id: subject.id, year: row.year, assessment_label: row.assessment, title: row.title }, subject.code);
        done.push({ name: file.name, ok: true, message: 'Uploaded.' });
      } catch (failure) { done.push({ name: file.name, ok: false, message: failure instanceof Error ? failure.message : 'Upload failed.' }); }
    }
    setResults(done); setFiles(current => current.filter(file => !done.some(result => result.ok && result.name === file.name)));
    setBusy(false); onDone();
  }
  return <Dialog open={open} onOpenChange={close}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
    <DialogTitle>Bulk upload past papers</DialogTitle>
    <DialogDescription>Drop many PDFs and one metadata CSV. Each CSV row is matched to a PDF by file name.</DialogDescription>
    <div className="dropzone" data-active={dragging} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}>
      <p>Drag PDF files and the metadata CSV here, or choose them.</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button variant="outline" size="sm" asChild><label className="cursor-pointer">Choose files<input className="sr-only" type="file" multiple accept="application/pdf,.pdf,.csv,text/csv" aria-label="PDF files and metadata CSV" onChange={event => { void add(event.target.files); event.target.value = ''; }} /></label></Button>
        <Button variant="ghost" size="sm" asChild><a href="/templates/past-papers.csv" download><DownloadSimple weight="fill" />Metadata template</a></Button>
      </div>
    </div>
    <dl className="summary-grid" aria-label="Bulk upload status">
      <div><dt>PDFs chosen</dt><dd>{files.length}</dd></div><div><dt>Metadata rows</dt><dd>{rows.length}</dd></div><div><dt>Ready to upload</dt><dd>{ready.length}</dd></div>
    </dl>
    {(problems.length > 0 || unmatchedFiles.length > 0 || unmatchedRows.length > 0 || unknown.length > 0) && <ul className="max-h-48 overflow-y-auto rounded-lg border p-3 text-xs leading-6" aria-label="Items to fix">
      {problems.map(problem => <li key={problem} className="text-danger">{problem}</li>)}
      {unmatchedFiles.map(file => <li key={`file-${file.name}`}><span className="font-medium">{file.name}:</span> no metadata row with this file name.</li>)}
      {unmatchedRows.map(row => <li key={`row-${row.row}`}><span className="font-medium">Metadata line {row.row} ({row.file_name}):</span> no PDF with this file name.</li>)}
      {unknown.map(pair => <li key={`subject-${pair.row.row}`}><span className="font-medium">Metadata line {pair.row.row}:</span> unknown subject code {pair.row.subject_code}.</li>)}
    </ul>}
    {results && <ul className="max-h-40 overflow-y-auto rounded-lg border p-3 text-xs leading-6" aria-label="Upload results">
      {results.map(result => <li key={result.name} className={result.ok ? 'text-success' : 'text-danger'}><span className="font-medium">{result.name}:</span> {result.message}</li>)}
    </ul>}
    <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => close(false)}>Close</Button>
      <Button disabled={busy || ready.length === 0} onClick={() => void upload()}><UploadSimple weight="fill" />{busy ? 'Uploading…' : `Upload ${ready.length} matched`}</Button></div>
  </DialogContent></Dialog>;
}
