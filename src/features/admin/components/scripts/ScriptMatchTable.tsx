import { DataTable, type TableColumn } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import type { StatusTone } from '@/lib/portal-types';
import { matchLabels } from '../../api/script-match';
import type { UploadRow } from './useScriptUpload';

function state(row: UploadRow): { tone: StatusTone; label: string } {
  if (row.phase === 'done') return { tone: 'success', label: row.message };
  if (row.phase === 'failed') return { tone: 'danger', label: `Failed: ${row.message}` };
  if (row.phase === 'uploading') return { tone: 'info', label: 'Uploading' };
  if (row.match.status === 'ready') return { tone: 'success', label: matchLabels.ready };
  if (row.match.status === 'replace') return { tone: 'info', label: matchLabels.replace };
  return { tone: 'danger', label: matchLabels[row.match.status] };
}
function ProgressBar({ row }: { row: UploadRow }) {
  if (row.phase === 'idle') return <span className="text-muted-foreground">—</span>;
  return <div className="flex items-center gap-2">
    <div role="progressbar" aria-label={`Upload progress for ${row.file.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={row.progress} className="h-1.5 w-28 overflow-hidden rounded-sm bg-secondary">
      <div className={`h-full ${row.phase === 'failed' ? 'bg-danger' : 'bg-primary'}`} style={{ width: `${row.progress}%` }} />
    </div>
    <span className="w-9 text-right tabular-nums">{row.progress}%</span>
  </div>;
}
/** One line per dropped file: who it belongs to, whether it can be uploaded, and how the upload is going. */
export function ScriptMatchTable({ rows, busy, onToggleReplace }: { rows: readonly UploadRow[]; busy: boolean; onToggleReplace: (name: string) => void }) {
  const columns: TableColumn<UploadRow>[] = [
    { key: 'file', label: 'File', value: row => row.file.name },
    { key: 'roll', label: 'Roll no', value: row => row.match.roll ?? '—' },
    { key: 'status', label: 'Status', value: row => state(row).label, render: row => { const { tone, label } = state(row); return <StatusBadge tone={tone}>{label}</StatusBadge>; } },
    { key: 'replace', label: 'Replace', value: row => row.replace ? 1 : 0, render: row => row.match.status === 'replace' && row.phase !== 'done'
      ? <label className="inline-flex cursor-pointer items-center gap-2"><input type="checkbox" className="size-4 accent-primary" checked={row.replace} disabled={busy} onChange={() => onToggleReplace(row.file.name)} aria-label={`Replace the stored script with ${row.file.name}`} />Replace</label>
      : <span className="text-muted-foreground">—</span> },
    { key: 'progress', label: 'Progress', value: row => row.progress, render: row => <ProgressBar row={row} /> },
  ];
  return <DataTable rows={rows} columns={columns} rowKey={row => row.file.name} />;
}
