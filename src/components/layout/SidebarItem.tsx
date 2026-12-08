import type { NavItem, PortalRole } from "@/lib/portal-types";
import { Hint } from "@/components/ui/Hint";
import { RoleLink } from "./RoleLink";

export function SidebarItem({ item, role, collapsed, active, child = false, onNavigate }: {
  item: NavItem; role: PortalRole; collapsed: boolean; active: boolean; child?: boolean; onNavigate: () => void;
}) {
  const link = <RoleLink portalRole={role} page={item.path.split("/").at(-1) ?? "dashboard"} active={active}
    className={`nav-item${child ? " nav-child" : ""}`} onClick={onNavigate}>
    <item.icon weight="fill" /><span className={collapsed ? "sr-only" : ""}>{item.label}</span>
  </RoleLink>;
  return collapsed ? <Hint label={item.label}>{link}</Hint> : link;
}