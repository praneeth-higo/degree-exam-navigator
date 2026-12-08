import { useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { pdfProblem } from '../../api/files';
import type { Subject } from '../../api/master-data';
import { paperSchema } from '../../api/paper-schema';
import { uploadPaper } from '../../api/papers';

interface Props { open: boolean; onOpenChange: (open: boolean) => void; subjects: readonly Subject[]; onDone: () => void }
export function PaperUploadDialog({ open, onOpenChange, subjects, onDone }: Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  function close(next: boolean) { if (!next) setErrors({}); onOpenChange(next); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const file = fields.get('file');
    const parsed = paperSchema.safeParse({ subject_id: fields.get('subject_id'), year: fields.get('year'), assessment_label: fields.get('assessment_label') ?? '', title: fields.get('title') });
    const found: Record<string, string> = {};
    if (!(file instanceof File) || file.size === 0) found['file'] = 'Choose a PDF file.';
    else { const problem = await pdfProblem(file); if (problem) found['file'] = problem; }
    if (!parsed.success) for (const issue of parsed.error.issues) found[String(issue.path[0])] ??= issue.message;
    setErrors(found);
    if (!parsed.success || !(file instanceof File) || Object.keys(found).length) return;
    setBusy(true);
    try {
      await uploadPaper(file, parsed.data, subjects.find(subject => subject.id === parsed.data.subject_id)?.code ?? 'OTHER');
      onDone(); close(false);
    } catch (failure) { setErrors({ form: failure instanceof Error ? failure.message : 'Could not upload the paper. Please try again.' }); }
    finally { setBusy(false); }
  }
  const hint = (name: string) => errors[name] && <p className="-mt-3 text-xs text-danger">{errors[name]}</p>;
  return <Dialog open={open} onOpenChange={close}><DialogContent className="max-h-[90dvh] overflow-y-auto">
    <DialogTitle>Upload past paper</DialogTitle><DialogDescription>One PDF, up to 10 MB. Past papers only.</DialogDescription>
    <form onSubmit={submit} noValidate>
      <label className="form-field" htmlFor="paper-file">PDF file<input id="paper-file" name="file" type="file" accept="application/pdf,.pdf" className="h-auto! py-2!" /></label>{hint('file')}
      <label className="form-field" htmlFor="paper-subject">Subject<select id="paper-subject" name="subject_id" defaultValue="">
        <option value="">Choose…</option>{subjects.map(subject => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}</select></label>{hint('subject_id')}
      <label className="form-field" htmlFor="paper-year">Year<input id="paper-year" name="year" type="number" placeholder="2025" /></label>{hint('year')}
      <label className="form-field" htmlFor="paper-label">Assessment label (optional)<input id="paper-label" name="assessment_label" placeholder="Final" /></label>{hint('assessment_label')}
      <label className="form-field" htmlFor="paper-title">Title<input id="paper-title" name="title" /></label>{hint('title')}
      {errors['form'] && <p role="alert" className="my-4 text-sm text-danger">{errors['form']}</p>}
      <div className="mt-6 flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => close(false)}>Cancel</Button>
        <Button type="submit" disabled={busy}>{busy ? 'Uploading…' : 'Upload paper'}</Button></div>
    </form>
  </DialogContent></Dialog>;
}
