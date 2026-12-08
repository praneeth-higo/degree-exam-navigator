import type { ReactNode } from "react";

export function ChartCard({ title, subtitle, children, aside }: { title: string; subtitle: string; children: ReactNode; aside?: ReactNode }) {
  return <section className="chart-card"><div className="flex flex-wrap items-start justify-between gap-3"><div>
    <h2 className="section-heading">{title}</h2><p className="section-caption">{subtitle}</p>
  </div>{aside}</div>{children}</section>;
}