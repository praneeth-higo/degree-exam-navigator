export interface SummaryItem { label: string; value: number | undefined }
interface Props { label: string; items: readonly SummaryItem[]; group?: { label: string; items: readonly SummaryItem[] }; failed?: boolean }

function Cards({ label, items, failed, className }: { label: string; items: readonly SummaryItem[]; failed: boolean; className?: string }) {
  return <dl aria-label={label} className={`flex flex-wrap gap-2 ${className ?? ''}`}>
    {items.map(item => <div key={item.label} className="min-w-24 rounded-lg border bg-surface px-3 py-2">
      <dt className="text-[11px] text-muted-foreground">{item.label}</dt>
      <dd className="text-base font-bold tabular-nums">{failed ? '—' : item.value ?? '…'}</dd>
    </div>)}
  </dl>;
}
/** Compact count cards above a table. Values come from database counts, so they do not depend on the rows shown. */
export function SummaryStrip({ label, items, group, failed = false }: Props) {
  return <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2">
    <Cards label={label} items={items} failed={failed} />
    {group && group.items.length > 0 && <Cards label={group.label} items={group.items} failed={failed} className="border-l pl-4" />}
  </div>;
}
