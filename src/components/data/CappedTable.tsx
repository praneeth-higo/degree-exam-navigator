import { DataTable, type TableColumn } from './DataTable';

const cap = 200;
/** DataTable that renders at most 200 rows so very long lists stay responsive. */
export function CappedTable<T>({ rows, columns, rowKey }: { rows: readonly T[]; columns: readonly TableColumn<T>[]; rowKey: (row: T) => string }) {
  return <>
    <DataTable rows={rows.slice(0, cap)} columns={columns} rowKey={rowKey} />
    <p className="mt-2 text-xs text-muted-foreground">{rows.length > cap ? `Showing the first ${cap} of ${rows.length} records. Search to narrow the list.` : `${rows.length} ${rows.length === 1 ? 'record' : 'records'}`}</p>
  </>;
}
