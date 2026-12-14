import { DeleteRecordButton } from '../controls/DeleteRecordButton';
import { removeSchedulePdf } from '../../api/admin-control';
import { useState, type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FilePdf, PencilSimple, UploadSimple } from '@phosphor-icons/react';
import { ImportWizard } from '@/components/data/ImportWizard';
import { Button } from '@/components/ui/button';
import { importSchedule, uploadSchedulePdf, type Assessment } from '../../api/cycles';
import { scheduleCsvColumns, scheduleCsvOptionalColumns, scheduleCsvSchema } from '../../api/cycle-schema';
import { openStoredFile } from '../../api/files';
import { ScheduleTable } from './ScheduleTable';

const kindLabel: Record<string, string> = { mid: 'Mid', final: 'Final', other: 'Other' };
export function AssessmentCard({ assessment, onEdit }: { assessment: Assessment; onEdit: () => void }) {
  const queryClient = useQueryClient();
  const [importing, setImporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'danger' | 'success'; text: string } | null>(null);
  async function choosePdf(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    setBusy(true); setMessage(null);
    try {
      await uploadSchedulePdf(assessment, file);
      await queryClient.invalidateQueries({ queryKey: ['assessments', assessment.cycle_id] });
      setMessage({ tone: 'success', text: 'Official schedule PDF uploaded.' });
    } catch (failure) { setMessage({ tone: 'danger', text: failure instanceof Error ? failure.message : 'Could not upload the PDF. Please try again.' }); }
    finally { setBusy(false); }
  }
  async function openPdf() {
    if (!assessment.schedule_pdf_path) return;
    try { await openStoredFile('schedule-pdfs', assessment.schedule_pdf_path); }
    catch (failure) { setMessage({ tone: 'danger', text: failure instanceof Error ? failure.message : 'Could not open the file.' }); }
  }
  return <section className="panel" aria-label={`${assessment.name} assessment`}>
    <div className="panel-head">
      <div><h2 className="section-heading">{assessment.name}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{kindLabel[assessment.kind] ?? assessment.kind} · Max marks {assessment.max_marks}</p></div>
      <div className="ml-auto flex flex-wrap gap-2">
        <Button variant="ghost" size="sm" onClick={onEdit}><PencilSimple weight="fill" />Edit</Button>
        <DeleteRecordButton entity="assessment" id={assessment.id} label={`${assessment.name} assessment`} text />
        <Button variant="outline" size="sm" onClick={() => setImporting(true)}><UploadSimple weight="fill" />Import schedule</Button>
        <Button variant="outline" size="sm" asChild aria-disabled={busy}><label className="cursor-pointer"><FilePdf weight="fill" />{busy ? 'Uploading…' : assessment.schedule_pdf_path ? 'Replace official PDF' : 'Upload official PDF'}
          <input className="sr-only" type="file" accept="application/pdf,.pdf" disabled={busy} aria-label={`Official schedule PDF for ${assessment.name}`} onChange={choosePdf} /></label></Button>
      </div>
    </div>
    <p className="mt-3 text-xs">{assessment.schedule_pdf_path
      ? <Button variant="link" className="h-auto px-0" onClick={openPdf}><FilePdf weight="fill" />Open official schedule (PDF)</Button>
      : <span className="text-muted-foreground">No official schedule PDF uploaded yet.</span>}</p>
    {assessment.schedule_pdf_path && <DeleteRecordButton entity="assessment" id={assessment.id} label={`official PDF for ${assessment.name}`} text description="Remove only the official PDF. The assessment and its exams stay unchanged." action={() => removeSchedulePdf(assessment.id)} />}
    {message && <p role={message.tone === 'danger' ? 'alert' : 'status'} className={`mt-2 text-xs ${message.tone === 'danger' ? 'text-danger' : 'text-success'}`}>{message.text}</p>}
    <ScheduleTable assessment={assessment} />
    <ImportWizard open={importing} onOpenChange={setImporting} title={`Import schedule · ${assessment.name}`} templateUrl="/templates/schedule.csv"
      columns={scheduleCsvColumns} optionalColumns={scheduleCsvOptionalColumns} schema={scheduleCsvSchema(assessment.name)} run={rows => importSchedule(assessment.id, rows)}
      onDone={() => void queryClient.invalidateQueries({ queryKey: ['exams', assessment.id] })} />
  </section>;
}
