import { ReplaceScriptDialog } from './ReplaceScriptDialog';
import { DeleteRecordButton } from '../controls/DeleteRecordButton';
import { useState } from 'react';
import { FilePdf, PencilSimple } from '@phosphor-icons/react';
import { CappedTable } from '@/components/data/CappedTable';
import type { TableColumn } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatBytes, formatIst } from '@/lib/format';
import type { StatusTone } from '@/lib/portal-types';
import { openSignedFile } from '@/lib/signed-file';
import { scriptStatusLabel, scriptUrlSeconds, type ScriptRow } from '../../api/scripts';

const tones: Record<string, StatusTone> = { uploaded: 'pending', in_evaluation: 'info', submitted: 'info', published: 'success' };
/** Scripts recorded for the exam. Student names are shown here because only admins reach this screen. */
export function ScriptsTable({ scripts, examId }: { scripts: readonly ScriptRow[]; examId: string }) {
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<ScriptRow | null>(null);
  async function open(row: ScriptRow) {
    setError('');
    try { await openSignedFile('answer-scripts', row.file_path, scriptUrlSeconds); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not open the file.'); }
  }
  const columns: TableColumn<ScriptRow>[] = [
    { key: 'roll', label: 'Roll no', value: row => row.roll_no },
    { key: 'name', label: 'Student', value: row => row.full_name },
    { key: 'status', label: 'Status', value: row => scriptStatusLabel[row.status] ?? row.status, render: row => <StatusBadge tone={tones[row.status] ?? 'pending'}>{scriptStatusLabel[row.status] ?? row.status}</StatusBadge> },
    { key: 'uploaded', label: 'Uploaded at', value: row => row.uploaded_at, render: row => formatIst(row.uploaded_at) },
    { key: 'size', label: 'Size', numeric: true, value: row => row.file_size ?? 0, render: row => formatBytes(row.file_size) },
    { key: 'open', label: 'File', sortable: false, value: () => '', render: row => <Button variant="outline" size="sm" aria-label={`Open script of ${row.roll_no}`} onClick={() => void open(row)}><FilePdf weight="fill" />Open</Button> },
    { key: 'actions', label: 'Actions', sortable: false, value: () => '', render: row => <span className="flex gap-1"><Button variant="ghost" size="icon" disabled={row.status !== 'uploaded'} aria-label={`Edit script of ${row.roll_no}`} title={row.status === 'uploaded' ? 'Replace uploaded PDF' : 'Scripts in evaluation cannot be replaced'} onClick={() => setEditing(row)}><PencilSimple weight="fill" /></Button><DeleteRecordButton entity="script" id={row.id} label={`script of ${row.roll_no}`} description="Permanently remove this answer script and its private PDF. Scripts in evaluation or with marks cannot be deleted; marks history is protected." /></span> },
  ];
  return <section aria-labelledby="scripts-heading">
    <h2 id="scripts-heading" className="section-heading">Uploaded scripts</h2>
    <p className="mt-1 text-xs text-muted-foreground">Open uses a private link that expires after 5 minutes.</p>
    {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    {editing && <ReplaceScriptDialog key={editing.id} script={editing} examId={examId} onClose={() => setEditing(null)} />}
    <CappedTable rows={scripts} columns={columns} rowKey={row => row.id} />
  </section>;
}
