import { GraduationCap, X, Buildings, SidebarSimple } from "@phosphor-icons/react";
import { getNav, roleLabels } from "@/config/nav";
import type { PortalRole } from "@/lib/portal-types";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/Hint";
import { SidebarItem } from "./SidebarItem";
import { SidebarGroup } from "./SidebarGroup";

export function Sidebar({ role, collapsed, pathname, toggleSidebar, onNavigate }: { role: PortalRole; collapsed: boolean; pathname: string; toggleSidebar: () => void; onNavigate: () => void }) {
  const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";
  return <aside className="portal-sidebar" aria-label={`${roleLabels[role]} portal navigation`}>
    <div className="sidebar-brand"><div className="brand-icon"><GraduationCap size={23} weight="fill" /></div>
      {!collapsed && <div className="brand-text"><p className="brand-wordmark">Exam office.</p><p className="brand-caption">Examination management</p></div>}
      <Hint label={toggleLabel}><Button size="icon" variant="ghost" className="sidebar-toggle size-8 rounded-md" aria-label={toggleLabel} onClick={toggleSidebar}><SidebarSimple weight="fill" /></Button></Hint>
      <Button size="icon" variant="sidebar" className="mobile-close ml-auto" aria-label="Close navigation" onClick={onNavigate}><X weight="fill" /></Button>
    </div>
    <p className="sidebar-portal">{!collapsed && `${roleLabels[role]} portal`}</p>
    <nav className="sidebar-nav">{getNav(role).map((item) => item.children
      ? <SidebarGroup key={item.id} item={item} role={role} collapsed={collapsed} pathname={pathname} onNavigate={onNavigate} />
      : <SidebarItem key={item.id} item={item} role={role} collapsed={collapsed} active={pathname === item.path || (pathname === "/" && item.path.endsWith("/dashboard"))} onNavigate={onNavigate} />
    )}</nav>
    <div className="sidebar-footer">{collapsed ? <Buildings weight="fill" size={19} className="mx-auto" /> : <><p className="text-sidebar-foreground">Examination office</p><p>Academic year 2026–27</p><p className="mt-3 text-[10px]">Degree college · Single campus</p></>}</div>
  </aside>;
}