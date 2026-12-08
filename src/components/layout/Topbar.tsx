import { Bell, CalendarDots, List } from "@phosphor-icons/react";
import type { PortalRole } from "@/lib/portal-types";
import { examTerm, studentDashboard, teacherDashboard } from "@/mocks/dashboards";
import { Button } from "@/components/ui/button";
import { Menu, MenuLabel } from "@/components/ui/Menu";
import { UserMenu } from "./UserMenu";

export function Topbar({ role, title, mobileOpen, openSidebar }: { role: PortalRole; title: string; mobileOpen: boolean; openSidebar: () => void }) {
  const notifications = role === "teacher" ? teacherDashboard.notifications : studentDashboard.notifications;
  return <header className="topbar"><div className="flex min-w-0 items-center gap-3">
    <Button size="icon" variant="ghost" className="drawer-menu" aria-label="Open navigation" title="Open navigation" aria-expanded={mobileOpen} onClick={openSidebar}><List weight="fill" size={20} /></Button>
    <p className="topbar-title">{title}</p>
  </div><div className="flex flex-wrap items-center gap-3">
    <span className="term-chip"><CalendarDots weight="fill" size={14} />{examTerm}</span>
    <Menu label="Notifications" trigger={<Button variant="ghost" size="icon" className="relative" aria-label="Open notifications" title="Notifications"><Bell weight="fill" size={20} /><span className="notification-dot" /></Button>}>
      <MenuLabel>Notifications</MenuLabel>{notifications.map((entry) => <div key={entry.id} className="border-b px-3 py-3 last:border-0"><p className="text-xs font-bold">{entry.title}</p><p className="mt-1 text-[10px] text-muted-foreground">{entry.detail}</p></div>)}
    </Menu><span className="h-7 border-l" /><UserMenu role={role} />
  </div></header>;
}