import type { Stat } from "@/lib/portal-types";

export function StatCard({ stat }: { stat: Stat }) {
  return <article className="stat-card"><div className="flex items-center justify-between gap-2">
    <h2 className="stat-label">{stat.label}</h2><span className="stat-icon"><stat.icon weight="fill" size={17} /></span>
  </div><p className="stat-value">{stat.value}</p><p className="stat-detail">{stat.detail}</p></article>;
}