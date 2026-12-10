import { DataTable, type DataTableProps } from './DataTable';

const cap = 200;
/** Admin list table: numbered rows, a record-count footer, and at most 200 rows shown so long lists stay responsive. */
export function CappedTable<T>({ numbered = true, ...props }: Omit<DataTableProps<T>, 'limit' | 'footer'>) {
  return <DataTable {...props} numbered={numbered} limit={cap} footer />;
}
