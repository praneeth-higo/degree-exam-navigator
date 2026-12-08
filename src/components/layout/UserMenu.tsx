import { useState } from 'react';
import { CaretDown, User, SignOut } from '@phosphor-icons/react';
import type { PortalRole } from '@/lib/portal-types';
import { roleLabels } from '@/config/nav';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuLabel } from '@/components/ui/Menu';
import { useAuth } from '@/features/auth/AuthProvider';
import { RoleLink } from './RoleLink';
export function UserMenu({ role }: { role: PortalRole }) {
  const { profile, signOut } = useAuth(); const [error, setError] = useState('');
  const name = profile?.full_name || profile?.email || 'Account';
  const initials = name.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase();
  return <Menu label="Account" trigger={<Button variant="ghost" className="h-auto px-1 py-0" aria-label="Open user menu">
    <span className="avatar">{initials}</span><span className="topbar-user-name min-w-0 text-left"><span className="block max-w-40 truncate text-xs font-bold">{name}</span><span className="block text-[10px] text-muted-foreground">{roleLabels[profile?.role ?? role]}</span></span><CaretDown weight="fill" className="text-muted-foreground" />
  </Button>}><MenuLabel>{name}</MenuLabel><MenuItem asChild><RoleLink portalRole={role} page="profile"><User weight="fill" />Profile</RoleLink></MenuItem>
    <MenuItem onSelect={() => { void signOut().catch(() => setError('Could not log out. Please try again.')); }}><SignOut weight="fill" />Log out</MenuItem>
    {error && <p role="alert" className="px-3 py-2 text-xs text-danger">{error}</p>}
  </Menu>;
}
