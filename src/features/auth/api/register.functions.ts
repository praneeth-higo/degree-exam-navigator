import { createServerFn } from '@tanstack/react-start';
import { registerSchema } from './register-schema';
// Public by design: this is the self-registration door. It never returns account data and
// the role and college-email rules are enforced here and in the database.
export const registerAccount = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => registerSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({ email: data.email, password: data.password, email_confirm: true });
    if (error || !created.user) return { ok: false as const, message: error?.code === 'email_exists' ? 'An account with this email already exists. Sign in instead.' : 'Could not register this account. Check your details and try again.' };
    const { error: setupError } = await supabaseAdmin.rpc('register_self_account', { _user_id: created.user.id, _full_name: data.full_name, _role: data.role });
    if (setupError) {
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      return { ok: false as const, message: 'Could not finish registration. No account was added; please try again.' };
    }
    return { ok: true as const, needsApproval: data.role === 'teacher' };
  });
