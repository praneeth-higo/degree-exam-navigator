import type { Profile } from '../types';
import type { PortalRole } from '@/lib/portal-types';
export function portalAccess(profile: Profile, requestedRole: PortalRole) {
  if (!profile.is_active) return 'inactive';
  if (profile.must_change_password) return 'change-password';
  if (profile.role !== requestedRole) return 'own-dashboard';
  return 'allowed';
}
