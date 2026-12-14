import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { deleteAccountSchema, editAccountSchema } from './admin-control-schema';

export const editAccount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => editAccountSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc('is_admin');
    if (role.error || !role.data) throw new Error('Administrator access required.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const result = await supabaseAdmin.rpc('admin_edit_account', { _actor_id: context.userId, _target_id: data.targetId, _full_name: data.full_name });
    if (result.error) throw new Error('Could not update this account. Please try again.');
    return { success: true };
  });

export const deleteAccount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => deleteAccountSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc('is_admin');
    if (role.error || !role.data) throw new Error('Administrator access required.');
    if (data.targetId === context.userId) throw new Error('You cannot delete your own login.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const checked = await supabaseAdmin.rpc('admin_check_delete_account', { _actor_id: context.userId, _target_id: data.targetId });
    if (checked.error) throw new Error(checked.error.code === 'P0001' ? checked.error.message : 'Could not check this account.');
    const deleted = await supabaseAdmin.auth.admin.deleteUser(data.targetId);
    if (deleted.error) throw new Error('Could not delete this login. Remove teacher assignments first; the last active admin is protected.');
    const audit = await supabaseAdmin.rpc('log_action', { _actor_id: context.userId, _action: 'account_deleted', _entity: 'profiles', _entity_id: data.targetId, _details: checked.data });
    return { warning: audit.error ? 'Login deleted, but its audit entry could not be saved.' : '' };
  });
