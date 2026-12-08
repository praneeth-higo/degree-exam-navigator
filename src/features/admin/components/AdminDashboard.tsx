import { useState } from "react";
import { CalendarDots, ClipboardText, Flask, Desktop } from "@phosphor-icons/react";
import type { ExamMode } from "@/lib/portal-types";
import { adminStats, adminMetrics } from "@/mocks/dashboards";
import { StatCard } from "@/components/data/StatCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { ChartCard } from "@/components/charts/ChartCard";
import { BarChart } from "@/components/charts/BarChart";
import { DonutChart } from "@/components/charts/DonutChart";
import { Button } from "@/components/ui/button";

const modes = [{ id: "theory", label: "Theory", icon: ClipboardText }, { id: "lab", label: "Lab", icon: Flask }, { id: "online", label: "Online", icon: Desktop }] as const;
export function AdminDashboard() {
  const [mode, setMode] = useState<ExamMode>("theory");
  const metrics = adminMetrics[mode];
  return <><PageHeader title="Examination overview" description="A clear picture of your college’s examination cycle."
    actions={<span className="hidden items-center gap-2 text-xs text-muted-foreground xl:flex"><CalendarDots weight="fill" size={16} />Academic year 2026–27</span>} />
    <div className="stat-grid">{adminStats.map((stat) => <StatCard key={stat.label} stat={stat} />)}</div>
    <div className="page-tabs" role="tablist" aria-label="Examination type">{modes.map((entry) => <Button key={entry.id} variant="tab" role="tab" aria-selected={mode === entry.id} aria-controls="admin-charts" data-active={mode === entry.id} onClick={() => setMode(entry.id)}><entry.icon weight="fill" />{entry.label}</Button>)}</div>
    <div className="admin-chart-grid" id="admin-charts" role="tabpanel" aria-label={`${mode} examination metrics`}>
      <ChartCard title="Registrations" subtitle="Students registered by programme"><BarChart data={metrics.registrations} token={mode} /></ChartCard>
      <ChartCard title="Fees paid" subtitle="Collected examination fees by programme"><BarChart data={metrics.feesPaid} token={mode} currency /></ChartCard>
      <ChartCard title="Revaluation applied" subtitle="Requests received by programme"><BarChart data={metrics.revaluation} token={mode} /></ChartCard>
      <ChartCard title="Pass vs fail" subtitle="Results for the current examination cycle"><DonutChart data={metrics.results} tokens={["pass", "fail"]} /></ChartCard>
    </div><footer className="mt-8 border-t pt-5 text-[10px] text-muted-foreground">Exam Management System · Academic year 2026–27</footer>
  </>;
}