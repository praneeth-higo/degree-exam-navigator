import { Link } from '@tanstack/react-router';
import { ChalkboardTeacher, ShieldCheck, SignIn, Student, type Icon } from '@phosphor-icons/react';
import type { PortalRole } from '@/lib/portal-types';
import type { LoginDoor } from '../api/login-doors';
const icons: Record<PortalRole, Icon> = { student: Student, teacher: ChalkboardTeacher, admin: ShieldCheck };
export function RoleDoorCard({ door }: { door: LoginDoor }) {
  const DoorIcon = icons[door.role];
  return <Link to="/login" search={{ role: door.role }} className={`door-card door-${door.role}`} aria-label={`${door.label} sign in`}>
    <span className="door-icon"><DoorIcon weight="fill" size={26} /></span>
    <span className="min-w-0"><span className="door-label">{door.label}</span><span className="door-description">{door.description}</span></span>
    <span className="door-enter"><SignIn weight="fill" size={18} /></span>
  </Link>;
}
