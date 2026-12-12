import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { addUserSchema, setStatusSchema } from './user-schema';
async function requireAdmin(client: SupabaseClient<Database>) {
  const { data: verified, error } = await client.auth.getUser();
  if (error || !verified.user) throw new Error('Please sign in again.');
  const { data: admin, error: roleError } = await client.rpc('is_admin');
  if (roleError || !admin) throw new Error('Administrator access required.');
}
export const listUsers = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context.supabase);
    const [profiles, roles] = await Promise.all([
      context.supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      context.supabase.from('user_roles').select('*'),
    ]);
    if (profiles.error || roles.error) throw new Error('Could not load accounts. Please try again.');
    return (profiles.data ?? []).map(profile => ({ ...profile, role: roles.data?.find(role => role.user_id === profile.id)?.role ?? 'student' as const }));
  });
export const createUser = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const result = addUserSchema.safeParse(input);
    if (!result.success) throw new Error(result.error.issues[0]?.message ?? 'Check the account details.');
    return result.data;
  })
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true,
    });
    if (error || !created.user) throw new Error(error?.code === 'email_exists' ? 'An account with this email already exists.' : 'Could not create this account. Check the email and temporary password.');
    const { error: configureError } = await supabaseAdmin.rpc('configure_created_account', {
      _actor_id: context.userId, _user_id: created.user.id, _full_name: data.full_name, _role: data.role,
    });
    if (configureError) {
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      throw new Error('Could not finish account setup. No account was added; please try again.');
    }
    return { id: created.user.id };
  });
export const setUserStatus = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => setStatusSchema.parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.rpc('set_account_status', {
      _actor_id: context.userId, _user_id: data.targetId, _active: data.active,
    });
    if (error) throw new Error(data.targetId === context.userId ? 'You cannot deactivate your own account.' : 'Could not change account status. Please try again.');
    return { success: true };
  });
