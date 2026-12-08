import { supabase } from '@/integrations/supabase/client';
import { isPortalRole } from '@/config/nav';
import type { Identity } from '../types';
export const identityKey = ['account-identity'] as const;
export async function getIdentity(): Promise<Identity | null> {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const [profile, role] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('user_roles').select('role').eq('user_id', user.id).single(),
  ]);
  if (profile.error || role.error || !profile.data || !role.data || !isPortalRole(role.data.role)) {
    throw new Error('Your account is not ready. Contact the examination office.');
  }
  return { user, profile: { ...profile.data, role: role.data.role } };
}
export const identityOptions = () => ({ queryKey: identityKey, queryFn: getIdentity, staleTime: 0, retry: false });
export function authDestination(profile: Identity['profile']) {
  return profile.must_change_password ? '/change-password' : `/${profile.role}/dashboard`;
}
