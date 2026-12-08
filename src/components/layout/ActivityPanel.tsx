import { Bell, ArrowUpRight, CalendarDots } from "@phosphor-icons/react";
import type { PortalRole, RoleDashboard as DashboardData } from "@/lib/portal-types";
import { Button } from "@/components/ui/button";
import { RoleLink } from "./RoleLink";

export function ActivityPanel({ data, role }: { data: DashboardData; role: PortalRole }) {
  return <aside className="activity-panel"><h2 className="section-heading">My activity</h2>
    <div><h3 className="activity-subheading">{role === "student" ? "Upcoming exams" : "Upcoming duties"}</h3>
      {data.upcoming.map((entry) => <div className="activity-item" key={entry.id}><div className="activity-date">{entry.detail.split(" ")[0]}<span>Nov</span></div>
        <div><p className="activity-item-title">{entry.title}</p><p className="activity-item-detail">{entry.detail}</p></div>
      </div>)}
      <Button variant="link" size="compact" asChild className="mt-3 px-0"><RoleLink portalRole={role} page="schedule">View full schedule<ArrowUpRight weight="fill" /></RoleLink></Button>
    </div><div><h3 className="activity-subheading">Notifications</h3>{data.notifications.map((entry) => <div className="activity-item" key={entry.id}>
      <span className="mt-1 text-gold-text"><Bell weight="fill" size={15} /></span><div><p className="activity-item-title">{entry.title}</p><p className="activity-item-detail">{entry.detail}</p></div>
    </div>)}<p className="mt-5 flex items-center gap-2 text-[10px] text-muted-foreground"><CalendarDots weight="fill" size={13} />Nov 2026 examination cycle</p></div>
  </aside>;
}