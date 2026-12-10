import { ArrowsClockwise, UploadSimple } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import type { MatchContext } from '../../api/script-match';
import { ScriptDropzone } from './ScriptDropzone';
import { ScriptMatchTable } from './ScriptMatchTable';
import { useScriptUpload } from './useScriptUpload';

interface Props { examId: string; subjectCode: string; context: MatchContext; onUploaded: () => void }
/** Drop, check, upload and record a batch of answer scripts for one exam. */
export function ScriptUploadPanel({ examId, subjectCode, context, onUploaded }: Props) {
  const upload = useScriptUpload(examId, subjectCode, context, onUploaded);
  const notUploaded = upload.rows.length - upload.done - upload.failed;
  return <section className="panel" aria-labelledby="upload-scripts-heading">
    <h2 id="upload-scripts-heading" className="section-heading mb-4">Upload scripts</h2>
    <ScriptDropzone subjectCode={subjectCode} disabled={upload.busy} onFiles={files => void upload.add(files)} />
    {upload.notice && <p role="status" className="mt-3 text-xs text-danger">{upload.notice}</p>}
    {upload.rows.length > 0 && <>
      <ScriptMatchTable rows={upload.rows} busy={upload.busy} onToggleReplace={upload.toggleReplace} />
      {upload.finished && <div className="mt-4"><dl className="summary-grid" aria-label="Upload summary">
        <div><dt>Uploaded</dt><dd className="tabular-nums">{upload.done}</dd></div>
        <div><dt>Failed</dt><dd className="tabular-nums">{upload.failed}</dd></div>
        <div><dt>Not uploaded</dt><dd className="tabular-nums">{notUploaded}</dd></div>
      </dl></div>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="outline" disabled={upload.busy} onClick={upload.clear}>Clear list</Button>
        {upload.retryable > 0 && <Button variant="outline" disabled={upload.busy} onClick={() => void upload.start()}><ArrowsClockwise weight="fill" />Retry {upload.retryable} failed</Button>}
        <Button disabled={upload.busy || upload.pending === 0} onClick={() => void upload.start()}><UploadSimple weight="fill" />{upload.busy ? 'Uploading…' : `Upload ${upload.pending} ${upload.pending === 1 ? 'file' : 'files'}`}</Button>
      </div>
    </>}
  </section>;
}
