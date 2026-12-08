import { CaretDown, User, SignOut } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import type { PortalRole } from "@/lib/portal-types";
import { roleLabels } from "@/config/nav";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuLabel } from "@/components/ui/Menu";
import { RoleLink } from "./RoleLink";

const names = { student: "Ananya Sharma", teacher: "Dr. Meera Rao", admin: "College administrator" };
const initials = { student: "AS", teacher: "MR", admin: "CA" };
export function UserMenu({ role }: { role: PortalRole }) {
  return <Menu label="Account" trigger={<Button variant="ghost" className="h-auto px-1 py-0" aria-label="Open user menu">
    <span className="avatar">{initials[role]}</span><span className="topbar-user-name text-left"><span className="block text-xs font-bold">{names[role]}</span><span className="block text-[10px] text-muted-foreground">{roleLabels[role]}</span></span>
    <CaretDown weight="fill" className="text-muted-foreground" />
  </Button>}><MenuLabel>{names[role]}</MenuLabel><MenuItem asChild><RoleLink portalRole={role} page="profile"><User weight="fill" />Profile</RoleLink></MenuItem>
    <MenuItem asChild><Link to="/login"><SignOut weight="fill" />Log out</Link></MenuItem>
  </Menu>;
}