import { useMemo, useState, type ReactNode } from "react";
import { ArrowsDownUp, ArrowDown, ArrowUp } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export interface TableColumn<T> {
  key: string; label: string; numeric?: boolean;
  value: (row: T) => string | number;
  render?: (row: T) => ReactNode;
}
export function DataTable<T>({ rows, columns, rowKey }: { rows: readonly T[]; columns: readonly TableColumn<T>[]; rowKey: (row: T) => string }) {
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
  return <div className="data-table-wrap"><table className="data-table"><thead><tr>{columns.map((column) => {
    const SortIcon = sort?.key === column.key ? (sort.descending ? ArrowDown : ArrowUp) : ArrowsDownUp;
    return <th key={column.key} className={column.numeric ? "numeric" : ""} aria-sort={sort?.key === column.key ? (sort.descending ? "descending" : "ascending") : "none"}>
      <Button variant="ghost" size="compact" onClick={() => setSort({ key: column.key, descending: sort?.key === column.key && !sort.descending })}>
        {column.label}<SortIcon weight="fill" size={11} />
      </Button>
    </th>;
  })}</tr></thead><tbody>{sorted.map((row) => <tr key={rowKey(row)}>{columns.map((column) => <td key={column.key} className={column.numeric ? "numeric" : ""}>
    {column.render ? column.render(row) : column.value(row)}
  </td>)}</tr>)}{rows.length === 0 && <tr><td colSpan={columns.length} className="text-center text-muted-foreground">No records yet</td></tr>}</tbody></table></div>;
}