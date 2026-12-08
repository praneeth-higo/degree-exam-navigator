import { StatusBadge } from './StatusBadge';
import type { CheckedRow } from './import-types';

const previewLimit = 200;
export function ImportPreview({ columns, rows }: { columns: readonly string[]; rows: readonly CheckedRow[] }) {
  const ordered = [...rows].sort((a, b) => Number(b.error !== null) - Number(a.error !== null) || a.line - b.line);
  return <>
    <div className="data-table-wrap max-h-80 overflow-y-auto"><table className="data-table">
      <thead><tr><th>Line</th>{columns.map(column => <th key={column}>{column}</th>)}<th>Check</th></tr></thead>
      <tbody>{ordered.slice(0, previewLimit).map(row => <tr key={row.line}>
        <td className="numeric">{row.line}</td>
        {columns.map(column => <td key={column}>{row.values[column] || '—'}</td>)}
        <td className="whitespace-normal">{row.error
          ? <span className="flex items-start gap-2"><StatusBadge tone="danger">Error</StatusBadge><span className="text-danger">{row.error}</span></span>
          : <StatusBadge tone="success">Ready</StatusBadge>}</td>
      </tr>)}</tbody>
    </table></div>
    {rows.length > previewLimit && <p className="mt-2 text-xs text-muted-foreground">Showing {previewLimit} of {rows.length} rows, rows with errors first.</p>}
  </>;
}
