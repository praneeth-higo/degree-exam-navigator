export function ChartTooltip({ active, payload, label }: {
  active?: boolean; payload?: readonly { value?: string | number; name?: string }[]; label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><p className="font-bold">{label}</p>{payload.map((entry, index) =>
    <p key={index} className="mt-1 text-muted-foreground">{entry.name}: {entry.value?.toLocaleString("en-IN")}</p>
  )}</div>;
}