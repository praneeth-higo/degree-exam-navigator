import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { MarksSummary } from '../../api/marks-rules';
import { submitResultBatch, type AssignedExam } from '../../api/scripts';

interface Props { exam: AssignedExam | null; summary: MarksSummary; blocker: string | null }
const show = (value: number | null) => value === null ? '—' : String(value);
/** "Publish results" sends the exam's marks to the admin for approval; it is enabled only when nothing blocks it. */
export function PublishResults({ exam, summary, blocker }: Props) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function confirm() {
    if (!exam || busy) return;
    setBusy(true); setError('');
    try {
      await submitResultBatch(exam.exam_id);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['my-scripts'] }), queryClient.invalidateQueries({ queryKey: ['my-assigned-exams'] })]);
      setOpen(false);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not submit the results. Please try again.'); }
    finally { setBusy(false); }
  }
  const short = exam !== null && summary.scripts < exam.students_expected;
  return <div className="flex flex-wrap items-center justify-end gap-3">
    {blocker && <span className="text-xs text-muted-foreground" id="publish-reason">{blocker}</span>}
    <Button disabled={blocker !== null || !exam} aria-describedby={blocker ? 'publish-reason' : undefined} onClick={() => { setError(''); setOpen(true); }}><PaperPlaneTilt weight="fill" />Publish results</Button>
    <Dialog open={open} onOpenChange={next => { if (!busy) setOpen(next); }}><DialogContent className="sm:max-w-md">
      <DialogTitle>Publish results</DialogTitle>
      <DialogDescription>{exam ? `${exam.subject_code} · ${exam.subject_name} · ${exam.assessment_name}` : ''}</DialogDescription>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-lg border px-3 py-3 text-sm tabular-nums" aria-label="Marks summary">
        <dt className="text-muted-foreground">Scripts</dt><dd className="text-right font-medium">{summary.scripts}</dd>
        <dt className="text-muted-foreground">Average</dt><dd className="text-right font-medium">{show(summary.average)}</dd>
        <dt className="text-muted-foreground">Highest</dt><dd className="text-right font-medium">{show(summary.highest)}</dd>
        <dt className="text-muted-foreground">Lowest</dt><dd className="text-right font-medium">{show(summary.lowest)}</dd>
      </dl>
      {short && exam && <p className="flex items-center gap-2 text-sm text-danger tabular-nums"><WarningCircle weight="fill" size={15} />{summary.scripts} of {exam.students_expected} scripts uploaded</p>}
      <p className="text-sm leading-6">This sends the marks to the admin for approval. Marks will be locked. Students see results only after the admin approves.</p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button>
        <Button disabled={busy} onClick={() => void confirm()}>{busy ? 'Submitting…' : 'Confirm'}</Button>
      </div>
    </DialogContent></Dialog>
  </div>;
}
