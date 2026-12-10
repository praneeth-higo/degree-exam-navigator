import { useMemo, useState, type ReactNode } from "react";
import { ArrowsDownUp, ArrowDown, ArrowUp } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export interface TableColumn<T> {
  key: string; label: string; numeric?: boolean;
  /** False for columns where ordering means nothing (actions, chips, file buttons). Defaults to true. */
  sortable?: boolean;
  value: (row: T) => string | number;
  render?: (row: T) => ReactNode;
}
export interface DataTableProps<T> {
  rows: readonly T[]; columns: readonly TableColumn<T>[]; rowKey: (row: T) => string;
  /** Adds a leading "#" column numbering rows in the order shown. */
  numbered?: boolean;
  /** Shows at most this many rows, taken after sorting. */
  limit?: number;
  /** Shows "Showing X of Y records" under the table. */
  footer?: boolean;
  /** Record count before any filter; named in the footer when it is larger than the filtered count. */
  total?: number | undefined;
}
export function DataTable<T>({ rows, columns, rowKey, numbered = false, limit, footer = false, total }: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; descending: boolean } | null>(null);
  const sorted = useMemo(() => {
    const column = columns.find((entry) => entry.key === sort?.key);
    if (!column || !sort) return rows;
    return [...rows].sort((a, b) => {
      const left = column.value(a); const right = column.value(b);
      const comparison = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right), undefined, { numeric: true });
      return sort.descending ? -comparison : comparison;
    });
  }, [rows, columns, sort]);
  const shown = limit === undefined ? sorted : sorted.slice(0, limit);
  return <>
    <div className="data-table-wrap"><table className="data-table"><thead><tr>
      {numbered && <th scope="col" className="w-px"><span className="inline-flex h-7 items-center text-[10px]">#</span></th>}
      {columns.map((column) => {
        if (column.sortable === false) return <th key={column.key} scope="col" className={column.numeric ? "numeric" : ""}><span className="inline-flex h-7 items-center px-2 text-[10px]">{column.label}</span></th>;
        const SortIcon = sort?.key === column.key ? (sort.descending ? ArrowDown : ArrowUp) : ArrowsDownUp;
        return <th key={column.key} scope="col" className={column.numeric ? "numeric" : ""} aria-sort={sort?.key === column.key ? (sort.descending ? "descending" : "ascending") : "none"}>
          <Button variant="ghost" size="compact" onClick={() => setSort({ key: column.key, descending: sort?.key === column.key && !sort.descending })}>
            {column.label}<SortIcon weight="fill" size={11} />
          </Button>
        </th>;
      })}
    </tr></thead><tbody>
      {shown.map((row, index) => <tr key={rowKey(row)}>
        {numbered && <td className="w-px tabular-nums text-muted-foreground">{index + 1}</td>}
        {columns.map((column) => <td key={column.key} className={column.numeric ? "numeric" : ""}>{column.render ? column.render(row) : column.value(row)}</td>)}
      </tr>)}
      {rows.length === 0 && <tr><td colSpan={columns.length + (numbered ? 1 : 0)} className="text-center text-muted-foreground">No records yet</td></tr>}
    </tbody></table></div>
    {footer && <p className="mt-2 text-xs text-muted-foreground tabular-nums">
      Showing {shown.length} of {rows.length} records{total !== undefined && total > rows.length ? ` (filtered from ${total} in total)` : ""}{shown.length < rows.length ? ". Search to narrow the list." : ""}
    </p>}
  </>;
}
