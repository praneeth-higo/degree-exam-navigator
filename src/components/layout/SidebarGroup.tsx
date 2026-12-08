import { useEffect, useState } from "react";
import { CaretDown } from "@phosphor-icons/react";
import type { NavItem, PortalRole } from "@/lib/portal-types";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuLabel } from "@/components/ui/Menu";
import { SidebarItem } from "./SidebarItem";
import { RoleLink } from "./RoleLink";

export function SidebarGroup({ item, role, collapsed, pathname, onNavigate }: {
  item: NavItem; role: PortalRole; collapsed: boolean; pathname: string; onNavigate: () => void;
}) {
  const active = item.children?.some((child) => child.path === pathname) ?? false;
  const [open, setOpen] = useState(active);
  useEffect(() => { if (active) setOpen(true); }, [active, pathname]);
  if (collapsed) return <Menu side="right" align="start" label={item.label} trigger={
    <Button variant="sidebar" className="nav-item" data-active={active} aria-label={item.label} title={item.label}><item.icon weight="fill" /></Button>
  }><MenuLabel>{item.label}</MenuLabel>{item.children?.map((child) => <MenuItem key={child.id} asChild>
    <RoleLink portalRole={role} page={child.path.split("/").at(-1) ?? "dashboard"} onClick={onNavigate}>
      <child.icon weight="fill" />{child.label}
    </RoleLink>
  </MenuItem>)}</Menu>;
  return <div><Button variant="sidebar" className="nav-item" aria-expanded={open} aria-controls={`nav-${item.id}`} onClick={() => setOpen((value) => !value)}>
    <item.icon weight="fill" /><span className="flex-1">{item.label}</span><CaretDown weight="fill" size={12} className={open ? "rotate-180" : ""} />
  </Button>{open && <div id={`nav-${item.id}`} className="nav-children">{item.children?.map((child) =>
    <SidebarItem key={child.id} item={child} role={role} collapsed={false} active={child.path === pathname} child onNavigate={onNavigate} />
  )}</div>}</div>;
}