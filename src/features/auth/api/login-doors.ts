import type { PortalRole } from '@/lib/portal-types';
export interface LoginDoor { role: PortalRole; label: string; description: string }
export const loginDoors: LoginDoor[] = [
  { role: 'student', label: 'Student', description: 'Registration, hall tickets and results' },
  { role: 'teacher', label: 'Employee', description: 'Marks entry, revaluation and duties' },
  { role: 'admin', label: 'Admin', description: 'Examination office administration' },
];
export function parseLoginDoor(value: unknown): PortalRole | undefined {
  return loginDoors.find((door) => door.role === value)?.role;
}
export const doorLabel = (role: PortalRole) => loginDoors.find((door) => door.role === role)?.label ?? 'Account';
/** An account may only enter through the door matching its own role; no door means the generic sign-in. */
export function canEnterDoor(accountRole: PortalRole, door: PortalRole | undefined) {
  return door === undefined || accountRole === door;
}
