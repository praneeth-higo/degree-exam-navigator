import { ArrowRight, ArrowUpRight, CalendarDots, Ticket, PencilSimple } from "@phosphor-icons/react";
import type { PortalRole, RoleDashboard as DashboardData } from "@/lib/portal-types";
import type { ExamRow } from "@/mocks/exams";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/data/StatCard";
import { StatusBadge } from "@/components/data/StatusBadge";
import { DataTable, type TableColumn } from "@/components/data/DataTable";
import { ChartCard } from "@/components/charts/ChartCard";
import { LineChart } from "@/components/charts/LineChart";
import { BarChart } from "@/components/charts/BarChart";
import { PageHeader } from "./PageHeader";
import { RoleLink } from "./RoleLink";
import { ActivityPanel } from "./ActivityPanel";

const columns: readonly TableColumn<ExamRow>[] = [
  { key: "subject", label: "Subject", value: (row) => row.subject, render: (row) => <div><p className="font-bold">{row.subject}</p><p className="mt-1 text-[9px] text-muted-foreground">{row.code}</p></div> },
  { key: "date", label: "Date & time", value: (row) => row.date, render: (row) => <div>{row.date}<p className="mt-1 text-[9px] text-muted-foreground">{row.time}</p></div> },
  { key: "venue", label: "Venue", value: (row) => row.venue },
  { key: "status", label: "Status", value: (row) => row.status, render: (row) => <StatusBadge tone={row.tone}>{row.status}</StatusBadge> },
];

export function RoleDashboard({ data, role, exams }: { data: DashboardData; role: PortalRole; exams: readonly ExamRow[] }) {
  const student = role === "student";
  return <><PageHeader title={student ? "Good morning, Ananya" : "Good morning, Dr. Meera"}
    description={student ? "B.Sc. Computer Science · Semester V · Roll no. 2023CS042" : "Department of Computer Science · Faculty portal"}
    actions={<span className="hidden items-center gap-2 text-[11px] text-muted-foreground xl:flex"><CalendarDots weight="fill" size={15} />Academic year 2026–27</span>} />
    <section className="greeting-banner"><div><p className="greeting-kicker">{student ? "Your next chapter starts here" : "Nov 2026 examination cycle"}</p>
      <h2 className="greeting-title">{data.greeting}</h2><p className="greeting-detail">{data.subtitle}</p>
    </div><div className="greeting-actions"><Button variant="ink" asChild>
      <RoleLink portalRole={role} page={student ? "hall-ticket" : "marks-entry"}>{student ? <Ticket weight="fill" /> : <PencilSimple weight="fill" />}{student ? "View hall ticket" : "Enter marks"}<ArrowUpRight weight="fill" /></RoleLink>
    </Button><Button variant="bannerOutline" asChild><RoleLink portalRole={role} page="schedule"><CalendarDots weight="fill" />View schedule</RoleLink></Button></div></section>
    <div className="stat-grid">{data.stats.map((stat) => <StatCard stat={stat} key={stat.label} />)}</div>
    <div className="dashboard-grid"><div><ChartCard title={student ? "Your academic journey" : "Evaluation progress"}
      subtitle={student ? "A little better, every semester." : "Scripts evaluated during this week"}
      aside={<span className="term-chip">{student ? "CGPA by semester" : "This week"}</span>}>
      <div className="mt-5 flex items-end gap-3"><strong className="text-3xl font-bold">{student ? "8.6" : "96"}</strong><span className="pb-1 text-[11px] text-success">{student ? "+0.4 this semester" : "75% completed"}</span></div>
      {student ? <LineChart data={data.chart} token="theory" /> : <BarChart data={data.chart} token="theory" />}
    </ChartCard><section className="upcoming-section"><div className="flex items-center justify-between gap-2"><h2 className="section-heading">{student ? "Upcoming examinations" : "Your examination duties"}</h2>
      <Button variant="link" size="compact" asChild><RoleLink portalRole={role} page="schedule">View all<ArrowRight weight="fill" /></RoleLink></Button>
    </div><DataTable rows={exams} columns={columns} rowKey={(row) => row.id} /></section></div><ActivityPanel role={role} data={data} /></div>
    <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t pt-5 text-[10px] text-muted-foreground"><span>Exam Management System</span><span>Academic year 2026–27</span></footer>
  </>;
}