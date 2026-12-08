import type { User } from '@supabase/supabase-js';
import type { PortalRole } from '@/lib/portal-types';
export interface Profile {
  id: string; email: string; full_name: string | null; is_active: boolean;
  must_change_password: boolean; created_at: string; role: PortalRole;
}
export interface Identity { user: User; profile: Profile }
